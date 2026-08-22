/**
 * صفحه خطای ۴۰۴ برای مسیرهای نامعتبر
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <div dir="rtl" className="min-h-screen">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 start-1/4 h-96 w-96 rounded-full bg-sky-300/30 blur-3xl" />
        <div className="absolute bottom-0 end-1/4 h-96 w-96 rounded-full bg-violet-300/30 blur-3xl" />
      </div>

      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <div className="glass rounded-3xl px-10 py-14">
          <p className="text-sm font-semibold text-primary">خطای ۴۰۴</p>
          <h1 className="mt-2 text-5xl font-extrabold tracking-tight">
            صفحه پیدا نشد
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-muted-foreground">
            صفحه‌ای که دنبالش بودید وجود ندارد یا جابه‌جا شده است.
          </p>
          <Button asChild className="mt-8 rounded-full px-8">
            <Link to="/">
              بازگشت به صفحه اصلی
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
