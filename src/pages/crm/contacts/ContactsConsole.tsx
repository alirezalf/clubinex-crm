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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExportToolbar } from "@/components/ExportToolbar";
import { DuplicateReviewDialog } from "@/components/DuplicateReviewDialog";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { useTablePagination, useTableSort } from "@/hooks/use-table";
import type { DuplicateMatch } from "@/convex/duplicates";
import { formatPrice } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  Contact,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ContactForm,
  EMPTY,
  TIERS,
  tierStyle,
  tierLabel,
  SOURCES,
} from "../CrmContactsPage";

export function ContactsConsole() {
  const raw = useQuery(api.crm.listContactsCrm);
  const contacts = useMemo(() => raw ?? [], [raw]);
  const rawAccounts = useQuery(api.crm.listAccounts);
  const accounts = rawAccounts ?? [];

  const createContact = useMutation(api.crm.createContactCrm);
  const updateContact = useMutation(api.crm.updateContactCrm);
  const removeContact = useMutation(api.crm.removeContactCrm);
  const checkDup = useMutation(api.duplicates.checkContactDuplicates);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ContactForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [dupOpen, setDupOpen] = useState(false);
  const [dups, setDups] = useState<DuplicateMatch[]>([]);
  const [pendingPayload, setPendingPayload] = useState<
    Record<string, unknown> | null
  >(null);

  // Vtiger list-view toolbar: search + tier filter
  const [q, setQ] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return contacts.filter((c) => {
      if (tierFilter !== "all" && (c.tier ?? "new") !== tierFilter) {
        return false;
      }
      if (!term) return true;
      return [
        c.firstName,
        c.lastName,
        c.company,
        c.email,
        c.phone,
        c.accountName,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [contacts, q, tierFilter]);

  // Sorting + pagination (compact, scale-safe for large contact lists).
  const { sorted, sortKey, sortDir, toggleSort } = useTableSort(filtered, {
    initialKey: "firstName",
    initialDir: "asc",
  });
  const [pageSize, setPageSize] = useState(10);
  const pager = useTablePagination(sorted, pageSize);

  const handleSearchChange = (val: string) => {
    setQ(val);
    pager.setPage(1);
  };

  const handleTierChange = (val: string) => {
    setTierFilter(val);
    pager.setPage(1);
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (c: (typeof contacts)[number]) => {
    setEditing(c._id);
    setForm({
      firstName: c.firstName,
      lastName: c.lastName,
      company: c.company ?? "",
      jobTitle: c.jobTitle ?? "",
      phone: c.phone ?? "",
      email: c.email ?? "",
      accountId: c.accountId ?? "",
      source: c.source ?? "website",
      tier: c.tier ?? "new",
      notes: c.notes ?? "",
    });
    setOpen(true);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const performSave = async (payload: any) => {
    setSaving(true);
    try {
      if (editing) {
        await updateContact({ id: editing as never, ...payload });
        toast.success("مخاطب به‌روزرسانی شد");
      } else {
        await createContact(payload as never);
        toast.success("مخاطب جدید ثبت شد");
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
      jobTitle: form.jobTitle || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      accountId: (form.accountId || undefined) as never,
      source: form.source,
      tier: form.tier,
      tags: [],
      notes: form.notes || undefined,
    };
    // Editing an existing contact: skip the duplicate gate.
    if (editing) {
      await performSave(payload);
      return;
    }
    // Creating: check for probable duplicates first, then let the operator
    // decide — never block outright, never allow silently.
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
      // Duplicate check failure must not block saving — proceed.
    }
    await performSave(payload);
  };

  const handleDelete = async (id: string, name: string) => {
    toast(`مخاطب «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeContact({ id: id as never });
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
          <p className="text-sm font-semibold text-primary">CRM</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            مخاطبان
          </h1>
          <p className="mt-2 text-muted-foreground">
            اشخاص کلیدیِ شرکت‌ها با رده وفاداری و فرصت‌های مرتبط.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          مخاطب جدید
        </Button>
      </div>

      {/* Vtiger list-view toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="جستجوی نام، شرکت، ایمیل یا تلفن…"
            className="h-11 rounded-full ps-10"
          />
        </div>
        <Select value={tierFilter} onValueChange={handleTierChange}>
          <SelectTrigger className="h-11 w-40 rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه رده‌ها</SelectItem>
            {TIERS.map((t) => (
              <SelectItem key={t.key} value={t.key}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="h-9 gap-1 rounded-full px-3">
          <Users className="size-3.5" />
          {filtered.length} مخاطب
        </Badge>

        <div className="ms-auto">
          <ExportToolbar
            data={filtered}
            filename="Contacts"
            columns={[
              { key: "firstName", label: "نام" },
              { key: "lastName", label: "نام خانوادگی" },
              { key: "company", label: "شرکت" },
              { key: "jobTitle", label: "سمت" },
              { key: "phone", label: "تلفن" },
              { key: "email", label: "ایمیل" },
              {
                key: "tier",
                label: "رده وفاداری",
                format: (v) => tierLabel(v as any),
              },
              { key: "dealCount", label: "تعداد فرصت" },
              { key: "dealValue", label: "ارزش کل فرصت‌ها" },
            ]}
          />
        </div>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : contacts.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <Contact className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز مخاطبی ثبت نشده است.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <Contact className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            مخاطبی با این مشخصات یافت نشد.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/60 bg-white/50 shadow-sm overflow-hidden dark:border-white/10 dark:bg-white/5">
          <Table>
            <TableHeader>
              <TableRow className="border-white/60 dark:border-white/10">
                <TableHead className="w-12 text-center">#</TableHead>
                <SortableHeader
                  label="نام و نام خانوادگی"
                  active={sortKey === "firstName"}
                  dir={sortDir}
                  onClick={() => toggleSort("firstName")}
                />
                <SortableHeader
                  label="اطلاعات تماس"
                  active={sortKey === "email"}
                  dir={sortDir}
                  onClick={() => toggleSort("email")}
                />
                <SortableHeader
                  label="سمت و شرکت"
                  active={sortKey === "company"}
                  dir={sortDir}
                  onClick={() => toggleSort("company")}
                />
                <SortableHeader
                  label="رده وفاداری"
                  active={sortKey === "tier"}
                  dir={sortDir}
                  onClick={() => toggleSort("tier")}
                />
                <SortableHeader
                  label="فرصت‌ها"
                  active={sortKey === "dealValue"}
                  dir={sortDir}
                  onClick={() => toggleSort("dealValue")}
                />
                <TableHead className="px-3 py-2.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  عملیات
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pager.pageItems.map((c, idx) => (
                <TableRow
                  key={c._id}
                  className="border-white/60 dark:border-white/10 group"
                >
                  <TableCell className="text-center font-medium text-muted-foreground">
                    {(pager.page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                        {c.firstName[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">
                          {c.firstName} {c.lastName}
                        </p>
                        {c.source && (
                          <span className="text-[10px] text-muted-foreground">
                            {SOURCES.find((s) => s.key === c.source)?.label ??
                              c.source}
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-center text-xs text-muted-foreground">
                      {c.phone ? (
                        <span dir="ltr" className="truncate w-32 text-center">
                          {c.phone}
                        </span>
                      ) : null}
                      {c.email ? (
                        <span dir="ltr" className="truncate w-32 text-center">
                          {c.email}
                        </span>
                      ) : null}
                      {!c.phone && !c.email && <span>—</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {c.jobTitle || "—"}
                      </span>
                      {c.company || c.accountName ? (
                        <span className="text-[11px] text-muted-foreground">
                          {c.company || c.accountName}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={tierStyle(c.tier)}>
                      {tierLabel(c.tier)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium">
                        {c.dealCount} فرصت
                      </span>
                      {c.dealValue > 0 && (
                        <span className="text-xs text-primary font-bold">
                          {formatPrice(c.dealValue)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex gap-0.5 justify-center opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="size-8 rounded-full"
                        onClick={() => openEdit(c)}
                      >
                        <Pencil className="size-4 text-muted-foreground hover:text-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="size-8 rounded-full hover:bg-destructive/10"
                        onClick={() =>
                          handleDelete(c._id, `${c.firstName} ${c.lastName}`)
                        }
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش مخاطب" : "مخاطب جدید"}</DialogTitle>
            <DialogDescription>
              اطلاعات تماس و ارتباط با شرکت را وارد کنید.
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
                <Label>سمت</Label>
                <Input
                  value={form.jobTitle}
                  onChange={(e) =>
                    setForm({ ...form, jobTitle: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>شرکت</Label>
                <Select
                  value={form.accountId || "none"}
                  onValueChange={(v) =>
                    setForm({ ...form, accountId: v === "none" ? "" : v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="انتخاب شرکت" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— بدون شرکت —</SelectItem>
                    {accounts.map((a) => (
                      <SelectItem key={a._id} value={a._id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <Label>رده وفاداری</Label>
                <Select
                  value={form.tier}
                  onValueChange={(v) => setForm({ ...form, tier: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIERS.map((t) => (
                      <SelectItem key={t.key} value={t.key}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              {editing ? "ذخیره تغییرات" : "ثبت مخاطب"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DuplicateReviewDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        duplicates={dups}
        entityLabel="مخاطب"
        proceeding={saving}
        onProceed={() => {
          if (pendingPayload) performSave(pendingPayload);
        }}
      />
    </AppShell>
  );
}
