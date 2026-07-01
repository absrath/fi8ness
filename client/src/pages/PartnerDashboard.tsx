import { useState, useEffect, useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Users, Activity, CreditCard, Target, Tag, Plus, Search,
  CheckCircle, AlertCircle, Clock, TrendingUp, TrendingDown,
  Edit, Trash2, X, ChevronDown, Filter, RefreshCw, Zap
} from "lucide-react";
import MainLayout from "@/components/MainLayout";

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ title, value, sub, icon, color = "var(--emerald)", trend }: {
  title: string; value: string | number; sub?: string; icon: React.ReactNode; color?: string; trend?: number;
}) {
  return (
    <div className="fi8-card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${color}20`, color }}>
          {icon}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs ${trend >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="text-2xl font-bold mb-1" style={{ color }}>{value}</div>
      <div className="text-sm font-medium">{title}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

// ─── Member Modal ─────────────────────────────────────────────────────────────
function MemberModal({ member, onClose, onSave }: {
  member: Record<string, unknown> | null;
  onClose: () => void;
  onSave: (data: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState({
    name: (member?.name as string) ?? "",
    email: (member?.email as string) ?? "",
    phone: (member?.phone as string) ?? "",
    age: (member?.age as number | string) ?? "",
    plan: (member?.plan as string) ?? "Basic",
    status: (member?.status as string) ?? "active",
    goal: (member?.goal as string) ?? "",
    notes: (member?.notes as string) ?? "",
    joinDate: member?.joinDate ? new Date(member.joinDate as string).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
    membershipEnd: member?.membershipEnd ? new Date(member.membershipEnd as string).toISOString().split("T")[0] : "",
  });

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 px-4" style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}>
      <div className="fi8-card w-full max-w-lg p-6 modal-scale-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">{member ? "Edit Member" : "Add Member"}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"><X size={18} /></button>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Name *</label>
              <input className="fi8-input w-full px-3 py-2 text-sm" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
              <input className="fi8-input w-full px-3 py-2 text-sm" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 XXXXX XXXXX" />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Email</label>
            <input type="email" className="fi8-input w-full px-3 py-2 text-sm" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="member@email.com" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Plan</label>
              <select className="fi8-input w-full px-3 py-2 text-sm" value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))}>
                <option value="Basic">Basic</option>
                <option value="Premium">Premium</option>
                <option value="Elite">Elite</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Status</label>
              <select className="fi8-input w-full px-3 py-2 text-sm" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Age</label>
              <input type="number" className="fi8-input w-full px-3 py-2 text-sm" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} placeholder="25" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Join Date</label>
              <input type="date" className="fi8-input w-full px-3 py-2 text-sm" value={form.joinDate} onChange={e => setForm(f => ({ ...f, joinDate: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Membership End</label>
              <input type="date" className="fi8-input w-full px-3 py-2 text-sm" value={form.membershipEnd} onChange={e => setForm(f => ({ ...f, membershipEnd: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Goal</label>
            <input className="fi8-input w-full px-3 py-2 text-sm" value={form.goal} onChange={e => setForm(f => ({ ...f, goal: e.target.value }))} placeholder="Weight loss, muscle gain..." />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Notes</label>
            <textarea rows={2} className="fi8-input w-full px-3 py-2 text-sm resize-none" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Internal notes..." />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-lg text-sm border border-white/20 hover:bg-white/5 transition-all">Cancel</button>
          <button onClick={() => onSave(form)} className="flex-1 btn-emerald py-2.5 text-sm">Save Member</button>
        </div>
      </div>
    </div>
  );
}

// ─── Retention Radar ──────────────────────────────────────────────────────────
function RetentionRadar({ atRiskMembers }: { atRiskMembers: { id: number; name: string; membershipEnd: Date | null | string; plan: string }[] }) {
  return (
    <div className="fi8-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Target size={18} style={{ color: "#F59E0B" }} />
        <h2 className="font-semibold">Retention Radar</h2>
        <span className="text-xs px-2 py-0.5 rounded-full text-black font-medium ml-auto" style={{ background: "#F59E0B" }}>
          {atRiskMembers.length} at risk
        </span>
      </div>
      {atRiskMembers.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center py-4">
          <CheckCircle size={24} className="mx-auto mb-2" style={{ color: "var(--emerald)" }} />
          All members are in good standing!
        </div>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {atRiskMembers.map(m => {
            const daysLeft = m.membershipEnd
              ? Math.ceil((new Date(m.membershipEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null;
            return (
              <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ background: "rgba(245,158,11,0.2)", color: "#F59E0B" }}>
                  {m.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{m.name}</div>
                  <div className="text-xs text-muted-foreground">{m.plan} plan</div>
                </div>
                <div className="text-xs font-medium" style={{ color: "#F59E0B" }}>
                  {daysLeft !== null ? `${daysLeft}d left` : "Expired"}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Coupon Matrix ────────────────────────────────────────────────────────────
function CouponMatrix() {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ code: "", discountType: "percent" as "percent" | "flat", discountValue: 10, expiryDate: "", usageLimit: 100 });
  const couponsQuery = trpc.coupons.list.useQuery();
  const createMutation = trpc.coupons.create.useMutation({ onSuccess: (_data, variables) => {
    if (typeof pendo !== "undefined") {
      pendo.track("coupon_created", {
        code: variables.code,
        discount_type: variables.discountType,
        discount_value: variables.discountValue,
        expiry_date: variables.expiryDate || "",
        usage_limit: variables.usageLimit,
      });
    }
    couponsQuery.refetch(); setShowCreate(false); toast.success("Coupon created!");
  } });
  const deleteMutation = trpc.coupons.delete.useMutation({ onSuccess: (_data, couponId) => {
    if (typeof pendo !== "undefined") {
      pendo.track("coupon_deleted", { coupon_id: couponId });
    }
    couponsQuery.refetch(); toast.success("Coupon deleted.");
  } });

  return (
    <div className="fi8-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Tag size={18} style={{ color: "#A855F7" }} />
        <h2 className="font-semibold">Smart Coupons</h2>
        <button onClick={() => setShowCreate(!showCreate)} className="ml-auto p-1.5 rounded-lg hover:bg-white/10 transition-colors" style={{ color: "#A855F7" }}>
          <Plus size={16} />
        </button>
      </div>

      {showCreate && (
        <div className="mb-4 p-4 rounded-lg" style={{ background: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.2)" }}>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <input className="fi8-input px-3 py-2 text-xs" placeholder="COUPON CODE" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
            <select className="fi8-input px-3 py-2 text-xs" value={form.discountType} onChange={e => setForm(f => ({ ...f, discountType: e.target.value as "percent" | "flat" }))}>
              <option value="percent">% Off</option>
              <option value="flat">₹ Off</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <input type="number" className="fi8-input px-3 py-2 text-xs" placeholder="Discount value" value={form.discountValue} onChange={e => setForm(f => ({ ...f, discountValue: Number(e.target.value) }))} />
            <input type="date" className="fi8-input px-3 py-2 text-xs" value={form.expiryDate} onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))} />
          </div>
          <button onClick={() => createMutation.mutate(form)} className="btn-emerald w-full py-2 text-xs" disabled={createMutation.isPending}>
            Create Coupon
          </button>
        </div>
      )}

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {(couponsQuery.data ?? []).map(c => (
          <div key={c.id} className="flex items-center gap-3 p-2 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
            <code className="text-xs font-mono px-2 py-1 rounded" style={{ background: "rgba(168,85,247,0.15)", color: "#A855F7" }}>{c.code}</code>
            <span className="text-xs text-muted-foreground flex-1">
              {c.discountType === "percent" ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
            </span>
            <button onClick={() => deleteMutation.mutate(c.id)} className="p-1 hover:text-red-400 transition-colors text-muted-foreground">
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function PartnerDashboard() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Record<string, unknown> | null>(null);
  const [activeTab, setActiveTab] = useState<"members" | "checkins" | "billing">("members");

  const statsQuery = trpc.members.stats.useQuery();
  const membersQuery = trpc.members.list.useQuery({ search, status: statusFilter, plan: planFilter, page, pageSize: 10 });
  const atRiskQuery = trpc.members.atRisk.useQuery();
  const attendanceQuery = trpc.attendance.list.useQuery({ date: new Date().toISOString().split("T")[0] });
  const billingQuery = trpc.billing.list.useQuery({ status: "all" });
  const upsertMutation = trpc.members.upsert.useMutation({
    onSuccess: (_data, variables) => {
      if (typeof pendo !== "undefined") {
        if (variables.id) {
          pendo.track("member_updated", {
            member_id: variables.id,
            plan: variables.plan,
            status: variables.status,
          });
        } else {
          pendo.track("member_created", {
            plan: variables.plan,
            status: variables.status,
            has_email: Boolean(variables.email),
            has_phone: Boolean(variables.phone),
            goal: variables.goal || "",
          });
        }
      }
      membersQuery.refetch(); statsQuery.refetch(); setShowMemberModal(false); setEditingMember(null); toast.success("Member saved!");
    }
  });
  const deleteMutation = trpc.members.delete.useMutation({
    onSuccess: (_data, memberId) => {
      if (typeof pendo !== "undefined") {
        pendo.track("member_deleted", { member_id: memberId });
      }
      membersQuery.refetch(); statsQuery.refetch(); toast.success("Member removed.");
    }
  });
  const checkinMutation = trpc.attendance.checkin.useMutation({
    onSuccess: (_data, variables) => {
      if (typeof pendo !== "undefined") {
        const member = members.find(m => m.id === variables.memberId);
        pendo.track("member_checked_in", {
          member_id: variables.memberId,
          member_plan: member?.plan || "",
        });
      }
      attendanceQuery.refetch(); statsQuery.refetch(); toast.success("Check-in recorded!");
    }
  });
  const markPaidMutation = trpc.billing.markPaid.useMutation({
    onSuccess: (_data, billingId) => {
      if (typeof pendo !== "undefined") {
        const entry = (billingQuery.data ?? []).find(b => b.id === billingId);
        pendo.track("payment_marked_paid", {
          billing_id: billingId,
          member_id: entry?.memberId ?? 0,
          amount: entry?.amount ?? 0,
          previous_status: entry?.status ?? "",
        });
      }
      billingQuery.refetch(); statsQuery.refetch(); toast.success("Payment marked as paid!");
    }
  });

  const stats = statsQuery.data;
  const members = membersQuery.data?.data ?? [];
  const total = membersQuery.data?.total ?? 0;
  const totalPages = Math.ceil(total / 10);

  const searchTrackMountRef = useRef(true);
  useEffect(() => {
    if (searchTrackMountRef.current) {
      searchTrackMountRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (typeof pendo !== "undefined") {
        pendo.track("member_search_executed", {
          search_query: search,
          status_filter: statusFilter,
          plan_filter: planFilter,
          results_count: total,
          page,
        });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [search, statusFilter, planFilter]);

  const handleSaveMember = (data: Record<string, unknown>) => {
    upsertMutation.mutate({
      id: editingMember?.id as number | undefined,
      name: data.name as string,
      email: data.email as string,
      phone: data.phone as string,
      age: data.age ? Number(data.age) : undefined,
      plan: data.plan as "Basic" | "Premium" | "Elite",
      status: data.status as "active" | "inactive" | "expired",
      goal: data.goal as string,
      notes: data.notes as string,
      joinDate: data.joinDate as string,
      membershipEnd: data.membershipEnd as string,
    });
  };

  const planColor = (plan: string) => {
    if (plan === "Elite") return "#A855F7";
    if (plan === "Premium") return "#3B82F6";
    return "var(--emerald)";
  };

  const statusColor = (status: string) => {
    if (status === "active") return "var(--emerald)";
    if (status === "expired") return "#FF4444";
    return "#F59E0B";
  };

  return (
    <MainLayout role="partner_admin">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <StatCard title="Total Members" value={stats?.total ?? 0} icon={<Users size={18} />} trend={8} />
          <StatCard title="Active" value={stats?.active ?? 0} icon={<CheckCircle size={18} />} color="var(--emerald)" />
          <StatCard title="At Risk" value={stats?.atRisk ?? 0} icon={<AlertCircle size={18} />} color="#F59E0B" />
          <StatCard title="Today Check-ins" value={stats?.todayCheckins ?? 0} icon={<Activity size={18} />} color="#3B82F6" />
          <StatCard title="Outstanding Dues" value={`₹${(stats?.outstandingDues ?? 0).toLocaleString()}`} icon={<CreditCard size={18} />} color="#FF4444" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Panel */}
          <div className="lg:col-span-2">
            {/* Tab Bar */}
            <div className="flex gap-1 p-1 rounded-xl mb-4" style={{ background: "var(--titanium)", border: "1px solid var(--border-subtle)" }}>
              {(["members", "checkins", "billing"] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-all duration-200 ${activeTab === tab ? "text-black" : "text-muted-foreground hover:text-white"}`}
                  style={activeTab === tab ? { background: "var(--emerald)" } : {}}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Members Tab */}
            {activeTab === "members" && (
              <div className="fi8-card p-4">
                <div className="flex flex-wrap gap-2 mb-4">
                  <div className="relative flex-1 min-w-40">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input className="fi8-input w-full pl-9 pr-3 py-2 text-sm" placeholder="Search members..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
                  </div>
                  <select className="fi8-input px-3 py-2 text-sm" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="expired">Expired</option>
                  </select>
                  <select className="fi8-input px-3 py-2 text-sm" value={planFilter} onChange={e => { setPlanFilter(e.target.value); setPage(1); }}>
                    <option value="all">All Plans</option>
                    <option value="Basic">Basic</option>
                    <option value="Premium">Premium</option>
                    <option value="Elite">Elite</option>
                  </select>
                  <button onClick={() => { setEditingMember(null); setShowMemberModal(true); }} className="btn-emerald px-3 py-2 text-sm flex items-center gap-1">
                    <Plus size={14} /> Add
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/8 text-muted-foreground text-xs">
                        <th className="text-left py-2 pr-3">Name</th>
                        <th className="text-left py-2 pr-3 hidden sm:table-cell">Plan</th>
                        <th className="text-left py-2 pr-3">Status</th>
                        <th className="text-left py-2 pr-3 hidden md:table-cell">Visits</th>
                        <th className="text-right py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {membersQuery.isLoading ? (
                        <tr><td colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                      ) : members.length === 0 ? (
                        <tr><td colSpan={5} className="text-center py-8 text-muted-foreground">No members found</td></tr>
                      ) : members.map(m => (
                        <tr key={m.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                                style={{ background: `${planColor(m.plan)}20`, color: planColor(m.plan) }}>
                                {m.name[0]}
                              </div>
                              <div>
                                <div className="font-medium">{m.name}</div>
                                <div className="text-xs text-muted-foreground hidden sm:block">{m.phone ?? m.email ?? "—"}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 hidden sm:table-cell">
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: `${planColor(m.plan)}20`, color: planColor(m.plan) }}>{m.plan}</span>
                          </td>
                          <td className="py-3 pr-3">
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium capitalize" style={{ background: `${statusColor(m.status)}20`, color: statusColor(m.status) }}>{m.status}</span>
                          </td>
                          <td className="py-3 pr-3 hidden md:table-cell text-muted-foreground">{m.visits ?? 0}</td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => checkinMutation.mutate({ memberId: m.id })} className="p-1.5 rounded hover:bg-emerald-500/20 transition-colors" title="Check in" style={{ color: "var(--emerald)" }}>
                                <Activity size={14} />
                              </button>
                              <button onClick={() => { setEditingMember(m as unknown as Record<string, unknown>); setShowMemberModal(true); }} className="p-1.5 rounded hover:bg-white/10 transition-colors text-muted-foreground hover:text-white">
                                <Edit size={14} />
                              </button>
                              <button onClick={() => { if (confirm("Delete this member?")) deleteMutation.mutate(m.id); }} className="p-1.5 rounded hover:bg-red-500/20 transition-colors text-muted-foreground hover:text-red-400">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 text-sm">
                    <span className="text-muted-foreground">{total} members</span>
                    <div className="flex gap-2">
                      <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 rounded border border-white/20 disabled:opacity-40 hover:bg-white/5 transition-colors">Prev</button>
                      <span className="px-3 py-1">{page}/{totalPages}</span>
                      <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded border border-white/20 disabled:opacity-40 hover:bg-white/5 transition-colors">Next</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Check-ins Tab */}
            {activeTab === "checkins" && (
              <div className="fi8-card p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Today's Check-ins</h3>
                  <button onClick={() => attendanceQuery.refetch()} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground">
                    <RefreshCw size={14} />
                  </button>
                </div>
                {attendanceQuery.isLoading ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">Loading...</div>
                ) : !attendanceQuery.data?.length ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">No check-ins today yet.</div>
                ) : (
                  <div className="space-y-2">
                    {attendanceQuery.data.map((log, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: "var(--emerald-dim)", color: "var(--emerald)" }}>
                          {(log.member as { name: string } | null)?.name?.[0] ?? "?"}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium">{(log.member as { name: string } | null)?.name ?? "Unknown"}</div>
                          <div className="text-xs text-muted-foreground">{(log.member as { plan: string } | null)?.plan ?? "—"}</div>
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock size={10} />
                          {new Date(log.checkinAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Billing Tab */}
            {activeTab === "billing" && (
              <div className="fi8-card p-4">
                <h3 className="font-semibold mb-4">Billing & Dues</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/8 text-muted-foreground text-xs">
                        <th className="text-left py-2 pr-3">Member</th>
                        <th className="text-left py-2 pr-3">Amount</th>
                        <th className="text-left py-2 pr-3">Status</th>
                        <th className="text-right py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billingQuery.isLoading ? (
                        <tr><td colSpan={4} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                      ) : (billingQuery.data ?? []).map(b => (
                        <tr key={b.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                          <td className="py-3 pr-3 font-medium">{(b.member as { name: string } | null)?.name ?? "—"}</td>
                          <td className="py-3 pr-3">₹{b.amount.toLocaleString()}</td>
                          <td className="py-3 pr-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${b.status === "paid" ? "text-emerald-400 bg-emerald-400/10" : b.status === "overdue" ? "text-red-400 bg-red-400/10" : "text-yellow-400 bg-yellow-400/10"}`}>
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            {b.status !== "paid" && (
                              <button onClick={() => markPaidMutation.mutate(b.id)} className="text-xs px-3 py-1 rounded-lg btn-emerald" disabled={markPaidMutation.isPending}>
                                Mark Paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="space-y-4">
            <RetentionRadar atRiskMembers={(atRiskQuery.data ?? []).map(m => ({ id: m.id, name: m.name, membershipEnd: m.membershipEnd, plan: m.plan }))} />
            <CouponMatrix />
          </div>
        </div>
      </div>

      {showMemberModal && (
        <MemberModal
          member={editingMember}
          onClose={() => { setShowMemberModal(false); setEditingMember(null); }}
          onSave={handleSaveMember}
        />
      )}
    </MainLayout>
  );
}
