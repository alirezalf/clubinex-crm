/**
 * ثبت تم‌های برنامه — Claymorphism و چند تم نمونه
 * Each theme maps to a CSS class on <html> (see src/index.css) that
 * redefines the Tailwind v4 / shadcn design tokens.
 */
export interface ThemeDef {
  /** Class name + persisted id, e.g. "clay" */
  id: string;
  /** Persian display name */
  name: string;
  /** Short Persian description */
  description: string;
  /** Whether this theme is a dark surface (keeps `dark:` utilities active) */
  dark: boolean;
  /** Preview swatches rendered in the settings picker */
  colors: [string, string, string, string];
}

export const THEMES: ThemeDef[] = [
  {
    id: "light",
    name: "شیشه‌ای روشن",
    description: "سطح‌های نیمه‌شفاف و آبی خنک — ظاهر پیش‌فرض",
    dark: false,
    colors: ["#f4f6ff", "#6d6df6", "#ffffff", "#dfe5ff"],
  },
  {
    id: "dark",
    name: "شیشه‌ای تیره",
    description: "حالت تاریک با سایه‌های عمیق آبی",
    dark: true,
    colors: ["#151a2e", "#9aa6ff", "#232946", "#3a3f6b"],
  },
  {
    id: "clay",
    name: "Claymorphism",
    description: "خمیری و نرم؛ پاستلی گرم با سایه‌های برجسته",
    dark: false,
    colors: ["#f7efe3", "#d9815c", "#b9ccb1", "#8fa9c9"],
  },
  {
    id: "ocean",
    name: "اقیانوس",
    description: "آبی‌های آرام و فیروزه‌ای برای حس تمرکز",
    dark: false,
    colors: ["#e9f3fb", "#3b82c4", "#7fd4e6", "#bfe0f5"],
  },
  {
    id: "forest",
    name: "جنگل",
    description: "سبزهای مریم‌گلی و خاکیِ طبیعی",
    dark: false,
    colors: ["#eef5ec", "#4f9d6b", "#cde4cd", "#a8c9a8"],
  },
  {
    id: "sunset",
    name: "غروب",
    description: "گرم و صمیمی با هلویی و آجری",
    dark: false,
    colors: ["#fdf0e6", "#e8795f", "#f6c9a8", "#f3a0a0"],
  },
  {
    id: "midnight",
    name: "نیمه‌شب",
    description: "سرمه‌ای عمیق با هایلایت بنفش‌آبی",
    dark: true,
    colors: ["#131a33", "#7c8cf8", "#1e2748", "#2c3866"],
  },
];

export const THEME_IDS = THEMES.map((t) => t.id);

export const DEFAULT_THEME = "light";

export function getThemeById(id: string | undefined): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function isDarkTheme(id: string | undefined): boolean {
  return getThemeById(id).dark;
}
