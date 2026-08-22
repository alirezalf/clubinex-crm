import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { JalaliDateField } from "@/components/JalaliDateField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dateToIso, isoToDate } from "@/lib/jalali";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import type { QuoteForm } from "./quoteTypes";
import { QUOTE_STATUSES } from "./quoteTypes";

interface QuoteDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  editing: string | null;
  form: QuoteForm;
  setForm: (form: QuoteForm) => void;
  saving: boolean;
  handleSave: () => void;
  accounts: any[];
  potentials: any[];
}

export function QuoteDialog({
  open,
  setOpen,
  editing,
  form,
  setForm,
  saving,
  handleSave,
  accounts,
  potentials,
}: QuoteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? "ویرایش پیشفاکتور" : "پیشفاکتور جدید"}
          </DialogTitle>
          <DialogDescription>
            جزئیات قیمتگذاری و مشتری را وارد کنید.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>عنوان *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>شرکت</Label>
              <Select
                value={form.accountId || "none"}
                onValueChange={(v) =>
                  setForm({ ...form, accountId: v === "none" ? "" : v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="انتخاب شرکت" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— بدون شرکت —</SelectItem>
                  {accounts.map((a) => (
                    <SelectItem key={a._id} value={a._id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>فرصت فروش</Label>
              <Select
                value={form.potentialId || "none"}
                onValueChange={(v) =>
                  setForm({ ...form, potentialId: v === "none" ? "" : v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="انتخاب فرصت" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— بدون فرصت —</SelectItem>
                  {potentials.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>مبلغ (تومان) *</Label>
              <Input
                dir="ltr"
                type="number"
                value={form.total}
                onChange={(e) => setForm({ ...form, total: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>وضعیت</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUOTE_STATUSES.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>اعتبار تا تاریخ</Label>
            <JalaliDateField
              value={isoToDate(form.validUntil)}
              onChange={(d) => setForm({ ...form, validUntil: dateToIso(d) })}
              placeholder="انتخاب تاریخ اعتبار"
            />
          </div>
          <div className="space-y-1.5">
            <Label>یادداشت</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-20"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !form.name.trim() || !form.total}
            className="w-full rounded-full"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {editing ? "ذخیره تغییرات" : "ثبت پیشفاکتور"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
