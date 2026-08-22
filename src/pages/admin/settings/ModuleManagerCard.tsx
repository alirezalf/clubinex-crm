/**
 * مدیریت ماژول‌ها: خاموش/روشن کردن با نمایش وابستگی‌ها
 */
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, Puzzle, ArrowDown, Lock } from "lucide-react";
import {
  MODULES,
  MODULE_GROUPS,
  getDependents,
  type ModuleDef,
} from "@/lib/modules";

function ModuleToggle({
  mod,
  enabled,
  disabledBy,
  onToggle,
}: {
  mod: ModuleDef;
  enabled: boolean;
  disabledBy: string[];
  onToggle: (id: string, enabled: boolean) => void;
}) {
  const isLocked = mod.locked;
  const hasDependents = disabledBy.length > 0;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
        enabled
          ? "border-primary/30 bg-primary/5"
          : "border-white/60 bg-white/30 opacity-70 dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold">{mod.label}</span>
          {isLocked && (
            <Badge variant="secondary" className="gap-1 text-[10px]">
              <Lock className="size-2.5" /> پایه
            </Badge>
          )}
          {mod.dependencies.length > 0 && (
            <Badge variant="outline" className="text-[10px]">
              وابسته به: {mod.dependencies.map((d) => MODULES.find((m) => m.id === d)?.label || d).join("، ")}
            </Badge>
          )}
        </div>
        {hasDependents && !enabled && (
          <p className="mt-1 text-[11px] text-destructive">
            ⚠️ با خاموش شدن این ماژول، ماژول‌های وابسته نیز غیرفعال می‌شوند:{" "}
            {disabledBy.map((d) => MODULES.find((m) => m.id === d)?.label || d).join("، ")}
          </p>
        )}
        {hasDependents && enabled && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            ماژول‌های وابسته: {disabledBy.map((d) => MODULES.find((m) => m.id === d)?.label || d).join("، ")}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={isLocked}
        onClick={() => onToggle(mod.id, !enabled)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
          enabled ? "bg-primary" : "bg-slate-300 dark:bg-slate-600"
        } ${isLocked ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <span
          className={`absolute top-1 size-4 rounded-full bg-white shadow-sm transition-all ${
            enabled ? "start-6" : "start-1"
          }`}
        />
      </button>
    </div>
  );
}

/** Build default module states (all enabled) */
function buildDefaultStates(): Record<string, boolean> {
  const states: Record<string, boolean> = {};
  for (const m of MODULES) states[m.id] = m.locked ? true : true;
  return states;
}

/** Parse module states from the settings JSON blob.
 *  Handle both boolean (false) and string ("0") disabled values,
 *  because JSON.stringify produces booleans but older code used "0". */
function parseModuleStates(raw: string | undefined): Record<string, boolean> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const states: Record<string, boolean> = {};
    for (const m of MODULES) {
      if (m.locked) {
        states[m.id] = true;
      } else {
        const val = parsed[m.id];
        // Explicitly disabled: boolean false OR string "0"
        if (val === false || val === "0") {
          states[m.id] = false;
        } else {
          // Default: enabled (covers true, "1", undefined, null, etc.)
          states[m.id] = true;
        }
      }
    }
    return states;
  } catch {
    return null;
  }
}

/** Modules that can be toggled (non-locked) */
const TOGGLABLE_MODULES = MODULES.filter((m) => !m.locked);

export function ModuleManagerCard({
  settings,
}: {
  settings: Record<string, string> | undefined;
}) {
  const setSetting = useMutation(api.settings.set);

  // Initialize with defaults — will be overwritten once DB loads
  const [moduleStates, setModuleStates] = useState<Record<string, boolean>>(buildDefaultStates);
  const [saving, setSaving] = useState(false);

  // Track whether we've synced from the database at least once.
  // useRef so it survives re-renders without causing a loop.
  const syncedRef = useRef(false);

  // Sync from DB when settings load (Convex query may resolve after mount)
  useEffect(() => {
    if (!settings || syncedRef.current) return;
    const fromDb = parseModuleStates(settings.modules);
    if (fromDb) {
      setModuleStates(fromDb);
      syncedRef.current = true;
    }
  }, [settings]);

  const toggleModule = (id: string, wantEnabled: boolean) => {
    setModuleStates((prev) => {
      const next = { ...prev };

      if (wantEnabled) {
        // Enable: also enable all dependencies recursively
        const enableRecursive = (modId: string) => {
          next[modId] = true;
          const mod = MODULES.find((m) => m.id === modId);
          if (mod) {
            for (const dep of mod.dependencies) {
              enableRecursive(dep);
            }
          }
        };
        enableRecursive(id);
      } else {
        // Disable: also disable all dependents recursively
        next[id] = false;
        const disabled = getDependents(id);
        for (const depId of disabled) {
          next[depId] = false;
        }
      }

      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setSetting({
        key: "modules",
        value: JSON.stringify(moduleStates),
      });
      toast.success("تنظیمات ماژول‌ها ذخیره شد. برای اعمال، صفحه را رفرش کنید.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="mb-2 flex items-center gap-2 text-xl font-bold">
        <Puzzle className="size-5 text-primary" />
        مدیریت ماژول‌ها
      </h2>
      <p className="mb-6 text-sm text-muted-foreground">
        ماژول‌های مختلف برنامه را خاموش یا روشن کنید. هنگام خاموش شدن یک ماژول، ماژول‌هایی که به آن وابسته‌اند
        نیز خودکار غیرفعال می‌شوند. ماژول‌های پایه (هسته سیستم) قابل خاموش شدن نیستند.
      </p>

      {/* Dependency Legend */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <p className="mb-2 text-xs font-bold text-muted-foreground">نمودار وابستگی‌ها</p>
          <div className="flex flex-wrap gap-1.5">
            {MODULE_GROUPS.filter((g) => TOGGLABLE_MODULES.some((m) => m.group === g.id)).map((g) => (
              <div key={g.id} className="flex items-center gap-1.5 text-[11px]">
                <span className={`size-2.5 rounded-full ${g.color}`} />
                {g.label}
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
            <ArrowDown className="size-3" />
            <span>فلش = وابستگی (ماژول بالا باید فعال باشد تا ماژول پایین کار کند)</span>
          </div>
        </CardContent>
      </Card>

      {/* Module Groups — only show groups that have toggleable modules */}
      <div className="space-y-6">
        {MODULE_GROUPS.filter((group) =>
          TOGGLABLE_MODULES.some((m) => m.group === group.id),
        ).map((group) => {
          const groupModules = TOGGLABLE_MODULES.filter((m) => m.group === group.id);
          if (groupModules.length === 0) return null;

          return (
            <div key={group.id}>
              <div className="mb-3 flex items-center gap-2">
                <span className={`size-3 rounded-full ${group.color}`} />
                <h3 className="text-sm font-bold">{group.label}</h3>
                <Badge variant="secondary" className="text-[10px]">
                  {groupModules.filter((m) => moduleStates[m.id]).length}/{groupModules.length}
                </Badge>
              </div>
              <div className="space-y-2">
                {groupModules.map((mod) => {
                  const enabled = moduleStates[mod.id] ?? true;
                  const disabledBy = getDependents(mod.id).filter(
                    (depId) => !moduleStates[depId],
                  );
                  return (
                    <ModuleToggle
                      key={mod.id}
                      mod={mod}
                      enabled={enabled}
                      disabledBy={disabledBy}
                      onToggle={toggleModule}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex gap-3">
        <Button onClick={handleSave} disabled={saving} className="rounded-full">
          {saving && <Loader2 className="size-4 animate-spin" />}
          ذخیره تنظیمات ماژول‌ها
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => {
            const all: Record<string, boolean> = {};
            for (const m of MODULES) all[m.id] = true;
            setModuleStates(all);
          }}
        >
          فعال‌سازی همه
        </Button>
      </div>
    </div>
  );
}
