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
import { JalaliDateField } from "@/components/JalaliDateField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dateToIso, isoToDate } from "@/lib/jalali";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPrice } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  Users,
  Info,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CampaignForm,
  EMPTY,
  TYPES,
  STATUSES,
  statusColor,
} from "../CampaignsPage";

export function CampaignsConsole() {
  const raw = useQuery(api.campaigns.listCampaigns);
  const campaigns = useMemo(() => raw ?? [], [raw]);

  const createCampaign = useMutation(api.campaigns.createCampaign);
  const updateCampaign = useMutation(api.campaigns.updateCampaign);
  const removeCampaign = useMutation(api.campaigns.removeCampaign);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<CampaignForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  // Vtiger list-view toolbar: search + status filter
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!term) return true;
      return [c.name, c.type]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [campaigns, q, statusFilter]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (c: (typeof campaigns)[number]) => {
    setEditing(c._id);
    setForm({
      name: c.name,
      type: c.type,
      status: c.status,
      budget: c.budget ? String(c.budget) : "",
      expectedRevenue: c.expectedRevenue ? String(c.expectedRevenue) : "",
      actualCost: c.actualCost ? String(c.actualCost) : "",
      startDate: c.startDate ?? "",
      endDate: c.endDate ?? "",
      notes: c.notes ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        type: form.type,
        status: form.status,
        budget: form.budget ? Number(form.budget) : undefined,
        expectedRevenue: form.expectedRevenue
          ? Number(form.expectedRevenue)
          : undefined,
        actualCost: form.actualCost ? Number(form.actualCost) : undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        notes: form.notes || undefined,
      };
      if (editing) {
        await updateCampaign({ id: editing as never, ...payload });
        toast.success("کمپین بهروزرسانی شد");
      } else {
        await createCampaign(payload);
        toast.success("کمپین جدید ثبت شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    toast(`کمپین «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeCampaign({ id: id as never });
            toast.success("حذف شد");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  const typeLabel = (t: string) => TYPES.find((x) => x.key === t)?.label ?? t;
  const statusLabel = (s: string) =>
    STATUSES.find((x) => x.key === s)?.label ?? s;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">فروش</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            کمپین‌ها
          </h1>
          <p className="mt-2 text-muted-foreground">
            کمپین‌های بازاریابی با بودجه، بازده پیش‌بینی و سرنخ‌های جذب‌شده.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          کمپین جدید
        </Button>
      </div>

      <div className="mb-6 bg-primary/5 border border-primary/20 rounded-2xl p-4 text-sm text-primary flex items-start gap-3">
        <Info className="size-5 shrink-0 mt-0.5" />
        <div>
          <strong>نحوه استفاده از کمپین‌ها:</strong> پس از تعریف کمپین جدید در
          این بخش، به بخش <strong>فرم‌ساز</strong> مراجعه کرده و یک فرم لندینگ
          طراحی کنید. پس از دریافت سرنخ‌ها، می‌توانید در فرم{" "}
          <strong>افزودن سرنخ/مخاطب</strong> آن‌ها را به کمپین مدنظر متصل کنید
          تا در نهایت نسبت بازده به هزینه (ROI) به صورت خودکار اندازه‌گیری شود.
        </div>
      </div>

      {/* Vtiger list-view toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی نام یا نوع کمپین…"
            className="h-11 rounded-full ps-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-11 w-44 rounded-full">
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
        <Badge variant="secondary" className="h-9 gap-1 rounded-full px-3">
          <Megaphone className="size-3.5" />
          {filtered.length} کمپین
        </Badge>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : campaigns.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <Megaphone className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز کمپینی ثبت نشده است.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <Megaphone className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            کمپینی با این مشخصات یافت نشد.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const roi =
              c.expectedRevenue && c.budget
                ? Math.round((c.expectedRevenue / c.budget) * 100) / 100
                : null;
            return (
              <div
                key={c._id}
                className="group rounded-2xl border border-white/60 bg-white/50 p-5 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Megaphone className="size-5" />
                    </div>
                    <div>
                      <p className="font-bold">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {typeLabel(c.type)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-7 rounded-full"
                      onClick={() => openEdit(c)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-7 rounded-full text-destructive"
                      onClick={() => handleDelete(c._id, c.name)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="mt-3">
                  <Badge className={statusColor(c.status)}>
                    {statusLabel(c.status)}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-white/60 p-2.5 dark:bg-white/5">
                    <p className="text-muted-foreground">بودجه</p>
                    <p className="mt-0.5 font-bold">
                      {c.budget ? formatPrice(c.budget) : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/60 p-2.5 dark:bg-white/5">
                    <p className="text-muted-foreground">بازده پیشبینی</p>
                    <p className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-300">
                      {c.expectedRevenue ? formatPrice(c.expectedRevenue) : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/60 p-2.5 dark:bg-white/5">
                    <p className="text-muted-foreground">هزینه واقعی</p>
                    <p className="mt-0.5 font-bold">
                      {c.actualCost ? formatPrice(c.actualCost) : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/60 p-2.5 dark:bg-white/5">
                    <p className="text-muted-foreground">نسبت بازده</p>
                    <p className="mt-0.5 font-bold">
                      {roi !== null ? `${roi}×` : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-white/60 pt-3 text-xs text-muted-foreground dark:border-white/10">
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />
                    {c.leadCount} سرنخ
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="size-3.5" />
                    {c.startDate || "—"} ← {c.endDate || "—"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش کمپین" : "کمپین جدید"}</DialogTitle>
            <DialogDescription>
              جزئیات کمپین بازاریابی را وارد کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>نام کمپین *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>نوع</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => (
                      <SelectItem key={t.key} value={t.key}>
                        {t.label}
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
                <Label>بودجه (تومان)</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>بازده پیشبینی</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={form.expectedRevenue}
                  onChange={(e) =>
                    setForm({ ...form, expectedRevenue: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>هزینه واقعی</Label>
                <Input
                  dir="ltr"
                  type="number"
                  value={form.actualCost}
                  onChange={(e) =>
                    setForm({ ...form, actualCost: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>شروع</Label>
                  <JalaliDateField
                    value={isoToDate(form.startDate)}
                    onChange={(d) =>
                      setForm({ ...form, startDate: dateToIso(d) })
                    }
                    placeholder="انتخاب تاریخ شروع"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>پایان</Label>
                  <JalaliDateField
                    value={isoToDate(form.endDate)}
                    onChange={(d) =>
                      setForm({ ...form, endDate: dateToIso(d) })
                    }
                    placeholder="انتخاب تاریخ پایان"
                  />
                </div>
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
              {editing ? "ذخیره تغییرات" : "ثبت کمپین"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
