/**
 * مدیریت قالب‌های ایمیل و پیام
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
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
import { formatDateTime } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Mail, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface TemplateForm {
  name: string;
  subject: string;
  body: string;
}

const EMPTY: TemplateForm = { name: "", subject: "", body: "" };

export default function TemplatesPage() {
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

  return <TemplatesConsole />;
}

function TemplatesConsole() {
  const raw = useQuery(api.workflows.listTemplates);
  const templates = raw ?? [];

  const createTemplate = useMutation(api.workflows.createTemplate);
  const updateTemplate = useMutation(api.workflows.updateTemplate);
  const removeTemplate = useMutation(api.workflows.removeTemplate);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<TemplateForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (t: (typeof templates)[number]) => {
    setEditing(t._id);
    setForm({ name: t.name, subject: t.subject, body: t.body });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.subject.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateTemplate({ id: editing as never, ...form });
        toast.success("قالب بهروزرسانی شد");
      } else {
        await createTemplate(form);
        toast.success("قالب جدید ثبت شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    toast(`قالب «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeTemplate({ id: id as never });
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
          <p className="text-sm font-semibold text-primary">پشتیبانی</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            قالبهای ایمیل
          </h1>
          <p className="mt-2 text-muted-foreground">
            قالبهای آماده برای اطلاعرسانی خودکار به اعضا و مشتریان.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          قالب جدید
        </Button>
      </div>

      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : templates.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <Mail className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            هنوز قالبی ساخته نشده است.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {templates.map((t) => (
            <div
              key={t._id}
              className="group rounded-2xl border border-white/60 bg-white/50 p-5 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Mail className="size-5" />
                  </div>
                  <div>
                    <p className="font-bold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.subject}</p>
                  </div>
                </div>
                <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-7 rounded-full"
                    onClick={() => openEdit(t)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-7 rounded-full text-destructive"
                    onClick={() => handleDelete(t._id, t.name)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 rounded-xl bg-white/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground dark:bg-white/5">
                {t.body}
              </p>
              <p className="mt-3 text-[11px] text-muted-foreground/70">
                آخرین ویرایش: {formatDateTime(t.updatedAt)}
              </p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "ویرایش قالب" : "قالب ایمیل جدید"}
            </DialogTitle>
            <DialogDescription>
              متن ایمیل را با برند باشگاه هماهنگ کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>نام قالب *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>موضوع *</Label>
              <Input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>متن ایمیل</Label>
              <Textarea
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                className="min-h-32"
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={saving || !form.name.trim() || !form.subject.trim()}
              className="w-full rounded-full"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {editing ? "ذخیره تغییرات" : "ثبت قالب"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
