import { useState, useEffect, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Dumbbell, Activity, Utensils, Calendar, CheckSquare, Square, Zap, TrendingUp, Clock } from "lucide-react";
import MainLayout from "@/components/MainLayout";
import { useFi8Auth } from "@/contexts/AuthContext";

// ─── NLP Food Lexicon (client-side) ──────────────────────────────────────────
const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  half: 0.5, a: 1, an: 1, couple: 2, few: 3,
};

function extractQtyGrams(text: string, defaultServing: number): number {
  const lower = text.toLowerCase();
  // Metric units
  const kgMatch = lower.match(/(\d+(?:\.\d+)?)\s*kg/);
  if (kgMatch) return parseFloat(kgMatch[1]) * 1000;
  const gMatch = lower.match(/(\d+(?:\.\d+)?)\s*g(?:rams?)?/);
  if (gMatch) return parseFloat(gMatch[1]);
  const mlMatch = lower.match(/(\d+(?:\.\d+)?)\s*ml/);
  if (mlMatch) return parseFloat(mlMatch[1]);
  const cupMatch = lower.match(/(\d+(?:\.\d+)?)\s*cup/);
  if (cupMatch) return parseFloat(cupMatch[1]) * 240;
  const plateMatch = lower.match(/(\d+(?:\.\d+)?)\s*plate/);
  if (plateMatch) return parseFloat(plateMatch[1]) * 300;
  const bowlMatch = lower.match(/(\d+(?:\.\d+)?)\s*bowl/);
  if (bowlMatch) return parseFloat(bowlMatch[1]) * 200;
  // Numeric count
  const numMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (numMatch) {
    const count = parseFloat(numMatch[1]);
    return count <= 10 ? count * defaultServing : count;
  }
  // Word numbers
  for (const [word, val] of Object.entries(WORD_NUMBERS)) {
    if (lower.includes(word)) return val * defaultServing;
  }
  return defaultServing;
}

interface FoodItem {
  name: string;
  aliases: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatsPer100g: number;
  defaultServingG: number;
}

interface ParsedMacros {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  items: string[];
}

function parseNlpMacros(input: string, lexicon: FoodItem[]): ParsedMacros {
  const result: ParsedMacros = { calories: 0, protein: 0, carbs: 0, fats: 0, items: [] };
  if (!input.trim() || !lexicon.length) return result;

  const lower = input.toLowerCase();
  const segments = lower.split(/[,\n]+/);

  for (const segment of segments) {
    const seg = segment.trim();
    if (!seg) continue;
    let matched = false;
    for (const food of lexicon) {
      const names = [food.name.toLowerCase(), ...(food.aliases ?? "").toLowerCase().split(",").map(a => a.trim())].filter(Boolean);
      for (const name of names) {
        if (seg.includes(name)) {
          const grams = extractQtyGrams(seg, food.defaultServingG);
          const factor = grams / 100;
          result.calories += food.caloriesPer100g * factor;
          result.protein += food.proteinPer100g * factor;
          result.carbs += food.carbsPer100g * factor;
          result.fats += food.fatsPer100g * factor;
          result.items.push(`${seg} (~${Math.round(grams)}g ${food.name})`);
          matched = true;
          break;
        }
      }
      if (matched) break;
    }
    if (!matched && seg.length > 2) {
      // Fallback heuristic
      const wordCount = seg.split(" ").length;
      result.calories += wordCount * 45;
      result.protein += wordCount * 3;
      result.carbs += wordCount * 7;
      result.fats += wordCount * 1.5;
      result.items.push(seg);
    }
  }

  return {
    calories: Math.round(result.calories),
    protein: Math.round(result.protein * 10) / 10,
    carbs: Math.round(result.carbs * 10) / 10,
    fats: Math.round(result.fats * 10) / 10,
    items: result.items,
  };
}

// ─── Progress Ring ────────────────────────────────────────────────────────────
function ProgressRing({ value, max, color, label, unit = "" }: { value: number; max: number; color: string; label: string; unit?: string }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(value / max, 1);
  const offset = circumference * (1 - progress);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-20 h-20">
        <svg width="80" height="80" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle
            cx="40" cy="40" r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="progress-ring-circle"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-bold leading-none">{Math.round(value)}</span>
          {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
        </div>
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

// ─── Weekly Bar Chart ─────────────────────────────────────────────────────────
function WeeklyChart({ logs }: { logs: { loggedAt: Date | string; totalCalories: number | null }[] }) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  const weekData = days.map((day, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (today.getDay() - i + 7) % 7);
    const dayLogs = logs.filter(l => {
      const d = new Date(l.loggedAt);
      return d.getDate() === date.getDate() && d.getMonth() === date.getMonth();
    });
    const total = dayLogs.reduce((sum, l) => sum + (l.totalCalories ?? 0), 0);
    return { day, total };
  });
  const maxCal = Math.max(...weekData.map(d => d.total), 1);
  return (
    <div className="flex items-end gap-2 h-24">
      {weekData.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div
            className="w-full rounded-t-sm transition-all duration-300"
            style={{
              height: `${Math.max((d.total / maxCal) * 80, 4)}px`,
              background: d.total > 0 ? "var(--emerald)" : "rgba(255,255,255,0.08)",
              opacity: d.total > 0 ? 1 : 0.3,
            }}
          />
          <span className="text-xs text-muted-foreground">{d.day[0]}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Crowd Meter ──────────────────────────────────────────────────────────────
function CrowdMeter() {
  const [occupancy, setOccupancy] = useState(42);
  useEffect(() => {
    const interval = setInterval(() => {
      setOccupancy(prev => Math.max(5, Math.min(100, prev + (Math.random() - 0.5) * 10)));
    }, 3000);
    return () => clearInterval(interval);
  }, []);
  const level = occupancy < 25 ? { label: "Empty", color: "#00FF66" }
    : occupancy < 50 ? { label: "Comfortable", color: "#3B82F6" }
    : occupancy < 75 ? { label: "Busy", color: "#F59E0B" }
    : { label: "Peak", color: "#FF4444" };
  return (
    <div className="fi8-card p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium">Live Crowd Meter</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${occupancy >= 75 ? "pulse-peak" : ""}`}
          style={{ background: `${level.color}20`, color: level.color, border: `1px solid ${level.color}40` }}>
          {level.label}
        </span>
      </div>
      <div className="relative h-2 rounded-full mb-2" style={{ background: "rgba(255,255,255,0.08)" }}>
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-1000"
          style={{ width: `${occupancy}%`, background: level.color }}
        />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{Math.round(occupancy)}% capacity</span>
        <span>Updates every 3s</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MemberDashboard() {
  const { user } = useFi8Auth();
  const memberId = 1; // Demo member ID

  const [nlpInput, setNlpInput] = useState("");
  const [parsed, setParsed] = useState<ParsedMacros | null>(null);
  const [selectedDay, setSelectedDay] = useState(() => {
    const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    return days[new Date().getDay()];
  });
  const [exerciseStates, setExerciseStates] = useState<Record<number, boolean>>({});

  const foodQuery = trpc.food.list.useQuery();
  const weeklyLogsQuery = trpc.nutrition.weeklyLogs.useQuery(memberId);
  const workoutQuery = trpc.workout.getByDay.useQuery(selectedDay);
  const attendanceQuery = trpc.attendance.list.useQuery({ memberId });
  const logMealMutation = trpc.nutrition.logMeal.useMutation();

  const lexicon = (foodQuery.data ?? []) as FoodItem[];

  const handleParse = useCallback(() => {
    if (!nlpInput.trim()) return;
    const result = parseNlpMacros(nlpInput, lexicon);
    setParsed(result);
    if (typeof pendo !== "undefined") {
      pendo.track("nutrition_parsed", {
        raw_input: nlpInput,
        items_count: result.items.length,
        total_calories: result.calories,
        matched_items: result.items.join(", ").substring(0, 200),
      });
    }
  }, [nlpInput, lexicon]);

  const handleLogMeal = async () => {
    if (!parsed) return;
    try {
      await logMealMutation.mutateAsync({
        memberId,
        rawInput: nlpInput,
        loggedItems: parsed.items,
        totalCalories: parsed.calories,
        totalProtein: parsed.protein,
        totalCarbs: parsed.carbs,
        totalFats: parsed.fats,
      });
      if (typeof pendo !== "undefined") {
        pendo.track("meal_logged", {
          member_id: memberId,
          raw_input: nlpInput,
          items_count: parsed.items.length,
          total_calories: parsed.calories,
          total_protein: parsed.protein,
          total_carbs: parsed.carbs,
          total_fats: parsed.fats,
        });
      }
      toast.success("🥗 Meal logged to your daily database!");
      setNlpInput("");
      setParsed(null);
      weeklyLogsQuery.refetch();
    } catch {
      toast.error("Failed to log meal. Please try again.");
    }
  };

  const exercises = (() => {
    try { return JSON.parse((workoutQuery.data?.exercises as string) ?? "[]") as { name: string; sets: number; reps: string; completed: boolean }[]; }
    catch { return []; }
  })();

  const days = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

  return (
    <MainLayout role="member">
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Member Identity Card */}
        <div className="fi8-card p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0"
            style={{ background: "var(--emerald-dim)", color: "var(--emerald)", border: "2px solid rgba(0,255,102,0.3)" }}>
            {(user?.name ?? "M")[0].toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-bold">{user?.name ?? "Demo Member"}</h1>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium text-black" style={{ background: "var(--emerald)" }}>Premium</span>
            </div>
            <p className="text-sm text-muted-foreground">Active Member · 45 days this month · 90 days remaining</p>
          </div>
          <CrowdMeter />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ── Nutrition Parser ─────────────────────────────────────── */}
          <div className="fi8-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Utensils size={18} style={{ color: "var(--emerald)" }} />
              <h2 className="font-semibold">NLP Nutrition Parser</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Type naturally: "3 rotis, 1 cup dal, 100g paneer" or "2 eggs oats bowl banana"
            </p>
            <textarea
              value={nlpInput}
              onChange={e => setNlpInput(e.target.value)}
              placeholder="e.g. 3 rotis, chicken tikka 150g, 1 cup dal makhani..."
              rows={3}
              className="fi8-input w-full px-4 py-3 text-sm resize-none mb-3"
            />
            <button onClick={handleParse} className="btn-emerald w-full py-2.5 text-sm mb-4">
              Parse Nutrition
            </button>

            {/* Macro Rings */}
            {parsed && (
              <div>
                <div className="grid grid-cols-4 gap-2 mb-4">
                  <ProgressRing value={parsed.calories} max={2000} color="var(--emerald)" label="Calories" unit="kcal" />
                  <ProgressRing value={parsed.protein} max={150} color="#3B82F6" label="Protein" unit="g" />
                  <ProgressRing value={parsed.carbs} max={250} color="#F59E0B" label="Carbs" unit="g" />
                  <ProgressRing value={parsed.fats} max={80} color="#10B981" label="Fats" unit="g" />
                </div>
                <div className="text-xs text-muted-foreground mb-3">
                  {parsed.items.map((item, i) => (
                    <div key={i} className="py-0.5">• {item}</div>
                  ))}
                </div>
                <button
                  onClick={handleLogMeal}
                  disabled={logMealMutation.isPending}
                  className="btn-emerald w-full py-2.5 text-sm"
                >
                  {logMealMutation.isPending ? "Logging..." : "💾 Log to Daily Database"}
                </button>
              </div>
            )}
          </div>

          {/* ── Weekly Chart ─────────────────────────────────────────── */}
          <div className="fi8-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} style={{ color: "var(--emerald)" }} />
              <h2 className="font-semibold">Weekly Nutrition</h2>
            </div>
            {weeklyLogsQuery.isLoading ? (
              <div className="h-24 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
            ) : (
              <WeeklyChart logs={(weeklyLogsQuery.data ?? []).map(l => ({ loggedAt: l.loggedAt, totalCalories: l.totalCalories }))} />
            )}
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Avg Calories", value: weeklyLogsQuery.data?.length
                  ? Math.round(weeklyLogsQuery.data.reduce((s, l) => s + (l.totalCalories ?? 0), 0) / weeklyLogsQuery.data.length)
                  : 0 },
                { label: "Days Logged", value: weeklyLogsQuery.data?.length ?? 0 },
                { label: "Best Day", value: weeklyLogsQuery.data?.length
                  ? Math.max(...weeklyLogsQuery.data.map(l => l.totalCalories ?? 0))
                  : 0 },
              ].map((stat, i) => (
                <div key={i} className="fi8-card p-3">
                  <div className="text-lg font-bold" style={{ color: "var(--emerald)" }}>{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Workout Plan ─────────────────────────────────────────── */}
          <div className="fi8-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Dumbbell size={18} style={{ color: "var(--emerald)" }} />
              <h2 className="font-semibold">Workout Plan</h2>
            </div>
            {/* Day selector */}
            <div className="flex gap-1 flex-wrap mb-4">
              {days.map(day => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-all ${selectedDay === day ? "text-black" : "text-muted-foreground hover:text-white border border-white/10"}`}
                  style={selectedDay === day ? { background: "var(--emerald)" } : {}}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
            {workoutQuery.isLoading ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : exercises.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-4">Rest day — recovery is part of the plan 💪</div>
            ) : (
              <div className="space-y-2">
                {exercises.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all hover:bg-white/5"
                    style={{ background: exerciseStates[i] ? "var(--emerald-dim)" : "rgba(255,255,255,0.03)" }}
                    onClick={() => setExerciseStates(s => ({ ...s, [i]: !s[i] }))}
                  >
                    {exerciseStates[i]
                      ? <CheckSquare size={16} style={{ color: "var(--emerald)" }} />
                      : <Square size={16} className="text-muted-foreground" />}
                    <div className="flex-1">
                      <div className={`text-sm font-medium ${exerciseStates[i] ? "line-through text-muted-foreground" : ""}`}>{ex.name}</div>
                      <div className="text-xs text-muted-foreground">{ex.sets} sets × {ex.reps}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Attendance History ────────────────────────────────────── */}
          <div className="fi8-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={18} style={{ color: "var(--emerald)" }} />
              <h2 className="font-semibold">Attendance History</h2>
            </div>
            {attendanceQuery.isLoading ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : !attendanceQuery.data?.length ? (
              <div className="text-sm text-muted-foreground text-center py-4">No check-ins yet.</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {attendanceQuery.data.map((log, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: "var(--emerald-dim)" }}>
                      <Activity size={14} style={{ color: "var(--emerald)" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">Check-in</div>
                      <div className="text-xs text-muted-foreground">{log.notes ?? "Gym session"}</div>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock size={10} />
                      {new Date(log.checkinAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
