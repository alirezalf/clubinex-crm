/**
 * ماژول messages.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { consumeRateLimit } from "./security";

/** The club's admin user id, if any. */
async function getAdminId(ctx: Parameters<typeof getMe>[0]) {
  const admin = await ctx.db
    .query("users")
    .filter((q) => q.eq(q.field("role"), "admin"))
    .take(1);
  return admin[0]?._id ?? null;
}

/** My conversation with the club, oldest first. */
export const thread = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const mine = await ctx.db
      .query("messages")
      .withIndex("by_sender", (q) => q.eq("senderId", me._id))
      .collect();
    const toMe = await ctx.db
      .query("messages")
      .withIndex("by_recipient", (q) => q.eq("recipientId", me._id))
      .collect();

    const all = [...mine, ...toMe].sort((a, b) => a.createdAt - b.createdAt);
    return all;
  },
});

/** Unread count for the current user (messages addressed to them). */
export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return 0;

    const toMe = await ctx.db
      .query("messages")
      .withIndex("by_recipient", (q) => q.eq("recipientId", me._id))
      .collect();
    return toMe.filter((m) => !m.read).length;
  },
});

/** Send a message to the club. */
export const send = mutation({
  args: { body: v.string() },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const limit = await consumeRateLimit(ctx, "message", me._id);
    if (!limit.ok) {
      throw new Error(
        `محدودیت نرخ: کمی بعد دوباره تلاش کنید (${Math.ceil(limit.retryAfter / 1000)} ثانیه)`,
      );
    }

    const body = args.body.trim();
    if (!body) throw new Error("Message cannot be empty");

    const adminId = await getAdminId(ctx);
    if (!adminId) throw new Error("The club has no admin yet");

    await ctx.db.insert("messages", {
      senderId: me._id,
      recipientId: adminId,
      senderName: me.name || me.email || "عضو Clubinex",
      body,
      read: false,
      createdAt: Date.now(),
    });
  },
});

/** Mark my incoming messages as read. */
export const markRead = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return;

    const toMe = await ctx.db
      .query("messages")
      .withIndex("by_recipient", (q) => q.eq("recipientId", me._id))
      .collect();
    for (const m of toMe) {
      if (!m.read) await ctx.db.patch(m._id, { read: true });
    }
  },
});

/** Admin: every conversation, grouped by member. */
export const adminThreads = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;

    const all = await ctx.db.query("messages").order("asc").collect();
    const byUser = new Map<string, typeof all>();
    const names = new Map<string, string>();

    for (const m of all) {
      const otherId =
        m.senderId === (await getAdminId(ctx)) ? m.recipientId : m.senderId;
      const key = String(otherId);
      if (!byUser.has(key)) byUser.set(key, []);
      byUser.get(key)!.push(m);
      if (!names.has(key)) {
        const u = await ctx.db.get(otherId);
        names.set(key, u?.name || u?.email || "عضو Clubinex");
      }
    }

    return Array.from(byUser.entries()).map(([userId, messages]) => ({
      userId,
      name: names.get(userId) || "عضو Clubinex",
      messages,
    }));
  },
});

/** Admin: reply to a member. */
export const adminReply = mutation({
  args: { recipientId: v.id("users"), body: v.string() },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    const body = args.body.trim();
    if (!body) throw new Error("Message cannot be empty");

    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    await ctx.db.insert("messages", {
      senderId: me._id,
      recipientId: args.recipientId,
      senderName: "باشگاه Clubinex",
      body,
      read: false,
      createdAt: Date.now(),
    });
  },
});
