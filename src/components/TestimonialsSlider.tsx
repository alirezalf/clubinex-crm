/**
 * ماژول TestimonialsSlider.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { Skeleton } from "@/components/ui/skeleton";
import { SLIDE_ACCENTS, type Testimonial } from "@/lib/slides";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { useEffect, useState } from "react";

export function TestimonialsSlider({
  items,
}: {
  items: Testimonial[] | undefined;
}) {
  const list = items ?? [];
  const count = list.length;
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (count === 0) return;
    setTimeout(() => {
      setIndex((i) => Math.min(i, count - 1));
    }, 0);
  }, [count]);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count]);

  if (items === undefined) {
    return (
      <div className="glass rounded-3xl p-8 sm:p-10">
        <Skeleton className="h-6 w-40 rounded-lg" />
        <Skeleton className="mt-5 h-16 w-full rounded-2xl" />
        <Skeleton className="mt-4 h-4 w-32 rounded-lg" />
      </div>
    );
  }

  if (count === 0) return null;

  const active = list[index];
  const gradient =
    SLIDE_ACCENTS[active.accent || "indigo"]?.gradient ||
    SLIDE_ACCENTS.indigo.gradient;
  const rating = Math.max(0, Math.min(5, active.rating ?? 5));

  return (
    <div className="glass relative overflow-hidden rounded-3xl p-8 sm:p-12">
      <div
        aria-hidden
        className={cn(
          "absolute -top-20 start-1/4 h-56 w-56 rounded-full bg-gradient-to-br opacity-25 blur-3xl",
          gradient,
        )}
      />

      <div className="relative mx-auto max-w-3xl text-center">
        <Quote className="mx-auto size-9 text-primary/40" />

        <div className="relative min-h-[9rem] sm:min-h-[8rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.blockquote
              key={active._id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="mt-5 text-lg font-medium leading-8 text-foreground sm:text-xl sm:leading-9"
            >
              «{active.quote}»
            </motion.blockquote>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={cn(
                "size-4",
                i < rating
                  ? "fill-amber-400 text-amber-400"
                  : "fill-transparent text-muted-foreground/30",
              )}
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          <span
            className={cn(
              "flex size-12 items-center justify-center rounded-full bg-gradient-to-br text-2xl shadow-lg",
              gradient,
            )}
          >
            {active.emoji || "⭐"}
          </span>
          <div className="text-start">
            <div className="font-bold text-foreground">{active.author}</div>
            {active.role && (
              <div className="text-xs text-muted-foreground">{active.role}</div>
            )}
          </div>
        </div>

        {count > 1 && (
          <div className="mt-7 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + count) % count)}
              aria-label="نظر قبلی"
              className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20"
            >
              <ChevronRight className="size-5" />
            </button>
            <div className="flex items-center gap-1.5">
              {list.map((t, i) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`نظر ${i + 1}`}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    i === index
                      ? "w-6 bg-primary"
                      : "w-2 bg-primary/25 hover:bg-primary/50",
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % count)}
              aria-label="نظر بعدی"
              className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20"
            >
              <ChevronLeft className="size-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
