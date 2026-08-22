/**
 * ماژول HeroSlider.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SLIDE_ACCENTS, SLIDE_FONTS, type HeroSlide } from "@/lib/slides";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Headset,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

type Variant = {
  enter: { x?: number; opacity?: number; scale?: number };
  center: { x?: number; opacity?: number; scale?: number };
  exit: { x?: number; opacity?: number; scale?: number };
};

function slideVariant(effect: string): Variant {
  switch (effect) {
    case "slide":
      return {
        enter: { x: 90, opacity: 0 },
        center: { x: 0, opacity: 1 },
        exit: { x: -90, opacity: 0 },
      };
    case "zoom":
      return {
        enter: { scale: 0.92, opacity: 0 },
        center: { scale: 1, opacity: 1 },
        exit: { scale: 1.06, opacity: 0 },
      };
    case "kenburns":
    case "fade":
    default:
      return {
        enter: { opacity: 0 },
        center: { opacity: 1 },
        exit: { opacity: 0 },
      };
  }
}

export function HeroSlider({
  slides,
  isAuthenticated,
  brandName,
}: {
  slides: HeroSlide[] | undefined;
  isAuthenticated: boolean;
  brandName: string;
}) {
  const items = slides ?? [];
  const count = items.length;
  const [index, setIndex] = useState(0);

  // Keep the index valid when slides are loaded or edited.
  useEffect(() => {
    if (count === 0) return;
    setTimeout(() => {
      setIndex((i) => Math.min(i, count - 1));
    }, 0);
  }, [count]);

  // Auto-advance.
  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6500);
    return () => clearInterval(id);
  }, [count]);

  const go = (dir: number) => {
    if (count <= 1) return;
    setIndex((i) => (i + dir + count) % count);
  };

  const openLiveChat = () =>
    window.dispatchEvent(new CustomEvent("clubinex:open-chat"));

  if (slides === undefined) {
    return (
      <section className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900" />
        <div className="relative mx-auto w-full max-w-3xl space-y-6 px-4 text-center">
          <Skeleton className="mx-auto h-9 w-56 rounded-full bg-white/10" />
          <Skeleton className="mx-auto h-14 w-full max-w-xl rounded-2xl bg-white/10" />
          <Skeleton className="mx-auto h-14 w-3/4 rounded-2xl bg-white/10" />
          <Skeleton className="mx-auto h-5 w-2/3 rounded-xl bg-white/10" />
        </div>
      </section>
    );
  }

  if (count === 0) {
    return (
      <section className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500">
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="relative mx-auto max-w-3xl px-4 text-center text-white">
          <Badge className="mb-6 gap-1.5 border-white/25 bg-white/10 px-4 py-1.5 text-sm text-white backdrop-blur">
            <Sparkles className="size-3.5" />
            باشگاه مشتریان {brandName}
          </Badge>
          <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight drop-shadow sm:text-6xl">
            همه ارتباطات باشگاه شما، در یک سامانه
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-white/85 sm:text-lg">
            از پنل مدیریت یک اسلایدر اختصاصی برای این بخش بسازید — متن، تصویر،
            فونت و افکت کاملاً قابل تنظیم است.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              asChild
              className="rounded-full bg-white px-7 text-slate-900 hover:bg-white/90"
            >
              <Link
                to={
                  isAuthenticated ? "/dashboard" : "/auth?returnTo=/dashboard"
                }
              >
                {isAuthenticated ? "ورود به داشبورد" : "شروع رایگان"}
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const active = items[index];
  const effect = active.effect || "fade";
  const variants = slideVariant(effect);
  const fontFamily = SLIDE_FONTS[active.font || "default"]?.family || undefined;
  const gradient =
    SLIDE_ACCENTS[active.accent || "indigo"]?.gradient ||
    SLIDE_ACCENTS.indigo.gradient;

  return (
    <section className="relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden">
      {/* background */}
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={active._id}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="absolute inset-0"
        >
          {active.image ? (
            <>
              <motion.img
                src={active.image}
                alt={active.title}
                className="h-full w-full object-cover"
                animate={
                  effect === "kenburns" ? { scale: [1, 1.09] } : undefined
                }
                transition={
                  effect === "kenburns"
                    ? { duration: 9, ease: "easeOut" }
                    : undefined
                }
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/55 to-slate-950/40" />
            </>
          ) : (
            <div className={cn("absolute inset-0 bg-gradient-to-br", gradient)}>
              <div className="bg-grid absolute inset-0 opacity-20" />
              <div className="absolute -top-24 start-1/4 h-96 w-96 rounded-full bg-white/20 blur-3xl" />
              <div className="absolute bottom-0 end-1/4 h-96 w-96 rounded-full bg-black/10 blur-3xl" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active._id}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative mx-auto w-full max-w-5xl px-4 py-24 text-center text-white sm:px-6"
          style={{ fontFamily }}
        >
          <Badge className="mb-6 gap-1.5 border-white/25 bg-white/10 px-4 py-1.5 text-sm text-white backdrop-blur">
            <Sparkles className="size-3.5" />
            باشگاه مشتریان {brandName}
          </Badge>

          {active.emoji && (
            <div className="mb-4 text-5xl drop-shadow">{active.emoji}</div>
          )}

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.2] tracking-tight drop-shadow-md sm:text-6xl">
            {active.title}
          </h1>

          {active.subtitle && (
            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-white/85 sm:text-lg">
              {active.subtitle}
            </p>
          )}

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              asChild
              className="rounded-full bg-white px-7 text-slate-900 shadow-lg hover:bg-white/90"
            >
              <Link
                to={
                  active.ctaLink ||
                  (isAuthenticated ? "/dashboard" : "/auth?returnTo=/dashboard")
                }
              >
                {active.ctaText ||
                  (isAuthenticated ? "ورود به داشبورد" : "شروع رایگان")}
                <ArrowLeft className="size-4" />
              </Link>
            </Button>

            {active.secondaryText && (
              <Button
                size="lg"
                variant="outline"
                asChild
                className="rounded-full border-white/40 bg-white/10 px-7 text-white backdrop-blur hover:bg-white/20"
              >
                <Link to={active.secondaryLink || "/catalog"}>
                  {active.secondaryText}
                </Link>
              </Button>
            )}

            <Button
              size="lg"
              variant="ghost"
              onClick={openLiveChat}
              className="rounded-full px-7 text-white hover:bg-white/10"
            >
              <Headset className="size-4" />
              پشتیبانی زنده
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* controls */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="اسلاید قبلی"
            className="absolute start-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white backdrop-blur transition-colors hover:bg-white/25 sm:start-8"
          >
            <ChevronRight className="size-6" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="اسلاید بعدی"
            className="absolute end-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white backdrop-blur transition-colors hover:bg-white/25 sm:end-8"
          >
            <ChevronLeft className="size-6" />
          </button>

          <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {items.map((s, i) => (
              <button
                key={s._id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`اسلاید ${i + 1}`}
                className={cn(
                  "h-2.5 rounded-full transition-all duration-300",
                  i === index
                    ? "w-8 bg-white"
                    : "w-2.5 bg-white/40 hover:bg-white/70",
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
