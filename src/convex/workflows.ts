/**
 * ماژول workflows.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Workflows (Vtiger-style گردش‌کار) + email templates.
//
// Rules are stored in `workflowRules` and executed by `runWorkflows` after
// records are created (currently: leads, tickets). Actions:
//   - create_activity: creates a follow-up task for the record owner
//   - send_email: sends the configured email template to the record's email
//     (requires a Resend key; otherwise skipped silently)

import { api } from "./_generated/api";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { isAdminUser } from "./helpers";
import { logAudit } from "./security";

const assertAdmin = async (ctx: Parameters<typeof isAdminUser>[0]) => {
  if (!(await isAdminUser(ctx))) throw new Error("Admins only");
};

/* ---------------- Workflow rules ---------------- */

export const listRules = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("workflowRules").order("desc").collect();
  },
});

export const createRule = mutation({
  args: {
    name: v.string(),
    module: v.string(),
    trigger: v.string(),
    condition: v.optional(v.string()),
    action: v.string(),
    actionSubject: v.optional(v.string()),
    actionBody: v.optional(v.string()),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const id = await ctx.db.insert("workflowRules", {
      ...args,
      name: args.name.trim(),
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      action: "workflow.created",
      entity: "workflowRules",
      entityId: id,
      details: args.name,
    });
    return id;
  },
});

export const updateRule = mutation({
  args: {
    id: v.id("workflowRules"),
    name: v.string(),
    module: v.string(),
    trigger: v.string(),
    condition: v.optional(v.string()),
    action: v.string(),
    actionSubject: v.optional(v.string()),
    actionBody: v.optional(v.string()),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Rule not found");
    await ctx.db.patch(id, { ...fields, name: fields.name.trim() });
    return id;
  },
});

export const toggleRule = mutation({
  args: { id: v.id("workflowRules") },
  handler: async (ctx, { id }) => {
    await assertAdmin(ctx);
    const rule = await ctx.db.get(id);
    if (!rule) throw new Error("Rule not found");
    await ctx.db.patch(id, { active: !rule.active });
  },
});

export const removeRule = mutation({
  args: { id: v.id("workflowRules") },
  handler: async (ctx, { id }) => {
    await assertAdmin(ctx);
    await ctx.db.delete(id);
  },
});

/* ---------------- Email templates ---------------- */

export const listTemplates = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("emailTemplates").order("desc").collect();
  },
});

export const createTemplate = mutation({
  args: { name: v.string(), subject: v.string(), body: v.string() },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const now = Date.now();
    return await ctx.db.insert("emailTemplates", {
      ...args,
      name: args.name.trim(),
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateTemplate = mutation({
  args: {
    id: v.id("emailTemplates"),
    name: v.string(),
    subject: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Template not found");
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    return id;
  },
});

export const removeTemplate = mutation({
  args: { id: v.id("emailTemplates") },
  handler: async (ctx, { id }) => {
    await assertAdmin(ctx);
    await ctx.db.delete(id);
  },
});

/* ---------------- Execution ---------------- */

type WorkflowRecord = {
  ownerId?: unknown;
  userId?: unknown;
  email?: unknown;
  [key: string]: unknown;
};

/**
 * Run active workflow rules for `module` after a record was created.
 * Called from the creating mutations (leads, tickets). Best-effort: a
 * failing action never breaks the original mutation.
 */
export async function runWorkflows(
  ctx: MutationCtx,
  module: string,
  record: WorkflowRecord,
) {
  try {
    const rules = await ctx.db.query("workflowRules").collect();
    for (const rule of rules) {
      if (
        !rule.active ||
        rule.module !== module ||
        rule.trigger !== "created"
      ) {
        continue;
      }
      // Simple equality condition: "field=value"
      if (rule.condition) {
        const eq = rule.condition.indexOf("=");
        if (eq === -1) continue;
        const field = rule.condition.slice(0, eq).trim();
        const value = rule.condition.slice(eq + 1).trim();
        if (String(record[field] ?? "") !== value) continue;
      }

      if (rule.action === "create_activity") {
        const ownerId = (record.ownerId ?? record.userId) as never;
        await ctx.db.insert("activities", {
          type: "task",
          subject: rule.actionSubject?.trim() || "پیگیری طبق گردش‌کار",
          description: rule.actionBody,
          status: "planned",
          priority: "normal",
          dueAt: Date.now() + 86_400_000, // tomorrow
          ownerId,
          createdAt: Date.now(),
        });
      } else if (rule.action === "send_email" && record.email) {
        await ctx.scheduler.runAfter(0, api.notifications.sendEmail, {
          to: record.email as string,
          subject: rule.actionSubject ?? "Clubinex",
          html: `<div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f4f7ff; border-radius: 16px;"><h2 style="color: #4f46e5; margin-top: 0;">باشگاه Clubinex</h2><p>${rule.actionBody ?? ""}</p></div>`,
        });
      }
    }
  } catch {
    // Workflows are best-effort automation.
  }
}
