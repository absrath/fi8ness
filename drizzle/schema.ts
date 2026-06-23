import {
  boolean,
  decimal,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  float,
} from "drizzle-orm/mysql-core";

// ─── Core Auth Users ─────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

// ─── Profiles (role metadata) ─────────────────────────────────────────────────
export const profiles = mysqlTable("profiles", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }),
  role: mysqlEnum("role", ["member", "partner_admin", "developer"]).default("member").notNull(),
  name: text("name"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn"),
});

// ─── Members ──────────────────────────────────────────────────────────────────
export const members = mysqlTable("members", {
  id: int("id").autoincrement().primaryKey(),
  profileId: int("profileId"),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 30 }),
  age: int("age"),
  plan: mysqlEnum("plan", ["Basic", "Premium", "Elite"]).default("Basic").notNull(),
  status: mysqlEnum("status", ["active", "inactive", "expired"]).default("active").notNull(),
  joinDate: timestamp("joinDate").defaultNow(),
  membershipEnd: timestamp("membershipEnd"),
  weight: float("weight"),
  goal: text("goal"),
  notes: text("notes"),
  retentionAlert: boolean("retentionAlert").default(false),
  visits: int("visits").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Attendance Logs ──────────────────────────────────────────────────────────
export const attendanceLogs = mysqlTable("attendance_logs", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("memberId").notNull(),
  checkinAt: timestamp("checkinAt").defaultNow().notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Billing ──────────────────────────────────────────────────────────────────
export const billing = mysqlTable("billing", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("memberId").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["paid", "pending", "overdue"]).default("pending").notNull(),
  dueDate: timestamp("dueDate"),
  paidAt: timestamp("paidAt"),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Daily Logs (Nutrition) ───────────────────────────────────────────────────
export const dailyLogs = mysqlTable("daily_logs", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("memberId").notNull(),
  loggedItems: text("loggedItems"),
  totalCalories: float("totalCalories").default(0),
  totalProtein: float("totalProtein").default(0),
  totalCarbs: float("totalCarbs").default(0),
  totalFats: float("totalFats").default(0),
  rawInput: text("rawInput"),
  loggedAt: timestamp("loggedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Food Lexicon ─────────────────────────────────────────────────────────────
export const foodLexicon = mysqlTable("food_lexicon", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  aliases: text("aliases"),
  category: varchar("category", { length: 100 }),
  region: mysqlEnum("region", ["Indian", "Global"]).default("Global").notNull(),
  caloriesPer100g: float("caloriesPer100g").notNull(),
  proteinPer100g: float("proteinPer100g").default(0),
  carbsPer100g: float("carbsPer100g").default(0),
  fatsPer100g: float("fatsPer100g").default(0),
  defaultServingG: float("defaultServingG").default(100),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Caloric Overrides ────────────────────────────────────────────────────────
export const caloricOverrides = mysqlTable("caloric_overrides", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: float("value").notNull(),
  description: text("description"),
  enabled: boolean("enabled").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Workout Plans ────────────────────────────────────────────────────────────
export const workoutPlans = mysqlTable("workout_plans", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("memberId"),
  dayOfWeek: mysqlEnum("dayOfWeek", ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]).notNull(),
  exercises: json("exercises"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Gym Settings ─────────────────────────────────────────────────────────────
export const gymSettings = mysqlTable("gym_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Trial Leads ──────────────────────────────────────────────────────────────
export const trialLeads = mysqlTable("trial_leads", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  source: varchar("source", { length: 100 }).default("landing_page"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Contact Submissions ──────────────────────────────────────────────────────
export const contactSubmissions = mysqlTable("contact_submissions", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 500 }),
  message: text("message").notNull(),
  email: varchar("email", { length: 320 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Campaigns ────────────────────────────────────────────────────────────────
export const campaigns = mysqlTable("campaigns", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  channel: mysqlEnum("channel", ["Email", "WhatsApp", "SMS", "Push"]).notNull(),
  audience: varchar("audience", { length: 255 }),
  body: text("body"),
  status: mysqlEnum("status", ["draft", "sent", "scheduled"]).default("draft").notNull(),
  reach: int("reach").default(0),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Coupons ──────────────────────────────────────────────────────────────────
export const coupons = mysqlTable("coupons", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 100 }).notNull().unique(),
  discountType: mysqlEnum("discountType", ["percent", "flat"]).default("percent").notNull(),
  discountValue: float("discountValue").notNull(),
  expiryDate: timestamp("expiryDate"),
  usageLimit: int("usageLimit").default(100),
  usageCount: int("usageCount").default(0),
  active: boolean("active").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Types ────────────────────────────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = typeof profiles.$inferInsert;
export type Member = typeof members.$inferSelect;
export type InsertMember = typeof members.$inferInsert;
export type AttendanceLog = typeof attendanceLogs.$inferSelect;
export type BillingRecord = typeof billing.$inferSelect;
export type DailyLog = typeof dailyLogs.$inferSelect;
export type FoodLexiconItem = typeof foodLexicon.$inferSelect;
export type CaloricOverride = typeof caloricOverrides.$inferSelect;
export type WorkoutPlan = typeof workoutPlans.$inferSelect;
export type GymSetting = typeof gymSettings.$inferSelect;
export type TrialLead = typeof trialLeads.$inferSelect;
export type ContactSubmission = typeof contactSubmissions.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
