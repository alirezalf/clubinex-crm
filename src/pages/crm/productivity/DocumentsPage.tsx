import React, { useState, useRef } from "react";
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
  Paperclip,
  Download,
  X,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router";
import { toFaDigits } from "@/lib/jalali";

export default function DocumentsPage() {
  const documents = useQuery(api.productivity.listDocuments, {});
  const projects = useQuery(api.productivity.listProjectsOverview, {});
  const uploadDoc = useMutation(api.productivity.uploadDocument);
  const deleteDoc = useMutation(api.productivity.deleteDocument);
  const generateUploadUrl = useMutation(api.productivity.generateDocumentUploadUrl);
  const setDocumentFile = useMutation(api.productivity.setDocumentFile);
  const removeDocumentFile = useMutation(api.productivity.removeDocumentFile);

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "draft",
    projectId: "none",
  });
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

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

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, documentId?: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast.error("حجم فایل نباید بیشتر از ۲۰ مگابایت باشد");
      return;
    }

    setUploadingFile(file);
    setUploading(true);
    try {
      const uploadUrl = await generateUploadUrl();
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await result.json();
      await setDocumentFile({ documentId: documentId as never, storageId: storageId as never });
      toast.success("فایل با موفقیت پیوست شد");
    } catch {
      toast.error("خطا در آپلود فایل");
    } finally {
      setUploading(false);
      setUploadingFile(null);
      if (e.target) e.target.value = "";
    }
  };

  const handleRemoveFile = async (documentId: string) => {
    try {
      await removeDocumentFile({ documentId: documentId as never });
      toast.success("فایل پیوست حذف شد");
    } catch {
      toast.error("خطا در حذف فایل");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    try {
      const docId = await uploadDoc({
        title: formData.title,
        description: formData.description,
        status: formData.status as any,
        projectId:
          formData.projectId !== "none" ? (formData.projectId as any) : undefined,
      });
      toast.success("سند با موفقیت ایجاد شد");
      setOpen(false);
      setFormData({ title: "", description: "", status: "draft", projectId: "none" });
      setUploadingFile(null);
    } catch {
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
              <div className="space-y-2">
                <Label>فایل پیوست (اختیاری)</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    className="hidden"
                    id="doc-file-input"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip,.txt,.csv"
                    onChange={(e) => handleFileSelect(e)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    onClick={() => document.getElementById("doc-file-input")?.click()}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Upload className="size-4" />
                    )}
                    {uploadingFile ? uploadingFile.name : "انتخاب فایل"}
                  </Button>
                  {uploadingFile && !uploading && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive"
                      onClick={() => setUploadingFile(null)}
                    >
                      <X className="size-4" />
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  فرمت‌های مجاز: PDF، Word، Excel، تصویر، ZIP — حداکثر ۲۰ مگابایت
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={uploading}>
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
                      <TableHead className="text-center">فایل پیوست</TableHead>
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
                            {doc.fileUrl ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <Paperclip className="size-3.5 text-primary" />
                                <a
                                  href={doc.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary hover:underline truncate max-w-[120px]"
                                >
                                  فایل پیوست
                                </a>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-6 text-destructive/70 hover:text-destructive"
                                  onClick={() => handleRemoveFile(doc._id)}
                                >
                                  <X className="size-3" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center">
                                <input
                                  type="file"
                                  className="hidden"
                                  id={`file-${doc._id}`}
                                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip,.txt,.csv"
                                  onChange={(e) => handleFileSelect(e, doc._id)}
                                />
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="gap-1 text-[11px] text-muted-foreground hover:text-primary"
                                  onClick={() => document.getElementById(`file-${doc._id}`)?.click()}
                                >
                                  <Upload className="size-3" />
                                  پیوست
                                </Button>
                              </div>
                            )}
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
                              {doc.fileUrl && (
                                <Button variant="outline" size="sm" className="gap-2" asChild>
                                  <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer">
                                    <Download className="size-4" />
                                    دانلود
                                  </a>
                                </Button>
                              )}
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
