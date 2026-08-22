import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdminUser } from "./helpers";

// --- Subscriptions ---
export const getSubscriptions = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    const subs = await ctx.db.query("subscriptions").order("desc").collect();

    return Promise.all(
      subs.map(async (s) => {
        const user = await ctx.db.get(s.userId);
        return {
          ...s,
          customerName: user?.name || user?.email || "کاربر نامشخص",
        };
      }),
    );
  },
});

export const saveSubscription = mutation({
  args: {
    id: v.optional(v.id("subscriptions")),
    userId: v.id("users"),
    planName: v.string(),
    status: v.union(
      v.literal("active"),
      v.literal("past_due"),
      v.literal("canceled"),
    ),
    amount: v.number(),
    interval: v.union(v.literal("monthly"), v.literal("yearly")),
    currentPeriodEnd: v.number(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    if (args.id) {
      await ctx.db.patch(args.id, {
        userId: args.userId,
        planName: args.planName,
        status: args.status,
        amount: args.amount,
        interval: args.interval,
        currentPeriodEnd: args.currentPeriodEnd,
        updatedAt: Date.now(),
      });
      return args.id;
    } else {
      return await ctx.db.insert("subscriptions", {
        userId: args.userId,
        planName: args.planName,
        status: args.status,
        amount: args.amount,
        interval: args.interval,
        currentPeriodEnd: args.currentPeriodEnd,
        startDate: Date.now(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const deleteSubscription = mutation({
  args: { id: v.id("subscriptions") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

// --- Expenses ---
export const getExpenses = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    const expenses = await ctx.db.query("expenses").order("desc").collect();

    return Promise.all(
      expenses.map(async (e) => {
        const user = await ctx.db.get(e.recordedById);
        return {
          ...e,
          recordedByName: user?.name || "ناشناس",
        };
      }),
    );
  },
});

export const saveExpense = mutation({
  args: {
    id: v.optional(v.id("expenses")),
    title: v.string(),
    amount: v.number(),
    category: v.string(),
    date: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId || !(await isAdminUser(ctx))) throw new Error("Unauthorized");

    if (args.id) {
      await ctx.db.patch(args.id, {
        title: args.title,
        amount: args.amount,
        category: args.category,
        date: args.date,
        notes: args.notes,
      });
      return args.id;
    } else {
      return await ctx.db.insert("expenses", {
        title: args.title,
        amount: args.amount,
        category: args.category,
        date: args.date,
        notes: args.notes,
        recordedById: userId,
        createdAt: Date.now(),
      });
    }
  },
});

export const deleteExpense = mutation({
  args: { id: v.id("expenses") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

// --- Inventory Integration (Products with Stock) ---
export const getInventory = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    // Get all products, sorting those with stock defined first
    const products = await ctx.db.query("products").collect();
    return products.sort((a, b) => {
      const aHasStock = a.stock !== undefined ? 1 : 0;
      const bHasStock = b.stock !== undefined ? 1 : 0;
      return bHasStock - aHasStock;
    });
  },
});

export const updateStock = mutation({
  args: { id: v.id("products"), stock: v.optional(v.number()) },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.patch(args.id, { stock: args.stock });
  },
});
