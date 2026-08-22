/**
 * ماژول ChangePasswordDialog.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation } from "convex/react";
import { KeyRound, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function ChangePasswordDialog({
  open,
  onOpenChange,
  hasPassword,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasPassword: boolean;
}) {
  const changePassword = useMutation(api.users.changePassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (next.length < 8) {
      toast.error("رمز عبور جدید باید حداقل ۸ کاراکتر باشد");
      return;
    }
    if (next !== confirm) {
      toast.error("تکرار رمز عبور مطابقت ندارد");
      return;
    }
    setSaving(true);
    try {
      await changePassword({
        currentPassword: current,
        newPassword: next,
      });
      setCurrent("");
      setNext("");
      setConfirm("");
      onOpenChange(false);
      toast.success("رمز عبور تغییر کرد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در تغییر رمز عبور");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            تغییر رمز عبور
          </DialogTitle>
          <DialogDescription>
            رمز عبور حساب ایمیل خود را تغییر دهید. پس از تغییر، برای ورودهای
            بعدی از رمز جدید استفاده کنید.
          </DialogDescription>
        </DialogHeader>

        {!hasPassword ? (
          <p className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-800 dark:text-amber-200">
            این حساب با «ورود مهمان» یا کد یکبارمصرف ساخته شده و رمز عبوری
            ندارد. برای داشتن رمز، با ایمیل و رمز یک حساب جدید بسازید.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>رمز عبور فعلی</Label>
              <Input
                type="password"
                dir="ltr"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className="h-11 rounded-full text-start"
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-1.5">
              <Label>رمز عبور جدید (حداقل ۸ کاراکتر)</Label>
              <Input
                type="password"
                dir="ltr"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                className="h-11 rounded-full text-start"
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-1.5">
              <Label>تکرار رمز عبور جدید</Label>
              <Input
                type="password"
                dir="ltr"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="h-11 rounded-full text-start"
                placeholder="••••••••"
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={saving || !current || !next || !confirm}
              className="w-full rounded-full"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              ذخیره رمز عبور
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
