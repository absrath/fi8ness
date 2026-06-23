import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Users, Activity, CreditCard, Megaphone,
  Upload, Settings, Shield, Dumbbell, ChevronRight, Menu, X, LogOut, Zap
} from "lucide-react";
import InfinityCanvas from "./InfinityCanvas";
import { useFi8Auth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={18} />, roles: ["partner_admin", "developer"] },
  { label: "Members", path: "/dashboard/members", icon: <Users size={18} />, roles: ["partner_admin", "developer"] },
  { label: "Check-ins", path: "/dashboard/checkins", icon: <Activity size={18} />, roles: ["partner_admin", "developer"] },
  { label: "Billing", path: "/dashboard/billing", icon: <CreditCard size={18} />, roles: ["partner_admin", "developer"] },
  { label: "Campaigns", path: "/campaigns", icon: <Megaphone size={18} />, roles: ["partner_admin", "developer"] },
  { label: "Bulk Import", path: "/bulk-import", icon: <Upload size={18} />, roles: ["partner_admin", "developer"] },
  { label: "My Portal", path: "/member", icon: <Dumbbell size={18} />, roles: ["member"] },
  { label: "Superadmin", path: "/superadmin", icon: <Shield size={18} />, roles: ["developer"] },
  { label: "Settings", path: "/settings", icon: <Settings size={18} />, roles: ["partner_admin", "developer"] },
];

interface MainLayoutProps {
  children: React.ReactNode;
  role?: string;
}

export default function MainLayout({ children, role }: MainLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [location] = useLocation();
  const [logoSpin, setLogoSpin] = useState(false);
  const { user, signOut } = useFi8Auth();
  const effectiveRole = role ?? user?.role ?? "member";

  const filteredNav = NAV_ITEMS.filter(item => item.roles.includes(effectiveRole));

  const handleNavClick = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  // Auto-close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location]);

  const handleSignOut = async () => {
    setLogoSpin(true);
    setTimeout(() => setLogoSpin(false), 700);
    await signOut();
    window.location.href = "/";
  };

  const getRoleBadge = () => {
    const colors: Record<string, string> = {
      developer: "bg-purple-500/20 text-purple-300 border-purple-500/30",
      partner_admin: "bg-blue-500/20 text-blue-300 border-blue-500/30",
      member: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    };
    const labels: Record<string, string> = {
      developer: "Developer",
      partner_admin: "Partner",
      member: "Member",
    };
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full border ${colors[effectiveRole] ?? colors.member}`}>
        {labels[effectiveRole] ?? effectiveRole}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      <InfinityCanvas />

      {/* ── Header ─────────────────────────────────────────────────── */}
      <header
        style={{ zIndex: 6000, height: "var(--header-height)" }}
        className="fixed top-0 left-0 right-0 flex items-center justify-between px-4 glass border-b border-white/8"
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors text-white"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link href="/" onClick={() => { setLogoSpin(true); setTimeout(() => setLogoSpin(false), 700); }}>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className={`w-7 h-7 rounded-lg bg-emerald flex items-center justify-center ${logoSpin ? "logo-spin" : ""}`}
                style={{ background: "var(--emerald)" }}>
                <Zap size={14} className="text-black" />
              </div>
              <span className="font-bold text-lg tracking-tight">
                fi<span style={{ color: "var(--emerald)" }}>8</span>ness
                <span className="text-xs text-muted-foreground ml-1 font-normal">OS</span>
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <>
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald/20 border border-emerald/30 flex items-center justify-center text-xs font-bold text-emerald" style={{ color: "var(--emerald)" }}>
                  {(user.name ?? user.email)?.[0]?.toUpperCase() ?? "U"}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-medium leading-tight">{user.name ?? user.email}</span>
                  {getRoleBadge()}
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="p-2 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground hover:text-white"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </>
          )}
          {!user && (
            <Link href="/login">
              <button className="btn-emerald px-4 py-1.5 text-sm">Sign In</button>
            </Link>
          )}
        </div>
      </header>

      {/* ── Sidebar Overlay ─────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          style={{ zIndex: 4999 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className="fi8-sidebar fixed top-0 left-0 h-full flex flex-col pt-16 pb-4"
        style={{
          zIndex: 5000,
          transform: sidebarOpen ? "translateX(0)" : "translateX(calc(-1 * var(--sidebar-width)))",
          opacity: sidebarOpen ? 1 : 0,
          pointerEvents: sidebarOpen ? "auto" : "none",
          transition: "transform 250ms cubic-bezier(0.23, 1, 0.32, 1), opacity 250ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {/* User info */}
        {user && (
          <div className="px-4 py-3 mb-2 border-b border-white/8">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ background: "var(--emerald-dim)", color: "var(--emerald)", border: "1px solid rgba(0,255,102,0.3)" }}>
                {(user.name ?? user.email)?.[0]?.toUpperCase() ?? "U"}
              </div>
              <div>
                <div className="text-sm font-medium">{user.name ?? "User"}</div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
              </div>
            </div>
          </div>
        )}

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto px-2 py-2">
          {filteredNav.map((item) => {
            const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            return (
              <Link key={item.path} href={item.path} onClick={handleNavClick}>
                <div
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 cursor-pointer transition-all duration-150 group ${
                    isActive
                      ? "text-black font-medium"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  }`}
                  style={isActive ? { background: "var(--emerald)", color: "#000" } : {}}
                >
                  <span className={isActive ? "text-black" : "group-hover:text-white"}>
                    {item.icon}
                  </span>
                  <span className="text-sm">{item.label}</span>
                  {isActive && <ChevronRight size={14} className="ml-auto" />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="px-2 pt-2 border-t border-white/8">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:text-white hover:bg-white/5 transition-all duration-150 text-sm"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────────────────────────────── */}
      <main
        className="relative"
        style={{ paddingTop: "var(--header-height)", zIndex: 1, minHeight: "100vh" }}
      >
        {children}
      </main>
    </div>
  );
}
