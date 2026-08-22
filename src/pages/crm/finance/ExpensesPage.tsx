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
import { Loader2, Plus, Edit2, Trash2, Receipt } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function ExpensesPage() {
  const expenses = useQuery(api.finance.getExpenses, {});
  const saveExpense = useMutation(api.finance.saveExpense);
  const deleteExpense = useMutation(api.finance.deleteExpense);

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    id: undefined as any,
    title: "",
    amount: "",
    category: "office",
    date: new Date().toISOString().substring(0, 10),
    notes: "",
  });

  if (expenses === undefined) {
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
    if (!formData.title || !formData.amount || !formData.date) return;

    try {
      await saveExpense({
        id: formData.id,
        title: formData.title,
        amount: Number(formData.amount),
        category: formData.category,
        date: formData.date,
        notes: formData.notes,
      });
      toast.success(formData.id ? "هزینه بروز شد" : "هزینه ثبت شد");
      handleClose();
    } catch (err) {
      toast.error("خطا در ثبت هزینه");
    }
  };

  const handleDelete = async (id: any) => {
    if (confirm("آیا از حذف این هزینه اطمینان دارید؟")) {
      try {
        await deleteExpense({ id });
        toast.success("حذف شد");
      } catch {
        toast.error("خطا در حذف");
      }
    }
  };

  const handleEdit = (exp: any) => {
    setFormData({
      id: exp._id,
      title: exp.title,
      amount: String(exp.amount),
      category: exp.category,
      date: exp.date,
      notes: exp.notes || "",
    });
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({
      id: undefined,
      title: "",
      amount: "",
      category: "office",
      date: new Date().toISOString().substring(0, 10),
      notes: "",
    });
  };

  const getCategoryLabel = (cat: string) => {
    const map: Record<string, string> = {
      office: "دفتر و تجهیزات",
      marketing: "بازاریابی و تبلیغات",
      travel: "سفر و ماموریت",
      software: "نرم‌افزار و سرور",
      other: "سایر",
    };
    return map[cat] || cat;
  };

  const totalExpenses = expenses.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
  const categories: Record<string, number> = {};
  for (const e of expenses) {
    categories[e.category] = (categories[e.category] || 0) + e.amount;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">فروش و مالی</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              هزینه‌ها
            </h1>
            <p className="text-muted-foreground mt-1">
              مدیریت و ردیابی هزینه‌های جاری شرکت شامل دفتر، بازاریابی، سفر و نرم‌افزار.
              هزینه‌ها در گزارش سود و زیان و پیش‌بینی مالی لحاظ می‌شوند.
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
                ثبت هزینه
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {formData.id ? "ویرایش هزینه" : "ثبت هزینه جدید"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>عنوان هزینه</Label>
                  <Input
                    required
                    value={formData.title}
                    placeholder="خرید لوازم تحریر، شارژ اینترنت و ..."
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>مبلغ (تومان)</Label>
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
                    <Label>دسته‌بندی</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(val) =>
                        setFormData({ ...formData, category: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="office">دفتر و تجهیزات</SelectItem>
                        <SelectItem value="marketing">
                          بازاریابی و تبلیغات
                        </SelectItem>
                        <SelectItem value="travel">سفر و ماموریت</SelectItem>
                        <SelectItem value="software">
                          نرم‌افزار و سرور
                        </SelectItem>
                        <SelectItem value="other">سایر</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>تاریخ (شمسی)</Label>
                  <JalaliDateField
                    value={isoToDate(formData.date)}
                    onChange={(d) =>
                      setFormData({ ...formData, date: dateToIso(d) })
                    }
                    placeholder="انتخاب تاریخ هزینه"
                  />
                </div>
                <div className="space-y-2">
                  <Label>توضیحات تکمیلی</Label>
                  <Input
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                  />
                </div>
                <Button type="submit" className="w-full">
                  ثبت
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Summary */}
        {expenses.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600">
                  <Receipt className="size-5" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">کل هزینه‌ها</div>
                  <div className="text-lg font-bold">{totalExpenses.toLocaleString()} تومان</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Receipt className="size-5" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">تعداد ثبت‌ها</div>
                  <div className="text-lg font-bold">{expenses.length}</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="mb-1 text-xs text-muted-foreground">پرتکرارترین دسته</div>
                <div className="text-lg font-bold">
                  {Object.entries(categories)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 1)
                    .map(([cat]) => getCategoryLabel(cat))
                    .join('') || '—'}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Guide */}
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm">
          <p className="font-bold text-primary">📌 راهنمای ثبت هزینه‌ها</p>
          <p className="mt-1 text-muted-foreground">
            هزینه‌های خرد شرکت را در این بخش ثبت کنید: لوازم تحریر و دفتر (دفتر و تجهیزات)،
            هزینه‌های تبلیغات و بازاریابی، سفرهای کاری و ماموریت، اشتراک نرم‌افزار و سرور،
            و سایر هزینه‌ها. هر هزینه شامل عنوان، مبلغ، دسته‌بندی، تاریخ شمسی و توضیحات است.
            این اطلاعات در گزارش‌های مالی، پیش‌بینی سود و زیان و صفحه حسابداری نمایش داده می‌شود.
          </p>
        </div>

        <Card>
          <CardContent className="p-0">
            {expenses.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center text-muted-foreground">
                <Receipt className="size-12 mb-3 text-muted-foreground/50" />
                هیچ هزینه‌ای ثبت نشده است.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center">تاریخ</TableHead>
                    <TableHead className="text-center">عنوان</TableHead>
                    <TableHead className="text-center">دسته‌بندی</TableHead>
                    <TableHead className="text-center">مبلغ (تومان)</TableHead>
                    <TableHead className="text-center">ثبت کننده</TableHead>
                    <TableHead className="text-center">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((exp: any) => (
                    <TableRow key={exp._id} className="text-center">
                      <TableCell
                        dir="ltr"
                        className="text-right whitespace-nowrap text-muted-foreground"
                      >
                        {exp.date}
                      </TableCell>
                      <TableCell className="font-medium">{exp.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {getCategoryLabel(exp.category)}
                        </Badge>
                      </TableCell>
                      <TableCell>{exp.amount.toLocaleString()}</TableCell>
                      <TableCell>{exp.recordedByName}</TableCell>
                      <TableCell className="text-left space-x-2 space-x-reverse">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(exp)}
                        >
                          <Edit2 className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(exp._id)}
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
