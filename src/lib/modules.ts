/**
 * ماژول‌های برنامه با وابستگی‌ها و گروه‌بندی
 * هر ماژول شامل: route prefix، نام فارسی، گروه، وابستگی‌ها
 */

export interface ModuleDef {
  id: string;
  label: string;
  /** Route prefixes that this module owns (matched with startsWith) */
  routes: string[];
  /** IDs of modules that must be enabled for this one to work */
  dependencies: string[];
  /** Group key for visual grouping */
  group: string;
  /** Whether this module can be disabled (admin core modules cannot) */
  locked?: boolean;
}

export interface ModuleGroup {
  id: string;
  label: string;
  color: string; // tailwind color class for accent
}

export const MODULE_GROUPS: ModuleGroup[] = [
  { id: "core", label: "هسته سیستم", color: "bg-blue-500" },
  { id: "crm", label: "مدیریت مشتری (CRM)", color: "bg-indigo-500" },
  { id: "sales", label: "فروش و مالی", color: "bg-emerald-500" },
  { id: "marketing", label: "بازاریابی", color: "bg-pink-500" },
  { id: "productivity", label: "بهره‌وری و پروژه", color: "bg-amber-500" },
  { id: "ai", label: "هوش مصنوعی", color: "bg-violet-500" },
  { id: "support", label: "پشتیبانی", color: "bg-cyan-500" },
  { id: "automation", label: "اتوماسیون", color: "bg-orange-500" },
];

export const MODULES: ModuleDef[] = [
  // ── Core (cannot disable) ──────────────────────────
  { id: "dashboard", label: "داشبورد", routes: ["/dashboard"], dependencies: [], group: "core", locked: true },
  { id: "auth", label: "احراز هویت", routes: ["/auth", "/profile"], dependencies: [], group: "core", locked: true },
  { id: "notifications", label: "اعلان‌ها", routes: ["/notifications"], dependencies: [], group: "core", locked: true },
  { id: "admin_panel", label: "پنل مدیریت", routes: ["/admin"], dependencies: [], group: "core", locked: true },
  { id: "settings", label: "تنظیمات", routes: ["/admin/settings", "/admin/users", "/admin/notifications"], dependencies: [], group: "core", locked: true },
  { id: "catalog", label: "کاتالوگ", routes: ["/catalog"], dependencies: [], group: "core" },
  { id: "chat", label: "چت اعضا", routes: ["/chat"], dependencies: [], group: "core" },
  { id: "community", label: "انجمن", routes: ["/community"], dependencies: [], group: "core" },
  { id: "guide", label: "راهنما", routes: ["/guide"], dependencies: [], group: "core" },
  { id: "inbox", label: "پیام‌ها", routes: ["/inbox"], dependencies: [], group: "core" },
  { id: "tickets", label: "تیکت‌پشتیبانی", routes: ["/tickets"], dependencies: [], group: "core" },

  // ── Services (settings-level, not route-bearing) ──────
  { id: "sms", label: "پیامک (SMS)", routes: [], dependencies: [], group: "core" },
  { id: "email", label: "ایمیل", routes: [], dependencies: [], group: "core" },
  { id: "payment", label: "درگاه پرداخت", routes: [], dependencies: [], group: "sales" },
  { id: "telephony", label: "تلفنی (VoIP)", routes: [], dependencies: [], group: "support" },

  // ── CRM ─────────────────────────────────────────────
  {
    id: "leads", label: "سرنخ‌ها", routes: ["/crm/leads"],
    dependencies: [], group: "crm",
  },
  {
    id: "accounts", label: "شرکت‌ها", routes: ["/crm/accounts"],
    dependencies: [], group: "crm",
  },
  {
    id: "contacts", label: "مخاطبان", routes: ["/crm/contacts"],
    dependencies: ["accounts"], group: "crm",
  },
  {
    id: "pipeline", label: "فرصت‌های فروش", routes: ["/crm/pipeline"],
    dependencies: ["leads", "accounts"], group: "crm",
  },
  {
    id: "activities", label: "فعالیت‌ها", routes: ["/crm/activities"],
    dependencies: ["leads", "pipeline"], group: "crm",
  },
  {
    id: "territories", label: "مناطق تحت پوشش", routes: ["/crm/territories"],
    dependencies: ["leads"], group: "crm",
  },
  {
    id: "reports", label: "گزارش‌ها", routes: ["/crm/reports"],
    dependencies: ["leads", "pipeline"], group: "crm",
  },

  // ── Sales ───────────────────────────────────────────
  {
    id: "quotes", label: "پیش‌فاکتورها", routes: ["/crm/quotes"],
    dependencies: ["accounts"], group: "sales",
  },
  {
    id: "invoices", label: "فاکتورها", routes: ["/crm/invoices"],
    dependencies: ["quotes"], group: "sales",
  },
  {
    id: "forecast", label: "پیش‌بینی فروش", routes: ["/crm/sales/forecast"],
    dependencies: ["pipeline"], group: "sales",
  },
  {
    id: "quotas", label: "هدف‌گذاری فروش", routes: ["/crm/sales/quotas"],
    dependencies: ["forecast"], group: "sales",
  },
  {
    id: "subscriptions", label: "اشتراک‌ها", routes: ["/crm/finance/subscriptions"],
    dependencies: ["accounts"], group: "sales",
  },
  {
    id: "expenses", label: "هزینه‌ها", routes: ["/crm/finance/expenses"],
    dependencies: [], group: "sales",
  },
  {
    id: "inventory", label: "انبار", routes: ["/crm/finance/inventory"],
    dependencies: ["invoices"], group: "sales",
  },
  {
    id: "accounting_sync", label: "همگام‌سازی حسابداری", routes: ["/crm/finance/accounting-sync"],
    dependencies: ["invoices"], group: "sales",
  },

  // ── Marketing ───────────────────────────────────────
  {
    id: "campaigns", label: "کمپین‌ها", routes: ["/crm/campaigns"],
    dependencies: ["leads"], group: "marketing",
  },
  {
    id: "social", label: "شبکه‌های اجتماعی", routes: ["/crm/marketing/social"],
    dependencies: ["campaigns"], group: "marketing",
  },
  {
    id: "surveys", label: "نظرسنجی‌ها", routes: ["/crm/marketing/surveys"],
    dependencies: ["accounts"], group: "marketing",
  },
  {
    id: "forms", label: "فرم‌ساز", routes: ["/crm/marketing/forms"],
    dependencies: ["leads"], group: "marketing",
  },

  // ── Productivity ────────────────────────────────────
  {
    id: "projects", label: "پروژه‌ها", routes: ["/crm/projects"],
    dependencies: ["pipeline"], group: "productivity",
  },
  {
    id: "documents", label: "اسناد و قراردادها", routes: ["/crm/productivity/documents"],
    dependencies: ["projects"], group: "productivity",
  },

  // ── AI ──────────────────────────────────────────────
  {
    id: "chatbot", label: "دستیار هوشمند", routes: ["/crm/ai/chatbot"],
    dependencies: [], group: "ai",
  },
  {
    id: "dashboards", label: "داشبوردهای سفارشی", routes: ["/crm/ai/dashboards"],
    dependencies: ["pipeline"], group: "ai",
  },

  // ── Automation ──────────────────────────────────────
  {
    id: "workflows", label: "گردش کارها", routes: ["/crm/workflows"],
    dependencies: [], group: "automation",
  },

  // ── Support ─────────────────────────────────────────
  {
    id: "support_queue", label: "پشتیبانی آنلاین", routes: ["/support"],
    dependencies: [], group: "support",
  },
  {
    id: "knowledge_base", label: "پایگاه دانش", routes: ["/crm/support/knowledge-base"],
    dependencies: ["support_queue"], group: "support",
  },
  {
    id: "sla", label: "مدیریت SLA", routes: ["/crm/support/sla"],
    dependencies: ["support_queue"], group: "support",
  },
  {
    id: "call_center", label: "مرکز تماس", routes: ["/crm/support/call-center"],
    dependencies: ["support_queue", "telephony"], group: "support",
  },
  {
    id: "templates", label: "قالب‌های ایمیل", routes: ["/crm/templates"],
    dependencies: [], group: "support",
  },
];

/** Get all modules whose routes include a given path */
export function moduleForRoute(path: string): ModuleDef | undefined {
  return MODULES.find((m) => m.routes.some((r) => path === r || path.startsWith(r + "/")));
}

/** Get all module IDs that depend on a given module (recursive) */
export function getDependents(moduleId: string): string[] {
  const result: string[] = [];
  for (const m of MODULES) {
    if (m.dependencies.includes(moduleId) && !result.includes(m.id)) {
      result.push(m.id);
      result.push(...getDependents(m.id));
    }
  }
  return [...new Set(result)];
}

/** Parse the modules JSON blob from settings */
function parseModulesJson(settings: Record<string, string> | undefined): Record<string, boolean> {
  try {
    if (settings?.modules) {
      return JSON.parse(settings.modules);
    }
  } catch {
    /* ignore */
  }
  return {};
}

/** Check if a module is enabled based on settings (default: all enabled) */
export function isModuleEnabled(moduleId: string, settings: Record<string, string> | undefined): boolean {
  if (!settings) return true;
  const mod = MODULES.find((m) => m.id === moduleId);
  if (mod?.locked) return true;
  const parsed = parseModulesJson(settings);
  // If not in the JSON at all, default is enabled
  if (!(moduleId in parsed)) return true;
  return parsed[moduleId] === true;
}

/** Get all enabled module IDs */
export function getEnabledModules(settings: Record<string, string> | undefined): string[] {
  return MODULES.filter((m) => isModuleEnabled(m.id, settings)).map((m) => m.id);
}

/** Filter a route list by enabled modules */
export function filterRoutesByModules<T extends { to: string }>(
  items: T[],
  settings: Record<string, string> | undefined,
): T[] {
  const enabled = getEnabledModules(settings);
  return items.filter((item) => {
    const mod = MODULES.find((m) => m.routes.some((r) => item.to === r || item.to.startsWith(r + "/")));
    if (!mod) return true; // unknown route → show
    return enabled.includes(mod.id);
  });
}
