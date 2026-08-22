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
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { getMe } from "./helpers";
import { logAudit } from "./security";

const SANDBOX_BASE = "https://sandbox.zarinpal.com";
const LIVE_BASE = "https://payment.zarinpal.com";

function zarinpalBase() {
  return process.env.ZARINPAL_SANDBOX === "true" ? SANDBOX_BASE : LIVE_BASE;
}

/** True when a merchant id is configured (real payments enabled). */
export const isConfigured = query({
  args: {},
  handler: async () => Boolean(process.env.ZARINPAL_MERCHANT_ID),
});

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
