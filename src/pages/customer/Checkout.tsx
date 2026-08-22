/**
 * صفحه پرداخت و نهایی‌سازی سفارش
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { ProductVisual } from "@/components/ProductVisual";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { useAction, useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

export default function Checkout() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const product = useQuery(api.products.get, { id: id as never });
  const requestPayment = useAction(api.payments.requestPayment);
  const completeDemo = useMutation(api.payments.completeDemo);
  const [quantity, setQuantity] = useState(1);
  const [method, setMethod] = useState<"online" | "ondelivery">("online");
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  if (product === undefined) {
    return (
      <AppShell>
        <Skeleton className="h-96 rounded-3xl" />
      </AppShell>
    );
  }

  if (product === null) {
    return (
      <AppShell>
        <div className="flex flex-col items-center py-20 text-center">
          <h1 className="text-2xl font-extrabold">کالا پیدا نشد</h1>
          <Button asChild variant="outline" className="mt-6 rounded-full">
            <Link to="/catalog">بازگشت به کاتالوگ</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const total = product.price * quantity;

  const handlePay = async () => {
    setLoading(true);
    try {
      if (method === "ondelivery") {
        // pay-on-delivery: record the order directly as paid on delivery
        const res = await requestPayment({
          productId: product._id,
          quantity,
          callbackUrl: `${window.location.origin}/payments/callback`,
        });
        if (res.demo) {
          await completeDemo({ orderId: res.orderId as never });
        }
        setOrderId(res.orderId);
        toast.success("سفارش شما ثبت شد");
        return;
      }

      const res = await requestPayment({
        productId: product._id,
        quantity,
        callbackUrl: `${window.location.origin}/payments/callback`,
      });

      if (res.demo) {
        // no gateway configured — demo mode
        await completeDemo({ orderId: res.orderId as never });
        setOrderId(res.orderId);
        toast.success("پرداخت با موفقیت انجام شد");
        return;
      }

      // real gateway: send the shopper to Zarinpal
      window.location.href = res.paymentUrl!;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در پرداخت");
    } finally {
      setLoading(false);
    }
  };

  if (orderId) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-emerald-500/15">
            <CheckCircle2 className="size-9 text-emerald-500" />
          </div>
          <h1 className="mt-6 text-2xl font-extrabold">پرداخت موفق</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            سفارش «{product.name}» به مبلغ{" "}
            <span className="font-bold text-foreground">
              {formatPrice(total)}
            </span>{" "}
            ثبت و پرداخت شد. جزئیات را می‌توانید در داشبورد ببینید.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild className="rounded-full">
              <Link to="/dashboard">مشاهده داشبورد</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/catalog">ادامه خرید</Link>
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Button
        variant="ghost"
        className="mb-6 -ms-3 rounded-full text-muted-foreground"
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="size-4" />
        بازگشت
      </Button>

      <h1 className="text-3xl font-extrabold tracking-tight">تسویه حساب</h1>
      <p className="mt-2 text-muted-foreground">
        سفارش خود را نهایی کنید و پرداخت را انجام دهید.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        {/* order summary */}
        <div className="glass rounded-3xl p-6 lg:col-span-3">
          <h2 className="mb-4 text-lg font-bold">خلاصه سفارش</h2>
          <div className="flex items-center gap-4">
            <ProductVisual
              emoji={product.emoji}
              accent={product.accent}
              className="size-20 shrink-0 rounded-2xl"
              emojiClassName="text-4xl"
            />
            <div className="flex-1">
              <p className="font-bold">{product.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {product.category}
              </p>
            </div>
            <p className="font-extrabold text-primary">
              {formatPrice(product.price)}
            </p>
          </div>

          <div className="my-6 h-px bg-white/70 dark:bg-white/10" />

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">تعداد</span>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon-sm"
                className="rounded-full"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="size-4" />
              </Button>
              <span className="w-8 text-center text-lg font-bold">
                {quantity}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                className="rounded-full"
                disabled={quantity >= 10}
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          <div className="my-6 h-px bg-white/70 dark:bg-white/10" />

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">روش پرداخت</span>
            <div className="flex gap-2">
              <button
                onClick={() => setMethod("online")}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  method === "online"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-white/70 bg-white/60 dark:border-white/15 dark:bg-white/10"
                }`}
              >
                پرداخت آنلاین
              </button>
              <button
                onClick={() => setMethod("ondelivery")}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  method === "ondelivery"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-white/70 bg-white/60 dark:border-white/15 dark:bg-white/10"
                }`}
              >
                پرداخت در محل
              </button>
            </div>
          </div>
        </div>

        {/* payment card */}
        <div className="glass rounded-3xl p-6 lg:col-span-2">
          <h2 className="mb-4 text-lg font-bold">پرداخت</h2>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">قیمت واحد</span>
              <span>{formatPrice(product.price)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">تعداد</span>
              <span>{quantity}</span>
            </div>
            <div className="my-2 h-px bg-white/70 dark:bg-white/10" />
            <div className="flex items-center justify-between">
              <span className="font-bold">مبلغ قابل پرداخت</span>
              <span className="text-xl font-extrabold text-primary">
                {formatPrice(total)}
              </span>
            </div>
          </div>

          <Button
            onClick={handlePay}
            disabled={loading}
            className="mt-6 w-full rounded-full"
            size="lg"
          >
            {loading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : method === "online" ? (
              <CreditCard className="size-5" />
            ) : (
              <Wallet className="size-5" />
            )}
            {loading
              ? "در حال پرداخت…"
              : method === "online"
                ? "پرداخت و ثبت سفارش"
                : "ثبت سفارش با پرداخت در محل"}
          </Button>

          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            پرداخت آنلاین از طریق درگاه زرین‌پال انجام می‌شود. اگر کلید فروشگاه
            پیکربندی نشده باشد، پرداخت به‌صورت نمایشی ثبت می‌شود.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
