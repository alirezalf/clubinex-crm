import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageCircle,
  Paperclip,
  Plus,
  Search,
  Send,
  Smile,
  Users,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import TextareaAutosize from "react-textarea-autosize";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export default function Chat() {
  const { user } = useAuth();
  const rawConversations = useQuery(api.chat.listConversations);
  const members = useQuery(api.chat.listMembers);
  const startConversation = useMutation(api.chat.startConversation);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const conversations = rawConversations ?? [];

  const handleStart = async (otherUserId: string) => {
    setStarting(true);
    try {
      const id = await startConversation({ otherUserId: otherUserId as never });
      setNewChatOpen(false);
      setExpandedId(id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در شروع گفت‌وگو");
    } finally {
      setStarting(false);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">گفت‌وگوی اعضا</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            پیام‌های خصوصی
          </h1>
          <p className="mt-2 text-muted-foreground">
            گفت‌وگوی زنده با اعضای باشگاه — پیام‌ها لحظه‌ای به دست مخاطب
            می‌رسند.
          </p>
        </div>
        <Button
          className="rounded-full shadow-md"
          onClick={() => setNewChatOpen(true)}
        >
          <Plus className="size-4" />
          شروع گفت‌وگوی جدید
        </Button>
      </div>

      {rawConversations === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60 dark:bg-white/5" />
      ) : conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/60 bg-white/40 px-4 py-20 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="mb-4 rounded-full bg-primary/10 p-5 text-primary">
            <MessageCircle className="size-12" />
          </div>
          <p className="mt-3 text-lg font-bold">هنوز گفت‌وگویی ندارید</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            با یکی از اعضای باشگاه گفت‌وگو را شروع کنید تا در اینجا لیست
            پیام‌های خصوصی خود را ببینید.
          </p>
          <Button
            className="mt-6 rounded-full"
            onClick={() => setNewChatOpen(true)}
          >
            <Plus className="size-4" />
            انتخاب مخاطب و شروع چت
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
                <TableHead className="text-xs font-semibold">مخاطب</TableHead>
                <TableHead className="text-xs font-semibold">
                  آخرین پیام
                </TableHead>
                <TableHead className="text-xs font-semibold">زمان</TableHead>
                <TableHead className="text-left text-xs font-semibold">
                  عملیات
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {conversations.map((c, idx) => {
                const isExpanded = expandedId === c._id;
                return (
                  <Fragment key={c._id}>
                    <TableRow
                      className={cn(
                        "border-white/60 transition-colors hover:bg-white/60 dark:border-white/10 dark:hover:bg-white/10 cursor-pointer",
                        isExpanded && "bg-white/60 dark:bg-white/10",
                      )}
                      onClick={() => toggleExpand(c._id)}
                    >
                      <TableCell className="text-center font-medium text-muted-foreground">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 font-bold text-primary dark:from-primary/30 dark:to-primary/10">
                            {c.otherName.slice(0, 2)}
                            {c.unread > 0 && (
                              <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full border-2 border-white bg-destructive text-[9px] font-bold text-white dark:border-slate-900">
                                {c.unread}
                              </span>
                            )}
                          </div>
                          <span className="font-semibold">{c.otherName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-[300px] truncate text-sm text-foreground/80">
                          {c.lastMessage || (
                            <span className="text-muted-foreground italic">
                              بدون پیام
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground">
                          {relativeDay(c.lastMessageAt)}
                        </span>
                      </TableCell>
                      <TableCell className="text-left">
                        <Button
                          variant={isExpanded ? "default" : "ghost"}
                          size="icon"
                          className="size-8 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(c._id);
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
                          <Thread
                            conversationId={c._id}
                            name={c.otherName}
                            meId={user?._id}
                            onClose={() => setExpandedId(null)}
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

      {/* New Conversation Dialog */}
      <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
        <DialogContent className="glass sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>شروع گفت‌وگوی جدید</DialogTitle>
            <DialogDescription>
              یک نفر از اعضای باشگاه را برای گپ‌زدن انتخاب کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-3">
            {!members ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 rounded-2xl" />
                ))}
              </div>
            ) : members.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center text-muted-foreground">
                <Users className="size-10 opacity-20 mb-2" />
                <p className="text-sm font-medium">
                  هنوز عضو دیگری در باشگاه نیست.
                </p>
              </div>
            ) : (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-11 w-full justify-start gap-2 rounded-xl px-3 font-normal text-muted-foreground"
                  >
                    <Search className="size-4 shrink-0" />
                    <span className="flex-1 truncate text-start">
                      جستجو و انتخاب عضو…
                    </span>
                    <ChevronDown className="size-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-[min(92vw,24rem)] p-0 rounded-2xl"
                >
                  <Command>
                    <CommandInput placeholder="جستجوی نام یا ایمیل…" />
                    <CommandList className="scrollbar-hide max-h-72">
                      <CommandEmpty>عضوی یافت نشد</CommandEmpty>
                      <CommandGroup heading="اعضای باشگاه">
                        {members.map((m) => (
                          <CommandItem
                            key={m._id}
                            value={`${m.name} ${m.email ?? ""}`}
                            onSelect={() => handleStart(m._id)}
                            disabled={starting}
                            className="flex items-center gap-3 py-2.5"
                          >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {m.name.slice(0, 2)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">
                                {m.name}
                              </p>
                              {m.email && (
                                <p className="truncate text-xs text-muted-foreground">
                                  {m.email}
                                </p>
                              )}
                            </div>
                            <MessageCircle className="size-4 shrink-0 text-muted-foreground/50" />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
            {starting && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin text-primary" />
                در حال شروع گفت‌وگو…
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function Thread({
  conversationId,
  name,
  meId,
  onClose,
}: {
  conversationId: string;
  name: string;
  meId: string | undefined;
  onClose: () => void;
}) {
  const messages = useQuery(api.chat.getMessages, {
    conversationId: conversationId as never,
  });
  const sendMessage = useMutation(api.chat.sendMessage);
  const markRead = useMutation(api.chat.markRead);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  useEffect(() => {
    if (conversationId) {
      markRead({ conversationId: conversationId as never });
    }
  }, [conversationId, messages?.length, markRead]);

  const handleSend = async () => {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    try {
      await sendMessage({ conversationId: conversationId as never, body });
      setDraft("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال پیام");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[500px] w-full flex-col overflow-hidden rounded-2xl border border-white/60 bg-card shadow-sm dark:border-white/10 dark:bg-card">
      {/* Header */}
      <div className="z-10 flex items-center justify-between border-b border-white/60 bg-white/70 px-5 py-3 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/70">
        <div className="flex items-center gap-3.5">
          <div className="relative flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-sm font-bold text-primary shadow-inner dark:from-primary/30 dark:to-primary/10">
            {name.slice(0, 2)}
            <span className="absolute -bottom-1 -right-1 flex size-3 items-center justify-center rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
          </div>
          <div>
            <p className="font-bold text-foreground">
              {name}
            </p>
            <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              حضور آنلاین در گفت‌وگو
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

      {/* Chat Area */}
      <div
        className="relative flex-1 overflow-y-auto p-5"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        <div className="flex flex-col justify-end min-h-full space-y-4">
          {!messages ? (
            <div className="space-y-4 w-full">
              <Skeleton className="h-16 w-2/3 rounded-2xl rounded-bl-sm bg-white/50 dark:bg-white/5" />
              <Skeleton className="h-12 w-1/2 rounded-2xl rounded-br-sm bg-primary/20 ms-auto" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground opacity-70">
              <div className="mb-3 rounded-full bg-slate-200/50 p-4 dark:bg-slate-800/50">
                <Smile className="size-8" />
              </div>
              <p className="text-sm font-medium">هنوز پیامی رد و بدل نشده.</p>
              <p className="text-xs">سلام کنید و گفت‌وگو را شروع کنید!</p>
            </div>
          ) : (
            messages.map((m, i) => {
              const mine = m.senderId === meId;
              const showAvatar =
                i === messages.length - 1 ||
                messages[i + 1]?.senderId !== m.senderId;

              return (
                <div
                  key={m._id}
                  className={cn(
                    "flex w-full items-end gap-2",
                    mine ? "justify-end" : "justify-start",
                  )}
                >
                  {/* Other Avatar */}
                  {!mine && showAvatar ? (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {name[0]}
                    </div>
                  ) : !mine ? (
                    <div className="w-7 shrink-0" />
                  ) : null}

                  {/* Bubble */}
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
                      <span>{relativeDay(m.createdAt)}</span>
                    </div>
                  </div>

                  {/* My Avatar */}
                  {mine && showAvatar ? (
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                      من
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
            onClick={() => toast.info("ارسال فایل به‌زودی")}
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
            placeholder="پیام خود را بنویسید..."
            className="max-h-32 min-h-[36px] w-full resize-none bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            maxRows={4}
          />

          <Button
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            onClick={() => toast.info("ایموجی به‌زودی")}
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
