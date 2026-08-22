/**
 * صفحه پاسخ‌گویی پشتیبان به درخواست‌ها
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { AppShell } from "@/layouts/AppShell";

import { useAuth } from "@/hooks/use-auth";
import { ShieldAlert } from "lucide-react";

import { QueueConsole } from "./support/QueueConsole";

export const STATUS_LABEL: Record<string, string> = {
  open: "در صف",
  claimed: "در حال پاسخ",
  closed: "بستهشده",
};

export default function SupportQueue() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص تیم پشتیبانی باشگاه است.
          </p>
        </div>
      </AppShell>
    );
  }

  return <QueueConsole />;
}
