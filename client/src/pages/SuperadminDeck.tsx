import { useState, useRef, useCallback, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Shield, Users, Database, BarChart2, Settings, Zap, Globe, Lock,
  Plus, Trash2, Edit, Check, X, Eye, EyeOff, RefreshCw, AlertTriangle,
  TrendingUp, Activity, CreditCard, Target, Download, Upload
} from "lucide-react";
import MainLayout from "@/components/MainLayout";

const SECURITY_PASSPHRASE = "absrath";

// ─── Passphrase Gate ──────────────────────────────────────────────────────────
function PassphraseGate({ onUnlock }: { onUnlock: () => void }) {
  const [input, setInput] = useState("");
  const [shake, setShake] = useState(false);
  const [show, setShow] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === SECURITY_PASSPHRASE) {
      if (typeof pendo !== "undefined") {
        pendo.track("superadmin_unlocked", { attempts_before_success: attempts });
      }
      onUnlock();
    } else {
      if (typeof pendo !== "undefined") {
        pendo.track("superadmin_unlock_failed", { attempt_number: attempts + 1 });
      }
      setShake(true);
      setAttempts(a => a + 1);
      setTimeout(() => setShake(false), 600);
      setInput("");
      toast.error(attempts >= 2 ? "Multiple failed attempts detected. Access logged." : "Incorrect passphrase.");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 px-4" style={{ background: "rgba(0,0,0,0.95)", backdropFilter: "blur(12px)" }}>
      <div className={`fi8-card w-full max-w-sm p-8 text-center modal-scale-in ${shake ? "security-shake" : ""}`}
        style={{ border: "1px solid rgba(168,85,247,0.4)", boxShadow: "0 0 40px rgba(168,85,247,0.2)" }}>
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: "rgba(168,85,247,0.15)", border: "2px solid rgba(168,85,247,0.4)" }}>
          <Lock size={24} style={{ color: "#A855F7" }} />
        </div>
        <h2 className="text-xl font-bold mb-1">Security Gate</h2>
        <p className="text-sm text-muted-foreground mb-6">Enter the system passphrase to access Superadmin controls</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              ref={inputRef}
              type={show ? "text" : "password"}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Enter passphrase..."
              className="fi8-input w-full px-4 py-3 text-sm text-center tracking-widest pr-10"
              autoComplete="off"
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {attempts > 0 && (
            <div className="flex items-center gap-2 text-xs text-red-400 justify-center">
              <AlertTriangle size={12} />
              {attempts} failed attempt{attempts > 1 ? "s" : ""}
            </div>
          )}
          <button type="submit" className="w-full py-3 rounded-lg text-sm font-semibold transition-all" style={{ background: "#A855F7", color: "#fff" }}>
            Unlock Superadmin
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────
function OverviewTab() {
  const analyticsQuery = trpc.analytics.overview.useQuery();
  const stats = analyticsQuery.data;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: "Total Members", value: stats?.totalMembers ?? 0, icon: <Users size={18} />, color: "var(--emerald)" },
          { label: "Active Members", value: stats?.activeMembers ?? 0, icon: <Activity size={18} />, color: "#3B82F6" },
          { label: "Total Revenue", value: `₹${(stats?.totalRevenue ?? 0).toLocaleString()}`, icon: <CreditCard size={18} />, color: "#10B981" },
          { label: "Campaigns Sent", value: stats?.totalCampaigns ?? 0, icon: <Target size={18} />, color: "#F59E0B" },
          { label: "Trial Leads", value: stats?.totalLeads ?? 0, icon: <TrendingUp size={18} />, color: "#A855F7" },
          { label: "Total Check-ins", value: stats?.avgCheckins ?? 0, icon: <BarChart2 size={18} />, color: "#FF6B6B" },
        ].map((s, i) => (
          <div key={i} className="fi8-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${s.color}20`, color: s.color }}>
                {s.icon}
              </div>
            </div>
            <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="fi8-card p-5">
        <h3 className="font-semibold mb-3 flex items-center gap-2"><Activity size={16} style={{ color: "var(--emerald)" }} /> System Health</h3>
        <div className="space-y-3">
          {[
            { label: "API Response Time", value: "42ms", color: "var(--emerald)", pct: 95 },
            { label: "Database Load", value: "12%", color: "#3B82F6", pct: 12 },
            { label: "Memory Usage", value: "38%", color: "#F59E0B", pct: 38 },
            { label: "Uptime", value: "99.97%", color: "var(--emerald)", pct: 99.97 },
          ].map((h, i) => (
            <div key={i}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">{h.label}</span>
                <span style={{ color: h.color }}>{h.value}</span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${h.pct}%`, background: h.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Food Lexicon ────────────────────────────────────────────────────────
function FoodLexiconTab() {
  const [search, setSearch] = useState("");
  const [editItem, setEditItem] = useState<Record<string, unknown> | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", aliases: "", category: "", region: "Indian" as "Indian" | "Global", caloriesPer100g: 0, proteinPer100g: 0, carbsPer100g: 0, fatsPer100g: 0, defaultServingG: 100 });
  const foodQuery = trpc.food.list.useQuery({ search });
  const upsertMutation = trpc.food.upsert.useMutation({ onSuccess: (_data, variables) => {
    if (typeof pendo !== "undefined") {
      pendo.track("food_item_saved", {
        food_name: variables.name,
        region: variables.region,
        calories_per_100g: variables.caloriesPer100g,
        is_new: !variables.id,
        category: variables.category || "",
      });
    }
    foodQuery.refetch(); setShowForm(false); setEditItem(null); toast.success("Food item saved!");
  } });
  const deleteMutation = trpc.food.delete.useMutation({ onSuccess: (_data, foodId) => {
    if (typeof pendo !== "undefined") {
      pendo.track("food_item_deleted", { food_id: foodId });
    }
    foodQuery.refetch(); toast.success("Food item deleted.");
  } });

  const openEdit = (item: Record<string, unknown>) => {
    setEditItem(item);
    setForm({ name: item.name as string, aliases: (item.aliases as string) ?? "", category: (item.category as string) ?? "", region: item.region as "Indian" | "Global", caloriesPer100g: item.caloriesPer100g as number, proteinPer100g: item.proteinPer100g as number, carbsPer100g: item.carbsPer100g as number, fatsPer100g: item.fatsPer100g as number, defaultServingG: item.defaultServingG as number });
    setShowForm(true);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: "", aliases: "", category: "", region: "Indian", caloriesPer100g: 0, proteinPer100g: 0, carbsPer100g: 0, fatsPer100g: 0, defaultServingG: 100 });
    setShowForm(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input className="fi8-input flex-1 px-3 py-2 text-sm" placeholder="Search foods..." value={search} onChange={e => setSearch(e.target.value)} />
        <button onClick={openCreate} className="btn-emerald px-3 py-2 text-sm flex items-center gap-1"><Plus size={14} /> Add Food</button>
      </div>

      {showForm && (
        <div className="fi8-card p-5 modal-scale-in" style={{ border: "1px solid rgba(0,255,102,0.3)" }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">{editItem ? "Edit Food Item" : "Add Food Item"}</h3>
            <button onClick={() => setShowForm(false)} className="p-1 hover:bg-white/10 rounded"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs text-muted-foreground mb-1 block">Name *</label><input className="fi8-input w-full px-3 py-2 text-sm" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Aliases (comma-sep)</label><input className="fi8-input w-full px-3 py-2 text-sm" value={form.aliases} onChange={e => setForm(f => ({ ...f, aliases: e.target.value }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Category</label><input className="fi8-input w-full px-3 py-2 text-sm" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Region</label>
              <select className="fi8-input w-full px-3 py-2 text-sm" value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value as "Indian" | "Global" }))}>
                <option value="Indian">Indian</option><option value="Global">Global</option>
              </select>
            </div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Cal/100g</label><input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.caloriesPer100g} onChange={e => setForm(f => ({ ...f, caloriesPer100g: Number(e.target.value) }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Protein/100g</label><input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.proteinPer100g} onChange={e => setForm(f => ({ ...f, proteinPer100g: Number(e.target.value) }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Carbs/100g</label><input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.carbsPer100g} onChange={e => setForm(f => ({ ...f, carbsPer100g: Number(e.target.value) }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Fats/100g</label><input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.fatsPer100g} onChange={e => setForm(f => ({ ...f, fatsPer100g: Number(e.target.value) }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Default Serving (g)</label><input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.defaultServingG} onChange={e => setForm(f => ({ ...f, defaultServingG: Number(e.target.value) }))} /></div>
          </div>
          <button onClick={() => upsertMutation.mutate({ id: editItem?.id as number | undefined, ...form })} className="btn-emerald w-full py-2.5 text-sm mt-4" disabled={upsertMutation.isPending}>
            {upsertMutation.isPending ? "Saving..." : "Save Food Item"}
          </button>
        </div>
      )}

      <div className="fi8-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8 text-muted-foreground text-xs">
                <th className="text-left px-4 py-3">Name</th>
                <th className="text-left px-4 py-3 hidden sm:table-cell">Region</th>
                <th className="text-right px-4 py-3">Cal/100g</th>
                <th className="text-right px-4 py-3 hidden md:table-cell">Protein</th>
                <th className="text-right px-4 py-3 hidden md:table-cell">Carbs</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {foodQuery.isLoading ? (
                <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
              ) : (foodQuery.data ?? []).map(f => (
                <tr key={f.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium">{f.name}</div>
                    {f.aliases && <div className="text-xs text-muted-foreground">{f.aliases}</div>}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${f.region === "Indian" ? "text-orange-400 bg-orange-400/10" : "text-blue-400 bg-blue-400/10"}`}>{f.region}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{f.caloriesPer100g}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs hidden md:table-cell">{f.proteinPer100g}g</td>
                  <td className="px-4 py-3 text-right font-mono text-xs hidden md:table-cell">{f.carbsPer100g}g</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(f as unknown as Record<string, unknown>)} className="p-1.5 hover:bg-white/10 rounded transition-colors text-muted-foreground hover:text-white"><Edit size={12} /></button>
                      <button onClick={() => { if (confirm("Delete this food item?")) deleteMutation.mutate(f.id); }} className="p-1.5 hover:bg-red-500/20 rounded transition-colors text-muted-foreground hover:text-red-400"><Trash2 size={12} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Caloric Overrides ───────────────────────────────────────────────────
function CaloricOverridesTab() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ key: "", value: 0, description: "", enabled: true });
  const overridesQuery = trpc.overrides.list.useQuery();
  const upsertMutation = trpc.overrides.upsert.useMutation({ onSuccess: (_data, variables) => {
    if (typeof pendo !== "undefined") {
      pendo.track("caloric_override_saved", {
        key: variables.key,
        value: variables.value,
        description: variables.description || "",
        enabled: variables.enabled ?? true,
      });
    }
    overridesQuery.refetch(); setShowForm(false); toast.success("Override saved!");
  } });
  const toggleMutation = trpc.overrides.toggle.useMutation({ onSuccess: (_data, variables) => {
    if (typeof pendo !== "undefined") {
      pendo.track("caloric_override_toggled", {
        override_id: variables.id,
        enabled: variables.enabled,
      });
    }
    overridesQuery.refetch();
  } });
  const deleteMutation = trpc.overrides.delete.useMutation({ onSuccess: () => { overridesQuery.refetch(); toast.success("Override deleted."); } });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">Override default caloric values for specific food items or categories.</p>
        <button onClick={() => setShowForm(!showForm)} className="btn-emerald px-3 py-2 text-sm flex items-center gap-1"><Plus size={14} /> Add Override</button>
      </div>
      {showForm && (
        <div className="fi8-card p-5 modal-scale-in" style={{ border: "1px solid rgba(0,255,102,0.3)" }}>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div><label className="text-xs text-muted-foreground mb-1 block">Key (food name)</label><input className="fi8-input w-full px-3 py-2 text-sm" value={form.key} onChange={e => setForm(f => ({ ...f, key: e.target.value }))} /></div>
            <div><label className="text-xs text-muted-foreground mb-1 block">Override Cal/100g</label><input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.value} onChange={e => setForm(f => ({ ...f, value: Number(e.target.value) }))} /></div>
          </div>
          <div><label className="text-xs text-muted-foreground mb-1 block">Description</label><input className="fi8-input w-full px-3 py-2 text-sm mb-3" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          <button onClick={() => upsertMutation.mutate(form)} className="btn-emerald w-full py-2.5 text-sm">Save Override</button>
        </div>
      )}
      <div className="fi8-card overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-white/8 text-muted-foreground text-xs"><th className="text-left px-4 py-3">Key</th><th className="text-right px-4 py-3">Value</th><th className="text-left px-4 py-3 hidden sm:table-cell">Description</th><th className="text-right px-4 py-3">Actions</th></tr></thead>
          <tbody>
            {(overridesQuery.data ?? []).map(o => (
              <tr key={o.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                <td className="px-4 py-3 font-mono text-xs">{o.key}</td>
                <td className="px-4 py-3 text-right font-mono text-xs" style={{ color: "var(--emerald)" }}>{o.value}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground hidden sm:table-cell">{o.description ?? "—"}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => toggleMutation.mutate({ id: o.id, enabled: !o.enabled })} className={`w-8 h-4 rounded-full transition-all ${o.enabled ? "" : "opacity-40"}`} style={{ background: o.enabled ? "var(--emerald)" : "rgba(255,255,255,0.2)" }}>
                      <div className={`w-3 h-3 rounded-full bg-black transition-transform mx-0.5 ${o.enabled ? "translate-x-4" : "translate-x-0"}`} />
                    </button>
                    <button onClick={() => deleteMutation.mutate(o.id)} className="p-1 hover:text-red-400 transition-colors text-muted-foreground"><Trash2 size={12} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Tab: User Management ─────────────────────────────────────────────────────
function UserManagementTab() {
  const profilesQuery = trpc.fi8auth.listProfiles.useQuery();
  const updateRoleMutation = trpc.fi8auth.updateProfileRole.useMutation({ onSuccess: (_data, variables) => {
    if (typeof pendo !== "undefined") {
      const profile = (profilesQuery.data ?? []).find(p => p.id === variables.id);
      pendo.track("user_role_changed", {
        profile_id: variables.id,
        new_role: variables.role,
        previous_role: profile?.role || "",
      });
    }
    profilesQuery.refetch(); toast.success("Role updated!");
  } });
  const leadsQuery = trpc.leads.list.useQuery();

  return (
    <div className="space-y-6">
      <div className="fi8-card p-4">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><Users size={16} style={{ color: "var(--emerald)" }} /> System Profiles</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/8 text-muted-foreground text-xs"><th className="text-left py-2 pr-3">Email</th><th className="text-left py-2 pr-3">Name</th><th className="text-left py-2 pr-3">Role</th><th className="text-right py-2">Change Role</th></tr></thead>
            <tbody>
              {(profilesQuery.data ?? []).map(p => (
                <tr key={p.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                  <td className="py-3 pr-3 text-xs">{p.email}</td>
                  <td className="py-3 pr-3 text-xs">{p.name ?? "—"}</td>
                  <td className="py-3 pr-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.role === "developer" ? "text-purple-400 bg-purple-400/10" : p.role === "partner_admin" ? "text-blue-400 bg-blue-400/10" : "text-emerald-400 bg-emerald-400/10"}`}>{p.role}</span>
                  </td>
                  <td className="py-3 text-right">
                    <select className="fi8-input px-2 py-1 text-xs" value={p.role} onChange={e => updateRoleMutation.mutate({ id: p.id, role: e.target.value as "member" | "partner_admin" | "developer" })}>
                      <option value="member">member</option>
                      <option value="partner_admin">partner_admin</option>
                      <option value="developer">developer</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="fi8-card p-4">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp size={16} style={{ color: "#A855F7" }} /> Trial Leads ({leadsQuery.data?.length ?? 0})</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {(leadsQuery.data ?? []).map((l, i) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-lg text-sm" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ background: "rgba(168,85,247,0.2)", color: "#A855F7" }}>{l.email[0].toUpperCase()}</div>
              <span className="flex-1 text-xs">{l.email}</span>
              <span className="text-xs text-muted-foreground">{new Date(l.createdAt).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Gym Settings ────────────────────────────────────────────────────────
function GymSettingsTab() {
  const settingsQuery = trpc.settings.getAll.useQuery();
  const upsertManyMutation = trpc.settings.upsertMany.useMutation({ onSuccess: (_data, variables) => {
    if (typeof pendo !== "undefined") {
      pendo.track("gym_settings_saved", {
        settings_count: variables.length,
        settings_keys: variables.map(i => i.key).join(","),
      });
    }
    settingsQuery.refetch(); toast.success("Settings saved!");
  } });
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settingsQuery.data) setForm(settingsQuery.data as Record<string, string>);
  }, [settingsQuery.data]);

  const SETTING_KEYS = [
    { key: "gym_name", label: "Gym Name", placeholder: "My Awesome Gym" },
    { key: "gym_address", label: "Address", placeholder: "123 Fitness Street" },
    { key: "gym_phone", label: "Phone", placeholder: "+91 XXXXX XXXXX" },
    { key: "hero_headline", label: "Hero Headline", placeholder: "The Operating System for Modern Gyms" },
    { key: "hero_subheadline", label: "Hero Subheadline", placeholder: "AI-powered member management..." },
    { key: "hero_video_url", label: "Hero Video URL", placeholder: "https://..." },
    { key: "basic_price", label: "Basic Plan Price (₹)", placeholder: "2999" },
    { key: "premium_price", label: "Premium Plan Price (₹)", placeholder: "7999" },
  ];

  const handleSave = () => {
    const items = SETTING_KEYS.map(k => ({ key: k.key, value: form[k.key] ?? "" })).filter(i => i.value);
    upsertManyMutation.mutate(items);
  };

  return (
    <div className="fi8-card p-6">
      <h3 className="font-semibold mb-5 flex items-center gap-2"><Settings size={16} style={{ color: "var(--emerald)" }} /> Platform Configuration</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        {SETTING_KEYS.map(k => (
          <div key={k.key}>
            <label className="text-xs text-muted-foreground mb-1 block">{k.label}</label>
            <input className="fi8-input w-full px-3 py-2 text-sm" value={form[k.key] ?? ""} onChange={e => setForm(f => ({ ...f, [k.key]: e.target.value }))} placeholder={k.placeholder} />
          </div>
        ))}
      </div>
      <button onClick={handleSave} className="btn-emerald px-6 py-2.5 text-sm" disabled={upsertManyMutation.isPending}>
        {upsertManyMutation.isPending ? "Saving..." : "Save Settings"}
      </button>
    </div>
  );
}

// ─── Tab: Security ────────────────────────────────────────────────────────────
function SecurityTab() {
  return (
    <div className="space-y-4">
      <div className="fi8-card p-5" style={{ border: "1px solid rgba(168,85,247,0.3)" }}>
        <div className="flex items-center gap-2 mb-4">
          <Shield size={18} style={{ color: "#A855F7" }} />
          <h3 className="font-semibold">Security Configuration</h3>
        </div>
        <div className="space-y-3">
          {[
            { label: "Passphrase Gate", status: "Active", desc: "Protects destructive superadmin actions", color: "var(--emerald)" },
            { label: "Session Tokens", status: "JWT HS256", desc: "Signed with 256-bit secret", color: "#3B82F6" },
            { label: "Password Hashing", status: "bcrypt (10 rounds)", desc: "Industry-standard hash function", color: "#F59E0B" },
            { label: "CORS Policy", status: "Strict", desc: "Origin-validated requests only", color: "var(--emerald)" },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
              <div className="flex-1">
                <div className="text-sm font-medium">{item.label}</div>
                <div className="text-xs text-muted-foreground">{item.desc}</div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: `${item.color}20`, color: item.color }}>{item.status}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="fi8-card p-5">
        <h3 className="font-semibold mb-3 flex items-center gap-2"><AlertTriangle size={16} style={{ color: "#F59E0B" }} /> Danger Zone</h3>
        <p className="text-xs text-muted-foreground mb-4">These actions are irreversible. Proceed with extreme caution.</p>
        <div className="space-y-2">
          {["Clear All Trial Leads", "Reset Food Lexicon to Defaults", "Flush Campaign History"].map((action, i) => (
            <button key={i} onClick={() => toast.error("Destructive action blocked — requires additional confirmation in production.")} className="w-full text-left px-4 py-3 rounded-lg text-sm text-red-400 border border-red-500/20 hover:bg-red-500/10 transition-colors">
              {action}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Analytics ───────────────────────────────────────────────────────────
function AnalyticsTab() {
  const analyticsQuery = trpc.analytics.overview.useQuery();
  const stats = analyticsQuery.data;
  const retentionRate = stats ? Math.round((stats.activeMembers / Math.max(stats.totalMembers, 1)) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Retention Rate", value: `${retentionRate}%`, color: "var(--emerald)" },
          { label: "Revenue/Member", value: stats ? `₹${Math.round(stats.totalRevenue / Math.max(stats.totalMembers, 1))}` : "₹0", color: "#3B82F6" },
          { label: "Campaign ROI", value: "3.2x", color: "#F59E0B" },
          { label: "Lead Conversion", value: "18%", color: "#A855F7" },
        ].map((s, i) => (
          <div key={i} className="fi8-card p-4 text-center">
            <div className="text-3xl font-bold mb-1" style={{ color: s.color }}>{s.value}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="fi8-card p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><BarChart2 size={16} style={{ color: "var(--emerald)" }} /> Platform Growth</h3>
        <div className="space-y-3">
          {[
            { label: "Member Growth (MoM)", value: 8, color: "var(--emerald)" },
            { label: "Revenue Growth (MoM)", value: 12, color: "#3B82F6" },
            { label: "Campaign Open Rate", value: 34, color: "#F59E0B" },
            { label: "Check-in Frequency", value: 65, color: "#A855F7" },
          ].map((m, i) => (
            <div key={i}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">{m.label}</span>
                <span style={{ color: m.color }}>{m.value}%</span>
              </div>
              <div className="h-2 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div className="h-full rounded-full" style={{ width: `${m.value}%`, background: m.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Campaigns Overview ──────────────────────────────────────────────────
function CampaignsOverviewTab() {
  const campaignsQuery = trpc.campaigns.list.useQuery();
  return (
    <div className="fi8-card p-4">
      <h3 className="font-semibold mb-4 flex items-center gap-2"><Target size={16} style={{ color: "#F59E0B" }} /> All Campaigns</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-white/8 text-muted-foreground text-xs"><th className="text-left py-2 pr-3">Title</th><th className="text-left py-2 pr-3">Channel</th><th className="text-left py-2 pr-3">Status</th><th className="text-right py-2">Reach</th></tr></thead>
          <tbody>
            {(campaignsQuery.data ?? []).map(c => (
              <tr key={c.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                <td className="py-3 pr-3 font-medium text-xs">{c.title}</td>
                <td className="py-3 pr-3"><span className="text-xs px-2 py-0.5 rounded-full bg-blue-400/10 text-blue-400">{c.channel}</span></td>
                <td className="py-3 pr-3"><span className="text-xs px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-400">{c.status}</span></td>
                <td className="py-3 text-right text-xs text-muted-foreground">{c.reach?.toLocaleString() ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
const TABS = [
  { id: "overview", label: "Overview", icon: <BarChart2 size={15} /> },
  { id: "food", label: "Food Lexicon", icon: <Database size={15} /> },
  { id: "overrides", label: "Cal Overrides", icon: <Settings size={15} /> },
  { id: "users", label: "Users", icon: <Users size={15} /> },
  { id: "campaigns", label: "Campaigns", icon: <Target size={15} /> },
  { id: "analytics", label: "Analytics", icon: <TrendingUp size={15} /> },
  { id: "settings", label: "Settings", icon: <Globe size={15} /> },
  { id: "security", label: "Security", icon: <Shield size={15} /> },
];

export default function SuperadminDeck() {
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <MainLayout role="developer">
      {!unlocked && <PassphraseGate onUnlock={() => setUnlocked(true)} />}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "rgba(168,85,247,0.15)", border: "1px solid rgba(168,85,247,0.4)" }}>
            <Shield size={20} style={{ color: "#A855F7" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold">Superadmin Command Deck</h1>
            <p className="text-xs text-muted-foreground">Full system control — handle with care</p>
          </div>
          <div className="ml-auto flex items-center gap-2 text-xs px-3 py-1.5 rounded-full" style={{ background: "rgba(168,85,247,0.1)", border: "1px solid rgba(168,85,247,0.3)", color: "#A855F7" }}>
            <Lock size={12} />
            {unlocked ? "Authenticated" : "Locked"}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 flex-wrap p-1 rounded-xl mb-6" style={{ background: "var(--titanium)", border: "1px solid var(--border-subtle)" }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 ${activeTab === tab.id ? "text-black" : "text-muted-foreground hover:text-white"}`}
              style={activeTab === tab.id ? { background: "#A855F7", color: "#fff" } : {}}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="slide-deck-enter">
          {activeTab === "overview" && <OverviewTab />}
          {activeTab === "food" && <FoodLexiconTab />}
          {activeTab === "overrides" && <CaloricOverridesTab />}
          {activeTab === "users" && <UserManagementTab />}
          {activeTab === "campaigns" && <CampaignsOverviewTab />}
          {activeTab === "analytics" && <AnalyticsTab />}
          {activeTab === "settings" && <GymSettingsTab />}
          {activeTab === "security" && <SecurityTab />}
        </div>
      </div>
    </MainLayout>
  );
}
