/**
 * ماژول tickets.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { consumeRateLimit, logAudit } from "./security";
import { runWorkflows } from "./workflows";

export const TICKET_STATUS = [
  "open",
  "in_progress",
  "resolved",
  "closed",
] as const;
export const TICKET_PRIORITY = ["low", "normal", "high", "urgent"] as const;

/** My tickets, newest first, with unread reply counts. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const tickets = await ctx.db
      .query("tickets")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .order("desc")
      .collect();

    const result = [];
    for (const t of tickets) {
      const replies = await ctx.db
        .query("ticketReplies")
        .withIndex("by_ticket", (q) => q.eq("ticketId", t._id))
        .collect();
      result.push({
        ...t,
        replyCount: replies.length,
        unread: replies.filter((r) => !r.read && r.senderId !== me._id).length,
        latestReplyAt: replies.length
          ? Math.max(...replies.map((r) => r.createdAt))
          : undefined,
        slaBreached:
          t.slaDeadline !== undefined ? Date.now() > t.slaDeadline : false,
      });
    }
    return result;
  },
});

/** Unread reply count for the signed-in member. */
export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return 0;

    const tickets = await ctx.db
      .query("tickets")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    let count = 0;
    for (const t of tickets) {
      const replies = await ctx.db
        .query("ticketReplies")
        .withIndex("by_ticket", (q) => q.eq("ticketId", t._id))
        .collect();
      count += replies.filter((r) => !r.read && r.senderId !== me._id).length;
    }
    return count;
  },
});

/** Admin: every ticket, newest first. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const tickets = await ctx.db.query("tickets").order("desc").collect();

    const result = [];
    for (const t of tickets) {
      const replies = await ctx.db
        .query("ticketReplies")
        .withIndex("by_ticket", (q) => q.eq("ticketId", t._id))
        .collect();
      result.push({
        ...t,
        replyCount: replies.length,
        slaBreached:
          t.slaDeadline !== undefined ? Date.now() > t.slaDeadline : false,
      });
    }
    return result;
  },
});

/** A ticket with its full reply thread (owner or admin). */
export const getThread = query({
  args: { ticketId: v.id("tickets") },
  handler: async (ctx, { ticketId }) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const ticket = await ctx.db.get(ticketId);
    if (!ticket) return null;
    if (ticket.userId !== me._id && !(await isAdminUser(ctx))) return null;

    const replies = await ctx.db
      .query("ticketReplies")
      .withIndex("by_ticket", (q) => q.eq("ticketId", ticketId))
      .order("asc")
      .collect();
    return { ticket, replies };
  },
});

export const create = mutation({
  args: {
    subject: v.string(),
    body: v.string(),
    department: v.optional(v.string()),
    priority: v.union(
      v.literal("low"),
      v.literal("normal"),
      v.literal("high"),
      v.literal("urgent"),
    ),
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

    const subject = args.subject.trim();
    const body = args.body.trim();
    if (!subject || !body) throw new Error("عنوان و متن تیکت الزامی است");

    const now = Date.now();
    const id = await ctx.db.insert("tickets", {
      userId: me._id,
      authorName: me.name || me.email || "عضو Clubinex",
      subject,
      body,
      department: args.department || "support",
      status: "open",
      priority: args.priority,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "ticket.created",
      entity: "tickets",
      entityId: id,
      details: subject,
    });
    // Workflow automation (گردش‌کار) for new tickets.
    await runWorkflows(ctx, "ticket", {
      subject,
      body,
      userId: me._id,
      email: me.email,
    });
    // SLA: compute the response deadline from the active SLA policies.
    await ctx.scheduler.runAfter(0, internal.advancedService.applySlaToTicket, {
      ticketId: id,
    });
    return id;
  },
});

/** Reply to a ticket (member or admin). Notifies the owner on admin replies. */
export const reply = mutation({
  args: {
    ticketId: v.id("tickets"),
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
    if (!body) throw new Error("متن پاسخ نمی‌تواند خالی باشد");

    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");
    if (ticket.userId !== me._id && !(await isAdminUser(ctx))) {
      throw new Error("دسترسی ندارید");
    }

    await ctx.db.insert("ticketReplies", {
      ticketId: args.ticketId,
      senderId: me._id,
      senderName: me.name || me.email || "عضو Clubinex",
      body,
      read: false,
      createdAt: Date.now(),
    });

    const isAdminReply = ticket.userId !== me._id;
    await ctx.db.patch(args.ticketId, {
      updatedAt: Date.now(),
      status:
        isAdminReply && ticket.status === "open"
          ? "in_progress"
          : ticket.status,
    });
    await logAudit(ctx, {
      action: isAdminReply ? "ticket.admin_replied" : "ticket.replied",
      entity: "tickets",
      entityId: args.ticketId,
      details: ticket.subject,
    });

    // Notify the ticket owner (email + SMS) when the club replies.
    if (isAdminReply) {
      const owner = await ctx.db.get(ticket.userId);
      await ctx.db.insert("inAppNotifications", {
        userId: ticket.userId,
        title: `پاسخ به تیکت: ${ticket.subject}`,
        body: body.slice(0, 100),
        type: "ticket",
        link: `/tickets`,
        isRead: false,
        createdAt: Date.now(),
      });
      
      await ctx.scheduler.runAfter(
        0,
        api.notifications.sendTicketReplyNotification,
        {
          email: owner?.email ?? undefined,
          phone: owner?.phone ?? undefined,
          subject: ticket.subject,
          body: body.slice(0, 120),
          ticketId: args.ticketId,
        },
      );
    }
  },
});

/** Admin: change ticket status / priority. */
export const setStatus = mutation({
  args: {
    ticketId: v.id("tickets"),
    status: v.union(
      v.literal("open"),
      v.literal("in_progress"),
      v.literal("resolved"),
      v.literal("closed"),
    ),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");
    await ctx.db.patch(args.ticketId, {
      status: args.status,
      updatedAt: Date.now(),
      slaBreached:
        ticket.slaDeadline !== undefined
          ? Date.now() > ticket.slaDeadline
          : ticket.slaBreached,
    });
    await logAudit(ctx, {
      action: `ticket.${args.status}`,
      entity: "tickets",
      entityId: args.ticketId,
      details: ticket.subject,
    });

    // Notification rule event (ticket_update) for the owner.
    await ctx.runMutation(internal.inAppNotifications.triggerEvent, {
      event: "ticket_update",
      userId: ticket.userId,
      dynamicData: { subject: ticket.subject, status: args.status },
    });

    // NPS/CSAT surveys configured with triggerEvent "ticket_closed".
    if (args.status === "resolved" || args.status === "closed") {
      await ctx.runMutation(internal.marketing.triggerSurveyNotifications, {
        event: "ticket_closed",
        userId: ticket.userId,
      });
    }
  },
});

/** Mark the current user's incoming replies as read. */
export const markRead = mutation({
  args: { ticketId: v.id("tickets") },
  handler: async (ctx, { ticketId }) => {
    const me = await getMe(ctx);
    if (!me) return;
    const ticket = await ctx.db.get(ticketId);
    if (!ticket || ticket.userId !== me._id) return;

    const replies = await ctx.db
      .query("ticketReplies")
      .withIndex("by_ticket", (q) => q.eq("ticketId", ticketId))
      .collect();
    for (const r of replies) {
      if (!r.read && r.senderId !== me._id) {
        await ctx.db.patch(r._id, { read: true });
      }
    }
  },
});
