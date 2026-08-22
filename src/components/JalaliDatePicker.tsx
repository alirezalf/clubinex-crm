/**
 * ماژول JalaliDatePicker.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import {
  fromJalali,
  jalaliMonthLength,
  jalaliMonthStartWeekday,
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  toFaDigits,
  toJalali,
} from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

interface Props {
  value?: Date;
  onChange: (date: Date) => void;
  minDate?: Date;
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function JalaliDatePicker({ value, onChange, minDate }: Props) {
  const today = new Date();
  const initial = value ?? today;
  const initialJ = toJalali(initial);
  const [viewYear, setViewYear] = useState(initialJ.jy);
  const [viewMonth, setViewMonth] = useState(initialJ.jm);

  const startWeekday = jalaliMonthStartWeekday(viewYear, viewMonth);
  const length = jalaliMonthLength(viewYear, viewMonth);

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= length; d++) cells.push(d);

  return (
    <div className="w-full select-none">
      {/* header */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/70 hover:text-foreground"
          aria-label="ماه قبل"
        >
          <ChevronRight className="size-4" />
        </button>
        <div className="text-sm font-bold">
          {JALALI_MONTHS[viewMonth - 1]}{" "}
          <span className="text-primary">{toFaDigits(viewYear)}</span>
        </div>
        <button
          type="button"
          onClick={nextMonth}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/70 hover:text-foreground"
          aria-label="ماه بعد"
        >
          <ChevronLeft className="size-4" />
        </button>
      </div>

      {/* weekday row */}
      <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
        {JALALI_WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      {/* days */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />;

          const date = fromJalali(viewYear, viewMonth, d);
          const disabled = minDate ? date.getTime() < minDate.getTime() : false;
          const isToday = isSameDay(date, today);
          const isSelected = value ? isSameDay(date, value) : false;

          return (
            <button
              key={d}
              type="button"
              disabled={disabled}
              onClick={() => onChange(date)}
              className={cn(
                "flex size-9 items-center justify-center rounded-full text-sm transition-all",
                disabled && "cursor-not-allowed text-muted-foreground/30",
                !disabled &&
                  !isSelected &&
                  "text-foreground hover:bg-primary/10 hover:text-primary",
                isToday && !isSelected && "ring-1 ring-inset ring-primary/40",
                isSelected &&
                  "bg-primary font-semibold text-primary-foreground shadow-md",
              )}
            >
              {toFaDigits(d)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
