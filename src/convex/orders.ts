/**
 * ماژول orders.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

/** My orders, newest first. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;
    return await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .order("desc")
      .collect();
  },
});

/** Admin: every order in the club. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("orders").order("desc").collect();
  },
});

/** Admin: mark an order paid / pending / cancelled. */
export const setStatus = mutation({
  args: {
    id: v.id("orders"),
    status: v.union(
      v.literal("paid"),
      v.literal("pending"),
      v.literal("cancelled"),
    ),
  },
  handler: async (ctx, { id, status }) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const order = await ctx.db.get(id);
    if (!order) throw new Error("Order not found");
    await ctx.db.patch(id, { status });
    await logAudit(ctx, {
      action: `order.${status}`,
      entity: "orders",
      entityId: id,
      details: `${order.productName} — ${order.total} تومان`,
    });

    if (status === "paid") {
      // Same side effects as a gateway payment (email, stock, invoice, ...).
      await ctx.runMutation(internal.payments.onOrderPaid, { orderId: id });
    } else {
      await ctx.runMutation(internal.inAppNotifications.triggerEvent, {
        event: "order_status",
        userId: order.userId,
        dynamicData: { status, productName: order.productName },
      });
    }
  },
});
