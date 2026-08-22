import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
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
import { relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  ChevronUp,
  Inbox as InboxIcon,
  Loader2,
  MessageCircle,
  Paperclip,
  Send,
  Smile,
  ShieldCheck,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState, useMemo } from "react";
import { toast } from "sonner";
import TextareaAutosize from "react-textarea-autosize";

export default function Inbox() {
  const { user } = useAuth();

  // Member queries
  const rawThread = useQuery(api.messages.thread);
  const thread = useMemo(() => rawThread ?? [], [rawThread]);
  const unread = useQuery(api.messages.unreadCount);
  const markRead = useMutation(api.messages.markRead);
  const send = useMutation(api.messages.send);

  // Admin queries
  const rawAdminThreads = useQuery(api.messages.adminThreads);
  const adminThreads = useMemo(() => rawAdminThreads ?? [], [rawAdminThreads]);

  const isAdmin = user?.role === "admin";
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (unread && unread > 0) {
      markRead();
    }
  }, [unread, markRead]);

  const initials = (name: string) =>
    name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("");

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-sm font-semibold text-primary">صندوق پیام</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          پیام‌ها با باشگاه
        </h1>
        <p className="mt-2 text-muted-foreground">
          سؤال یا درخواست‌تان را بنویسید؛ تیم Clubinex در اسرع وقت پاسخ می‌دهد.
        </p>
      </div>

      {isAdmin ? (
        // Admin View (Table Format)
        <>
          {rawAdminThreads === undefined ? (
            <div className="h-40 animate-pulse rounded-2xl bg-white/60 dark:bg-white/5" />
          ) : adminThreads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-white/60 bg-white/40 px-4 py-20 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
              <div className="mb-4 rounded-full bg-primary/10 p-5 text-primary">
                <InboxIcon className="size-12" />
              </div>
              <p className="mt-3 text-lg font-bold">صندوق دریافت خالی است</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                هنوز هیچ یک از اعضا پیامی برای مدیریت ارسال نکرده است.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl border border-white/60 bg-white/40 shadow-sm overflow-hidden dark:border-white/10 dark:bg-white/5">
              <Table>
                <TableHeader className="bg-white/50 dark:bg-white/5">
                  <TableRow className="border-white/60 dark:border-white/10 hover:bg-transparent">
                    <TableHead className="w-12 text-center text-xs font-semibold">
                      ردیف
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      نام کاربر
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      آخرین پیام
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      وضعیت
                    </TableHead>
                    <TableHead className="text-left text-xs font-semibold">
                      عملیات
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adminThreads.map((t: any, idx) => {
                    const isExpanded = expandedId === t.userId;
                    const lastMsg = t.messages[t.messages.length - 1];
                    const hasUnread = t.messages.some(
                      (m: any) => !m.read && m.senderId !== user?._id,
                    );

                    return (
                      <Fragment key={t.userId}>
                        <TableRow
                          className={cn(
                            "border-white/60 transition-colors hover:bg-white/60 dark:border-white/10 dark:hover:bg-white/10 cursor-pointer",
                            isExpanded && "bg-white/60 dark:bg-white/10",
                          )}
                          onClick={() => toggleExpand(t.userId)}
                        >
                          <TableCell className="text-center font-medium text-muted-foreground">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 font-bold text-primary dark:from-primary/30 dark:to-primary/10">
                                {initials(t.name)}
                                {hasUnread && (
                                  <span className="absolute -right-1 -top-1 flex size-3 items-center justify-center rounded-full border-2 border-white bg-destructive dark:border-slate-900" />
                                )}
                              </div>
                              <span className="font-semibold">{t.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col max-w-[300px]">
                              <span className="truncate text-sm text-foreground/80">
                                {lastMsg?.body || (
                                  <span className="text-muted-foreground italic">
                                    بدون پیام
                                  </span>
                                )}
                              </span>
                              {lastMsg && (
                                <span className="text-[10px] text-muted-foreground">
                                  {relativeDay(lastMsg.createdAt)}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {hasUnread ? (
                              <span className="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive">
                                پیام جدید
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                خوانده‌شده
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-left">
                            <Button
                              variant={isExpanded ? "default" : "ghost"}
                              size="icon"
                              className="size-8 rounded-full"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpand(t.userId);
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
                            <TableCell colSpan={5} className="p-4">
                              <AdminThread
                                userId={t.userId}
                                userName={t.name}
                                activeMessages={t.messages}
                                onClose={() => setExpandedId(null)}
                                meId={user?._id}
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
        </>
      ) : (
        // Member View (Single Chat View)
        <div className="mx-auto max-w-4xl">
          <MemberThread thread={thread} send={send} rawThread={rawThread} />
        </div>
      )}
    </AppShell>
  );
}

// -------------------------------------------------------------------------------------------------
// Admin Thread Sub-component
// -------------------------------------------------------------------------------------------------
function AdminThread({
  userId,
  userName,
  activeMessages,
  onClose,
  meId,
}: {
  userId: string;
  userName: string;
  activeMessages: any[];
  onClose: () => void;
  meId: string | undefined;
}) {
  const adminReply = useMutation(api.messages.adminReply);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length]);

  const handleSend = async () => {
    const body = replyText.trim();
    if (!body) return;
    setSending(true);
    try {
      await adminReply({
        recipientId: userId as never,
        body,
      });
      setReplyText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال پیام");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[500px] w-full flex-col overflow-hidden rounded-2xl border border-white/60 bg-[#F8FAFC] shadow-sm dark:border-white/10 dark:bg-[#0B1120]">
      <div className="z-10 flex items-center justify-between border-b border-white/60 bg-white/70 px-5 py-3 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center gap-3.5">
          <div className="relative flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-sm font-bold text-primary shadow-inner dark:from-primary/30 dark:to-primary/10">
            {userName.slice(0, 2)}
          </div>
          <div>
            <p className="font-bold text-slate-900 dark:text-slate-100">
              {userName}
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              صندوق ارتباط با مدیریت
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full text-xs text-muted-foreground hover:bg-slate-200 dark:hover:bg-slate-800"
          onClick={onClose}
        >
          بستن
        </Button>
      </div>

      <div
        className="relative flex-1 overflow-y-auto p-5"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        <div className="flex flex-col justify-end min-h-full space-y-4">
          {activeMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground opacity-70">
              <p className="text-sm font-medium">
                هیچ پیامی رد و بدل نشده است.
              </p>
            </div>
          ) : (
            activeMessages.map((m: any, i: number) => {
              const mine = m.senderId === meId;
              const showAvatar =
                i === activeMessages.length - 1 ||
                activeMessages[i + 1]?.senderId !== m.senderId;

              return (
                <div
                  key={m._id}
                  className={cn(
                    "flex w-full items-end gap-2",
                    mine ? "justify-end" : "justify-start",
                  )}
                >
                  {!mine && showAvatar ? (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {userName[0]}
                    </div>
                  ) : !mine ? (
                    <div className="w-7 shrink-0" />
                  ) : null}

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
                        "flex items-center gap-1 text-[9px]",
                        mine
                          ? "justify-end text-primary-foreground/70"
                          : "justify-start text-muted-foreground",
                      )}
                    >
                      <span>{mine ? m.senderName : userName}</span>
                      <span>·</span>
                      <span>{relativeDay(m.createdAt)}</span>
                    </div>
                  </div>

                  {mine && showAvatar ? (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                      {m.senderName?.[0] || "ش"}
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
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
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
            size="icon"
            className={cn(
              "size-9 shrink-0 rounded-full transition-all duration-200",
              replyText.trim()
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-slate-200 text-slate-400 dark:bg-slate-800",
            )}
            onClick={handleSend}
            disabled={sending || !replyText.trim()}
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

// -------------------------------------------------------------------------------------------------
// Member Thread Sub-component
// -------------------------------------------------------------------------------------------------
function MemberThread({
  thread,
  send,
  rawThread,
}: {
  thread: any[];
  send: any;
  rawThread: any;
}) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.length]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await send({ body });
      setText("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال پیام");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[600px] w-full flex-col overflow-hidden rounded-3xl border border-white/60 bg-[#F8FAFC] shadow-lg dark:border-white/10 dark:bg-[#0B1120]">
      {/* Header */}
      <div className="z-10 flex items-center justify-between border-b border-white/60 bg-white/70 px-6 py-4 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center gap-4">
          <div className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-inner">
            <ShieldCheck className="size-6" />
            <span className="absolute -bottom-1 -right-1 flex size-3.5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
              مدیریت باشگاه
            </p>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              پاسخگوی سؤالات و درخواست‌های شما
            </p>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div
        className="relative flex-1 overflow-y-auto p-6"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        <div className="flex flex-col justify-end min-h-full space-y-4">
          {rawThread === undefined ? (
            <div className="space-y-4 w-full">
              <Skeleton className="h-16 w-2/3 rounded-2xl rounded-bl-sm bg-white/50 dark:bg-white/5" />
              <Skeleton className="h-12 w-1/2 rounded-2xl rounded-br-sm bg-primary/20 ms-auto" />
            </div>
          ) : thread.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground opacity-70">
              <div className="mb-4 rounded-full bg-slate-200/50 p-5 dark:bg-slate-800/50">
                <InboxIcon className="size-10" />
              </div>
              <p className="text-base font-bold text-slate-700 dark:text-slate-300">
                آماده پاسخگویی به شما هستیم!
              </p>
              <p className="mt-1 max-w-xs text-sm">
                شما مستقیماً به مدیریت متصل هستید. پیام خود را بنویسید.
              </p>
            </div>
          ) : (
            thread.map((m: any, i: number) => {
              const mine = m.senderId === user?._id;
              const showAvatar =
                i === thread.length - 1 ||
                thread[i + 1]?.senderId !== m.senderId;

              return (
                <div
                  key={m._id}
                  className={cn(
                    "flex w-full items-end gap-2",
                    mine ? "justify-end" : "justify-start",
                  )}
                >
                  {!mine && showAvatar ? (
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                      <ShieldCheck className="size-4" />
                    </div>
                  ) : !mine ? (
                    <div className="w-8 shrink-0" />
                  ) : null}

                  <div
                    className={cn(
                      "relative flex max-w-[75%] flex-col gap-1 px-5 py-3 shadow-sm",
                      mine
                        ? "rounded-2xl rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-2xl rounded-bl-sm bg-white dark:bg-slate-800",
                    )}
                  >
                    <p className="whitespace-pre-wrap text-[14px] leading-relaxed">
                      {m.body}
                    </p>
                    <div
                      className={cn(
                        "flex items-center gap-1 text-[10px]",
                        mine
                          ? "justify-end text-primary-foreground/70"
                          : "justify-start text-muted-foreground",
                      )}
                    >
                      {!mine && <span>{m.senderName}</span>}
                      {!mine && <span>·</span>}
                      <span>{relativeDay(m.createdAt)}</span>
                    </div>
                  </div>

                  {mine && showAvatar ? (
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                      {user?.name?.[0] || "ش"}
                    </div>
                  ) : mine ? (
                    <div className="w-8 shrink-0" />
                  ) : null}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="z-10 bg-white p-4 dark:bg-slate-900">
        <div className="flex items-end gap-2 rounded-3xl border border-slate-200 bg-slate-50 p-2 shadow-sm focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 dark:border-slate-800 dark:bg-slate-950">
          <Button
            variant="ghost"
            size="icon"
            className="size-10 shrink-0 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            onClick={() =>
              toast.info("قابلیت ارسال فایل به‌زودی اضافه می‌شود.")
            }
          >
            <Paperclip className="size-5" />
          </Button>

          <TextareaAutosize
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="پیام خود را بنویسید... (Shift+Enter برای خط جدید)"
            className="max-h-40 min-h-[40px] w-full resize-none bg-transparent py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            maxRows={5}
          />

          <Button
            variant="ghost"
            size="icon"
            className="size-10 shrink-0 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            onClick={() => toast.info("انتخاب ایموجی به‌زودی اضافه می‌شود.")}
          >
            <Smile className="size-5" />
          </Button>

          <Button
            size="icon"
            className={cn(
              "size-10 shrink-0 rounded-full transition-all duration-200",
              text.trim()
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-slate-200 text-slate-400 dark:bg-slate-800",
            )}
            onClick={handleSend}
            disabled={sending || !text.trim()}
          >
            {sending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Send className="size-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
