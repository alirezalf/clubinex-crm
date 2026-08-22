/**
 * اعمال سراسری تنظیمات ظاهری (فونت و رنگ اصلی) روی کل برنامه —
 * هم صفحات عمومی و هم پنل/CRM.
 */
import { api } from "@/convex/_generated/api";
import {
  ACCENTS,
  DEFAULT_MODAL_COLOR,
  DEFAULT_MODAL_OPACITY,
  FONTS,
  MODAL_COLORS,
} from "@/hooks/use-app-settings";
import { useQuery } from "convex/react";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

let fontGuardStyle: HTMLStyleElement | null = null;

/**
 * Applies the chosen font with the highest possible priority:
 *  - sets the shared `--font-sans` / `--default-font-family` tokens (used by
 *    Tailwind preflight, `font-sans` utilities and every inherited element),
 *  - sets the inline `font-family` on `<html>` and `<body>`,
 *  - injects a `!important` guard rule so no stylesheet ordering can win.
 */
function applyFont(family: string) {
  const root = document.documentElement;
  root.style.setProperty("--font-sans", family);
  root.style.setProperty("--default-font-family", family);
  document.body.style.fontFamily = family;

  if (!fontGuardStyle) {
    fontGuardStyle = document.createElement("style");
    fontGuardStyle.setAttribute("data-app-font-guard", "true");
    document.head.appendChild(fontGuardStyle);
  }
  fontGuardStyle.textContent = `
    html, body { font-family: ${family} !important; }
    :root { --font-sans: ${family} !important; --default-font-family: ${family} !important; }
  `;
}

export function AppSettingsEffect() {
  const settings = useQuery(api.settings.appSettings);
  const { resolvedTheme } = useTheme();
  // Latest font key, so a slow `document.fonts.ready` can't re-apply an old
  // choice after the user already picked a new one.
  const fontKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;

    // Font — set the shared --font-sans token so every element (including
    // `font-sans` utilities, headings, menus and footers) follows the choice.
    const fontKey = settings.font || "default";
    const font = FONTS[fontKey] ?? FONTS.default;
    fontKeyRef.current = fontKey;
    applyFont(font.family);
    // Re-apply once webfonts finish loading so a slow CDN can't leave the
    // fallback visible forever.
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (fontKeyRef.current === fontKey) applyFont(font.family);
      });
    }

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

    // Modal surface: color + translucency, applied via CSS vars so every
    // dialog/sheet follows the setting while staying theme-consistent.
    const modalKey = settings.modalColor || DEFAULT_MODAL_COLOR;
    const modalBase = MODAL_COLORS[modalKey]?.color ?? "var(--background)";
    const opacity = Math.min(
      100,
      Math.max(50, Number(settings.modalOpacity) || DEFAULT_MODAL_OPACITY),
    );
    const modalBg =
      opacity >= 100
        ? modalBase
        : `color-mix(in srgb, ${modalBase} ${opacity}%, transparent)`;
    root.style.setProperty("--modal-bg", modalBg);
    // Backdrop follows the same slider (scaled) so it never overpowers the UI.
    const overlayAlpha = Math.round(opacity * 0.55);
    root.style.setProperty(
      "--modal-overlay",
      `color-mix(in srgb, #020617 ${overlayAlpha}%, transparent)`,
    );
  }, [settings, resolvedTheme]);

  return null;
}
