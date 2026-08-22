/**
 * ماژول use-app-settings.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { useTheme } from "next-themes";
import { useEffect } from "react";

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
  default: { label: "پیش‌فرض سیستم", family: "" },
  tahoma: { label: "تاهوما", family: "Tahoma, 'Segoe UI', sans-serif" },
  vazirmatn: { label: "وزیرمتن", family: "'Vazirmatn', Tahoma, sans-serif" },
  iransansx: { label: "ایران‌سنس", family: "'IRANSansX', Tahoma, sans-serif" },
  shabnam: { label: "شبنم", family: "'Shabnam', Tahoma, sans-serif" },
};

/** Load app settings and apply the chosen accent + font live. */
export function useAppSettings() {
  const settings = useQuery(api.settings.appSettings);
  const license = useQuery(api.settings.licenseStatus);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    const font = FONTS[settings.font] ?? FONTS.default;
    document.body.style.fontFamily = font.family;

    // The accent color only tweaks the default light/dark glass themes;
    // curated themes (clay, ocean, …) carry their own full palette.
    const theme = resolvedTheme ?? "light";
    const supportsAccent = theme === "light" || theme === "dark";
    if (supportsAccent) {
      const accent = ACCENTS[settings.accent] ?? ACCENTS.indigo;
      root.style.setProperty("--primary", accent.primary);
      root.style.setProperty("--ring", accent.primary);
      root.style.setProperty("--chart-1", accent.primary);
      root.style.setProperty("--sidebar-primary", accent.primary);
    } else {
      root.style.removeProperty("--primary");
      root.style.removeProperty("--ring");
      root.style.removeProperty("--chart-1");
      root.style.removeProperty("--sidebar-primary");
    }
  }, [settings, resolvedTheme]);

  return { settings, license };
}
