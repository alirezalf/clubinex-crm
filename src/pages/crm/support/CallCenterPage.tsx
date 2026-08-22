import { useEffect, useMemo, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatJalali, toFaDigits } from "@/lib/jalali";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CalendarClock,
  Maximize2,
  Minimize2,
  MonitorX,
  PanelLeft,
  PanelTop,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  RectangleVertical,
  Search,
  User,
  Loader2,
  PhoneCall as PhoneCallIcon,
} from "lucide-react";

const CALL_STATUS: Record<string, { label: string; cls: string; dot: string }> =
  {
    ringing: {
      label: "زنگ می‌خورد",
      cls: "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/30",
      dot: "bg-amber-500",
    },
    "in-progress": {
      label: "در حال مکالمه",
      cls: "bg-sky-500/10 text-sky-700 dark:text-sky-400 ring-sky-500/30",
      dot: "bg-sky-500",
    },
    completed: {
      label: "پایان یافته",
      cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/30",
      dot: "bg-emerald-500",
    },
    missed: {
      label: "بی‌پاسخ",
      cls: "bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-rose-500/30",
      dot: "bg-rose-500",
    },
    "no-answer": {
      label: "بی‌پاسخ",
      cls: "bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-rose-500/30",
      dot: "bg-rose-500",
    },
    simulated: {
      label: "شبیه‌سازی",
      cls: "bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-slate-500/30",
      dot: "bg-slate-500",
    },
  };

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "۰۱:۲۳" (m:ss) — Persian digits. */
function formatDuration(seconds?: number | null) {
  if (seconds == null) return "—";
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${toFaDigits(pad2(m))}:${toFaDigits(pad2(s))}`;
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("");
}

export default function CallCenterPage() {
  const calls = useQuery(api.telephony.listCallLogs);
  const placeCall = useAction(api.telephony.placeOutboundCall);

  const [phone, setPhone] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const lookup = useQuery(
    api.telephony.callerLookup,
    lookupPhone.trim() ? { phone: lookupPhone.trim() } : "skip",
  );
  const [dialing, setDialing] = useState(false);

  // ---- immersive / chrome controls ----
  const [chrome, setChrome] = useState({
    sidebar: true,
    toolbar: true,
    footer: true,
  });
  const [fullscreen, setFullscreen] = useState(false);
  // What the chrome state was before entering fullscreen, to restore on exit.
  const [chromeBeforeFs, setChromeBeforeFs] = useState({
    sidebar: true,
    toolbar: true,
    footer: true,
  });

  const toggleChrome = (key: "sidebar" | "toolbar" | "footer") =>
    setChrome((c) => ({ ...c, [key]: !c[key] }));

  const enterFullscreen = async () => {
    setChromeBeforeFs({ ...chrome });
    setChrome({ sidebar: false, toolbar: false, footer: false });
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Iframe may block native fullscreen — the immersive layout still applies.
      setFullscreen(true);
    }
  };

  const exitFullscreen = async () => {
    setChrome({ ...chromeBeforeFs });
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch {
      /* noop */
    }
  };

  // Sync with the browser's fullscreen state (e.g. ESC key exits natively).
  useEffect(() => {
    const onFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setFullscreen(isFs);
      if (!isFs) {
        setChrome({ ...chromeBeforeFs });
      } else {
        setChrome({ sidebar: false, toolbar: false, footer: false });
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, [chromeBeforeFs]);

  const anyHidden =
    !chrome.sidebar || !chrome.toolbar || !chrome.footer || fullscreen;

  const stats = useMemo(() => {
    const all = calls ?? [];
    return {
      total: all.length,
      inbound: all.filter((c) => c.direction === "inbound").length,
      outbound: all.filter((c) => c.direction === "outbound").length,
      missed: all.filter(
        (c) => c.status === "missed" || c.status === "no-answer",
      ).length,
      matched: all.filter((c) => c.contactId || c.contactName).length,
      today: all.filter((c) => {
        const d = new Date(c.createdAt);
        const now = new Date();
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      }).length,
    };
  }, [calls]);

  const handleDial = async (e: React.FormEvent) => {
    e.preventDefault();
    const number = phone.trim();
    if (!number) return;
    setDialing(true);
    try {
      const res = await placeCall({ phone: number });
      toast.success(
        res.simulated
          ? "تماس شبیه‌سازی شد (Twilio پیکربندی نشده)"
          : "تماس برقرار شد",
      );
      setPhone("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در برقراری تماس");
    } finally {
      setDialing(false);
    }
  };

  return (
    <AppShell
      hideSidebar={!chrome.sidebar}
      hideToolbar={!chrome.toolbar}
      hideFooter={!chrome.footer}
    >
      <div className="space-y-6">
        {/* header + chrome controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">مرکز تماس</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
              مرکز تماس تلفنی 📞
            </h1>
            <p className="mt-2 text-muted-foreground">
              تماس‌های ورودی/خروجی، جستجوی شماره (Caller ID) و برقراری تماس با
              مشتریان از همین‌جا.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-background/60 p-2 shadow-sm backdrop-blur">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleChrome("sidebar")}
              className={cn(
                "h-8 gap-1.5 rounded-xl text-xs",
                !chrome.sidebar && "bg-primary/15 text-primary",
              )}
              title="نمایش/مخفی‌کردن سایدبار"
            >
              <PanelLeft className="size-4" />
              سایدبار
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleChrome("toolbar")}
              className={cn(
                "h-8 gap-1.5 rounded-xl text-xs",
                !chrome.toolbar && "bg-primary/15 text-primary",
              )}
              title="نمایش/مخفی‌کردن نوار بالا"
            >
              <PanelTop className="size-4" />
              نوار بالا
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleChrome("footer")}
              className={cn(
                "h-8 gap-1.5 rounded-xl text-xs",
                !chrome.footer && "bg-primary/15 text-primary",
              )}
              title="نمایش/مخفی‌کردن فوتر"
            >
              <RectangleVertical className="size-4" />
              فوتر
            </Button>
            <span className="mx-1 h-5 w-px bg-border" />
            {fullscreen ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={exitFullscreen}
                className="h-8 gap-1.5 rounded-xl bg-primary/15 text-xs text-primary"
                title="خروج از حالت تمام‌صفحه"
              >
                <Minimize2 className="size-4" />
                بازگشت
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={enterFullscreen}
                className="h-8 gap-1.5 rounded-xl text-xs"
                title="حالت تمام‌صفحه (سایدبار، نوار بالا و فوتر پنهان می‌شوند)"
              >
                <Maximize2 className="size-4" />
                تمام‌صفحه
              </Button>
            )}
          </div>
        </div>

        {/* stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { icon: Phone, label: "کل تماس‌ها", value: stats.total },
            { icon: PhoneIncoming, label: "ورودی", value: stats.inbound },
            { icon: PhoneOutgoing, label: "خروجی", value: stats.outbound },
            { icon: PhoneMissed, label: "بی‌پاسخ", value: stats.missed },
            { icon: User, label: "شناسایی‌شده", value: stats.matched },
            { icon: CalendarClock, label: "تماس امروز", value: stats.today },
          ].map((s) => (
            <Card key={s.label} className="glass">
              <CardContent className="flex items-center gap-3 p-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-extrabold leading-tight">
                    {formatNumber(s.value)}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {s.label}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* dial + caller lookup */}
          <div className="space-y-6 lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PhoneCallIcon className="size-4 text-primary" />
                  برقراری تماس خروجی
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleDial} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="dial">شماره تلفن</Label>
                    <Input
                      id="dial"
                      dir="ltr"
                      placeholder="09xxxxxxxxx"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={dialing}>
                    {dialing ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Phone className="size-4" />
                    )}
                    شماره‌گیری
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Search className="size-4 text-primary" />
                  جستجوی شماره (Caller ID)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="lookup">شماره تلفن</Label>
                  <Input
                    id="lookup"
                    dir="ltr"
                    placeholder="09xxxxxxxxx"
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                  />
                </div>
                {lookup === undefined ? (
                  <p className="text-sm text-muted-foreground">در حال جستجو…</p>
                ) : lookup === null ? (
                  <p className="text-sm text-muted-foreground">
                    دسترسی محدود به کارکنان.
                  </p>
                ) : lookup.matched ? (
                  <div className="space-y-2">
                    {lookup.contacts.map((c) => (
                      <div
                        key={c._id}
                        className="rounded-xl border bg-muted/40 p-3 text-sm"
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          <User className="size-4 text-primary" />
                          {c.name}
                          {c.tier && (
                            <Badge variant="secondary" className="text-[10px]">
                              {c.tier}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 text-muted-foreground">
                          {c.company || c.jobTitle || c.email || c.phone}
                        </div>
                      </div>
                    ))}
                    {lookup.member && (
                      <div className="rounded-xl border bg-primary/5 p-3 text-sm">
                        <div className="font-semibold">
                          عضو باشگاه: {lookup.member.name || lookup.member.email}
                        </div>
                        <div className="text-muted-foreground">
                          {lookup.member.phone || lookup.member.email}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    مخاطبی با این شماره یافت نشد.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* call log table — polished, centered, never overlapping */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">گزارش تماس‌ها</CardTitle>
              {calls && calls.length > 0 && (
                <Badge variant="secondary" className="shrink-0">
                  {formatNumber(calls.length)} تماس اخیر
                </Badge>
              )}
            </CardHeader>
            <CardContent className="overflow-x-auto p-0 sm:p-2">
              {calls === undefined ? (
                <div className="flex h-40 items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : (calls ?? []).length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12 text-center">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                    <PhoneCall className="size-7" />
                  </div>
                  <p className="text-sm font-medium">هنوز تماسی ثبت نشده است</p>
                  <p className="max-w-xs text-xs leading-6 text-muted-foreground">
                    تماس‌های ورودی از وبهوک Twilio و تماس‌های خروجی از همین
                    صفحه ثبت می‌شوند.
                  </p>
                </div>
              ) : (
                <div className="min-w-[680px]">
                  <table className="w-full border-separate border-spacing-0 text-sm">
                    <thead>
                      <tr className="text-center">
                        {[
                          "نوع",
                          "شماره",
                          "مخاطب",
                          "وضعیت",
                          "مدت",
                          "زمان",
                        ].map((h) => (
                          <th
                            key={h}
                            className="border-b bg-muted/30 px-3 py-2.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground first:rounded-s-2xl last:rounded-e-2xl"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(calls ?? []).map((c) => {
                        const st = CALL_STATUS[c.status ?? ""] ?? {
                          label: c.status ?? "—",
                          cls: "bg-slate-500/10 text-slate-600 ring-slate-500/30",
                          dot: "bg-slate-500",
                        };
                        const contactName = c.contactName || null;
                        const dt = new Date(c.createdAt);
                        return (
                          <tr
                            key={c._id}
                            className="group transition-colors hover:bg-muted/40"
                          >
                            <td className="border-b border-border/50 px-3 py-2.5 text-center">
                              {c.direction === "inbound" ? (
                                <span className="inline-flex size-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                  <PhoneIncoming className="size-4" />
                                </span>
                              ) : (
                                <span className="inline-flex size-8 items-center justify-center rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                  <PhoneOutgoing className="size-4" />
                                </span>
                              )}
                            </td>
                            <td className="border-b border-border/50 px-3 py-2.5 text-center">
                              <span
                                dir="ltr"
                                className="inline-block rounded-lg bg-muted/60 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums tracking-wide"
                              >
                                {c.callerNumber}
                              </span>
                            </td>
                            <td className="border-b border-border/50 px-3 py-2.5 text-center">
                              {contactName ? (
                                <span className="inline-flex items-center gap-2">
                                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                                    {initialsOf(contactName)}
                                  </span>
                                  <span className="max-w-[140px] truncate text-start font-medium">
                                    {contactName}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-muted-foreground/60">
                                  —
                                </span>
                              )}
                            </td>
                            <td className="border-b border-border/50 px-3 py-2.5 text-center">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap",
                                  st.cls,
                                )}
                              >
                                <span
                                  className={cn(
                                    "size-1.5 rounded-full",
                                    st.dot,
                                    (c.status === "ringing" ||
                                      c.status === "in-progress") &&
                                      "animate-pulse",
                                  )}
                                />
                                {st.label}
                              </span>
                            </td>
                            <td className="border-b border-border/50 px-3 py-2.5 text-center">
                              <span
                                dir="ltr"
                                className="font-mono text-xs tabular-nums text-muted-foreground"
                              >
                                {formatDuration(c.duration)}
                              </span>
                            </td>
                            <td className="border-b border-border/50 px-3 py-2.5 text-center whitespace-nowrap">
                              <div className="text-xs font-medium">
                                {formatJalali(dt)}
                              </div>
                              <div
                                dir="ltr"
                                className="text-[11px] tabular-nums text-muted-foreground"
                              >
                                {toFaDigits(
                                  `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* floating hint when chrome is hidden outside fullscreen */}
        {anyHidden && !fullscreen && (
          <div className="fixed bottom-4 start-1/2 z-50 -translate-x-1/2">
            <div className="flex items-center gap-2 rounded-full border bg-background/90 px-4 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur">
              <MonitorX className="size-3.5" />
              برخی از بخش‌های پنل مخفی است — از دکمه‌های بالای صفحه بازگردانید.
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
