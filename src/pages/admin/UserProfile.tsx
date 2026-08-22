/**
 * پروفایل کاربری برای مدیریت اعضا
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/roles";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  CalendarCheck,
  LifeBuoy,
  Mail,
  MessageSquareText,
  Phone,
  ScrollText,
  ShieldAlert,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { Link, useParams } from "react-router";

const TIMELINE_META: Record<
  string,
  { label: string; icon: typeof ShoppingBag; cls: string }
> = {
  order: {
    label: "سفارش",
    icon: ShoppingBag,
    cls: "bg-sky-500/15 text-sky-600",
  },
  booking: {
    label: "رزرو",
    icon: CalendarCheck,
    cls: "bg-emerald-500/15 text-emerald-600",
  },
  ticket: {
    label: "تیکت",
    icon: LifeBuoy,
    cls: "bg-amber-500/15 text-amber-600",
  },
  message: {
    label: "پیام",
    icon: MessageSquareText,
    cls: "bg-violet-500/15 text-violet-600",
  },
  audit: {
    label: "گزارش فعالیت",
    icon: ScrollText,
    cls: "bg-slate-500/15 text-slate-600",
  },
};

export default function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const data = useQuery(api.users.userProfile, { userId: id as never });

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص مدیر باشگاه است.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Button
        variant="ghost"
        className="mb-6 -ms-3 rounded-full text-muted-foreground"
        asChild
      >
        <Link to="/admin/users">
          <ArrowLeft className="size-4" />
          بازگشت به کاربران
        </Link>
      </Button>

      {!data ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      ) : (
        <>
          {/* header */}
          <div className="glass flex flex-wrap items-center gap-5 rounded-3xl p-6">
            <Avatar className="size-16">
              <AvatarImage src={""} />
              <AvatarFallback className="bg-primary/15 text-2xl font-extrabold text-primary">
                {(data.user.name || data.user.email || "؟")
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {data.user.name || "بدون نام"}
                </h1>
                <Badge className="bg-primary/15 text-primary">
                  <UserRound className="size-3" />
                  {ROLE_LABELS[data.user.role] ?? data.user.role}
                </Badge>
                {data.user.isAnonymous && (
                  <Badge variant="secondary">حساب مهمان</Badge>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {data.user.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="size-4 text-primary" />
                    <span dir="ltr">{data.user.email}</span>
                  </span>
                )}
                {data.user.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="size-4 text-primary" />
                    <span dir="ltr">{data.user.phone}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                عضویت: {formatDateTime(data.user.createdAt)}
              </p>
            </div>
          </div>

          {/* stats */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "مجموع خرید",
                value: formatPrice(data.stats.totalSpent),
                icon: ShoppingBag,
              },
              {
                label: "سفارش‌ها",
                value: String(data.stats.orderCount),
                icon: ShoppingBag,
              },
              {
                label: "رزروها",
                value: String(data.stats.bookingCount),
                icon: CalendarCheck,
              },
              {
                label: "تیکت‌ها",
                value: String(data.stats.ticketCount),
                icon: LifeBuoy,
              },
            ].map((s) => (
              <Card key={s.label} className="glass border-0">
                <CardContent className="p-5">
                  <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <s.icon className="size-5" />
                  </div>
                  <div className="text-lg font-extrabold">{s.value}</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {s.label}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* timeline */}
          <div className="glass mt-4 rounded-3xl p-6">
            <h2 className="mb-4 text-lg font-bold">
              تاریخچه اقدامات و پیام‌ها
            </h2>
            {data.timeline.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                هنوز فعالیتی برای این عضو ثبت نشده است.
              </p>
            ) : (
              <div className="relative space-y-4 ps-6">
                <div className="absolute inset-y-0 start-2 w-px bg-white/60 dark:bg-white/10" />
                {data.timeline.map((item, i) => {
                  const meta = TIMELINE_META[item.type] ?? TIMELINE_META.audit;
                  const Icon = meta.icon;
                  return (
                    <div key={i} className="relative">
                      <span className="absolute -start-6 top-1 flex size-5 items-center justify-center rounded-full bg-primary/15 ring-4 ring-white/60 dark:ring-slate-950/40">
                        <Icon className="size-3 text-primary" />
                      </span>
                      <p className="text-sm font-bold">{item.label}</p>
                      {item.detail && (
                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                          {item.detail}
                        </p>
                      )}
                      <p className="mt-0.5 text-[10px] text-muted-foreground/70">
                        {formatDateTime(item.at)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
