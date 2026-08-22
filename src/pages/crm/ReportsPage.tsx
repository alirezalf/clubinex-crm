/**
 * گزارش‌گیری و آمار پیشرفته سیستم
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { BarChart3, ShieldAlert, Trophy } from "lucide-react";

const STAGE_BAR: Record<string, string> = {
  initial: "bg-slate-400",
  qualified: "bg-sky-400",
  needs_analysis: "bg-indigo-400",
  proposal: "bg-violet-400",
  negotiation: "bg-amber-400",
  won: "bg-emerald-400",
  lost: "bg-rose-400",
};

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

function ReportsConsole() {
  const rawFunnel = useQuery(api.crm.funnel);
  const rawMonthly = useQuery(api.crm.salesByMonth);
  const rawSources = useQuery(api.crm.leadsBySource);
  const rawTop = useQuery(api.crm.topAccounts);

  const funnel = rawFunnel ?? [];
  const monthly = rawMonthly ?? [];
  const sources = rawSources ?? [];
  const top = rawTop ?? [];

  const funnelMax = Math.max(1, ...funnel.map((f) => f.value));
  const monthMax = Math.max(
    1,
    ...monthly.map((m) => Math.max(m.deals, m.orders)),
  );
  const sourceMax = Math.max(1, ...sources.map((s) => s.count));
  const totalPipeline = funnel.reduce((s, f) => s + f.value, 0);

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-sm font-semibold text-primary">فروش و CRM</p>
        <h1 className="mt-1 flex items-center gap-2 text-3xl font-extrabold tracking-tight">
          <BarChart3 className="size-7 text-primary" />
          گزارش‌ها
        </h1>
        <p className="mt-2 text-muted-foreground">
          قیف فروش، عملکرد ماهانه، منابع سرنخ و مشتریان برتر.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* funnel */}
        <section className="glass rounded-3xl p-6">
          <h2 className="mb-1 text-lg font-bold">قیف فروش</h2>
          <p className="mb-4 text-xs text-muted-foreground">
            ارزش کل لوله فروش:{" "}
            <b className="text-primary">{formatPrice(totalPipeline)}</b> تومان
          </p>
          <div className="space-y-3">
            {funnel.map((f) => (
              <div key={f.stage}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium">{f.label}</span>
                  <span className="text-muted-foreground">
                    {f.count} فرصت · {formatPrice(f.value)}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      STAGE_BAR[f.stage] ?? "bg-primary",
                    )}
                    style={{ width: `${(f.value / funnelMax) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* monthly sales */}
        <section className="glass rounded-3xl p-6">
          <h2 className="mb-4 text-lg font-bold">فروش ماهانه (۶ ماه اخیر)</h2>
          <div className="flex items-end justify-between gap-2">
            {monthly.map((m) => (
              <div
                key={m.key}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[10px] font-bold text-primary">
                  {formatPrice(m.deals + m.orders).slice(0, 6)}…
                </span>
                <div className="flex w-full items-end justify-center gap-1">
                  <div
                    className="w-3 rounded-t bg-violet-400/80"
                    style={{
                      height: `${Math.max(2, (m.deals / monthMax) * 90)}px`,
                    }}
                    title={`فرصت‌های برنده: ${formatPrice(m.deals)}`}
                  />
                  <div
                    className="w-3 rounded-t bg-emerald-400/80"
                    style={{
                      height: `${Math.max(2, (m.orders / monthMax) * 90)}px`,
                    }}
                    title={`سفارش‌های پرداخت‌شده: ${formatPrice(m.orders)}`}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {m.label.split(" ")[0]}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-violet-400/80" />
              فرصت‌های برنده
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-emerald-400/80" />
              سفارش‌های پرداخت‌شده
            </span>
          </div>
        </section>

        {/* lead sources */}
        <section className="glass rounded-3xl p-6">
          <h2 className="mb-4 text-lg font-bold">سرنخ‌ها بر اساس منبع</h2>
          {sources.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              داده‌ای ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3">
              {sources.map((s) => (
                <div key={s.source}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">{s.label}</span>
                    <span className="font-bold">{s.count} سرنخ</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-primary/80"
                      style={{ width: `${(s.count / sourceMax) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* top accounts */}
        <section className="glass rounded-3xl p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Trophy className="size-5 text-amber-500" />
            شرکت‌های برتر (ارزش فرصت‌های باز)
          </h2>
          {top.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              داده‌ای ثبت نشده است.
            </p>
          ) : (
            <ol className="space-y-2.5">
              {top.map((a, i) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                        i === 0
                          ? "bg-amber-400/25 text-amber-700"
                          : i === 1
                            ? "bg-slate-400/25 text-slate-600"
                            : i === 2
                              ? "bg-orange-400/25 text-orange-700"
                              : "bg-primary/10 text-primary",
                      )}
                    >
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-bold">{a.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.deals} فرصت
                      </p>
                    </div>
                  </div>
                  <span className="font-extrabold text-primary">
                    {formatPrice(a.value)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </AppShell>
  );
}
