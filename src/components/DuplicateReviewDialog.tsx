/**
 * DuplicateReviewDialog — shown when a new lead/contact/account looks like an
 * existing record. Lists the matches and lets the operator decide: the system
 * warns (never silently blocks, never blindly allows).
 */
import type { DuplicateMatch } from "@/convex/duplicates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, Loader2, UserRound } from "lucide-react";
import { toFaDigits } from "@/lib/jalali";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  duplicates: DuplicateMatch[];
  entityLabel: string;
  onProceed: () => void;
  proceeding?: boolean;
}

export function DuplicateReviewDialog({
  open,
  onOpenChange,
  duplicates,
  entityLabel,
  onProceed,
  proceeding = false,
}: Props) {
  const high = duplicates.filter((d) => d.severity === "high").length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-amber-500/15 text-amber-600">
              <AlertTriangle className="size-4" />
            </span>
            {toFaDigits(duplicates.length)} مورد مشابه پیدا شد
          </DialogTitle>
          <DialogDescription>
            {entityLabel} که در حال ثبت آن هستید با {toFaDigits(high)}{" "}
            رکوردِ مشابهِ قوی (شماره/ایمیل یکسان) هم‌خوانی دارد. بررسی کنید و
            سپس تصمیم بگیرید — ثبت همچنان ممکن است.
          </DialogDescription>
        </DialogHeader>

        <div className="scrollbar-hide max-h-64 space-y-2 overflow-y-auto">
          {duplicates.map((d) => (
            <div
              key={d._id}
              className="flex items-start gap-3 rounded-2xl border bg-background/50 p-3"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <UserRound className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold">{d.label}</p>
                  <Badge
                    variant={d.severity === "high" ? "default" : "secondary"}
                    className="text-[10px]"
                  >
                    {d.severity === "high" ? "مشابه قوی" : "مشابه ضعیف"}
                  </Badge>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {d.sub}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {d.reasons.map((r) => (
                    <span
                      key={r}
                      className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={proceeding}
          >
            انصراف و بررسی
          </Button>
          <Button onClick={onProceed} disabled={proceeding}>
            {proceeding && <Loader2 className="size-4 animate-spin" />}
            ثبت به هر حال
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
