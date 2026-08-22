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
  DialogTrigger,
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
import { Loader2, Plus, Kanban, FolderKanban } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";

export default function ProjectsPage() {
  const projects = useQuery(api.productivity.listProjects, {});
  const createProject = useMutation(api.productivity.createProject);

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "planning",
  });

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
        description: formData.description,
        status: formData.status as any,
      });
      toast.success("پروژه جدید با موفقیت ایجاد شد");
      setOpen(false);
      setFormData({ name: "", description: "", status: "planning" });
    } catch (err) {
      toast.error("خطا در ایجاد پروژه");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "planning":
        return <Badge variant="secondary">در حال برنامه‌ریزی</Badge>;
      case "active":
        return (
          <Badge variant="default" className="bg-emerald-500">
            فعال (در حال اجرا)
          </Badge>
        );
      case "on_hold":
        return <Badge variant="destructive">متوقف شده</Badge>;
      case "completed":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500 text-emerald-600"
          >
            تکمیل شده
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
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
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="size-4" />
                پروژه جدید
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>تعریف پروژه جدید</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>نام پروژه</Label>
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
                      <SelectItem value="planning">
                        در حال برنامه‌ریزی
                      </SelectItem>
                      <SelectItem value="active">فعال</SelectItem>
                      <SelectItem value="on_hold">متوقف شده</SelectItem>
                      <SelectItem value="completed">تکمیل شده</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full">
                  ایجاد پروژه
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {projects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <FolderKanban className="size-16 mb-4 text-muted-foreground/30" />
              هیچ پروژه‌ای تعریف نشده است.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project: any) => (
              <Card
                key={project._id}
                className="hover:border-primary/50 transition-colors"
              >
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    {getStatusBadge(project.status)}
                  </div>
                  <CardTitle className="text-xl">{project.name}</CardTitle>
                  <CardDescription className="line-clamp-2 min-h-[40px]">
                    {project.description || "بدون توضیحات"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button
                    asChild
                    variant="outline"
                    className="w-full gap-2 mt-2"
                  >
                    <Link to={`/crm/projects/${project._id}`}>
                      <Kanban className="size-4" />
                      بورد کانبان (وظایف)
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
