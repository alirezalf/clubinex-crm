/**
 * مدیریت حساب‌ها و مشتریان شرکتی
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
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { DuplicateReviewDialog } from "@/components/DuplicateReviewDialog";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { useTablePagination, useTableSort } from "@/hooks/use-table";
import type { DuplicateMatch } from "@/convex/duplicates";
import { formatPrice } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  Building2,
  Globe,
  Loader2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface AccountForm {
  name: string;
  industry: string;
  website: string;
  phone: string;
  email: string;
  employees: string;
  annualRevenue: string;
  notes: string;
}

const EMPTY: AccountForm = {
  name: "",
  industry: "",
  website: "",
  phone: "",
  email: "",
  employees: "",
  annualRevenue: "",
  notes: "",
};

export default function AccountsPage() {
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

  return <AccountsConsole />;
}

function AccountsConsole() {
  const rawAccounts = useQuery(api.crm.listAccounts);
  const accounts = rawAccounts ?? [];

  const createAccount = useMutation(api.crm.createAccount);
  const updateAccount = useMutation(api.crm.updateAccount);
  const removeAccount = useMutation(api.crm.removeAccount);
  const checkDup = useMutation(api.duplicates.checkAccountDuplicates);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<AccountForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [dupOpen, setDupOpen] = useState(false);
  const [dups, setDups] = useState<DuplicateMatch[]>([]);
  const [pendingPayload, setPendingPayload] = useState<
    Record<string, unknown> | null
  >(null);

  // Sorting + pagination for the company cards.
  const { sorted, sortKey, sortDir, toggleSort } = useTableSort(accounts, {
    initialKey: "name",
    initialDir: "asc",
  });
  const pager = useTablePagination(sorted, 8);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (a: (typeof accounts)[number]) => {
    setEditing(a._id);
    setForm({
      name: a.name,
      industry: a.industry ?? "",
      website: a.website ?? "",
      phone: a.phone ?? "",
      email: a.email ?? "",
      employees: a.employees ? String(a.employees) : "",
      annualRevenue: a.annualRevenue ? String(a.annualRevenue) : "",
      notes: a.notes ?? "",
    });
    setOpen(true);
  };

  const performSave = async (payload: any) => {
    if (!payload?.name?.trim()) return;
    setSaving(true);
    try {
      const data = {
        name: payload.name,
        industry: payload.industry || undefined,
        website: payload.website || undefined,
        phone: payload.phone || undefined,
        email: payload.email || undefined,
        employees: payload.employees ? Number(payload.employees) : undefined,
        annualRevenue: payload.annualRevenue
          ? Number(payload.annualRevenue)
          : undefined,
        notes: payload.notes || undefined,
      };
      if (editing) {
        await updateAccount({ id: editing as never, ...data });
        toast.success("شرکت ذخیره شد");
      } else {
        await createAccount(data);
        toast.success("شرکت جدید ثبت شد");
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
    if (!form.name.trim()) return;
    const payload = {
      name: form.name,
      industry: form.industry || undefined,
      website: form.website || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      employees: form.employees ? Number(form.employees) : undefined,
      annualRevenue: form.annualRevenue
        ? Number(form.annualRevenue)
        : undefined,
      notes: form.notes || undefined,
    };
    if (editing) {
      await performSave(payload);
      return;
    }
    try {
      const res = await checkDup({ name: form.name });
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

  const handleDelete = async (id: string, name: string) => {
    toast(`شرکت «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeAccount({ id: id as never });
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
            شرکت‌ها
          </h1>
          <p className="mt-2 text-muted-foreground">
            حساب‌های مشتریان سازمانی با مخاطبان و فرصت‌های مرتبط.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          شرکت جدید
        </Button>
      </div>

      {rawAccounts === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : accounts.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <Building2 className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز شرکتی ثبت نشده است.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pager.pageItems.map((a) => (
            <div
              key={a._id}
              className="group rounded-2xl border border-white/60 bg-white/50 p-5 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                    {a.name[0]}
                  </div>
                  <div>
                    <p className="font-bold">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.industry || "—"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-7 rounded-full"
                    onClick={() => openEdit(a)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-7 rounded-full text-destructive"
                    onClick={() => handleDelete(a._id, a.name)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {a.website && (
                  <span className="flex items-center gap-1">
                    <Globe className="size-3.5" />
                    {a.website}
                  </span>
                )}
                {a.employees ? (
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />
                    {a.employees} پرسنل
                  </span>
                ) : null}
                {a.phone && <span dir="ltr">{a.phone}</span>}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/60 pt-3 dark:border-white/10">
                <Badge variant="secondary" className="gap-1">
                  <Users className="size-3" />
                  {a.contactCount} مخاطب
                </Badge>
                <Badge variant="secondary" className="gap-1">
                  {a.openDealCount} فرصت باز
                </Badge>
                <span className="ms-auto text-xs font-bold text-primary">
                  {formatPrice(a.dealValue)}
                </span>
              </div>
            </div>
          ))}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش شرکت" : "شرکت جدید"}</DialogTitle>
            <DialogDescription>
              اطلاعات سازمانی مشتری را وارد کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>نام شرکت *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>صنعت</Label>
                <Input
                  value={form.industry}
                  onChange={(e) =>
                    setForm({ ...form, industry: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>وب‌سایت</Label>
                <Input
                  dir="ltr"
                  value={form.website}
                  onChange={(e) =>
                    setForm({ ...form, website: e.target.value })
                  }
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
                <Label>تعداد پرسنل</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={form.employees}
                  onChange={(e) =>
                    setForm({ ...form, employees: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>درآمد سالانه (تومان)</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={form.annualRevenue}
                  onChange={(e) =>
                    setForm({ ...form, annualRevenue: e.target.value })
                  }
                />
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
              disabled={saving || !form.name.trim()}
              className="w-full rounded-full"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {editing ? "ذخیره تغییرات" : "ثبت شرکت"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DuplicateReviewDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        duplicates={dups}
        entityLabel="شرکت"
        proceeding={saving}
        onProceed={() => {
          if (pendingPayload) performSave(pendingPayload);
        }}
      />
    </AppShell>
  );
}
