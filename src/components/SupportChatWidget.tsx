/**
 * ماژول SupportChatWidget.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Live support chat, fixed at the bottom-right corner — like the live-chat
// widgets on Zendesk / Tawk / Crisp.
//
// It works BEFORE sign-in: a guest who opens it and starts a conversation is
// silently signed in as an anonymous member (the project's Anonymous auth
// provider), so their thread enters the admin queue exactly like a member's.
// The panel also has a searchable FAQ knowledge base (Convex-backed) and an
// auto-reply assistant (FAQ keyword match, with an AI fallback) so visitors
// get instant answers without waiting for a human.
import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { departmentCls, departmentLabel, DEPARTMENTS } from "@/lib/departments";
import { relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAction, useMutation, useQuery } from "convex/react";
import {
  Bot,
  ChevronRight,
  Headset,
  HelpCircle,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Smile,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

/* ---------------------------------------------------------------- emojis */

const EMOJI_GROUPS: { label: string; items: string[] }[] = [
  {
    label: "احساس‌ها",
    items: [
      "😀",
      "😁",
      "😂",
      "🤣",
      "😊",
      "😍",
      "🥰",
      "😘",
      "😎",
      "🤩",
      "😇",
      "🙂",
      "😉",
      "😜",
      "🤪",
      "😅",
      "😆",
      "🥳",
      "😌",
      "😴",
      "🤗",
      "🤭",
      "😏",
      "😢",
      "😭",
      "😤",
      "😡",
      "🤯",
      "😱",
      "😬",
      "🤔",
      "🫡",
    ],
  },
  {
    label: "دست‌ها",
    items: [
      "👍",
      "👎",
      "👏",
      "🙏",
      "🤝",
      "💪",
      "✌️",
      "🤞",
      "👌",
      "🤙",
      "👋",
      "🖐️",
      "✋",
      "🤲",
      "💅",
      "🫰",
      "👀",
    ],
  },
  {
    label: "قلب‌ها",
    items: [
      "❤️",
      "🧡",
      "💛",
      "💚",
      "💙",
      "💜",
      "🖤",
      "🤍",
      "💕",
      "💖",
      "💗",
      "💓",
      "💞",
      "💔",
      "❤️‍🔥",
    ],
  },
  {
    label: "وضعیت",
    items: [
      "✅",
      "❌",
      "⚠️",
      "🔥",
      "✨",
      "🎉",
      "🎊",
      "🎁",
      "💯",
      "🌟",
      "⭐",
      "💫",
      "🎯",
      "🚀",
      "💡",
      "📌",
      "🔔",
      "📅",
      "💳",
      "👑",
      "🏆",
      "🥇",
    ],
  },
  {
    label: "طبیعت و خوراکی",
    items: [
      "☀️",
      "🌙",
      "🌈",
      "🌊",
      "🍀",
      "🌸",
      "🌹",
      "🌻",
      "🍎",
      "🍊",
      "🍓",
      "🍕",
      "🍔",
      "☕",
      "🍵",
      "🥤",
      "🍰",
      "🎂",
    ],
  },
  {
    label: "حیوانات",
    items: [
      "🐶",
      "🐱",
      "🐼",
      "🦊",
      "🐻",
      "🐨",
      "🐯",
      "🦁",
      "🐮",
      "🐷",
      "🐸",
      "🐵",
      "🦄",
      "🐝",
      "🦋",
      "🐢",
      "🐬",
      "🐳",
    ],
  },
];

function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
          aria-label="شکلک"
          title="شکلک"
        >
          <Smile className="size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" side="top" className="w-72 p-2" dir="rtl">
        <ScrollArea className="h-60 pe-1">
          {EMOJI_GROUPS.map((g) => (
            <div key={g.label} className="mb-2">
              <p className="px-1 py-1 text-[11px] font-semibold text-muted-foreground">
                {g.label}
              </p>
              <div className="grid grid-cols-7 gap-0.5">
                {g.items.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => onPick(e)}
                    className="flex size-8 items-center justify-center rounded-lg text-lg transition-colors hover:bg-primary/10"
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

/* ---------------------------------------------------------------- widget */

export function SupportChatWidget() {
  const { isAuthenticated, user, signIn } = useAuth();
  const isAdmin = user?.role === "admin";

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"welcome" | "faq" | "thread" | "connecting">(
    "welcome",
  );
  const [department, setDepartment] = useState<string>("support");
  const [starting, setStarting] = useState(false);
  const [pendingStart, setPendingStart] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [replying, setReplying] = useState(false);
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [convertOpen, setConvertOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketBody, setTicketBody] = useState("");
  const [converting, setConverting] = useState(false);

  const myOpen = useQuery(api.support.myOpen);
  const unread = useQuery(api.support.customerUnread);
  const faqs = useQuery(api.support.listFaqs);
  const messages = useQuery(
    api.support.messages,
    myOpen ? { conversationId: myOpen._id } : "skip",
  );
  const start = useMutation(api.support.start);
  const sendCustomer = useMutation(api.support.sendCustomer);
  const markRead = useMutation(api.support.markCustomerRead);
  const autoReply = useAction(api.supportAI.maybeAutoReply);
  const createTicket = useMutation(api.tickets.create);

  const openConvertTicket = () => {
    const lastBodies = thread
      .slice(-3)
      .map((m) =>
        `${m.fromCustomer ? "من" : m.senderName ?? "کارشناس"}: ${m.body}`,
      )
      .join("\n");
    setTicketSubject(`گفتگوی پشتیبانی — ${relativeDay(Date.now())}`);
    setTicketBody(
      lastBodies ? `تبدیل‌شده از گفتگوی پشتیبانی:\n${lastBodies}` : "",
    );
    setConvertOpen(true);
  };

  const handleConvertTicket = async () => {
    if (!ticketSubject.trim() || !ticketBody.trim() || !myOpen) return;
    setConverting(true);
    try {
      await createTicket({
        subject: ticketSubject.trim(),
        body: ticketBody.trim(),
        department: myOpen.department,
        priority: "normal",
      });
      toast.success(
        "تیکت پشتیبانی ایجاد شد — از بخش «تیکت‌ها» پیگیری کنید.",
      );
      setConvertOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ساخت تیکت");
    } finally {
      setConverting(false);
    }
  };

  const endRef = useRef<HTMLDivElement>(null);
  const thread = messages?.msgs ?? [];

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread.length, open, replying]);

  // Mark admin replies as read while the panel is open.
  useEffect(() => {
    if (open && myOpen && myOpen.unreadByCustomer) {
      markRead({ conversationId: myOpen._id });
    }
  }, [open, myOpen, markRead]);

  // Landing-page CTAs can open the panel ("clubinex:open-chat" event).
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("clubinex:open-chat", onOpen);
    return () => window.removeEventListener("clubinex:open-chat", onOpen);
  }, []);

  // Finish the guest flow: once the anonymous sign-in lands and the open
  // conversation query settles, start the chat (or jump into an existing
  // thread for a returning guest).
  useEffect(() => {
    if (!pendingStart || !isAuthenticated || myOpen === undefined) return;
    if (myOpen) {
      setTimeout(() => {
        setView("thread");
        setPendingStart(false);
      }, 0);
      return;
    }
    if (starting) return;
    (async () => {
      setStarting(true);
      try {
        await start({ department });
        setView("thread");
        toast.success("گفتگو با پشتیبانی آغاز شد");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "خطا در شروع گفتگو");
        setView("welcome");
      } finally {
        setStarting(false);
        setPendingStart(false);
      }
    })();
  }, [pendingStart, isAuthenticated, myOpen, starting, start, department]);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return faqs ?? [];
    return (faqs ?? []).filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [faqs, faqQuery]);

  if (isAdmin) return null;

  const handleStart = async () => {
    if (!isAuthenticated) {
      // Show the welcome + "connecting" messages right away so the visitor
      // never sees a stuck spinner, then sign in as an anonymous member.
      setView("connecting");
      setStarting(true);
      try {
        await signIn("anonymous");
        setPendingStart(true);
        setStarting(false);
      } catch {
        toast.error("خطا در ورود مهمان؛ دوباره تلاش کنید.");
        setStarting(false);
        setView("welcome");
      }
      return;
    }
    if (myOpen === undefined) {
      // Query still loading — let the effect finish the flow once it settles.
      setView("connecting");
      setPendingStart(true);
      return;
    }
    if (myOpen) {
      setView("thread");
      return;
    }
    setView("connecting");
    setStarting(true);
    try {
      await start({ department });
      setView("thread");
      toast.success("گفتگو با پشتیبانی آغاز شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در شروع گفتگو");
      setView("welcome");
    } finally {
      setStarting(false);
    }
  };

  const handleSend = async () => {
    if (!draft.trim() || !myOpen) return;
    setSending(true);
    try {
      await sendCustomer({ conversationId: myOpen._id, body: draft });
      setDraft("");
      setReplying(true);
      try {
        await autoReply({ conversationId: myOpen._id });
      } catch {
        // Fail soft — a human support agent will pick the thread up.
      } finally {
        setReplying(false);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال");
    } finally {
      setSending(false);
    }
  };

  const topFaqs = (faqs ?? []).slice(0, 4);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="glass flex h-[30rem] w-[22.5rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl shadow-2xl">
          {/* header */}
          <div className="flex items-center justify-between border-b border-white/60 bg-primary/10 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Headset className="size-5" />
                <span className="absolute -bottom-0.5 -left-0.5 size-3 rounded-full border-2 border-background bg-emerald-500" />
              </span>
              <div>
                <p className="text-sm font-bold">پشتیبانی آنلاین</p>
                <p className="text-[11px] text-muted-foreground">
                  معمولاً چند لحظه دیگر پاسخ می‌دهیم
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-8 rounded-full"
              onClick={() => setOpen(false)}
              aria-label="بستن"
            >
              <X className="size-4" />
            </Button>
          </div>

          {/* body */}
          <div className="flex-1 overflow-y-auto p-4">
            {view === "welcome" && (
              <div className="flex h-full flex-col">
                <div className="rounded-2xl rounded-tr-sm bg-white/70 px-3.5 py-2.5 text-sm leading-6 dark:bg-white/10">
                  سلام! 👋 به پشتیبانی {""}
                  <span className="font-semibold">باشگاه Clubinex</span> خوش
                  آمدید. سوال‌تان را بپرسید یا گفتگو را با یک کارشناس شروع کنید.
                </div>

                {/* quick FAQ chips */}
                {topFaqs.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <Sparkles className="size-3.5 text-primary" />
                      پاسخ سریع به سوالات پرتکرار
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {topFaqs.map((f) => (
                        <button
                          key={f._id}
                          onClick={() => {
                            setOpenFaq(f._id);
                            setView("faq");
                          }}
                          className="rounded-full border border-white/70 bg-white/50 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary dark:border-white/15 dark:bg-white/5"
                        >
                          {f.question}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setView("faq")}
                      className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      مشاهده همه سوالات
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                )}

                <div className="mt-auto pt-4">
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">
                    دپارتمان موردنظر:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {DEPARTMENTS.map((d) => (
                      <button
                        key={d.key}
                        onClick={() => setDepartment(d.key)}
                        className={cn(
                          "rounded-xl border-2 px-3 py-2 text-xs font-medium transition-colors",
                          department === d.key
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-white/70 bg-white/50 hover:bg-white/70 dark:border-white/15 dark:bg-white/5",
                        )}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                  <Button
                    className="mt-3 w-full rounded-full"
                    onClick={handleStart}
                    disabled={starting}
                  >
                    {starting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <MessageCircle className="size-4" />
                    )}
                    شروع گفتگو با کارشناس
                  </Button>
                </div>
              </div>
            )}

            {view === "faq" && (
              <div className="flex h-full flex-col">
                <button
                  onClick={() => setView(myOpen ? "thread" : "welcome")}
                  className="mb-2 flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <ChevronRight className="size-3.5 rotate-180" />
                  بازگشت
                </button>
                <div className="relative">
                  <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                    placeholder="جستجو در سوالات متداول…"
                    className="h-10 rounded-full ps-10"
                  />
                </div>

                <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
                  {filteredFaqs.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      سوالی پیدا نشد؛ گفتگو با کارشناس را شروع کنید.
                    </p>
                  ) : (
                    filteredFaqs.map((f) => (
                      <div
                        key={f._id}
                        className="overflow-hidden rounded-2xl border border-white/60 bg-white/50 dark:border-white/10 dark:bg-white/5"
                      >
                        <button
                          onClick={() =>
                            setOpenFaq(openFaq === f._id ? null : f._id)
                          }
                          className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-start text-sm font-semibold"
                        >
                          <span className="flex items-start gap-2">
                            <HelpCircle className="mt-0.5 size-4 shrink-0 text-primary" />
                            {f.question}
                          </span>
                          <ChevronRight
                            className={cn(
                              "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform",
                              openFaq === f._id && "rotate-90",
                            )}
                          />
                        </button>
                        {openFaq === f._id && (
                          <div className="border-t border-white/60 px-3.5 py-2.5 text-sm leading-6 text-muted-foreground dark:border-white/10">
                            {f.answer}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {view === "connecting" && (
              <div className="flex h-full flex-col">
                <div className="rounded-2xl rounded-tr-sm bg-white/70 px-3.5 py-2.5 text-sm leading-6 dark:bg-white/10">
                  سلام! 👋 به پشتیبانی{" "}
                  <span className="font-semibold">باشگاه Clubinex</span> خوش
                  آمدید.
                </div>
                <div className="mt-2.5 flex w-fit items-center gap-2 rounded-2xl rounded-tr-sm border border-primary/30 bg-primary/5 px-3.5 py-2.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    در حال وصل شدن به اولین کارشناس
                  </span>
                  <span className="typing-dot size-1.5 rounded-full bg-primary" />
                  <span className="typing-dot size-1.5 rounded-full bg-primary" />
                  <span className="typing-dot size-1.5 rounded-full bg-primary" />
                </div>
                <div className="mt-auto pt-4 text-center">
                  <p className="text-xs text-muted-foreground">
                    معمولاً فقط چند لحظه طول می‌کشد…
                  </p>
                </div>
              </div>
            )}

            {view === "thread" && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <Badge className={departmentCls(myOpen?.department)}>
                    {departmentLabel(myOpen?.department)}
                  </Badge>
                  {user && !user.isAnonymous && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-full text-xs"
                      onClick={openConvertTicket}
                    >
                      <Ticket className="size-3.5 me-1" />
                      تبدیل به تیکت
                    </Button>
                  )}
                </div>

                {convertOpen && (
                  <div className="mt-3 space-y-2 rounded-2xl border border-primary/30 bg-primary/5 p-3">
                    <Input
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="موضوع تیکت"
                      className="h-9 rounded-xl"
                    />
                    <Textarea
                      value={ticketBody}
                      onChange={(e) => setTicketBody(e.target.value)}
                      placeholder="شرح مسئله (پیش‌فرض: متن آخرین پیام‌ها)"
                      className="min-h-20 rounded-xl text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        className="rounded-full"
                        disabled={
                          converting ||
                          !ticketSubject.trim() ||
                          !ticketBody.trim()
                        }
                        onClick={handleConvertTicket}
                      >
                        {converting && (
                          <Loader2 className="size-3.5 animate-spin me-1" />
                        )}
                        ثبت تیکت
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => setConvertOpen(false)}
                      >
                        انصراف
                      </Button>
                    </div>
                  </div>
                )}

                <div className="mt-3 space-y-2.5">
                  {thread.map((m) => {
                    const isAuto = m.isAuto === true;
                    return (
                      <div
                        key={m._id}
                        className={cn(
                          "flex",
                          m.fromCustomer ? "justify-start" : "justify-end",
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6",
                            m.fromCustomer
                              ? "rounded-es-sm bg-primary/15 text-foreground"
                              : isAuto
                                ? "rounded-ee-sm border border-primary/30 bg-primary/5"
                                : "rounded-ee-sm bg-white/70 dark:bg-white/10",
                          )}
                        >
                          {!m.fromCustomer && (
                            <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-primary">
                              {isAuto ? (
                                <>
                                  <Bot className="size-3" />
                                  دستیار هوشمند
                                </>
                              ) : (
                                <>
                                  <Headset className="size-3" />
                                  {m.senderName}
                                </>
                              )}
                            </p>
                          )}
                          <p className="whitespace-pre-line">{m.body}</p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            {relativeDay(m.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {replying && (
                    <div className="flex justify-end">
                      <div className="flex items-center gap-1 rounded-2xl rounded-ee-sm border border-primary/30 bg-primary/5 px-3 py-2.5">
                        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-primary" />
                      </div>
                    </div>
                  )}
                  <div ref={endRef} />
                </div>
              </>
            )}
          </div>

          {/* input */}
          {view === "thread" && (
            <div className="flex items-center gap-1.5 border-t border-white/60 p-3 dark:border-white/10">
              <EmojiPicker onPick={(e) => setDraft((d) => d + e)} />
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="پیام خود را بنویسید…"
                className="h-10 rounded-full"
              />
              <Button
                size="icon"
                className="size-10 shrink-0 rounded-full"
                onClick={handleSend}
                disabled={sending || !draft.trim()}
                aria-label="ارسال"
              >
                {sending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* launcher */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="پشتیبانی آنلاین"
        className="group relative flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
      >
        {!open && (
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-primary/40 [animation-duration:2.5s]" />
        )}
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
        {!open && unread ? (
          <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white ring-2 ring-background">
            {unread > 9 ? "۹+" : unread}
          </span>
        ) : null}
      </button>
    </div>
  );
}
