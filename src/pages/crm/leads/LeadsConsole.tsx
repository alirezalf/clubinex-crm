import { api } from "@/convex/_generated/api";
import { DuplicateReviewDialog } from "@/components/DuplicateReviewDialog";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { useTablePagination } from "@/hooks/use-table";
import type { DuplicateMatch } from "@/convex/duplicates";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { ExportToolbar } from "@/components/ExportToolbar";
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
import { Textarea } from "@/components/ui/textarea";
import { JalaliDateField } from "@/components/JalaliDateField";
import { formatPrice } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeftRight,
  Loader2,
  Pencil,
  CalendarClock,
  CalendarX,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { formatJalali } from "@/lib/jalali";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  LeadForm,
  EMPTY_LEAD,
  ConvertForm,
  EMPTY_CONVERT,
  STATUSES,
  SOURCES,
} from "./leadTypes";

export function LeadsConsole() {
  const rawLeads = useQuery(api.crm.listLeads);
  const rawAccounts = useQuery(api.crm.listAccounts);
  const leads = useMemo(() => rawLeads ?? [], [rawLeads]);
  const accounts = useMemo(() => rawAccounts ?? [], [rawAccounts]);

  const createLead = useMutation(api.crm.createLead);
  const updateLead = useMutation(api.crm.updateLead);
  const removeLead = useMutation(api.crm.removeLead);
  const convertLead = useMutation(api.crm.convertLead);
  const checkDup = useMutation(api.duplicates.checkLeadDuplicates);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<LeadForm>(EMPTY_LEAD);
  const [saving, setSaving] = useState(false);
  const [dupOpen, setDupOpen] = useState(false);
  const [dups, setDups] = useState<DuplicateMatch[]>([]);
  const [pendingPayload, setPendingPayload] = useState<
    Record<string, unknown> | null
  >(null);

  const [convertOpen, setConvertOpen] = useState(false);
  const [convertLeadId, setConvertLeadId] = useState<string | null>(null);
  const [convertForm, setConvertForm] = useState<ConvertForm>(EMPTY_CONVERT);
  const [converting, setConverting] = useState(false);

  // Vtiger list-view toolbar: search + filters
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (sourceFilter !== "all" && l.source !== sourceFilter) return false;
      if (!term) return true;
      return [l.firstName, l.lastName, l.company, l.email, l.phone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [leads, q, statusFilter, sourceFilter]);

  // Pagination for the card list (scale-safe for many leads).
  const pager = useTablePagination(filtered, 8);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_LEAD);
    setOpen(true);
  };

  const openEdit = (l: (typeof leads)[number]) => {
    setEditing(l._id);
    setForm({
      firstName: l.firstName,
      lastName: l.lastName,
      company: l.company ?? "",
      title: l.title ?? "",
      phone: l.phone ?? "",
      email: l.email ?? "",
      website: l.website ?? "",
      source: l.source,
      status: l.status,
      notes: l.notes ?? "",
      nextFollowUp: l.nextFollowUp,
    });
    setOpen(true);
  };

  const openConvert = (l: (typeof leads)[number]) => {
    setConvertLeadId(l._id);
    setConvertForm({
      ...EMPTY_CONVERT,
      newAccountName: l.company ?? "",
    });
    setConvertOpen(true);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const performSave = async (payload: any) => {
    setSaving(true);
    try {
      if (editing) {
        await updateLead({ id: editing as never, ...payload });
        toast.success("سرنخ به‌روزرسانی شد");
      } else {
        await createLead(payload as never);
        toast.success("سرنخ جدید ثبت شد");
      }
      setDupOpen(false);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!form.firstName.trim()) return;
    const payload = {
      firstName: form.firstName,
      lastName: form.lastName,
      company: form.company || undefined,
      title: form.title || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      website: form.website || undefined,
      source: form.source,
      status: form.status,
      notes: form.notes || undefined,
      nextFollowUp: form.nextFollowUp,
    };
    // Editing: skip the duplicate gate.
    if (editing) {
      await performSave(payload);
      return;
    }
    // Creating: warn about probable duplicates — never block, never stay silent.
    try {
      const res = await checkDup({
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        email: form.email || undefined,
      });
      if (res.duplicates.length > 0) {
        setDups(res.duplicates);
        setPendingPayload(payload);
        setDupOpen(true);
        return;
      }
    } catch {
      // Duplicate check failure must not block saving.
    }
    await performSave(payload);
  };

  const handleConvert = async () => {
    if (!convertLeadId) return;
    setConverting(true);
    try {
      const res = await convertLead({
        leadId: convertLeadId as never,
        accountId:
          convertForm.accountChoice === "existing" &&
          convertForm.accountId !== "none"
            ? (convertForm.accountId as never)
            : undefined,
        newAccountName:
          convertForm.accountChoice === "new"
            ? convertForm.newAccountName
            : undefined,
        potentialAmount: Number(convertForm.amount) || 0,
        expectedClose: convertForm.expectedClose
          ? `${convertForm.expectedClose.getFullYear()}-${String(
              convertForm.expectedClose.getMonth() + 1,
            ).padStart(
              2,
              "0",
            )}-${String(convertForm.expectedClose.getDate()).padStart(2, "0")}`
          : undefined,
        nextStep: convertForm.nextStep || undefined,
      });
      toast.success("سرنخ تبدیل شد؛ فرصت فروش ساخته شد");
      setConvertOpen(false);
      return res;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در تبدیل");
    } finally {
      setConverting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    toast(`سرنخ «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeLead({ id: id as never });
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
          <p className="text-sm font-semibold text-primary">فروش و CRM</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            سرنخ‌ها
          </h1>
          <p className="mt-2 text-muted-foreground">
            مشتریان بالقوه را ثبت کنید و با «تبدیل» به فرصت فروش تبدیل کنید.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          سرنخ جدید
        </Button>
      </div>

      {/* Vtiger list-view toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              pager.setPage(1);
            }}
            placeholder="جستجوی نام، شرکت، ایمیل یا تلفن…"
            className="h-11 rounded-full ps-10"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v);
            pager.setPage(1);
          }}
        >
          <SelectTrigger className="h-11 w-40 rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={sourceFilter}
          onValueChange={(v) => {
            setSourceFilter(v);
            pager.setPage(1);
          }}
        >
          <SelectTrigger className="h-11 w-40 rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه منابع</SelectItem>
            {SOURCES.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="h-9 gap-1 rounded-full px-3">
          <Users className="size-3.5" />
          {filtered.length} سرنخ
        </Badge>
        <div className="ms-auto">
          <ExportToolbar
            data={filtered}
            filename="Leads"
            columns={[
              { key: "firstName", label: "نام" },
              { key: "lastName", label: "نام خانوادگی" },
              { key: "company", label: "شرکت" },
              { key: "title", label: "سمت" },
              { key: "phone", label: "تلفن" },
              { key: "email", label: "ایمیل" },
              { key: "status", label: "وضعیت" },
              { key: "source", label: "منبع" },
            ]}
          />
        </div>
      </div>

      {rawLeads === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : leads.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <UserPlus className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز سرنخی ثبت نشده است.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <UserPlus className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            سرنخی با این مشخصات یافت نشد.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-3">
          {pager.pageItems.map((l) => {
            const source =
              SOURCES.find((s) => s.key === l.source) ?? SOURCES[0];
            const status =
              STATUSES.find((s) => s.key === l.status) ?? STATUSES[0];
            return (
              <div
                key={l._id}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                  {l.firstName[0]}
                  {l.lastName[0] ?? ""}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">
                      {l.firstName} {l.lastName}
                    </p>
                    <Badge className={source.cls}>{source.label}</Badge>
                    <Badge className={status.cls}>{status.label}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {[l.company, l.title, l.email, l.phone]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {l.nextFollowUp && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        <CalendarClock className="size-3" />
                        پیگیری: {formatJalali(new Date(l.nextFollowUp))}
                      </span>
                    )}
                    {l.notes && (
                      <span className="line-clamp-1 text-xs text-muted-foreground">
                        {l.notes}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    className="rounded-full text-xs"
                    onClick={() => openConvert(l)}
                  >
                    <ArrowLeftRight className="size-3.5" />
                    تبدیل به فرصت
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full"
                    onClick={() => openEdit(l)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      handleDelete(l._id, `${l.firstName} ${l.lastName}`)
                    }
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            );
          })}
          </div>
          <TablePaginationBar
            page={pager.page}
            setPage={pager.setPage}
            totalPages={pager.totalPages}
            total={pager.total}
            from={pager.from}
            to={pager.to}
            pageSize={8}
          />
        </div>
      )}

      {/* create / edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش سرنخ" : "سرنخ جدید"}</DialogTitle>
            <DialogDescription>
              اطلاعات مشتری بالقوه را وارد کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>نام *</Label>
                <Input
                  value={form.firstName}
                  onChange={(e) =>
                    setForm({ ...form, firstName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>نام خانوادگی</Label>
                <Input
                  value={form.lastName}
                  onChange={(e) =>
                    setForm({ ...form, lastName: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>شرکت</Label>
                <Input
                  value={form.company}
                  onChange={(e) =>
                    setForm({ ...form, company: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>سمت</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>تلفن</Label>
                <Input
                  dir="ltr"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>ایمیل</Label>
                <Input
                  dir="ltr"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>منبع</Label>
                <Select
                  value={form.source}
                  onValueChange={(v) => setForm({ ...form, source: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCES.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>وضعیت</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm({ ...form, status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>تاریخ پیگیری بعدی (شمسی)</Label>
                <JalaliDateField
                  value={
                    form.nextFollowUp ? new Date(form.nextFollowUp) : null
                  }
                  onChange={(d) =>
                    setForm({ ...form, nextFollowUp: d.getTime() })
                  }
                  placeholder="انتخاب تاریخ پیگیری"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="invisible">حذف</Label>
                {form.nextFollowUp ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 w-full rounded-xl text-xs text-muted-foreground"
                    onClick={() =>
                      setForm({ ...form, nextFollowUp: undefined })
                    }
                  >
                    <CalendarX className="size-4" />
                    حذف تاریخ پیگیری
                  </Button>
                ) : (
                  <div className="h-10" />
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>یادداشت</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="min-h-20"
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={saving || !form.firstName.trim()}
              className="w-full rounded-full"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {editing ? "ذخیره تغییرات" : "ثبت سرنخ"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* convert wizard */}
      <Dialog open={convertOpen} onOpenChange={setConvertOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>تبدیل سرنخ به فرصت فروش</DialogTitle>
            <DialogDescription>
              مانند Vtiger: از سرنخ، حساب + مخاطب + فرصت فروش ساخته می‌شود.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>شرکت (حساب)</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={
                    convertForm.accountChoice === "existing"
                      ? "default"
                      : "outline"
                  }
                  className="rounded-full text-xs"
                  onClick={() =>
                    setConvertForm({
                      ...convertForm,
                      accountChoice: "existing",
                    })
                  }
                >
                  انتخاب از شرکت‌ها
                </Button>
                <Button
                  type="button"
                  variant={
                    convertForm.accountChoice === "new" ? "default" : "outline"
                  }
                  className="rounded-full text-xs"
                  onClick={() =>
                    setConvertForm({ ...convertForm, accountChoice: "new" })
                  }
                >
                  ساخت شرکت جدید
                </Button>
              </div>
              {convertForm.accountChoice === "existing" ? (
                <Select
                  value={convertForm.accountId}
                  onValueChange={(v) =>
                    setConvertForm({ ...convertForm, accountId: v })
                  }
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون شرکت</SelectItem>
                    {accounts.map((a) => (
                      <SelectItem key={a._id} value={a._id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="mt-2"
                  value={convertForm.newAccountName}
                  onChange={(e) =>
                    setConvertForm({
                      ...convertForm,
                      newAccountName: e.target.value,
                    })
                  }
                  placeholder="نام شرکت جدید"
                />
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>مبلغ پیش‌بینی (تومان)</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={convertForm.amount}
                  onChange={(e) =>
                    setConvertForm({ ...convertForm, amount: e.target.value })
                  }
                  placeholder="12000000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>تاریخ بسته شدن (شمسی)</Label>
                <JalaliDateField
                  value={convertForm.expectedClose ?? undefined}
                  onChange={(d) =>
                    setConvertForm({ ...convertForm, expectedClose: d })
                  }
                  placeholder="انتخاب تاریخ بسته شدن"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>قدم بعدی</Label>
              <Input
                value={convertForm.nextStep}
                onChange={(e) =>
                  setConvertForm({ ...convertForm, nextStep: e.target.value })
                }
                placeholder="مثلاً: هماهنگی جلسه معرفی"
              />
            </div>
            <p className="rounded-xl bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
              مبلغ پیش‌بینی:{" "}
              <b className="text-primary">
                {formatPrice(Number(convertForm.amount) || 0)}
              </b>{" "}
              تومان
            </p>
            <Button
              onClick={handleConvert}
              disabled={
                converting ||
                (convertForm.accountChoice === "new" &&
                  !convertForm.newAccountName.trim())
              }
              className="w-full rounded-full"
            >
              {converting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowLeftRight className="size-4" />
              )}
              تبدیل سرنخ
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <DuplicateReviewDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        duplicates={dups}
        entityLabel="سرنخ"
        proceeding={saving}
        onProceed={() => {
          if (pendingPayload) performSave(pendingPayload);
        }}
      />
    </AppShell>
  );
}
