/**
 * مدیریت کمپین‌های بازاریابی
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { AppShell } from "@/layouts/AppShell";

import { useAuth } from "@/hooks/use-auth";
import { ShieldAlert } from "lucide-react";

export const TYPES = [
  { key: "email", label: "ایمیل" },
  { key: "sms", label: "پیامک" },
  { key: "social", label: "شبکههای اجتماعی" },
  { key: "event", label: "رویداد" },
  { key: "other", label: "سایر" },
] as const;

export const STATUSES = [
  { key: "planned", label: "برنامهریزیشده" },
  { key: "active", label: "در حال اجرا" },
  { key: "completed", label: "انجامشده" },
  { key: "abandoned", label: "رها شده" },
] as const;

export const statusColor = (s: string) =>
  ({
    planned: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
    active: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    completed: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
    abandoned: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  })[s] ?? "bg-slate-500/15";

export interface CampaignForm {
  name: string;
  type: string;
  status: string;
  budget: string;
  expectedRevenue: string;
  actualCost: string;
  startDate: string;
  endDate: string;
  notes: string;
}

export const EMPTY: CampaignForm = {
  name: "",
  type: "email",
  status: "planned",
  budget: "",
  expectedRevenue: "",
  actualCost: "",
  startDate: "",
  endDate: "",
  notes: "",
};

export default function CampaignsPage() {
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

  return <CampaignsConsole />;
}
import { CampaignsConsole } from "./campaigns/CampaignsConsole";
