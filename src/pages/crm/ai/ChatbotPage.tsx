import React, { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Bot,
  Send,
  User,
  AlertTriangle,
  Sparkles,
  BarChart3,
  Users,
  Mail,
  Lightbulb,
  CheckCircle2,
  MessageSquarePlus,
  ArrowRight,
  Trash2,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";

const QUICK_PROMPTS = [
  {
    icon: BarChart3,
    label: "تحلیل وضعیت فروش و پایپ‌لاین",
    desc: "بررسی فرصت‌های معاملاتی و راهکار افزایش نرخ تبدیل",
    prompt:
      "وضعیت پایپ‌لاین فروش و فرصت‌های معاملاتی جاری را تحلیل کن و راهکار افزایش نرخ تبدیل ارائه بده.",
  },
  {
    icon: Users,
    label: "استراتژی وفاداری مشتریان",
    desc: "پیشنهادهایی برای افزایش بازگشت و ماندگاری مشتریان",
    prompt:
      "چند پیشنهاد عملی برای افزایش نرخ بازگشت و ارتقای سطح وفاداری مشتریان بنویس.",
  },
  {
    icon: Mail,
    label: "متن پیامک بازاریابی کمپین",
    desc: "نگارش متن کوتاه و جذاب برای اطلاع‌رسانی تخفیف‌ها",
    prompt:
      "یک متن پیامک جذاب و کوتاه برای اطلاع‌رسانی تخفیف فصلی به مشتریان وفادار آماده کن.",
  },
  {
    icon: Lightbulb,
    label: "پیگیری تیکت‌های پشتیبانی",
    desc: "راهکارهای کاهش زمان پاسخگویی و سنجش رضایت",
    prompt:
      "چگونه زمان پاسخگویی به تیکت‌های پشتیبانی را کاهش دهیم و رضایت مشتریان را بسنجیم؟",
  },
];

export default function ChatbotPage() {
  const chatHistory = useQuery(api.ai.getChatHistory, {});
  const sendPrompt = useAction(api.ai.chatWithAssistant);
  const logChat = useMutation(api.ai.logChat);
  const clearHistoryMutation = useMutation(api.ai.clearChatHistory);
  const deleteMessageMutation = useMutation(api.ai.deleteChatMessage);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isChatActive, setIsChatActive] = useState(false);
  const [localChats, setLocalChats] = useState<
    {
      _id?: string;
      prompt: string;
      response: string;
      createdAt?: number;
      isFallback?: boolean;
    }[]
  >([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Combine persisted history with local offline chats
  const historyList = (chatHistory || [])
    .map((c) => ({
      _id: c._id as string,
      prompt: c.prompt,
      response: c.response,
      createdAt: c.createdAt,
      isFallback: false,
    }))
    .reverse();

  const displayChats = [...historyList, ...localChats];

  // If user explicitly activated chat OR if there are messages and user didn't hit back
  const showChatView = isChatActive;

  useEffect(() => {
    if (showChatView && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localChats, chatHistory, loading, showChatView]);

  const handleStartChat = () => {
    setIsChatActive(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  const handleExitChat = () => {
    setIsChatActive(false);
  };

  const handleClearHistory = async () => {
    toast("آیا از حذف تمام تاریخچه گفتگوها اطمینان دارید؟", {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await clearHistoryMutation({});
            setLocalChats([]);
            toast.success("تاریخچه گفتگوها با موفقیت پاک شد.");
          } catch {
            toast.error("خطا در حذف تاریخچه گفتگوها.");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  const handleDeleteSingle = async (chatId?: string, index?: number) => {
    try {
      if (chatId && !chatId.startsWith("local-")) {
        await deleteMessageMutation({ chatId: chatId as Id<"aiChats"> });
      }
      if (index !== undefined) {
        setLocalChats((prev) => prev.filter((_, i) => i !== index));
      }
      toast.success("پیام با موفقیت حذف شد.");
    } catch {
      toast.error("خطا در حذف پیام.");
    }
  };

  const executePrompt = async (userPrompt: string) => {
    if (!userPrompt.trim() || loading) return;

    setIsChatActive(true);
    setInput("");
    setLoading(true);

    try {
      const res = await sendPrompt({ prompt: userPrompt });

      if (res.success) {
        await logChat({ prompt: userPrompt, response: res.text || "" });
        toast.success("پاسخ هوش مصنوعی دریافت و ذخیره شد.");
      } else {
        // Fallback message when API key is missing or unavailable
        setLocalChats((prev) => [
          ...prev,
          {
            _id: `local-${Date.now()}`,
            prompt: userPrompt,
            response: res.text || "",
            createdAt: Date.now(),
            isFallback: res.isFallback,
          },
        ]);
      }
    } catch {
      toast.error("خطا در برقراری ارتباط با سرور.");
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await executePrompt(input);
  };

  return (
    <AppShell>
      <div className="flex flex-col h-[calc(100vh-10rem)] min-h-[520px]">
        {/* Page Top Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <Sparkles className="size-6 text-primary animate-pulse" />
              دستیار هوشمند (AI Assistant)
            </h1>
            <p className="text-muted-foreground text-xs sm:text-sm mt-0.5">
              تحلیل داده‌ها، پیشنهاد استراتژی و پشتیبانی با هوش مصنوعی
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Back Button to exit chat and go back to topics/home */}
            {showChatView && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleExitChat}
                className="text-xs h-8 gap-1.5 rounded-full hover:bg-muted font-medium"
              >
                <ArrowRight className="size-3.5" />
                <span>خروج از گفتگو / بازگشت</span>
              </Button>
            )}

            {/* Clear All History Button */}
            {displayChats.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearHistory}
                className="text-xs h-8 gap-1.5 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                title="پاکسازی کامل سابقه چت"
              >
                <Trash2 className="size-3.5" />
                <span className="hidden sm:inline">پاکسازی سابقه</span>
              </Button>
            )}

            <Badge
              variant="outline"
              className="bg-primary/5 text-primary border-primary/20 px-2.5 py-1 text-xs gap-1.5 flex items-center"
            >
              <CheckCircle2 className="size-3.5 text-emerald-500" />
              Gemini 2.5 Flash
            </Badge>
          </div>
        </div>

        {/* Chat Card Main Container */}
        <Card className="flex-1 flex flex-col min-h-0 overflow-hidden border shadow-sm bg-card/95 backdrop-blur-sm">
          {/* Card Header */}
          <CardHeader className="border-b bg-muted/30 py-2.5 px-4 sm:px-6 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-9 bg-primary/10 rounded-xl flex items-center justify-center text-primary shadow-xs">
                  <Bot className="size-5" />
                </div>
                <div>
                  <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2">
                    دستیار تخصصی Clubinex
                    {displayChats.length > 0 && (
                      <span className="text-[11px] font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        {displayChats.length} پیام در سابقه
                      </span>
                    )}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {showChatView
                      ? "محیط گفتگوی زنده — با ذخیره خودکار تاریخچه"
                      : "آماده گفتگو یا انتخاب موضوعات پرکاربرد زیر"}
                  </CardDescription>
                </div>
              </div>

              {!showChatView ? (
                <Button
                  onClick={handleStartChat}
                  className="rounded-full gap-1.5 px-4 shadow-sm h-8 text-xs font-semibold"
                  size="sm"
                >
                  <MessageSquarePlus className="size-3.5" />
                  <span>
                    {displayChats.length > 0 ? "ادامه گفتگو" : "شروع گفتگو"}
                  </span>
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleExitChat}
                  className="rounded-full text-xs h-8 gap-1 text-muted-foreground hover:text-foreground"
                >
                  <span>بازگشت به موضوعات</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              )}
            </div>
          </CardHeader>

          {/* Main Scrollable View */}
          <CardContent className="flex-1 min-h-0 p-0 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-3 sm:p-5" ref={scrollRef}>
              {!showChatView ? (
                /* Welcome & Topic Picker Screen */
                <div className="max-w-2xl mx-auto flex flex-col space-y-3.5">
                  {/* Greeting & Header */}
                  <div className="text-center space-y-1.5 pt-1">
                    <div className="size-11 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner mx-auto">
                      <Bot className="size-6" />
                    </div>
                    <h3 className="text-base font-bold text-foreground">
                      سلام! دستیار هوشمند CRM آماده پاسخگویی است
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                      روی یکی از موضوعات زیر کلیک کنید یا مستقیماً در کادر پایین
                      سوال خود را بنویسید.
                    </p>
                  </div>

                  {/* Topic Grid - Fully visible and highlighted */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-bold text-foreground px-1">
                      <span className="flex items-center gap-1.5 text-primary">
                        <Sparkles className="size-3.5" />
                        موضوعات پرکاربرد برای شروع سریع:
                      </span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        کلیک جهت دریافت تحلیل فوری
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                      {QUICK_PROMPTS.map((item, idx) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => executePrompt(item.prompt)}
                            className="flex flex-col gap-1.5 p-3 rounded-xl border border-border/80 bg-card hover:bg-primary/5 hover:border-primary/50 transition-all text-start group cursor-pointer shadow-xs hover:shadow-sm active:scale-[0.99]"
                          >
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0">
                                <Icon className="size-4" />
                              </div>
                              <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                                {item.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-normal ps-7">
                              {item.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Start Chat CTA Banner */}
                  <div className="pt-2 pb-1 flex items-center justify-between bg-primary/5 border border-primary/15 rounded-xl px-4 py-2.5">
                    <div className="text-xs text-muted-foreground">
                      {displayChats.length > 0 ? (
                        <span>
                          شما{" "}
                          <strong className="text-foreground font-bold">
                            {displayChats.length}
                          </strong>{" "}
                          پیام در سابقه گفتگو دارید.
                        </span>
                      ) : (
                        <span>می‌خواهید سوال متفاوتی بپرسید؟</span>
                      )}
                    </div>
                    <Button
                      size="sm"
                      onClick={handleStartChat}
                      className="rounded-full px-4 text-xs font-bold gap-1.5 h-8 shadow-xs"
                    >
                      <MessageSquarePlus className="size-3.5" />
                      <span>
                        {displayChats.length > 0
                          ? "مشاهده چت و پیام‌ها"
                          : "ورود به محیط چت"}
                      </span>
                      <ArrowRight className="size-3 rotate-180" />
                    </Button>
                  </div>
                </div>
              ) : (
                /* Live Conversation Screen */
                <div className="space-y-4 max-w-3xl mx-auto py-2">
                  {displayChats.length === 0 && (
                    <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-xs sm:text-sm text-primary flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Bot className="size-5 shrink-0" />
                        <span>
                          گفتگو آغاز شد! سوال یا دستور مورد نظرتان را در کادر
                          پایین بنویسید.
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleExitChat}
                        className="h-7 text-xs px-2 hover:bg-primary/10"
                      >
                        بازگشت
                      </Button>
                    </div>
                  )}

                  {displayChats.map((chat, i) => (
                    <div key={chat._id || i} className="space-y-3 group/msg">
                      {/* User message */}
                      <div className="flex items-start gap-2.5 justify-end">
                        <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-xs px-4 py-2.5 max-w-[85%] text-xs sm:text-sm leading-relaxed shadow-xs">
                          {chat.prompt}
                        </div>
                        <div className="shrink-0 size-7 sm:size-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                          <User className="size-3.5 sm:size-4" />
                        </div>
                      </div>

                      {/* AI Response */}
                      <div className="flex items-start gap-2.5">
                        <div className="shrink-0 size-7 sm:size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                          <Bot className="size-3.5 sm:size-4" />
                        </div>
                        <div
                          className={`rounded-2xl rounded-tl-xs px-4 py-3 max-w-[88%] text-xs sm:text-sm flex flex-col shadow-xs relative group/bubble ${chat.isFallback ? "bg-destructive/10 text-destructive border border-destructive/20" : "bg-muted/70 dark:bg-muted/40 border text-foreground"}`}
                        >
                          {chat.isFallback && (
                            <div className="flex items-center gap-1.5 mb-1.5 text-xs font-bold text-destructive">
                              <AlertTriangle className="size-3.5" />
                              <span>پیام سیستم (عدم اتصال کلید API)</span>
                            </div>
                          )}
                          <span className="whitespace-pre-wrap leading-relaxed">
                            {chat.response}
                          </span>

                          {/* Delete Single Message Action */}
                          <div className="mt-2 pt-1 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                            <span>
                              {chat.createdAt
                                ? new Date(chat.createdAt).toLocaleTimeString(
                                    "fa-IR",
                                    { hour: "2-digit", minute: "2-digit" },
                                  )
                                : "اکنون"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteSingle(chat._id, i)}
                              className="opacity-60 hover:opacity-100 hover:text-destructive transition-all flex items-center gap-1 cursor-pointer p-1 rounded"
                              title="حذف این پیام"
                            >
                              <Trash2 className="size-3" />
                              <span>حذف پیام</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {loading && (
                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0 size-7 sm:size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        <Loader2 className="size-4 animate-spin" />
                      </div>
                      <div className="bg-muted/70 rounded-2xl rounded-tl-xs px-4 py-3 flex items-center gap-1.5 border shadow-2xs">
                        <span className="size-2 rounded-full bg-primary animate-pulse" />
                        <span className="size-2 rounded-full bg-primary animate-pulse delay-150" />
                        <span className="size-2 rounded-full bg-primary animate-pulse delay-300" />
                        <span className="text-xs text-muted-foreground me-2 font-medium">
                          در حال پردازش و تحلیل هوشمند...
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Input Form Bar - Sticky at bottom */}
            <div className="p-2.5 sm:p-3 bg-background/95 border-t backdrop-blur-sm shrink-0">
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 max-w-3xl mx-auto"
              >
                <Input
                  ref={inputRef}
                  placeholder={
                    showChatView
                      ? "سوال یا درخواست خود را تایپ کنید و Enter بزنید..."
                      : "پیام خود را برای شروع گفتگو بنویسید..."
                  }
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="h-11 text-xs sm:text-sm rounded-full ps-4 pe-3 bg-muted/30 focus-visible:ring-primary shadow-xs border-muted-foreground/20"
                  disabled={loading}
                  onFocus={() => {
                    if (!isChatActive) setIsChatActive(true);
                  }}
                />
                <Button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="h-11 w-11 rounded-full px-0 shrink-0 shadow-sm"
                  title="ارسال پیام"
                >
                  {loading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
