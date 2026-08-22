/**
 * ماژول support.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Live support chat (customer ↔ support queue).
//
// A customer opens a chat addressed to a department (پشتیبانی / فروش / مالی /
// فنی). The conversation enters the admin queue; the first admin to open it
// claims it (assigned) and replies. Departments make routing explicit on both
// sides — the customer sees where their request went, the admin sees which
// department each conversation belongs to.

import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { consumeRateLimit, logAudit } from "./security";

export const DEPARTMENTS = [
  { key: "support", label: "پشتیبانی", cls: "bg-sky-500/15 text-sky-700" },
  { key: "sales", label: "فروش", cls: "bg-violet-500/15 text-violet-700" },
  {
    key: "finance",
    label: "مالی و صورتحساب",
    cls: "bg-emerald-500/15 text-emerald-700",
  },
  { key: "technical", label: "فنی", cls: "bg-amber-500/15 text-amber-700" },
] as const;

export const departmentLabel = (key: string) =>
  DEPARTMENTS.find((d) => d.key === key)?.label ?? key;
export const departmentCls = (key: string) =>
  DEPARTMENTS.find((d) => d.key === key)?.cls ??
  "bg-slate-500/15 text-slate-600";

/* ---------------- Customer side ---------------- */

/** The customer's open (not closed) conversation, if any. */
export const myOpen = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const convos = await ctx.db
      .query("supportConversations")
      .withIndex("by_customer", (q) => q.eq("customerId", me._id))
      .collect();
    return convos.find((c) => c.status !== "closed") ?? null;
  },
});

/** Unread count for the customer (widget badge). */
export const customerUnread = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return 0;
    const convos = await ctx.db
      .query("supportConversations")
      .withIndex("by_customer", (q) => q.eq("customerId", me._id))
      .collect();
    return convos.filter((c) => c.unreadByCustomer).length;
  },
});

/** Start a conversation addressed to a department. Reuses an open one. */
export const start = mutation({
  args: { department: v.string() },
  handler: async (ctx, { department }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const existing = await myOpenQuery(ctx, me._id);
    if (existing) return existing._id;

    const now = Date.now();
    const id = await ctx.db.insert("supportConversations", {
      customerId: me._id,
      customerName: me.name || me.email || "عضو Clubinex",
      department,
      status: "open",
      assignedToId: undefined,
      lastMessageAt: now,
      lastMessage: undefined,
      unreadByCustomer: false,
      unreadByAdmins: false,
      createdAt: now,
    });
    await logAudit(ctx, {
      action: "support.started",
      entity: "supportConversations",
      entityId: id,
      details: `${me.name || me.email} ← ${departmentLabel(department)}`,
    });
    return id;
  },
});

async function myOpenQuery(ctx: Parameters<typeof getMe>[0], userId: string) {
  const convos = await ctx.db
    .query("supportConversations")
    .withIndex("by_customer", (q) => q.eq("customerId", userId as never))
    .collect();
  return convos.find((c) => c.status !== "closed") ?? null;
}

/** Customer sends a message in their conversation. */
export const sendCustomer = mutation({
  args: { conversationId: v.id("supportConversations"), body: v.string() },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");
    const conv = await ctx.db.get(args.conversationId);
    if (!conv || conv.customerId !== me._id) throw new Error("دسترسی ندارید");
    if (conv.status === "closed") throw new Error("این گفتگو بسته شده است");

    const limit = await consumeRateLimit(ctx, "message", me._id);
    if (!limit.ok) {
      throw new Error(
        `محدودیت نرخ: کمی بعد دوباره تلاش کنید (${Math.ceil(limit.retryAfter / 1000)} ثانیه)`,
      );
    }

    const body = args.body.trim();
    if (!body) throw new Error("متن پیام نمی‌تواند خالی باشد");

    await ctx.db.insert("supportMessages", {
      conversationId: args.conversationId,
      senderId: me._id,
      senderName: me.name || me.email || "عضو Clubinex",
      fromCustomer: true,
      body,
      createdAt: Date.now(),
    });
    await ctx.db.patch(args.conversationId, {
      lastMessage: body,
      lastMessageAt: Date.now(),
      unreadByCustomer: false,
      unreadByAdmins: true,
      status: conv.status === "closed" ? "open" : conv.status,
    });
  },
});

/** Mark my incoming admin replies as read. */
export const markCustomerRead = mutation({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await getMe(ctx);
    if (!me) return;
    const conv = await ctx.db.get(conversationId);
    if (!conv || conv.customerId !== me._id) return;
    await ctx.db.patch(conversationId, { unreadByCustomer: false });
  },
});

/* ---------------- Admin / queue side ---------------- */

/** Full queue: every conversation with customer info, newest activity first. */
export const listQueue = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const convos = await ctx.db
      .query("supportConversations")
      .order("desc")
      .collect();
    const result = [];
    for (const c of convos) {
      const customer = await ctx.db.get(c.customerId);
      let assigneeName: string | null = null;
      if (c.assignedToId) {
        const a = await ctx.db.get(c.assignedToId);
        assigneeName = a?.name || a?.email || null;
      }
      result.push({
        ...c,
        customerEmail: customer?.email ?? null,
        customerPhone: customer?.phone ?? null,
        assigneeName,
      });
    }
    return result;
  },
});

/** Unread conversations for the admins (nav badge). */
export const unreadForAdmins = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return 0;
    const convos = await ctx.db.query("supportConversations").collect();
    return convos.filter((c) => c.unreadByAdmins && c.status !== "closed")
      .length;
  },
});

/** Claim a queued conversation (assign to the current admin). */
export const claim = mutation({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const conv = await ctx.db.get(conversationId);
    if (!conv) throw new Error("Conversation not found");
    await ctx.db.patch(conversationId, {
      assignedToId: me._id,
      status: "claimed",
      unreadByAdmins: false,
    });
    await logAudit(ctx, {
      action: "support.claimed",
      entity: "supportConversations",
      entityId: conversationId,
      details: `${conv.customerName} ← ${me.name || me.email}`,
    });
  },
});

/** Admin sends a reply (auto-claims the conversation). */
export const sendAdmin = mutation({
  args: { conversationId: v.id("supportConversations"), body: v.string() },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    const body = args.body.trim();
    if (!body) throw new Error("متن پاسخ نمی‌تواند خالی باشد");

    const conv = await ctx.db.get(args.conversationId);
    if (!conv) throw new Error("Conversation not found");

    await ctx.db.insert("supportMessages", {
      conversationId: args.conversationId,
      senderId: me._id,
      senderName: me.name || me.email || "پشتیبانی",
      fromCustomer: false,
      body,
      createdAt: Date.now(),
    });
    await ctx.db.patch(args.conversationId, {
      lastMessage: body,
      lastMessageAt: Date.now(),
      assignedToId: me._id,
      status: "claimed",
      unreadByAdmins: false,
      unreadByCustomer: true,
    });
    
    // Add in-app notification
    await ctx.db.insert("inAppNotifications", {
      userId: conv.customerId,
      title: "پاسخ جدید از پشتیبانی",
      body: body.slice(0, 100),
      type: "message",
      link: "/chat",
      isRead: false,
      createdAt: Date.now(),
    });
    
    await logAudit(ctx, {
      action: "support.replied",
      entity: "supportConversations",
      entityId: args.conversationId,
      details: conv.customerName,
    });
  },
});

/** Close a conversation. */
export const close = mutation({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, { conversationId }) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const conv = await ctx.db.get(conversationId);
    if (!conv) throw new Error("Conversation not found");
    await ctx.db.patch(conversationId, {
      status: "closed",
      unreadByAdmins: false,
    });
    await logAudit(ctx, {
      action: "support.closed",
      entity: "supportConversations",
      entityId: conversationId,
      details: conv.customerName,
    });
  },
});

/** Messages of a conversation (owner or admin), and mark read for the viewer. */
export const messages = query({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const conv = await ctx.db.get(conversationId);
    if (!conv) return null;
    const isOwner = conv.customerId === me._id;
    const isAdmin = await isAdminUser(ctx);
    if (!isOwner && !isAdmin) return null;

    const msgs = await ctx.db
      .query("supportMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", conversationId),
      )
      .order("asc")
      .collect();
    return { conversationId, department: conv.department, msgs };
  },
});

/* ---------------- FAQ knowledge base ---------------- */

/** Public: active FAQs (used by the live-chat widget and the landing page). */
export const listFaqs = query({
  args: {},
  handler: async (ctx) => {
    const faqs = await ctx.db
      .query("faqs")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
    return faqs.sort((a, b) => a.createdAt - b.createdAt);
  },
});

/** Admin: every FAQ (active + inactive) for management. */
export const listAllFaqs = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("faqs").order("desc").collect();
  },
});

/** Admin: create or update an FAQ entry. */
export const saveFaq = mutation({
  args: {
    id: v.optional(v.id("faqs")),
    question: v.string(),
    answer: v.string(),
    category: v.string(),
    keywords: v.array(v.string()),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const now = Date.now();
    const question = args.question.trim();
    const answer = args.answer.trim();
    if (!question || !answer) throw new Error("متن سوال و پاسخ الزامی است");
    const keywords = args.keywords.map((k) => k.trim()).filter(Boolean);

    if (args.id) {
      const existing = await ctx.db.get(args.id);
      if (!existing) throw new Error("FAQ not found");
      await ctx.db.patch(args.id, {
        question,
        answer,
        category: args.category,
        keywords,
        active: args.active,
        updatedAt: now,
      });
      return args.id;
    }
    return await ctx.db.insert("faqs", {
      question,
      answer,
      category: args.category,
      keywords,
      active: args.active,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/** Admin: delete an FAQ entry. */
export const deleteFaq = mutation({
  args: { id: v.id("faqs") },
  handler: async (ctx, { id }) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    await ctx.db.delete(id);
  },
});

/**
 * Internal: insert an instant (FAQ/AI) reply into a conversation so it shows
 * up as a "دستیار هوشمند" message in both the customer widget and the admin
 * queue. Called from the auto-reply action (supportAI.ts).
 */
export const insertSystemReply = internalMutation({
  args: { conversationId: v.id("supportConversations"), body: v.string() },
  handler: async (ctx, args) => {
    const conv = await ctx.db.get(args.conversationId);
    if (!conv) return;
    const body = args.body.trim();
    if (!body) return;
    await ctx.db.insert("supportMessages", {
      conversationId: args.conversationId,
      senderId: conv.customerId,
      senderName: "دستیار هوشمند",
      fromCustomer: false,
      body,
      isAuto: true,
      createdAt: Date.now(),
    });
    await ctx.db.patch(args.conversationId, {
      lastMessage: body,
      lastMessageAt: Date.now(),
      unreadByCustomer: true,
      unreadByAdmins: false,
    });
  },
});

/**
 * Internal: snapshot for the auto-reply assistant. Only returns a context
 * when the newest message is from the customer (so we never double-answer).
 */
export const getAutoReplyContext = internalQuery({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const conv = await ctx.db.get(conversationId);
    if (!conv) return null;
    const isOwner = conv.customerId === me._id;
    const isAdmin = await isAdminUser(ctx);
    if (!isOwner && !isAdmin) return null;

    const latest = await ctx.db
      .query("supportMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", conversationId),
      )
      .order("desc")
      .take(1);
    const msg = latest[0];
    if (!msg || !msg.fromCustomer) return null;

    const faqs = await ctx.db
      .query("faqs")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
    const products = await ctx.db
      .query("products")
      .withIndex("by_active", (q) => q.eq("active", true))
      .take(30);

    return {
      latestBody: msg.body,
      department: conv.department,
      faqs: faqs.map((f) => ({
        question: f.question,
        answer: f.answer,
        keywords: f.keywords,
      })),
      products: products.map((p) => ({
        name: p.name,
        tagline: p.tagline ?? "",
        price: p.price,
      })),
    };
  },
});

/** Idempotent seed: inserts the starter FAQ knowledge base once. */
export const seedFaqsIfEmpty = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("faqs").take(1);
    if (existing.length > 0) return { seeded: false };

    const now = Date.now();
    const samples = [
      {
        question: "چطور عضو باشگاه شوم؟",
        answer:
          "از دکمه «شروع کنید» در صفحه اصلی وارد شوید، ایمیل خود را ثبت کنید و کد تأیید را وارد نمایید. حسابتان همان لحظه ساخته می‌شود و می‌توانید از کاتالوگ، رزرو و انجمن استفاده کنید.",
        category: "support",
        keywords: ["عضویت", "ثبت‌نام", "ورود", "حساب", "ایمیل"],
      },
      {
        question: "چطور یک جلسه یا رویداد را رزرو کنم؟",
        answer:
          "از کاتالوگ، محصول یا رویداد موردنظر را باز کنید و دکمه «رزرو» را بزنید. تاریخ را با تقویم شمسی انتخاب کنید، زمان دلخواه را ببینید و رزرو خود را تأیید کنید. رزروها در داشبورد شما نمایش داده می‌شوند.",
        category: "support",
        keywords: ["رزرو", "جلسه", "رویداد", "زمان", "تقویم"],
      },
      {
        question: "نحوه خرید و پرداخت چگونه است؟",
        answer:
          "محصول را به سبد اضافه کنید و در مرحله پرداخت، اطلاعات خود را وارد نمایید. پس از پرداخت، فاکتور و سابقه سفارش در داشبورد شما ثبت می‌شود و همیشه قابل مشاهده است.",
        category: "sales",
        keywords: ["خرید", "پرداخت", "فاکتور", "سفارش", "سبد", "قیمت"],
      },
      {
        question: "تفاوت عضویت پایه و طلایی چیست؟",
        answer:
          "عضویت پایه شامل کاتالوگ، رزرو جلسات، انجمن و خرید است؛ عضویت طلایی همه‌چیز را باز می‌کند: رزرو نامحدود، تخفیف همیشگی، دعوت به رویدادهای اختصاصی و پشتیبانی ویژه. جزئیات کامل در صفحه محصول هر عضویت آمده است.",
        category: "sales",
        keywords: ["پایه", "طلایی", "عضویت", "تفاوت", "مقایسه"],
      },
      {
        question: "بازگشت وجه یا لغو رزرو چگونه انجام می‌شود؟",
        answer:
          "برای لغو رزرو یا درخواست بازگشت وجه، با دپارتمان «مالی و صورتحساب» در گفتگوی زنده یا از طریق تیکت پشتیبانی در تماس باشید؛ تیم ما در کمتر از ۲۴ ساعت رسیدگی می‌کند.",
        category: "finance",
        keywords: ["لغو", "بازگشت", "وجه", "استرداد", "پول"],
      },
      {
        question: "ساعات پاسخگویی پشتیبانی چگونه است؟",
        answer:
          "گفتگوی زنده در ساعات کاری باشگاه (۸ صبح تا ۱۰ شب) با پاسخ سریع کارشناسان در دسترس است. خارج از این ساعات، دستیار هوشمند و تیکت پشتیبانی همیشه آماده‌اند.",
        category: "support",
        keywords: ["ساعت", "پاسخگویی", "پشتیبانی", "زمان", "تیکت"],
      },
      {
        question: "چطور در انجمن عضوها پست بگذارم؟",
        answer:
          "از منوی «انجمن» وارد شوید و با دکمه «پست جدید» موضوع، متن و تصویر اختیاری خود را ثبت کنید. سایر اعضا می‌توانند نظر بدهند و شما هم پاسخ دهید.",
        category: "support",
        keywords: ["انجمن", "پست", "نظر", "کامنت", "مطلب"],
      },
      {
        question: "آیا امکان ارسال پیام مستقیم به اعضا وجود دارد؟",
        answer:
          "بله؛ از بخش «گفت‌وگو» در منوی اصلی می‌توانید با هر عضو باشگاه گفتگوی خصوصی و زنده شروع کنید و پیام‌ها لحظه‌ای به دست مخاطب می‌رسند.",
        category: "support",
        keywords: ["گفتگو", "پیام", "خصوصی", "مستقیم", "چت"],
      },
    ];

    for (const f of samples) {
      await ctx.db.insert("faqs", {
        ...f,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
    }
    return { seeded: true };
  },
});

/* ---------------- Demo seed ---------------- */

export const seedSupportDemo = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("supportConversations").take(1);
    if (existing.length > 0) return { seeded: false };

    const admin = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);
    const adminId = admin[0]?._id;
    if (!adminId) return { seeded: false };
    const adminName = admin[0]?.name || "پشتیبانی باشگاه";

    const now = Date.now();
    const hour = 3_600_000;

    const sara = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", "sara@example.com"))
      .unique();
    const ali = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", "ali@example.com"))
      .unique();

    if (sara) {
      const c1 = await ctx.db.insert("supportConversations", {
        customerId: sara._id,
        customerName: sara.name || "سارا احمدی",
        department: "support",
        status: "claimed",
        assignedToId: adminId,
        lastMessageAt: now - 20 * 60_000,
        lastMessage: "ممنون، مشکل حل شد.",
        unreadByCustomer: false,
        unreadByAdmins: false,
        createdAt: now - 2 * hour,
      });
      await ctx.db.insert("supportMessages", {
        conversationId: c1,
        senderId: sara._id,
        senderName: sara.name || "سارا احمدی",
        fromCustomer: true,
        body: "سلام، برای تمدید عضویتم سوال داشتم.",
        createdAt: now - 2 * hour,
      });
      await ctx.db.insert("supportMessages", {
        conversationId: c1,
        senderId: adminId,
        senderName: adminName,
        fromCustomer: false,
        body: "سلام سارا جان، در خدمتیم. لطفاً بفرمایید.",
        createdAt: now - 90 * 60_000,
      });
      await ctx.db.insert("supportMessages", {
        conversationId: c1,
        senderId: sara._id,
        senderName: sara.name || "سارا احمدی",
        fromCustomer: true,
        body: "ممنون، مشکل حل شد.",
        createdAt: now - 20 * 60_000,
      });
    }

    if (ali) {
      const c2 = await ctx.db.insert("supportConversations", {
        customerId: ali._id,
        customerName: ali.name || "علی محمدی",
        department: "sales",
        status: "open",
        assignedToId: undefined,
        lastMessageAt: now - 8 * 60_000,
        lastMessage: "برای خرید اشتراک سازمانی راهنمایی می‌خواستم.",
        unreadByCustomer: false,
        unreadByAdmins: true,
        createdAt: now - 40 * 60_000,
      });
      await ctx.db.insert("supportMessages", {
        conversationId: c2,
        senderId: ali._id,
        senderName: ali.name || "علی محمدی",
        fromCustomer: true,
        body: "سلام، برای خرید اشتراک سازمانی راهنمایی می‌خواستم.",
        createdAt: now - 40 * 60_000,
      });
      await ctx.db.insert("supportMessages", {
        conversationId: c2,
        senderId: ali._id,
        senderName: ali.name || "علی محمدی",
        fromCustomer: true,
        body: "تخفیف برای ۱۰ نفر هم حساب می‌شود؟",
        createdAt: now - 8 * 60_000,
      });
    }

    return { seeded: true };
  },
});
