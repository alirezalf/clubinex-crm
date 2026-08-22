/**
 * ماژول accounting.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 *
 * Accounting export: gathers invoices, orders and expenses into a CSV
 * ledger that can be imported into local accounting software (سپیدار، هلو،
 * ...). The UI triggers this from the Accounting Sync page.
 */
import { action, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";

/** Raw ledger rows for the CSV export (actions have no direct db access). */
export const getLedgerData = internalQuery({
  args: {},
  handler: async (ctx) => {
    const [invoices, orders, expenses] = await Promise.all([
      ctx.db.query("invoices").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("expenses").collect(),
    ]);
    return { invoices, orders, expenses };
  },
});

/** CSV (UTF-8 with BOM, for Excel) of invoices + orders + expenses. */
export const exportLedgerCsv = action({
  args: {},
  handler: async (ctx) => {
    const data = await ctx.runQuery(internal.accounting.getLedgerData, {});
    const esc = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const lines: string[] = [];
    lines.push(
      ["نوع", "شماره", "مشتری/عنوان", "مبلغ (تومان)", "وضعیت", "تاریخ"].join(
        ",",
      ),
    );
    for (const i of data.invoices) {
      lines.push(
        ["فاکتور", i.invoiceNumber, i.customerName, String(i.total), i.status, new Date(i.createdAt).toISOString()]
          .map(esc)
          .join(","),
      );
    }
    for (const o of data.orders) {
      lines.push(
        ["سفارش", o._id, o.productName, String(o.total), o.status, new Date(o.createdAt).toISOString()]
          .map(esc)
          .join(","),
      );
    }
    for (const e of data.expenses) {
      lines.push(
        ["هزینه", "-", e.title, String(e.amount), e.category, e.date]
          .map(esc)
          .join(","),
      );
    }

    return `\uFEFF${lines.join("\n")}`;
  },
});
