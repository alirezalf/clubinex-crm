/**
 * ماژول contacts.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

/** Loyalty tiers by lifetime spend (Toman). */
export const TIERS = [
  {
    key: "vip",
    min: 40_000_000,
    label: "VIP",
    className: "bg-amber-500/15 text-amber-700",
  },
  {
    key: "loyal",
    min: 10_000_000,
    label: "وفادار",
    className: "bg-violet-500/15 text-violet-700",
  },
  {
    key: "regular",
    min: 1_000_000,
    label: "عادی",
    className: "bg-sky-500/15 text-sky-700",
  },
  {
    key: "new",
    min: 0,
    label: "جدید",
    className: "bg-slate-500/15 text-slate-600",
  },
] as const;

export function tierOf(spend: number) {
  for (const t of TIERS) {
    if (spend >= t.min) return t;
  }
  return TIERS[TIERS.length - 1];
}

/** Normalize a phone for matching. */
function normalizePhone(phone: string) {
  return phone
    .replace(/\D/g, "")
    .replace(/^(00|98|0)/, "")
    .replace(/^9/, "9");
}

/** Find the member account linked to a contact (by email or phone). */
async function matchUser(
  ctx: Parameters<typeof getMe>[0],
  contact: { email?: string; phone?: string },
) {
  const users = await ctx.db.query("users").collect();
  return users.find((u) => {
    if (u.isAnonymous) return false;
    if (contact.email && u.email) {
      if (u.email.toLowerCase() === contact.email.toLowerCase()) return true;
    }
    if (contact.phone && u.phone) {
      if (normalizePhone(u.phone) === normalizePhone(contact.phone))
        return true;
    }
    return false;
  });
}

/** Lifetime spend + activity for a contact's linked member account. */
async function activity(
  ctx: Parameters<typeof getMe>[0],
  userId: string | undefined,
) {
  if (!userId) {
    return { totalSpent: 0, bookings: 0, orders: 0 };
  }
  const orders = await ctx.db
    .query("orders")
    .withIndex("by_user", (q) => q.eq("userId", userId as never))
    .collect();
  const bookings = await ctx.db
    .query("bookings")
    .withIndex("by_user", (q) => q.eq("userId", userId as never))
    .collect();
  const totalSpent = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.total, 0);
  return { totalSpent, bookings: bookings.length, orders: orders.length };
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const contacts = await ctx.db
      .query("contacts")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .order("desc")
      .collect();

    const result = [];
    for (const contact of contacts) {
      const user = await matchUser(ctx, contact);
      const act = await activity(ctx, user?._id);
      const tier = contact.tier ?? tierOf(act.totalSpent).key;
      result.push({
        ...contact,
        displayName: [contact.firstName, contact.lastName]
          .filter(Boolean)
          .join(" "),
        tier,
        totalSpent: act.totalSpent,
        bookings: act.bookings,
        orders: act.orders,
      });
    }
    return result;
  },
});

/** Admin: full customer profile with history timeline across all sections. */
export const history = query({
  args: { contactId: v.id("contacts") },
  handler: async (ctx, { contactId }) => {
    if (!(await isAdminUser(ctx))) return null;

    const contact = await ctx.db.get(contactId);
    if (!contact) return null;

    const user = await matchUser(ctx, contact);
    const act = await activity(ctx, user?._id);
    const tier = contact.tier ?? tierOf(act.totalSpent).key;

    const timeline: Array<{
      type: string;
      label: string;
      detail: string;
      at: number;
    }> = [];

    if (user) {
      const orders = await ctx.db
        .query("orders")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .order("desc")
        .collect();
      const bookings = await ctx.db
        .query("bookings")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .order("desc")
        .collect();
      const sent = await ctx.db
        .query("messages")
        .withIndex("by_sender", (q) => q.eq("senderId", user._id))
        .collect();
      const received = await ctx.db
        .query("messages")
        .withIndex("by_recipient", (q) => q.eq("recipientId", user._id))
        .collect();

      for (const o of orders) {
        timeline.push({
          type: "order",
          label: `سفارش: ${o.productName}`,
          detail: `${o.quantity} عدد · ${o.total.toLocaleString("en-US")} تومان · ${o.status}`,
          at: o.createdAt,
        });
      }
      for (const b of bookings) {
        timeline.push({
          type: "booking",
          label: `رزرو: ${b.productName}`,
          detail: `${b.dateJalali} ساعت ${b.timeSlot} · ${b.status}`,
          at: b.createdAt,
        });
      }
      for (const m of [...sent, ...received]) {
        timeline.push({
          type: "message",
          label: m.senderId === user._id ? "پیام به باشگاه" : "پیام از باشگاه",
          detail: m.body.slice(0, 120),
          at: m.createdAt,
        });
      }
    }

    const calls = await ctx.db.query("callLogs").collect();
    for (const c of calls) {
      const match =
        (contact.phone &&
          normalizePhone(contact.phone) === normalizePhone(c.callerNumber)) ||
        (contact.email && c.contactId === contact._id);
      if (match) {
        timeline.push({
          type: "call",
          label: `تماس ${c.direction === "inbound" ? "ورودی" : "خروجی"}`,
          detail: `${c.callerNumber}${c.duration ? ` · ${c.duration} ثانیه` : ""}${c.status ? ` · ${c.status}` : ""}`,
          at: c.createdAt,
        });
      }
    }

    if (contact.notes) {
      timeline.push({
        type: "note",
        label: "یادداشت",
        detail: contact.notes,
        at: contact.updatedAt,
      });
    }

    timeline.sort((a, b) => b.at - a.at);

    return {
      contact,
      tier,
      totalSpent: act.totalSpent,
      bookings: act.bookings,
      orders: act.orders,
      member: user
        ? {
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
          }
        : null,
      timeline,
    };
  },
});

/** Admin: manually set a contact's loyalty tier. */
export const setTier = mutation({
  args: {
    contactId: v.id("contacts"),
    tier: v.union(
      v.literal("new"),
      v.literal("regular"),
      v.literal("loyal"),
      v.literal("vip"),
    ),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const contact = await ctx.db.get(args.contactId);
    if (!contact) throw new Error("Contact not found");
    await ctx.db.patch(args.contactId, {
      tier: args.tier,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      action: `contact.tier_${args.tier}`,
      entity: "contacts",
      entityId: args.contactId,
      details: `${contact.firstName} ${contact.lastName}`,
    });
  },
});

const contactInput = {
  firstName: v.string(),
  lastName: v.string(),
  company: v.optional(v.string()),
  jobTitle: v.optional(v.string()),
  phone: v.optional(v.string()),
  email: v.optional(v.string()),
  tags: v.array(v.string()),
  notes: v.optional(v.string()),
  tier: v.optional(
    v.union(
      v.literal("new"),
      v.literal("regular"),
      v.literal("loyal"),
      v.literal("vip"),
    ),
  ),
};

export const create = mutation({
  args: {
    ...contactInput,
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Not authenticated");
    }

    const now = Date.now();
    const id = await ctx.db.insert("contacts", {
      ownerId: userId,
      firstName: args.firstName.trim(),
      lastName: args.lastName.trim(),
      company: args.company?.trim() || undefined,
      jobTitle: args.jobTitle?.trim() || undefined,
      phone: args.phone?.trim() || undefined,
      email: args.email?.trim() || undefined,
      tags: args.tags.map((t) => t.trim()).filter(Boolean),
      notes: args.notes?.trim() || undefined,
      tier: args.tier,
      createdAt: now,
      updatedAt: now,
    });

    await logAudit(ctx, {
      action: "contact.created",
      entity: "contacts",
      entityId: id,
      details: `${args.firstName} ${args.lastName}`,
    });
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.id("contacts"),
    ...contactInput,
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Not authenticated");
    }

    const existing = await ctx.db.get(args.id);
    if (!existing || existing.ownerId !== userId) {
      throw new Error("Contact not found");
    }

    await ctx.db.patch(args.id, {
      firstName: args.firstName.trim(),
      lastName: args.lastName.trim(),
      company: args.company?.trim() || undefined,
      jobTitle: args.jobTitle?.trim() || undefined,
      phone: args.phone?.trim() || undefined,
      email: args.email?.trim() || undefined,
      tags: args.tags.map((t) => t.trim()).filter(Boolean),
      notes: args.notes?.trim() || undefined,
      tier: args.tier,
      updatedAt: Date.now(),
    });

    await logAudit(ctx, {
      action: "contact.updated",
      entity: "contacts",
      entityId: args.id,
      details: `${args.firstName} ${args.lastName}`,
    });
    return args.id;
  },
});

export const remove = mutation({
  args: {
    id: v.id("contacts"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Not authenticated");
    }

    const existing = await ctx.db.get(args.id);
    if (!existing || existing.ownerId !== userId) {
      throw new Error("Contact not found");
    }

    await ctx.db.delete(args.id);
    await logAudit(ctx, {
      action: "contact.deleted",
      entity: "contacts",
      entityId: args.id,
      details: `${existing.firstName} ${existing.lastName}`,
    });
  },
});
