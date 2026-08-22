import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  ACCENTS,
  DEFAULT_MODAL_COLOR,
  DEFAULT_MODAL_OPACITY,
  DEFAULT_TOOLBAR_COLOR,
  FONTS,
  MODAL_COLORS,
  TOOLBAR_STYLES,
} from "@/hooks/use-app-settings";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import { Check, Loader2, Palette, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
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
  const [toolbarColor, setToolbarColor] = useState(
    settings?.toolbarColor ?? DEFAULT_TOOLBAR_COLOR,
  );
  const [modalColor, setModalColor] = useState(
    settings?.modalColor ?? DEFAULT_MODAL_COLOR,
  );
  const [modalOpacity, setModalOpacity] = useState(
    Number(settings?.modalOpacity) || DEFAULT_MODAL_OPACITY,
  );
  const [saving, setSaving] = useState(false);

  const activeTheme = resolvedTheme ?? "light";

  // Sync local state whenever the stored settings arrive/change (e.g. after
  // a page reload) so the pickers always reflect what is actually saved.
  useEffect(() => {
    setAccent(settings?.accent ?? "indigo");
    setFont(settings?.font ?? "default");
    setToolbarColor(settings?.toolbarColor ?? DEFAULT_TOOLBAR_COLOR);
    setModalColor(settings?.modalColor ?? DEFAULT_MODAL_COLOR);
    setModalOpacity(
      Number(settings?.modalOpacity) || DEFAULT_MODAL_OPACITY,
    );
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await set({ key: "accent", value: accent });
      await set({ key: "font", value: font });
      await set({ key: "toolbarColor", value: toolbarColor });
      await set({ key: "modalColor", value: modalColor });
      await set({ key: "modalOpacity", value: String(modalOpacity) });
      toast.success("ظاهر برنامه به‌روزرسانی شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      setTheme(DEFAULT_THEME);
      setAccent("indigo");
      setFont("default");
      setToolbarColor(DEFAULT_TOOLBAR_COLOR);
      setModalColor(DEFAULT_MODAL_COLOR);
      setModalOpacity(DEFAULT_MODAL_OPACITY);
      await set({ key: "accent", value: "indigo" });
      await set({ key: "font", value: "default" });
      await set({ key: "toolbarColor", value: DEFAULT_TOOLBAR_COLOR });
      await set({ key: "modalColor", value: DEFAULT_MODAL_COLOR });
      await set({ key: "modalOpacity", value: String(DEFAULT_MODAL_OPACITY) });
      toast.success("همه تنظیمات ظاهری به حالت پیش‌فرض بازگشت");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در بازنشانی");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Palette className="size-5 text-primary" />
          ظاهر برنامه
        </h2>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 rounded-full text-xs"
          onClick={handleReset}
          disabled={saving}
          title="بازنشانی همه تغییرات رنگ و تم به حالت پیش‌فرض"
        >
          <RotateCcw className="size-3.5" />
          بازنشانی به پیش‌فرض
        </Button>
      </div>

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
                <div
                  className="mb-3 flex h-16 w-full items-end justify-between rounded-xl border p-2"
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

      {/* رنگ نوار ابزار (تولبار) */}
      <div className="mt-8">
        <Label className="text-sm font-semibold">رنگ نوار ابزار بالای پنل</Label>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {Object.entries(TOOLBAR_STYLES).map(([key, t]) => {
            const isActive = toolbarColor === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setToolbarColor(key)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-all",
                  isActive
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/30"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                <span
                  className="flex size-5 items-center justify-center rounded-full bg-white/80 p-0.5 ring-1 ring-black/10"
                >
                  <span
                    className="size-3.5 rounded-full border border-black/10"
                    style={{ background: t.swatch }}
                  />
                </span>
                {t.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          رنگ پس‌زمینهٔ نوار دسترسی سریع را مشخص می‌کند.
        </p>
      </div>

      {/* مودال‌ها: رنگ و شفافیت */}
      <div className="mt-8 rounded-2xl border border-white/10 bg-background/40 p-4">
        <Label className="text-sm font-semibold">مودال‌ها — رنگ و شفافیت</Label>
        <p className="mt-1 text-xs text-muted-foreground">
          رنگ پس‌زمینه و میزان شفافیت پنجره‌های مودال را هماهنگ با تم برنامه
          تعیین کنید.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {Object.entries(MODAL_COLORS).map(([key, m]) => {
            const isActive = modalColor === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setModalColor(key)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                  isActive
                    ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/30"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                <span
                  className="flex size-6 items-center justify-center rounded-full bg-white/80 p-0.5 ring-1 ring-black/10"
                >
                  <span
                    className="size-4 rounded-full border border-black/10 shadow-inner"
                    style={{
                      backgroundColor:
                        m.color === "var(--background)"
                          ? "oklch(0.95 0.01 250)"
                          : m.color,
                    }}
                  />
                </span>
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold">
              شفافیت پس‌زمینهٔ مودال
            </Label>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
              {modalOpacity}٪
            </span>
          </div>
          <Slider
            value={[modalOpacity]}
            min={50}
            max={100}
            step={5}
            onValueChange={(v) => setModalOpacity(v[0] ?? 100)}
            className="mt-3"
          />
          <p className="mt-2 text-[11px] text-muted-foreground">
            ۱۰۰٪ یعنی کاملاً مات؛ کاهش آن پس‌زمینهٔ مودال را شفاف‌تر می‌کند.
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-full text-xs"
          onClick={handleReset}
          disabled={saving}
        >
          <RotateCcw className="size-3.5" />
          بازنشانی همه
        </Button>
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
