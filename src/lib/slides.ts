/** Font choices for slides (mirrors the app-wide font setting). */
export const SLIDE_FONTS: Record<string, { label: string; family: string }> = {
  default: { label: "پیش‌فرض سیستم", family: "" },
  tahoma: { label: "تاهوما", family: "Tahoma, 'Segoe UI', sans-serif" },
  vazirmatn: { label: "وزیرمتن", family: "'Vazirmatn', Tahoma, sans-serif" },
  iransansx: { label: "ایران‌سنس", family: "'IRANSansX', Tahoma, sans-serif" },
  shabnam: { label: "شبنم", family: "'Shabnam', Tahoma, sans-serif" },
};

/** Transition effects for the full-screen hero slider. */
export const SLIDE_EFFECTS: Record<string, { label: string }> = {
  fade: { label: "محو (Fade)" },
  slide: { label: "اسلاید (Slide)" },
  zoom: { label: "بزرگ‌نمایی (Zoom)" },
  kenburns: { label: "حرکت آرام تصویر (Ken Burns)" },
};

/** Gradient backgrounds used when a slide has no image. */
export const SLIDE_ACCENTS: Record<
  string,
  { label: string; gradient: string }
> = {
  indigo: {
    label: "نیلی",
    gradient: "from-indigo-600 via-violet-600 to-sky-500",
  },
  violet: {
    label: "بنفش",
    gradient: "from-violet-600 via-purple-600 to-fuchsia-500",
  },
  emerald: {
    label: "زمردی",
    gradient: "from-emerald-600 via-teal-600 to-cyan-500",
  },
  teal: {
    label: "سبزآبی",
    gradient: "from-teal-600 via-cyan-600 to-sky-500",
  },
  sky: {
    label: "آسمانی",
    gradient: "from-sky-600 via-blue-600 to-indigo-500",
  },
  rose: {
    label: "سرخ",
    gradient: "from-rose-600 via-pink-600 to-orange-500",
  },
  amber: {
    label: "کهربایی",
    gradient: "from-amber-500 via-orange-500 to-rose-500",
  },
  night: {
    label: "شب",
    gradient: "from-slate-900 via-indigo-950 to-slate-900",
  },
};

export type HeroSlide = {
  _id: string;
  title: string;
  subtitle?: string;
  image?: string;
  emoji?: string;
  accent?: string;
  font?: string;
  effect?: string;
  ctaText?: string;
  ctaLink?: string;
  secondaryText?: string;
  secondaryLink?: string;
  active: boolean;
  order: number;
};

export type Testimonial = {
  _id: string;
  quote: string;
  author: string;
  role?: string;
  rating?: number;
  emoji?: string;
  accent?: string;
  active: boolean;
  order: number;
};
