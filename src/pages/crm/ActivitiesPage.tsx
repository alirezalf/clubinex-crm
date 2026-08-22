/**
 * مدیریت فعالیت‌ها، تماس‌ها و جلسات
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { formatJalaliLong } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  AlarmClock,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ActivityDialog } from "./activities/ActivityDialog";
import {
  TYPES,
  STATUSES,
  PRIORITY_CLS,
  type ActivityForm,
  EMPTY_ACTIVITY,
} from "./activities/activityTypes";

export default function ActivitiesPage() {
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

  return <ActivitiesConsole />;
}

function ActivitiesConsole() {
  const rawActivities = useQuery(api.activities.listAll);
  const activities = rawActivities ?? [];

  const createActivity = useMutation(api.activities.create);
  const updateActivity = useMutation(api.activities.update);
  const setStatus = useMutation(api.activities.setStatus);
  const removeActivity = useMutation(api.activities.remove);

  const [filter, setFilter] = useState<"all" | "task" | "call" | "meeting">(
    "all",
  );
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ActivityForm>(EMPTY_ACTIVITY);
  const [saving, setSaving] = useState(false);

  const [now] = useState(Date.now);
  const day = 86_400_000;

  const filtered = activities.filter(
    (a) => filter === "all" || a.type === filter,
  );
  const ACTIVITY_PAGE_SIZE = 15;
  const [activityPage, setActivityPage] = useState(0);

  const overdue = filtered.filter(
    (a) => a.status !== "completed" && a.dueAt < now,
  );
  const today = filtered.filter(
    (a) => a.status !== "completed" && a.dueAt >= now && a.dueAt <= now + day,
  );
  const upcoming = filtered.filter(
    (a) => a.status !== "completed" && a.dueAt > now + day,
  );
  const done = filtered.filter((a) => a.status === "completed");

  // Combine groups for paginated display
  const allGrouped = [
    ...overdue.map((a) => ({ ...a, _group: "⚠️ عقب افتاده" })),
    ...today.map((a) => ({ ...a, _group: "امروز" })),
    ...upcoming.map((a) => ({ ...a, _group: "پیش رو" })),
    ...done.map((a) => ({ ...a, _group: "انجام شده" })),
  ];
  const totalActivityPages = Math.max(1, Math.ceil(allGrouped.length / ACTIVITY_PAGE_SIZE));
  const paginatedActivities = allGrouped.slice(
    activityPage * ACTIVITY_PAGE_SIZE,
    (activityPage + 1) * ACTIVITY_PAGE_SIZE,
  );

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_ACTIVITY, dueDate: new Date() });
    setOpen(true);
  };

  const openEdit = (a: (typeof activities)[number]) => {
    setEditing(a._id);
    const d = new Date(a.dueAt);
    setForm({
      type: a.type,
      subject: a.subject,
      description: a.description ?? "",
      status: a.status,
      priority: a.priority,
      dueDate: d,
      dueTime: `${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes(),
      ).padStart(2, "0")}`,
    });
    setOpen(true);
  };

  const dueMs = (f: ActivityForm) => {
    const [h, m] = f.dueTime.split(":").map(Number);
    const d = f.dueDate ?? new Date();
    d.setHours(h || 0, m || 0, 0, 0);
    return d.getTime();
  };

  const handleSave = async () => {
    if (!form.subject.trim()) return;
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        subject: form.subject,
        description: form.description || undefined,
        status: form.status,
        priority: form.priority,
        dueAt: dueMs(form),
      };
      if (editing) {
        await updateActivity({ id: editing as never, ...payload });
        toast.success("فعالیت به‌روزرسانی شد");
      } else {
        await createActivity(payload);
        toast.success("فعالیت جدید ثبت شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (id: string, status: string) => {
    try {
      await setStatus({ id: id as never, status });
      toast.success("وضعیت تغییر کرد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا");
    }
  };

  const handleDelete = async (id: string, subject: string) => {
    toast(`فعالیت «${subject}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removeActivity({ id: id as never });
            toast.success("حذف شد");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  const ActivityRow = ({ a }: { a: (typeof activities)[number] }) => {
    const type = TYPES.find((t) => t.key === a.type) ?? TYPES[0];
    const Icon = type.icon;
    return (
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5",
          a.status !== "completed" && a.dueAt < now && "border-rose-300/70",
        )}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold">{a.subject}</p>
            <Badge variant="secondary">{type.label}</Badge>
            <Badge className={PRIORITY_CLS[a.priority] ?? PRIORITY_CLS.normal}>
              {a.priority === "high"
                ? "بالا"
                : a.priority === "low"
                  ? "کم"
                  : "عادی"}
            </Badge>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <AlarmClock className="size-3" />
            {formatJalaliLong(new Date(a.dueAt))} —{" "}
            {new Date(a.dueAt).toLocaleTimeString("fa-IR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
            {a.status !== "completed" && a.dueAt < now && (
              <span className="font-bold text-destructive">عقب افتاده</span>
            )}
          </p>
          {a.description && (
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
              {a.description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Select
            value={a.status}
            onValueChange={(s) => handleStatus(a._id, s)}
          >
            <SelectTrigger className="h-9 w-40 rounded-full text-xs">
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
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            onClick={() => openEdit(a)}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full text-muted-foreground hover:text-destructive"
            onClick={() => handleDelete(a._id, a.subject)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">فروش و CRM</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            فعالیت‌ها
          </h1>
          <p className="mt-2 text-muted-foreground">
            وظایف، جلسات و تماس‌های پیگیری فروش.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          فعالیت جدید
        </Button>
      </div>

      {/* type filter */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {[
          { key: "all" as const, label: "همه" },
          ...TYPES.map((t) => ({ key: t.key, label: t.label })),
        ].map((t) => (
          <Button
            key={t.key}
            variant={filter === t.key ? "default" : "outline"}
            className="rounded-full text-xs"
            onClick={() => setFilter(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {rawActivities === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center">
          <CalendarClock className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            فعالیتی در این دسته وجود ندارد.
          </p>
        </div>
      ) : (
        <>
          {(() => {
            // Group paginated items by their group label
            const groups: { title: string; items: typeof paginatedActivities }[] = [];
            let currentGroup = "";
            for (const item of paginatedActivities) {
              if (item._group !== currentGroup) {
                currentGroup = item._group;
                groups.push({ title: currentGroup, items: [] });
              }
              groups[groups.length - 1].items.push(item);
            }
            return groups.map((g) => (
              <div key={g.title} className="mb-6">
                <h3 className="mb-2 text-sm font-bold text-muted-foreground">
                  {g.title}
                </h3>
                <div className="space-y-2.5">
                  {g.items.map((a) => (
                    <ActivityRow key={a._id} a={a} />
                  ))}
                </div>
              </div>
            ));
          })()}
          {allGrouped.length > ACTIVITY_PAGE_SIZE && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button variant="outline" size="icon-sm" className="rounded-full" disabled={activityPage === 0} onClick={() => setActivityPage(0)}>
                <ChevronsRight className="size-4" />
              </Button>
              <Button variant="outline" size="icon-sm" className="rounded-full" disabled={activityPage === 0} onClick={() => setActivityPage((p) => Math.max(0, p - 1))}>
                <ChevronRight className="size-4" />
              </Button>
              <span className="px-3 text-sm text-muted-foreground">
                صفحه {activityPage + 1} از {totalActivityPages}
              </span>
              <Button variant="outline" size="icon-sm" className="rounded-full" disabled={activityPage >= totalActivityPages - 1} onClick={() => setActivityPage((p) => Math.min(totalActivityPages - 1, p + 1))}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="outline" size="icon-sm" className="rounded-full" disabled={activityPage >= totalActivityPages - 1} onClick={() => setActivityPage(totalActivityPages - 1)}>
                <ChevronsLeft className="size-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <ActivityDialog
        open={open}
        setOpen={setOpen}
        editing={editing}
        form={form}
        setForm={setForm}
        saving={saving}
        handleSave={handleSave}
      />
    </AppShell>
  );
}
