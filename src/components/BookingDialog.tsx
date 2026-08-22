/**
 * ماژول BookingDialog.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { JalaliDateField } from "@/components/JalaliDateField";
import { Button } from "@/components/ui/button";import { Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatJalaliLong } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Product = Doc<"products">;

const TIME_SLOTS = [
  "۰۹:۰۰",
  "۱۰:۰۰",
  "۱۱:۰۰",
  "۱۲:۰۰",
  "۱۳:۰۰",
  "۱۴:۰۰",
  "۱۵:۰۰",
  "۱۶:۰۰",
  "۱۷:۰۰",
  "۱۸:۰۰",
];

interface Props {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BookingDialog({ product, open, onOpenChange }: Props) {
  const createBooking = useMutation(api.bookings.create);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [timeSlot, setTimeSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const reset = () => {
    setDate(undefined);
    setTimeSlot(null);
    setNotes("");
    setDone(false);
  };

  const handleSubmit = async () => {
    if (!date || !timeSlot) return;
    setLoading(true);
    try {
      const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(date.getDate()).padStart(2, "0")}`;
      await createBooking({
        productId: product._id,
        date: iso,
        timeSlot,
        notes: notes || undefined,
      });
      setDone(true);
      toast.success("رزرو شما ثبت شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ثبت رزرو");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent className="glass sm:max-w-md">
        {done ? (
          <div className="flex flex-col items-center py-10 text-center">
            <CheckCircle2 className="size-14 text-emerald-500" />
            <h3 className="mt-4 text-xl font-extrabold">رزرو ثبت شد</h3>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">
              {product.name} برای {date ? formatJalaliLong(date) : ""} ساعت{" "}
              {timeSlot} رزرو شد. از داشبورد می‌توانید آن را پیگیری کنید.
            </p>
            <Button
              className="mt-6 rounded-full"
              onClick={() => onOpenChange(false)}
            >
              متوجه شدم
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>رزرو: {product.name}</DialogTitle>
              <DialogDescription>
                تاریخ و ساعت موردنظرتان را انتخاب کنید.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5">
              <Label>تاریخ (شمسی)</Label>
              <JalaliDateField
                value={date}
                onChange={setDate}
                minDate={new Date()}
                placeholder="انتخاب تاریخ رزرو"
              />
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">ساعت</p>
              <div className="grid grid-cols-5 gap-2">
                {TIME_SLOTS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTimeSlot(t)}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-sm font-medium transition-colors",
                      timeSlot === t
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/70 bg-white/60 hover:border-primary/40",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="توضیحات یا درخواست خاص (اختیاری)"
              className="min-h-20 resize-none"
            />

            <Button
              onClick={handleSubmit}
              disabled={!date || !timeSlot || loading}
              className="w-full rounded-full"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              ثبت رزرو
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
