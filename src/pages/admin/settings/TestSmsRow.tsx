import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "convex/react";
import { Loader2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function TestSmsRow() {
  const sendSms = useAction(api.notifications.sendSms);
  const [to, setTo] = useState("");
  const [sending, setSending] = useState(false);

  const handle = async () => {
    if (!to.trim()) return;
    setSending(true);
    try {
      await sendSms({
        to: to.trim(),
        text: "این یک پیامک آزمایشی از باشگاه است.",
      });
      toast.success("درخواست ارسال پیامک ثبت شد");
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
        placeholder="09xxxxxxxxx"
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
