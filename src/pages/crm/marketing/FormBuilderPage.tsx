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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Copy,
  AppWindow,
  Edit2,
  Trash2,
  GripVertical,
  List,
} from "lucide-react";
import { Link } from "react-router";

export default function FormBuilderPage() {
  const forms = useQuery(api.marketing.listForms, {});
  const createForm = useMutation(api.marketing.createForm);
  const updateForm = useMutation(api.marketing.updateForm);
  const deleteForm = useMutation(api.marketing.deleteForm);

  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<any>(null);
  const [viewSubmissionsForm, setViewSubmissionsForm] = useState<any>(null);

  const submissions = useQuery(
    api.marketing.getFormSubmissions,
    viewSubmissionsForm ? { formId: viewSubmissionsForm._id } : "skip"
  );

  // State for Create/Edit
  const [formData, setFormData] = useState({
    id: undefined as any,
    title: "",
    description: "",
    createLead: false,
    fields: [
      {
        name: "name",
        label: "نام و نام خانوادگی",
        type: "text",
        required: true,
      },
      { name: "phone", label: "شماره تماس", type: "tel", required: true },
    ] as any[],
  });

  if (forms === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const handleAddField = () => {
    setFormData((prev) => ({
      ...prev,
      fields: [
        ...prev.fields,
        {
          name: `field_${Date.now()}`,
          label: "فیلد جدید",
          type: "text",
          required: false,
        },
      ],
    }));
  };

  const updateField = (index: number, key: string, value: any) => {
    const newFields = [...formData.fields];
    newFields[index] = { ...newFields[index], [key]: value };
    setFormData({ ...formData, fields: newFields });
  };

  const removeField = (index: number) => {
    const newFields = [...formData.fields];
    newFields.splice(index, 1);
    setFormData({ ...formData, fields: newFields });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    try {
      if (formData.id) {
        await updateForm({
          id: formData.id,
          title: formData.title,
          description: formData.description,
          createLead: formData.createLead,
          fields: formData.fields,
        });
        toast.success("فرم با موفقیت ویرایش شد");
      } else {
        await createForm({
          title: formData.title,
          description: formData.description,
          createLead: formData.createLead,
          fields: formData.fields,
        });
        toast.success("فرم جدید با موفقیت ایجاد شد");
      }
      handleClose();
    } catch {
      toast.error("خطا در ذخیره فرم");
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm) {
      try {
        await deleteForm({ id: deleteConfirm._id });
        toast.success("فرم با موفقیت حذف شد");
      } catch {
        toast.error("خطا در حذف فرم");
      } finally {
        setDeleteConfirm(null);
      }
    }
  };

  const handleEdit = (form: any) => {
    setFormData({
      id: form._id,
      title: form.title,
      description: form.description || "",
      createLead: form.createLead ?? false,
      fields: form.fields || [],
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({
      id: undefined,
      title: "",
      description: "",
      createLead: false,
      fields: [
        {
          name: "name",
          label: "نام و نام خانوادگی",
          type: "text",
          required: true,
        },
        { name: "phone", label: "شماره تماس", type: "tel", required: true },
      ],
    });
  };

  const copyLink = (slug: string) => {
    const url = `${window.location.origin}/f/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success("لینک فرم کپی شد");
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              فرم‌ساز (Form Builder)
            </h1>
            <p className="text-muted-foreground mt-1">
              ساخت فرم‌های لندینگ اختصاصی برای دریافت سرنخ و اطلاعات مشتریان
            </p>
          </div>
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
                فرم جدید
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle>
                  {formData.id ? "ویرایش فرم" : "ساخت فرم لندینگ جدید"}
                </DialogTitle>
                <DialogDescription>
                  فیلدهای فرم را به دلخواه خود مدیریت و شخصی‌سازی کنید.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>
                      عنوان فرم <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      required
                      value={formData.title}
                      placeholder="مثلا: ثبت نام مشاوره رایگان"
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>توضیحات (اختیاری)</Label>
                    <Input
                      value={formData.description}
                      placeholder="جهت دریافت مشاوره اطلاعات خود را وارد کنید..."
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <div className="flex items-center gap-2 bg-muted/30 p-3 rounded-lg border border-border/50 justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-sm font-medium">
                          ایجاد خودکار سرنخ (Lead)
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          با فعال‌سازی این گزینه، پس از ثبت فرم یک سرنخ فروش جدید در CRM ثبت می‌شود.
                        </p>
                      </div>
                      <Switch
                        checked={formData.createLead}
                        onCheckedChange={(val) =>
                          setFormData({ ...formData, createLead: val })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-semibold">
                      فیلدهای فرم
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddField}
                      className="gap-2"
                    >
                      <Plus className="size-4" />
                      افزودن فیلد
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {formData.fields.map((field, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-4 bg-muted/20 p-4 rounded-xl border border-border/60"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <GripVertical className="size-4 text-muted-foreground/50 cursor-grab active:cursor-grabbing" />
                            <span className="text-sm font-semibold">فیلد {idx + 1}</span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => removeField(idx)}
                          >
                            <Trash2 className="size-4 ml-1.5" />
                            حذف
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">
                              عنوان نمایشی
                            </Label>
                            <Input
                              value={field.label}
                              onChange={(e) =>
                                updateField(idx, "label", e.target.value)
                              }
                              placeholder="نام فیلد"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">
                              نام متغیر (انگلیسی)
                            </Label>
                            <Input
                              value={field.name}
                              dir="ltr"
                              className="text-left"
                              onChange={(e) =>
                                updateField(
                                  idx,
                                  "name",
                                  e.target.value.replace(/[^a-zA-Z0-9_]/g, ""),
                                )
                              }
                              placeholder="e.g. phone"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">
                              نوع فیلد
                            </Label>
                            <Select
                              value={field.type}
                              onValueChange={(val) =>
                                updateField(idx, "type", val)
                              }
                            >
                              <SelectTrigger dir="rtl">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent dir="rtl">
                                <SelectItem value="text">متن کوتاه</SelectItem>
                                <SelectItem value="email">ایمیل</SelectItem>
                                <SelectItem value="tel">
                                  موبایل / تلفن
                                </SelectItem>
                                <SelectItem value="textarea">
                                  متن طولانی
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="flex items-end">
                            <div className="flex items-center gap-2 bg-background border px-3 py-2.5 rounded-md w-full justify-between">
                              <Label htmlFor={`req-${idx}`} className="text-sm cursor-pointer font-medium flex-1">
                                فیلد اجباری است
                              </Label>
                              <Switch
                                id={`req-${idx}`}
                                checked={field.required}
                                onCheckedChange={(val) =>
                                  updateField(idx, "required", val)
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {formData.fields.length === 0 && (
                      <div className="text-center p-6 border border-dashed rounded-xl text-sm text-muted-foreground">
                        هیچ فیلدی تعریف نشده است.
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t flex items-center justify-end gap-3">
                  <Button type="button" variant="outline" onClick={handleClose} className="rounded-full">
                    انصراف
                  </Button>
                  <Button type="submit" className="rounded-full px-8">
                    {formData.id ? "ذخیره تغییرات" : "ایجاد فرم"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-0 shadow-sm overflow-hidden bg-white/50 dark:bg-white/5">
          <CardContent className="p-0">
            {forms.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center">
                <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <AppWindow className="size-8 text-primary" />
                </div>
                <h3 className="text-lg font-bold">هیچ فرمی یافت نشد</h3>
                <p className="text-sm text-muted-foreground mt-2 max-w-sm">
                  برای دریافت اطلاعات از مشتریان جدید، اولین فرم خود را بسازید.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-white/40 dark:bg-black/20">
                  <TableRow>
                    <TableHead>عنوان فرم</TableHead>
                    <TableHead>تعداد فیلدها</TableHead>
                    <TableHead>لینک اختصاصی</TableHead>
                    <TableHead>تاریخ ایجاد</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {forms.map((f: any) => (
                    <TableRow key={f._id}>
                      <TableCell className="font-medium">
                        {f.title}
                        {f.description && (
                          <div className="text-xs text-muted-foreground font-normal mt-0.5 truncate max-w-xs">
                            {f.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center justify-center bg-secondary text-secondary-foreground rounded-full px-2 py-0.5 text-xs font-semibold">
                          {f.fields?.length || 0} فیلد
                        </span>
                      </TableCell>
                      <TableCell
                        dir="ltr"
                        className="text-right font-mono text-xs text-muted-foreground"
                      >
                        /f/{f.slug}
                      </TableCell>
                      <TableCell dir="ltr" className="text-right text-sm">
                        {new Date(f.createdAt).toLocaleDateString("fa-IR")}
                      </TableCell>
                      <TableCell className="text-left space-x-2 space-x-reverse">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => copyLink(f.slug)}
                          className="size-8 rounded-full"
                          title="کپی لینک"
                        >
                          <Copy className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          asChild
                          title="مشاهده فرم"
                        >
                          <Link to={`/f/${f.slug}`} target="_blank">
                            <AppWindow className="size-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          onClick={() => setViewSubmissionsForm(f)}
                          title="نمایش پاسخ‌ها"
                        >
                          <List className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          onClick={() => handleEdit(f)}
                          title="ویرایش"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteConfirm(f)}
                          title="حذف"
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
            <AlertDialogTitle>حذف فرم لندینگ</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف فرم «{deleteConfirm?.title}» اطمینان دارید؟ لینک‌های
              منتشر شده برای این فرم از کار خواهند افتاد.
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

      {/* Submissions Dialog */}
      <Dialog
        open={!!viewSubmissionsForm}
        onOpenChange={(val) => !val && setViewSubmissionsForm(null)}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" dir="rtl">
          <DialogHeader>
            <DialogTitle>
              پاسخ‌های فرم: {viewSubmissionsForm?.title}
            </DialogTitle>
            <DialogDescription>
              لیست اطلاعات ثبت شده توسط کاربران برای این فرم
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto mt-4">
            {submissions === undefined ? (
              <div className="flex justify-center items-center h-32">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : submissions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 bg-muted/20 rounded-xl border border-dashed">
                <p className="text-muted-foreground text-sm">هنوز هیچ پاسخی برای این فرم ثبت نشده است.</p>
              </div>
            ) : (
              <div className="border rounded-xl overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>تاریخ ثبت</TableHead>
                      <TableHead>اطلاعات ثبت شده</TableHead>
                      <TableHead>وضعیت سرنخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissions.map((sub: any) => (
                      <TableRow key={sub._id}>
                        <TableCell className="whitespace-nowrap w-32" dir="ltr" align="right">
                          <div className="text-sm">
                            {new Date(sub.createdAt).toLocaleDateString("fa-IR")}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(sub.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1.5">
                            {Object.entries(sub.data || {}).map(([key, value]) => (
                              <div key={key} className="text-sm flex flex-col sm:flex-row sm:items-baseline gap-1">
                                <span className="font-semibold text-muted-foreground text-xs min-w-24">{key}:</span>
                                <span>{String(value)}</span>
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="w-32">
                          {sub.leadId ? (
                            <span className="inline-flex items-center justify-center bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 rounded-full px-2 py-0.5 text-xs font-semibold">
                              ایجاد شد
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">--</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
