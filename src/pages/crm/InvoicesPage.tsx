/**
 * مدیریت فاکتورهای فروش
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { useTablePagination, useTableSort } from "@/hooks/use-table";
import { formatPrice, formatDateTime } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  FileSpreadsheet,
  Loader2,
  Plus,
  Printer,
  Receipt,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PrintPreviewDialog, type PrintItem } from "@/components/PrintPreviewDialog";

const INVOICE_STATUSES = [
  { key: "draft", label: "پیشنویس" },
  { key: "issued", label: "صادرشده" },
  { key: "paid", label: "پرداختشده" },
  { key: "cancelled", label: "لغوشده" },
] as const;

const statusColor = (s: string) =>
  ({
    draft: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
    issued: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
    paid: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    cancelled: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  })[s] ?? "bg-slate-500/15";

export default function InvoicesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص تیم فروش باشگاه است.
          </p>
        </div>
      </AppShell>
    );
  }

  return <InvoicesConsole />;
}

function InvoicesConsole() {
  const raw = useQuery(api.sales.listInvoices);
  const invoices = useMemo(() => raw ?? [], [raw]);
  const rawOrders = useQuery(api.orders.listAll);
  const orders = useMemo(() => rawOrders ?? [], [rawOrders]);
  const paidOrders = orders.filter((o) => o.status === "paid");

  const generateInvoiceFromOrder = useMutation(
    api.sales.generateInvoiceFromOrder,
  );
  const createInvoice = useMutation(api.sales.createInvoice);
  const setInvoiceStatus = useMutation(api.sales.setInvoiceStatus);
  const removeInvoice = useMutation(api.sales.removeInvoice);

  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [total, setTotal] = useState("");
  const [status, setStatus] = useState("draft");
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [previewItem, setPreviewItem] = useState<PrintItem | null>(null);

  // Vtiger list-view toolbar: search + status filter
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "all" && inv.status !== statusFilter) return false;
      if (!term) return true;
      return [inv.invoiceNumber, inv.customerName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [invoices, q, statusFilter]);

  // Sorting + pagination for the invoice table.
  const { sorted, sortKey, sortDir, toggleSort } = useTableSort(filtered, {
    initialKey: "createdAt",
    initialDir: "desc",
  });
  const [pageSize, setPageSize] = useState(10);
  const pager = useTablePagination(sorted, pageSize);

  const handleGenerate = async (orderId: string, productName: string) => {
    if (!window.confirm(`فاکتور از سفارش «${productName}» صادر شود؟`)) return;
    setGenerating(true);
    try {
      await generateInvoiceFromOrder({ orderId: orderId as never });
      toast.success("فاکتور صادر شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا");
    } finally {
      setGenerating(false);
    }
  };

  const handleCreate = async () => {
    if (!customerName.trim() || !total) return;
    setSaving(true);
    try {
      await createInvoice({
        customerName,
        total: Number(total),
        status,
      });
      toast.success("فاکتور ثبت شد");
      setOpen(false);
      setCustomerName("");
      setTotal("");
      setStatus("draft");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا");
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (id: string, status: string) => {
    try {
      await setInvoiceStatus({
        id: id as never,
        status: status as never,
      });
      toast.success("وضعیت تغییر کرد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا");
    }
  };

  const handleDelete = async (id: string, number: string) => {
    toast(`فاکتور ${number} حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeInvoice({ id: id as never });
            toast.success("حذف شد");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">فروش</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            فاکتورها
          </h1>
          <p className="mt-2 text-muted-foreground">
            صدور فاکتور از سفارشهای پرداختشده یا ثبت دستی.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {paidOrders.length > 0 && (
            <Select
              value=""
              onValueChange={(v) => {
                const order = paidOrders.find((o) => o._id === v);
                if (order) handleGenerate(order._id, order.productName);
              }}
            >
              <SelectTrigger className="h-10 w-auto gap-2 rounded-full border-0 bg-primary/10 px-4 text-sm font-medium text-primary">
                <Receipt className="size-4" />
                <SelectValue placeholder="صدور فاکتور از سفارش پرداختشده" />
              </SelectTrigger>
              <SelectContent>
                {paidOrders.map((o) => (
                  <SelectItem key={o._id} value={o._id}>
                    {o.productName} — {formatPrice(o.total)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button className="rounded-full" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            فاکتور دستی
          </Button>
        </div>
      </div>

      {/* Vtiger list-view toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی شماره یا نام مشتری…"
            className="h-11 rounded-full ps-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-11 w-40 rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
            {INVOICE_STATUSES.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="h-9 gap-1 rounded-full px-3">
          {filtered.length} فاکتور
        </Badge>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : invoices.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <FileSpreadsheet className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز فاکتوری ثبت نشده است.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <FileSpreadsheet className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            فاکتوری با این مشخصات یافت نشد.
          </p>
        </div>
      ) : (
        <div className="glass overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/60 dark:border-white/10">
                  <SortableHeader
                    label="شماره"
                    active={sortKey === "invoiceNumber"}
                    dir={sortDir}
                    onClick={() => toggleSort("invoiceNumber")}
                  />
                  <SortableHeader
                    label="مشتری"
                    active={sortKey === "customerName"}
                    dir={sortDir}
                    onClick={() => toggleSort("customerName")}
                  />
                  <SortableHeader
                    label="مبلغ"
                    active={sortKey === "total"}
                    dir={sortDir}
                    onClick={() => toggleSort("total")}
                  />
                  <SortableHeader
                    label="وضعیت"
                    active={sortKey === "status"}
                    dir={sortDir}
                    onClick={() => toggleSort("status")}
                  />
                  <SortableHeader
                    label="تاریخ صدور"
                    active={sortKey === "createdAt"}
                    dir={sortDir}
                    onClick={() => toggleSort("createdAt")}
                  />
                  <th className="px-3 py-2.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody>
                {pager.pageItems.map((inv) => (
                  <tr
                    key={inv._id}
                    className="border-b border-white/40 text-center transition-colors last:border-0 hover:bg-white/50 dark:border-white/5 dark:hover:bg-white/5"
                  >
                    <td
                      className="px-5 py-3.5 font-mono text-xs font-bold text-primary"
                      dir="ltr"
                    >
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-5 py-3.5 font-medium">
                      {inv.customerName}
                    </td>
                    <td className="px-5 py-3.5 font-bold">
                      {formatPrice(inv.total)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Select
                        value={inv.status}
                        onValueChange={(v) => handleStatus(inv._id, v)}
                      >
                        <SelectTrigger className="h-8 w-36 rounded-full border-0 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {INVOICE_STATUSES.map((s) => (
                            <SelectItem key={s.key} value={s.key}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      {formatDateTime(inv.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full text-primary"
                          title="چاپ / پیش‌نمایش"
                          onClick={() => {
                            const statusLabel = INVOICE_STATUSES.find((s) => s.key === inv.status)?.label ?? inv.status;
                            setPreviewItem({
                              type: "invoice",
                              number: inv.invoiceNumber,
                              name: inv.customerName,
                              accountName: inv.customerName,
                              total: inv.total,
                              status: inv.status,
                              statusLabel,
                              createdAt: formatDateTime(inv.createdAt),
                            });
                          }}
                        >
                          <Printer className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full text-destructive"
                          onClick={() =>
                            handleDelete(inv._id, inv.invoiceNumber)
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePaginationBar
            page={pager.page}
            setPage={pager.setPage}
            totalPages={pager.totalPages}
            total={pager.total}
            from={pager.from}
            to={pager.to}
            pageSize={pageSize}
            onPageSizeChange={(s) => setPageSize(s)}
          />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {INVOICE_STATUSES.map((s) => (
          <Badge key={s.key} className={statusColor(s.key)}>
            {s.label}
          </Badge>
        ))}
        {generating && (
          <Badge variant="secondary" className="gap-1">
            <Loader2 className="size-3 animate-spin" />
            در حال صدور…
          </Badge>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass sm:max-w-md">
          <DialogHeader>
            <DialogTitle>فاکتور دستی</DialogTitle>
            <DialogDescription>
              برای مشتریانی که خارج از فروشگاه خرید میکنند.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>نام مشتری *</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>مبلغ (تومان) *</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>وضعیت</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INVOICE_STATUSES.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button
              onClick={handleCreate}
              disabled={saving || !customerName.trim() || !total}
              className="w-full rounded-full"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              ثبت فاکتور
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PrintPreviewDialog
        open={!!previewItem}
        onOpenChange={(v) => { if (!v) setPreviewItem(null); }}
        item={previewItem}
      />
    </AppShell>
  );
}
