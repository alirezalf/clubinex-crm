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
  DialogTrigger,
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Edit2,
  Trash2,
  BookOpen,
  ExternalLink,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router";

const TEMPLATES = [
  {
    title: "راهنمای بازیابی رمز عبور",
    slug: "password-reset",
    category: "حساب کاربری",
    content:
      "مراحل بازیابی رمز عبور:\n۱. به صفحه ورود بروید.\n۲. روی «فراموشی رمز عبور» کلیک کنید.\n۳. ایمیل خود را وارد کرده و لینک بازیابی را دریافت کنید.",
  },
  {
    title: "نحوه ثبت سفارش جدید",
    slug: "how-to-order",
    category: "آموزش",
    content:
      "برای ثبت سفارش:\nابتدا وارد حساب کاربری خود شوید.\nمحصول مورد نظر را به سبد خرید اضافه کنید و سپس مراحل پرداخت را تکمیل نمایید.",
  },
  {
    title: "قوانین بازگشت وجه",
    slug: "refund-policy",
    category: "قوانین",
    content:
      "طبق قوانین سایت، در صورت انصراف از خرید تا ۷ روز می‌توانید درخواست بازگشت وجه خود را ثبت کنید. وجه به همان حسابی که خرید با آن انجام شده برگشت داده خواهد شد.",
  },
];

export default function KnowledgeBaseAdminPage() {
  const articles = useQuery(api.advancedService.getArticles, {
    adminView: true,
  });
  const saveArticle = useMutation(api.advancedService.saveArticle);
  const deleteArticle = useMutation(api.advancedService.deleteArticle);

  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<any>(null);
  const [formData, setFormData] = useState({
    id: undefined as any,
    title: "",
    slug: "",
    content: "",
    category: "",
    isPublished: true,
  });

  if (articles === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const applyTemplate = (tpl: any) => {
    setFormData({ ...formData, ...tpl });
    toast.info("قالب اعمال شد، می‌توانید آن را ویرایش کنید.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.slug || !formData.content) return;

    try {
      await saveArticle({
        id: formData.id,
        title: formData.title,
        slug: formData.slug,
        content: formData.content,
        category: formData.category,
        isPublished: formData.isPublished,
      });
      toast.success(formData.id ? "مقاله بروز شد" : "مقاله جدید ایجاد شد");
      handleClose();
    } catch (err) {
      toast.error("خطا در ثبت مقاله (اسلاگ باید یکتا باشد)");
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm) {
      try {
        await deleteArticle({ id: deleteConfirm._id });
        toast.success("مقاله با موفقیت حذف شد");
      } catch {
        toast.error("خطا در حذف");
      } finally {
        setDeleteConfirm(null);
      }
    }
  };

  const handleEdit = (article: any) => {
    setFormData({
      id: article._id,
      title: article.title,
      slug: article.slug,
      content: article.content,
      category: article.category,
      isPublished: article.isPublished,
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({
      id: undefined,
      title: "",
      slug: "",
      content: "",
      category: "",
      isPublished: true,
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              پایگاه دانش (Knowledge Base)
            </h1>
            <p className="text-muted-foreground mt-1">
              مدیریت مقالات آموزشی برای مشتریان جهت کاهش حجم سوالات پشتیبانی
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="gap-2 rounded-full" asChild>
              <Link to="/help" target="_blank">
                <ExternalLink className="size-4" />
                مشاهده پورتال مشتریان
              </Link>
            </Button>
            <Dialog
              open={open}
              onOpenChange={(val) => {
                if (!val) handleClose();
                else setOpen(true);
              }}
            >
              <DialogTrigger asChild>
                <Button className="gap-2 rounded-full">
                  <Plus className="size-4" />
                  مقاله جدید
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {formData.id ? "ویرایش مقاله" : "ثبت مقاله جدید"}
                  </DialogTitle>
                  <DialogDescription>
                    مقاله آموزشی برای نمایش در پورتال مشتریان تهیه کنید.
                  </DialogDescription>
                </DialogHeader>

                {!formData.id && (
                  <div className="mb-2 p-3 rounded-2xl bg-primary/5 border border-primary/10">
                    <p className="text-xs font-semibold text-primary mb-2">
                      قالب‌های آماده برای شروع
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {TEMPLATES.map((tpl, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="cursor-pointer hover:bg-primary hover:text-primary-foreground py-1 text-[10px]"
                          onClick={() => applyTemplate(tpl)}
                        >
                          <Zap className="size-3 me-1" />
                          {tpl.title}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>
                        عنوان مقاله <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        required
                        value={formData.title}
                        placeholder="مثلا: چگونه رمز عبور را تغییر دهم؟"
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>
                        شناسه آدرس (Slug){" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        required
                        dir="ltr"
                        className="text-left font-mono"
                        placeholder="e.g. how-to-reset-password"
                        value={formData.slug}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            slug: e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9-]/g, "-"),
                          })
                        }
                      />
                      <p className="text-[10px] text-muted-foreground">
                        آدرس یکتای انگلیسی برای دسترسی به این مقاله (بدون فاصله)
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>دسته‌بندی (اختیاری)</Label>
                    <Input
                      placeholder="مثلا: حساب کاربری"
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      محتوای مقاله <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      required
                      rows={12}
                      placeholder="متن آموزش یا توضیحات خود را اینجا بنویسید..."
                      value={formData.content}
                      onChange={(e) =>
                        setFormData({ ...formData, content: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border p-3">
                    <div className="space-y-0.5">
                      <Label className="text-sm">وضعیت انتشار</Label>
                      <p className="text-xs text-muted-foreground">
                        آیا این مقاله در پورتال عمومی قابل مشاهده باشد؟
                      </p>
                    </div>
                    <Switch
                      checked={formData.isPublished}
                      onCheckedChange={(val) =>
                        setFormData({ ...formData, isPublished: val })
                      }
                    />
                  </div>
                  <Button type="submit" className="w-full rounded-full">
                    ذخیره مقاله
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-sm text-primary flex items-start gap-3">
          <BookOpen className="size-5 shrink-0 mt-0.5" />
          <div>
            <strong>پورتال مشتریان چیست؟</strong> پورتال مشتریان صفحه‌ای عمومی
            (به آدرس{" "}
            <code className="bg-white/50 px-1 rounded dark:bg-black/20">
              /help
            </code>
            ) است که مشتریان می‌توانند آموزش‌ها، قوانین و سوالات متداول را
            مطالعه کنند. ایجاد یک پایگاه دانش قوی باعث می‌شود سوالات تکراری که
            به تیم پشتیبانی ارسال می‌شوند به شدت کاهش یابد.
          </div>
        </div>

        <Card className="border-0 shadow-sm overflow-hidden bg-white/50 dark:bg-white/5">
          <CardContent className="p-0">
            {articles.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center">
                <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <BookOpen className="size-8 text-primary" />
                </div>
                <h3 className="text-lg font-bold">هیچ مقاله‌ای ثبت نشده است</h3>
                <p className="text-sm text-muted-foreground mt-2 max-w-sm">
                  برای شروع پشتیبانی خودکار مشتریان، اولین آموزش یا راهنمای خود
                  را ایجاد کنید.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-white/40 dark:bg-black/20">
                  <TableRow>
                    <TableHead>عنوان</TableHead>
                    <TableHead>شناسه (Slug)</TableHead>
                    <TableHead>دسته‌بندی</TableHead>
                    <TableHead>تعداد بازدید</TableHead>
                    <TableHead>وضعیت</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {articles.map((a: any) => (
                    <TableRow
                      key={a._id}
                      className={!a.isPublished ? "opacity-60" : ""}
                    >
                      <TableCell className="font-medium">{a.title}</TableCell>
                      <TableCell
                        dir="ltr"
                        className="text-right text-muted-foreground font-mono text-xs"
                      >
                        {a.slug}
                      </TableCell>
                      <TableCell>{a.category || "-"}</TableCell>
                      <TableCell>{a.views}</TableCell>
                      <TableCell>
                        <Badge
                          variant={a.isPublished ? "default" : "secondary"}
                        >
                          {a.isPublished ? "منتشر شده" : "پیشنویس"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-left space-x-2 space-x-reverse">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          onClick={() => handleEdit(a)}
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteConfirm(a)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Dialog */}
      <AlertDialog
        open={!!deleteConfirm}
        onOpenChange={(open) => !open && setDeleteConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف مقاله</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف مقاله «{deleteConfirm?.title}» اطمینان دارید؟ این
              عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              بله، حذف شود
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
