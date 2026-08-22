import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { departmentCls, departmentLabel } from "@/lib/departments";
import { relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  ChevronUp,
  LifeBuoy,
  Loader2,
  MessageCircle,
  Paperclip,
  Plus,
  Send,
  Smile,
} from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { CreateTicketDialog } from "./tickets/CreateTicketDialog";
import { PRIORITY, STATUS } from "./tickets/ticketTypes";
import TextareaAutosize from "react-textarea-autosize";

export default function Tickets() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = searchParams.get("t");
  const [createOpen, setCreateOpen] = useState(false);

  const rawTickets = useQuery(
    isAdmin ? api.tickets.listAll : api.tickets.listMine,
  );
  const tickets = rawTickets ?? [];

  const toggleExpand = (id: string) => {
    if (selected === id) {
      setSearchParams({});
    } else {
      setSearchParams({ t: id });
    }
  };

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">تیکت‌پشتیبانی</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            تیکت‌های من
          </h1>
          <p className="mt-2 text-muted-foreground">
            پیگیری رسمی درخواست‌ها و مشکلات شما در این بخش انجام می‌شود.
          </p>
        </div>
        <Button
          className="rounded-full shadow-md"
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="size-4" />
          تیکت جدید
        </Button>
      </div>

      {rawTickets === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60 dark:bg-white/5" />
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/60 bg-white/40 px-4 py-20 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="mb-4 rounded-full bg-primary/10 p-5 text-primary">
            <LifeBuoy className="size-12" />
          </div>
          <p className="mt-3 text-lg font-bold">هیچ تیکتی ندارید</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            تا به حال هیچ تیکتی ثبت نکرده‌اید. برای شروع، یک تیکت جدید بسازید.
          </p>
          <Button
            className="mt-6 rounded-full"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="size-4" />
            ثبت اولین تیکت
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-white/60 bg-white/40 shadow-sm overflow-hidden dark:border-white/10 dark:bg-white/5">
          <Table>
            <TableHeader className="bg-white/50 dark:bg-white/5">
              <TableRow className="border-white/60 dark:border-white/10 hover:bg-transparent">
                <TableHead className="w-12 text-center text-xs font-semibold">
                  ردیف
                </TableHead>
                <TableHead className="text-center text-xs font-semibold">
                  عنوان تیکت
                </TableHead>
                <TableHead className="text-center text-xs font-semibold hidden md:table-cell">
                  بخش
                </TableHead>
                <TableHead className="text-center text-xs font-semibold hidden sm:table-cell">
                  اولویت
                </TableHead>
                <TableHead className="text-center text-xs font-semibold">
                  وضعیت
                </TableHead>
                <TableHead className="text-center text-xs font-semibold hidden md:table-cell">
                  آخرین تغییر
                </TableHead>
                <TableHead className="text-center text-xs font-semibold">
                  عملیات
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((t, idx) => {
                const isExpanded = selected === t._id;
                const hasUnread = "unread" in t && Number(t.unread) > 0;

                return (
                  <Fragment key={t._id}>
                    <TableRow
                      className={cn(
                        "border-white/60 transition-colors hover:bg-white/60 dark:border-white/10 dark:hover:bg-white/10 cursor-pointer",
                        isExpanded && "bg-white/60 dark:bg-white/10",
                      )}
                      onClick={() => toggleExpand(t._id)}
                    >
                      <TableCell className="text-center font-medium text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-center sm:gap-2">
                          <span className="font-semibold text-sm max-w-[180px] sm:max-w-[300px] truncate">
                            {t.subject}
                          </span>
                          {hasUnread && (
                            <span className="flex size-4 sm:size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[9px] sm:text-[10px] font-semibold text-primary-foreground">
                              {Number(t.unread)}
                            </span>
                          )}
                          {/* Mobile-only secondary info */}
                          <div className="flex md:hidden items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-muted-foreground">
                              {relativeDay(t.updatedAt)}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-center md:table-cell">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] border-transparent font-medium",
                            departmentCls(t.department),
                          )}
                        >
                          {departmentLabel(t.department)}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-center sm:table-cell">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] border-transparent font-medium",
                            PRIORITY[t.priority]?.className,
                          )}
                        >
                          {PRIORITY[t.priority]?.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] border-transparent font-medium",
                            STATUS[t.status]?.className,
                          )}
                        >
                          {STATUS[t.status]?.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-center md:table-cell">
                        <span className="text-xs text-muted-foreground">
                          {relativeDay(t.updatedAt)}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant={isExpanded ? "default" : "ghost"}
                          size="icon"
                          className="size-8 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(t._id);
                          }}
                        >
                          {isExpanded ? (
                            <ChevronUp className="size-4" />
                          ) : (
                            <MessageCircle className="size-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="bg-black/5 dark:bg-black/20 hover:bg-black/5 border-white/60 dark:border-white/10">
                        <TableCell colSpan={7} className="p-3 sm:p-5">
                          <Thread
                            ticketId={t._id}
                            isAdmin={!!isAdmin}
                            meId={user?._id}
                            onClose={() => setSearchParams({})}
                          />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <CreateTicketDialog open={createOpen} onOpenChange={setCreateOpen} />
    </AppShell>
  );
}

function Thread({
  ticketId,
  isAdmin,
  meId,
  onClose,
}: {
  ticketId: string;
  isAdmin: boolean;
  meId: string | undefined;
  onClose: () => void;
}) {
  const data = useQuery(api.tickets.getThread, {
    ticketId: ticketId as never,
  });
  const sendReply = useMutation(api.tickets.reply);
  const setStatus = useMutation(api.tickets.setStatus);
  const markRead = useMutation(api.tickets.markRead);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (ticketId) {
      markRead({ ticketId: ticketId as never });
    }
  }, [ticketId, data?.replies.length, markRead]);

  const handleSend = async () => {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    try {
      await sendReply({ ticketId: ticketId as never, body });
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال پاسخ");
    } finally {
      setSending(false);
    }
  };

  if (!data) {
    return (
      <div className="flex h-[500px] w-full flex-col overflow-hidden rounded-2xl border border-white/60 bg-card shadow-sm dark:border-white/10 dark:bg-card p-6 space-y-4">
        <Skeleton className="h-20 w-full rounded-2xl bg-white/50 dark:bg-white/5" />
        <Skeleton className="h-16 w-2/3 rounded-2xl rounded-bl-sm bg-white/50 dark:bg-white/5" />
        <Skeleton className="h-12 w-1/2 rounded-2xl rounded-br-sm bg-primary/20 ms-auto" />
      </div>
    );
  }

  const { ticket, replies } = data;

  return (
    <div className="flex h-[550px] w-full flex-col overflow-hidden rounded-2xl border border-white/60 bg-card shadow-sm dark:border-white/10 dark:bg-card">
      {/* Header */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/70 px-4 py-3 sm:px-5 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-foreground max-w-full truncate">
              {ticket.subject}
            </p>
            <Badge
              variant="secondary"
              className={cn(
                "text-[10px] font-medium border-transparent",
                departmentCls(ticket.department),
              )}
            >
              {departmentLabel(ticket.department)}
            </Badge>
            <Badge
              variant="secondary"
              className={cn(
                "text-[10px] font-medium border-transparent",
                STATUS[ticket.status]?.className,
              )}
            >
              {STATUS[ticket.status]?.label}
            </Badge>
          </div>
          <p className="text-[11px] font-medium text-muted-foreground">
            ایجاد شده توسط: {ticket.authorName} ·{" "}
            {relativeDay(ticket.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <div className="hidden sm:flex items-center gap-1 bg-white/50 p-1 rounded-full border border-white/60 shadow-sm dark:bg-slate-900/50 dark:border-white/10">
              {(["open", "in_progress", "resolved", "closed"] as const).map(
                (s) => (
                  <Button
                    key={s}
                    variant={ticket.status === s ? "default" : "ghost"}
                    size="sm"
                    className={cn(
                      "h-7 rounded-full px-2.5 text-[10px] transition-colors",
                      ticket.status === s
                        ? ""
                        : "text-muted-foreground hover:text-foreground hover:bg-slate-200 dark:hover:bg-slate-800",
                    )}
                    onClick={async () => {
                      await setStatus({
                        ticketId: ticket._id as never,
                        status: s,
                      });
                      toast.success("وضعیت به‌روزرسانی شد");
                    }}
                  >
                    {STATUS[s].label}
                  </Button>
                ),
              )}
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full h-8 text-xs text-muted-foreground hover:bg-slate-200 dark:hover:bg-slate-800"
            onClick={onClose}
          >
            بستن
          </Button>
        </div>
      </div>

      {/* Ticket Body & Replies */}
      <div
        className="relative flex-1 overflow-y-auto p-4 sm:p-5"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        <div className="flex flex-col space-y-4">
          {/* Original Ticket Body */}
          <div className="flex w-full items-end gap-2 justify-start">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              {ticket.authorName[0]}
            </div>
            <div className="relative flex max-w-[85%] flex-col gap-1 px-4 py-3 shadow-sm rounded-2xl rounded-bl-sm bg-white dark:bg-slate-800">
              <p className="text-[11px] font-bold opacity-80 mb-0.5 text-slate-700 dark:text-slate-300">
                متن تیکت:
              </p>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
                {ticket.body}
              </p>
              <div className="flex items-center justify-start gap-1 text-[10px] text-muted-foreground mt-1">
                <span>{relativeDay(ticket.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Replies */}
          {replies.map((r, i) => {
            const mine = r.senderId === meId;
            const showAvatar =
              i === replies.length - 1 ||
              replies[i + 1]?.senderId !== r.senderId;
            const initial = r.senderName?.[0] || "ش";

            return (
              <div
                key={r._id}
                className={cn(
                  "flex w-full items-end gap-2",
                  mine ? "justify-end" : "justify-start",
                )}
              >
                {!mine && showAvatar ? (
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {initial}
                  </div>
                ) : !mine ? (
                  <div className="w-8 shrink-0" />
                ) : null}

                <div
                  className={cn(
                    "relative flex max-w-[85%] flex-col gap-1 px-4 py-3 shadow-sm",
                    mine
                      ? "rounded-2xl rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-2xl rounded-bl-sm bg-white dark:bg-slate-800",
                  )}
                >
                  {!mine && (
                    <p className="text-[11px] font-bold opacity-80 mb-0.5">
                      {r.senderName} {isAdmin && !mine ? "" : "(پشتیبانی)"}
                    </p>
                  )}

                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                    {r.body}
                  </p>
                  <div
                    className={cn(
                      "flex items-center gap-1 text-[10px] mt-1",
                      mine
                        ? "justify-end text-primary-foreground/70"
                        : "justify-start text-muted-foreground",
                    )}
                  >
                    <span>{relativeDay(r.createdAt)}</span>
                  </div>
                </div>

                {mine && showAvatar ? (
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                    {initial}
                  </div>
                ) : mine ? (
                  <div className="w-8 shrink-0" />
                ) : null}
              </div>
            );
          })}

          {replies.length === 0 && (
            <div className="py-6 text-center text-sm font-medium text-muted-foreground">
              اولین پاسخ را در این تیکت بنویسید.
            </div>
          )}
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
            placeholder={
              isAdmin ? "پاسخ پشتیبانی را بنویسید..." : "پیام خود را بنویسید..."
            }
            className="max-h-32 min-h-[36px] w-full resize-none bg-transparent py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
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
