import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { useParams, Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Id } from "@/convex/_generated/dataModel";
import { formatDateTime, formatNumber } from "@/lib/format";

export default function ProjectKanbanPage() {
  const { projectId } = useParams();
  const id = projectId as Id<"projects">;

  const project = useQuery(api.productivity.getProject, { projectId: id });
  const tasks = useQuery(api.productivity.listTasks, { projectId: id });
  const createTask = useMutation(api.productivity.createTask);
  const updateTask = useMutation(api.productivity.updateTaskStatus);
  const timeEntries = useQuery(api.productivity.listTimeEntries, {});
  const startTime = useMutation(api.productivity.startTimeEntry);
  const stopTime = useMutation(api.productivity.stopTimeEntry);
  const deleteTime = useMutation(api.productivity.deleteTimeEntry);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [addingToCol, setAddingToCol] = useState<string | null>(null);

  const projectTaskIds = new Set((tasks ?? []).map((t) => t._id));
  const entries = (timeEntries ?? []).filter((e) =>
    e.taskId ? projectTaskIds.has(e.taskId) : false,
  );
  const taskMinutes: Record<string, number> = {};
  for (const e of entries) {
    if (!e.taskId) continue;
    taskMinutes[e.taskId] =
      (taskMinutes[e.taskId] ?? 0) + (e.duration ?? 0);
  }
  const running = entries.find((e) => !e.endTime);

  if (project === undefined || tasks === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  if (project === null) {
    return (
      <AppShell>
        <div className="text-center py-12">پروژه یافت نشد</div>
      </AppShell>
    );
  }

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
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/crm/projects">
              <ChevronRight className="size-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {project.name}
            </h1>
            <p className="text-muted-foreground text-sm">
              مدیریت وظایف پروژه به روش کانبان
            </p>
          </div>
        </div>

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

                <div className="flex-1 p-3 space-y-3 overflow-y-auto min-h-[300px]">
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
    </AppShell>
  );
}
