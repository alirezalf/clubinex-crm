/**
 * داشبورد اصلی پنل کاربری
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { formatNumber, formatPrice, relativeDay } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  CalendarCheck,
  CalendarX,
  CreditCard,
  LayoutDashboard,
  MessageSquareText,
  PenLine,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";

const BOOKING_STYLES: Record<string, { label: string; className: string }> = {
  pending: {
    label: "در انتظار تأیید",
    className: "bg-amber-500/15 text-amber-700",
  },
  confirmed: {
    label: "تأیید شده",
    className: "bg-emerald-500/15 text-emerald-700",
  },
  cancelled: {
    label: "لغو شده",
    className: "bg-rose-500/15 text-rose-700",
  },
  completed: {
    label: "انجام شده",
    className: "bg-sky-500/15 text-sky-700",
  },
};

const ORDER_STYLES: Record<string, { label: string; className: string }> = {
  paid: {
    label: "پرداخت شده",
    className: "bg-emerald-500/15 text-emerald-700",
  },
  pending: { label: "در انتظار", className: "bg-amber-500/15 text-amber-700" },
  cancelled: { label: "لغو شده", className: "bg-rose-500/15 text-rose-700" },
};

// Personal member dashboard: stats, bookings, orders, posts and next steps.
export default function Dashboard() {
  const { user } = useAuth();
  const stats = useQuery(api.admin.stats);
  const bookings = useQuery(api.bookings.listMine);
  const orders = useQuery(api.orders.listMine);
  const posts = useQuery(api.posts.list);
  const cancelBooking = useMutation(api.bookings.cancel);

  const myPosts = (posts ?? []).filter((p) => p.authorId === user?._id);
  const upcoming = (bookings ?? []).filter(
    (b) => b.status === "pending" || b.status === "confirmed",
  );
  const recentOrders = (orders ?? []).slice(0, 4);
  const recentBookings = (bookings ?? []).slice(0, 4);

  const handleCancel = async (id: string) => {
    try {
      await cancelBooking({ id: id as never });
      toast.success("رزرو لغو شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در لغو رزرو");
    }
  };

  const statCards = [
    {
      icon: CalendarCheck,
      label: "رزروهای پیش رو",
      value: stats ? formatNumber(stats.upcomingBookings) : "—",
    },
    {
      icon: ShoppingBag,
      label: "سفارش‌ها",
      value: stats ? formatNumber(stats.totalOrders) : "—",
    },
    {
      icon: CreditCard,
      label: "مجموع خرید",
      value: stats ? formatPrice(stats.totalSpent) : "—",
    },
    {
      icon: MessageSquareText,
      label: "پست‌های من",
      value: stats ? formatNumber(stats.totalPosts) : "—",
    },
  ];

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">داشبورد شخصی</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            سلام{user?.name ? `، ${user.name}` : ""} 👋
          </h1>
          <p className="mt-2 text-muted-foreground">
            رزروها، سفارش‌ها و فعالیت‌های باشگاه‌تان را از اینجا دنبال کنید.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild className="rounded-full">
            <Link to="/catalog">
              <Plus className="size-4" />
              رزرو / خرید جدید
            </Link>
          </Button>
        </div>
      </div>

      {/* stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <s.icon className="size-5" />
            </div>
            <div className="text-2xl font-extrabold">{s.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* bookings */}
        <section className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <CalendarCheck className="size-5 text-primary" />
              رزروهای من
            </h2>
            <Button asChild variant="ghost" className="rounded-full text-sm">
              <Link to="/catalog">رزرو جدید</Link>
            </Button>
          </div>
          {bookings === undefined ? (
            <Skeleton className="h-40 w-full rounded-2xl" />
          ) : recentBookings.length === 0 ? (
            <EmptyRow text="هنوز رزروی ندارید" cta="رزرو جلسه" to="/catalog" />
          ) : (
            <ul className="space-y-3">
              {recentBookings.map((b) => {
                const style =
                  BOOKING_STYLES[b.status] ?? BOOKING_STYLES.pending;
                return (
                  <li
                    key={b._id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4"
                  >
                    <div>
                      <p className="font-bold">{b.productName}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {b.dateJalali} — ساعت {b.timeSlot}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={style.className}>{style.label}</Badge>
                      {(b.status === "pending" || b.status === "confirmed") && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="rounded-full text-muted-foreground"
                          onClick={() => handleCancel(b._id)}
                          title="لغو رزرو"
                        >
                          <CalendarX className="size-4" />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* orders */}
        <section className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <ShoppingBag className="size-5 text-primary" />
              سفارش‌های اخیر
            </h2>
            <Button asChild variant="ghost" className="rounded-full text-sm">
              <Link to="/catalog">خرید جدید</Link>
            </Button>
          </div>
          {orders === undefined ? (
            <Skeleton className="h-40 w-full rounded-2xl" />
          ) : recentOrders.length === 0 ? (
            <EmptyRow
              text="هنوز سفارشی ندارید"
              cta="خرید از کاتالوگ"
              to="/catalog"
            />
          ) : (
            <ul className="space-y-3">
              {recentOrders.map((o) => {
                const style = ORDER_STYLES[o.status] ?? ORDER_STYLES.pending;
                return (
                  <li
                    key={o._id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4"
                  >
                    <div>
                      <p className="font-bold">{o.productName}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {relativeDay(o.createdAt)} · {o.quantity} عدد
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-primary">
                        {formatPrice(o.total)}
                      </span>
                      <Badge className={style.className}>{style.label}</Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* my posts + quick actions */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <MessageSquareText className="size-5 text-primary" />
              پست‌های من
            </h2>
            <Button asChild variant="ghost" className="rounded-full text-sm">
              <Link to="/community">مشاهده انجمن</Link>
            </Button>
          </div>
          {posts === undefined ? (
            <Skeleton className="h-32 w-full rounded-2xl" />
          ) : myPosts.length === 0 ? (
            <EmptyRow
              text="هنوز پستی منتشر نکرده‌اید"
              cta="نوشتن پست"
              to="/community"
            />
          ) : (
            <ul className="space-y-3">
              {myPosts.slice(0, 4).map((p) => (
                <li
                  key={p._id}
                  className="rounded-2xl border border-white/60 bg-white/50 p-4"
                >
                  <p className="font-bold">{p.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {p.body}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {relativeDay(p.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass rounded-3xl p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Sparkles className="size-5 text-primary" />
            قدم بعدی
          </h2>
          <div className="space-y-3">
            {[
              {
                icon: Store,
                title: "کاتالوگ را مرور کنید",
                desc: "محصولات و جلسات جدید را کشف کنید.",
                to: "/catalog",
              },
              {
                icon: CalendarCheck,
                title: "یک جلسه رزرو کنید",
                desc: "زمان دلخواه خود را با تقویم شمسی انتخاب کنید.",
                to: "/catalog",
              },
              {
                icon: PenLine,
                title: "در انجمن فعال شوید",
                desc: "تجربه‌تان را با اعضای باشگاه به اشتراک بگذارید.",
                to: "/community",
              },
              {
                icon: LayoutDashboard,
                title: "سفارش‌هایتان را پیگیری کنید",
                desc: "همه خریدها و پرداخت‌ها در همین صفحه است.",
                to: "/dashboard",
              },
            ].map((a) => (
              <Link
                key={a.title}
                to={a.to}
                className="group flex items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 transition-colors hover:bg-white/80"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <a.icon className="size-5" />
                </div>
                <div>
                  <p className="font-bold">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{a.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* upcoming banner */}
      {upcoming.length > 0 && (
        <div className="glass mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
          <div className="flex items-center gap-3">
            <CalendarCheck className="size-6 text-primary" />
            <p className="font-medium">
              شما {formatNumber(upcoming.length)} رزرو پیش رو دارید؛ از داشبورد
              پیگیری کنید.
            </p>
          </div>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/catalog">مدیریت رزروها</Link>
          </Button>
        </div>
      )}
    </AppShell>
  );
}

function EmptyRow({
  text,
  cta,
  to,
}: {
  text: string;
  cta: string;
  to: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/70 bg-white/30 py-10 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Button asChild variant="outline" className="rounded-full">
        <Link to={to}>{cta}</Link>
      </Button>
    </div>
  );
}
