import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "convex/react";
import { Loader2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function TestEmailRow() {
  const sendEmail = useAction(api.notifications.sendEmail);
  const [to, setTo] = useState("");
  const [sending, setSending] = useState(false);

  const handle = async () => {
    if (!to.trim()) return;
    setSending(true);
    try {
      await sendEmail({
        to: to.trim(),
        subject: "پیام آزمایشی باشگاه",
        html: `<div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f4f7ff; border-radius: 16px;"><h2 style="color: #4f46e5; margin-top: 0;">باشگاه Clubinex</h2><p>این یک ایمیل آزمایشی برای اطمینان از اتصال سرویس ایمیل است.</p></div>`,
      });
      toast.success("درخواست ارسال ایمیل ثبت شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex gap-2">
      <Input
        dir="ltr"
        type="email"
        placeholder="you@example.com"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        className="h-10 rounded-full"
      />
      <Button
        size="sm"
        variant="outline"
        className="h-10 shrink-0 rounded-full"
        onClick={handle}
        disabled={sending || !to.trim()}
      >
        {sending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Send className="size-4" />
        )}
        ارسال آزمایشی
      </Button>
    </div>
  );
}
