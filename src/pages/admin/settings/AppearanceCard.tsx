import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ACCENTS, FONTS } from "@/hooks/use-app-settings";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import { Check, Loader2, Palette } from "lucide-react";
import { useTheme } from "next-themes";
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
  const { resolvedTheme, setTheme } = useTheme();
  const [accent, setAccent] = useState(settings?.accent ?? "indigo");
  const [font, setFont] = useState(settings?.font ?? "default");
  const [saving, setSaving] = useState(false);

  const activeTheme = resolvedTheme ?? "light";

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
        ظاهر برنامه
      </h2>

      {/* تم‌های آماده */}
      <div className="mb-10">
        <div className="mb-3 flex items-center justify-between">
          <Label className="text-sm font-semibold">تم برنامه</Label>
          <span className="text-xs text-muted-foreground">
            شامل Claymorphism و چند تم نمونه
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((theme) => {
            const isActive = activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setTheme(theme.id)}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border p-3 text-right transition-all",
                  isActive
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-primary/50 hover:shadow-sm",
                )}
              >
                <div className="mb-3 flex h-16 w-full items-end justify-between rounded-xl border p-2"
                  style={{ backgroundColor: theme.colors[0] }}
                >
                  <div
                    className="h-8 w-12 rounded-md border border-white/40"
                    style={{ backgroundColor: theme.colors[1] }}
                  />
                  <div className="flex flex-col items-end gap-1">
                    <div
                      className="h-2.5 w-14 rounded-full"
                      style={{ backgroundColor: theme.colors[3] }}
                    />
                    <div
                      className="h-2 w-10 rounded-full"
                      style={{ backgroundColor: theme.colors[2] }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{theme.name}</span>
                  {isActive && (
                    <span className="ms-auto flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3.5" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {theme.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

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
