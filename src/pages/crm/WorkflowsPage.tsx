/**
 * تعریف و مدیریت گردش‌کارهای خودکار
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQuery } from "convex/react";
import {
  FileText,
  GitBranch,
  Loader2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const MODULES = [
  { key: "lead", label: "سرنخ (Lead)" },
  { key: "ticket", label: "تیکت پشتیبانی (Ticket)" },
  { key: "order", label: "سفارش (Order)" },
] as const;

const ACTIONS = [
  { key: "create_activity", label: "ایجاد فعالیت پیگیری برای کارشناس" },
  { key: "send_email", label: "ارسال ایمیل خودکار به مشتری" },
  { key: "send_sms", label: "ارسال پیامک اطلاع‌رسانی" },
] as const;

const TEMPLATES = [
  {
    name: "خوش‌آمدگویی سرنخ جدید",
    module: "lead",
    trigger: "created",
    condition: "source=website",
    action: "send_email",
    actionSubject: "به کلابینکس خوش آمدید",
    actionBody:
      "سلام، درخواست شما از طریق سایت ثبت شد. به زودی با شما تماس می‌گیریم.",
  },
  {
    name: "پیگیری تیکت مهم",
    module: "ticket",
    trigger: "created",
    condition: "priority=urgent",
    action: "create_activity",
    actionSubject: "بررسی فوری تیکت بحرانی",
    actionBody: "این تیکت با اولویت بحرانی ثبت شده است. لطفاً فوراً بررسی شود.",
  },
];

interface RuleForm {
  name: string;
  module: string;
  trigger: string;
  condition: string;
  action: string;
  actionSubject: string;
  actionBody: string;
}

const EMPTY: RuleForm = {
  name: "",
  module: "lead",
  trigger: "created",
  condition: "",
  action: "create_activity",
  actionSubject: "",
  actionBody: "",
};

export default function WorkflowsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص مدیر باشگاه است.
          </p>
        </div>
      </AppShell>
    );
  }

  return <WorkflowsConsole />;
}

function WorkflowsConsole() {
  const raw = useQuery(api.workflows.listRules);
  const rules = raw ?? [];

  const createRule = useMutation(api.workflows.createRule);
  const updateRule = useMutation(api.workflows.updateRule);
  const toggleRule = useMutation(api.workflows.toggleRule);
  const removeRule = useMutation(api.workflows.removeRule);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<RuleForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  // Delete dialog state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (r: (typeof rules)[number]) => {
    setEditing(r._id);
    setForm({
      name: r.name,
      module: r.module,
      trigger: r.trigger,
      condition: r.condition ?? "",
      action: r.action,
      actionSubject: r.actionSubject ?? "",
      actionBody: r.actionBody ?? "",
    });
    setOpen(true);
  };

  const applyTemplate = (tpl: (typeof TEMPLATES)[0]) => {
    setForm({ ...tpl });
    toast.info("قالب با موفقیت جایگذاری شد. می‌توانید آن را ویرایش کنید.");
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("وارد کردن نام قانون الزامی است.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        module: form.module,
        trigger: form.trigger,
        condition: form.condition || undefined,
        action: form.action,
        actionSubject: form.actionSubject || undefined,
        actionBody: form.actionBody || undefined,
        active: true,
      };
      if (editing) {
        await updateRule({ id: editing as never, ...payload });
        toast.success("قانون گردشکار با موفقیت بروزرسانی شد");
      } else {
        await createRule(payload);
        toast.success("قانون گردشکار جدید با موفقیت ثبت شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره قانون");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string, current: boolean) => {
    try {
      await toggleRule({ id: id as never });
      toast.success(current ? "قانون غیرفعال شد" : "قانون فعال شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در تغییر وضعیت");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await removeRule({ id: deleteConfirm.id as never });
      toast.success("قانون گردشکار با موفقیت حذف شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در حذف قانون");
    } finally {
      setDeleteConfirm(null);
    }
  };

  const moduleLabel = (m: string) =>
    MODULES.find((x) => x.key === m)?.label ?? m;
  const actionLabel = (a: string) =>
    ACTIONS.find((x) => x.key === a)?.label ?? a;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">
            اتوماسیون بازاریابی
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            گردش‌کار (Workflows)
          </h1>
          <p className="mt-2 text-muted-foreground">
            ارسال خودکار ایمیل/پیامک و ایجاد فعالیت‌های پیگیری بر اساس رفتار
            کاربر.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          ایجاد قانون جدید
        </Button>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : rules.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center flex flex-col items-center">
          <GitBranch className="mx-auto size-12 text-muted-foreground/40 mb-4" />
          <h3 className="text-lg font-bold">هیچ گردش‌کاری تعریف نشده است</h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-md">
            گردش‌کارها به شما کمک می‌کنند فرآیندهای تکراری مانند ارسال ایمیل
            خوش‌آمدگویی یا ایجاد وظیفه برای تیم فروش را خودکار کنید.
          </p>
          <Button
            className="mt-6 rounded-full"
            onClick={openNew}
            variant="secondary"
          >
            <Plus className="size-4" />
            اولین قانون را بسازید
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {rules.map((r) => (
            <div
              key={r._id}
              className={`rounded-3xl border border-white/60 bg-white/50 p-5 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 ${
                !r.active ? "opacity-60 grayscale-[50%]" : ""
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Zap className="size-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{r.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground flex items-center flex-wrap gap-1.5">
                      هنگامی که
                      <Badge variant="outline" className="bg-white/50">
                        {moduleLabel(r.module)}
                      </Badge>
                      ایجاد شد
                      {r.condition && (
                        <>
                          <span>و شرط</span>
                          <code
                            className="rounded bg-black/5 px-1.5 py-0.5 text-xs text-primary dark:bg-white/10 font-mono"
                            dir="ltr"
                          >
                            {r.condition}
                          </code>
                          <span>برقرار بود</span>
                        </>
                      )}
                      <span>، آنگاه</span>
                      <strong className="text-foreground">
                        {actionLabel(r.action)}
                      </strong>
                      انجام شود.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end md:self-auto border-t md:border-t-0 pt-3 md:pt-0 w-full md:w-auto border-border">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground ms-auto md:ms-4">
                    <span className="text-xs">
                      {r.active ? "فعال" : "غیرفعال"}
                    </span>
                    <Switch
                      checked={r.active}
                      onCheckedChange={() => handleToggle(r._id, r.active)}
                    />
                  </div>
                  <div className="h-6 w-px bg-border hidden md:block"></div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    onClick={() => openEdit(r)}
                  >
                    <Pencil className="size-4 text-muted-foreground" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full hover:bg-red-500/10 hover:text-red-600"
                    onClick={() =>
                      setDeleteConfirm({ id: r._id, name: r.name })
                    }
                  >
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>

              {r.actionSubject && (
                <div className="mt-4 rounded-2xl bg-white/60 p-4 text-sm dark:bg-white/5 border border-white/20">
                  <div className="font-semibold mb-1 flex items-center gap-2">
                    <FileText className="size-4 text-muted-foreground" />
                    عنوان اقدام:{" "}
                    <span className="font-bold text-primary">
                      {r.actionSubject}
                    </span>
                  </div>
                  {r.actionBody && (
                    <p className="text-muted-foreground pr-6 leading-relaxed">
                      {r.actionBody}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {editing ? "ویرایش گردش‌کار" : "ساخت گردش‌کار هوشمند"}
            </DialogTitle>
            <DialogDescription>
              شرایط و اقداماتی که باید سیستم به صورت خودکار انجام دهد را مشخص
              کنید.
            </DialogDescription>
          </DialogHeader>

          {!editing && (
            <div className="mb-2 p-4 rounded-2xl bg-primary/5 border border-primary/10">
              <p className="text-sm font-semibold text-primary mb-3">
                قالب‌های آماده (برای شروع سریع)
              </p>
              <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((tpl, i) => (
                  <Badge
                    key={i}
                    variant="outline"
                    className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors py-1.5 px-3"
                    onClick={() => applyTemplate(tpl)}
                  >
                    <Zap className="size-3 me-1.5" />
                    {tpl.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-bold">
                نام قانون <span className="text-destructive">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: خوش‌آمدگویی مشتریان جدید"
                className="h-11"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white/40 p-4 rounded-2xl border border-white/50 dark:bg-white/5">
              <div className="col-span-full">
                <Label className="text-sm font-bold text-primary flex items-center gap-1.5">
                  <GitBranch className="size-4" /> بخش ۱: رویداد (Trigger)
                </Label>
                <p className="text-xs text-muted-foreground mt-1 mb-3">
                  مشخص کنید این قانون در چه زمانی و روی چه بخشی از نرم‌افزار
                  اجرا شود.
                </p>
              </div>
              <div className="space-y-2">
                <Label>کدام ماژول سیستم؟</Label>
                <Select
                  value={form.module}
                  onValueChange={(v) => setForm({ ...form, module: v })}
                >
                  <SelectTrigger className="h-11 bg-white dark:bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODULES.map((m) => (
                      <SelectItem key={m.key} value={m.key}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>در چه رویدادی؟</Label>
                <Select value={form.trigger} disabled>
                  <SelectTrigger className="h-11 bg-white/50 dark:bg-background/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created">
                      هنگام ایجاد رکورد جدید
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 col-span-full mt-2">
                <Label>شرط اجرای قانون (اختیاری)</Label>
                <p className="text-xs text-muted-foreground mb-1.5">
                  اگر می‌خواهید فقط در شرایط خاصی اجرا شود (مثلاً فقط تیکت‌های
                  با اولویت فوری). فرمت{" "}
                  <code className="bg-black/5 px-1 rounded mx-1">
                    فیلد=مقدار
                  </code>{" "}
                  (مثلاً{" "}
                  <code className="bg-black/5 px-1 rounded mx-1">
                    source=website
                  </code>
                  ). خالی بگذارید تا همیشه اجرا شود.
                </p>
                <Input
                  dir="ltr"
                  placeholder="e.g. source=website or priority=urgent"
                  value={form.condition}
                  onChange={(e) =>
                    setForm({ ...form, condition: e.target.value })
                  }
                  className="font-mono text-left bg-white dark:bg-background"
                />
              </div>
            </div>

            <div className="bg-white/40 p-4 rounded-2xl border border-white/50 dark:bg-white/5 space-y-4">
              <div>
                <Label className="text-sm font-bold text-primary flex items-center gap-1.5">
                  <Zap className="size-4" /> بخش ۲: اقدام خودکار (Action)
                </Label>
                <p className="text-xs text-muted-foreground mt-1 mb-3">
                  پس از وقوع رویداد فوق، سیستم دقیقاً چه کاری انجام دهد؟
                </p>
              </div>
              <div className="space-y-2">
                <Label>نوع اقدام</Label>
                <Select
                  value={form.action}
                  onValueChange={(v) => setForm({ ...form, action: v })}
                >
                  <SelectTrigger className="h-11 bg-white dark:bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIONS.map((a) => (
                      <SelectItem key={a.key} value={a.key}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>
                  عنوان / موضوع{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (موضوع ایمیل یا عنوان وظیفه)
                  </span>
                </Label>
                <Input
                  value={form.actionSubject}
                  placeholder="مثال: خوش‌آمدید / تماس فوری با مشتری"
                  onChange={(e) =>
                    setForm({ ...form, actionSubject: e.target.value })
                  }
                  className="bg-white dark:bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label>
                  متن محتوا{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (متن کامل ایمیل یا توضیحات وظیفه)
                  </span>
                </Label>
                <Textarea
                  value={form.actionBody}
                  placeholder="متن پیام خود را اینجا بنویسید..."
                  onChange={(e) =>
                    setForm({ ...form, actionBody: e.target.value })
                  }
                  className="min-h-24 bg-white dark:bg-background resize-y"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                onClick={handleSave}
                disabled={saving || !form.name.trim()}
                className="w-full h-12 rounded-full text-base gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-5 animate-spin" />
                    در حال ذخیره...
                  </>
                ) : editing ? (
                  "بروزرسانی گردش‌کار"
                ) : (
                  "ایجاد و فعال‌سازی گردش‌کار"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deleteConfirm}
        onOpenChange={(open) => !open && setDeleteConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              آیا از حذف این گردش‌کار اطمینان دارید؟
            </AlertDialogTitle>
            <AlertDialogDescription>
              شما در حال حذف قانون «{deleteConfirm?.name}» هستید. این عملیات
              قابل بازگشت نیست و اتوماسیون مربوطه متوقف خواهد شد.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              بله، حذف شود
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
