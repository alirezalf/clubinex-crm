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
import { Loader2, Plus, Edit2, Trash2, ClockAlert, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const TEMPLATES = [
  {
    name: "رسیدگی تیکت‌های فوری",
    department: "all",
    priority: "urgent",
    resolveWithinHours: "2",
    active: true,
  },
  {
    name: "تیکت‌های مالی و صورت‌حساب",
    department: "finance",
    priority: "all",
    resolveWithinHours: "48",
    active: true,
  },
  {
    name: "پشتیبانی فنی عادی",
    department: "technical",
    priority: "normal",
    resolveWithinHours: "24",
    active: true,
  },
];

export default function SlaPoliciesPage() {
  const policies = useQuery(api.advancedService.getPolicies, {});
  const savePolicy = useMutation(api.advancedService.savePolicy);
  const deletePolicy = useMutation(api.advancedService.deletePolicy);

  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<any>(null);
  const [formData, setFormData] = useState({
    id: undefined as any,
    name: "",
    department: "all",
    priority: "all",
    resolveWithinHours: "24",
    active: true,
  });

  if (policies === undefined) {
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
    if (!formData.name || !formData.resolveWithinHours) return;

    try {
      await savePolicy({
        id: formData.id,
        name: formData.name,
        department: formData.department,
        priority: formData.priority,
        resolveWithinHours: Number(formData.resolveWithinHours),
        active: formData.active,
      });
      toast.success(formData.id ? "قانون بروز شد" : "قانون SLA جدید ثبت شد");
      handleClose();
    } catch (err) {
      toast.error("خطا در ثبت قانون");
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm) {
      try {
        await deletePolicy({ id: deleteConfirm._id });
        toast.success("قانون SLA با موفقیت حذف شد");
      } catch {
        toast.error("خطا در حذف");
      } finally {
        setDeleteConfirm(null);
      }
    }
  };

  const handleEdit = (p: any) => {
    setFormData({
      id: p._id,
      name: p.name,
      department: p.department,
      priority: p.priority,
      resolveWithinHours: String(p.resolveWithinHours),
      active: p.active,
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({
      id: undefined,
      name: "",
      department: "all",
      priority: "all",
      resolveWithinHours: "24",
      active: true,
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              توافق‌نامه سطح خدمات (SLA)
            </h1>
            <p className="text-muted-foreground mt-1">
              تعیین قوانین مهلت پاسخ‌گویی به تیکت‌ها بر اساس دپارتمان و اولویت.
              اگر تیکتی در مهلت تعیین‌شده پاسخ داده نشود، نقض SLA محسوب می‌شود.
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
                قانون جدید
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {formData.id ? "ویرایش قانون" : "ثبت قانون SLA جدید"}
                </DialogTitle>
                <DialogDescription>
                  تعیین کنید هر نوع تیکت نهایتاً در چه مدت زمانی باید توسط تیم
                  پشتیبانی پاسخ داده شود.
                </DialogDescription>
              </DialogHeader>

              {!formData.id && (
                <div className="mb-2 p-3 rounded-2xl bg-primary/5 border border-primary/10">
                  <p className="text-xs font-semibold text-primary mb-2">
                    قالب‌های آماده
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
                        {tpl.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>
                    نام قانون <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    required
                    value={formData.name}
                    placeholder="مثلا: پاسخگویی به شکایات در ۲۴ ساعت"
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>دپارتمان اعمال</Label>
                    <Select
                      value={formData.department}
                      onValueChange={(val) =>
                        setFormData({ ...formData, department: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">همه دپارتمان‌ها</SelectItem>
                        <SelectItem value="support">پشتیبانی عمومی</SelectItem>
                        <SelectItem value="technical">فنی</SelectItem>
                        <SelectItem value="sales">فروش</SelectItem>
                        <SelectItem value="finance">مالی</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>اولویت تیکت</Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(val) =>
                        setFormData({ ...formData, priority: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">همه اولویت‌ها</SelectItem>
                        <SelectItem value="urgent">فوری</SelectItem>
                        <SelectItem value="high">بالا</SelectItem>
                        <SelectItem value="normal">متوسط</SelectItem>
                        <SelectItem value="low">پایین</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>
                    حداکثر زمان مجاز (به ساعت){" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="number"
                    required
                    dir="ltr"
                    className="text-left"
                    value={formData.resolveWithinHours}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        resolveWithinHours: e.target.value,
                      })
                    }
                  />
                  <p className="text-[11px] text-muted-foreground">
                    تیکت‌هایی که پس از این زمان در انتظار باقی بمانند، با برچسب
                    نقض SLA به مدیران هشدار داده می‌شوند.
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-xl border p-3">
                  <div className="space-y-0.5">
                    <Label className="text-sm">وضعیت قانون</Label>
                    <p className="text-xs text-muted-foreground">
                      فعال یا غیرفعال کردن موقت اعمال این قانون.
                    </p>
                  </div>
                  <Switch
                    checked={formData.active}
                    onCheckedChange={(val) =>
                      setFormData({ ...formData, active: val })
                    }
                  />
                </div>
                <Button type="submit" className="w-full rounded-full">
                  ذخیره قانون
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-0 shadow-sm overflow-hidden bg-white/50 dark:bg-white/5">
          <CardContent className="p-0">
            {policies.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center">
                <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <ClockAlert className="size-8 text-primary" />
                </div>
                <h3 className="text-lg font-bold">
                  هیچ قانون SLA ثبت نشده است
                </h3>
                <p className="text-sm text-muted-foreground mt-2 max-w-sm">
                  قوانین سطح خدمات به شما کمک می‌کنند زمان پاسخگویی به مشتریان
                  را تضمین کرده و رضایت آن‌ها را افزایش دهید.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-white/40 dark:bg-black/20">
                  <TableRow>
                    <TableHead>نام قانون</TableHead>
                    <TableHead>دپارتمان</TableHead>
                    <TableHead>اولویت</TableHead>
                    <TableHead>زمان مجاز</TableHead>
                    <TableHead>وضعیت</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {policies.map((p: any) => (
                    <TableRow
                      key={p._id}
                      className={!p.active ? "opacity-60" : ""}
                    >
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>
                        {p.department === "all" ? "همه" : p.department}
                      </TableCell>
                      <TableCell>
                        {p.priority === "all" ? "همه" : p.priority}
                      </TableCell>
                      <TableCell
                        dir="ltr"
                        className="text-right font-semibold text-primary"
                      >
                        {p.resolveWithinHours} hr
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.active ? "default" : "secondary"}>
                          {p.active ? "فعال" : "غیرفعال"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-left space-x-2 space-x-reverse">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full"
                          onClick={() => handleEdit(p)}
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-full text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteConfirm(p)}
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
            <AlertDialogTitle>حذف قانون SLA</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف قانون «{deleteConfirm?.name}» اطمینان دارید؟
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
