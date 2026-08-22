import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isoToJalali } from "./helpers";

/**
 * Internal: add (or subtract) an amount from the quota goals of a sales rep
 * for the current Jalali month and quarter. Called when a potential is won
 * (positive) or moves away from won (negative).
 */
export const adjustGoalAchieved = internalMutation({
  args: { userId: v.id("users"), amount: v.number() },
  handler: async (ctx, args) => {
    if (args.amount === 0) return;
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const { jy, jm } = isoToJalali(iso);
    const monthKey = `${jy}-${String(jm).padStart(2, "0")}`;
    const quarterKey = `${jy}-Q${Math.ceil(jm / 3)}`;

    const goals = await ctx.db
      .query("salesGoals")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    for (const goal of goals) {
      if (goal.period === monthKey || goal.period === quarterKey) {
        await ctx.db.patch(goal._id, {
          achievedAmount: Math.max(0, (goal.achievedAmount ?? 0) + args.amount),
          updatedAt: Date.now(),
        });
      }
    }
  },
});

// --- Quotas & Goals ---
export const getGoals = query({
  args: { period: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    let goalsQuery = ctx.db.query("salesGoals");
    if (args.period) {
      goalsQuery = goalsQuery.filter((q) =>
        q.eq(q.field("period"), args.period),
      );
    }

    const goals = await goalsQuery.order("desc").collect();

    // Enrich with user data
    return Promise.all(
      goals.map(async (goal) => {
        const user = await ctx.db.get(goal.userId);
        return {
          ...goal,
          userName: user?.name || "Unknown User",
        };
      }),
    );
  },
});

export const saveGoal = mutation({
  args: {
    id: v.optional(v.id("salesGoals")),
    userId: v.id("users"),
    period: v.string(),
    targetAmount: v.number(),
  },
  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new Error("Unauthorized");

    if (args.id) {
      await ctx.db.patch(args.id, {
        userId: args.userId,
        period: args.period,
        targetAmount: args.targetAmount,
        updatedAt: Date.now(),
      });
      return args.id;
    } else {
      return await ctx.db.insert("salesGoals", {
        userId: args.userId,
        period: args.period,
        targetAmount: args.targetAmount,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const deleteGoal = mutation({
  args: { id: v.id("salesGoals") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

// --- Territories ---
export const getTerritories = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const territories = await ctx.db
      .query("territories")
      .order("desc")
      .collect();

    return Promise.all(
      territories.map(async (t) => {
        const manager = t.managerId ? await ctx.db.get(t.managerId) : null;
        return {
          ...t,
          managerName: manager?.name || "No Manager",
        };
      }),
    );
  },
});

export const saveTerritory = mutation({
  args: {
    id: v.optional(v.id("territories")),
    name: v.string(),
    description: v.optional(v.string()),
    managerId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    if (args.id) {
      await ctx.db.patch(args.id, {
        name: args.name,
        description: args.description,
        managerId: args.managerId,
        updatedAt: Date.now(),
      });
      return args.id;
    } else {
      return await ctx.db.insert("territories", {
        name: args.name,
        description: args.description,
        managerId: args.managerId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const deleteTerritory = mutation({
  args: { id: v.id("territories") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

// --- Forecasting ---
export const getForecast = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    // Compute expected revenue from pipeline based on probabilities
    const potentials = await ctx.db.query("potentials").collect();

    // Group by month
    const forecastByMonth: Record<
      string,
      { expected: number; bestCase: number; pipeline: number }
    > = {};

    potentials.forEach((p) => {
      if (p.stage === "lost") return; // exclude lost

      let month = "Unknown";
      if (p.expectedClose) {
        // expectedClose is ISO string "YYYY-MM-DD"
        month = p.expectedClose.substring(0, 7);
      }

      if (!forecastByMonth[month]) {
        forecastByMonth[month] = { expected: 0, bestCase: 0, pipeline: 0 };
      }

      const prob = p.probability / 100;

      forecastByMonth[month].pipeline += p.amount;
      forecastByMonth[month].expected += p.amount * prob;

      if (p.stage === "won") {
        forecastByMonth[month].bestCase += p.amount;
      } else {
        // best case assumes anything over 50% closes
        if (p.probability >= 50) {
          forecastByMonth[month].bestCase += p.amount;
        }
      }
    });

    return Object.entries(forecastByMonth)
      .map(([month, data]) => ({
        month,
        ...data,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  },
});
