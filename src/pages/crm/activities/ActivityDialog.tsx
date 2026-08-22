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
import type { ActivityForm } from "./activityTypes";
import { TYPES, STATUSES } from "./activityTypes";

interface ActivityDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  editing: string | null;
  form: ActivityForm;
  setForm: (form: ActivityForm) => void;
  saving: boolean;
  handleSave: () => void;
}

export function ActivityDialog({
  open,
  setOpen,
  editing,
  form,
  setForm,
  saving,
  handleSave,
}: ActivityDialogProps) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "ویرایش فعالیت" : "فعالیت جدید"}</DialogTitle>
          <DialogDescription>
            پیگیری فروش را با تاریخ و اولویت ثبت کنید.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <Button
                key={t.key}
                type="button"
                variant={form.type === t.key ? "default" : "outline"}
                className="rounded-full text-xs"
                onClick={() => setForm({ ...form, type: t.key as any })}
              >
                <t.icon className="size-3.5" />
                {t.label}
              </Button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label>موضوع *</Label>
            <Input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="مثلاً: پیگیری پیشنهاد"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  {STATUSES.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>اولویت</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm({ ...form, priority: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">کم</SelectItem>
                  <SelectItem value="normal">عادی</SelectItem>
                  <SelectItem value="high">بالا</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>تاریخ سررسید (شمسی)</Label>
              <div className="glass-soft rounded-xl p-2">
                <JalaliDatePicker
                  value={form.dueDate ?? undefined}
                  onChange={(d) => setForm({ ...form, dueDate: d })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>ساعت</Label>
              <Input
                dir="ltr"
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>توضیحات</Label>
            <Textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="min-h-20"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !form.subject.trim()}
            className="w-full rounded-full"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {editing ? "ذخیره تغییرات" : "ثبت فعالیت"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
