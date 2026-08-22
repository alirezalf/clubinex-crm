/**
 * مدیریت پیش‌فاکتورها و پیشنهادهای قیمت
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { formatPrice, formatDateTime } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { QuoteDialog } from "./quotes/QuoteDialog";
import { PrintPreviewDialog, type PrintItem } from "@/components/PrintPreviewDialog";
import {
  type QuoteForm,
  EMPTY_QUOTE,
  QUOTE_STATUSES,
} from "./quotes/quoteTypes";

export default function QuotesPage() {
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

  return <QuotesConsole />;
}

function QuotesConsole() {
  const raw = useQuery(api.sales.listQuotes);
  const quotes = useMemo(() => raw ?? [], [raw]);
  const rawAccounts = useQuery(api.crm.listAccounts);
  const accounts = useMemo(() => rawAccounts ?? [], [rawAccounts]);
  const rawPotentials = useQuery(api.crm.listPotentials);
  const potentials = useMemo(() => rawPotentials ?? [], [rawPotentials]);

  const createQuote = useMutation(api.sales.createQuote);
  const updateQuote = useMutation(api.sales.updateQuote);
  const setQuoteStatus = useMutation(api.sales.setQuoteStatus);
  const removeQuote = useMutation(api.sales.removeQuote);
  const convertToInvoice = useMutation(api.sales.generateInvoiceFromQuote);
  const [converting, setConverting] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<PrintItem | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<QuoteForm>(EMPTY_QUOTE);
  const [saving, setSaving] = useState(false);

  // Vtiger list-view toolbar: search + status filter
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return quotes.filter((qt) => {
      if (statusFilter !== "all" && qt.status !== statusFilter) return false;
      if (!term) return true;
      return [qt.name, qt.quoteNumber, qt.accountName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [quotes, q, statusFilter]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_QUOTE);
    setOpen(true);
  };

  const openEdit = (q: (typeof quotes)[number]) => {
    setEditing(q._id);
    setForm({
      name: q.name,
      accountId: q.accountId ?? "",
      potentialId: q.potentialId ?? "",
      total: String(q.total),
      status: q.status,
      validUntil: q.validUntil ?? "",
      notes: q.notes ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.total) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        accountId: (form.accountId || undefined) as never,
        potentialId: (form.potentialId || undefined) as never,
        total: Number(form.total),
        status: form.status,
        validUntil: form.validUntil || undefined,
        notes: form.notes || undefined,
      };
      if (editing) {
        await updateQuote({ id: editing as never, ...payload });
        toast.success("پیشفاکتور بهروزرسانی شد");
      } else {
        await createQuote(payload);
        toast.success("پیشفاکتور جدید ثبت شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    toast(`پیشفاکتور «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeQuote({ id: id as never });
            toast.success("حذف شد");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  const handleStatus = async (id: string, status: string) => {
    try {
      await setQuoteStatus({ id: id as never, status });
      toast.success("وضعیت تغییر کرد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا");
    }
  };

  const handleConvert = async (q: (typeof quotes)[number]) => {
    setConverting(q._id);
    try {
      await convertToInvoice({ quoteId: q._id as never });
      toast.success(`فاکتور از پیش‌فاکتور «${q.name}» صادر شد`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "خطا در صدور فاکتور",
      );
    } finally {
      setConverting(null);
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">فروش</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            پیشفاکتورها
          </h1>
          <p className="mt-2 text-muted-foreground">
            قیمتگذاری پیش از فروش، مرتبط با فرصت و شرکت.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          پیشفاکتور جدید
        </Button>
      </div>

      {/* Vtiger list-view toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی شماره، عنوان یا شرکت…"
            className="h-11 rounded-full ps-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-11 w-40 rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
            {QUOTE_STATUSES.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="h-9 gap-1 rounded-full px-3">
          {filtered.length} پیش‌فاکتور
        </Badge>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : quotes.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <FileText className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز پیشفاکتوری ثبت نشده است.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <FileText className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            پیش‌فاکتوری با این مشخصات یافت نشد.
          </p>
        </div>
      ) : (
        <div className="glass overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/60 text-start text-xs font-bold text-muted-foreground dark:border-white/10">
                  <th className="px-5 py-3 text-start">شماره</th>
                  <th className="px-5 py-3 text-start">عنوان</th>
                  <th className="px-5 py-3 text-start">شرکت</th>
                  <th className="px-5 py-3 text-start">مبلغ</th>
                  <th className="px-5 py-3 text-start">وضعیت</th>
                  <th className="px-5 py-3 text-start">تاریخ ایجاد</th>
                  <th className="px-5 py-3 text-end">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((q) => (
                  <tr
                    key={q._id}
                    className="border-b border-white/40 transition-colors last:border-0 hover:bg-white/50 dark:border-white/5 dark:hover:bg-white/5"
                  >
                    <td
                      className="px-5 py-3.5 font-mono text-xs font-bold text-primary"
                      dir="ltr"
                    >
                      {q.quoteNumber}
                    </td>
                    <td className="px-5 py-3.5 font-medium">{q.name}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {q.accountName || "—"}
                    </td>
                    <td className="px-5 py-3.5 font-bold">
                      {formatPrice(q.total)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Select
                        value={q.status}
                        onValueChange={(v) => handleStatus(q._id, v)}
                      >
                        <SelectTrigger className="h-8 w-36 rounded-full border-0 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {QUOTE_STATUSES.map((s) => (
                            <SelectItem key={s.key} value={s.key}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      {formatDateTime(q.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full text-primary"
                          title="چاپ / پیش‌نمایش"
                          onClick={() => {
                            const statusLabel = QUOTE_STATUSES.find((s) => s.key === q.status)?.label ?? q.status;
                            setPreviewItem({
                              type: "quote",
                              number: q.quoteNumber,
                              name: q.name,
                              accountName: q.accountName ?? undefined,
                              total: q.total,
                              status: q.status,
                              statusLabel,
                              createdAt: formatDateTime(q.createdAt),
                              validUntil: q.validUntil ?? undefined,
                              notes: q.notes ?? undefined,
                            });
                          }}
                        >
                          <Printer className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full text-primary"
                          title="چاپ / پیش‌نمایش"
                          onClick={() => {
                            const statusLabel = QUOTE_STATUSES.find((s) => s.key === q.status)?.label ?? q.status;
                            setPreviewItem({
                              type: "quote",
                              number: q.quoteNumber,
                              name: q.name,
                              accountName: q.accountName ?? undefined,
                              total: q.total,
                              status: q.status,
                              statusLabel,
                              createdAt: formatDateTime(q.createdAt),
                              validUntil: q.validUntil ?? undefined,
                              notes: q.notes ?? undefined,
                            });
                          }}
                        >
                          <Printer className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full text-primary"
                          title="تبدیل به فاکتور"
                          disabled={converting === q._id}
                          onClick={() => handleConvert(q)}
                        >
                          {converting === q._id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <FileSpreadsheet className="size-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full"
                          onClick={() => openEdit(q)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="size-8 rounded-full text-destructive"
                          onClick={() => handleDelete(q._id, q.name)}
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
        </div>
      )}

      <QuoteDialog
        open={open}
        setOpen={setOpen}
        editing={editing}
        form={form}
        setForm={setForm}
        saving={saving}
        handleSave={handleSave}
        accounts={accounts}
        potentials={potentials}
      />

      <PrintPreviewDialog
        open={!!previewItem}
        onOpenChange={(v) => { if (!v) setPreviewItem(null); }}
        item={previewItem}
      />
    </AppShell>
  );
}
