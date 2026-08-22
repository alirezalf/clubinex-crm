import { api } from "@/convex/_generated/api";
import { BookingDialog } from "@/components/BookingDialog";
import { ProductCard } from "@/components/ProductCard";
import { ProductVisual } from "@/components/ProductVisual";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatPrice } from "@/lib/format";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  CalendarCheck,
  Clock,
  CreditCard,
  PackageX,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const product = useQuery(api.products.get, { id: id as never });
  const products = useQuery(api.products.list);
  const [bookingOpen, setBookingOpen] = useState(false);

  if (product === undefined) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      </AppShell>
    );
  }

  if (product === null) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center sm:px-6">
          <PackageX className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-2xl font-extrabold">کالا پیدا نشد</h1>
          <p className="mt-2 text-muted-foreground">
            این کالا حذف شده یا در دسترس نیست.
          </p>
          <Button variant="outline" className="mt-6 rounded-full" asChild>
            <Link gap-2 to="/catalog">
              <ArrowLeft className="size-4" />
              بازگشت به کاتالوگ
            </Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const related = (products ?? [])
    .filter((p) => p.category === product.category && p._id !== product._id)
    .slice(0, 3);

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Button
          variant="ghost"
          className="mb-6 -ms-3 rounded-full text-muted-foreground"
          onClick={() => navigate("/catalog")}
        >
          <ArrowLeft className="size-4" />
          بازگشت به کاتالوگ
        </Button>

        <div className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
          {/* image col */}
          <div className="overflow-hidden rounded-3xl border border-white/60 bg-white/50 shadow-sm dark:border-white/10 dark:bg-white/5">
            <div className="aspect-[4/3] w-full">
              <ProductVisual
                emoji={product.emoji}
                accent={product.accent}
                className="h-full w-full"
                emojiClassName="text-[120px]"
              />
            </div>
          </div>

          {/* detail col */}
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="rounded-full">
                {product.category}
              </Badge>
              {product.stock !== undefined && (
                <Badge
                  variant={product.stock > 0 ? "outline" : "destructive"}
                  className="rounded-full"
                >
                  {product.stock > 0
                    ? `موجودی: ${formatNumber(product.stock)}`
                    : "ناموجود"}
                </Badge>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {product.name}
            </h1>

            {product.tagline && (
              <p className="mt-3 text-lg text-muted-foreground">
                {product.tagline}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
              {product.duration && (
                <div className="flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1 dark:bg-white/5">
                  <Clock className="size-4" />
                  مدت زمان: {product.duration} دقیقه
                </div>
              )}
            </div>

            <div className="my-6 h-px bg-white/70" />

            <p className="text-base leading-8 text-foreground/90">
              {product.description}
            </p>

            <div className="mt-10 rounded-3xl border border-white/60 bg-white/60 p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    قیمت:
                  </p>
                  <p className="mt-1 text-4xl font-extrabold tracking-tight text-primary">
                    {formatPrice(product.price)}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button
                  size="lg"
                  className="rounded-2xl"
                  disabled={product.stock === 0}
                  onClick={() => {
                    if (!isAuthenticated) navigate("/auth");
                    else setBookingOpen(true);
                  }}
                >
                  <CalendarCheck className="size-5" />
                  {product.stock === 0 ? "ناموجود" : "رزرو آنلاین"}
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  className="rounded-2xl border-white/60 dark:border-white/10"
                  disabled={product.stock === 0}
                  onClick={() => {
                    if (!isAuthenticated) navigate("/auth");
                    else navigate(`/checkout?items=${product._id}`);
                  }}
                >
                  <CreditCard className="size-5" />
                  {product.stock === 0 ? "ناموجود" : "خرید و پرداخت"}
                </Button>
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                برای رزرو یا خرید باید وارد حساب خود شوید.
              </p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 text-xl font-extrabold">
              موارد مشابه در «{product.category}»
            </h2>
            <div className="grid gap-5 sm:grid-cols-3">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>
      <BookingDialog
        product={product}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
      />
    </AppShell>
  );
}
