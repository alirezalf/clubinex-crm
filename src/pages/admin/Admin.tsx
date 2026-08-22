/**
 * داشبورد اصلی مدیریت کل سیستم
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { formatNumber, formatPrice } from "@/lib/format";
import { useQuery } from "convex/react";
import {
  CalendarCheck,
  CreditCard,
  ShieldAlert,
  ShoppingBag,
  Users,
} from "lucide-react";

import { CatalogTab } from "./tabs/CatalogTab";
import { BookingsTab } from "./tabs/BookingsTab";
import { OrdersTab } from "./tabs/OrdersTab";
import { PostsTab } from "./tabs/PostsTab";
import { CallsTab } from "./tabs/CallsTab";
import { AuditTab } from "./tabs/AuditTab";
import { ContactsTab } from "./tabs/ContactsTab";
import { TicketsTab } from "./tabs/TicketsTab";
import { SlidesTab } from "./tabs/SlidesTab";

export const TIER_STYLES: Record<string, { label: string; className: string }> =
  {
    vip: { label: "VIP", className: "bg-amber-500/15 text-amber-700" },
    loyal: { label: "وفادار", className: "bg-violet-500/15 text-violet-700" },
    regular: { label: "عادی", className: "bg-sky-500/15 text-sky-700" },
    new: { label: "جدید", className: "bg-slate-500/15 text-slate-600" },
  };

export const ACCENTS = [
  "gold",
  "sky",
  "indigo",
  "violet",
  "night",
  "teal",
  "ink",
  "rose",
  "cyan",
];

export const BOOKING_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  pending: { label: "در انتظار", className: "bg-amber-500/15 text-amber-700" },
  confirmed: {
    label: "تأیید شده",
    className: "bg-emerald-500/15 text-emerald-700",
  },
  cancelled: { label: "لغو شده", className: "bg-rose-500/15 text-rose-700" },
  completed: { label: "انجام شده", className: "bg-sky-500/15 text-sky-700" },
};

export const ORDER_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  paid: {
    label: "پرداخت شده",
    className: "bg-emerald-500/15 text-emerald-700",
  },
  pending: { label: "در انتظار", className: "bg-amber-500/15 text-amber-700" },
  cancelled: { label: "لغو شده", className: "bg-rose-500/15 text-rose-700" },
};

export interface ProductForm {
  name: string;
  tagline: string;
  description: string;
  price: string;
  category: string;
  emoji: string;
  accent: string;
  duration: string;
  bookable: boolean;
  featured: boolean;
  active: boolean;
  stock: string;
  subscription: boolean;
  subscriptionInterval: "monthly" | "yearly";
}

export const EMPTY_FORM: ProductForm = {
  name: "",
  tagline: "",
  description: "",
  price: "",
  category: "",
  emoji: "",
  accent: "indigo",
  duration: "",
  bookable: false,
  featured: false,
  active: true,
  stock: "",
  subscription: false,
  subscriptionInterval: "monthly",
};

export default function Admin() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص مدیر باشگاه است. اگر مدیر هستید، از حساب مدیر وارد
            شوید.
          </p>
        </div>
      </AppShell>
    );
  }

  return <AdminConsole />;
}

function AdminConsole() {
  const stats = useQuery(api.admin.stats);
  const adminStats = stats && "admin" in stats ? stats.admin : undefined;

  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-sm font-semibold text-primary">پنل مدیریت</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          مدیریت باشگاه Clubinex
        </h1>
        <p className="mt-2 text-muted-foreground">
          کاتالوگ، رزروها، سفارش‌ها، محتوا و مخاطبان را از اینجا کنترل کنید.
        </p>
      </div>


      {/* overview */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Users,
            label: "اعضا",
            value: adminStats ? formatNumber(adminStats.members) : "—",
          },
          {
            icon: CalendarCheck,
            label: "رزروها",
            value: adminStats ? formatNumber(adminStats.bookings) : "—",
          },
          {
            icon: CreditCard,
            label: "درآمد",
            value: adminStats ? formatPrice(adminStats.revenue) : "—",
          },
          {
            icon: ShoppingBag,
            label: "سفارش‌ها",
            value: adminStats ? formatNumber(adminStats.orders) : "—",
          },
        ].map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <s.icon className="size-5" />
            </div>
            <div className="text-xl font-extrabold">{s.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="catalog" dir="rtl">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-2xl bg-white/50 p-1.5 sm:w-auto">
          <TabsTrigger value="catalog">کاتالوگ</TabsTrigger>
          <TabsTrigger value="bookings">رزروها</TabsTrigger>
          <TabsTrigger value="orders">سفارش‌ها</TabsTrigger>
          <TabsTrigger value="posts">محتوا</TabsTrigger>
          <TabsTrigger value="contacts">مخاطبان</TabsTrigger>
          <TabsTrigger value="tickets">تیکت‌ها</TabsTrigger>
          <TabsTrigger value="calls">تماس‌ها</TabsTrigger>
          <TabsTrigger value="slides">اسلایدر و نظرات</TabsTrigger>
          <TabsTrigger value="audit">گزارش فعالیت</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog">
          <CatalogTab />
        </TabsContent>
        <TabsContent value="bookings">
          <BookingsTab />
        </TabsContent>
        <TabsContent value="orders">
          <OrdersTab />
        </TabsContent>
        <TabsContent value="posts">
          <PostsTab />
        </TabsContent>
        <TabsContent value="contacts">
          <ContactsTab />
        </TabsContent>
        <TabsContent value="tickets">
          <TicketsTab />
        </TabsContent>
        <TabsContent value="calls">
          <CallsTab />
        </TabsContent>
        <TabsContent value="slides">
          <SlidesTab />
        </TabsContent>
        <TabsContent value="audit">
          <AuditTab />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

/* ---------------- Catalog ---------------- */
/* ---------------- Bookings ---------------- */
/* ---------------- Orders ---------------- */
/* ---------------- Posts ---------------- */
/* ---------------- Calls (telephony) ---------------- */

export const CALL_STATUS: Record<string, { label: string; className: string }> =
  {
    ringing: {
      label: "در حال برقراری",
      className: "bg-amber-500/15 text-amber-700",
    },
    "in-progress": {
      label: "در حال مکالمه",
      className: "bg-sky-500/15 text-sky-700",
    },
    completed: {
      label: "انجام شده",
      className: "bg-emerald-500/15 text-emerald-700",
    },
    missed: { label: "بی‌پاسخ", className: "bg-rose-500/15 text-rose-700" },
    simulated: {
      label: "شبیه‌سازی",
      className: "bg-violet-500/15 text-violet-700",
    },
  };
/* ---------------- Caller ID auto-lookup ---------------- */
/* ---------------- Audit trail ---------------- */
/* ---------------- Contacts ---------------- */

export interface ContactForm {
  firstName: string;
  lastName: string;
  company: string;
  jobTitle: string;
  phone: string;
  email: string;
  tags: string;
  notes: string;
}

export const EMPTY_CONTACT: ContactForm = {
  firstName: "",
  lastName: "",
  company: "",
  jobTitle: "",
  phone: "",
  email: "",
  tags: "",
  notes: "",
};
/* ---------------- Tickets ---------------- */

export const TICKET_STATUS: Record<
  string,
  { label: string; className: string }
> = {
  open: { label: "باز", className: "bg-rose-500/15 text-rose-700" },
  in_progress: {
    label: "در حال بررسی",
    className: "bg-amber-500/15 text-amber-700",
  },
  resolved: {
    label: "پاسخ داده شده",
    className: "bg-emerald-500/15 text-emerald-700",
  },
  closed: { label: "بسته شده", className: "bg-slate-500/15 text-slate-600" },
};

export const TICKET_PRIORITY: Record<
  string,
  { label: string; className: string }
> = {
  low: { label: "کم", className: "bg-slate-500/15 text-slate-600" },
  normal: { label: "عادی", className: "bg-sky-500/15 text-sky-700" },
  high: { label: "زیاد", className: "bg-amber-500/15 text-amber-700" },
  urgent: { label: "فوری", className: "bg-rose-500/15 text-rose-700" },
};
/* ---------------- Slides & testimonials ---------------- */

export interface HeroSlideForm {
  id?: string;
  title: string;
  subtitle: string;
  image: string;
  emoji: string;
  accent: string;
  font: string;
  effect: string;
  ctaText: string;
  ctaLink: string;
  secondaryText: string;
  secondaryLink: string;
  active: boolean;
  order: string;
}

export const EMPTY_HERO: HeroSlideForm = {
  title: "",
  subtitle: "",
  image: "",
  emoji: "",
  accent: "indigo",
  font: "default",
  effect: "fade",
  ctaText: "",
  ctaLink: "",
  secondaryText: "",
  secondaryLink: "",
  active: true,
  order: "0",
};

export interface TestimonialForm {
  id?: string;
  quote: string;
  author: string;
  role: string;
  rating: string;
  emoji: string;
  accent: string;
  active: boolean;
  order: string;
}

export const EMPTY_TESTIMONIAL: TestimonialForm = {
  quote: "",
  author: "",
  role: "",
  rating: "5",
  emoji: "⭐",
  accent: "indigo",
  active: true,
  order: "0",
};
