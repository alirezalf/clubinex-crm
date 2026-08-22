/**
 * TablePaginationBar — compact RTL pagination bar with item count, page
 * navigation and a page-size selector, so large datasets stay navigable.
 */
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toFaDigits } from "@/lib/jalali";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

interface Props {
  page: number;
  setPage: (page: number) => void;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  pageSize: number;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export function TablePaginationBar({
  page,
  setPage,
  totalPages,
  total,
  from,
  to,
  pageSize,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}: Props) {
  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-3 py-2.5 text-xs text-muted-foreground">
      <div className="flex items-center gap-2">
        <span>
          نمایش {toFaDigits(from)} تا {toFaDigits(to)} از {toFaDigits(total)}
        </span>
        {onPageSizeChange && total > 10 && (
          <Select
            value={String(pageSize)}
            onValueChange={(v) => onPageSizeChange(Number(v))}
          >
            <SelectTrigger className="h-7 w-[72px] rounded-lg text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {toFaDigits(s)} مورد
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg"
          disabled={page <= 1}
          onClick={() => setPage(1)}
          title="صفحه اول"
        >
          <ChevronsRight className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          title="قبلی"
        >
          <ChevronRight className="size-4" />
        </Button>
        <span className="min-w-[72px] text-center font-medium">
          صفحه {toFaDigits(page)} از {toFaDigits(totalPages)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg"
          disabled={page >= totalPages}
          onClick={() => setPage(page + 1)}
          title="بعدی"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg"
          disabled={page >= totalPages}
          onClick={() => setPage(totalPages)}
          title="صفحه آخر"
        >
          <ChevronsLeft className="size-4" />
        </Button>
      </div>
    </div>
  );
}
