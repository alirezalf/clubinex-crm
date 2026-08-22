import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  Contact,
  FileSpreadsheet,
  FileText,
  Filter,
  GitBranch,
  Headset,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Settings,
  ShieldCheck,
  Store,
  UserCog,
  UserPlus,
  Share2,
  ClipboardList,
  Target,
  LineChart,
  Map,
  Repeat,
  Receipt,
  PackageSearch,
  ClockAlert,
  AppWindow,
  FolderKanban,
  Bot,
  FileSignature,
  BellRing,
  Landmark,
  PhoneCall,
  CircleUserRound,
} from "lucide-react";

export const NAV_ITEMS = [
  { to: "/dashboard", label: "داشبورد", icon: LayoutDashboard, badge: null },
  { to: "/profile", label: "پروفایل من", icon: CircleUserRound, badge: null },
  { to: "/notifications", label: "همه اعلان‌ها", icon: BellRing, badge: "notifications" },
  { to: "/catalog", label: "کاتالوگ", icon: Store, badge: null },
  { to: "/chat", label: "چت با اعضا", icon: MessageCircle, badge: "chat" },
  { to: "/community", label: "انجمن", icon: MessagesSquare, badge: null },
  { to: "/tickets", label: "تیکت‌پشتیبانی", icon: LifeBuoy, badge: "tickets" },
  { to: "/inbox", label: "پیام‌به‌مدیریت", icon: Inbox, badge: "inbox" },
  { to: "/guide", label: "راهنمای استفاده", icon: BookOpen, badge: null },
] as const;

export const CRM_NAV_ITEMS = [
  { to: "/crm/pipeline", label: "فرصت‌های فروش", icon: Filter },
  { to: "/crm/leads", label: "سرنخ‌ها", icon: UserPlus },
  { to: "/crm/accounts", label: "شرکت‌ها", icon: Building2 },
  { to: "/crm/contacts", label: "مخاطبان", icon: Contact },
  { to: "/crm/activities", label: "فعالیت‌ها", icon: CalendarClock },
  { to: "/crm/territories", label: "مناطق تحت پوشش", icon: Map },
] as const;

export const PRODUCTIVITY_NAV_ITEMS = [
  { to: "/crm/projects", label: "پروژه‌ها", icon: FolderKanban },
  {
    to: "/crm/productivity/documents",
    label: "اسناد و قراردادها",
    icon: FileSignature,
  },
] as const;

export const AI_NAV_ITEMS = [
  { to: "/crm/ai/chatbot", label: "دستیار هوشمند", icon: Bot },
  {
    to: "/crm/ai/dashboards",
    label: "داشبوردهای سفارشی",
    icon: LayoutDashboard,
  },
] as const;

export const SALES_NAV_ITEMS = [
  { to: "/crm/quotes", label: "پیش‌فاکتورها", icon: FileText },
  { to: "/crm/invoices", label: "فاکتورها", icon: FileSpreadsheet },
  { to: "/crm/finance/accounting-sync", label: "همگام‌سازی حسابداری", icon: Landmark },
  { to: "/crm/finance/subscriptions", label: "اشتراک‌ها", icon: Repeat },
  { to: "/crm/finance/expenses", label: "هزینه‌ها", icon: Receipt },
  { to: "/crm/finance/inventory", label: "انبار", icon: PackageSearch },
  { to: "/crm/sales/forecast", label: "پیش‌بینی فروش", icon: LineChart },
  { to: "/crm/sales/quotas", label: "هدف‌گذاری فروش", icon: Target },
  { to: "/crm/campaigns", label: "کمپین‌ها", icon: Megaphone },
  { to: "/crm/marketing/social", label: "شبکه‌های اجتماعی", icon: Share2 },
  { to: "/crm/marketing/surveys", label: "نظرسنجی‌ها", icon: ClipboardList },
  { to: "/crm/marketing/forms", label: "فرم‌ساز", icon: AppWindow },
] as const;

export const SUPPORT_NAV_ITEMS = [
  {
    to: "/support",
    label: "پشتیبانی آنلاین",
    icon: Headset,
    badge: "support" as const,
  },
  { to: "/tickets", label: "تیکت‌ها", icon: LifeBuoy, badge: null },
  { to: "/crm/templates", label: "قالب‌های ایمیل", icon: Mail, badge: null },
  {
    to: "/crm/support/knowledge-base",
    label: "پایگاه دانش",
    icon: BookOpen,
    badge: null,
  },
  {
    to: "/crm/support/sla",
    label: "مدیریت SLA",
    icon: ClockAlert,
    badge: null,
  },
  {
    to: "/crm/support/call-center",
    label: "مرکز تماس",
    icon: PhoneCall,
    badge: null,
  },
] as const;

export const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "مدیریت", icon: ShieldCheck },
  { to: "/admin/users", label: "کاربران و نقش‌ها", icon: UserCog },
  { to: "/crm/workflows", label: "گردش‌کار", icon: GitBranch },
  { to: "/admin/notifications", label: "مدیریت نوتیفیکیشن", icon: BellRing },
  { to: "/admin/settings", label: "تنظیمات برنامه", icon: Settings },
] as const;

export const TOP_ADMIN_ITEMS = [
  { to: "/admin", label: "مدیریت", icon: ShieldCheck },
  { to: "/crm/pipeline", label: "فرصت‌ها", icon: Filter },
  { to: "/crm/leads", label: "سرنخ‌ها", icon: UserPlus },
  { to: "/crm/accounts", label: "شرکت‌ها", icon: Building2 },
  { to: "/crm/contacts", label: "مخاطبان", icon: Contact },
  { to: "/crm/activities", label: "فعالیت‌ها", icon: CalendarClock },
  { to: "/crm/territories", label: "مناطق", icon: Map },
  { to: "/crm/quotes", label: "پیش‌فاکتورها", icon: FileText },
  { to: "/crm/invoices", label: "فاکتورها", icon: FileSpreadsheet },
  { to: "/crm/finance/subscriptions", label: "اشتراک‌ها", icon: Repeat },
  { to: "/crm/finance/expenses", label: "هزینه‌ها", icon: Receipt },
  { to: "/crm/finance/inventory", label: "انبار", icon: PackageSearch },
  { to: "/crm/sales/forecast", label: "پیش‌بینی", icon: LineChart },
  { to: "/crm/sales/quotas", label: "اهداف", icon: Target },
  { to: "/crm/campaigns", label: "کمپین‌ها", icon: Megaphone },
  { to: "/crm/marketing/social", label: "شبکه‌های اجتماعی", icon: Share2 },
  { to: "/crm/marketing/surveys", label: "نظرسنجی‌ها", icon: ClipboardList },
  { to: "/crm/marketing/forms", label: "فرم‌ساز", icon: AppWindow },
  { to: "/crm/projects", label: "پروژه‌ها", icon: FolderKanban },
  { to: "/crm/ai/chatbot", label: "دستیار هوشمند", icon: Bot },
  { to: "/crm/ai/dashboards", label: "داشبورد سفارشی", icon: LayoutDashboard },
  { to: "/crm/reports", label: "گزارش‌ها", icon: BarChart3 },
  { to: "/support", label: "پشتیبانی", icon: Headset },
  { to: "/crm/templates", label: "قالب‌ها", icon: Mail },
  { to: "/admin/users", label: "کاربران", icon: UserCog },
  { to: "/crm/workflows", label: "گردش‌کار", icon: GitBranch },
  { to: "/admin/notifications", label: "نوتیفیکیشن", icon: BellRing },
  { to: "/admin/settings", label: "تنظیمات", icon: Settings },
] as const;

/**
 * Default toolbar / full-menu order, grouped so related modules sit together:
 *   پایه ← CRM ← فروش و مالی و بازاریابی ← پروژه و بهره‌وری ← هوش مصنوعی ←
 *   پشتیبانی ← مدیریت ← گزارش‌ها
 * Users can still override this per-install via Settings → منوها و دسترسی.
 */
export const ALL_NAV_ITEMS = [
  ...NAV_ITEMS,
  ...CRM_NAV_ITEMS,
  ...SALES_NAV_ITEMS,
  ...PRODUCTIVITY_NAV_ITEMS,
  ...AI_NAV_ITEMS,
  ...SUPPORT_NAV_ITEMS,
  ...ADMIN_NAV_ITEMS,
  ...TOP_ADMIN_ITEMS,
].filter((v, i, a) => a.findIndex((t) => t.to === v.to) === i);
