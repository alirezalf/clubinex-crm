import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { JalaliDateField } from "@/components/JalaliDateField";
import { Card, CardContent } from "@/components/ui/card";
import { dateToIso, isoToDate } from "@/lib/jalali";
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
import { Loader2, Plus, Edit2, Trash2, Repeat } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function SubscriptionsPage() {
  const subs = useQuery(api.finance.getSubscriptions, {});
  const users = useQuery(api.users.listUsers, {});
  const saveSub = useMutation(api.finance.saveSubscription);
  const deleteSub = useMutation(api.finance.deleteSubscription);

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    id: undefined as any,
    userId: "",
    planName: "",
    status: "active" as any,
    amount: "",
    interval: "monthly" as any,
    currentPeriodEnd: "", // will hold a YYYY-MM-DD for form input
  });

  if (subs === undefined || users === undefined) {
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
    if (
      !formData.userId ||
      !formData.planName ||
      !formData.amount ||
      !formData.currentPeriodEnd
    )
      return;

    try {
      await saveSub({
        id: formData.id,
        userId: formData.userId as any,
        planName: formData.planName,
        status: formData.status,
        amount: Number(formData.amount),
        interval: formData.interval,
        currentPeriodEnd: new Date(formData.currentPeriodEnd).getTime(),
      });
      toast.success(formData.id ? "اشتراک بروز شد" : "اشتراک جدید ثبت شد");
      handleClose();
    } catch (err) {
      toast.error("خطا در ثبت اشتراک");
    }
  };

  const handleDelete = async (id: any) => {
    if (confirm("آیا از حذف این اشتراک اطمینان دارید؟")) {
      try {
        await deleteSub({ id });
        toast.success("حذف شد");
      } catch {
        toast.error("خطا در حذف");
      }
    }
  };

  const handleEdit = (s: any) => {
    const d = new Date(s.currentPeriodEnd);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    setFormData({
      id: s._id,
      userId: s.userId,
      planName: s.planName,
      status: s.status,
      amount: String(s.amount),
      interval: s.interval,
      currentPeriodEnd: dateStr,
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({
      id: undefined,
      userId: "",
      planName: "",
      status: "active",
      amount: "",
      interval: "monthly",
      currentPeriodEnd: "",
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              اشتراک‌ها (Subscriptions)
            </h1>
            <p className="text-muted-foreground mt-1">
              مدیریت مشتریان دارای حق اشتراک دوره‌ای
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
              <Button className="gap-2">
                <Plus className="size-4" />
                ثبت اشتراک
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {formData.id ? "ویرایش اشتراک" : "ثبت اشتراک جدید"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>مشتری</Label>
                  <Select
                    value={formData.userId}
                    onValueChange={(val) =>
                      setFormData({ ...formData, userId: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب مشتری" />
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
                <div className="space-y-2">
                  <Label>نام طرح / پکیج</Label>
                  <Input
                    required
                    value={formData.planName}
                    onChange={(e) =>
                      setFormData({ ...formData, planName: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>مبلغ دوره‌ای (تومان)</Label>
                    <Input
                      type="number"
                      required
                      value={formData.amount}
                      onChange={(e) =>
                        setFormData({ ...formData, amount: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>دوره پرداخت</Label>
                    <Select
                      value={formData.interval}
                      onValueChange={(val) =>
                        setFormData({ ...formData, interval: val as any })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">ماهانه</SelectItem>
                        <SelectItem value="yearly">سالانه</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>تاریخ پایان دوره (شمسی)</Label>
                    <JalaliDateField
                      value={isoToDate(formData.currentPeriodEnd)}
                      onChange={(d) =>
                        setFormData({
                          ...formData,
                          currentPeriodEnd: dateToIso(d),
                        })
                      }
                      placeholder="انتخاب تاریخ پایان دوره"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>وضعیت</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(val) =>
                        setFormData({ ...formData, status: val as any })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">فعال</SelectItem>
                        <SelectItem value="past_due">
                          تاخیر در پرداخت
                        </SelectItem>
                        <SelectItem value="canceled">لغو شده</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  ثبت
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-0">
            {subs.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center text-muted-foreground">
                <Repeat className="size-12 mb-3 text-muted-foreground/50" />
                هیچ اشتراکی یافت نشد.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>مشتری</TableHead>
                    <TableHead>طرح</TableHead>
                    <TableHead>دوره</TableHead>
                    <TableHead>مبلغ (تومان)</TableHead>
                    <TableHead>وضعیت</TableHead>
                    <TableHead>پایان دوره</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subs.map((s: any) => (
                    <TableRow key={s._id}>
                      <TableCell className="font-medium">
                        {s.customerName}
                      </TableCell>
                      <TableCell>{s.planName}</TableCell>
                      <TableCell>
                        {s.interval === "monthly" ? "ماهانه" : "سالانه"}
                      </TableCell>
                      <TableCell>{s.amount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            s.status === "active"
                              ? "default"
                              : s.status === "past_due"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {s.status === "active"
                            ? "فعال"
                            : s.status === "past_due"
                              ? "بدهکار"
                              : "لغو شده"}
                        </Badge>
                      </TableCell>
                      <TableCell dir="ltr" className="text-right">
                        {new Date(s.currentPeriodEnd).toLocaleDateString(
                          "fa-IR",
                        )}
                      </TableCell>
                      <TableCell className="text-left space-x-2 space-x-reverse">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(s)}
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(s._id)}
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
    </AppShell>
  );
}
