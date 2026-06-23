import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Shared test context ──────────────────────────────────────────────────────
function createTestContext(overrides: Partial<TrpcContext> = {}): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
      cookie: () => {},
    } as unknown as TrpcContext["res"],
    ...overrides,
  };
}

// ─── Auth Tests ───────────────────────────────────────────────────────────────
describe("fi8auth.signIn", () => {
  it("returns success for admin credentials", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.fi8auth.signIn({
      email: "admin@fi8ness.com",
      password: "devpass2026",
    });
    expect(result.success).toBe(true);
    expect(result.user?.role).toBe("developer");
    expect(result.user?.email).toBe("admin@fi8ness.com");
  });

  it("returns failure for wrong password", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.fi8auth.signIn({
      email: "admin@fi8ness.com",
      password: "wrongpassword",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("returns failure for unknown email", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.fi8auth.signIn({
      email: "unknown@example.com",
      password: "anypassword",
    });
    expect(result.success).toBe(false);
  });
});

// ─── Members Tests ────────────────────────────────────────────────────────────
describe("members.list", () => {
  it("returns paginated member list", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.members.list({
      search: "",
      status: "all",
      plan: "all",
      page: 1,
      pageSize: 10,
    });
    expect(result).toHaveProperty("data");
    expect(result).toHaveProperty("total");
    expect(Array.isArray(result.data)).toBe(true);
    expect(typeof result.total).toBe("number");
  });

  it("filters by status", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.members.list({
      search: "",
      status: "active",
      plan: "all",
      page: 1,
      pageSize: 10,
    });
    expect(Array.isArray(result.data)).toBe(true);
    result.data.forEach(m => expect(m.status).toBe("active"));
  });
});

// ─── Food Lexicon Tests ───────────────────────────────────────────────────────
describe("food.list", () => {
  it("returns food items", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.food.list({ search: "" });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it("filters by search term", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.food.list({ search: "rice" });
    expect(Array.isArray(result)).toBe(true);
    result.forEach(f => {
      const matchesName = f.name.toLowerCase().includes("rice");
      const matchesAliases = (f.aliases ?? "").toLowerCase().includes("rice");
      expect(matchesName || matchesAliases).toBe(true);
    });
  });
});

// ─── Analytics Tests ──────────────────────────────────────────────────────────
describe("analytics.overview", () => {
  it("returns analytics overview data", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.analytics.overview();
    expect(result).toHaveProperty("totalMembers");
    expect(result).toHaveProperty("activeMembers");
    expect(result).toHaveProperty("totalRevenue");
    expect(typeof result.totalMembers).toBe("number");
    expect(typeof result.activeMembers).toBe("number");
    expect(typeof result.totalRevenue).toBe("number");
  });
});

// ─── Settings Tests ───────────────────────────────────────────────────────────
describe("settings.getAll", () => {
  it("returns settings object", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.settings.getAll();
    expect(result).toBeDefined();
    expect(typeof result).toBe("object");
  });
});

// ─── Coupons Tests ────────────────────────────────────────────────────────────
describe("coupons.list", () => {
  it("returns coupons array", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.coupons.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── Leads Tests ─────────────────────────────────────────────────────────────
describe("leads.list", () => {
  it("returns leads array", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.leads.list();
    expect(Array.isArray(result)).toBe(true);
  });
});
