import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { JalaliDateField } from "@/components/JalaliDateField";
import { useMutation } from "convex/react";
import { CreditCard, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function LicenseCard({
  settings,
  license,
}: {
  settings: Record<string, string> | undefined;
  license:
    | {
        configured: boolean;
        valid: boolean;
        daysLeft: number | null;
        expiry: string | null;
        owner: string | null;
      }
    | undefined;
}) {
  const set = useMutation(api.settings.set);
  const [owner, setOwner] = useState(settings?.licenseOwner ?? "");
  const [expiryDate, setExpiryDate] = useState<Date | undefined>(
    settings?.licenseExpiry
      ? new Date(`${settings.licenseExpiry}T12:00:00`)
      : undefined,
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await set({ key: "licenseOwner", value: owner });
      await set({
        key: "licenseExpiry",
        value: expiryDate
          ? `${expiryDate.getFullYear()}-${String(expiryDate.getMonth() + 1).padStart(2, "0")}-${String(expiryDate.getDate()).padStart(2, "0")}`
          : "",
      });
      toast.success("لایسنس ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
        <CreditCard className="size-5 text-primary" />
        اشتراک و لایسنس سیستم
      </h2>

      <div className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border bg-muted/20 p-4">
        <span className="text-sm font-medium text-muted-foreground ml-2">
          وضعیت فعلی سیستم:
        </span>
        {license?.configured ? (
          license.valid ? (
            <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 text-sm py-1">
              فعال — {license.daysLeft} روز باقی‌مانده (تا {license.expiry})
            </Badge>
          ) : (
            <Badge className="bg-rose-500/15 text-rose-700 hover:bg-rose-500/15 text-sm py-1">
              منقضی شده ({license.expiry})
            </Badge>
          )
        ) : (
          <Badge
            variant="outline"
            className="text-muted-foreground text-sm py-1"
          >
            لایسنس تنظیم نشده — برنامه بدون محدودیت کار می‌کند
          </Badge>
        )}
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-2">
          <Label>نام مالک / مجموعه حقوقی</Label>
          <Input
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            placeholder="مثلاً: باشگاه نمونه"
            className="h-11 rounded-xl bg-background/50"
          />
          <p className="text-xs text-muted-foreground mt-1">
            نام دارنده مجوز برای نمایش در سیستم.
          </p>
        </div>

        <div className="space-y-2">
          <Label>تاریخ انقضای لایسنس (شمسی)</Label>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <JalaliDateField
                value={expiryDate}
                onChange={setExpiryDate}
                minDate={new Date()}
                placeholder="انتخاب تاریخ انقضا"
              />
            </div>
            {expiryDate && (
              <Button
                variant="ghost"
                size="icon"
                className="size-10 shrink-0 rounded-xl text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                onClick={() => setExpiryDate(undefined)}
                title="حذف تاریخ"
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            در صورت عدم نیاز به محدودیت زمانی، تاریخ را پاک کنید.
          </p>
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl px-8 h-10 shadow-sm"
        >
          {saving && <Loader2 className="size-4 animate-spin me-2" />}
          اعمال تغییرات اشتراک
        </Button>
      </div>
    </div>
  );
}
