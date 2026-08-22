import {
  Store,
  CalendarCheck,
  CreditCard,
  MessageCircle,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { SectionHeader } from "./SectionHeader";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: Store,
    title: "کاتالوگ هوشمند",
    desc: "محصولات، عضویت‌ها و رویدادها را مرور و جستجو کنید؛ هر کالا صفحه اختصاصی خودش را دارد.",
    gradient: "from-blue-500 to-cyan-400",
  },
  {
    icon: CalendarCheck,
    title: "رزرو آنلاین",
    desc: "جلسه یا رویداد موردنظرتان را با تقویم شمسی انتخاب کنید و زمان خود را رزرو کنید.",
    gradient: "from-purple-500 to-pink-400",
  },
  {
    icon: CreditCard,
    title: "خرید و پرداخت",
    desc: "سفارش‌ها را ثبت کنید، فاکتور ببینید و سابقه پرداخت‌هایتان را همیشه در دسترس داشته باشید.",
    gradient: "from-emerald-500 to-teal-400",
  },
  {
    icon: MessageCircle,
    title: "پشتیبانی زنده",
    desc: "گفتگوی زنده قبل از ورود هم در دسترس است؛ پاسخ سریع بگیرید، شکلک بفرستید و با کارشناس چت کنید.",
    gradient: "from-orange-500 to-amber-400",
  },
  {
    icon: LayoutDashboard,
    title: "داشبورد شخصی",
    desc: "رزروها، سفارش‌ها و محتوای خودتان را در یک نگاه ببینید و مدیریت کنید.",
    gradient: "from-rose-500 to-red-400",
  },
  {
    icon: ShieldCheck,
    title: "پنل مدیریت",
    desc: "مدیر باشگاه همه‌چیز را کنترل می‌کند: کاتالوگ، رزروها، سفارش‌ها، محتوا و مخاطبان.",
    gradient: "from-indigo-500 to-violet-400",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

export function FeaturesSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <SectionHeader
        badge="امکانات"
        title="هر آنچه برای ارتباط با مشتری‌ها لازم دارید"
        description="از کشف محصول تا رزرو، خرید و گفت‌وگو — همه در یک سامانه یکپارچه"
      />
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            variants={fadeUp}
            transition={{ duration: 0.5, delay: i * 0.06 }}
            className="group relative rounded-2xl bg-white/50 p-7 shadow-lg shadow-black/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-xl dark:bg-white/5"
          >
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            <div className="relative">
              <div
                className={cn(
                  "mb-5 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:shadow-xl",
                  f.gradient,
                )}
              >
                <f.icon className="size-6" />
              </div>
              <h3 className="text-xl font-bold">{f.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {f.desc}
              </p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
