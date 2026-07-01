import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Megaphone, Mail, MessageSquare, Smartphone, Bell, Zap, Send, Users, Plus, RefreshCw } from "lucide-react";
import MainLayout from "@/components/MainLayout";

const CHANNELS = [
  { id: "Email", label: "Email", icon: <Mail size={16} />, color: "#3B82F6" },
  { id: "WhatsApp", label: "WhatsApp", icon: <MessageSquare size={16} />, color: "#25D366" },
  { id: "SMS", label: "SMS", icon: <Smartphone size={16} />, color: "#F59E0B" },
  { id: "Push", label: "Push", icon: <Bell size={16} />, color: "#A855F7" },
];

const AUDIENCES = ["All Members", "Active Members", "Expiring Soon", "Trial Leads", "Inactive Members"];

const AI_TEMPLATES = [
  { type: "renewal_reminder", label: "Renewal Reminder" },
  { type: "welcome_new_member", label: "Welcome New Member" },
  { type: "win_back", label: "Win-Back Campaign" },
  { type: "promo_offer", label: "Promo Offer" },
  { type: "milestone_celebration", label: "Milestone Celebration" },
];

export default function CampaignStudio() {
  const [channel, setChannel] = useState<"Email" | "WhatsApp" | "SMS" | "Push">("Email");
  const [audience, setAudience] = useState("All Members");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("");

  const campaignsQuery = trpc.campaigns.list.useQuery();
  const audienceCountQuery = trpc.campaigns.audienceCount.useQuery(audience);
  const settingsQuery = trpc.settings.getAll.useQuery();
  const createMutation = trpc.campaigns.create.useMutation({
    onSuccess: (_data, variables) => {
      if (typeof pendo !== "undefined") {
        pendo.track("campaign_sent", {
          title: variables.title,
          channel: variables.channel,
          audience: variables.audience || "",
          body_length: (variables.body || "").length,
          reach: variables.reach,
        });
      }
      campaignsQuery.refetch();
      toast.success("Campaign sent successfully!");
      setTitle("");
      setBody("");
    },
    onError: () => toast.error("Failed to send campaign."),
  });
  const generateAIMutation = trpc.campaigns.generateWithAI.useMutation();

  const gymName = (settingsQuery.data as Record<string, string> | undefined)?.["gym_name"] ?? "Our Gym";

  const handleGenerateAI = async (templateType: string) => {
    setAiLoading(true);
    setSelectedTemplate(templateType);
    try {
      const result = await generateAIMutation.mutateAsync({ templateType, gymName });
      if (result.success && result.data) {
        setTitle(result.data.title ?? "");
        setBody(result.data.body ?? "");
        if (result.data.channel) setChannel(result.data.channel as typeof channel);
        if (typeof pendo !== "undefined") {
          pendo.track("ai_campaign_generated", {
            template_type: templateType,
            gym_name: gymName,
            success: true,
            generated_channel: result.data.channel || "",
          });
        }
        toast.success("AI template generated!");
      } else {
        if (typeof pendo !== "undefined") {
          pendo.track("ai_campaign_generated", {
            template_type: templateType,
            gym_name: gymName,
            success: false,
            generated_channel: "",
          });
        }
        toast.error("AI generation failed. Please try again.");
      }
    } finally {
      setAiLoading(false);
      setSelectedTemplate("");
    }
  };

  const handleSend = () => {
    if (!title || !body) { toast.error("Please fill in the title and message body."); return; }
    createMutation.mutate({ title, channel, audience, body, reach: audienceCountQuery.data ?? 0 });
  };

  const channelColor = CHANNELS.find(c => c.id === channel)?.color ?? "var(--emerald)";

  return (
    <MainLayout role="partner_admin">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.3)" }}>
            <Megaphone size={20} style={{ color: "#F59E0B" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold">Campaign Studio</h1>
            <p className="text-xs text-muted-foreground">Multi-channel marketing with AI-powered templates</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Compose Panel */}
          <div className="lg:col-span-2 space-y-4">
            {/* Channel Selector */}
            <div className="fi8-card p-4">
              <label className="text-xs text-muted-foreground mb-2 block">Channel</label>
              <div className="grid grid-cols-4 gap-2">
                {CHANNELS.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setChannel(c.id as typeof channel)}
                    className={`flex flex-col items-center gap-1.5 py-3 rounded-lg text-xs font-medium transition-all duration-200 ${channel === c.id ? "text-white" : "text-muted-foreground hover:text-white border border-white/10"}`}
                    style={channel === c.id ? { background: c.color, color: "#fff" } : {}}
                  >
                    {c.icon}
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Audience Selector */}
            <div className="fi8-card p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-muted-foreground">Audience</label>
                <div className="flex items-center gap-1 text-xs" style={{ color: "var(--emerald)" }}>
                  <Users size={12} />
                  <span>{audienceCountQuery.data ?? 0} recipients</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {AUDIENCES.map(a => (
                  <button
                    key={a}
                    onClick={() => setAudience(a)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${audience === a ? "text-black" : "text-muted-foreground hover:text-white border border-white/10"}`}
                    style={audience === a ? { background: "var(--emerald)" } : {}}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Templates */}
            <div className="fi8-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Zap size={14} style={{ color: "var(--emerald)" }} />
                <label className="text-xs text-muted-foreground">AI Template Generator</label>
              </div>
              <div className="flex flex-wrap gap-2">
                {AI_TEMPLATES.map(t => (
                  <button
                    key={t.type}
                    onClick={() => handleGenerateAI(t.type)}
                    disabled={aiLoading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border border-white/10 hover:border-emerald-400/30 hover:bg-emerald-400/5 ${selectedTemplate === t.type && aiLoading ? "opacity-60" : ""}`}
                    style={{ color: selectedTemplate === t.type && aiLoading ? "var(--emerald)" : "" }}
                  >
                    {selectedTemplate === t.type && aiLoading ? "Generating..." : t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Compose */}
            <div className="fi8-card p-4 space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Campaign Title</label>
                <input
                  className="fi8-input w-full px-4 py-3 text-sm"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. 🎉 Exclusive Renewal Offer for You!"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted-foreground">Message Body</label>
                  <span className="text-xs text-muted-foreground">{body.length} chars</span>
                </div>
                <textarea
                  rows={5}
                  className="fi8-input w-full px-4 py-3 text-sm resize-none"
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  placeholder="Write your campaign message here, or use AI templates above..."
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSend}
                  disabled={createMutation.isPending}
                  className="flex-1 btn-emerald py-3 text-sm flex items-center justify-center gap-2"
                  style={{ background: channelColor }}
                >
                  <Send size={14} />
                  {createMutation.isPending ? "Sending..." : `Send via ${channel}`}
                </button>
              </div>
            </div>
          </div>

          {/* Campaign History */}
          <div className="fi8-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm">Campaign History</h3>
              <button onClick={() => campaignsQuery.refetch()} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground">
                <RefreshCw size={14} />
              </button>
            </div>
            {campaignsQuery.isLoading ? (
              <div className="text-sm text-muted-foreground text-center py-4">Loading...</div>
            ) : !campaignsQuery.data?.length ? (
              <div className="text-sm text-muted-foreground text-center py-4">No campaigns yet.</div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {campaignsQuery.data.map(c => {
                  const ch = CHANNELS.find(ch => ch.id === c.channel);
                  return (
                    <div key={c.id} className="p-3 rounded-lg" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <div className="flex items-center gap-2 mb-1">
                        <span style={{ color: ch?.color ?? "var(--emerald)" }}>{ch?.icon}</span>
                        <span className="text-xs font-medium truncate flex-1">{c.title}</span>
                      </div>
                      <div className="text-xs text-muted-foreground mb-1 line-clamp-2">{c.body ?? "—"}</div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{c.audience ?? "All"}</span>
                        <span style={{ color: "var(--emerald)" }}>{c.reach?.toLocaleString() ?? 0} reached</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {c.sentAt ? new Date(c.sentAt).toLocaleDateString() : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
