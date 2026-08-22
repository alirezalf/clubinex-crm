import { useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileSpreadsheet, Loader2, RefreshCw, Receipt } from "lucide-react";
import { formatDateTime, formatNumber, formatPrice } from "@/lib/format";
import { toast } from "sonner";

const INVOICE_STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "bg-slate-500/15 text-slate-700" },
  issued: { label: "صادر شده", cls: "bg-amber-500/15 text-amber-700" },
  paid: { label: "پرداخت شده", cls: "bg-emerald-500/15 text-emerald-700" },
  cancelled: { label: "لغو شده", cls: "bg-rose-500/15 text-rose-700" },
};

export default function AccountingSyncPage() {  const invoices = useQuery(api.sales.listInvoices);
  const orders = useQuery(api.orders.listAll);
  const expenses = useQuery(api.finance.getExpenses);
  const exportLedger = useAction(api.accounting.exportLedgerCsv);
  const setSyncStatus = useMutation(api.accounting.setSyncStatus);
  const [exporting, setExporting] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const summary = useMemo(() => {
    const inv = invoices ?? [];
    const exp = expenses ?? [];
    const ord = orders ?? [];
    return {
      invoiceCount: inv.length,
      paidInvoiced: inv
        .filter((i) => i.status === "paid")
        .reduce((s, i) => s + i.total, 0),
      totalInvoiced: inv.reduce((s, i) => s + i.total, 0),
      totalExpenses: exp.reduce((s, e) => s + e.amount, 0),
      paidOrders: ord.filter((o) => o.status === "paid").length,
      revenue: ord
        .filter((o) => o.status === "paid")
        .reduce((s, o) => s + o.total, 0),
    };
  }, [invoices, expenses, orders]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await exportLedger();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `clubinex-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("خروجی CSV دانلود شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در خروجی گرفتن");
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">
              یکپارچگی حسابداری
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
              همگام‌سازی حسابداری 🧾
            </h1>
            <p className="mt-2 text-muted-foreground">
              فاکتورها، سفارش‌ها و هزینه‌ها را به‌صورت دفترکل (CSV) برای نرم‌افزارهای
              حسابداری محلی (سپیدار، هلو، …) خروجی بگیرید.
            </p>
          </div>
          <Button onClick={handleExport} disabled={exporting}>
            {exporting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
            خروجی CSV دفترکل
          </Button>
        </div>

        {/* summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "فاکتورهای صادرشده", value: formatNumber(summary.invoiceCount) },
            { label: "مبلغ فاکتورهای پرداختی", value: formatPrice(summary.paidInvoiced) },
            { label: "درآمد سفارش‌های پرداختی", value: formatPrice(summary.revenue) },
            { label: "مجموع هزینه‌ها", value: formatPrice(summary.totalExpenses) },
          ].map((s) => (
            <Card key={s.label} className="glass">
              <CardContent className="p-4">
                <div className="text-lg font-extrabold">{s.value}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {s.label}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* invoices */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="size-4 text-primary" />
                فاکتورها
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {invoices === undefined ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : (invoices ?? []).length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  فاکتوری ثبت نشده است. فاکتور پرداختی از سفارش‌ها به‌صورت
                  خودکار ساخته می‌شود.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-right text-muted-foreground">
                      <th className="pb-2 font-medium">شماره</th>
                      <th className="pb-2 font-medium">مشتری</th>
                      <th className="pb-2 font-medium">مبلغ</th>
                      <th className="pb-2 font-medium">وضعیت</th>
                      <th className="pb-2 font-medium">همگام‌سازی</th>
                      <th className="pb-2 font-medium">تاریخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(invoices ?? []).map((i) => (
                      <tr
                        key={i._id}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="py-2.5 font-mono" dir="ltr">
                          {i.invoiceNumber}
                        </td>
                        <td className="py-2.5">{i.customerName}</td>
                        <td className="py-2.5 font-medium">
                          {formatPrice(i.total)}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                              INVOICE_STATUS[i.status]?.cls ??
                              "bg-slate-500/15 text-slate-700"
                            }`}
                          >
                            {INVOICE_STATUS[i.status]?.label ?? i.status}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <Button
                            size="sm"
                            variant={
                              i.syncStatus === "synced" ? "outline" : "default"
                            }
                            className="h-7 rounded-full px-2.5 text-[11px]"
                            disabled={syncingId === i._id}
                            onClick={async () => {
                              setSyncingId(i._id);
                              try {
                                await setSyncStatus({
                                  invoiceId: i._id,
                                  status:
                                    i.syncStatus === "synced"
                                      ? "pending"
                                      : "synced",
                                });
                              } finally {
                                setSyncingId(null);
                              }
                            }}
                          >
                            {syncingId === i._id ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : i.syncStatus === "synced" ? (
                              "لغو همگام‌سازی"
                            ) : (
                              "علامت همگام‌سازی"
                            )}
                          </Button>
                        </td>
                        <td className="py-2.5 text-muted-foreground">
                          {formatDateTime(i.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          {/* orders + expenses */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">سفارش‌ها</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {orders === undefined ? (
                  <div className="flex h-24 items-center justify-center">
                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (orders ?? []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    سفارشی ثبت نشده است.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-right text-muted-foreground">
                        <th className="pb-2 font-medium">محصول</th>
                        <th className="pb-2 font-medium">مبلغ</th>
                        <th className="pb-2 font-medium">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(orders ?? []).slice(0, 8).map((o) => (
                        <tr
                          key={o._id}
                          className="border-b last:border-0 hover:bg-muted/40"
                        >
                          <td className="py-2.5">
                            {o.productName}{" "}
                            <span className="text-xs text-muted-foreground">
                              × {formatNumber(o.quantity)}
                            </span>
                          </td>
                          <td className="py-2.5 font-medium">
                            {formatPrice(o.total)}
                          </td>
                          <td className="py-2.5">
                            <Badge
                              variant={
                                o.status === "paid" ? "default" : "secondary"
                              }
                            >
                              {o.status === "paid"
                                ? "پرداخت شده"
                                : o.status === "pending"
                                  ? "در انتظار"
                                  : "لغو شده"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">هزینه‌ها</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {expenses === undefined ? (
                  <div className="flex h-24 items-center justify-center">
                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  </div>
                ) : expenses.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    هزینه‌ای ثبت نشده است.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-right text-muted-foreground">
                        <th className="pb-2 font-medium">عنوان</th>
                        <th className="pb-2 font-medium">دسته</th>
                        <th className="pb-2 font-medium">مبلغ</th>
                        <th className="pb-2 font-medium">تاریخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((e) => (
                        <tr
                          key={e._id}
                          className="border-b last:border-0 hover:bg-muted/40"
                        >
                          <td className="py-2.5">{e.title}</td>
                          <td className="py-2.5">
                            <Badge variant="outline">{e.category}</Badge>
                          </td>
                          <td className="py-2.5 font-medium">
                            {formatPrice(e.amount)}
                          </td>
                          <td className="py-2.5 text-muted-foreground">
                            {e.date}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-4 text-sm text-muted-foreground">
            <RefreshCw className="size-4 shrink-0 text-primary" />
            <span>
              اتصال مستقیم دوطرفه به نرم‌افزارهای حسابداری (سپیدار/هلو) به
              لایسنس و API اختصاصی آن نرم‌افزار نیاز دارد. فعلاً خروجی CSV
              استاندارد برای ایمپورت دستی فراهم است؛ در صورت نیاز، همگام‌سازی
              خودکار را برای نرم‌افزار مدنظرتان پیاده می‌کنیم.
            </span>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
