/**
 * ماژول activities.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// CRM activities (Vtiger-style): وظایف، جلسات، تماس‌ها — follow-ups,
// reminders and status tracking for the sales team.

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

export const ACTIVITY_TYPES = ["task", "call", "meeting"] as const;
export const ACTIVITY_STATUSES = [
  "planned",
  "in_progress",
  "completed",
  "deferred",
] as const;
export const ACTIVITY_PRIORITIES = ["low", "normal", "high"] as const;

export const typeLabel = (t: string) =>
  ({ task: "وظیفه", call: "تماس", meeting: "جلسه" })[t] ?? t;
export const statusLabel = (s: string) =>
  ({
    planned: "برنامه‌ریزی‌شده",
    in_progress: "در حال انجام",
    completed: "انجام‌شده",
    deferred: "به تعویق افتاده",
  })[s] ?? s;

const assertStaff = async (ctx: Parameters<typeof getMe>[0]) => {
  const me = await getMe(ctx);
  if (!me) throw new Error("Not authenticated");
  if (!(await isAdminUser(ctx))) throw new Error("دسترسی مدیر لازم است");
  return me;
};

/** All activities, soonest due first, with owner names. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const activities = await ctx.db.query("activities").collect();
    activities.sort((a, b) => a.dueAt - b.dueAt);
    return activities;
  },
});

export const create = mutation({
  args: {
    type: v.union(v.literal("task"), v.literal("call"), v.literal("meeting")),
    subject: v.string(),
    description: v.optional(v.string()),
    status: v.string(),
    priority: v.string(),
    dueAt: v.number(),
    relatedType: v.optional(v.string()),
    relatedId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertStaff(ctx);
    const id = await ctx.db.insert("activities", {
      ...args,
      subject: args.subject.trim(),
      ownerId: me._id,
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      action: "activity.created",
      entity: "activities",
      entityId: id,
      details: `${typeLabel(args.type)}: ${args.subject}`,
    });
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.id("activities"),
    subject: v.string(),
    description: v.optional(v.string()),
    status: v.string(),
    priority: v.string(),
    dueAt: v.number(),
  },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Activity not found");
    await ctx.db.patch(id, { ...fields, subject: fields.subject.trim() });
    return id;
  },
});

/** Quick status change (e.g. mark a task done) from the list/calendar. */
export const setStatus = mutation({
  args: { id: v.id("activities"), status: v.string() },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Activity not found");
    await ctx.db.patch(args.id, { status: args.status });
  },
});

export const remove = mutation({
  args: { id: v.id("activities") },
  handler: async (ctx, { id }) => {
    await assertStaff(ctx);
    await ctx.db.delete(id);
  },
});
