/** Persian labels for every user role (customer → representative → admin). */
export const ROLE_LABELS: Record<string, string> = {
  admin: "مدیر کل",
  manager: "سرپرست",
  representative: "نماینده",
  operator: "اپراتور",
  user: "کاربر",
  member: "مشتری",
};

/** Badge colors for each role, kept in sync with the app theme. */
export const ROLE_STYLES: Record<string, string> = {
  admin: "bg-primary/15 text-primary",
  manager: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  representative: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
  operator: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300",
  user: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  member: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};

/** Staff roles that can operate the CRM (reports, caller-ID, support queue). */
export const STAFF_ROLES = ["admin", "manager", "representative", "operator"];

export function isStaffRole(role: string | undefined | null) {
  return !!role && STAFF_ROLES.includes(role);
}
