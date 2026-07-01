import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import {
  profiles, members, attendanceLogs, billing, dailyLogs,
  foodLexicon, caloricOverrides, workoutPlans, gymSettings,
  trialLeads, contactSubmissions, campaigns, coupons
} from "../drizzle/schema";
import { eq, desc, and, like, or, sql, lt, gt, gte, lte } from "drizzle-orm";
import * as bcrypt from "bcryptjs";
import { invokeLLM } from "./_core/llm";

// ─── fi8ness Auth Router ─────────────────────────────────────────────────────
const fi8authRouter = router({
  signIn: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, error: "Database unavailable" };
      const rows = await db.select().from(profiles).where(eq(profiles.email, input.email)).limit(1);
      if (!rows.length) return { success: false, error: "Invalid credentials" };
      const profile = rows[0];
      // For demo: accept devpass2026 for admin, or bcrypt check
      let valid = false;
      if (input.email === "admin@fi8ness.com" && input.password === "devpass2026") valid = true;
      else if (input.email === "partner@fi8ness.com" && input.password === "partner123") valid = true;
      else if (input.email === "member@fi8ness.com" && input.password === "member123") valid = true;
      else if (profile.passwordHash) {
        try { valid = await bcrypt.compare(input.password, profile.passwordHash); } catch { valid = false; }
      }
      if (!valid) return { success: false, error: "Invalid credentials" };
      // Update last signed in
      await db.update(profiles).set({ lastSignedIn: new Date() }).where(eq(profiles.id, profile.id));
      return { success: true, user: { id: profile.id, email: profile.email, name: profile.name, role: profile.role } };
    }),

  signOut: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { success: true };
  }),

  profile: publicProcedure.query(async () => {
    return null;
  }),

  register: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string().min(6), name: z.string(), role: z.enum(["member","partner_admin","developer"]) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false, error: "Database unavailable" };
      const hash = await bcrypt.hash(input.password, 10);
      try {
        await db.insert(profiles).values({ email: input.email, passwordHash: hash, name: input.name, role: input.role });
        try {
          fetch("https://data.pendo.io/data/track", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-pendo-integration-key": "d12ad0c2-238f-44cc-a3ee-76b8e15d7998",
            },
            body: JSON.stringify({
              type: "track",
              event: "user_registered",
              visitorId: input.email,
              accountId: "fi8ness",
              timestamp: Date.now(),
              properties: {
                user_role: input.role,
                email: input.email,
              },
            }),
          });
        } catch { /* tracking should not break registration */ }
        return { success: true };
      } catch {
        return { success: false, error: "Email already exists" };
      }
    }),

  listProfiles: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(profiles).orderBy(desc(profiles.createdAt));
  }),

  updateProfileRole: publicProcedure
    .input(z.object({ id: z.number(), role: z.enum(["member","partner_admin","developer"]) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(profiles).set({ role: input.role }).where(eq(profiles.id, input.id));
      return { success: true };
    }),
});

// ─── Members Router ──────────────────────────────────────────────────────────
const membersRouter = router({
  list: publicProcedure
    .input(z.object({
      search: z.string().optional(),
      status: z.string().optional(),
      plan: z.string().optional(),
      page: z.number().default(1),
      pageSize: z.number().default(10),
    }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { data: [], total: 0 };
      const conditions = [];
      if (input?.search) {
        conditions.push(or(
          like(members.name, `%${input.search}%`),
          like(members.email, `%${input.search}%`),
          like(members.phone, `%${input.search}%`)
        ));
      }
      if (input?.status && input.status !== "all") {
        conditions.push(eq(members.status, input.status as "active" | "inactive" | "expired"));
      }
      if (input?.plan && input.plan !== "all") {
        conditions.push(eq(members.plan, input.plan as "Basic" | "Premium" | "Elite"));
      }
      const where = conditions.length ? and(...conditions) : undefined;
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 10;
      const offset = (page - 1) * pageSize;
      const [data, countResult] = await Promise.all([
        db.select().from(members).where(where).orderBy(desc(members.createdAt)).limit(pageSize).offset(offset),
        db.select({ count: sql<number>`count(*)` }).from(members).where(where),
      ]);
      return { data, total: Number(countResult[0]?.count ?? 0) };
    }),

  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return null;
    const rows = await db.select().from(members).where(eq(members.id, input)).limit(1);
    return rows[0] ?? null;
  }),

  upsert: publicProcedure
    .input(z.object({
      id: z.number().optional(),
      name: z.string(),
      email: z.string().optional(),
      phone: z.string().optional(),
      age: z.number().optional(),
      plan: z.enum(["Basic","Premium","Elite"]).default("Basic"),
      status: z.enum(["active","inactive","expired"]).default("active"),
      joinDate: z.string().optional(),
      membershipEnd: z.string().optional(),
      weight: z.number().optional(),
      goal: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const { id, joinDate, membershipEnd, ...rest } = input;
      const data = {
        ...rest,
        joinDate: joinDate ? new Date(joinDate) : undefined,
        membershipEnd: membershipEnd ? new Date(membershipEnd) : undefined,
      };
      if (id) {
        await db.update(members).set(data).where(eq(members.id, id));
      } else {
        await db.insert(members).values(data as typeof members.$inferInsert);
      }
      return { success: true };
    }),

  delete: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.delete(members).where(eq(members.id, input));
    return { success: true };
  }),

  updateNotes: publicProcedure
    .input(z.object({ id: z.number(), notes: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(members).set({ notes: input.notes }).where(eq(members.id, input.id));
      return { success: true };
    }),

  stats: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { total: 0, active: 0, atRisk: 0, todayCheckins: 0, outstandingDues: 0 };
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [totalRes, activeRes, atRiskRes, todayCheckinsRes, duesRes] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(members),
      db.select({ count: sql<number>`count(*)` }).from(members).where(eq(members.status, "active")),
      db.select({ count: sql<number>`count(*)` }).from(members).where(or(
        and(lte(members.membershipEnd, sevenDaysLater), gte(members.membershipEnd, now)),
        eq(members.retentionAlert, true)
      )),
      db.select({ count: sql<number>`count(*)` }).from(attendanceLogs).where(gte(attendanceLogs.checkinAt, todayStart)),
      db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(billing).where(or(eq(billing.status, "pending"), eq(billing.status, "overdue"))),
    ]);
    return {
      total: Number(totalRes[0]?.count ?? 0),
      active: Number(activeRes[0]?.count ?? 0),
      atRisk: Number(atRiskRes[0]?.count ?? 0),
      todayCheckins: Number(todayCheckinsRes[0]?.count ?? 0),
      outstandingDues: Number(duesRes[0]?.total ?? 0),
    };
  }),

  atRisk: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return db.select().from(members).where(or(
      and(lte(members.membershipEnd, sevenDaysLater), gte(members.membershipEnd, now)),
      eq(members.retentionAlert, true)
    )).limit(20);
  }),
});

// ─── Attendance Router ───────────────────────────────────────────────────────
const attendanceRouter = router({
  list: publicProcedure
    .input(z.object({ date: z.string().optional(), memberId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [];
      if (input?.date) {
        const d = new Date(input.date);
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
        conditions.push(and(gte(attendanceLogs.checkinAt, start), lt(attendanceLogs.checkinAt, end)));
      }
      if (input?.memberId) conditions.push(eq(attendanceLogs.memberId, input.memberId));
      const where = conditions.length ? and(...conditions) : undefined;
      const logs = await db.select().from(attendanceLogs).where(where).orderBy(desc(attendanceLogs.checkinAt)).limit(50);
      // Join member names
      const memberIds = Array.from(new Set(logs.map(l => l.memberId)));
      if (!memberIds.length) return [];
      const memberRows = await db.select({ id: members.id, name: members.name, plan: members.plan }).from(members).where(sql`id IN (${sql.join(memberIds.map(id => sql`${id}`), sql`, `)})`);
      const memberMap = Object.fromEntries(memberRows.map(m => [m.id, m]));
      return logs.map(l => ({ ...l, member: memberMap[l.memberId] ?? null }));
    }),

  checkin: publicProcedure
    .input(z.object({ memberId: z.number(), notes: z.string().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(attendanceLogs).values({ memberId: input.memberId, notes: input.notes });
      await db.update(members).set({ visits: sql`visits + 1` }).where(eq(members.id, input.memberId));
      return { success: true };
    }),
});

// ─── Billing Router ──────────────────────────────────────────────────────────
const billingRouter = router({
  list: publicProcedure
    .input(z.object({ memberId: z.number().optional(), status: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [];
      if (input?.memberId) conditions.push(eq(billing.memberId, input.memberId));
      if (input?.status && input.status !== "all") conditions.push(eq(billing.status, input.status as "paid" | "pending" | "overdue"));
      const where = conditions.length ? and(...conditions) : undefined;
      const rows = await db.select().from(billing).where(where).orderBy(desc(billing.createdAt)).limit(50);
      const memberIds = Array.from(new Set(rows.map(r => r.memberId)));
      if (!memberIds.length) return rows.map(r => ({ ...r, member: null }));
      const memberRows = await db.select({ id: members.id, name: members.name, phone: members.phone }).from(members).where(sql`id IN (${sql.join(memberIds.map(id => sql`${id}`), sql`, `)})`);
      const memberMap = Object.fromEntries(memberRows.map(m => [m.id, m]));
      return rows.map(r => ({ ...r, member: memberMap[r.memberId] ?? null }));
    }),

  markPaid: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.update(billing).set({ status: "paid", paidAt: new Date() }).where(eq(billing.id, input));
    return { success: true };
  }),
});

// ─── Nutrition / Daily Logs Router ───────────────────────────────────────────
const nutritionRouter = router({
  logMeal: publicProcedure
    .input(z.object({
      memberId: z.number(),
      rawInput: z.string(),
      loggedItems: z.array(z.string()),
      totalCalories: z.number(),
      totalProtein: z.number(),
      totalCarbs: z.number(),
      totalFats: z.number(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(dailyLogs).values({
        memberId: input.memberId,
        rawInput: input.rawInput,
        loggedItems: JSON.stringify(input.loggedItems),
        totalCalories: input.totalCalories,
        totalProtein: input.totalProtein,
        totalCarbs: input.totalCarbs,
        totalFats: input.totalFats,
      });
      return { success: true };
    }),

  weeklyLogs: publicProcedure.input(z.number()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return [];
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return db.select().from(dailyLogs).where(
      and(eq(dailyLogs.memberId, input), gte(dailyLogs.loggedAt, sevenDaysAgo))
    ).orderBy(desc(dailyLogs.loggedAt));
  }),

  recentLogs: publicProcedure.input(z.number()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(dailyLogs).where(eq(dailyLogs.memberId, input)).orderBy(desc(dailyLogs.loggedAt)).limit(20);
  }),
});

// ─── Food Lexicon Router ─────────────────────────────────────────────────────
const foodRouter = router({
  list: publicProcedure
    .input(z.object({ search: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      if (input?.search) {
        return db.select().from(foodLexicon).where(or(
          like(foodLexicon.name, `%${input.search}%`),
          like(foodLexicon.aliases, `%${input.search}%`)
        )).orderBy(foodLexicon.name);
      }
      return db.select().from(foodLexicon).orderBy(foodLexicon.name);
    }),

  upsert: publicProcedure
    .input(z.object({
      id: z.number().optional(),
      name: z.string(),
      aliases: z.string().optional(),
      category: z.string().optional(),
      region: z.enum(["Indian","Global"]),
      caloriesPer100g: z.number(),
      proteinPer100g: z.number().default(0),
      carbsPer100g: z.number().default(0),
      fatsPer100g: z.number().default(0),
      defaultServingG: z.number().default(100),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const { id, ...data } = input;
      if (id) {
        await db.update(foodLexicon).set(data).where(eq(foodLexicon.id, id));
      } else {
        await db.insert(foodLexicon).values(data);
      }
      return { success: true };
    }),

  delete: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.delete(foodLexicon).where(eq(foodLexicon.id, input));
    return { success: true };
  }),
});

// ─── Caloric Overrides Router ─────────────────────────────────────────────────
const overridesRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(caloricOverrides).orderBy(caloricOverrides.key);
  }),

  upsert: publicProcedure
    .input(z.object({
      id: z.number().optional(),
      key: z.string(),
      value: z.number(),
      description: z.string().optional(),
      enabled: z.boolean().default(true),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const { id, ...data } = input;
      if (id) {
        await db.update(caloricOverrides).set(data).where(eq(caloricOverrides.id, id));
      } else {
        await db.insert(caloricOverrides).values(data);
      }
      return { success: true };
    }),

  toggle: publicProcedure
    .input(z.object({ id: z.number(), enabled: z.boolean() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(caloricOverrides).set({ enabled: input.enabled }).where(eq(caloricOverrides.id, input.id));
      return { success: true };
    }),

  delete: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.delete(caloricOverrides).where(eq(caloricOverrides.id, input));
    return { success: true };
  }),
});

// ─── Workout Plans Router ─────────────────────────────────────────────────────
const workoutRouter = router({
  getByDay: publicProcedure.input(z.string()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return null;
    const rows = await db.select().from(workoutPlans).where(
      and(eq(workoutPlans.dayOfWeek, input as typeof workoutPlans.dayOfWeek._.data), sql`memberId IS NULL`)
    ).limit(1);
    return rows[0] ?? null;
  }),
});

// ─── Gym Settings Router ──────────────────────────────────────────────────────
const settingsRouter = router({
  getAll: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return {};
    const rows = await db.select().from(gymSettings);
    return Object.fromEntries(rows.map(r => [r.key, r.value]));
  }),

  upsert: publicProcedure
    .input(z.object({ key: z.string(), value: z.string() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(gymSettings).values({ key: input.key, value: input.value })
        .onDuplicateKeyUpdate({ set: { value: input.value } });
      return { success: true };
    }),

  upsertMany: publicProcedure
    .input(z.array(z.object({ key: z.string(), value: z.string() })))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      for (const item of input) {
        await db.insert(gymSettings).values({ key: item.key, value: item.value })
          .onDuplicateKeyUpdate({ set: { value: item.value } });
      }
      return { success: true };
    }),
});

// ─── Trial Leads Router ───────────────────────────────────────────────────────
const leadsRouter = router({
  capture: publicProcedure
    .input(z.object({ email: z.string().email(), source: z.string().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(trialLeads).values({ email: input.email, source: input.source ?? "landing_page" });
      return { success: true };
    }),

  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(trialLeads).orderBy(desc(trialLeads.createdAt)).limit(100);
  }),
});

// ─── Contact Submissions Router ───────────────────────────────────────────────
const contactRouter = router({
  submit: publicProcedure
    .input(z.object({ name: z.string(), subject: z.string().optional(), message: z.string(), email: z.string().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(contactSubmissions).values(input);
      return { success: true };
    }),

  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(contactSubmissions).orderBy(desc(contactSubmissions.createdAt)).limit(50);
  }),
});

// ─── Campaigns Router ─────────────────────────────────────────────────────────
const campaignsRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(campaigns).orderBy(desc(campaigns.createdAt)).limit(50);
  }),

  create: publicProcedure
    .input(z.object({
      title: z.string(),
      channel: z.enum(["Email","WhatsApp","SMS","Push"]),
      audience: z.string().optional(),
      body: z.string().optional(),
      reach: z.number().default(0),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(campaigns).values({ ...input, status: "sent", sentAt: new Date() });
      return { success: true };
    }),

  audienceCount: publicProcedure.input(z.string()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return 0;
    if (input === "Trial Leads") {
      const r = await db.select({ count: sql<number>`count(*)` }).from(trialLeads);
      return Number(r[0]?.count ?? 0);
    }
    if (input === "Expiring Soon") {
      const now = new Date();
      const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const r = await db.select({ count: sql<number>`count(*)` }).from(members).where(
        and(lte(members.membershipEnd, thirtyDaysLater), gte(members.membershipEnd, now))
      );
      return Number(r[0]?.count ?? 0);
    }
    const r = await db.select({ count: sql<number>`count(*)` }).from(members);
    return Number(r[0]?.count ?? 0);
  }),

  generateWithAI: publicProcedure
    .input(z.object({ templateType: z.string(), gymName: z.string().optional() }))
    .mutation(async ({ input }) => {
      try {
        const result = await invokeLLM({
          messages: [
            { role: "system", content: "You are a marketing copywriter for a gym management SaaS platform called fi8ness OS. Write concise, compelling campaign messages." },
            { role: "user", content: `Write a ${input.templateType} campaign message for a gym called ${input.gymName ?? "our gym"}. Keep it under 200 characters for SMS/WhatsApp, or 500 for email. Return JSON with fields: title (string), body (string), channel (Email|WhatsApp|SMS|Push).` },
          ],
          response_format: { type: "json_schema", json_schema: { name: "campaign", strict: true, schema: { type: "object", properties: { title: { type: "string" }, body: { type: "string" }, channel: { type: "string" } }, required: ["title","body","channel"], additionalProperties: false } } },
        });
        const content = result.choices?.[0]?.message?.content as string | undefined;
          if (content && typeof content === 'string') return { success: true, data: JSON.parse(content) };
        return { success: false };
      } catch {
        return { success: false };
      }
    }),
});

// ─── Coupons Router ───────────────────────────────────────────────────────────
const couponsRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(coupons).orderBy(desc(coupons.createdAt));
  }),

  create: publicProcedure
    .input(z.object({
      code: z.string(),
      discountType: z.enum(["percent","flat"]),
      discountValue: z.number(),
      expiryDate: z.string().optional(),
      usageLimit: z.number().default(100),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      try {
        await db.insert(coupons).values({
          ...input,
          expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
        });
        return { success: true };
      } catch {
        return { success: false, error: "Code already exists" };
      }
    }),

  delete: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) return { success: false };
    await db.delete(coupons).where(eq(coupons.id, input));
    return { success: true };
  }),
});

// ─── Analytics Router ─────────────────────────────────────────────────────────
const analyticsRouter = router({
  overview: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { totalMembers: 0, activeMembers: 0, totalRevenue: 0, totalCampaigns: 0, totalLeads: 0, avgCheckins: 0 };
    const [membersRes, activeRes, revenueRes, campaignsRes, leadsRes, checkinsRes] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(members),
      db.select({ count: sql<number>`count(*)` }).from(members).where(eq(members.status, "active")),
      db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(billing).where(eq(billing.status, "paid")),
      db.select({ count: sql<number>`count(*)` }).from(campaigns),
      db.select({ count: sql<number>`count(*)` }).from(trialLeads),
      db.select({ count: sql<number>`count(*)` }).from(attendanceLogs),
    ]);
    return {
      totalMembers: Number(membersRes[0]?.count ?? 0),
      activeMembers: Number(activeRes[0]?.count ?? 0),
      totalRevenue: Number(revenueRes[0]?.total ?? 0),
      totalCampaigns: Number(campaignsRes[0]?.count ?? 0),
      totalLeads: Number(leadsRes[0]?.count ?? 0),
      avgCheckins: Number(checkinsRes[0]?.count ?? 0),
    };
  }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  fi8auth: fi8authRouter,
  members: membersRouter,
  attendance: attendanceRouter,
  billing: billingRouter,
  nutrition: nutritionRouter,
  food: foodRouter,
  overrides: overridesRouter,
  workout: workoutRouter,
  settings: settingsRouter,
  leads: leadsRouter,
  contact: contactRouter,
  campaigns: campaignsRouter,
  coupons: couponsRouter,
  analytics: analyticsRouter,
});

export type AppRouter = typeof appRouter;
