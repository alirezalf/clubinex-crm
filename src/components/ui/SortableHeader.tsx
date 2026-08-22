/**
 * SortableHeader — a clickable <th> that toggles sorting for a table column.
 */
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SortDir } from "@/hooks/use-table";

interface Props {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  align?: "start" | "center" | "end";
  className?: string;
}

export function SortableHeader({
  label,
  active,
  dir,
  onClick,
  align = "center",
  className,
}: Props) {
  return (
    <th
      className={cn(
        "px-3 py-2.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground",
        align === "start" && "text-start",
        align === "end" && "text-end",
        className,
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-1 transition-colors hover:text-foreground",
          active && "text-primary",
        )}
        title="مرتب‌سازی"
      >
        {label}
        {active ? (
          dir === "asc" ? (
            <ArrowUp className="size-3.5" />
          ) : (
            <ArrowDown className="size-3.5" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 opacity-40" />
        )}
      </button>
    </th>
  );
}
