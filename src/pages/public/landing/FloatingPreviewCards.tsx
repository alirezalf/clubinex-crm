import {
  CalendarCheck,
  CheckCircle2,
  MessageCircle,
  BarChart3,
} from "lucide-react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TiltCard } from "./TiltCard";
import { toFaDigits } from "@/lib/jalali";

interface FloatingPreviewCardsProps {
  landingStats: any;
  todayJalali: string;
  openLiveChat: () => void;
  chatDemo: any;
  chartBars: any;
  monthly: any[];
  growthPositive: boolean;
  growthPct: number;
}

export function FloatingPreviewCards({
  landingStats,
  todayJalali,
  openLiveChat,
  chatDemo,
  chartBars,
  monthly,
  growthPositive,
  growthPct,
}: FloatingPreviewCardsProps) {
  return (
    <section
      id="preview"
      className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 sm:pt-32"
    >
      <div className="relative mx-auto grid max-w-6xl items-stretch gap-6 sm:grid-cols-3">
        {/* Booking Card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="flex h-full"
        >
          <TiltCard
            intensity={6}
            className="glass w-full rounded-3xl border border-white/30 p-7 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:shadow-black/30"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-primary">
                <div className="rounded-lg bg-primary/10 p-1.5">
                  <CalendarCheck className="size-4" />
                </div>
                رزرو امروز
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                {landingStats === undefined
                  ? "…"
                  : `${toFaDigits(landingStats.bookingsToday)} رزرو`}
              </span>
            </div>
            {landingStats === undefined ? (
              <div className="mt-6 space-y-3">
                <Skeleton className="h-6 w-2/3 rounded-lg" />
                <Skeleton className="h-4 w-1/2 rounded-lg" />
                <Skeleton className="h-10 w-28 rounded-xl" />
              </div>
            ) : landingStats.nextBooking ? (
              <>
                <div className="mt-4 text-xl font-extrabold leading-snug">
                  {landingStats.nextBooking.productName}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {landingStats.nextBooking.dateJalali}
                </div>
                <div className="mt-auto pt-6 flex items-center justify-between">
                  <span className="text-2xl font-extrabold bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
                    {landingStats.nextBooking.timeSlot}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                    <CheckCircle2 className="size-3.5" />
                    تأیید شد
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 text-xl font-extrabold leading-snug">
                  برنامه امروز
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {todayJalali} — هنوز رزروی ثبت نشده
                </div>
                <div className="mt-auto pt-6 flex items-center justify-between">
                  <span className="text-2xl font-extrabold">
                    {toFaDigits(landingStats.bookingsToday)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={openLiveChat}
                  >
                    شروع گفتگو
                  </Button>
                </div>
              </>
            )}
          </TiltCard>
        </motion.div>

        {/* Live Chat Card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="flex h-full"
        >
          <TiltCard
            intensity={6}
            className="glass w-full rounded-3xl border border-white/30 p-7 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:shadow-black/30"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-primary">
              <div className="rounded-lg bg-primary/10 p-1.5">
                <MessageCircle className="size-4" />
              </div>
              گفت‌وگوی زنده
            </div>
            <div className="mt-auto space-y-3 pt-6">
              {chatDemo ? (
                <>
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="max-w-[85%] rounded-2xl rounded-tr-sm bg-white/80 px-4 py-2.5 text-sm text-foreground shadow-sm dark:bg-white/10"
                  >
                    {chatDemo.question}
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 }}
                    className="ms-auto max-w-[85%] rounded-2xl rounded-tl-sm bg-gradient-to-r from-primary to-violet-500 px-4 py-2.5 text-sm text-white shadow-lg shadow-primary/20"
                  >
                    <span className="line-clamp-3">{chatDemo.answer}</span>
                  </motion.div>
                </>
              ) : (
                <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-white/80 px-4 py-2.5 text-sm text-foreground shadow-sm dark:bg-white/10">
                  سلام! 😊 پاسخ سریع سوال‌های پرتکرار همین‌جاست.
                </div>
              )}
              <motion.div
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="ms-auto flex w-fit items-center gap-1.5 rounded-2xl rounded-tl-sm border border-primary/30 bg-primary/5 px-4 py-2.5"
              >
                <span className="typing-dot size-1.5 rounded-full bg-primary" />
                <span className="typing-dot size-1.5 rounded-full bg-primary" />
                <span className="typing-dot size-1.5 rounded-full bg-primary" />
              </motion.div>
            </div>
          </TiltCard>
        </motion.div>

        {/* Sales Chart Card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="flex h-full"
        >
          <TiltCard
            intensity={6}
            className="glass w-full rounded-3xl border border-white/30 p-7 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:shadow-black/30"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold text-primary">
              <div className="rounded-lg bg-primary/10 p-1.5">
                <BarChart3 className="size-4" />
              </div>
              نمای کلی فروش
            </div>
            <div className="mt-auto pt-6 flex h-28 items-end gap-2">
              {chartBars === undefined
                ? Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="flex-1 rounded-t-lg" />
                  ))
                : chartBars.map((b: any, i: number) => (
                    <motion.div
                      key={`${b.label}-${i}`}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${b.h}%` }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.8,
                        delay: 0.3 + i * 0.06,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="flex-1 rounded-t-lg bg-gradient-to-t from-primary/70 to-violet-400/80 shadow-lg shadow-primary/10"
                      title={`${b.label}: ${toFaDigits(b.count)} سفارش`}
                    />
                  ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              {monthly.length >= 2 && (
                <span className="min-w-0 truncate font-medium">
                  {monthly[0].label} تا {monthly[monthly.length - 1].label}
                </span>
              )}
              {landingStats !== undefined && (
                <span
                  className={cn(
                    "shrink-0 font-bold",
                    growthPositive
                      ? "text-emerald-600 dark:text-emerald-300"
                      : "text-destructive",
                  )}
                >
                  {growthPct >= 0 ? "+" : ""}
                  {toFaDigits(growthPct)}٪ رشد
                </span>
              )}
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
}
