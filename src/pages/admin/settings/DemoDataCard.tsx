import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Database, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function DemoDataCard() {
  const seedCatalog = useMutation(api.products.seedIfEmpty);
  const seedDemo = useMutation(api.demo.seedDemoData);
  const seedCrm = useMutation(api.crmSeed.seedCrmDemo);
  const seedSales = useMutation(api.crmSeed.seedSalesDemo);
  const seedSupport = useMutation(api.support.seedSupportDemo);
  const setSetting = useMutation(api.settings.set);
  const settings = useQuery(api.settings.appSettings);
  const demoEnabled = settings?.demoDataEnabled !== "0";
  const [seeding, setSeeding] = useState(false);

  const handleSeed = () => {
    toast("بارگذاری داده‌های آزمایشی", {
      description:
        "داده‌های آزمایشی همه بخش‌ها بارگذاری شود؟ بخش‌هایی که از قبل داده دارند دست‌نخورده می‌مانند.",
      action: {
        label: "تأیید",
        onClick: async () => {
          setSeeding(true);
          try {
            await seedCatalog();
            await seedDemo();
            await seedCrm();
            await seedSales();
            await seedSupport();
            toast.success(
              "داده‌های آزمایشی بارگذاری شد — همه بخش‌ها آماده بررسی‌اند.",
            );
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "خطا در بارگذاری داده‌ها",
            );
          } finally {
            setSeeding(false);
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  return (
    <div>
      <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
        <Database className="size-5 text-primary" />
        مدیریت داده‌های سیستم
      </h2>

      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
              <Sparkles className="size-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">
                داده‌های آزمایشی همه‌جانبه
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground max-w-xl">
                بارگذاری کامل نمونه‌داده‌ها برای ارزیابی امکانات شامل: مشتریان،
                مخاطبان، رزروها، سفارش‌ها، انجمن‌ها، چت روم، تیکت‌ها، تماس‌ها،
                سرنخ‌ها، شرکت‌ها، فرصت‌ها (Pipeline)، لاگ فعالیت‌ها، فاکتورها، و
                کمپین‌های تبلیغاتی. بخش‌هایی که از قبل دیتای واقعی دارند تغییری
                نمی‌کنند.
              </p>
            </div>
          </div>
          <Button
            onClick={handleSeed}
            disabled={seeding}
            className="rounded-xl px-6 h-11 shrink-0 shadow-sm"
          >
            {seeding && <Loader2 className="size-4 animate-spin me-2" />}
            {seeding ? "در حال تزریق داده..." : "تزریق داده‌های آزمایشی"}
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">
              اجرای خودکار داده‌های آزمایشی هنگام شروع برنامه
            </p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
              اگر خاموش شود، در هر اجرا فقط محتوای واقعی (کاتالوگ، اسلایدرهای
              صفحهٔ اصلی و سوالات متداول) بارگذاری می‌شود و داده‌های نمونهٔ
              مشتریان، سفارش‌ها و تیکت‌ها ساخته نمی‌شوند. تزریق دستی از دکمهٔ
              بالا همیشه ممکن است.
            </p>
          </div>
          <Switch
            checked={demoEnabled}
            onCheckedChange={async (v) => {
              await setSetting({ key: "demoDataEnabled", value: v ? "1" : "0" });
              toast.success(
                v
                  ? "داده‌های آزمایشی در اجراهای بعدی ساخته می‌شوند"
                  : "داده‌های آزمایشی غیرفعال شدند",
              );
            }}
          />
        </div>
      </div>
    </div>
  );
}
