/**
 * صفحه اصلی (لندینگ) برای نمایش معرفی و خدمات باشگاه
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { ProductCard } from "@/components/ProductCard";
import { GlobalSearch } from "@/components/GlobalSearch";
import { HeroSlider } from "@/components/HeroSlider";
import { TestimonialsSlider } from "@/components/TestimonialsSlider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useAppSettings } from "@/hooks/use-app-settings";
import { ThemeToggle } from "@/components/ThemeToggle";
import { JalaliClock } from "@/components/JalaliClock";
import { formatJalaliFull, toFaDigits, toJalali } from "@/lib/jalali";
import logo from "@/assets/clubinex-mark.svg";
import { useQuery } from "convex/react";
import { motion, useMotionValue, useScroll, useSpring } from "framer-motion";
import {
  ArrowLeft,
  CalendarCheck,
  CreditCard,
  Headset,
  LayoutDashboard,
  MessagesSquare,
  Search,
  Sparkles,
  Store,
  Users,
  Zap,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
  Github,
  Twitter,
  Linkedin,
  Instagram,
  Youtube,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { LiveStatsSection } from "./landing/LiveStatsSection";
import { FloatingPreviewCards } from "./landing/FloatingPreviewCards";
import { FaqSection } from "./landing/FaqSection";
import { FeaturesSection } from "./landing/FeaturesSection";
import { CrmPowerSection } from "./landing/CrmPowerSection";
import { CommunityPreviewSection } from "./landing/CommunityPreviewSection";
import { SectionHeader } from "./landing/SectionHeader";
import { GradientText } from "./landing/GradientText";

// ============ CONSTANTS ============
const STEPS = [
  {
    n: "۱",
    title: "عضو شوید",
    desc: "با ایمیل خود ثبت‌نام کنید و در چند ثانیه وارد باشگاه شوید.",
  },
  {
    n: "۲",
    title: "کشف کنید",
    desc: "از کاتالوگ دیدن کنید، جلسه رزرو کنید یا خرید خود را انجام دهید.",
  },
  {
    n: "۳",
    title: "پیش بروید",
    desc: "سفارش‌ها و رزروها را در داشبورد دنبال کنید و در انجمن فعال باشید.",
  },
];

// ============ ANIMATION VARIANTS ============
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

// ============ COMPONENTS ============
// ============ MAIN PAGE ============
export default function Landing() {
  const { isAuthenticated } = useAuth();
  const { settings } = useAppSettings();
  const products = useQuery(api.products.list);
  const categories = useQuery(api.products.categories);
  const posts = useQuery(api.posts.list);
  const faqs = useQuery(api.support.listFaqs);
  const landingStats = useQuery(api.demo.landingStats);
  const heroSlides = useQuery(api.slides.heroSlides);
  const testimonials = useQuery(api.slides.testimonials);

  // Mobile states
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Scroll progress
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  // Mouse parallax for hero
  const orbX = useMotionValue(0);
  const orbY = useMotionValue(0);
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      orbX.set((e.clientX / window.innerWidth - 0.5) * 20);
      orbY.set((e.clientY / window.innerHeight - 0.5) * 20);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [orbX, orbY]);

  // Live preview data
  const chatDemo = (faqs ?? [])[0];
  const monthly = landingStats?.monthlyOrders ?? [];
  const maxCount = Math.max(1, ...monthly.map((m) => m.count));
  const chartBars =
    landingStats === undefined
      ? undefined
      : monthly.map((m) => ({
          label: m.label,
          count: m.count,
          h: m.count === 0 ? 4 : Math.round((m.count / maxCount) * 84) + 8,
        }));
  const firstCount = monthly[0]?.count ?? 0;
  const lastCount = monthly[monthly.length - 1]?.count ?? 0;
  const growthPct =
    firstCount > 0
      ? Math.round(((lastCount - firstCount) / firstCount) * 100)
      : lastCount > 0
        ? 100
        : 0;
  const growthPositive = growthPct >= 0;

  const brandName = settings?.brandName || "Clubinex";
  const jalaliYear = toFaDigits(toJalali(new Date()).jy);
  const todayJalali = formatJalaliFull(new Date());

  const featured = (products ?? []).filter((p) => p.featured).slice(0, 4);
  const preview = featured.length > 0 ? featured : (products ?? []).slice(0, 4);

  const stats = [
    { label: "محصول و خدمت فعال", value: products?.length, icon: Store },
    {
      label: "دسته‌بندی کاتالوگ",
      value: categories?.length,
      icon: CalendarCheck,
    },
    { label: "مطلب در انجمن", value: posts?.length, icon: MessagesSquare },
    { label: "پاسخ سریع", value: faqs?.length, icon: Zap },
    { label: "عضو باشگاه", value: landingStats?.memberCount, icon: Users },
    { label: "سفارش موفق", value: landingStats?.paidOrders, icon: CreditCard },
  ];

  const openLiveChat = () =>
    window.dispatchEvent(new CustomEvent("clubinex:open-chat"));

  const scrollToFaq = () =>
    document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" });

  const marqueeItems = (categories ?? []).length > 0 ? categories : null;

  // Navigation items
  const navItems = [
    { label: "کاتالوگ", href: "/catalog" },
    { label: "انجمن", href: "/community" },
    { label: "سوالات متداول", action: scrollToFaq },
  ];

  return (
    <div
      dir="rtl"
      className="min-h-screen overflow-x-hidden bg-gradient-to-b from-slate-50 via-white to-slate-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950"
    >
      {/* ===== SCROLL PROGRESS ===== */}
      <motion.div
        aria-hidden
        className="fixed inset-x-0 top-0 z-[60] h-1 origin-right bg-gradient-to-l from-primary via-violet-500 to-sky-400"
        style={{ scaleX: progress }}
      />

      {/* ===== AURORA BACKGROUND ===== */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <motion.div style={{ x: orbX, y: orbY }} className="absolute inset-0">
          <div className="absolute -top-44 start-[12%] h-[40rem] w-[40rem] animate-aurora rounded-full bg-sky-300/20 blur-3xl dark:bg-sky-500/10" />
          <div className="absolute top-[16%] -end-36 h-[35rem] w-[35rem] animate-aurora-slow rounded-full bg-violet-300/20 blur-3xl dark:bg-violet-500/10" />
          <div className="absolute bottom-[8%] start-[28%] h-[35rem] w-[35rem] animate-aurora rounded-full bg-teal-200/20 blur-3xl [animation-delay:-7s] dark:bg-teal-500/10" />
          <div className="absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2 h-[50rem] w-[50rem] rounded-full bg-primary/5 blur-3xl" />
        </motion.div>
        <div className="bg-grid absolute inset-0 opacity-[0.02] dark:opacity-[0.04]" />
      </div>

      {/* ===== NAVBAR - SINGLE LINE WITH SMART MANAGEMENT ===== */}
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* ===== LEFT: Logo ===== */}
          <Link to="/" className="flex shrink-0 items-center gap-2 group">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative"
            >
              <img
                src={logo}
                alt={brandName}
                width={32}
                height={32}
                className="rounded-xl shadow-md"
              />
              <span className="absolute -inset-1 rounded-xl bg-primary/20 blur-md opacity-0 transition-opacity group-hover:opacity-100" />
            </motion.div>
            <span className="hidden sm:inline text-lg font-extrabold bg-gradient-to-r from-primary to-violet-600 bg-clip-text text-transparent">
              {brandName}
            </span>
          </Link>

          {/* ===== CENTER: Desktop Navigation + Search ===== */}
          <div className="hidden lg:flex items-center gap-4 flex-1 justify-center">
            {/* Navigation */}
            <nav className="flex items-center gap-1">
              {navItems.map((item) => (
                <motion.div key={item.label} whileHover={{ y: -1 }}>
                  {item.href ? (
                    <Link
                      to={item.href}
                      className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-white/70 hover:text-foreground dark:hover:bg-white/10"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <button
                      onClick={item.action}
                      className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-white/70 hover:text-foreground dark:hover:bg-white/10"
                    >
                      {item.label}
                    </button>
                  )}
                </motion.div>
              ))}
            </nav>
            {/* Search */}
            <div className="max-w-xs flex-1">
              <GlobalSearch />
            </div>
          </div>

          {/* ===== RIGHT: Actions ===== */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Mobile Menu Toggle */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-full hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              aria-label="منو"
            >
              {isMobileMenuOpen ? (
                <X className="size-4 text-muted-foreground" />
              ) : (
                <Menu className="size-4 text-muted-foreground" />
              )}
            </motion.button>

            {/* Mobile Search Toggle - shows on tablet & mobile */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="lg:hidden p-2 rounded-full hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              aria-label="جستجو"
            >
              <Search className="size-4 text-muted-foreground" />
            </motion.button>

            {/* Clock - hidden on mobile, shown on tablet+ */}
            <div className="hidden md:flex items-center">
              <JalaliClock showSeconds={false} />
            </div>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* ===== AUTH BUTTON - SINGLE CTA ===== */}
            {isAuthenticated ? (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  asChild
                  size="sm"
                  className="rounded-full shadow-lg shadow-primary/20 text-xs sm:text-sm px-3 sm:px-5"
                >
                  <Link to="/dashboard">
                    <span className="hidden xs:inline">داشبورد</span>
                    <span className="xs:hidden">
                      <LayoutDashboard className="size-4" />
                    </span>
                    <ArrowLeft className="size-3 sm:size-4" />
                  </Link>
                </Button>
              </motion.div>
            ) : (
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  asChild
                  size="sm"
                  className="rounded-full shadow-lg shadow-primary/30 text-xs sm:text-sm px-3 sm:px-5"
                >
                  <Link to="/auth?returnTo=/dashboard">
                    <span className="hidden xs:inline">ورود / عضویت</span>
                    <span className="xs:hidden">
                      <ArrowLeft className="size-4" />
                    </span>
                    <ArrowLeft className="size-3 sm:size-4 hidden xs:inline" />
                  </Link>
                </Button>
              </motion.div>
            )}
          </div>
        </div>

        {/* ===== MOBILE & TABLET OVERLAY MENU ===== */}
        <motion.div
          initial={false}
          animate={{
            height: isMobileMenuOpen ? "auto" : 0,
            opacity: isMobileMenuOpen ? 1 : 0,
          }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="overflow-hidden lg:hidden border-t border-white/20 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60"
        >
          <div className="px-4 py-4 space-y-3">
            {/* Navigation Links */}
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 }}
                >
                  {item.href ? (
                    <Link
                      to={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-white/70 dark:hover:bg-white/10"
                    >
                      {item.label}
                      <ArrowLeft className="size-3.5 text-muted-foreground" />
                    </Link>
                  ) : (
                    <button
                      onClick={() => {
                        if (item.action) item.action();
                        setIsMobileMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-white/70 dark:hover:bg-white/10"
                    >
                      {item.label}
                      <ArrowLeft className="size-3.5 text-muted-foreground" />
                    </button>
                  )}
                </motion.div>
              ))}
              {/* Clock in mobile menu */}
              <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-muted-foreground">
                <JalaliClock showSeconds={false} />
              </div>
            </nav>
          </div>
        </motion.div>

        {/* ===== MOBILE & TABLET SEARCH OVERLAY ===== */}
        <motion.div
          initial={false}
          animate={{
            height: isSearchOpen ? "auto" : 0,
            opacity: isSearchOpen ? 1 : 0,
          }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="overflow-hidden lg:hidden border-t border-white/20 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/60"
        >
          <div className="px-4 py-3">
            <GlobalSearch />
          </div>
        </motion.div>
      </header>

      {/* ===== HERO SLIDER ===== */}
      <HeroSlider
        slides={heroSlides}
        isAuthenticated={isAuthenticated}
        brandName={brandName}
      />

      {/* ===== LIVE STATS ===== */}
      <LiveStatsSection stats={stats} landingStats={landingStats} />

      {/* ===== FLOATING PREVIEW CARDS ===== */}
      <FloatingPreviewCards
        landingStats={landingStats}
        todayJalali={todayJalali}
        openLiveChat={openLiveChat}
        chatDemo={chatDemo}
        chartBars={chartBars}
        monthly={monthly}
        growthPositive={growthPositive}
        growthPct={growthPct}
      />

      {/* ===== CATEGORY MARQUEE ===== */}
      {marqueeItems && (
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
          <div className="glass relative overflow-hidden rounded-3xl py-5 shadow-xl shadow-black/5">
            <div className="pointer-events-none absolute inset-y-0 start-0 z-10 w-24 bg-gradient-to-r from-background to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 end-0 z-10 w-24 bg-gradient-to-l from-background to-transparent" />
            <div dir="ltr" className="flex w-max animate-marquee gap-4 px-8">
              {[...marqueeItems, ...marqueeItems].map((c, i) => (
                <motion.span
                  key={`${c}-${i}`}
                  whileHover={{ scale: 1.05 }}
                  className="glass-chip flex shrink-0 items-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-all hover:shadow-md"
                >
                  <Store className="size-4 text-primary" />
                  {c}
                </motion.span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== CATALOG PREVIEW ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeader
            badge="کاتالوگ باشگاه"
            title="آنچه در Clubinex پیدا می‌کنید"
            description="از محصولات و خدمات گرفته تا رویدادها و عضویت‌ها"
            align="right"
          />
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <Button
              variant="outline"
              asChild
              className="rounded-full shadow-sm"
            >
              <Link to="/catalog">
                همه کالاها
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          </motion.div>
        </div>
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {products === undefined
            ? Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-2xl" />
              ))
            : preview.map((p, i) => (
                <motion.div
                  key={p._id}
                  variants={fadeUp}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                >
                  <ProductCard product={p} />
                </motion.div>
              ))}
        </motion.div>
      </section>

      {/* ===== FEATURES ===== */}
      <FeaturesSection />

      {/* ===== CRM POWER ===== */}
      <CrmPowerSection />

      {/* ===== FAQ ===== */}
      <FaqSection faqs={faqs} openLiveChat={openLiveChat} />

      {/* ===== COMMUNITY ===== */}
      <CommunityPreviewSection posts={posts} />

      {/* ===== TESTIMONIALS ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <SectionHeader
          badge="نظرات مشتریان"
          title="مشتریان Clubinex چه می‌گویند"
          description="تعریف‌ها و نقل‌قول‌های واقعی — از پنل مدیریت قابل ویرایش است"
        />
        <TestimonialsSlider items={testimonials} />
      </section>

      {/* ===== STEPS ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="glass relative overflow-hidden rounded-3xl border border-white/30 p-8 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 sm:p-12">
          <div
            aria-hidden
            className="absolute -top-24 start-1/4 h-64 w-64 animate-aurora rounded-full bg-violet-300/20 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-24 end-1/4 h-64 w-64 animate-aurora-slow rounded-full bg-sky-300/20 blur-3xl"
          />
          <div className="relative">
            <SectionHeader
              badge="چطور کار می‌کند"
              title="در سه قدم عضو باشگاه شوید"
            />
            <div className="grid gap-8 sm:grid-cols-3">
              {STEPS.map((s) => (
                <motion.div
                  key={s.n}
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{
                    duration: 0.5,
                    delay: (Number(s.n) - 1) * 0.12,
                  }}
                  className="relative text-center"
                >
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      type: "spring",
                      stiffness: 200,
                      damping: 16,
                      delay: (Number(s.n) - 1) * 0.12,
                    }}
                    className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-500 text-2xl font-extrabold text-white shadow-lg shadow-primary/20"
                  >
                    {s.n}
                  </motion.div>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-7 text-muted-foreground">
                    {s.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== CTA BAND ===== */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-violet-500/10 to-sky-400/10 p-12 text-center shadow-2xl shadow-black/5 sm:p-20"
        >
          <div
            aria-hidden
            className="absolute -top-24 start-1/4 h-64 w-64 animate-aurora rounded-full bg-violet-300/30 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-24 end-1/4 h-64 w-64 animate-aurora-slow rounded-full bg-sky-300/30 blur-3xl"
          />
          <div className="relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary"
            >
              <Sparkles className="size-3.5" />
              شروع رایگان
            </motion.div>
            <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
              همین حالا عضو <GradientText>{brandName}</GradientText> شوید
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              کاتالوگ را ببینید، جلسه رزرو کنید و در انجمن اعضا فعال شوید.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <Button
                  size="lg"
                  asChild
                  className="rounded-full px-10 shadow-lg shadow-primary/30"
                >
                  <Link
                    to={
                      isAuthenticated ? "/catalog" : "/auth?returnTo=/catalog"
                    }
                  >
                    شروع کنید
                    <ArrowLeft className="size-4" />
                  </Link>
                </Button>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <Button
                  size="lg"
                  variant="outline"
                  onClick={openLiveChat}
                  className="rounded-full px-10"
                >
                  <Headset className="size-4 text-primary" />
                  گفتگو با پشتیبانی
                </Button>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-white/60 bg-white/40 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand */}
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-3">
                <img
                  src={logo}
                  alt={brandName}
                  width={40}
                  height={40}
                  className="rounded-xl shadow-md"
                />
                <div>
                  <div className="text-lg font-bold">{brandName}</div>
                  <div className="text-sm text-muted-foreground">
                    باشگاه مشتریان هوشمند
                  </div>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground max-w-xs">
                یکپارچه‌ترین پلتفرم مدیریت ارتباط با مشتری، باشگاه مشتریان و
                فروش.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-bold mb-4">دسترسی سریع</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/catalog"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    کاتالوگ
                  </Link>
                </li>
                <li>
                  <Link
                    to="/community"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    انجمن
                  </Link>
                </li>
                <li>
                  <button
                    onClick={scrollToFaq}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    سوالات متداول
                  </button>
                </li>
                <li>
                  <button
                    onClick={openLiveChat}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    پشتیبانی زنده
                  </button>
                </li>
              </ul>
            </div>

            {/* Account */}
            <div>
              <h4 className="font-bold mb-4">حساب کاربری</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/auth"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ورود / عضویت
                  </Link>
                </li>
                <li>
                  <Link
                    to="/dashboard"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    داشبورد من
                  </Link>
                </li>
                <li>
                  <Link
                    to="/profile"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    پروفایل
                  </Link>
                </li>
              </ul>
            </div>

            {/* Info */}
            <div>
              <h4 className="font-bold mb-4">اطلاعات</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Phone className="size-3.5" /> ۰۲۱-۱۲۳۴-۵۶۷۸
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="size-3.5" /> info@clubinex.com
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="size-3.5" /> تهران، ونک
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom */}
          <div className="mt-10 border-t border-white/20 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="text-xs text-muted-foreground">
                © {jalaliYear} {brandName}. تمامی حقوق محفوظ است.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">
                ساخته شده با
              </span>
              <span className="text-sm font-bold bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
                Clubinex
              </span>
            </div>
            <div className="flex items-center gap-3">
              <motion.a
                href="#"
                whileHover={{ scale: 1.1 }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Github className="size-4" />
              </motion.a>
              <motion.a
                href="#"
                whileHover={{ scale: 1.1 }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Twitter className="size-4" />
              </motion.a>
              <motion.a
                href="#"
                whileHover={{ scale: 1.1 }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Linkedin className="size-4" />
              </motion.a>
              <motion.a
                href="#"
                whileHover={{ scale: 1.1 }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Instagram className="size-4" />
              </motion.a>
              <motion.a
                href="#"
                whileHover={{ scale: 1.1 }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Youtube className="size-4" />
              </motion.a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
