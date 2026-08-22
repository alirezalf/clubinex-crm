/**
 * ماژول bookings.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "./_generated/api";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser, isoToJalali, formatJalali } from "./helpers";
import { consumeRateLimit, logAudit } from "./security";

const TIME_SLOTS = [
  "۰۹:۰۰",
  "۱۰:۰۰",
  "۱۱:۰۰",
  "۱۲:۰۰",
  "۱۳:۰۰",
  "۱۴:۰۰",
  "۱۵:۰۰",
  "۱۶:۰۰",
  "۱۷:۰۰",
  "۱۸:۰۰",
];

export const timeSlots = query({
  args: {},
  handler: async () => TIME_SLOTS,
});

/** My bookings, newest first. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;
    const bookings = await ctx.db
      .query("bookings")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .order("desc")
      .collect();
    return bookings;
  },
});

/** Admin: every booking across the club. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("bookings").order("desc").collect();
  },
});

export const create = mutation({
  args: {
    productId: v.id("products"),
    date: v.string(), // "YYYY-MM-DD"
    timeSlot: v.string(),
    notes: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const limit = await consumeRateLimit(ctx, "book", me._id);
    if (!limit.ok) {
      throw new Error(
        `محدودیت نرخ: کمی بعد دوباره تلاش کنید (${Math.ceil(limit.retryAfter / 1000)} ثانیه)`,
      );
    }

    const product = await ctx.db.get(args.productId);
    if (!product || !product.active) throw new Error("Product not found");
    if (!product.bookable) throw new Error("This item cannot be booked");

    const j = isoToJalali(args.date);
    const dateJalali = formatJalali(j.jy, j.jm, j.jd);

    const id = await ctx.db.insert("bookings", {
      userId: me._id,
      productId: product._id,
      productName: product.name,
      date: args.date,
      dateJalali,
      timeSlot: args.timeSlot,
      notes: args.notes?.trim() || undefined,
      phone: args.phone?.trim() || undefined,
      status: "pending",
      createdAt: Date.now(),
    });

    await logAudit(ctx, {
      action: "booking.created",
      entity: "bookings",
      entityId: id,
      details: `${product.name} — ${dateJalali} ${args.timeSlot}`,
    });

    // fire email + SMS confirmation in the background
    await ctx.scheduler.runAfter(0, api.notifications.sendBookingConfirmation, {
      email: me.email ?? undefined,
      phone: args.phone?.trim() || undefined,
      productName: product.name,
      dateJalali,
      timeSlot: args.timeSlot,
    });

    return id;
  },
});

export const cancel = mutation({
  args: { id: v.id("bookings") },
  handler: async (ctx, { id }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const booking = await ctx.db.get(id);
    if (!booking || booking.userId !== me._id) {
      throw new Error("Booking not found");
    }
    await ctx.db.patch(id, { status: "cancelled" });
    await logAudit(ctx, {
      action: "booking.cancelled",
      entity: "bookings",
      entityId: id,
      details: booking.productName,
    });
  },
});

/** Admin: confirm / complete / cancel a booking. */
export const setStatus = mutation({
  args: {
    id: v.id("bookings"),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("cancelled"),
      v.literal("completed"),
    ),
  },
  handler: async (ctx, { id, status }) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const booking = await ctx.db.get(id);
    if (!booking) throw new Error("Booking not found");
    await ctx.db.patch(id, { status });
    await logAudit(ctx, {
      action: `booking.${status}`,
      entity: "bookings",
      entityId: id,
      details: booking.productName,
    });

    // Confirmations go out by email + SMS when the club approves a booking.
    if (status === "confirmed") {
      const member = await ctx.db.get(booking.userId);
      await ctx.scheduler.runAfter(
        0,
        api.notifications.sendBookingConfirmation,
        {
          email: member?.email ?? undefined,
          phone: booking.phone ?? member?.phone ?? undefined,
          productName: booking.productName,
          dateJalali: booking.dateJalali,
          timeSlot: booking.timeSlot,
        },
      );
    }
  },
});
