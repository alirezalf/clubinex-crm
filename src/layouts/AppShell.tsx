import { ToolbarNav } from "@/components/ToolbarNav";
/**
 * قالب اصلی صفحات پنل (شامل سایدبار و هدر)
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useAppSettings } from "@/hooks/use-app-settings";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationBell } from "@/components/NotificationBell";
import { GlobalSearch } from "@/components/GlobalSearch";
import { JalaliClock } from "@/components/JalaliClock";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { isStaffRole, ROLE_LABELS } from "@/lib/roles";
import { toFaDigits, toJalali } from "@/lib/jalali";
import { toast } from "sonner";
import { motion } from "framer-motion";
import logo from "@/assets/clubinex-mark.svg";
import {
  BarChart3,
  ChevronDown,
  CircleUserRound,
  Contact,
  Headset,
  FolderKanban,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu, ChevronRight, ChevronLeft,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  X,
} from "lucide-react";
import {
  NAV_ITEMS,
  CRM_NAV_ITEMS,
  PRODUCTIVITY_NAV_ITEMS,
  AI_NAV_ITEMS,
  SALES_NAV_ITEMS,
  SUPPORT_NAV_ITEMS,
  ADMIN_NAV_ITEMS,
  ALL_NAV_ITEMS,
} from "./navItems";
import { filterRoutesByModules, isModuleEnabled } from "@/lib/modules";
import { ReactNode, useEffect, useRef, useState } from "react";

// Remembered sidebar scroll across route changes (AppShell unmounts per route).
let savedSidebarScrollTop = 0;

/** Collapsible sidebar groups — items nest under these section headers. */
const SIDEBAR_SECTIONS: {
  id: string;
  title: string;
  icon: typeof LayoutDashboard;
  items: {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    badge: string | null;
  }[];
}[] = [
  {
    id: "home",
    title: "خانه",
    icon: Home,
    items: NAV_ITEMS.map((i) => ({ ...i, badge: i.badge as string | null })),
  },
  {
    id: "crm",
    title: "CRM",
    icon: Contact,
    items: CRM_NAV_ITEMS.map((i) => ({ ...i, badge: null as string | null })),
  },
  {
    id: "productivity",
    title: "بهره‌وری و هوش مصنوعی",
    icon: FolderKanban,
    items: [
      ...PRODUCTIVITY_NAV_ITEMS.map((i) => ({ ...i, badge: null as string | null })),
      ...AI_NAV_ITEMS.map((i) => ({ ...i, badge: null as string | null })),
    ],
  },
  {
    id: "sales",
    title: "فروش",
    icon: ShoppingCart,
    items: SALES_NAV_ITEMS.map((i) => ({
      ...i,
      badge: null as string | null,
    })),
  },
  {
    id: "support",
    title: "پشتیبانی",
    icon: Headset,
    items: SUPPORT_NAV_ITEMS.map((i) => ({
      ...i,
      badge: (i.badge as string | null) ?? null,
    })),
  },
  {
    id: "reports",
    title: "گزارش‌ها",
    icon: BarChart3,
    items: [
      {
        to: "/crm/reports",
        label: "گزارش‌های فروش",
        icon: BarChart3,
        badge: null,
      },
    ],
  },
  {
    id: "admin",
    title: "مدیریت باشگاه",
    icon: ShieldCheck,
    items: ADMIN_NAV_ITEMS.map((i) => ({
      ...i,
      badge: null as string | null,
    })),
  },
];
import { NavLink, useLocation, useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";

function NavLinkItem({
  to,
  label,
  icon: Icon,
  badge,
  count,
  compact,
  collapsed,
  onClick,
}: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge: string | null;
  count: number | undefined;
  compact?: boolean;
  collapsed?: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      key={to}
      to={to}
      end={to === "/admin" || to === "/dashboard" || to === "/crm"}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex shrink-0 rounded-2xl text-sm font-medium transition-colors relative", collapsed ? "justify-center" : "",
          compact
            ? "flex-col items-center justify-center gap-1.5 px-3 py-2 text-[10.5px] min-w-[72px]"
            : "items-center gap-3 px-3.5 py-2.5",
          isActive
            ? compact
              ? "bg-primary/15 text-primary shadow-sm ring-1 ring-primary/20"
              : "bg-primary/10 text-primary"
            : compact
              ? "text-slate-600 hover:bg-white/60 hover:text-foreground dark:text-slate-400 dark:hover:bg-white/10"
              : "text-muted-foreground hover:bg-white/70 hover:text-foreground dark:hover:bg-white/10",
        )
      }
    >
      <Icon className={cn("shrink-0", compact ? "size-5" : "size-4")} />
      <span
        className={cn("truncate", compact ? "w-full text-center" : "flex-1", collapsed && "hidden")}
      >
        {label}
      </span>
      {badge && count ? (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground",
            compact
              ? "absolute top-1 end-1.5 size-4 text-[9px]"
              : "size-5 text-[10px]",
          )}
        >
          {count > 9 ? "۹+" : count}
        </span>
      ) : null}
    </NavLink>
  );
}

export function AppShell({
  children,
  hideSidebar = false,
  hideToolbar = false,
  hideFooter = false,
}: {
  children: ReactNode;
  /** Hide the desktop sidebar entirely (used by immersive pages). */
  hideSidebar?: boolean;
  /** Hide the top toolbar/header entirely (used by immersive pages). */
  hideToolbar?: boolean;
  /** Hide the app footer entirely (used by immersive pages). */
  hideFooter?: boolean;
}) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("clubinex-sidebar-collapsed") === "1";
    } catch {
      return false;
    }
  });
  // باز/بسته بودن گروه‌های سایدبار — در localStorage ذخیره می‌شود.
  const [sectionsOpen, setSectionsOpen] = useState<Record<string, boolean>>(
    () => {
      const base: Record<string, boolean> = {
        home: true,
        crm: true,
        sales: true,
        support: true,
        reports: true,
        admin: true,
      };
      try {
        const raw = localStorage.getItem("clubinex-sidebar-sections");
        if (raw) {
          return {
            ...base,
            ...(JSON.parse(raw) as Record<string, boolean>),
          };
        }
      } catch {
        /* ignore */
      }
      return base;
    },
  );
  const sidebarNavRef = useRef<HTMLElement | null>(null);
  const { user, signOut, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { settings, license } = useAppSettings();
  const isAdmin = useQuery(api.admin.isAdmin);
  const unread = useQuery(api.messages.unreadCount);
  const unreadChat = useQuery(api.chat.unreadDirectCount);
  const unreadTickets = useQuery(api.tickets.unreadCount);
  const unreadSupport = useQuery(api.support.unreadForAdmins);
  const becomeAdmin = useMutation(api.admin.becomeAdmin);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(
          "clubinex-sidebar-collapsed",
          next ? "1" : "0",
        );
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const toggleSection = (id: string) => {
    setSectionsOpen((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(
          "clubinex-sidebar-sections",
          JSON.stringify(next),
        );
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // بخشِ حاوی مسیر فعلی همیشه باز می‌شود.
  useEffect(() => {
    const active = SIDEBAR_SECTIONS.find((s) =>
      s.items.some((i) => pathname === i.to || pathname.startsWith(i.to + "/")),
    );
    if (active && !sectionsOpen[active.id]) {
      setSectionsOpen((prev) => {
        const next = { ...prev, [active.id]: true };
        try {
          localStorage.setItem(
            "clubinex-sidebar-sections",
            JSON.stringify(next),
          );
        } catch {
          /* ignore */
        }
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // موقعیت اسکرول سایدبار بین صفحات حفظ می‌شود (چون AppShell در هر مسیر
  // دوباره سوار می‌شود و بدون این مکانیزم به بالای لیست برمی‌گردد).
  useEffect(() => {
    const restore = () => {
      try {
        savedSidebarScrollTop = Number(
          sessionStorage.getItem("clubinex-sidebar-scroll") || "0",
        );
      } catch {
        savedSidebarScrollTop = 0;
      }
      if (sidebarNavRef.current) {
        sidebarNavRef.current.scrollTop = savedSidebarScrollTop;
      }
    };
    restore();
    return () => {
      try {
        sessionStorage.setItem(
          "clubinex-sidebar-scroll",
          String(savedSidebarScrollTop),
        );
      } catch {
        /* ignore */
      }
    };
  }, [pathname]);

  // Sidebar search: hide sections/items that don't match the query.
  const navQ = navQuery.trim().toLowerCase();
  const searching = navQ.length > 0;
  const matches = (label: string) =>
    !navQ || label.toLowerCase().includes(navQ);
  const filterNav = (
    items: readonly { to: string; label: string }[],
  ): { to: string; label: string }[] =>
    items.filter((i) => matches(i.label) || i.to.toLowerCase().includes(navQ));

  type SearchResultItem = {
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    badge: string | null;
  };

  // Configurable sidebar/toolbar order: `navOrder` is a comma-separated list
  // of route slugs. Listed items come first (in that order); unlisted items
  // keep their default position after them.
  const navOrder = (settings?.navOrder ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const orderIndexOf = (to: string) => {
    const i = navOrder.indexOf(to);
    return i === -1 ? navOrder.length + 1000 : i;
  };
  // Filter items by enabled modules
  const mainNavItems = filterRoutesByModules([...NAV_ITEMS], settings).sort(
    (a, b) => orderIndexOf(a.to) - orderIndexOf(b.to),
  );

  const allToolbarItems = ALL_NAV_ITEMS.filter((item: any) => {
    // If not admin, only show public items
    if (!isAdmin) {
      return NAV_ITEMS.some((n) => n.to === item.to);
    }
    return true; // Admins see everything
  }).filter((item: any) => filterRoutesByModules([item], settings).length > 0)
    .sort((a: any, b: any) => orderIndexOf(a.to) - orderIndexOf(b.to));

  // Flat, filtered result list used while the sidebar search is active.
  const searchResults: SearchResultItem[] = searching
    ? ([
        ...filterNav(mainNavItems),
        ...(isAdmin ? filterNav(filterRoutesByModules([...CRM_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...SALES_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...SUPPORT_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin && matches("گزارش‌های فروش")
          ? [{to:"/crm/reports",label:"گزارش‌های فروش",icon:BarChart3,badge:null} as SearchResultItem]
          : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...ADMIN_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
      ] as SearchResultItem[])
    : [];

  // Flat, filtered list for the mobile drawer (includes productivity + AI).
  const mobileSearchResults: SearchResultItem[] = searching
    ? ([
        ...filterNav(mainNavItems),
        ...(isAdmin ? filterNav(filterRoutesByModules([...CRM_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...PRODUCTIVITY_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...AI_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...SALES_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...SUPPORT_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
        ...(isAdmin && matches("گزارش‌های فروش")
          ? [{to:"/crm/reports",label:"گزارش‌های فروش",icon:BarChart3,badge:null} as SearchResultItem]
          : []),
        ...(isAdmin ? filterNav(filterRoutesByModules([...ADMIN_NAV_ITEMS] as {to:string;label:string;icon:any}[], settings)) : []),
      ] as SearchResultItem[])
    : [];

  // Promote the very first member to admin so they can set the club up.
  useEffect(() => {
    if (isAuthenticated && isAdmin === false) {
      becomeAdmin();
    }
  }, [isAuthenticated, isAdmin, becomeAdmin]);

  const handleSignOut = async () => {
    try {
      await signOut();
      // Hard redirect: guarantees the session UI is fully reset (clears the
      // Convex client cache, React state, and any pending redirects).
      window.location.href = "/";
    } catch (err) {
      console.error("Sign out error:", err);
      toast.error(
        err instanceof Error ? err.message : "خطا در خروج؛ دوباره تلاش کنید.",
      );
      navigate("/");
    }
  };

  const brandName = settings?.brandName || "Clubinex";
  const jalaliYear = toFaDigits(toJalali(new Date()).jy);
  const licenseWarn =
    license?.configured && !license.valid && license.expiry
      ? {
          kind: "expired" as const,
          text: `لایسنس برنامه منقضی شده است (${license.expiry}). برای تمدید به تنظیمات بروید.`,
        }
      : license?.configured && license.valid && (license.daysLeft ?? 99) <= 10
        ? {
            kind: "near" as const,
            text: `لایسنس برنامه تا ${license.daysLeft} روز دیگر منقضی می‌شود (${license.expiry}).`,
          }
        : null;

  const badgeCountFor = (badge: string | null) =>
    badge === "inbox"
      ? unread
      : badge === "chat"
        ? unreadChat
        : badge === "tickets"
          ? unreadTickets
          : badge === "support"
            ? unreadSupport
            : undefined;

  return (
    <div dir="rtl" className="min-h-screen">
      {/* decorative glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 start-1/4 h-96 w-96 rounded-full bg-sky-300/30 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute top-1/3 -end-24 h-96 w-96 rounded-full bg-violet-300/30 blur-3xl dark:bg-violet-500/15" />
        <div className="absolute bottom-0 start-1/3 h-80 w-80 rounded-full bg-teal-200/30 blur-3xl dark:bg-teal-500/15" />
      </div>

      {/* banners */}
      {licenseWarn && (
        <div
          className={cn(
            "px-4 py-2 text-center text-xs font-medium sm:text-sm",
            licenseWarn.kind === "expired"
              ? "bg-rose-500/90 text-white"
              : "bg-amber-400/90 text-amber-950",
          )}
        >
          {licenseWarn.text}
          <button
            className="ms-2 underline underline-offset-2"
            onClick={() => navigate("/admin/settings")}
          >
            تنظیمات
          </button>
        </div>
      )}
      {settings?.announcement && (
        <div className="bg-primary/10 px-4 py-1.5 text-center text-xs font-medium text-primary">
          {settings.announcement}
        </div>
      )}

      <div className="lg:flex">
        {/* sidebar (desktop) */}
        {!hideSidebar && (
        <aside className={cn("hidden shrink-0 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-e lg:border-white/60 lg:bg-white/40 lg:py-5 lg:backdrop-blur-xl dark:lg:border-white/10 dark:lg:bg-slate-950/40 transition-all duration-300 relative", collapsed ? "lg:w-20 lg:px-2" : "lg:w-64 lg:px-4")}>
    <button onClick={toggleCollapsed} className="absolute left-2 top-6 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md z-50 hover:scale-110 transition-transform">
      {collapsed ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
    </button>
          <NavLink to="/dashboard" className="flex items-center gap-2.5 px-2">
            <img
              src={logo}
              alt={brandName}
              width={38}
              height={38}
              className="rounded-xl"
            />
            {!collapsed && <span className="text-lg font-extrabold tracking-tight">
              {brandName}
            </span>}
          </NavLink>

          {!collapsed && (
            <div className="relative mt-5 px-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
              <input
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="جستجوی منو…"
                className="h-9 w-full rounded-full border border-white/70 bg-white/60 ps-9 pe-8 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/5"
              />
              {navQuery && (
                <button
                  type="button"
                  onClick={() => setNavQuery("")}
                  aria-label="پاک کردن جستجو"
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          <nav
            ref={sidebarNavRef}
            onScroll={(e) => {
              savedSidebarScrollTop = e.currentTarget.scrollTop;
            }}
            className="mt-5 flex-1 space-y-1 overflow-y-auto pe-1 scrollbar-hide"
          >
            {searching ? (
              <>
                {searchResults.map(({ to, label, icon, badge }) => (
                  <NavLinkItem
                    key={to}
                    to={to}
                    label={label}
                    icon={icon}
                    badge={badge}
                    count={badgeCountFor(badge)} collapsed={collapsed}
                  />
                ))}
                {searchResults.length === 0 && (
                  <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                    موردی با «{navQuery}» در منو یافت نشد
                  </div>
                )}
              </>
            ) : (
              <>
                {isAdmin &&
                  SIDEBAR_SECTIONS.map((section) => {
                    const filteredItems = filterRoutesByModules(section.items as any, settings) as typeof section.items;
                    if (filteredItems.length === 0) return null;
                    return (
                    collapsed ? (
                      <div key={section.id} className="space-y-1">
                        {filteredItems.map(({ to, label, icon, badge }) => (
                          <NavLinkItem
                            key={to}
                            to={to}
                            label={label}
                            icon={icon}
                            badge={badge}
                            count={badgeCountFor(badge)} collapsed
                          />
                        ))}
                      </div>
                    ) : (
                      <div key={section.id}>
                        <button
                          type="button"
                          onClick={() => toggleSection(section.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wide transition-colors",
                            sectionsOpen[section.id]
                              ? "text-foreground"
                              : "text-muted-foreground/70 hover:text-foreground",
                          )}
                        >
                          <span className="flex items-center gap-1.5">
                            <section.icon className="size-3.5" />
                            {section.title}
                          </span>
                          <ChevronDown
                            className={cn(
                              "size-3.5 transition-transform duration-200",
                              sectionsOpen[section.id] && "rotate-180",
                            )}
                          />
                        </button>
                        {sectionsOpen[section.id] && (
                          <div className="space-y-1">
                            {filteredItems.map(
                              ({ to, label, icon, badge }) => (
                                <NavLinkItem
                                  key={to}
                                  to={to}
                                  label={label}
                                  icon={icon}
                                  badge={badge}
                                  count={badgeCountFor(badge)}
                                  collapsed={collapsed}
                                />
                              ),
                            )}
                          </div>
                        )}
                      </div>
                    )
                  );
                  })}
              </>
            )}
          </nav>

          <div className="mt-4 space-y-3 border-t border-white/60 pt-4 dark:border-white/10">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-auto w-full justify-start gap-3 rounded-2xl px-2 py-2"
                  disabled={isLoading}
                >
                  <UserAvatar
                    name={user?.name}
                    image={user?.image}
                    className="size-9"
                  />
                  <span className="min-w-0 flex-1 text-start">
                    <span className="block truncate text-sm font-medium">
                      {user?.name || "عضو"}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {user?.email}
                    </span>
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel>
                  {user?.name || "عضو Clubinex"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate("/dashboard")}
                  className="cursor-pointer"
                >
                  <LayoutDashboard className="size-4" />
                  داشبورد من
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate("/profile")}
                  className="cursor-pointer"
                >
                  <CircleUserRound className="size-4" />
                  پروفایل من
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem
                    onClick={() => navigate("/admin")}
                    className="cursor-pointer"
                  >
                    <ShieldCheck className="size-4" />
                    پنل مدیریت
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => setPasswordOpen(true)}
                  className="cursor-pointer"
                >
                  <KeyRound className="size-4" />
                  تغییر رمز عبور
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" />
                  خروج از حساب
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </aside>
        )}

        {/* main column */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          {/* toolbar */}
          {!hideToolbar && (
          <header className="sticky top-0 z-40 border-b border-white/60 bg-white/55 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/50">
            <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
              {/* mobile: hamburger + brand */}
              <div className="flex items-center gap-1 lg:hidden">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 rounded-full"
                      aria-label="منوی اصلی"
                      title="منو"
                    >
                      <Menu className="size-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent
                    side="right"
                    className="w-[86%] max-w-xs gap-0 overflow-y-auto p-0 scrollbar-hide"
                  >
                    <SheetHeader className="border-b border-white/60 px-4 py-4 text-start dark:border-white/10">
                      <SheetTitle className="flex items-center gap-2.5">
                        <img
                          src={logo}
                          alt={brandName}
                          width={32}
                          height={32}
                          className="rounded-lg"
                        />
                        <span className="text-base font-extrabold tracking-tight">
                          {brandName}
                        </span>
                      </SheetTitle>
                      <SheetDescription className="sr-only">
                        منوی ناوبری اصلی برنامه
                      </SheetDescription>
                    </SheetHeader>

                    <div className="flex flex-col gap-4 px-3 py-4">
                      <div className="flex items-center justify-between rounded-2xl bg-white/50 px-3 py-2.5 dark:bg-white/5">
                        <span className="text-xs text-muted-foreground">
                          تاریخ و ساعت شمسی
                        </span>
                        <JalaliClock />
                      </div>

                      <div className="relative">
                        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
                        <input
                          value={navQuery}
                          onChange={(e) => setNavQuery(e.target.value)}
                          placeholder="جستجوی منو…"
                          className="h-9 w-full rounded-full border border-white/70 bg-white/50 pe-8 ps-9 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/5"
                        />
                        {navQuery && (
                          <button
                            type="button"
                            onClick={() => setNavQuery("")}
                            aria-label="پاک کردن جستجو"
                            className="absolute end-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:text-foreground"
                          >
                            <X className="size-3.5" />
                          </button>
                        )}
                      </div>

                      {searching ? (
                        <div className="space-y-1">
                          {mobileSearchResults.map(
                            ({ to, label, icon, badge }) => (
                              <NavLinkItem
                                key={to}
                                to={to}
                                label={label}
                                icon={icon}
                                badge={badge}
                                count={badgeCountFor(badge)} collapsed={collapsed}
                                onClick={() => setMobileOpen(false)}
                              />
                            ),
                          )}
                          {mobileSearchResults.length === 0 && (
                            <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                              موردی با «{navQuery}» در منو یافت نشد
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                      <div className="space-y-1">
                        <div className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
                          منوی اصلی
                        </div>
                        {mainNavItems.map(({ to, label, icon, badge }) => (
                          <NavLinkItem
                            key={to}
                            to={to}
                            label={label}
                            icon={icon}
                            badge={badge}
                            count={badgeCountFor(badge)} collapsed={collapsed}
                            onClick={() => setMobileOpen(false)}
                          />
                        ))}
                      </div>

                      {isAdmin && (
                        <>
                          {(() => {
                            type NavItem = { to: string; label: string; icon: any; badge?: string | null };
                            const crmFiltered = filterRoutesByModules([...CRM_NAV_ITEMS] as NavItem[], settings) as NavItem[];
                            const prodFiltered = filterRoutesByModules([...PRODUCTIVITY_NAV_ITEMS] as NavItem[], settings) as NavItem[];
                            const aiFiltered = filterRoutesByModules([...AI_NAV_ITEMS] as NavItem[], settings) as NavItem[];
                            const salesFiltered = filterRoutesByModules([...SALES_NAV_ITEMS] as NavItem[], settings) as NavItem[];
                            const supportFiltered = filterRoutesByModules([...SUPPORT_NAV_ITEMS] as NavItem[], settings) as NavItem[];
                            const adminFiltered = filterRoutesByModules([...ADMIN_NAV_ITEMS] as NavItem[], settings) as NavItem[];
                            const reportItem = filterRoutesByModules([{to:"/crm/reports",label:"گزارش‌های فروش",icon:BarChart3,badge:null}] as NavItem[], settings) as NavItem[];
                            const hasCrm = crmFiltered.length > 0;
                            const hasProd = prodFiltered.length > 0 || aiFiltered.length > 0;
                            const hasSales = salesFiltered.length > 0;
                            const hasSupport = supportFiltered.length > 0 || reportItem.length > 0;
                            const hasAdmin = adminFiltered.length > 0;
                            return (
                              <>
                                {hasCrm && (
                                  <div className="space-y-1 border-t border-white/60 pt-3 dark:border-white/10">
                                    <div className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
                                      CRM
                                    </div>
                                    {crmFiltered.map(({ to, label, icon }) => (
                                      <NavLinkItem
                                        key={to}
                                        to={to}
                                        label={label}
                                        icon={icon}
                                        badge={null}
                                        count={undefined} collapsed={collapsed}
                                        onClick={() => setMobileOpen(false)}
                                      />
                                    ))}
                                  </div>
                                )}
                                {hasProd && (
                                  <div className="space-y-1 border-t border-white/60 pt-3 dark:border-white/10">
                                    <div className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
                                      بهره‌وری و هوش مصنوعی
                                    </div>
                                    {prodFiltered.map(({ to, label, icon }) => (
                                      <NavLinkItem
                                        key={to}
                                        to={to}
                                        label={label}
                                        icon={icon}
                                        badge={null}
                                        count={undefined} collapsed={collapsed}
                                        onClick={() => setMobileOpen(false)}
                                      />
                                    ))}
                                    {aiFiltered.map(({ to, label, icon }) => (
                                      <NavLinkItem
                                        key={to}
                                        to={to}
                                        label={label}
                                        icon={icon}
                                        badge={null}
                                        count={undefined} collapsed={collapsed}
                                        onClick={() => setMobileOpen(false)}
                                      />
                                    ))}
                                  </div>
                                )}
                                {hasSales && (
                                  <div className="space-y-1 border-t border-white/60 pt-3 dark:border-white/10">
                                    <div className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
                                      فروش
                                    </div>
                                    {salesFiltered.map(({ to, label, icon }) => (
                                      <NavLinkItem
                                        key={to}
                                        to={to}
                                        label={label}
                                        icon={icon}
                                        badge={null}
                                        count={undefined} collapsed={collapsed}
                                        onClick={() => setMobileOpen(false)}
                                      />
                                    ))}
                                  </div>
                                )}
                                {hasSupport && (
                                  <div className="space-y-1 border-t border-white/60 pt-3 dark:border-white/10">
                                    <div className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
                                      پشتیبانی و گزارش
                                    </div>
                                    {supportFiltered.map(
                                      ({ to, label, icon, badge }: NavItem) => (
                                        <NavLinkItem
                                          key={to}
                                          to={to}
                                          label={label}
                                          icon={icon}
                                          badge={badge ?? null}
                                          count={badgeCountFor(badge ?? null)} collapsed={collapsed}
                                          onClick={() => setMobileOpen(false)}
                                        />
                                      ),
                                    )}
                                    {reportItem.map(({ to, label, icon }) => (
                                      <NavLinkItem
                                        key={to}
                                        to={to}
                                        label={label}
                                        icon={icon}
                                        badge={null}
                                        count={undefined} collapsed={collapsed}
                                        onClick={() => setMobileOpen(false)}
                                      />
                                    ))}
                                  </div>
                                )}
                                {hasAdmin && (
                                  <div className="space-y-1 border-t border-white/60 pt-3 dark:border-white/10">
                                    <div className="px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
                                      مدیریت
                                    </div>
                                    {adminFiltered.map(({ to, label, icon }) => (
                                      <NavLinkItem
                                        key={to}
                                        to={to}
                                        label={label}
                                        icon={icon}
                                        badge={null}
                                        count={undefined} collapsed={collapsed}
                                        onClick={() => setMobileOpen(false)}
                                      />
                                    ))}
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </>
                      )}
                        </>
                      )}
                    </div>

                    <div className="mt-auto space-y-3 border-t border-white/60 px-4 py-4 dark:border-white/10">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          حالت نمایش
                        </span>
                        <ThemeToggle />
                      </div>
                      <div className="flex items-center gap-3 rounded-2xl bg-white/50 px-3 py-2.5 dark:bg-white/5">
                        <UserAvatar
                          name={user?.name}
                          image={user?.image}
                          className="size-9"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">
                            {user?.name || "عضو"}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {user?.email}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-9 rounded-full text-destructive"
                          aria-label="خروج از حساب"
                          onClick={handleSignOut}
                        >
                          <LogOut className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
                <NavLink
                  to="/dashboard"
                  className="flex items-center gap-2"
                  onClick={() => setMobileOpen(false)}
                >
                  <img
                    src={logo}
                    alt={brandName}
                    width={34}
                    height={34}
                    className="rounded-xl"
                  />
                  <span className="text-base font-extrabold tracking-tight">
                    {brandName}
                  </span>
                </NavLink>
              </div>

              {/* desktop: status badges */}
              <div className="hidden items-center gap-2 lg:flex">
                {isStaffRole(user?.role) && (
                  <Badge variant="secondary" className="gap-1">
                    <ShieldCheck className="size-3" />
                    {ROLE_LABELS[user?.role ?? ""] ?? "کارمند"}
                  </Badge>
                )}
                {license?.configured && license.valid && (
                  <Badge
                    variant="outline"
                    className="gap-1 text-muted-foreground"
                  >
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    لایسنس فعال
                  </Badge>
                )}
              </div>

              {/* search + solar clock (center) */}
              <div className="hidden min-w-0 flex-1 items-center justify-center gap-3 lg:flex">
                <GlobalSearch />
                <JalaliClock />
              </div>
              <div className="flex lg:hidden">
                <GlobalSearch />
              </div>

              <div className="flex items-center gap-1">
                <NotificationBell />
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10 rounded-full"
                    title="تنظیمات برنامه"
                    aria-label="تنظیمات برنامه"
                    onClick={() => navigate("/admin/settings")}
                  >
                    <Settings className="size-5" />
                  </Button>
                )}
                <ThemeToggle />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="h-10 gap-2 rounded-full px-2 lg:hidden"
                      disabled={isLoading}
                    >
                      <UserAvatar
                        name={user?.name}
                        image={user?.image}
                        className="size-8"
                      />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold">
                          {user?.name || "عضو Clubinex"}
                        </span>
                        <span className="text-xs font-normal text-muted-foreground">
                          {user?.email}
                        </span>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => navigate("/dashboard")}
                      className="cursor-pointer"
                    >
                      <LayoutDashboard className="size-4" />
                      داشبورد من
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/profile")}
                      className="cursor-pointer"
                    >
                      <CircleUserRound className="size-4" />
                      پروفایل من
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem
                        onClick={() => navigate("/admin")}
                        className="cursor-pointer"
                      >
                        <ShieldCheck className="size-4" />
                        پنل مدیریت
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => setPasswordOpen(true)}
                      className="cursor-pointer"
                    >
                      <KeyRound className="size-4" />
                      تغییر رمز عبور
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleSignOut}
                      className="cursor-pointer text-destructive focus:text-destructive"
                    >
                      <LogOut className="size-4" />
                      خروج از حساب
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* top tab row — desktop only; mobile uses the hamburger drawer */}
            <ToolbarNav items={allToolbarItems} badgeCountFor={badgeCountFor} />
          </header>
          )}

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </main>

          {/* app footer */}
          {!hideFooter && (
          <footer className="border-t border-white/60 bg-white/30 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/30">
            <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-2.5">
                <img
                  src={logo}
                  alt={brandName}
                  width={24}
                  height={24}
                  className="rounded-md"
                />
                <div>
                  <div className="text-sm font-bold">{brandName}</div>
                  <div className="text-[11px] text-muted-foreground">
                    باشگاه مشتریان شما — CRM و باشگاه مشتریان با تقویم شمسی
                  </div>
                </div>
              </div>

              <div className="hidden sm:block">
                <JalaliClock />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <NavLink to="/guide" className="hover:text-foreground">
                  راهنمای استفاده
                </NavLink>
                <NavLink to="/catalog" className="hover:text-foreground">
                  کاتالوگ
                </NavLink>
                <NavLink to="/admin/settings" className="hover:text-foreground">
                  تنظیمات
                </NavLink>
                <span>
                  © {jalaliYear} {brandName}
                </span>
              </div>
            </div>
          </footer>
          )}
        </div>
      </div>

      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        hasPassword={!!user?.email && !user?.isAnonymous}
      />
    </div>
  );
}
