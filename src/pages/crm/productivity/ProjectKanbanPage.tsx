import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { useParams, Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Timer,
  Play,
  Square,
  Trash2,
  Printer,
  Info,
  Building2,
  Target,
  FileText,
  Clock3,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Id } from "@/convex/_generated/dataModel";
import { formatDateTime, formatNumber } from "@/lib/format";
import { toFaDigits, formatJalali } from "@/lib/jalali";
import { ProjectPdfExportDialog } from "@/components/ProjectPdfExportDialog";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  planning: { label: "در حال برنامه‌ریزی", cls: "bg-amber-500/15 text-amber-700 border-amber-500/30" },
  active: { label: "فعال (در حال اجرا)", cls: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" },
  on_hold: { label: "متوقف شده", cls: "bg-rose-500/15 text-rose-700 border-rose-500/30" },
  completed: { label: "تکمیل شده", cls: "bg-sky-500/15 text-sky-700 border-sky-500/30" },
};

export default function ProjectKanbanPage() {
  const { projectId } = useParams();
  const id = projectId as Id<"projects">;

  const overview = useQuery(api.productivity.getProjectOverview, {
    projectId: id,
  });
  const tasks = useQuery(api.productivity.listTasks, { projectId: id });
  const createTask = useMutation(api.productivity.createTask);
  const updateTask = useMutation(api.productivity.updateTaskStatus);
  const timeEntries = useQuery(api.productivity.listTimeEntries, {});
  const startTime = useMutation(api.productivity.startTimeEntry);
  const stopTime = useMutation(api.productivity.stopTimeEntry);
  const deleteTime = useMutation(api.productivity.deleteTimeEntry);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [addingToCol, setAddingToCol] = useState<string | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);

  const projectTaskIds = new Set((tasks ?? []).map((t) => t._id));
  const entries = (timeEntries ?? []).filter((e) =>
    e.taskId ? projectTaskIds.has(e.taskId) : false,
  );
  const taskMinutes: Record<string, number> = {};
  for (const e of entries) {
    if (!e.taskId) continue;
    taskMinutes[e.taskId] = (taskMinutes[e.taskId] ?? 0) + (e.duration ?? 0);
  }
  const running = entries.find((e) => !e.endTime);

  if (overview === undefined || tasks === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  if (overview === null) {
    return (
      <AppShell>
        <div className="text-center py-12">پروژه یافت نشد</div>
      </AppShell>
    );
  }

  const project = overview;
  const status = STATUS_LABELS[project.status] ?? STATUS_LABELS.planning;
  const totalTasks = project.totalTasks ?? 0;
  const doneTasks = project.doneTasks ?? 0;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const trackedMinutes = project.trackedMinutes ?? 0;
  const minutesLabel =
    trackedMinutes > 0
      ? trackedMinutes >= 60
        ? `${toFaDigits(Math.floor(trackedMinutes / 60))} ساعت و ${toFaDigits(Math.round(trackedMinutes % 60))} دقیقه`
        : `${toFaDigits(trackedMinutes)} دقیقه`
      : "—";

  const columns = [
    { id: "todo", title: "برای انجام (To Do)" },
    { id: "in_progress", title: "در حال انجام (In Progress)" },
    { id: "review", title: "در حال بررسی (Review)" },
    { id: "done", title: "انجام شده (Done)" },
  ];

  const handleAddTask = async (e: React.FormEvent, status: string) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      setAddingToCol(null);
      return;
    }

    await createTask({
      projectId: id,
      title: newTaskTitle,
      status: status,
      order: (tasks?.length || 0) + 1,
    });

    setNewTaskTitle("");
    setAddingToCol(null);
  };

  const moveTask = async (task: any, direction: "forward" | "backward") => {
    const colIndex = columns.findIndex((c) => c.id === task.status);
    const newIndex = direction === "forward" ? colIndex + 1 : colIndex - 1;

    if (newIndex >= 0 && newIndex < columns.length) {
      await updateTask({
        taskId: task._id,
        status: columns[newIndex].id,
        order: task.order,
      });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 h-full flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link to="/crm/projects">
                <ChevronRight className="size-5" />
              </Link>
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {project.name}
                </h1>
                <Badge variant="outline" className={`rounded-lg ${status.cls}`}>
                  {status.label}
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm mt-0.5">
                مدیریت وظایف پروژه به روش کانبان
                {project.potentialName
                  ? ` · تبدیل‌شده از فرصت فروش «${project.potentialName}»`
                  : ""}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => setPdfOpen(true)} className="gap-2">
            <Printer className="size-4" />
            خروجی PDF / چاپ
          </Button>
        </div>

        {/* Connection + progress panel */}
        <Card className="bg-muted/30">
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Info className="size-4 text-primary" />
              <span className="font-semibold">اتصالات پروژه</span>
              <span className="text-xs text-muted-foreground">
                این پروژه با این بخش‌های سیستم در ارتباط است:
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {project.accountName ? (
                <Link to="/crm/accounts">
                  <Badge
                    variant="outline"
                    className="cursor-pointer gap-1.5 rounded-lg px-3 py-1.5 hover:border-primary/50"
                  >
                    <Building2 className="size-3.5 text-primary" />
                    شرکت: {project.accountName}
                  </Badge>
                </Link>
              ) : (
                <span className="text-xs text-muted-foreground">
                  هنوز شرکتی (حساب) به پروژه متصل نشده است.
                </span>
              )}
              {project.potentialName ? (
                <Link to="/crm/pipeline">
                  <Badge
                    variant="outline"
                    className="cursor-pointer gap-1.5 rounded-lg px-3 py-1.5 hover:border-primary/50"
                  >
                    <Target className="size-3.5 text-primary" />
                    فرصت فروش: {project.potentialName}
                  </Badge>
                </Link>
              ) : (
                <span className="text-xs text-muted-foreground">
                  می‌توانید از کارت فرصت در پایپ‌لاین، «تبدیل به پروژه» را بزنید.
                </span>
              )}
              <Link to="/crm/productivity/documents">
                <Badge
                  variant="outline"
                  className="cursor-pointer gap-1.5 rounded-lg px-3 py-1.5 hover:border-primary/50"
                >
                  <FileText className="size-3.5 text-primary" />
                  اسناد مرتبط: {toFaDigits(project.documentsCount ?? 0)}
                </Badge>
              </Link>
              <Badge
                variant="outline"
                className="gap-1.5 rounded-lg px-3 py-1.5"
              >
                <Clock3 className="size-3.5 text-primary" />
                زمان ثبت‌شده: {minutesLabel}
              </Badge>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium">
                  پیشرفت پروژه: {toFaDigits(doneTasks)} از {toFaDigits(totalTasks)} وظیفه
                  {project.startDate &&
                    ` · شروع: ${formatJalali(new Date(project.startDate), "YYYY/MM/DD")}`}
                  {project.dueDate &&
                    ` · مهلت: ${formatJalali(new Date(project.dueDate), "YYYY/MM/DD")}`}
                </span>
                <span className="font-bold text-primary">
                  {toFaDigits(progress)}٪
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <p className="text-xs leading-6 text-muted-foreground">
              <strong className="text-foreground">نحوه استفاده:</strong>{" "}
              مسیر کامل این ماژول:{" "}
              <Link to="/crm/pipeline" className="text-primary hover:underline">
                فرصت‌های فروش (پایپ‌لاین)
              </Link>{" "}
              ← دکمه «تبدیل به پروژه» ←{" "}
              <Link to="/crm/projects" className="text-primary hover:underline">
                پروژه‌ها
              </Link>{" "}
              ← این بورد کانبان (ساخت وظیفه، جابه‌جایی بین ستون‌ها، زمان‌سنج) ←
              خروجی PDF گزارش برای ارائه. وظایف «انجام شده» پیشرفت پروژه را
              محاسبه می‌کنند و می‌توانید اسناد (قراردادها) را از صفحه اسناد به
              همین پروژه متصل کنید.
            </p>
          </CardContent>
        </Card>

        {/* time tracking */}
        <Card className="bg-muted/30">
          <CardContent className="space-y-4 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Timer className="size-4 text-primary" />
              زمان‌سنج وظایف
              {running && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  <span className="size-1.5 animate-pulse rounded-full bg-emerald-600" />
                  در حال اجرا
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(tasks ?? []).map((task) => {
                const isRunning = running?.taskId === task._id;
                const total = taskMinutes[task._id] ?? 0;
                return (
                  <div
                    key={task._id}
                    className="flex items-center justify-between gap-3 rounded-xl border bg-background p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{task.title}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {total > 0
                          ? `${formatNumber(total)} دقیقه ثبت شده`
                          : "زمانی ثبت نشده"}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isRunning ? "outline" : "default"}
                      className="shrink-0 gap-1"
                      onClick={() => {
                        if (isRunning && running) {
                          void stopTime({ id: running._id });
                        } else {
                          void startTime({ taskId: task._id });
                        }
                      }}
                    >
                      {isRunning ? (
                        <>
                          <Square className="size-3.5" />
                          توقف
                        </>
                      ) : (
                        <>
                          <Play className="size-3.5" />
                          شروع
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
              {(tasks ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">
                  ابتدا یک وظیفه بسازید تا زمان‌سنج فعال شود.
                </p>
              )}
            </div>

            {entries.length > 0 && (
              <div className="overflow-x-auto rounded-xl border bg-background">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-right text-muted-foreground">
                      <th className="p-2.5 font-medium">وظیفه</th>
                      <th className="p-2.5 font-medium">شروع</th>
                      <th className="p-2.5 font-medium">مدت</th>
                      <th className="p-2.5 font-medium">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.slice(0, 10).map((e) => (
                      <tr key={e._id} className="border-b last:border-0">
                        <td className="p-2.5">{e.taskTitle ?? "—"}</td>
                        <td className="p-2.5 text-muted-foreground">
                          {formatDateTime(e.startTime)}
                        </td>
                        <td className="p-2.5">
                          {e.endTime
                            ? `${formatNumber(e.duration ?? 0)} دقیقه`
                            : "در حال اجرا"}
                        </td>
                        <td className="p-2.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            onClick={() => void deleteTime({ id: e._id })}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex-1 flex gap-6 overflow-x-auto pb-4 pt-2">
          {columns.map((col, idx) => {
            const colTasks = tasks
              .filter((t) => t.status === col.id)
              .sort((a, b) => a.order - b.order);

            return (
              <div
                key={col.id}
                className="w-[320px] shrink-0 flex flex-col bg-slate-100/50 dark:bg-slate-900/50 rounded-xl"
              >
                <div className="p-4 border-b font-semibold flex items-center justify-between">
                  {col.title}
                  <span className="bg-slate-200 dark:bg-slate-800 text-xs px-2 py-1 rounded-full">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 p-3 space-y-3 overflow-y-auto min-h-[300px] scrollbar-hide">
                  {colTasks.map((task) => (
                    <Card key={task._id} className="shadow-sm border-border/50">
                      <CardContent className="p-3">
                        <div className="font-medium text-sm mb-3">
                          {task.title}
                        </div>
                        <div className="flex justify-between items-center text-muted-foreground">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            disabled={idx === 0}
                            onClick={() => moveTask(task, "backward")}
                          >
                            <ArrowRight className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            disabled={idx === columns.length - 1}
                            onClick={() => moveTask(task, "forward")}
                          >
                            <ArrowLeft className="size-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {addingToCol === col.id ? (
                    <form
                      onSubmit={(e) => handleAddTask(e, col.id)}
                      className="space-y-2"
                    >
                      <Input
                        autoFocus
                        placeholder="عنوان وظیفه..."
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        onBlur={() => {
                          if (!newTaskTitle) setAddingToCol(null);
                        }}
                      />
                      <div className="flex gap-2">
                        <Button type="submit" size="sm" className="w-full">
                          افزودن
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-muted-foreground hover:bg-slate-200 dark:hover:bg-slate-800"
                      onClick={() => setAddingToCol(col.id)}
                    >
                      <Plus className="size-4" />
                      وظیفه جدید
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ProjectPdfExportDialog
        open={pdfOpen}
        onOpenChange={setPdfOpen}
        overview={project}
        tasks={tasks ?? []}
        timeEntries={entries}
      />
    </AppShell>
  );
}
