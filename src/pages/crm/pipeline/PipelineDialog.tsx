import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { Textarea } from "@/components/ui/textarea";
import { JalaliDatePicker } from "@/components/JalaliDatePicker";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import type { DealForm } from "./pipelineTypes";
import { STAGES } from "./pipelineTypes";

interface PipelineDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  editing: string | null;
  form: DealForm;
  setForm: (form: DealForm) => void;
  saving: boolean;
  handleSave: () => void;
  accounts: any[];
}

export function PipelineDialog({
  open,
  setOpen,
  editing,
  form,
  setForm,
  saving,
  handleSave,
  accounts,
}: PipelineDialogProps) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? "ویرایش فرصت فروش" : "فرصت فروش جدید"}
          </DialogTitle>
          <DialogDescription>
            اطلاعات فرصت و مرحله لوله فروش را وارد کنید.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>نام فرصت *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="مثلاً: قرارداد پشتیبانی سالانه"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>شرکت</Label>
              <Select
                value={form.accountId}
                onValueChange={(v) => setForm({ ...form, accountId: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون شرکت</SelectItem>
                  {accounts.map((a) => (
                    <SelectItem key={a._id} value={a._id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>مبلغ (تومان) *</Label>
              <Input
                dir="ltr"
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="12000000"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>مرحله</Label>
              <Select
                value={form.stage}
                onValueChange={(v) => setForm({ ...form, stage: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>تاریخ بسته شدن (شمسی)</Label>
              <div className="glass-soft rounded-xl p-2">
                <JalaliDatePicker
                  value={form.expectedClose ?? undefined}
                  onChange={(d) => setForm({ ...form, expectedClose: d })}
                />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>قدم بعدی</Label>
            <Input
              value={form.nextStep}
              onChange={(e) => setForm({ ...form, nextStep: e.target.value })}
              placeholder="مثلاً: ارسال قرارداد نهایی"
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
            disabled={saving || !form.name.trim()}
            className="w-full rounded-full"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {editing ? "ذخیره تغییرات" : "ثبت فرصت"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
