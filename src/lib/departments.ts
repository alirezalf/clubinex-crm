/**
 * ماژول departments.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Support departments — makes routing explicit on both sides (who it's sent
// to and who it's addressed to). Used by the chat widget, the admin queue,
// and support tickets.

export const DEPARTMENTS = [
  { key: "support", label: "پشتیبانی", cls: "bg-sky-500/15 text-sky-700" },
  { key: "sales", label: "فروش", cls: "bg-violet-500/15 text-violet-700" },
  {
    key: "finance",
    label: "مالی و صورتحساب",
    cls: "bg-emerald-500/15 text-emerald-700",
  },
  { key: "technical", label: "فنی", cls: "bg-amber-500/15 text-amber-700" },
] as const;

export function departmentLabel(key: string | undefined) {
  return DEPARTMENTS.find((d) => d.key === key)?.label ?? "پشتیبانی";
}

export function departmentCls(key: string | undefined) {
  return (
    DEPARTMENTS.find((d) => d.key === key)?.cls ??
    "bg-slate-500/15 text-slate-600"
  );
}
