import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { relativeDay } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { LifeBuoy, Loader2, Send } from "lucide-react";
import { departmentCls, departmentLabel } from "@/lib/departments";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { TICKET_PRIORITY, TICKET_STATUS } from "../Admin";

export function TicketsTab() {
  const raw = useQuery(api.tickets.listAll);
  const tickets = raw ?? [];
  const setStatus = useMutation(api.tickets.setStatus);
  const reply = useMutation(api.tickets.reply);

  const [replyOpen, setReplyOpen] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [replying, setReplying] = useState(false);

  const handleReply = async () => {
    if (!replyOpen || !replyBody.trim()) return;
    setReplying(true);
    try {
      await reply({ ticketId: replyOpen as never, body: replyBody });
      setReplyBody("");
      setReplyOpen(null);
      toast.success("پاسخ ثبت شد و به عضو اطلاع داده می‌شود");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال پاسخ");
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="space-y-3">
      {raw === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : tickets.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هنوز تیکتی ثبت نشده است.
        </p>
      ) : (
        tickets.map((t) => (
          <div
            key={t._id}
            className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{t.subject}</p>
                <Badge className={departmentCls(t.department)}>
                  {departmentLabel(t.department)}
                </Badge>
                <Badge className={TICKET_PRIORITY[t.priority]?.className}>
                  {TICKET_PRIORITY[t.priority]?.label}
                </Badge>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                {t.body}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {t.authorName} · {relativeDay(t.createdAt)} · {t.replyCount}{" "}
                پاسخ
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={t.status}
                onValueChange={async (v) => {
                  await setStatus({
                    ticketId: t._id as never,
                    status: v as never,
                  });
                  toast.success("وضعیت تیکت تغییر کرد");
                }}
              >
                <SelectTrigger className="h-9 w-40 rounded-full border-0 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TICKET_STATUS).map(([k, s]) => (
                    <SelectItem key={k} value={k}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full text-xs"
                onClick={() => setReplyOpen(t._id)}
              >
                <Send className="size-3.5" />
                پاسخ
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-8 rounded-full"
                asChild
              >
                <Link to={`/admin/user/${t.userId}`} title="پرونده مشتری">
                  <LifeBuoy className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        ))
      )}

      <Dialog
        open={replyOpen !== null}
        onOpenChange={(o) => !o && setReplyOpen(null)}
      >
        <DialogContent className="glass sm:max-w-md">
          <DialogHeader>
            <DialogTitle>پاسخ به تیکت</DialogTitle>
            <DialogDescription>
              پاسخ شما با ایمیل و پیامک به عضو اطلاع داده می‌شود.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="متن پاسخ…"
            className="min-h-28"
          />
          <Button
            onClick={handleReply}
            disabled={replying || !replyBody.trim()}
            className="w-full rounded-full"
          >
            {replying && <Loader2 className="size-4 animate-spin" />}
            ارسال پاسخ
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
