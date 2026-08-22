/**
 * ماژول security.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { query, internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";

/**
 * Lightweight fixed-window rate limiter backed by the `rateLimitEvents`
 * table (this Convex version ships no in-code RateLimiter). Mutations
 * consume limits inline; actions consume them through
 * `internal.security.consume`.
 */
export const RATE_LIMITS = {
  sendOtp: { rate: 3, periodMs: 60_000 },
  book: { rate: 10, periodMs: 60_000 },
  checkout: { rate: 5, periodMs: 60_000 },
  message: { rate: 30, periodMs: 60_000 },
  call: { rate: 10, periodMs: 60_000 },
} as const;

export type LimitKind = keyof typeof RATE_LIMITS;

/** Consume one unit for a key; `ok: false` means the caller is throttled. */
export async function consumeRateLimit(
  ctx: MutationCtx,
  kind: LimitKind,
  subject: string,
): Promise<{ ok: boolean; retryAfter: number }> {
  const { rate, periodMs } = RATE_LIMITS[kind];
  const key = `${kind}:${subject}`;
  const now = Date.now();
  const cutoff = now - periodMs;

  const events = await ctx.db
    .query("rateLimitEvents")
    .withIndex("by_key", (q) => q.eq("key", key))
    .collect();

  const recent = events.filter((e) => e.createdAt >= cutoff);
  if (recent.length >= rate) {
    const oldest = Math.min(...recent.map((e) => e.createdAt));
    return { ok: false, retryAfter: Math.max(0, periodMs - (now - oldest)) };
  }

  await ctx.db.insert("rateLimitEvents", { key, createdAt: now });
  // Opportunistic cleanup of expired events for this key.
  for (const e of events) {
    if (e.createdAt < cutoff) await ctx.db.delete(e._id);
  }
  return { ok: true, retryAfter: 0 };
}

/** Rate-limit entry point for actions (which have no direct db access). */
export const consume = internalMutation({
  args: {
    kind: v.union(
      v.literal("sendOtp"),
      v.literal("book"),
      v.literal("checkout"),
      v.literal("message"),
      v.literal("call"),
    ),
    subject: v.string(),
  },
  handler: async (ctx, args) => {
    return await consumeRateLimit(ctx, args.kind, args.subject);
  },
});

type AuditCtx = MutationCtx;

interface AuditArgs {
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  actorId?: string;
  actorName?: string;
}

/** Write an entry to the audit trail, resolving actor info when possible. */
export async function logAudit(ctx: AuditCtx, args: AuditArgs) {
  const me = await getMe(ctx);
  await ctx.db.insert("auditLogs", {
    actorId: (me?._id ?? args.actorId) as never,
    actorName: me
      ? me.name || me.email || "کاربر"
      : args.actorName || undefined,
    action: args.action,
    entity: args.entity,
    entityId: args.entityId,
    details: args.details,
    createdAt: Date.now(),
  });
}

/** Admin: recent audit trail entries. */
export const listAudit = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const logs = await ctx.db
      .query("auditLogs")
      .withIndex("by_created")
      .order("desc")
      .take(100);
    return logs;
  },
});
