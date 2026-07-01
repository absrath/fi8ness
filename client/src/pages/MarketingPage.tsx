import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Zap, TrendingUp, Users, Target, BarChart2, Bot, Database,
  Check, ChevronRight, Mail, Send, Star, ArrowRight, Shield
} from "lucide-react";
import InfinityCanvas from "@/components/InfinityCanvas";
import HeroCanvas from "@/components/HeroCanvas";

// ─── useRollup Hook ───────────────────────────────────────────────────────────
function useRollup(target: number, duration = 900, active = true) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, active]);
  return value;
}

// ─── IntersectionObserver fade-in ────────────────────────────────────────────
function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

// ─── Pricing Tiers ───────────────────────────────────────────────────────────
const TIERS = [
  {
    name: "Solo Box Gym",
    price: "₹2,999",
    period: "/mo",
    desc: "Perfect for single-location gyms",
    baseSavings: 5000,
    savingsPerMember: 12,
    features: ["Up to 500 members", "NLP Nutrition Tracker", "Attendance Management", "Basic Analytics", "WhatsApp Nudges", "Email Support"],
    cta: "Start Free Trial",
    highlight: false,
  },
  {
    name: "Growth Network",
    price: "₹7,999",
    period: "/mo",
    desc: "For growing multi-branch operations",
    baseSavings: 15000,
    savingsPerMember: 18,
    features: ["Up to 2,000 members", "Everything in Solo", "Campaign Studio", "Bulk Import", "Retention Radar", "Smart Coupons", "Priority Support"],
    cta: "Get Growth",
    highlight: true,
  },
  {
    name: "Enterprise Franchise",
    price: "Custom",
    period: "",
    desc: "For franchise networks at scale",
    baseSavings: 50000,
    savingsPerMember: 25,
    features: ["Unlimited members", "Everything in Growth", "Multi-tenant Control", "Custom Analytics", "API Access", "Dedicated CSM", "SLA Guarantee"],
    cta: "Contact Sales",
    highlight: false,
  },
];

const VALUE_PROPS = [
  { icon: <TrendingUp size={24} />, title: "Revenue Recovery", desc: "Automated billing reminders and smart dunning sequences recover up to 23% of lapsed revenue." },
  { icon: <Target size={24} />, title: "Retention Radar", desc: "AI-powered churn prediction flags at-risk members 7 days before expiry with one-click WhatsApp nudges." },
  { icon: <Bot size={24} />, title: "Smart Campaigns", desc: "Multi-channel marketing with AI-generated templates for Email, WhatsApp, SMS, and Push notifications." },
  { icon: <Database size={24} />, title: "Bulk Migration", desc: "Import your entire member database from any CSV or Excel file in under 2 minutes with zero duplicates." },
  { icon: <BarChart2 size={24} />, title: "Real-Time Analytics", desc: "Live dashboards for check-ins, dues, nutrition trends, and campaign performance across all locations." },
  { icon: <Shield size={24} />, title: "AI Assistant", desc: "Built-in AI chat for instant answers about member data, nutrition queries, and operational insights." },
];

export default function MarketingPage() {
  const [email, setEmail] = useState("");
  const [tierIdx, setTierIdx] = useState(1);
  const [memberCount, setMemberCount] = useState(500);
  const [statsActive, setStatsActive] = useState(false);
  const [badgeShake, setBadgeShake] = useState(false);
  const [headerBlur, setHeaderBlur] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", subject: "", message: "" });
  const [contactLoading, setContactLoading] = useState(false);
  const statsRef = useRef<HTMLDivElement>(null);

  const settingsQuery = trpc.settings.getAll.useQuery();
  const captureLeadMutation = trpc.leads.capture.useMutation();
  const submitContactMutation = trpc.contact.submit.useMutation();

  const settings = settingsQuery.data ?? {};
  const heroHeadline = settings["hero_headline"] ?? "The Operating System for Modern Gyms";
  const heroSubheadline = settings["hero_subheadline"] ?? "AI-powered member management, retention radar, and revenue recovery — all in one platform.";

  const membersRollup = useRollup(48200, 900, statsActive);
  const gymsRollup = useRollup(512, 900, statsActive);
  const revenueRollup = useRollup(24, 900, statsActive);

  // Scroll-aware header
  useEffect(() => {
    const onScroll = () => setHeaderBlur(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Badge shake every 2.8s
  useEffect(() => {
    const interval = setInterval(() => {
      setBadgeShake(true);
      setTimeout(() => setBadgeShake(false), 500);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  // Stats IntersectionObserver
  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setStatsActive(true); obs.disconnect(); }
    }, { threshold: 0.3 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const savings = TIERS[tierIdx].baseSavings + memberCount * TIERS[tierIdx].savingsPerMember;

  const handleLeadCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await captureLeadMutation.mutateAsync({ email });
      if (typeof pendo !== "undefined") {
        pendo.track("trial_lead_captured", {
          email,
          source: "landing_page",
        });
      }
      toast.success("You're on the list! We'll be in touch soon.");
      setEmail("");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactLoading(true);
    try {
      await submitContactMutation.mutateAsync(contactForm);
      if (typeof pendo !== "undefined") {
        pendo.track("contact_form_submitted", {
          name: contactForm.name,
          subject: contactForm.subject,
          message_length: contactForm.message.length,
        });
      }
      toast.success("Message sent! We'll get back to you within 24 hours.");
      setContactForm({ name: "", subject: "", message: "" });
    } catch {
      toast.error("Failed to send message. Please try again.");
    } finally {
      setContactLoading(false);
    }
  };

  const { ref: valuePropRef, visible: valuePropVisible } = useFadeIn();
  const { ref: pricingRef, visible: pricingVisible } = useFadeIn();

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      <InfinityCanvas />

      {/* ── Header ─────────────────────────────────────────────────── */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 transition-all duration-300 ${headerBlur ? "glass border-b border-white/8" : ""}`}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--emerald)" }}>
            <Zap size={16} className="text-black" />
          </div>
          <span className="font-bold text-xl tracking-tight">
            fi<span style={{ color: "var(--emerald)" }}>8</span>ness
            <span className="text-xs text-muted-foreground ml-1 font-normal">OS</span>
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a href="#contact" className="hover:text-white transition-colors">Contact</a>
        </nav>
        <Link href="/login">
          <button className="btn-emerald px-5 py-2 text-sm flex items-center gap-2">
            Get Access <ChevronRight size={14} />
          </button>
        </Link>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-20">
        {/* Interactive hero canvas — mouse + scroll reactive grid */}
        <HeroCanvas />
        {/* Bottom fade to black so sections below blend cleanly */}
        <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none" style={{ zIndex: 1, background: "linear-gradient(to bottom, transparent, #000)" }} />

        <div className="relative z-10 max-w-4xl mx-auto">
          {/* Badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-6 ${badgeShake ? "badge-shake" : ""}`}
            style={{ background: "var(--emerald-dim)", border: "1px solid rgba(0,255,102,0.3)", color: "var(--emerald)" }}>
            <Zap size={12} />
            AI-Powered Gym Management
          </div>

          <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6 tracking-tight">
            {heroHeadline.split(" ").map((word, i) =>
              word === "Operating" || word === "System" || word === "Modern" ? (
                <span key={i} style={{ color: "var(--emerald)" }}>{word} </span>
              ) : (
                <span key={i}>{word} </span>
              )
            )}
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 leading-relaxed">
            {heroSubheadline}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <form onSubmit={handleLeadCapture} className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="your@gym.com"
                className="fi8-input px-4 py-3 text-sm w-64"
              />
              <button type="submit" className="btn-emerald px-5 py-3 text-sm flex items-center gap-2" disabled={captureLeadMutation.isPending}>
                <Send size={14} />
                {captureLeadMutation.isPending ? "..." : "Get Early Access"}
              </button>
            </form>
          </div>

          {/* Stats */}
          <div ref={statsRef} className="grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { value: membersRollup.toLocaleString(), label: "Active Members" },
              { value: gymsRollup.toLocaleString(), label: "Gyms Onboarded" },
              { value: `₹${revenueRollup}Cr+`, label: "Revenue Recovered" },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-2xl md:text-3xl font-bold rollup-number" style={{ color: "var(--emerald)" }}>{stat.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-muted-foreground">
          <span className="text-xs">Scroll to explore</span>
          <div className="w-px h-8 bg-gradient-to-b from-emerald-400/50 to-transparent" style={{ background: "linear-gradient(to bottom, var(--emerald), transparent)" }} />
        </div>
      </section>

      {/* ── Value Props ─────────────────────────────────────────────── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Everything your gym needs to <span style={{ color: "var(--emerald)" }}>grow</span></h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">From member acquisition to retention, fi8ness OS handles every operational layer of your fitness business.</p>
          </div>
          <div ref={valuePropRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {VALUE_PROPS.map((prop, i) => (
              <div
                key={i}
                className={`fi8-card p-6 stagger-${i + 1} ${valuePropVisible ? "fade-in-visible" : "fade-in-hidden"}`}
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                  style={{ background: "var(--emerald-dim)", color: "var(--emerald)" }}>
                  {prop.icon}
                </div>
                <h3 className="font-semibold text-lg mb-2">{prop.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{prop.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────── */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Simple, transparent <span style={{ color: "var(--emerald)" }}>pricing</span></h2>
            <p className="text-muted-foreground text-lg">Choose the plan that fits your gym's scale.</p>
          </div>

          {/* Tier selector */}
          <div className="flex justify-center gap-2 mb-8">
            {TIERS.map((tier, i) => (
              <button
                key={i}
                onClick={() => setTierIdx(i)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${tierIdx === i ? "text-black" : "text-muted-foreground hover:text-white border border-white/10"}`}
                style={tierIdx === i ? { background: "var(--emerald)" } : {}}
              >
                {tier.name}
              </button>
            ))}
          </div>

          {/* Member count slider */}
          <div className="max-w-md mx-auto mb-10 fi8-card p-6">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm text-muted-foreground">Members</span>
              <span className="font-bold" style={{ color: "var(--emerald)" }}>{memberCount.toLocaleString()}</span>
            </div>
            <input
              type="range" min={0} max={2500} step={50}
              value={memberCount}
              onChange={e => setMemberCount(Number(e.target.value))}
              className="w-full accent-emerald-400"
              style={{ accentColor: "var(--emerald)" }}
            />
            <div className="mt-4 p-3 rounded-lg text-center" style={{ background: "var(--emerald-dim)" }}>
              <span className="text-xs text-muted-foreground">Estimated monthly savings</span>
              <div className="text-2xl font-bold mt-1" style={{ color: "var(--emerald)" }}>
                ₹{savings.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Pricing cards */}
          <div ref={pricingRef} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TIERS.map((tier, i) => (
              <div
                key={i}
                className={`fi8-card p-6 relative ${pricingVisible ? "fade-in-visible" : "fade-in-hidden"} stagger-${i + 1}`}
                style={tier.highlight ? { border: "1px solid var(--emerald)", boxShadow: "var(--emerald-glow)" } : {}}
              >
                {tier.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold text-black"
                    style={{ background: "var(--emerald)" }}>
                    Most Popular
                  </div>
                )}
                <div className="mb-4">
                  <h3 className="font-bold text-lg">{tier.name}</h3>
                  <p className="text-muted-foreground text-sm mt-1">{tier.desc}</p>
                </div>
                <div className="mb-6">
                  <span className="text-4xl font-bold">{tier.price}</span>
                  <span className="text-muted-foreground text-sm">{tier.period}</span>
                </div>
                <ul className="space-y-2 mb-6">
                  {tier.features.map((f, j) => (
                    <li key={j} className="flex items-center gap-2 text-sm">
                      <Check size={14} style={{ color: "var(--emerald)" }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login">
                  <button
                    className={`w-full py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${tier.highlight ? "btn-emerald" : "border border-white/20 hover:border-white/40 hover:bg-white/5"}`}
                  >
                    {tier.cta}
                  </button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Social Proof ─────────────────────────────────────────────── */}
      <section className="py-16 px-6 border-y border-white/8">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "48,200+", label: "Active Members Managed" },
              { value: "512+", label: "Gyms Onboarded" },
              { value: "₹24Cr+", label: "Revenue Recovered" },
              { value: "99.9%", label: "Platform Uptime" },
            ].map((stat, i) => (
              <div key={i}>
                <div className="text-3xl font-bold mb-1" style={{ color: "var(--emerald)" }}>{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact Form ─────────────────────────────────────────────── */}
      <section id="contact" className="py-24 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4">Get in <span style={{ color: "var(--emerald)" }}>touch</span></h2>
            <p className="text-muted-foreground">Have questions? We'd love to hear from you.</p>
          </div>
          <form onSubmit={handleContactSubmit} className="fi8-card p-8 space-y-4">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Name</label>
              <input
                type="text"
                value={contactForm.name}
                onChange={e => setContactForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Your name"
                className="fi8-input w-full px-4 py-3 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Subject</label>
              <input
                type="text"
                value={contactForm.subject}
                onChange={e => setContactForm(f => ({ ...f, subject: e.target.value }))}
                placeholder="How can we help?"
                className="fi8-input w-full px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Message</label>
              <textarea
                value={contactForm.message}
                onChange={e => setContactForm(f => ({ ...f, message: e.target.value }))}
                placeholder="Tell us about your gym..."
                rows={4}
                className="fi8-input w-full px-4 py-3 text-sm resize-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={contactLoading}
              className="btn-emerald w-full py-3 text-sm flex items-center justify-center gap-2"
            >
              {contactLoading ? "Sending..." : <><Send size={14} /> Send Message</>}
            </button>
          </form>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="py-12 px-6 border-t border-white/8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded flex items-center justify-center" style={{ background: "var(--emerald)" }}>
              <Zap size={12} className="text-black" />
            </div>
            <span className="font-bold">fi<span style={{ color: "var(--emerald)" }}>8</span>ness OS</span>
          </div>
          <p className="text-muted-foreground text-sm">© 2026 fi8ness OS. The Operating System for Modern Gyms.</p>
          <Link href="/login">
            <button className="text-sm flex items-center gap-1" style={{ color: "var(--emerald)" }}>
              Partner Login <ArrowRight size={14} />
            </button>
          </Link>
        </div>
      </footer>
    </div>
  );
}
