/**
 * تنظیمات کلی و پیکربندی سیستم
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { useAppSettings } from "@/hooks/use-app-settings";
import { useState } from "react";
import {
  ShieldAlert,
  Palette,
  CreditCard,
  LayoutTemplate,
  Unplug,
  Database,
  ChevronLeft,
  FileText,
  Puzzle,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { DemoDataCard } from "./settings/DemoDataCard";
import { AppearanceCard } from "./settings/AppearanceCard";
import { BrandCard } from "./settings/BrandCard";
import { LicenseCard } from "./settings/LicenseCard";
import { NavOrderCard } from "./settings/NavOrderCard";
import { IntegrationsCard } from "./settings/IntegrationsCard";
import { InvoiceTemplateCard } from "./settings/InvoiceTemplateCard";
import { ModuleManagerCard } from "./settings/ModuleManagerCard";
import { isModuleEnabled } from "@/lib/modules";

const SETTINGS_TABS: { id: string; label: string; icon: any; requires?: string[] }[] = [
  { id: "modules", label: "مدیریت ماژول‌ها", icon: Puzzle },
  { id: "appearance", label: "ظاهر و برند", icon: Palette },
  { id: "invoicing", label: "قالب فاکتور", icon: FileText, requires: ["quotes", "invoices"] },
  { id: "nav", label: "منوها و دسترسی", icon: LayoutTemplate },
  { id: "integrations", label: "یکپارچه‌سازی‌ها", icon: Unplug, requires: ["sms", "email", "call_center"] },
  { id: "license", label: "اشتراک و لایسنس", icon: CreditCard },
  { id: "data", label: "داده‌های سیستم", icon: Database },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const { settings, license } = useAppSettings();
  const isAdmin = user?.role === "admin";
  const [activeTab, setActiveTab] = useState("appearance");

  // Filter tabs based on enabled modules
  const visibleTabs = SETTINGS_TABS.filter((tab) => {
    if (!tab.requires) return true; // no dependency → always visible
    return tab.requires.some((modId) => isModuleEnabled(modId, settings));
  });

  // If active tab is no longer visible, switch to first visible tab
  if (!visibleTabs.find((t) => t.id === activeTab) && visibleTabs.length > 0) {
    setActiveTab(visibleTabs[0].id);
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="glass mx-auto flex max-w-lg flex-col items-center rounded-3xl px-6 py-16 text-center">
          <ShieldAlert className="size-12 text-muted-foreground/50" />
          <h1 className="mt-4 text-xl font-extrabold">دسترسی محدود</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            این بخش مخصوص مدیر سیستم است.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-6 border-b pb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          تنظیمات سیستم
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          مدیریت یکپارچه تمامی پیکربندی‌ها، ظاهر برنامه و اتصال به سرویس‌های
          خارجی
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar Nav */}
        <nav className="flex flex-col gap-1 md:w-64 shrink-0">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all text-right",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className="size-4.5" />
                  {tab.label}
                </div>
                {isActive && <ChevronLeft className="size-4 opacity-50" />}
              </button>
            );
          })}


        </nav>

        {/* Main Content Area */}
        <div className="flex-1 glass rounded-3xl p-6 min-h-[500px] border bg-card/40 shadow-sm">
          {activeTab === "modules" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <ModuleManagerCard settings={settings} />
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <AppearanceCard settings={settings} />
              <div className="border-t pt-8">
                <BrandCard settings={settings} />
              </div>
            </div>
          )}

          {activeTab === "invoicing" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <InvoiceTemplateCard settings={settings} />
            </div>
          )}

          {activeTab === "nav" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <NavOrderCard settings={settings} />
            </div>
          )}

          {activeTab === "integrations" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <IntegrationsCard />
            </div>
          )}

          {activeTab === "license" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <LicenseCard settings={settings} license={license} />
            </div>
          )}

          {activeTab === "data" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <DemoDataCard />
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export interface ServiceStatus {
  key: string;
  configured: boolean;
  sender?: string | null;
  from?: string | null;
  sandbox?: boolean;
  phone?: string | null;
}
