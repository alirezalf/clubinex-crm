/**
 * ماژول use-app-settings.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";

export const ACCENTS: Record<
  string,
  { label: string; swatch: string; primary: string }
> = {
  indigo: { label: "نیلی", swatch: "#6366f1", primary: "oklch(0.52 0.2 268)" },
  violet: { label: "بنفش", swatch: "#8b5cf6", primary: "oklch(0.55 0.22 295)" },
  emerald: {
    label: "زمردی",
    swatch: "#10b981",
    primary: "oklch(0.62 0.17 165)",
  },
  teal: { label: "سبزآبی", swatch: "#14b8a6", primary: "oklch(0.6 0.15 190)" },
  sky: { label: "آسمانی", swatch: "#0ea5e9", primary: "oklch(0.58 0.17 235)" },
  rose: { label: "سرخ", swatch: "#f43f5e", primary: "oklch(0.6 0.2 15)" },
  amber: {
    label: "کهربایی",
    swatch: "#f59e0b",
    primary: "oklch(0.72 0.17 75)",
  },
  cyan: {
    label: "فیروزه‌ای",
    swatch: "#06b6d4",
    primary: "oklch(0.6 0.14 205)",
  },
};

export const FONTS: Record<string, { label: string; family: string }> = {
  default: {
    label: "پیش‌فرض برنامه (وزیرمتن)",
    family: "'Vazirmatn', Tahoma, 'Segoe UI', sans-serif",
  },
  vazirmatn: { label: "وزیرمتن", family: "'Vazirmatn', Tahoma, sans-serif" },
  shabnam: { label: "شبنم", family: "'Shabnam', Tahoma, sans-serif" },
  sahel: { label: "صحت", family: "'Sahel', Tahoma, sans-serif" },
  tahoma: { label: "تاهوما (سیستمی)", family: "Tahoma, 'Segoe UI', sans-serif" },
};

/** سطح مودال‌ها — رنگ پس‌زمینهٔ مودال/شیت و پنل‌های شناور. */
export const MODAL_COLORS: Record<string, { label: string; color: string }> = {
  auto: { label: "هماهنگ با تم", color: "var(--background)" },
  white: { label: "سفید", color: "#ffffff" },
  cream: { label: "کرم روشن", color: "#faf6ee" },
  slate: { label: "خاکستری ملایم", color: "#f1f5f9" },
  navy: { label: "سرمه‌ای", color: "#1e2748" },
  black: { label: "مشکی", color: "#0b0f1a" },
};

export const DEFAULT_MODAL_COLOR = "auto";
export const DEFAULT_MODAL_OPACITY = 100; // ٪ شفافیت (۱۰۰ = کاملاً مات)

/** رنگ نوار ابزار بالای پنل (تولبار). `swatch` برای پیش‌نمایش دایره در تنظیمات. */
export const TOOLBAR_STYLES: Record<
  string,
  { label: string; light: string; dark: string; swatch: string }
> = {
  auto: {
    label: "هماهنگ با تم",
    light: "from-sky-50/50 via-indigo-50/50 to-purple-50/50",
    dark: "dark:from-sky-950/20 dark:via-indigo-950/20 dark:to-purple-950/20",
    swatch: "linear-gradient(135deg,#7dd3fc,#a5b4fc,#c4b5fd)",
  },
  sky: {
    label: "آسمانی",
    light: "from-sky-50/80 via-sky-100/60 to-sky-50/40",
    dark: "dark:from-sky-950/40 dark:via-sky-900/30 dark:to-sky-950/20",
    swatch: "linear-gradient(135deg,#38bdf8,#bae6fd)",
  },
  indigo: {
    label: "نیلی",
    light: "from-indigo-50/80 via-indigo-100/60 to-indigo-50/40",
    dark: "dark:from-indigo-950/40 dark:via-indigo-900/30 dark:to-indigo-950/20",
    swatch: "linear-gradient(135deg,#6366f1,#c7d2fe)",
  },
  emerald: {
    label: "زمردی",
    light: "from-emerald-50/80 via-emerald-100/60 to-emerald-50/40",
    dark: "dark:from-emerald-950/40 dark:via-emerald-900/30 dark:to-emerald-950/20",
    swatch: "linear-gradient(135deg,#34d399,#a7f3d0)",
  },
  amber: {
    label: "کهربایی",
    light: "from-amber-50/80 via-amber-100/60 to-amber-50/40",
    dark: "dark:from-amber-950/40 dark:via-amber-900/30 dark:to-amber-950/20",
    swatch: "linear-gradient(135deg,#fbbf24,#fde68a)",
  },
  rose: {
    label: "سرخ",
    light: "from-rose-50/80 via-rose-100/60 to-rose-50/40",
    dark: "dark:from-rose-950/40 dark:via-rose-900/30 dark:to-rose-950/20",
    swatch: "linear-gradient(135deg,#fb7185,#fecdd3)",
  },
  slate: {
    label: "خنثی",
    light: "from-slate-100/70 via-slate-200/50 to-slate-100/40",
    dark: "dark:from-slate-900/50 dark:via-slate-800/40 dark:to-slate-900/30",
    swatch: "linear-gradient(135deg,#94a3b8,#e2e8f0)",
  },
  transparent: {
    label: "بدون رنگ",
    light: "from-transparent via-transparent to-transparent",
    dark: "dark:from-transparent dark:via-transparent dark:to-transparent",
    swatch: "repeating-linear-gradient(45deg,#cbd5e1 0 2px,transparent 2px 4px)",
  },
};

export const DEFAULT_TOOLBAR_COLOR = "auto";

/** Load app settings (accent, font, brand, license, …). */
export function useAppSettings() {
  const settings = useQuery(api.settings.appSettings);
  const license = useQuery(api.settings.licenseStatus);
  return { settings, license };
}
