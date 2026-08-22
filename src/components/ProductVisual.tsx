/**
 * ماژول ProductVisual.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { cn } from "@/lib/utils";

const ACCENT_GRADIENTS: Record<string, string> = {
  gold: "from-amber-200 via-amber-100 to-yellow-50",
  sky: "from-sky-200 via-sky-100 to-blue-50",
  indigo: "from-indigo-200 via-indigo-100 to-violet-50",
  violet: "from-violet-200 via-violet-100 to-fuchsia-50",
  night: "from-slate-300 via-indigo-200 to-violet-100",
  teal: "from-teal-200 via-teal-100 to-emerald-50",
  ink: "from-slate-200 via-slate-100 to-indigo-50",
  rose: "from-rose-200 via-rose-100 to-pink-50",
  cyan: "from-cyan-200 via-cyan-100 to-sky-50",
};

export function ProductVisual({
  emoji,
  accent,
  className,
  emojiClassName,
}: {
  emoji?: string;
  accent?: string;
  className?: string;
  emojiClassName?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-gradient-to-br",
        ACCENT_GRADIENTS[accent || "indigo"] || ACCENT_GRADIENTS.indigo,
        className,
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.7),transparent_55%)]" />
      <span className={cn("relative drop-shadow-sm", emojiClassName)}>
        {emoji || "✦"}
      </span>
    </div>
  );
}
