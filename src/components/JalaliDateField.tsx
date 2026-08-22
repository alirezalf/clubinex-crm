/**
 * JalaliDateField — a compact date field (like a native date input) that opens
 * the Jalali calendar in a popover only when clicked. Keeps forms clean and
 * consistent with the app's Jalali calendar.
 */
import { JalaliDatePicker } from "@/components/JalaliDatePicker";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatJalaliLong } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

interface Props {
  value?: Date | null;
  onChange: (date: Date) => void;
  minDate?: Date;
  placeholder?: string;
  className?: string;
  /** Align the popover calendar (default: start). */
  align?: "start" | "center" | "end";
}

export function JalaliDateField({
  value,
  onChange,
  minDate,
  placeholder = "انتخاب تاریخ",
  className,
  align = "start",
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "h-10 w-full justify-start gap-2 rounded-xl px-3 font-normal",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-start">
            {value ? formatJalaliLong(value) : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-auto rounded-2xl border bg-popover p-3 shadow-lg"
      >
        <JalaliDatePicker
          value={value ?? undefined}
          onChange={(d) => {
            onChange(d);
            setOpen(false);
          }}
          minDate={minDate}
        />
      </PopoverContent>
    </Popover>
  );
}
