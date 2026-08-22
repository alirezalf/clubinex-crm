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

/** Load app settings (accent, font, brand, license, …). */
export function useAppSettings() {
  const settings = useQuery(api.settings.appSettings);
  const license = useQuery(api.settings.licenseStatus);
  return { settings, license };
}
