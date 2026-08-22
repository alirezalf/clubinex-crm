/**
 * گزارش‌گیری و آمار پیشرفته سیستم
 * شامل: فروش، سرنخ‌ها، فرصت‌ها، فعالیت‌ها، تماس‌ها
 * با فیلتر تاریخ شمسی و خروجی چاپ/اکسل
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { JalaliDateField } from "@/components/JalaliDateField";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { dateToIso, isoToDate, toJalali, toFaDigits } from "@/lib/jalali";
import { formatPrice, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { useState, useMemo } from "react";
import {
  BarChart3,
  ShieldAlert,
  Trophy,
  Phone,
  Target,
  Users,
  CalendarClock,
  Download,
  Printer,
} from "lucide-react";

const STAGE_LABELS: Record<string, string> = {
  initial: "ابتدایی",
  qualified: "واجد شرایط",
  needs_analysis: "نیازسنجی",
  proposal: "پیشنهاد",
  negotiation: "مذاکره",
  won: "برنده",
  lost: "باخته",
};

const STAGE_BAR: Record<string, string> = {
  initial: "bg-slate-400",
  qualified: "bg-sky-400",
  needs_analysis: "bg-indigo-400",
  proposal: "bg-violet-400",
  negotiation: "bg-amber-400",
  won: "bg-emerald-400",
  lost: "bg-rose-400",
};

const LEAD_STATUS_LABELS: Record<string, string> = {
  new: "جدید",
  contacted: "تماس گرفته شده",
  qualified: "تأیید شده",
  unqualified: "نامعتبر",
};

function toJalaliStr(dateMs: number): string {
  try {
    const j = toJalali(new Date(dateMs));
    return `${toFaDigits(String(j.jy))}/${toFaDigits(String(j.jm).padStart(2, "0"))}/${toFaDigits(String(j.jd).padStart(2, "0"))}`;
  } catch {
    return "";
  }
}

export default function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص تیم فروش باشگاه است.
          </p>
        </div>
      </AppShell>
    );
  }

  return <ReportsConsole />;
}

const TABS = [
  { id: "sales", label: "فروش", icon: BarChart3 },
  { id: "leads", label: "سرنخ‌ها", icon: Users },
  { id: "potentials", label: "فرصت‌ها", icon: Target },
  { id: "activities", label: "فعالیت‌ها", icon: CalendarClock },
  { id: "calls", label: "تماس‌ها", icon: Phone },
];

function ReportsConsole() {
  const [tab, setTab] = useState("sales");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-sm font-semibold text-primary">فروش و CRM</p>
        <h1 className="mt-1 flex items-center gap-2 text-3xl font-extrabold tracking-tight">
          <BarChart3 className="size-7 text-primary" />
          گزارش‌ها
        </h1>
        <p className="mt-2 text-muted-foreground">
          گزارش‌های جامع فروش، سرنخ، فرصت، فعالیت و تماس با امکان فیلتر تاریخ و خروجی.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? "default" : "outline"}
            className="rounded-full text-xs gap-1.5"
            onClick={() => setTab(t.id)}
          >
            <t.icon className="size-3.5" />
            {t.label}
          </Button>
        ))}
      </div>

      {/* Date range filter (for non-sales tabs) */}
      {tab !== "sales" && (
        <div className="mb-5 flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">از تاریخ</label>
            <JalaliDateField
              value={isoToDate(dateFrom)}
              onChange={(d) => setDateFrom(dateToIso(d))}
              placeholder="از تاریخ"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">تا تاریخ</label>
            <JalaliDateField
              value={isoToDate(dateTo)}
              onChange={(d) => setDateTo(dateToIso(d))}
              placeholder="تا تاریخ"
            />
          </div>
          {(dateFrom || dateTo) && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => { setDateFrom(""); setDateTo(""); }}
            >
              پاک کردن فیلتر
            </Button>
          )}
        </div>
      )}

      {tab === "sales" && <SalesReport />}
      {tab === "leads" && <LeadsReport dateFrom={dateFrom} dateTo={dateTo} />}
      {tab === "potentials" && <PotentialsReport dateFrom={dateFrom} dateTo={dateTo} />}
      {tab === "activities" && <ActivitiesReport dateFrom={dateFrom} dateTo={dateTo} />}
      {tab === "calls" && <CallsReport dateFrom={dateFrom} dateTo={dateTo} />}
    </AppShell>
  );
}

/** Helper: check if a timestamp falls within the date range. */
function inRange(ts: number, from: string, to: string): boolean {
  if (!from && !to) return true;
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  if (from) {
    const f = new Date(from);
    f.setHours(0, 0, 0, 0);
    if (d < f) return false;
  }
  if (to) {
    const t = new Date(to);
    t.setHours(23, 59, 59, 999);
    if (d > t) return false;
  }
  return true;
}

function ExportButtons({ onPrint, onCsv }: { onPrint: () => void; onCsv: () => void }) {
  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" className="gap-1 rounded-full" onClick={onCsv}>
        <Download className="size-3.5" />
        خروجی CSV
      </Button>
      <Button size="sm" variant="outline" className="gap-1 rounded-full" onClick={onPrint}>
        <Printer className="size-3.5" />
        چاپ
      </Button>
    </div>
  );
}

/* ─── Sales Report ──────────────────────────────────────── */
function SalesReport() {
  const rawFunnel = useQuery(api.crm.funnel);
  const rawMonthly = useQuery(api.crm.salesByMonth);
  const rawSources = useQuery(api.crm.leadsBySource);
  const rawTop = useQuery(api.crm.topAccounts);

  const funnel = rawFunnel ?? [];
  const monthly = rawMonthly ?? [];
  const sources = rawSources ?? [];
  const top = rawTop ?? [];

  const funnelMax = Math.max(1, ...funnel.map((f) => f.value));
  const monthMax = Math.max(1, ...monthly.map((m) => Math.max(m.deals, m.orders)));
  const sourceMax = Math.max(1, ...sources.map((s) => s.count));
  const totalPipeline = funnel.reduce((s, f) => s + f.value, 0);

  const handlePrint = () => window.print();
  const handleCsv = () => {
    const lines = ["مرحله,تعداد,ارزش"];
    for (const f of funnel) lines.push(`${f.label},${f.count},${f.value}`);
    lines.push("");
    lines.push("ماه,فرصت‌های برنده,سفارش پرداختشده");
    for (const m of monthly) lines.push(`${m.label},${m.deals},${m.orders}`);
    downloadCsv(lines.join("\n"), "sales-report.csv");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">گزارش فروش</h2>
        <ExportButtons onPrint={handlePrint} onCsv={handleCsv} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Funnel */}
        <section className="glass rounded-3xl p-6">
          <h3 className="mb-1 text-base font-bold">قیف فروش</h3>
          <p className="mb-4 text-xs text-muted-foreground">
            ارزش کل لوله فروش: <b className="text-primary">{formatPrice(totalPipeline)}</b> تومان
          </p>
          <div className="space-y-3">
            {funnel.map((f) => (
              <div key={f.stage}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium">{f.label}</span>
                  <span className="text-muted-foreground">{f.count} فرصت · {formatPrice(f.value)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
                  <div className={cn("h-full rounded-full transition-all", STAGE_BAR[f.stage] ?? "bg-primary")} style={{ width: `${(f.value / funnelMax) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Monthly Sales */}
        <section className="glass rounded-3xl p-6">
          <h3 className="mb-4 text-base font-bold">فروش ماهانه (۶ ماه اخیر)</h3>
          <div className="flex items-end justify-between gap-2">
            {monthly.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold text-primary">{formatPrice(m.deals + m.orders).slice(0, 6)}…</span>
                <div className="flex w-full items-end justify-center gap-1">
                  <div className="w-3 rounded-t bg-violet-400/80" style={{ height: `${Math.max(2, (m.deals / monthMax) * 90)}px` }} />
                  <div className="w-3 rounded-t bg-emerald-400/80" style={{ height: `${Math.max(2, (m.orders / monthMax) * 90)}px` }} />
                </div>
                <span className="text-[10px] text-muted-foreground">{m.label.split(" ")[0]}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-violet-400/80" /> فرصت‌های برنده</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-emerald-400/80" /> سفارش‌های پرداخت‌شده</span>
          </div>
        </section>

        {/* Lead Sources */}
        <section className="glass rounded-3xl p-6">
          <h3 className="mb-4 text-base font-bold">سرنخ‌ها بر اساس منبع</h3>
          {sources.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">داده‌ای ثبت نشده است.</p>
          ) : (
            <div className="space-y-3">
              {sources.map((s) => (
                <div key={s.source}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">{s.label}</span>
                    <span className="font-bold">{s.count} سرنخ</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
                    <div className="h-full rounded-full bg-primary/80" style={{ width: `${(s.count / sourceMax) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Top Accounts */}
        <section className="glass rounded-3xl p-6">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
            <Trophy className="size-5 text-amber-500" /> شرکت‌های برتر
          </h3>
          {top.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">داده‌ای ثبت نشده است.</p>
          ) : (
            <ol className="space-y-2.5">
              {top.map((a, i) => (
                <li key={a.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/5">
                  <div className="flex items-center gap-3">
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold", i === 0 ? "bg-amber-400/25 text-amber-700" : i === 1 ? "bg-slate-400/25 text-slate-600" : i === 2 ? "bg-orange-400/25 text-orange-700" : "bg-primary/10 text-primary")}>{i + 1}</span>
                    <div>
                      <p className="font-bold">{a.name}</p>
                      <p className="text-xs text-muted-foreground">{a.deals} فرصت</p>
                    </div>
                  </div>
                  <span className="font-extrabold text-primary">{formatPrice(a.value)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

/* ─── Leads Report ──────────────────────────────────────── */
function LeadsReport({ dateFrom, dateTo }: { dateFrom: string; dateTo: string }) {
  const rawLeads = useQuery(api.crm.listLeads);
  const leads = useMemo(() => rawLeads ?? [], [rawLeads]);

  const filtered = useMemo(
    () => leads.filter((l) => inRange(l.createdAt, dateFrom, dateTo)),
    [leads, dateFrom, dateTo],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of filtered) {
      counts[l.status] = (counts[l.status] || 0) + 1;
    }
    return counts;
  }, [filtered]);

  const handlePrint = () => window.print();
  const handleCsv = () => {
    const lines = ["شماره,نام,شرکت,تلفن,ایمیل,منبع,وضعیت,تاریخ"];
    for (const l of filtered) {
      lines.push(`"${l.firstName} ${l.lastName}","${l.company || ""}","${l.phone || ""}","${l.email || ""}","${l.source}","${l.status}","${toJalaliStr(l.createdAt)}"`);
    }
    downloadCsv(lines.join("\n"), "leads-report.csv");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">گزارش سرنخ‌ها ({filtered.length})</h2>
        <ExportButtons onPrint={handlePrint} onCsv={handleCsv} />
      </div>

      {/* Status summary */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(statusCounts).map(([status, count]) => (
          <Badge key={status} variant="secondary" className="rounded-full">
            {LEAD_STATUS_LABELS[status] || status}: {count}
          </Badge>
        ))}
      </div>

      {/* Table */}
      <div className="glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/60 dark:border-white/10">
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">نام</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">شرکت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">تلفن</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">منبع</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">وضعیت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">تاریخ ثبت</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l._id} className="border-b border-white/40 text-center transition-colors last:border-0 hover:bg-white/50 dark:border-white/5">
                  <td className="px-4 py-3 font-medium">{l.firstName} {l.lastName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{l.company || "—"}</td>
                  <td className="px-4 py-3" dir="ltr">{l.phone || "—"}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{l.source}</Badge></td>
                  <td className="px-4 py-3"><Badge className="text-xs">{LEAD_STATUS_LABELS[l.status] || l.status}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{toJalaliStr(l.createdAt)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">سرنخی در این بازه زمانی یافت نشد.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Potentials (Opportunities) Report ─────────────────── */
function PotentialsReport({ dateFrom, dateTo }: { dateFrom: string; dateTo: string }) {
  const rawPotentials = useQuery(api.crm.listPotentials);
  const potentials = useMemo(() => rawPotentials ?? [], [rawPotentials]);

  const filtered = useMemo(
    () => potentials.filter((p) => inRange(p.createdAt, dateFrom, dateTo)),
    [potentials, dateFrom, dateTo],
  );

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of filtered) {
      counts[p.stage] = (counts[p.stage] || 0) + 1;
    }
    return counts;
  }, [filtered]);

  const totalValue = filtered.reduce((s, p) => s + (p.amount || 0), 0);

  const handlePrint = () => window.print();
  const handleCsv = () => {
    const lines = ["عنوان,مرحله,ارزش,شرکت,تاریخ"];
    for (const p of filtered) {
      lines.push(`"${p.name}","${STAGE_LABELS[p.stage] || p.stage}","${p.amount || 0}","${p.accountName || ""}","${toJalaliStr(p.createdAt)}"`);
    }
    downloadCsv(lines.join("\n"), "potentials-report.csv");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">گزارش فرصت‌ها ({filtered.length})</h2>
        <ExportButtons onPrint={handlePrint} onCsv={handleCsv} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary" className="rounded-full">ارزش کل: {formatPrice(totalValue)}</Badge>
        {Object.entries(stageCounts).map(([stage, count]) => (
          <Badge key={stage} className={cn("rounded-full text-xs", STAGE_BAR[stage], "text-white")}>
            {STAGE_LABELS[stage] || stage}: {count}
          </Badge>
        ))}
      </div>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/60 dark:border-white/10">
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">عنوان</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">مرحله</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">ارزش</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">شرکت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p._id} className="border-b border-white/40 text-center transition-colors last:border-0 hover:bg-white/50 dark:border-white/5">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3"><Badge className={cn("text-xs", STAGE_BAR[p.stage], "text-white")}>{STAGE_LABELS[p.stage] || p.stage}</Badge></td>
                  <td className="px-4 py-3 font-bold">{formatPrice(p.amount || 0)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.accountName || "—"}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{toJalaliStr(p.createdAt)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-sm text-muted-foreground">فرصتی در این بازه زمانی یافت نشد.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Activities Report ─────────────────────────────────── */
function ActivitiesReport({ dateFrom, dateTo }: { dateFrom: string; dateTo: string }) {
  const rawActivities = useQuery(api.activities.listAll);
  const activities = useMemo(() => rawActivities ?? [], [rawActivities]);

  const filtered = useMemo(
    () => activities.filter((a) => inRange(a.dueAt, dateFrom, dateTo)),
    [activities, dateFrom, dateTo],
  );

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of filtered) {
      counts[a.type] = (counts[a.type] || 0) + 1;
    }
    return counts;
  }, [filtered]);

  const completedCount = filtered.filter((a) => a.status === "completed").length;
  const overdueCount = filtered.filter((a) => a.status !== "completed" && a.dueAt < Date.now()).length;

  const handlePrint = () => window.print();
  const handleCsv = () => {
    const lines = ["موضوع,نوع,اولویت,وضعیت,تاریخ سررسید"];
    for (const a of filtered) {
      lines.push(`"${a.subject}","${a.type}","${a.priority}","${a.status}","${toJalaliStr(a.dueAt)}"`);
    }
    downloadCsv(lines.join("\n"), "activities-report.csv");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">گزارش فعالیت‌ها ({filtered.length})</h2>
        <ExportButtons onPrint={handlePrint} onCsv={handleCsv} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary" className="rounded-full">انجام شده: {completedCount}</Badge>
        <Badge variant="destructive" className="rounded-full">عقب افتاده: {overdueCount}</Badge>
        {Object.entries(typeCounts).map(([type, count]) => (
          <Badge key={type} variant="outline" className="rounded-full text-xs">{type}: {count}</Badge>
        ))}
      </div>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/60 dark:border-white/10">
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">موضوع</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">نوع</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">اولویت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">وضعیت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">تاریخ سررسید</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a._id} className={cn("border-b border-white/40 text-center transition-colors last:border-0 hover:bg-white/50 dark:border-white/5", a.status !== "completed" && a.dueAt < Date.now() && "bg-rose-50/50 dark:bg-rose-950/20")}>
                  <td className="px-4 py-3 font-medium">{a.subject}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{a.type}</Badge></td>
                  <td className="px-4 py-3 text-xs">{a.priority === "high" ? "بالا" : a.priority === "low" ? "کم" : "عادی"}</td>
                  <td className="px-4 py-3"><Badge className="text-xs">{a.status}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{toJalaliStr(a.dueAt)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-sm text-muted-foreground">فعالیتی در این بازه زمانی یافت نشد.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── Calls Report ──────────────────────────────────────── */
function CallsReport({ dateFrom, dateTo }: { dateFrom: string; dateTo: string }) {
  const rawCalls = useQuery(api.telephony.listCallLogs);
  const calls = useMemo(() => (rawCalls ?? []) as any[], [rawCalls]);

  const filtered = useMemo(
    () => calls.filter((c: any) => inRange(c.createdAt, dateFrom, dateTo)),
    [calls, dateFrom, dateTo],
  );

  const totalCalls = filtered.length;
  const inboundCount = filtered.filter((c: any) => c.direction === "inbound").length;
  const outboundCount = filtered.filter((c: any) => c.direction === "outbound").length;

  const handlePrint = () => window.print();
  const handleCsv = () => {
    const lines = ["شماره تماس‌گیرنده,شماره مقصد,جهت,وضعیت,مدت,تاریخ"];
    for (const c of filtered) {
      lines.push(`"${c.from || ""}","${c.to || ""}","${c.direction || ""}","${c.status || ""}","${c.duration || 0}","${toJalaliStr(c.createdAt)}"`);
    }
    downloadCsv(lines.join("\n"), "calls-report.csv");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">گزارش تماس‌ها ({totalCalls})</h2>
        <ExportButtons onPrint={handlePrint} onCsv={handleCsv} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary" className="rounded-full">کل تماس‌ها: {totalCalls}</Badge>
        <Badge className="rounded-full bg-sky-500/15 text-sky-600">ورودی: {inboundCount}</Badge>
        <Badge className="rounded-full bg-emerald-500/15 text-emerald-600">خروجی: {outboundCount}</Badge>
      </div>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/60 dark:border-white/10">
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">شماره تماس‌گیرنده</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">شماره مقصد</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">جهت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">وضعیت</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">مدت (ثانیه)</th>
                <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c: any) => (
                <tr key={c._id} className="border-b border-white/40 text-center transition-colors last:border-0 hover:bg-white/50 dark:border-white/5">
                  <td className="px-4 py-3 font-mono text-xs" dir="ltr">{c.from || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs" dir="ltr">{c.to || "—"}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{c.direction === "inbound" ? "ورودی" : "خروجی"}</Badge></td>
                  <td className="px-4 py-3"><Badge className="text-xs">{c.status || "—"}</Badge></td>
                  <td className="px-4 py-3">{c.duration || 0}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{toJalaliStr(c.createdAt)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">تماسی در این بازه زمانی یافت نشد.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ─── CSV Download Helper ───────────────────────────────── */
function downloadCsv(csvContent: string, filename: string) {
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
