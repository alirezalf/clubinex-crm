/**
 * ماژول JalaliClock.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { cn } from "@/lib/utils";
import { formatJalaliFull, toFaDigits } from "@/lib/jalali";
import { useEffect, useState } from "react";

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/**
 * Live solar (Jalali) clock. Shows the Persian date with weekday and a
 * ticking time (Persian digits), updating every second.
 */
export function JalaliClock({
  showDate = true,
  showSeconds = true,
  className,
}: {
  showDate?: boolean;
  showSeconds?: boolean;
  className?: string;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = toFaDigits(pad2(now.getHours()));
  const mm = toFaDigits(pad2(now.getMinutes()));
  const ss = toFaDigits(pad2(now.getSeconds()));

  return (
    <div
      className={cn("flex flex-col items-center gap-0.5", className)}
      dir="rtl"
    >
      {showDate && (
        <span className="whitespace-nowrap text-[11px] font-medium leading-none text-muted-foreground">
          {formatJalaliFull(now)}
        </span>
      )}
      <span
        className="whitespace-nowrap text-sm font-bold tabular-nums leading-none text-foreground"
        dir="ltr"
      >
        {hh}:{mm}
        {showSeconds && <span className="text-muted-foreground">:{ss}</span>}
      </span>
    </div>
  );
}
