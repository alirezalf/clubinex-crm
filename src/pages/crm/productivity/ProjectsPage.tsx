import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Kanban,
  FolderKanban,
  Pencil,
  Trash2,
  Printer,
  Info,
  Building2,
  Target,
  Clock3,
  FileText,
} from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { toFaDigits, formatJalali } from "@/lib/jalali";
import { JalaliDateField } from "@/components/JalaliDateField";
import { ProjectPdfExportDialog } from "@/components/ProjectPdfExportDialog";
import { Id } from "@/convex/_generated/dataModel";

const STATUS_OPTIONS = [
  { value: "planning", label: "در حال برنامه‌ریزی" },
  { value: "active", label: "فعال" },
  { value: "on_hold", label: "متوقف شده" },
  { value: "completed", label: "تکمیل شده" },
];

const STATUS_BADGE: Record<string, string> = {
  planning: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  active: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
  on_hold: "border-rose-500/40 bg-rose-500/10 text-rose-700",
  completed: "border-sky-500/40 bg-sky-500/10 text-sky-700",
};

function minutesLabel(minutes: number): string {
  if (minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${toFaDigits(m)} دقیقه`;
  if (m === 0) return `${toFaDigits(h)} ساعت`;
  return `${toFaDigits(h)} ساعت و ${toFaDigits(m)} دقیقه`;
}

interface OverviewProject {
  _id: string;
  name: string;
  description?: string | null;
  status: string;
  ownerName?: string | null;
  accountName?: string | null;
  potentialName?: string | null;
  startDate?: number | null;
  dueDate?: number | null;
  taskCounts?: Record<string, number>;
  totalTasks?: number;
  doneTasks?: number;
  trackedMinutes?: number;
  documentsCount?: number;
}

function ProjectCard({
  project,
  timeEntries,
}: {
  project: OverviewProject;
  timeEntries: any[];
}) {
  const tasks = useQuery(api.productivity.listTasks, {
    projectId: project._id as Id<"projects">,
  });
  const deleteProject = useMutation(api.productivity.deleteProject);
  const [pdfOpen, setPdfOpen] = useState(false);

  const totalTasks = project.totalTasks ?? 0;
  const doneTasks = project.doneTasks ?? 0;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const projectTaskIds = new Set((tasks ?? []).map((t) => t._id));
  const entries = timeEntries.filter((e) =>
    e.taskId ? projectTaskIds.has(e.taskId) : false,
  );

  const handleDelete = () => {
    toast("حذف پروژه", {
      description:
        "آیا از حذف این پروژه به همراه وظایف و زمان‌سنجی‌های آن اطمینان دارید؟",
      action: {
        label: "تایید و حذف",
        onClick: async () => {
          try {
            await deleteProject({ projectId: project._id as never });
            toast.success("پروژه حذف شد");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا در حذف پروژه");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  return (
    <Card className="hover:border-primary/50 transition-colors flex flex-col">
      <CardHeader>
        <div className="flex justify-between items-start mb-2 gap-2">
          <Badge
            variant="outline"
            className={`rounded-lg ${STATUS_BADGE[project.status] ?? ""}`}
          >
            {STATUS_OPTIONS.find((s) => s.value === project.status)?.label ??
              project.status}
          </Badge>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-7 rounded-lg"
              title="خروجی PDF"
              onClick={() => setPdfOpen(true)}
            >
              <Printer className="size-4 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-7 rounded-lg text-destructive hover:text-destructive"
              title="حذف پروژه"
              onClick={handleDelete}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
        <CardTitle className="text-xl">{project.name}</CardTitle>
        <CardDescription className="line-clamp-2 min-h-[40px]">
          {project.description || "بدون توضیحات"}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0 flex-1 flex flex-col gap-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium">
              {toFaDigits(doneTasks)} از {toFaDigits(totalTasks)} وظیفه
            </span>
            <span className="font-bold text-primary">{toFaDigits(progress)}٪</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {project.accountName && (
            <Badge variant="outline" className="gap-1 rounded-md px-2 py-0.5">
              <Building2 className="size-3 text-primary" />
              {project.accountName}
            </Badge>
          )}
          {project.potentialName && (
            <Badge variant="outline" className="gap-1 rounded-md px-2 py-0.5">
              <Target className="size-3 text-primary" />
              فرصت فروش
            </Badge>
          )}
          <Badge variant="outline" className="gap-1 rounded-md px-2 py-0.5">
            <Clock3 className="size-3 text-primary" />
            {minutesLabel(project.trackedMinutes ?? 0)}
          </Badge>
          <Badge variant="outline" className="gap-1 rounded-md px-2 py-0.5">
            <FileText className="size-3 text-primary" />
            {toFaDigits(project.documentsCount ?? 0)} سند
          </Badge>
        </div>

        <div className="text-[11px] text-muted-foreground">
          {project.startDate &&
            `شروع: ${formatJalali(new Date(project.startDate), "YYYY/MM/DD")}`}
          {project.dueDate &&
            ` · مهلت: ${formatJalali(new Date(project.dueDate), "YYYY/MM/DD")}`}
          {project.ownerName && ` · مسئول: ${project.ownerName}`}
        </div>

        <Button asChild variant="outline" className="w-full gap-2 mt-auto">
          <Link to={`/crm/projects/${project._id}`}>
            <Kanban className="size-4" />
            بورد کانبان (وظایف)
          </Link>
        </Button>
      </CardContent>

      <ProjectPdfExportDialog
        open={pdfOpen}
        onOpenChange={setPdfOpen}
        overview={project}
        tasks={tasks ?? []}
        timeEntries={entries}
      />
    </Card>
  );
}

export default function ProjectsPage() {
  const projects = useQuery(api.productivity.listProjectsOverview, {});
  const accounts = useQuery(api.crm.listAccounts, {});
  const timeEntries = useQuery(api.productivity.listTimeEntries, {});
  const createProject = useMutation(api.productivity.createProject);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "planning",
    accountId: "none",
  });
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);

  if (projects === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    try {
      await createProject({
        name: formData.name,
        description: formData.description || undefined,
        status: formData.status as any,
        accountId:
          formData.accountId !== "none"
            ? (formData.accountId as any)
            : undefined,
        startDate: startDate ? startDate.getTime() : undefined,
        dueDate: dueDate ? dueDate.getTime() : undefined,
      });
      toast.success("پروژه جدید با موفقیت ایجاد شد");
      setOpen(false);
      setFormData({ name: "", description: "", status: "planning", accountId: "none" });
      setStartDate(undefined);
      setDueDate(undefined);
    } catch (err) {
      toast.error("خطا در ایجاد پروژه");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              پروژه‌ها (Projects)
            </h1>
            <p className="text-muted-foreground mt-1">
              مدیریت پروژه‌ها و بورد کانبان (Kanban) برای پیگیری وظایف
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <Button onClick={() => setOpen(true)} className="gap-2">
              <Plus className="size-4" />
              پروژه جدید
            </Button>
            <DialogContent className="glass max-h-[90vh] overflow-y-auto scrollbar-hide sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>تعریف پروژه جدید</DialogTitle>
                <DialogDescription>
                  پروژه را تعریف کنید؛ سپس از «بورد کانبان» وظایف را مدیریت و از
                  «خروجی PDF» گزارش بگیرید.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>نام پروژه *</Label>
                  <Input
                    required
                    value={formData.name}
                    placeholder="مثلا: پیاده‌سازی سیستم CRM برای شرکت الف"
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>توضیحات</Label>
                  <Input
                    value={formData.description}
                    placeholder="شرح مختصر پروژه (اختیاری)"
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>وضعیت</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(val) =>
                      setFormData({ ...formData, status: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {accounts && accounts.length > 0 && (
                  <div className="space-y-2">
                    <Label>شرکت (حساب) مرتبط</Label>
                    <Select
                      value={formData.accountId}
                      onValueChange={(val) =>
                        setFormData({ ...formData, accountId: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب شرکت" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون شرکت</SelectItem>
                        {accounts.map((a: any) => (
                          <SelectItem key={a._id} value={a._id}>
                            {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground">
                      با اتصال شرکت، پروژه در کارت‌های این شرکت نیز قابل مشاهده
                      می‌شود.
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>تاریخ شروع (شمسی)</Label>
                    <JalaliDateField
                      value={startDate}
                      onChange={setStartDate}
                      placeholder="انتخاب تاریخ"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>مهلت پایان (شمسی)</Label>
                    <JalaliDateField
                      value={dueDate}
                      onChange={setDueDate}
                      placeholder="انتخاب تاریخ"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  ایجاد پروژه
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Lifecycle explanation */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Info className="size-4 text-primary" />
              این ماژول کجا قرار دارد و با چه بخش‌هایی در ارتباط است؟
            </div>
            <div className="grid gap-2 text-xs leading-6 text-muted-foreground md:grid-cols-2">
              <p>
                <strong className="text-foreground">منبع پروژه:</strong>{" "}
                پروژه‌ها معمولاً از{" "}
                <Link to="/crm/pipeline" className="text-primary hover:underline">
                  فرصت‌های فروش (پایپ‌لاین)
                </Link>{" "}
                با دکمه «تبدیل به پروژه» روی کارت هر فرصت ساخته می‌شوند — در این
                حالت شرکت و مبلغ فرصت به‌صورت خودکار متصل می‌شوند. همچنین می‌توانید
                مستقیماً از همین صفحه پروژه بسازید.
              </p>
              <p>
                <strong className="text-foreground">مسیر استفاده:</strong> هر
                پروژه یک{" "}
                <Link to="/crm/projects" className="text-primary hover:underline">
                  بورد کانبان
                </Link>{" "}
                دارد: ساخت وظیفه ← جابه‌جایی بین ستون‌ها ← زمان‌سنج وظایف ←
                گزارش PDF برای ارائه به مدیر یا مشتری.
              </p>
              <p>
                <strong className="text-foreground">ارتباط با اسناد:</strong>{" "}
                قراردادها و مدارک را از صفحه{" "}
                <Link
                  to="/crm/productivity/documents"
                  className="text-primary hover:underline"
                >
                  مدیریت اسناد
                </Link>{" "}
                با «اتصال به پروژه» ثبت کنید تا در گزارش و کارت پروژه شمارش شوند.
              </p>
              <p>
                <strong className="text-foreground">ارتباط با مالی:</strong>{" "}
                پس از پیشرفت پروژه، از{" "}
                <Link to="/crm/quotes" className="text-primary hover:underline">
                  پیش‌فاکتور/فاکتور
                </Link>{" "}
                برای صدور صورتحساب استفاده کنید (شماره فرصت مبدأ در گزارش قابل
                پیگیری است).
              </p>
            </div>
          </CardContent>
        </Card>

        {projects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <FolderKanban className="size-16 mb-4 text-muted-foreground/30" />
              <p>هیچ پروژه‌ای تعریف نشده است.</p>
              <p className="mt-1 text-xs">
                از «تبدیل به پروژه» در پایپ‌لاین یا دکمه «پروژه جدید» شروع کنید.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project._id}
                project={project as unknown as OverviewProject}
                timeEntries={timeEntries ?? []}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
