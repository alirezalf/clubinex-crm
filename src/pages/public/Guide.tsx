/**
 * راهنمای استفاده از سیستم
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "convex/react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Link } from "react-router";
import {
  type GuideItem,
  GUIDE_ROUTES,
  MEMBER_ITEMS,
  ADMIN_ITEMS,
  SALES_ITEMS,
  SERVICE_ITEMS,
  APPEARANCE_ITEMS,
} from "./guideData";

function GuideCard({ item }: { item: GuideItem }) {
  const Icon = item.icon;
  const route = GUIDE_ROUTES[item.title];
  const body = (
    <div className="flex h-full flex-col gap-2.5 rounded-2xl border border-white/60 bg-white/50 p-4 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <h3 className="font-bold">{item.title}</h3>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        {item.description}
      </p>
      <div className="mt-auto space-y-2">
        <Badge
          variant="outline"
          className="max-w-full truncate font-normal text-muted-foreground"
        >
          📍 {item.location}
        </Badge>
        {route && (
          <span className="flex items-center gap-1 text-xs font-bold text-primary">
            باز کردن بخش
            <ArrowLeft className="size-3.5" />
          </span>
        )}
      </div>
    </div>
  );

  return route ? (
    <Link
      to={route}
      className="group block h-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {body}
    </Link>
  ) : (
    body
  );
}

function Section({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: GuideItem[];
}) {
  return (
    <section className="mb-10">
      <div className="mb-4">
        <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <GuideCard key={item.title} item={item} />
        ))}
      </div>
    </section>
  );
}

export default function Guide() {
  const { user } = useAuth();
  const isAdmin = useQuery(api.admin.isAdmin);

  return (
    <AppShell>
      <div className="mb-8">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
          <BookOpen className="size-4" />
          راهنمای استفاده
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          همه‌چیز Clubinex، در یک نگاه
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          این صفحه نقشه کامل برنامه است: هر قابلیت کجا قرار دارد و چه کاری انجام
          می‌دهد. برای شروع، با «حساب مدیر ارشد» وارد شوید و از بخش «مدیریت»
          استفاده کنید.
        </p>
      </div>

      {/* quick start */}
      <div className="mb-10 grid gap-3 sm:grid-cols-3">
        {[
          {
            step: "۱",
            title: "وارد شوید",
            text: "از صفحه ورود با ایمیل و رمز عبور وارد حساب مدیر شوید.",
            to: "/auth",
          },
          {
            step: "۲",
            title: "باشگاه را بسازید",
            text: "در تنظیمات برنامه، نام، رنگ و لایسنس را تعیین کنید.",
            to: "/admin/settings",
          },
          {
            step: "۳",
            title: "کاتالوگ را پر کنید",
            text: "خدمات و محصولات را در مدیریت ← کاتالوگ اضافه کنید.",
            to: "/admin",
          },
        ].map((s) => (
          <Link
            key={s.step}
            to={s.to}
            className="glass group flex items-start gap-3 rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-extrabold text-primary">
              {s.step}
            </span>
            <span>
              <span className="block font-bold group-hover:text-primary">
                {s.title}
              </span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                {s.text}
              </span>
            </span>
          </Link>
        ))}
      </div>

      <Section
        title="برای اعضا"
        subtitle="همه صفحاتی که مشتریان و اعضای باشگاه استفاده می‌کنند"
        items={MEMBER_ITEMS}
      />

      {isAdmin && (
        <>
          <Section
            title="ماژول‌های CRM و فروش"
            subtitle="سرنخ، لوله فروش، شرکت‌ها، مخاطبان، فاکتورها و کمپین‌ها (سبک Vtiger)"
            items={SALES_ITEMS}
          />
          <Section
            title="برای مدیر باشگاه"
            subtitle="ابزارهای مدیریتی — فقط با حساب مدیر در دسترس است"
            items={ADMIN_ITEMS}
          />
        </>
      )}

      <Section
        title="خدمات متصل"
        subtitle="سرویس‌های بیرونی که با کلید فعال می‌شوند (کلیدها ← Keys)"
        items={SERVICE_ITEMS}
      />

      <Section
        title="ظاهر برنامه"
        subtitle="شخصی‌سازی رابط بر اساس سلیقه باشگاه"
        items={APPEARANCE_ITEMS}
      />

      <div className="glass flex flex-col items-center gap-2 rounded-3xl p-6 text-center">
        <p className="text-sm text-muted-foreground">
          {user?.name ? `${user.name} عزیز، ` : ""}
          اگر جایی از برنامه را پیدا نکردید، همین صفحه را به مدیر باشگاه نشان
          دهید یا از تیکت پشتیبانی بپرسید.
        </p>
        <Link
          to="/tickets"
          className="text-sm font-bold text-primary hover:underline"
        >
          ساخت تیکت پشتیبانی ←
        </Link>
      </div>
    </AppShell>
  );
}
