import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription as DialogDesc,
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
import { toast } from "sonner";
import { Loader2, Plus, Target, Trash2, Info } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function QuotasPage() {
  const goals = useQuery(api.advancedSales.getGoals, {});
  const users = useQuery(api.users.listUsers, {});
  const saveGoal = useMutation(api.advancedSales.saveGoal);
  const deleteGoal = useMutation(api.advancedSales.deleteGoal);

  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<any>(null);
  const [formData, setFormData] = useState({
    userId: "",
    period: "2026-Q3",
    targetAmount: "",
  });

  if (goals === undefined || users === undefined) {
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
    if (!formData.userId || !formData.targetAmount) return;

    try {
      await saveGoal({
        userId: formData.userId as any,
        period: formData.period,
        targetAmount: Number(formData.targetAmount),
      });
      toast.success("هدف با موفقیت ثبت شد");
      setOpen(false);
      setFormData({ userId: "", period: "2026-Q3", targetAmount: "" });
    } catch (err) {
      toast.error("خطا در ثبت هدف");
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm) {
      try {
        await deleteGoal({ id: deleteConfirm._id });
        toast.success("هدف با موفقیت حذف شد");
      } catch {
        toast.error("خطا در حذف هدف");
      } finally {
        setDeleteConfirm(null);
      }
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              هدف‌گذاری فروش (Quotas & Goals)
            </h1>
            <p className="text-muted-foreground mt-1">
              تعیین هدف فروش برای کارمندان و مشاهده میزان پیشرفت
            </p>
          </div>
          <Dialog
            open={open}
            onOpenChange={(val) => {
              if (!val) setOpen(false);
              else setOpen(true);
            }}
          >
            <DialogTrigger asChild>
              <Button className="gap-2 rounded-full">
                <Plus className="size-4" />
                تعریف هدف جدید
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>تعریف هدف فروش</DialogTitle>
                <DialogDesc>
                  میزان ریالی هدفی که کارمند فروش باید در یک بازه زمانی خاص محقق
                  کند را وارد نمایید.
                </DialogDesc>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>کارمند (مسئول فروش)</Label>
                  <Select
                    value={formData.userId}
                    onValueChange={(val) =>
                      setFormData({ ...formData, userId: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب کارمند" />
                    </SelectTrigger>
                    <SelectContent>
                      {users &&
                        users.map((u: any) => (
                          <SelectItem key={u._id} value={u._id}>
                            {u.name || u.email}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>دوره (مثلا 2026-Q3)</Label>
                    <Input
                      required
                      dir="ltr"
                      className="text-left font-mono"
                      value={formData.period}
                      onChange={(e) =>
                        setFormData({ ...formData, period: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>مبلغ هدف (تومان)</Label>
                    <Input
                      type="number"
                      required
                      dir="ltr"
                      className="text-left font-mono"
                      value={formData.targetAmount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          targetAmount: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full rounded-full mt-2">
                  ثبت هدف
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-sm text-primary flex items-start gap-3">
          <Info className="size-5 shrink-0 mt-0.5" />
          <div>
            <strong>نحوه پیشرفت اهداف:</strong> مبلغ محقق شده (Achieved Amount)
            بر اساس فرصت‌های فروش (Deals/Quotes) که توسط این کارمند ایجاد شده و
            به وضعیت <strong>«موفق»</strong> تغییر می‌یابند، به صورت خودکار
            محاسبه و به پیشرفت این نوار اضافه می‌شود.
          </div>
        </div>

        <Card className="border-0 shadow-sm bg-white/50 dark:bg-white/5">
          <CardHeader>
            <CardTitle>اهداف تعریف شده</CardTitle>
            <CardDescription>
              پیگیری پیشرفت کارمندان فروش نسبت به اهداف
            </CardDescription>
          </CardHeader>
          <CardContent>
            {goals.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center text-muted-foreground">
                <Target className="size-12 mb-3 text-muted-foreground/50" />
                هیچ هدف فروشی تعریف نشده است.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {goals.map((g: any) => {
                  const achieved = g.achievedAmount || 0;
                  const progress = Math.min(
                    100,
                    Math.round((achieved / g.targetAmount) * 100),
                  );

                  return (
                    <Card
                      key={g._id}
                      className="border bg-white dark:bg-slate-900 relative overflow-hidden group"
                    >
                      <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-full"
                          onClick={() => setDeleteConfirm(g)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">{g.userName}</CardTitle>
                        <CardDescription>
                          دوره:{" "}
                          <span dir="ltr" className="font-mono">
                            {g.period}
                          </span>
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="mt-2 space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">هدف:</span>
                            <span className="font-medium">
                              {g.targetAmount.toLocaleString()} تومان
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              محقق شده:
                            </span>
                            <span className="font-medium text-emerald-600 dark:text-emerald-400">
                              {achieved.toLocaleString()} تومان
                            </span>
                          </div>
                          <div className="space-y-1.5 pt-2">
                            <div className="flex justify-between text-xs mb-1 font-semibold">
                              <span>پیشرفت</span>
                              <span>{progress}%</span>
                            </div>
                            <Progress value={progress} className="h-2" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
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
            <AlertDialogTitle>حذف هدف فروش</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف این هدف فروش برای «{deleteConfirm?.userName}» اطمینان
              دارید؟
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
