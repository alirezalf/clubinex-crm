import {
  Briefcase,
  Headset,
  Megaphone,
  LineChart,
  Crown,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { motion } from "framer-motion";
import { SectionHeader } from "./SectionHeader";
import { cn } from "@/lib/utils";

const CRM_PILLARS = [
  {
    icon: Briefcase,
    title: "فروش و مدیریت ارتباط",
    items: [
      "سرنخ و مخاطب",
      "حساب‌های سازمانی",
      "پایپلاین فرصت فروش",
      "پیش‌فاکتور و فاکتور",
      "سوابق و فعالیت‌ها",
    ],
    gradient: "from-blue-500 to-indigo-500",
  },
  {
    icon: Headset,
    title: "پشتیبانی و خدمات",
    items: [
      "تیکت پشتیبانی",
      "چت زنده + پاسخ خودکار",
      "مرکز تماس",
      "دانش‌نامه سوالات متداول",
    ],
    gradient: "from-emerald-500 to-teal-500",
  },
  {
    icon: Megaphone,
    title: "بازاریابی و اتوماسیون",
    items: [
      "کمپین‌های هدفمند",
      "قالب‌های ایمیل",
      "گردش‌کار خودکار",
      "تقسیم‌بندی مشتریان",
    ],
    gradient: "from-orange-500 to-amber-500",
  },
  {
    icon: LineChart,
    title: "تحلیل و گزارش",
    items: [
      "داشبورد زنده",
      "گزارش فروش و عملکرد",
      "ردیابی درآمد",
      "سوابق حسابرسی",
    ],
    gradient: "from-purple-500 to-pink-500",
  },
];

const CLUB_DIFF = [
  "کاتالوگ عمومی و صفحه محصول",
  "رزرو آنلاین با تقویم شمسی",
  "پرداخت آنلاین و فاکتور",
  "انجمن و گفتگوی اعضا",
  "باشگاه وفاداری و امتیاز",
  "چت زنده قبل از ورود",
];

export function CrmPowerSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <SectionHeader
        badge="قدرت یک CRM کامل"
        title="همه ماژول‌های یک CRM سازمانی، به‌علاوه باشگاه مشتریان"
        description="از سرنخ تا فاکتور، از تیکت تا کمپین — همان قدرت Vtiger، با تجربه‌ای که مشتری‌های شما واقعاً دوست دارند"
      />
      <div className="grid gap-6 sm:grid-cols-2">
        {CRM_PILLARS.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.06 }}
            className="group relative rounded-3xl bg-white/50 p-7 shadow-lg shadow-black/5 transition-all duration-500 hover:-translate-y-2 hover:shadow-xl dark:bg-white/5 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-all duration-500 group-hover:scale-110",
                  p.gradient,
                )}
              >
                <p.icon className="size-5" />
              </div>
              <h3 className="text-lg font-bold">{p.title}</h3>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {p.items.map((it) => (
                <span
                  key={it}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-4 py-2 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm dark:bg-white/5"
                >
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  {it}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Club Differentiator */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.6 }}
        className="relative mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-amber-50 via-orange-50 to-amber-50/50 p-8 shadow-xl shadow-black/5 dark:from-amber-950/20 dark:via-orange-950/20 dark:to-amber-950/20 sm:p-10"
      >
        <div
          aria-hidden
          className="absolute -top-24 start-1/4 h-64 w-64 animate-aurora rounded-full bg-amber-300/20 blur-3xl"
        />
        <div className="relative">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/25">
              <Crown className="size-6" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold">
                باشگاه مشتریان — فراتر از CRM
              </h3>
              <p className="text-sm text-muted-foreground">
                چیزی که Vtiger برای شما نمی‌سازد؛ Clubinex از روز اول دارد.
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {CLUB_DIFF.map((it) => (
              <span
                key={it}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-amber-500/20 to-orange-500/10 px-4 py-2.5 text-xs font-bold text-amber-700 backdrop-blur-sm dark:text-amber-300"
              >
                <Sparkles className="size-3.5" />
                {it}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
