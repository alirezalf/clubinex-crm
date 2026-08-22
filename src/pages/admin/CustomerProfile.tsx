/**
 * پروفایل جامع مشتری از دید مدیریت
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { formatNumber, formatPrice, relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  CalendarCheck,
  Crown,
  Mail,
  MessageSquareText,
  Pencil,
  Phone,
  PhoneCall,
  ShieldAlert,
  ShoppingBag,
  StickyNote,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

export const TIER_META: Record<
  string,
  { label: string; className: string; icon: typeof Crown }
> = {
  vip: {
    label: "VIP",
    className: "bg-amber-500/15 text-amber-700",
    icon: Crown,
  },
  loyal: {
    label: "وفادار",
    className: "bg-violet-500/15 text-violet-700",
    icon: Crown,
  },
  regular: {
    label: "عادی",
    className: "bg-sky-500/15 text-sky-700",
    icon: UserRound,
  },
  new: {
    label: "جدید",
    className: "bg-slate-500/15 text-slate-600",
    icon: UserRound,
  },
};

export const TIMELINE_ICON: Record<string, typeof ShoppingBag> = {
  order: ShoppingBag,
  booking: CalendarCheck,
  message: MessageSquareText,
  call: PhoneCall,
  note: StickyNote,
};

export default function CustomerProfile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const data = useQuery(api.contacts.history, {
    contactId: id as never,
  });
  const setTier = useMutation(api.contacts.setTier);
  const logCall = useMutation(api.telephony.logCall);

  const [editOpen, setEditOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);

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
        <Link to="/admin">
          <ArrowLeft className="size-4" />
          بازگشت به مدیریت
        </Link>
      </Button>

      {!data ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      ) : (
        <>
          {/* profile header */}
          <div className="glass flex flex-wrap items-center gap-5 rounded-3xl p-6">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-2xl font-extrabold text-primary">
              {data.contact.firstName[0]}
              {data.contact.lastName?.[0] ?? ""}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {data.contact.firstName} {data.contact.lastName}
                </h1>
                {(() => {
                  const meta = TIER_META[data.tier] ?? TIER_META.new;
                  return (
                    <Badge className={meta.className}>
                      <meta.icon className="size-3" />
                      {meta.label}
                    </Badge>
                  );
                })()}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {[data.contact.jobTitle, data.contact.company]
                  .filter(Boolean)
                  .join(" · ") || "بدون سمت"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {data.contact.tags.map((t) => (
                  <span
                    key={t}
                    className="glass-chip rounded-full px-2.5 py-0.5 text-xs"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => setCallOpen(true)}
              >
                <PhoneCall className="size-4" />
                ثبت تماس
              </Button>
              <Button
                className="rounded-full"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="size-4" />
                ویرایش
              </Button>
            </div>
          </div>

          {/* stats */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "مجموع خرید",
                value: formatPrice(data.totalSpent),
                icon: ShoppingBag,
              },
              {
                label: "سفارش‌ها",
                value: formatNumber(data.orders),
                icon: ShoppingBag,
              },
              {
                label: "رزروها",
                value: formatNumber(data.bookings),
                icon: CalendarCheck,
              },
              {
                label: "حساب عضو",
                value: data.member ? "متصل" : "بدون حساب",
                icon: UserRound,
              },
            ].map((s) => (
              <div key={s.label} className="glass rounded-2xl p-5">
                <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </div>
                <div className="text-lg font-extrabold">{s.value}</div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* contact info + actions */}
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="glass rounded-3xl p-6 lg:col-span-1">
              <h2 className="mb-4 text-lg font-bold">اطلاعات تماس</h2>
              <div className="space-y-3 text-sm">
                {data.contact.phone && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="size-4 text-primary" />
                    <span dir="ltr">{data.contact.phone}</span>
                  </p>
                )}
                {data.contact.email && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="size-4 text-primary" />
                    <span dir="ltr">{data.contact.email}</span>
                  </p>
                )}
                {data.member && (
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <UserRound className="size-4 text-primary" />
                    {data.member.name || data.member.email}
                  </p>
                )}
                {!data.contact.phone && !data.contact.email && !data.member && (
                  <p className="text-muted-foreground">
                    اطلاعات تماسی ثبت نشده است.
                  </p>
                )}
              </div>

              <div className="my-5 h-px bg-white/70 dark:bg-white/10" />
              <h3 className="mb-2 text-sm font-bold">طبقه‌بندی وفاداری</h3>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(TIER_META) as Array<keyof typeof TIER_META>).map(
                  (t) => (
                    <button
                      key={t}
                      onClick={async () => {
                        await setTier({
                          contactId: data.contact._id as never,
                          tier: t as "vip" | "loyal" | "regular" | "new",
                        });
                        toast.success("طبقه‌بندی به‌روزرسانی شد");
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        data.tier === t
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-white/70 bg-white/60 dark:border-white/15 dark:bg-white/10",
                      )}
                    >
                      {TIER_META[t].label}
                    </button>
                  ),
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                طبقه‌بندی به‌صورت خودکار بر اساس مجموع خرید محاسبه می‌شود و
                می‌توانید آن را دستی تغییر دهید.
              </p>
            </div>

            {/* timeline */}
            <div className="glass rounded-3xl p-6 lg:col-span-2">
              <h2 className="mb-4 text-lg font-bold">
                تاریخچه اقدامات و پیام‌ها
              </h2>
              {data.timeline.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  هنوز فعالیتی برای این مشتری ثبت نشده است.
                </p>
              ) : (
                <div className="relative space-y-4 ps-6">
                  <div className="absolute inset-y-0 start-2 w-px bg-white/60 dark:bg-white/10" />
                  {data.timeline.map((item, i) => {
                    const Icon = TIMELINE_ICON[item.type] ?? StickyNote;
                    return (
                      <div key={i} className="relative">
                        <span className="absolute -start-6 top-1 flex size-5 items-center justify-center rounded-full bg-primary/15 ring-4 ring-white/60 dark:ring-slate-950/40">
                          <Icon className="size-3 text-primary" />
                        </span>
                        <p className="text-sm font-bold">{item.label}</p>
                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                          {item.detail}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground/70">
                          {relativeDay(item.at)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {data.contact.notes && (
            <div className="glass mt-4 rounded-3xl p-6">
              <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
                <StickyNote className="size-5 text-primary" />
                یادداشت‌ها
              </h2>
              <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                {data.contact.notes}
              </p>
            </div>
          )}

          <EditContactDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            contactId={data.contact._id as never}
          />
          <LogCallDialog
            open={callOpen}
            onOpenChange={setCallOpen}
            phone={data.contact.phone ?? ""}
            logCall={logCall}
          />
        </>
      )}
    </AppShell>
  );
}
import { EditContactDialog } from "./customer/EditContactDialog";
import { LogCallDialog } from "./customer/LogCallDialog";
