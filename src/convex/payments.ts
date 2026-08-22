/**
 * ماژول payments.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
} from "./_generated/server";
import { api, internal } from "./_generated/api";
import { getMe } from "./helpers";
import { logAudit } from "./security";

const SANDBOX_BASE = "https://sandbox.zarinpal.com";
const LIVE_BASE = "https://payment.zarinpal.com";

function zarinpalBase() {
  return process.env.ZARINPAL_SANDBOX === "true" ? SANDBOX_BASE : LIVE_BASE;
}

// ---- internal helpers (actions have no direct db access) ----

/** Create a pending order and return what the gateway flow needs. */
export const createOrder = internalMutation({
  args: {
    userId: v.id("users"),
    productId: v.id("products"),
    quantity: v.number(),
  },
  returns: v.object({
    orderId: v.id("orders"),
    total: v.number(),
    productName: v.string(),
    userEmail: v.optional(v.string()),
    userPhone: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    const product = await ctx.db.get(args.productId);
    if (!product || !product.active) throw new Error("Product not found");

    const qty = Math.max(1, Math.min(10, Math.floor(args.quantity)));
    const total = product.price * qty;

    const orderId = await ctx.db.insert("orders", {
      userId: args.userId,
      productId: product._id,
      productName: product.name,
      quantity: qty,
      total,
      status: "pending",
      createdAt: Date.now(),
    });

    return {
      orderId,
      total,
      productName: product.name,
      userEmail: user?.email ?? undefined,
      userPhone: user?.phone ?? undefined,
    };
  },
});

/** Store the gateway authority on an order. */
export const attachAuthority = internalMutation({
  args: { orderId: v.id("orders"), authority: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, { authority: args.authority });
  },
});

/** Order lookup for the verify step (actions have no direct db access). */
export const getOrderForVerify = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order) return null;
    return {
      orderId: order._id,
      total: order.total,
      productName: order.productName,
      status: order.status,
    };
  },
});

/** Find the pending order that carries a Zarinpal authority. */
export const findByAuthority = internalQuery({
  args: { authority: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("orders"),
      authority: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    const orders = await ctx.db.query("orders").collect();
    return orders.find((o) => o.authority === args.authority) ?? null;
  },
});

/**
 * Internal: run every post-payment side effect exactly once for a paid
 * order — confirmation email, notification rule, NPS/CSAT survey, stock
 * decrement and automatic invoice creation.
 */
export const onOrderPaid = internalMutation({
  args: {
    orderId: v.id("orders"),
    refId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order || order.status !== "paid") return;

    const user = order.userId ? await ctx.db.get(order.userId) : null;

    // 1) Order confirmation email (Resend, no-op without key).
    await ctx.scheduler.runAfter(0, api.notifications.sendOrderConfirmation, {
      email: user?.email ?? undefined,
      productName: order.productName,
      quantity: order.quantity,
      total: order.total,
      refId: args.refId,
    });

    // 2) Notification rule event (order_status).
    await ctx.runMutation(internal.inAppNotifications.triggerEvent, {
      event: "order_status",
      userId: order.userId,
      dynamicData: { status: "paid", productName: order.productName },
    });

    // 3) NPS/CSAT surveys configured with triggerEvent "order_paid".
    await ctx.runMutation(internal.marketing.triggerSurveyNotifications, {
      event: "order_paid",
      userId: order.userId,
    });

    // 4) Decrement stock (only for inventory-tracked products).
    const product = await ctx.db.get(order.productId);
    if (product && product.stock !== undefined) {
      await ctx.db.patch(product._id, {
        stock: Math.max(0, product.stock - order.quantity),
        updatedAt: Date.now(),
      });
    }

    // 5) Auto-create the invoice (skip when one already exists for the order).
    const invoices = await ctx.db.query("invoices").collect();
    const alreadyInvoiced = invoices.some((i) => i.orderId === order._id);
    if (!alreadyInvoiced) {
      // Next free number (max existing suffix + 1) — deletion-safe.
      let maxNum = 0;
      for (const i of invoices) {
        const m = /^F-(\d+)$/.exec(i.invoiceNumber ?? "");
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      }
      await ctx.db.insert("invoices", {
        invoiceNumber: `F-${String(maxNum + 1).padStart(4, "0")}`,
        orderId: order._id,
        userId: order.userId,
        customerName:
          user?.name ||
          user?.email ||
          `${order.productName} (${order.quantity} عدد)`,
        total: order.total,
        status: "paid",
        paidAt: Date.now(),
        syncStatus: "pending",
        createdAt: Date.now(),
      });
    }

    // 6) Subscription products: buying one auto-creates the member's
    //    subscription (monthly or yearly), starting now.
    if (product?.subscription) {
      const interval =
        product.subscriptionInterval === "yearly" ? "yearly" : "monthly";
      const periodMs =
        interval === "yearly" ? 365 * 86_400_000 : 30 * 86_400_000;
      const now = Date.now();
      await ctx.db.insert("subscriptions", {
        userId: order.userId,
        productId: product._id,
        planName: product.name,
        status: "active",
        startDate: now,
        currentPeriodEnd: now + periodMs,
        amount: order.total,
        interval,
        createdAt: now,
        updatedAt: now,
      });
    }
  },
});

/** Apply the gateway verdict: mark paid or cancelled + audit trail. */
export const recordPaymentResult = internalMutation({
  args: {
    orderId: v.id("orders"),
    success: v.boolean(),
    refId: v.optional(v.string()),
  },
  returns: v.id("orders"),
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found");

    if (args.success) {
      await ctx.db.patch(args.orderId, {
        status: "paid",
        refId: args.refId,
      });
      await logAudit(ctx, {
        action: "order.paid",
        entity: "orders",
        entityId: args.orderId,
        details: `${order.productName} — ref: ${args.refId ?? "-"}`,
      });
      // Fire all post-payment side effects (email, stock, invoice, ...).
      await ctx.runMutation(internal.payments.onOrderPaid, {
        orderId: args.orderId,
        refId: args.refId,
      });
    } else {
      await ctx.db.patch(args.orderId, { status: "cancelled" });
      await logAudit(ctx, {
        action: "order.failed",
        entity: "orders",
        entityId: args.orderId,
        details: order.productName,
      });
    }
    return args.orderId;
  },
});

// ---- public API ----

/**
 * Start a payment for a product.
 * Returns a Zarinpal payment URL (real gateway), or { demo: true } when no
 * merchant id is configured so the app stays fully usable without keys.
 */
export const requestPayment = action({
  args: {
    productId: v.id("products"),
    quantity: v.number(),
    callbackUrl: v.string(),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{
    demo: boolean;
    orderId: string;
    authority?: string;
    paymentUrl?: string;
  }> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Not authenticated");

    const limit = await ctx.runMutation(internal.security.consume, {
      kind: "checkout",
      subject: userId,
    });
    if (!limit.ok) {
      throw new Error(
        `محدودیت نرخ: کمی بعد دوباره تلاش کنید (${Math.ceil(limit.retryAfter / 1000)} ثانیه)`,
      );
    }

    const created = await ctx.runMutation(internal.payments.createOrder, {
      userId,
      productId: args.productId,
      quantity: args.quantity,
    });

    const merchantId = process.env.ZARINPAL_MERCHANT_ID;
    if (!merchantId) {
      return { demo: true, orderId: created.orderId };
    }

    try {
      const res = await fetch(`${zarinpalBase()}/v4/payment/request.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: created.total, // Toman
          callback_url: args.callbackUrl,
          description: `سفارش ${created.productName} — Clubinex`,
          metadata: {
            email: created.userEmail ?? undefined,
            mobile: created.userPhone ?? undefined,
          },
        }),
      });
      const data = (await res.json()) as {
        data?: { authority?: string; code?: number; message?: string };
        errors?: unknown;
      };

      if (!res.ok || !data.data?.authority) {
        await ctx.runMutation(internal.payments.recordPaymentResult, {
          orderId: created.orderId,
          success: false,
        });
        throw new Error(
          data.data?.message || "ارتباط با درگاه پرداخت برقرار نشد",
        );
      }

      await ctx.runMutation(internal.payments.attachAuthority, {
        orderId: created.orderId,
        authority: data.data.authority,
      });
      return {
        demo: false,
        orderId: created.orderId,
        authority: data.data.authority,
        paymentUrl: `${zarinpalBase()}/pg/StartPay/${data.data.authority}`,
      };
    } catch (error) {
      await ctx.runMutation(internal.payments.recordPaymentResult, {
        orderId: created.orderId,
        success: false,
      });
      throw error instanceof Error
        ? error
        : new Error("خطا در اتصال به درگاه پرداخت");
    }
  },
});

/** Demo fallback: mark a pending order as paid without a gateway. */
export const completeDemo = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const order = await ctx.db.get(orderId);
    if (!order || order.userId !== me._id) throw new Error("Order not found");

    await ctx.db.patch(orderId, { status: "paid" });
    await logAudit(ctx, {
      action: "order.complete_demo",
      entity: "orders",
      entityId: orderId,
      details: `${order.productName} — ${order.total} تومان`,
    });
    // Same side effects as a real payment (email, stock, invoice, ...).
    await ctx.runMutation(internal.payments.onOrderPaid, { orderId });
    return orderId;
  },
});

/** Verify a Zarinpal payment after the user returns from the gateway. */
export const verifyPayment = action({
  args: { authority: v.string(), orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const merchantId = process.env.ZARINPAL_MERCHANT_ID;
    if (!merchantId) {
      return { success: false, reason: "no-merchant" };
    }

    const order = await ctx.runQuery(internal.payments.getOrderForVerify, {
      orderId: args.orderId,
    });
    if (!order) return { success: false, reason: "no-order" };

    try {
      const res = await fetch(`${zarinpalBase()}/v4/payment/verify.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: order.total,
          authority: args.authority,
        }),
      });
      const data = (await res.json()) as {
        data?: { code?: number; ref_id?: string; message?: string };
        errors?: unknown;
      };

      if (res.ok && data.data?.code === 100) {
        await ctx.runMutation(internal.payments.recordPaymentResult, {
          orderId: args.orderId,
          success: true,
          refId: data.data.ref_id,
        });
        return {
          success: true,
          refId: data.data.ref_id ?? null,
          orderId: args.orderId,
        };
      }

      await ctx.runMutation(internal.payments.recordPaymentResult, {
        orderId: args.orderId,
        success: false,
      });
      return {
        success: false,
        reason: data.data?.message || "پرداخت تأیید نشد",
      };
    } catch (error) {
      return {
        success: false,
        reason: error instanceof Error ? error.message : "خطای ناشناخته",
      };
    }
  },
});
