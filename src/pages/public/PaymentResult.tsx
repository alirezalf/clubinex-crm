/**
 * نمایش نتیجه پرداخت کاربر
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Shown after the Zarinpal gateway redirects back to /payments/callback.
import { AppShell } from "@/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router";

export default function PaymentResult() {
  const [searchParams] = useSearchParams();
  const success = searchParams.get("success") === "1";
  const refId = searchParams.get("refId");
  const orderId = searchParams.get("orderId");

  // The gateway is still redirecting back — show a moment of feedback.
  if (!searchParams.has("success")) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-md flex-col items-center rounded-3xl px-6 py-16 text-center">
          <Loader2 className="size-10 animate-spin text-primary" />
          <h1 className="mt-6 text-xl font-extrabold">در حال بررسی پرداخت…</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            نتیجه پرداخت از درگاه دریافت می‌شود.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
        <div
          className={`flex size-16 items-center justify-center rounded-full ${
            success ? "bg-emerald-500/15" : "bg-rose-500/15"
          }`}
        >
          {success ? (
            <CheckCircle2 className="size-9 text-emerald-500" />
          ) : (
            <XCircle className="size-9 text-rose-500" />
          )}
        </div>
        <h1 className="mt-6 text-2xl font-extrabold">
          {success ? "پرداخت موفق" : "پرداخت ناموفق"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          {success
            ? "پرداخت شما با موفقیت انجام شد و سفارش ثبت گردید."
            : "پرداخت انجام نشد یا توسط کاربر لغو شد. در صورت کسر وجه، مبلغ به‌صورت خودکار بازگشت داده می‌شود."}
        </p>
        {success && refId && (
          <p className="mt-4 rounded-full border border-white/60 bg-white/50 px-4 py-1.5 text-sm dark:border-white/10 dark:bg-white/5">
            کد پیگیری:{" "}
            <span dir="ltr" className="font-bold text-primary">
              {refId}
            </span>
          </p>
        )}
        {orderId && (
          <p className="mt-2 text-xs text-muted-foreground" dir="ltr">
            سفارش: {orderId}
          </p>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild className="rounded-full">
            <Link to="/dashboard">مشاهده داشبورد</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/catalog">بازگشت به کاتالوگ</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
