/**
 * اعمال سراسری تنظیمات ظاهری (فونت و رنگ اصلی) روی کل برنامه —
 * هم صفحات عمومی و هم پنل/CRM.
 */
import { api } from "@/convex/_generated/api";
import { ACCENTS, FONTS } from "@/hooks/use-app-settings";
import { useQuery } from "convex/react";
import { useTheme } from "next-themes";
import { useEffect } from "react";

export function AppSettingsEffect() {
  const settings = useQuery(api.settings.appSettings);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;

    // Font — set the shared --font-sans token so every element (including
    // `font-sans` utilities, headings, menus and footers) follows the choice.
    const font = FONTS[settings.font] ?? FONTS.default;
    root.style.setProperty("--font-sans", font.family);
    document.body.style.fontFamily = font.family;

    // Accent color only tweaks the default light/dark glass themes; curated
    // themes (clay, ocean, …) carry their own full palette.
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

  return null;
}
