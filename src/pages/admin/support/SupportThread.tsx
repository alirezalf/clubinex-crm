import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { departmentCls, departmentLabel } from "@/lib/departments";
import { relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  CheckCheck,
  Loader2,
  Mail,
  Paperclip,
  Phone,
  Send,
  Smile,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { STATUS_LABEL } from "../SupportQueue";
import { Id } from "@/convex/_generated/dataModel";
import TextareaAutosize from "react-textarea-autosize";

export function SupportThread({
  conversationId,
  customerName,
  customerEmail,
  customerPhone,
  customerId,
  department,
  status,
  assigneeName,
  onClose,
}: {
  conversationId: Id<"supportConversations">;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  customerId: string;
  department: string;
  status: string;
  assigneeName?: string | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const claim = useMutation(api.support.claim);
  const sendAdmin = useMutation(api.support.sendAdmin);
  const close = useMutation(api.support.close);

  const messages = useQuery(api.support.messages, { conversationId });
  const thread = messages?.msgs ?? [];
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread.length]);

  useEffect(() => {
    if (status === "open") {
      claim({ conversationId });
    }
  }, [status, claim, conversationId]);

  const handleSend = async () => {
    if (!draft.trim()) return;
    setSending(true);
    try {
      await sendAdmin({ conversationId, body: draft });
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال");
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    toast(`گفتگو با «${customerName}» بسته شود؟`, {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await close({ conversationId });
            toast.success("گفتگو بسته شد");
            onClose();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  return (
    <div className="flex h-[600px] w-full flex-col overflow-hidden rounded-2xl border border-white/60 bg-[#F8FAFC] shadow-sm dark:border-white/10 dark:bg-[#0B1120]">
      {/* Header */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/70 px-5 py-3 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center gap-3.5">
          <div className="relative flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-lg font-bold text-primary shadow-inner dark:from-primary/30 dark:to-primary/10">
            {customerName[0] ?? "؟"}
            <span className="absolute -bottom-1 -right-1 flex size-3.5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {customerName}
              </p>
              <Badge
                variant="outline"
                className={cn(
                  "border-transparent text-[10px] font-medium",
                  departmentCls(department),
                )}
              >
                {departmentLabel(department)}
              </Badge>
              <Badge variant="secondary" className="text-[10px] font-medium">
                {STATUS_LABEL[status] ?? status}
              </Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] text-muted-foreground font-medium">
              {customerPhone && (
                <span className="flex items-center gap-1">
                  <Phone className="size-3" />
                  <span dir="ltr">{customerPhone}</span>
                </span>
              )}
              {customerEmail && (
                <span className="flex items-center gap-1">
                  <Mail className="size-3" />
                  <span dir="ltr">{customerEmail}</span>
                </span>
              )}
              {assigneeName && (
                <span className="flex items-center gap-1 text-primary/80">
                  <UserRound className="size-3" />
                  پاسخگو: {assigneeName}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-full border-white/60 bg-white/50 text-xs shadow-sm hover:bg-white/80 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            asChild
          >
            <Link to={`/admin/user/${customerId}`}>
              <UserRound className="size-3.5" />
              پرونده
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 rounded-full text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={handleClose}
          >
            <CheckCheck className="size-3.5" />
            بستن تیکت
          </Button>
        </div>
      </div>

      {/* Chat Area */}
      <div
        className="relative flex-1 overflow-y-auto p-5"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        <div className="flex flex-col justify-end min-h-full space-y-4">
          {thread.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground opacity-70">
              <div className="mb-3 rounded-full bg-slate-200/50 p-4 dark:bg-slate-800/50">
                <CheckCheck className="size-8" />
              </div>
              <p className="text-sm font-medium">
                هیچ پیامی رد و بدل نشده است.
              </p>
              <p className="text-xs">شما می‌توانید اولین پیام را ارسال کنید.</p>
            </div>
          ) : (
            thread.map((m, i) => {
              const mine = !m.fromCustomer; // Admin is "mine" in this context
              const showAvatar =
                i === thread.length - 1 ||
                thread[i + 1]?.fromCustomer !== m.fromCustomer;

              return (
                <div
                  key={m._id}
                  className={cn(
                    "flex w-full items-end gap-2",
                    mine ? "justify-end" : "justify-start",
                  )}
                >
                  {/* Customer Avatar */}
                  {!mine && showAvatar ? (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {customerName[0]}
                    </div>
                  ) : !mine ? (
                    <div className="w-7 shrink-0" />
                  ) : null}

                  {/* Message Bubble */}
                  <div
                    className={cn(
                      "relative flex max-w-[75%] flex-col gap-1 px-4 py-2.5 shadow-sm",
                      mine
                        ? "rounded-2xl rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-2xl rounded-bl-sm bg-white dark:bg-slate-800",
                    )}
                  >
                    <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                      {m.body}
                    </p>
                    <div
                      className={cn(
                        "flex items-center justify-end gap-1 text-[9px]",
                        mine
                          ? "text-primary-foreground/70"
                          : "text-muted-foreground",
                      )}
                    >
                      <span>{relativeDay(m.createdAt)}</span>
                      {mine && <CheckCheck className="size-3" />}
                    </div>
                  </div>

                  {/* Admin Avatar */}
                  {mine && showAvatar ? (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                      {m.senderName ? m.senderName[0] : "ش"}
                    </div>
                  ) : mine ? (
                    <div className="w-7 shrink-0" />
                  ) : null}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="z-10 bg-white p-3 dark:bg-slate-900">
        <div className="flex items-end gap-2 rounded-3xl border border-slate-200 bg-slate-50 p-1.5 shadow-sm focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 dark:border-slate-800 dark:bg-slate-950">
          <Button
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            onClick={() =>
              toast.info("قابلیت ارسال فایل به‌زودی اضافه می‌شود.")
            }
          >
            <Paperclip className="size-4" />
          </Button>

          <TextareaAutosize
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="پاسخ خود را بنویسید... (Shift+Enter برای خط جدید)"
            className="max-h-32 min-h-[36px] w-full resize-none bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            maxRows={4}
          />

          <Button
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            onClick={() => toast.info("انتخاب ایموجی به‌زودی اضافه می‌شود.")}
          >
            <Smile className="size-4" />
          </Button>

          <Button
            size="icon"
            className={cn(
              "size-9 shrink-0 rounded-full transition-all duration-200",
              draft.trim()
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-slate-200 text-slate-400 dark:bg-slate-800",
            )}
            onClick={handleSend}
            disabled={sending || !draft.trim()}
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
