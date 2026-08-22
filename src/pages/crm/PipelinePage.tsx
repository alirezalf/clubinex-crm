/**
 * نمایش و مدیریت کاریز فروش (Pipeline)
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
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import { FolderKanban, Pencil, Plus, ShieldAlert, Trash2, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { PipelineDialog } from "./pipeline/PipelineDialog";
import {
  STAGES,
  STAGE_COLORS,
  type DealForm,
  EMPTY_DEAL,
} from "./pipeline/pipelineTypes";

export default function PipelinePage() {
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

  return <PipelineConsole />;
}

function PipelineConsole() {
  const rawDeals = useQuery(api.crm.listPotentials);
  const rawAccounts = useQuery(api.crm.listAccounts);
  const rawSummary = useQuery(api.crm.salesSummary);
  const deals = rawDeals ?? [];
  const accounts = rawAccounts ?? [];
  const summary = rawSummary;

  const createPotential = useMutation(api.crm.createPotential);
  const updatePotential = useMutation(api.crm.updatePotential);
  const setStage = useMutation(api.crm.setStage);
  const removePotential = useMutation(api.crm.removePotential);
  const convertToProject = useMutation(api.productivity.convertPotentialToProject);
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<DealForm>(EMPTY_DEAL);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_DEAL);
    setOpen(true);
  };

  const openEdit = (d: (typeof deals)[number]) => {
    setEditing(d._id);
    setForm({
      name: d.name,
      accountId: d.accountId ?? "none",
      amount: String(d.amount),
      stage: d.stage,
      expectedClose: d.expectedClose
        ? new Date(d.expectedClose + "T00:00:00")
        : null,
      nextStep: d.nextStep ?? "",
      notes: d.notes ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        accountId: (form.accountId === "none"
          ? undefined
          : form.accountId) as never,
        contactId: undefined,
        amount: Number(form.amount) || 0,
        stage: form.stage,
        expectedClose: form.expectedClose
          ? `${form.expectedClose.getFullYear()}-${String(
              form.expectedClose.getMonth() + 1,
            ).padStart(
              2,
              "0",
            )}-${String(form.expectedClose.getDate()).padStart(2, "0")}`
          : undefined,
        nextStep: form.nextStep || undefined,
        notes: form.notes || undefined,
      };
      if (editing) {
        await updatePotential({ id: editing as never, ...payload });
        toast.success("فرصت فروش به‌روزرسانی شد");
      } else {
        await createPotential(payload);
        toast.success("فرصت فروش جدید ثبت شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (id: string, stage: string) => {
    try {
      await setStage({ id: id as never, stage });
      toast.success("مرحله تغییر کرد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    toast(`فرصت «${name}» حذف شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await removePotential({ id: id as never });
            toast.success("حذف شد");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  const sumValue = (stage: string) =>
    deals.filter((d) => d.stage === stage).reduce((s, d) => s + d.amount, 0);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">فروش و CRM</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            فرصت‌های فروش
          </h1>
          <p className="mt-2 text-muted-foreground">
            لوله فروش (Pipeline) — فرصت‌ها را بین مراحل جابه‌جا کنید.
          </p>
        </div>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          فرصت جدید
        </Button>
      </div>

      {/* sales summary strip */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "ارزش لوله فروش باز",
            value: summary ? formatPrice(summary.openValue) : "—",
            hint: summary ? `${summary.openDeals} فرصت باز` : "",
          },
          {
            label: "فروش بسته‌شده این ماه",
            value: summary ? formatPrice(summary.wonThisMonth) : "—",
            hint: summary ? `${summary.wonDeals} فرصت برنده` : "",
          },
          {
            label: "سرنخ‌های جدید",
            value: summary ? String(summary.newLeads) : "—",
            hint: summary ? `از ${summary.totalLeads} سرنخ` : "",
          },
          {
            label: "فعالیت‌های امروز",
            value: summary ? String(summary.todayActivities) : "—",
            hint: summary ? `${summary.overdueActivities} عقب‌افتاده` : "",
          },
        ].map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <TrendingUp className="size-4 text-primary" />
              {s.label}
            </div>
            <div className="mt-2 text-2xl font-extrabold">{s.value}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.hint}</div>
          </div>
        ))}
      </div>

      {/* kanban */}
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        <div className="flex min-w-max gap-3">
          {STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage.key);
            const value = sumValue(stage.key);
            return (
              <div
                key={stage.key}
                className="flex w-72 shrink-0 flex-col rounded-2xl border border-white/60 bg-white/35 p-3 dark:border-white/10 dark:bg-white/5"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn("size-2.5 rounded-full", "bg-current")}
                    />
                    <span className="text-sm font-bold">{stage.label}</span>
                    <Badge variant="secondary" className="rounded-full px-1.5">
                      {stageDeals.length}
                    </Badge>
                  </div>
                  {value > 0 && (
                    <span className="text-xs font-bold text-primary">
                      {formatPrice(value)}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {stageDeals.map((d) => (
                    <div
                      key={d._id}
                      className="group rounded-xl border border-white/70 bg-white/70 p-3 shadow-sm transition-shadow hover:shadow-md dark:border-white/10 dark:bg-white/10"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold leading-5">{d.name}</p>
                        <div className="flex shrink-0 gap-0.5 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="size-7 rounded-full"
                            onClick={async () => {
                              try {
                                const pid = await convertToProject({
                                  potentialId: d._id as never,
                                });
                                toast.success(
                                  "فرصت به پروژه تبدیل شد — در حال انتقال…",
                                );
                                navigate(`/crm/projects/${pid}`);
                              } catch (err) {
                                toast.error(
                                  err instanceof Error
                                    ? err.message
                                    : "خطا در تبدیل به پروژه",
                                );
                              }
                            }}
                            title="تبدیل به پروژه"
                          >
                            <FolderKanban className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="size-7 rounded-full"
                            onClick={() => openEdit(d)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="size-7 rounded-full text-destructive"
                            onClick={() => handleDelete(d._id, d.name)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                      {d.accountName && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {d.accountName}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-primary">
                          {formatPrice(d.amount)}
                        </span>
                        <Badge
                          className={cn(
                            "rounded-full",
                            STAGE_COLORS[d.stage] ?? "",
                          )}
                        >
                          {d.probability}٪
                        </Badge>
                      </div>
                      {(d.expectedClose || d.nextStep) && (
                        <div className="mt-2 space-y-0.5 text-[11px] text-muted-foreground">
                          {d.expectedClose && (
                            <p>
                              بسته شدن:{" "}
                              {formatJalaliLong(
                                new Date(d.expectedClose + "T00:00:00"),
                              )}
                            </p>
                          )}
                          {d.nextStep && <p>قدم بعد: {d.nextStep}</p>}
                        </div>
                      )}
                      <div className="mt-2.5">
                        <Select
                          value={d.stage}
                          onValueChange={(s) => handleMove(d._id, s)}
                        >
                          <SelectTrigger className="h-8 w-full rounded-full text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STAGES.map((s) => (
                              <SelectItem key={s.key} value={s.key}>
                                {s.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                  {stageDeals.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted-foreground/70">
                      فرصتی در این مرحله نیست
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* create / edit dialog */}
      <PipelineDialog
        open={open}
        setOpen={setOpen}
        editing={editing}
        form={form}
        setForm={setForm}
        saving={saving}
        handleSave={handleSave}
        accounts={accounts}
      />
    </AppShell>
  );
}
