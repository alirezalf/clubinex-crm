/**
 * ماژول chat.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe } from "./helpers";
import { consumeRateLimit } from "./security";

/** My conversations, newest activity first, with the other member's info. */
export const listConversations = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const all = await ctx.db.query("conversations").collect();
    const mine = all.filter((c) => c.participants.includes(me._id));
    mine.sort((a, b) => b.lastMessageAt - a.lastMessageAt);

    const result = [];
    for (const c of mine) {
      const otherId = c.participants.find((p) => p !== me._id);
      const other = otherId ? await ctx.db.get(otherId) : null;
      const unread = (
        await ctx.db
          .query("directMessages")
          .withIndex("by_conversation", (q) => q.eq("conversationId", c._id))
          .filter((q) =>
            q.and(
              q.eq(q.field("read"), false),
              q.neq(q.field("senderId"), me._id),
            ),
          )
          .collect()
      ).length;
      result.push({
        ...c,
        otherId: otherId ?? null,
        otherName: other?.name || other?.email || "عضو Clubinex",
        unread,
      });
    }
    return result;
  },
});

/** Total unread direct messages across my conversations. */
export const unreadDirectCount = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return 0;

    const all = await ctx.db.query("conversations").collect();
    const mine = all.filter((c) => c.participants.includes(me._id));
    let count = 0;
    for (const c of mine) {
      count += (
        await ctx.db
          .query("directMessages")
          .withIndex("by_conversation", (q) => q.eq("conversationId", c._id))
          .filter((q) =>
            q.and(
              q.eq(q.field("read"), false),
              q.neq(q.field("senderId"), me._id),
            ),
          )
          .collect()
      ).length;
    }
    return count;
  },
});

/** Messages of one of my conversations, oldest first. */
export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participants.includes(me._id)) return null;

    return await ctx.db
      .query("directMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", conversationId),
      )
      .order("asc")
      .collect();
  },
});

/** Members (non-anonymous) for starting a new conversation. */
export const listMembers = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const users = await ctx.db.query("users").collect();
    return users
      .filter((u) => u._id !== me._id && !u.isAnonymous)
      .map((u) => ({
        _id: u._id,
        name: u.name || u.email || "عضو Clubinex",
        email: u.email ?? undefined,
      }));
  },
});

/** Find or create a conversation between me and another member. */
export const startConversation = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, { otherUserId }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");
    if (otherUserId === me._id)
      throw new Error("نمی‌توانید با خودتان گفت‌وگو کنید");

    const all = await ctx.db.query("conversations").collect();
    const existing = all.find(
      (c) =>
        c.participants.includes(me._id) && c.participants.includes(otherUserId),
    );
    if (existing) return existing._id;

    return await ctx.db.insert("conversations", {
      participants: [me._id, otherUserId],
      lastMessageAt: Date.now(),
      lastMessage: undefined,
      createdAt: Date.now(),
    });
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    body: v.string(),
  },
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
    if (!body) throw new Error("پیام نمی‌تواند خالی باشد");

    const conv = await ctx.db.get(args.conversationId);
    if (!conv || !conv.participants.includes(me._id)) {
      throw new Error("Conversation not found");
    }

    await ctx.db.insert("directMessages", {
      conversationId: args.conversationId,
      senderId: me._id,
      body,
      read: false,
      createdAt: Date.now(),
    });
    await ctx.db.patch(args.conversationId, {
      lastMessageAt: Date.now(),
      lastMessage: body.slice(0, 80),
    });
  },
});

/** Mark all incoming messages in a conversation as read. */
export const markRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await getMe(ctx);
    if (!me) return;

    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participants.includes(me._id)) return;

    const messages = await ctx.db
      .query("directMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", conversationId),
      )
      .filter((q) => q.eq(q.field("read"), false))
      .collect();
    for (const m of messages) {
      if (m.senderId !== me._id) {
        await ctx.db.patch(m._id, { read: true });
      }
    }
  },
});
