/**
 * ماژول sales.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Sales documents (Vtiger-style): Quotes (پیش‌فاکتور) and Invoices (فاکتور).

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

const assertAdmin = async (ctx: Parameters<typeof getMe>[0]) => {
  const me = await getMe(ctx);
  if (!me) throw new Error("Not authenticated");
  if (!(await isAdminUser(ctx))) throw new Error("Admins only");
  return me;
};

const pad = (n: number) => String(n).padStart(4, "0");

/* ---------------- Quotes ---------------- */

export const listQuotes = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const quotes = await ctx.db.query("quotes").order("desc").collect();
    const result = [];
    for (const q of quotes) {
      let accountName: string | null = null;
      if (q.accountId) {
        accountName = (await ctx.db.get(q.accountId))?.name ?? null;
      }
      result.push({ ...q, accountName });
    }
    return result;
  },
});

export const createQuote = mutation({
  args: {
    name: v.string(),
    potentialId: v.optional(v.id("potentials")),
    accountId: v.optional(v.id("accounts")),
    total: v.number(),
    status: v.string(),
    validUntil: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertAdmin(ctx);
    // Next free number (max existing suffix + 1) so deletions never
    // cause duplicate quote numbers.
    let maxNum = 0;
    for (const q of await ctx.db.query("quotes").collect()) {
      const m = /^PF-(\d+)$/.exec(q.quoteNumber ?? "");
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const now = Date.now();
    const id = await ctx.db.insert("quotes", {
      ...args,
      quoteNumber: `PF-${pad(maxNum + 1)}`,
      name: args.name.trim(),
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "quote.created",
      entity: "quotes",
      entityId: id,
      details: args.name,
    });
    return id;
  },
});

export const updateQuote = mutation({
  args: {
    id: v.id("quotes"),
    name: v.string(),
    potentialId: v.optional(v.id("potentials")),
    accountId: v.optional(v.id("accounts")),
    total: v.number(),
    status: v.string(),
    validUntil: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Quote not found");
    await ctx.db.patch(id, {
      ...fields,
      name: fields.name.trim(),
      updatedAt: Date.now(),
    });
    return id;
  },
});

export const setQuoteStatus = mutation({
  args: { id: v.id("quotes"), status: v.string() },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const quote = await ctx.db.get(args.id);
    if (!quote) throw new Error("Quote not found");
    await ctx.db.patch(args.id, { status: args.status, updatedAt: Date.now() });
  },
});

export const removeQuote = mutation({
  args: { id: v.id("quotes") },
  handler: async (ctx, { id }) => {
    await assertAdmin(ctx);
    await ctx.db.delete(id);
  },
});

/* ---------------- Invoices ---------------- */

export const listInvoices = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("invoices").order("desc").collect();
  },
});

/** Create an invoice from a sales order (Vtiger: Order → Invoice). */
export const generateInvoiceFromOrder = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    await assertAdmin(ctx);
    const order = await ctx.db.get(orderId);
    if (!order) throw new Error("Order not found");

    let maxNum = 0;
    for (const i of await ctx.db.query("invoices").collect()) {
      const m = /^F-(\d+)$/.exec(i.invoiceNumber ?? "");
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const now = Date.now();
    const customer = order.userId ? await ctx.db.get(order.userId) : null;
    const id = await ctx.db.insert("invoices", {
      invoiceNumber: `F-${pad(maxNum + 1)}`,
      orderId: order._id,
      userId: order.userId,
      customerName:
        customer?.name ||
        customer?.email ||
        `${order.productName} (${order.quantity} عدد)`,
      total: order.total,
      status: order.status === "paid" ? "paid" : "issued",
      dueAt: now + 7 * 86_400_000,
      paidAt: order.status === "paid" ? now : undefined,
      createdAt: now,
    });
    await logAudit(ctx, {
      action: "invoice.created",
      entity: "invoices",
      entityId: id,
      details: `از سفارش ${order.productName}`,
    });
    return id;
  },
});

export const createInvoice = mutation({
  args: {
    customerName: v.string(),
    total: v.number(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    // Next free number (max existing suffix + 1) so deletions never
    // cause duplicate invoice numbers.
    let maxNum = 0;
    for (const i of await ctx.db.query("invoices").collect()) {
      const m = /^F-(\d+)$/.exec(i.invoiceNumber ?? "");
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const now = Date.now();
    const id = await ctx.db.insert("invoices", {
      invoiceNumber: `F-${pad(maxNum + 1)}`,
      customerName: args.customerName.trim(),
      total: args.total,
      status: args.status,
      dueAt: now + 7 * 86_400_000,
      createdAt: now,
    });
    return id;
  },
});

/** Convert an accepted quote into an invoice (Vtiger: Quote → Invoice). */
export const generateInvoiceFromQuote = mutation({
  args: { quoteId: v.id("quotes") },
  handler: async (ctx, { quoteId }) => {
    await assertAdmin(ctx);
    const quote = await ctx.db.get(quoteId);
    if (!quote) throw new Error("پیش‌فاکتور یافت نشد");

    // One quote → one invoice: never double-bill the same quote.
    const existing = await ctx.db
      .query("invoices")
      .filter((q) => q.eq(q.field("quoteId"), quoteId))
      .first();
    if (existing) {
      throw new Error(
        `برای پیش‌فاکتور ${quote.quoteNumber} قبلاً فاکتور صادر شده است`,
      );
    }

    let maxNum = 0;
    for (const i of await ctx.db.query("invoices").collect()) {
      const m = /^F-(\d+)$/.exec(i.invoiceNumber ?? "");
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const now = Date.now();
    let customerName = quote.name;
    if (quote.accountId) {
      customerName = (await ctx.db.get(quote.accountId))?.name ?? customerName;
    }
    const id = await ctx.db.insert("invoices", {
      invoiceNumber: `F-${pad(maxNum + 1)}`,
      quoteId: quote._id,
      customerName,
      total: quote.total,
      status: "issued",
      dueAt: now + 7 * 86_400_000,
      createdAt: now,
    });
    await logAudit(ctx, {
      action: "invoice.created",
      entity: "invoices",
      entityId: id,
      details: `از پیش‌فاکتور ${quote.quoteNumber} — ${quote.name}`,
    });
    return id;
  },
});

export const setInvoiceStatus = mutation({
  args: {
    id: v.id("invoices"),
    status: v.union(
      v.literal("draft"),
      v.literal("issued"),
      v.literal("paid"),
      v.literal("cancelled"),
    ),
  },
  handler: async (ctx, args) => {
    await assertAdmin(ctx);
    const invoice = await ctx.db.get(args.id);
    if (!invoice) throw new Error("Invoice not found");
    await ctx.db.patch(args.id, {
      status: args.status,
      paidAt: args.status === "paid" ? Date.now() : invoice.paidAt,
    });
    await logAudit(ctx, {
      action: `invoice.${args.status}`,
      entity: "invoices",
      entityId: args.id,
      details: `${invoice.invoiceNumber} — ${invoice.customerName}`,
    });
  },
});

export const removeInvoice = mutation({
  args: { id: v.id("invoices") },
  handler: async (ctx, { id }) => {
    await assertAdmin(ctx);
    await ctx.db.delete(id);
  },
});
