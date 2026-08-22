import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  FileText,
  Trash2,
  PenTool,
  FolderKanban,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router";
import { toFaDigits } from "@/lib/jalali";

export default function DocumentsPage() {
  const documents = useQuery(api.productivity.listDocuments, {});
  const projects = useQuery(api.productivity.listProjectsOverview, {});
  const uploadDoc = useMutation(api.productivity.uploadDocument);
  const deleteDoc = useMutation(api.productivity.deleteDocument);

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "draft",
    projectId: "none",
  });

  if (documents === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const projectName = (relatedTo?: string | null) => {
    if (!relatedTo?.startsWith("project:")) return null;
    const pid = relatedTo.slice("project:".length);
    return (projects ?? []).find((p: any) => p._id === pid)?.name ?? null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    try {
      await uploadDoc({
        title: formData.title,
        description: formData.description,
        status: formData.status as any,
        projectId:
          formData.projectId !== "none" ? (formData.projectId as any) : undefined,
      });
      toast.success("سند با موفقیت ایجاد شد");
      setOpen(false);
      setFormData({ title: "", description: "", status: "draft", projectId: "none" });
    } catch (err) {
      toast.error("خطا در ایجاد سند");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">پیش‌نویس</Badge>;
      case "pending_signature":
        return (
          <Badge variant="default" className="bg-amber-500">
            در انتظار امضا
          </Badge>
        );
      case "signed":
        return (
          <Badge variant="default" className="bg-emerald-500">
            امضا شده
          </Badge>
        );
      case "archived":
        return <Badge variant="outline">بایگانی</Badge>;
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
              مدیریت اسناد و قراردادها
            </h1>
            <p className="text-muted-foreground mt-1">
              آپلود، بایگانی و امضای الکترونیک اسناد سازمانی — اسناد را می‌توان
              به پروژه‌ها متصل کرد
            </p>
          </div>
          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="size-4" />
            سند جدید
          </Button>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="glass max-h-[90vh] overflow-y-auto scrollbar-hide sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>افزودن سند جدید</DialogTitle>
              <DialogDescription>
                عنوان، وضعیت و در صورت نیاز پروژه مرتبط را وارد کنید.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>عنوان سند *</Label>
                <Input
                  required
                  value={formData.title}
                  placeholder="مثلا: قرارداد پشتیبانی شرکت الف"
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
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
                <Label>وضعیت امضا</Label>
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
                    <SelectItem value="draft">پیش‌نویس</SelectItem>
                    <SelectItem value="pending_signature">
                      در انتظار امضا
                    </SelectItem>
                    <SelectItem value="signed">امضا شده</SelectItem>
                    <SelectItem value="archived">بایگانی</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {projects && projects.length > 0 && (
                <div className="space-y-2">
                  <Label>اتصال به پروژه</Label>
                  <Select
                    value={formData.projectId}
                    onValueChange={(val) =>
                      setFormData({ ...formData, projectId: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب پروژه" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون پروژه</SelectItem>
                      {(projects as any[]).map((p) => (
                        <SelectItem key={p._id} value={p._id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    سندِ متصل در کارت پروژه و گزارش PDF آن نمایش داده می‌شود.
                  </p>
                </div>
              )}
              <Button type="submit" className="w-full">
                ذخیره سند
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <Card>
          <CardContent className="p-0">
            {documents.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center text-muted-foreground">
                <FileText className="size-12 mb-3 text-muted-foreground/50" />
                هیچ سندی یافت نشد.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-center">عنوان سند</TableHead>
                      <TableHead className="text-center">وضعیت</TableHead>
                      <TableHead className="text-center">پروژه مرتبط</TableHead>
                      <TableHead className="text-center">تاریخ ایجاد</TableHead>
                      <TableHead className="text-center">عملیات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc: any) => {
                      const pname = projectName(doc.relatedTo);
                      return (
                        <TableRow key={doc._id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center justify-center gap-2">
                              <FileText className="size-4 text-muted-foreground shrink-0" />
                              <span className="truncate">{doc.title}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {getStatusBadge(doc.status)}
                          </TableCell>
                          <TableCell className="text-center">
                            {pname ? (
                              <Link to="/crm/projects">
                                <Badge
                                  variant="outline"
                                  className="cursor-pointer gap-1 rounded-lg hover:border-primary/50"
                                >
                                  <FolderKanban className="size-3 text-primary" />
                                  {pname}
                                </Badge>
                              </Link>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell
                            dir="ltr"
                            className="text-right text-xs text-muted-foreground"
                          >
                            {toFaDigits(
                              new Date(doc.createdAt).toLocaleDateString("fa-IR"),
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button variant="outline" size="sm" className="gap-2">
                                <PenTool className="size-4" />
                                امضا
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:bg-destructive/10"
                                onClick={() =>
                                  deleteDoc({ documentId: doc._id })
                                }
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
