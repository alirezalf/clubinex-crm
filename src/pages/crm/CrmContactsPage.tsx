/**
 * مدیریت مخاطبین و اطلاعات ارتباطی
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { AppShell } from "@/layouts/AppShell";

import { useAuth } from "@/hooks/use-auth";
import { ShieldAlert } from "lucide-react";

export const TIERS = [
  { key: "new", label: "جدید" },
  { key: "regular", label: "عادی" },
  { key: "loyal", label: "وفادار" },
  { key: "vip", label: "ویژه" },
] as const;

export const SOURCES = [
  { key: "website", label: "وب‌سایت" },
  { key: "ad", label: "تبلیغات" },
  { key: "referral", label: "معرفی" },
  { key: "phone", label: "تلفنی" },
  { key: "email", label: "ایمیل" },
  { key: "event", label: "رویداد" },
] as const;

export const tierStyle = (t: string | undefined) =>
  ({
    vip: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
    loyal: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    regular: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
    new: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  })[t ?? ""] ?? "bg-slate-500/15";

export const tierLabel = (t: string | undefined) =>
  TIERS.find((x) => x.key === t)?.label ?? "بدون رده";

export interface ContactForm {
  firstName: string;
  lastName: string;
  company: string;
  jobTitle: string;
  phone: string;
  email: string;
  accountId: string;
  source: string;
  tier: string;
  notes: string;
}

export const EMPTY: ContactForm = {
  firstName: "",
  lastName: "",
  company: "",
  jobTitle: "",
  phone: "",
  email: "",
  accountId: "",
  source: "website",
  tier: "new",
  notes: "",
};

export default function CrmContactsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص تیم فروش باشگاه است.
          </p>
        </div>
      </AppShell>
    );
  }

  return <ContactsConsole />;
}
import { ContactsConsole } from "./contacts/ContactsConsole";
