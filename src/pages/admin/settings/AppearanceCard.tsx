import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ACCENTS, FONTS } from "@/hooks/use-app-settings";
import { useMutation } from "convex/react";
import { Loader2, Palette } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AppearanceCard({
  settings,
}: {
  settings: Record<string, string> | undefined;
}) {
  const set = useMutation(api.settings.set);
  const [accent, setAccent] = useState(settings?.accent ?? "indigo");
  const [font, setFont] = useState(settings?.font ?? "default");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await set({ key: "accent", value: accent });
      await set({ key: "font", value: font });
      toast.success("ظاهر برنامه به‌روزرسانی شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
        <Palette className="size-5 text-primary" />
        رنگ و فونت برنامه
      </h2>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label>رنگ اصلی</Label>
          <Select value={accent} onValueChange={setAccent}>
            <SelectTrigger className="h-11 rounded-xl bg-background/50">
              <SelectValue placeholder="رنگ را انتخاب کنید" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(ACCENTS).map(([key, a]) => (
                <SelectItem
                  key={key}
                  value={key}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="size-4 rounded-full"
                      style={{ backgroundColor: a.swatch }}
                    />
                    <span>{a.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            تم رنگی کلی پنل و المان‌ها را تعیین می‌کند.
          </p>
        </div>

        <div className="space-y-2">
          <Label>فونت سیستم</Label>
          <Select value={font} onValueChange={setFont}>
            <SelectTrigger className="h-11 rounded-xl bg-background/50">
              <SelectValue placeholder="فونت را انتخاب کنید" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FONTS).map(([key, f]) => (
                <SelectItem key={key} value={key}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            فونت پیش‌فرض متون را مشخص می‌کند.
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
          ذخیره تغییرات
        </Button>
      </div>
    </div>
  );
}
