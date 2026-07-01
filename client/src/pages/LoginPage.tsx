import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Eye, EyeOff, Zap, Users, Building2, Code2, ChevronRight, Loader2, Shield } from "lucide-react";
import InfinityCanvas from "@/components/InfinityCanvas";
import { useFi8Auth } from "@/contexts/AuthContext";

// ─── PasswordInput ────────────────────────────────────────────────────────────
function PasswordInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? "Password"}
        className="fi8-input w-full px-4 py-3 text-sm pr-10"
        aria-label="Password"
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

// ─── Portal definitions ───────────────────────────────────────────────────────
const PORTALS = [
  {
    id: "member",
    label: "Member Access",
    icon: <Users size={18} />,
    role: "member",
    route: "/member",
    placeholder: "member@gym.com",
    color: "#00FF66",
    desc: "Access your fitness dashboard, nutrition tracker, and workout plans.",
  },
  {
    id: "partner",
    label: "Partner Admin",
    icon: <Building2 size={18} />,
    role: "partner_admin",
    route: "/dashboard",
    placeholder: "owner@gym.com",
    color: "#3B82F6",
    desc: "Manage members, track check-ins, billing, and run campaigns.",
  },
  {
    id: "developer",
    label: "Developer Portal",
    icon: <Code2 size={18} />,
    role: "developer",
    route: "/superadmin",
    placeholder: "admin@fi8ness.com",
    color: "#A855F7",
    desc: "Full system access, superadmin controls, and platform configuration.",
  },
];

// ─── SlideDeck Component ──────────────────────────────────────────────────────
function SlideDeck({ activeIdx, children }: { activeIdx: number; children: React.ReactNode[] }) {
  const [displayIdx, setDisplayIdx] = useState(activeIdx);
  const [animClass, setAnimClass] = useState("");
  const prevIdxRef = useRef(activeIdx);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (activeIdx === displayIdx) return;
    const direction = activeIdx > prevIdxRef.current ? "left" : "right";
    setAnimClass(`slide-deck-exit-${direction}`);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setDisplayIdx(activeIdx);
      setAnimClass("slide-deck-enter");
      prevIdxRef.current = activeIdx;
      timeoutRef.current = setTimeout(() => setAnimClass(""), 400);
    }, 200);
    return () => clearTimeout(timeoutRef.current);
  }, [activeIdx]);

  return (
    <div className="relative overflow-hidden" style={{ minHeight: 320 }}>
      <div className={animClass} style={{ willChange: "transform, opacity" }}>
        {children[displayIdx]}
      </div>
    </div>
  );
}

export default function LoginPage() {
  const [activePortal, setActivePortal] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [judgeLoading, setJudgeLoading] = useState(false);
  const [, navigate] = useLocation();
  const { signIn } = useFi8Auth();

  const portal = PORTALS[activePortal];

  const handleLogin = async (e: React.FormEvent, overrideEmail?: string, overridePassword?: string) => {
    e.preventDefault();
    const loginEmail = overrideEmail ?? email;
    const loginPassword = overridePassword ?? password;
    if (!loginEmail || !loginPassword) {
      toast.error("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const result = await signIn(loginEmail, loginPassword);
      if (!result) {
        if (typeof pendo !== "undefined") {
          pendo.track("user_sign_in_failed", {
            portal_type: portal.id,
            failure_reason: "invalid_credentials",
          });
        }
        toast.error("Invalid credentials. Please try again.");
        return;
      }
      // Role validation
      const expectedRole = portal.role;
      if (result.role !== expectedRole && !(expectedRole === "developer" && result.role === "developer")) {
        if (result.role === "developer") {
          if (typeof pendo !== "undefined") {
            pendo.track("user_signed_in", {
              portal_type: portal.id,
              user_role: result.role,
              email: loginEmail,
            });
          }
          toast.success("Logged in as Developer. Redirecting to Superadmin...");
          navigate("/superadmin");
          return;
        }
        if (result.role === "partner_admin") {
          if (typeof pendo !== "undefined") {
            pendo.track("user_signed_in", {
              portal_type: portal.id,
              user_role: result.role,
              email: loginEmail,
            });
          }
          toast.success("Logged in as Partner Admin. Redirecting...");
          navigate("/dashboard");
          return;
        }
        if (typeof pendo !== "undefined") {
          pendo.track("user_sign_in_failed", {
            portal_type: portal.id,
            failure_reason: "role_mismatch",
          });
        }
        toast.error(`This portal is for ${expectedRole.replace("_", " ")} accounts only.`);
        return;
      }
      if (typeof pendo !== "undefined") {
        pendo.track("user_signed_in", {
          portal_type: portal.id,
          user_role: result.role,
          email: loginEmail,
        });
      }
      toast.success(`Welcome back! Redirecting to ${portal.label}...`);
      navigate(portal.route);
    } finally {
      setLoading(false);
    }
  };

  const handleJudgeAutoLogin = async () => {
    setJudgeLoading(true);
    try {
      const result = await signIn("admin@fi8ness.com", "devpass2026");
      if (result) {
        if (typeof pendo !== "undefined") {
          pendo.track("judge_auto_login", { success: true });
        }
        toast.success("Judge portal access granted. Redirecting to Superadmin...");
        navigate("/superadmin");
      } else {
        if (typeof pendo !== "undefined") {
          pendo.track("judge_auto_login", { success: false });
        }
        toast.error("Auto-login failed. Please try manually.");
      }
    } finally {
      setJudgeLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-4 relative">
      <InfinityCanvas />

      {/* Header */}
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--emerald)" }}>
          <Zap size={16} className="text-black" />
        </div>
        <span className="font-bold text-xl tracking-tight">
          fi<span style={{ color: "var(--emerald)" }}>8</span>ness
          <span className="text-xs text-muted-foreground ml-1 font-normal">OS</span>
        </span>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome back</h1>
          <p className="text-muted-foreground text-sm">Select your portal to continue</p>
        </div>

        {/* Portal Tabs */}
        <div className="flex gap-1 p-1 rounded-xl mb-6" style={{ background: "var(--titanium)", border: "1px solid var(--border-subtle)" }}>
          {PORTALS.map((p, i) => (
            <button
              key={p.id}
              onClick={() => { setActivePortal(i); setEmail(""); setPassword(""); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-medium transition-all duration-200 ${activePortal === i ? "text-black" : "text-muted-foreground hover:text-white"}`}
              style={activePortal === i ? { background: p.color, color: "#000" } : {}}
            >
              {p.icon}
              <span className="hidden sm:inline">{p.label}</span>
            </button>
          ))}
        </div>

        {/* SlideDeck Form */}
        <div className="fi8-card p-6 mb-4">
          <SlideDeck activeIdx={activePortal}>
            {PORTALS.map((p, i) => (
              <div key={p.id}>
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-1">
                    <span style={{ color: p.color }}>{p.icon}</span>
                    <h2 className="font-semibold">{p.label}</h2>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.desc}</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Email</label>
                    <input
                      type="email"
                      value={activePortal === i ? email : ""}
                      onChange={e => setEmail(e.target.value)}
                      placeholder={p.placeholder}
                      className="fi8-input w-full px-4 py-3 text-sm"
                      autoComplete="email"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Password</label>
                    <PasswordInput
                      value={activePortal === i ? password : ""}
                      onChange={setPassword}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200"
                    style={{ background: p.color, color: "#000" }}
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <><ChevronRight size={16} /> Sign In to {p.label}</>}
                  </button>
                </form>
              </div>
            ))}
          </SlideDeck>
        </div>

        {/* Judge & Evaluator Card */}
        <div className="fi8-card p-5 relative overflow-hidden"
          style={{ border: "1px solid rgba(0,255,102,0.3)", background: "linear-gradient(135deg, rgba(0,255,102,0.05), rgba(0,0,0,0))" }}>
          <div className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-10"
            style={{ background: "var(--emerald)", filter: "blur(20px)" }} />
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "var(--emerald-dim)", border: "1px solid rgba(0,255,102,0.3)" }}>
              <Shield size={18} style={{ color: "var(--emerald)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-sm">Judge & Evaluator Portal</span>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium text-black" style={{ background: "var(--emerald)" }}>One-Click</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Instant access with pre-filled credentials: <code className="text-xs" style={{ color: "var(--emerald)" }}>admin@fi8ness.com</code>
              </p>
              <button
                onClick={handleJudgeAutoLogin}
                disabled={judgeLoading}
                className="btn-emerald px-4 py-2 text-xs flex items-center gap-2"
              >
                {judgeLoading ? <Loader2 size={14} className="animate-spin" /> : <><Zap size={14} /> Auto-Login as Developer</>}
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Sandbox credentials — rotate before production use
        </p>
      </div>
    </div>
  );
}
