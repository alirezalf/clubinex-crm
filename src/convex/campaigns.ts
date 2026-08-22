/**
 * ماژول campaigns.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Marketing campaigns (Vtiger-style کمپین): track budget, expected revenue,
// actual cost, and the leads each campaign generated.

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

export const CAMPAIGN_TYPES = [
  "email",
  "sms",
  "social",
  "event",
  "other",
] as const;
export const CAMPAIGN_STATUSES = [
  "planned",
  "active",
  "completed",
  "abandoned",
] as const;

export const typeLabel = (t: string) =>
  ({
    email: "ایمیل",
    sms: "پیامک",
    social: "شبکه‌های اجتماعی",
    event: "رویداد",
    other: "سایر",
  })[t] ?? t;
export const statusLabel = (s: string) =>
  ({
    planned: "برنامه‌ریزی‌شده",
    active: "در حال اجرا",
    completed: "انجام‌شده",
    abandoned: "رها شده",
  })[s] ?? s;

const assertAdmin = async (ctx: Parameters<typeof getMe>[0]) => {
  const me = await getMe(ctx);
  if (!me) throw new Error("Not authenticated");
  if (!(await isAdminUser(ctx))) throw new Error("Admins only");
  return me;
};

export const listCampaigns = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const campaigns = await ctx.db.query("campaigns").order("desc").collect();
    const leads = await ctx.db.query("leads").collect();
    return campaigns.map((c) => ({
      ...c,
      leadCount: leads.filter((l) => l.campaignId === c._id).length,
    }));
  },
});

export const createCampaign = mutation({
  args: {
    name: v.string(),
    type: v.string(),
    status: v.string(),
    budget: v.optional(v.number()),
    expectedRevenue: v.optional(v.number()),
    actualCost: v.optional(v.number()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertAdmin(ctx);
    const now = Date.now();
    const id = await ctx.db.insert("campaigns", {
      ...args,
      name: args.name.trim(),
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "campaign.created",
      entity: "campaigns",
      entityId: id,
      details: args.name,
    });
    return id;
  },
});

export const updateCampaign = mutation({
  args: {
    id: v.id("campaigns"),
    name: v.string(),
    type: v.string(),
    status: v.string(),
    budget: v.optional(v.number()),
    expectedRevenue: v.optional(v.number()),
    actualCost: v.optional(v.number()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Campaign not found");
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    return id;
  },
});

export const removeCampaign = mutation({
  args: { id: v.id("campaigns") },
  handler: async (ctx, { id }) => {
    await assertAdmin(ctx);
    await ctx.db.delete(id);
  },
});
