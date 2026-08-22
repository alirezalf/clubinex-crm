/**
 * ماژول ThemeToggle.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { Check, Palette } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const active = resolvedTheme ?? "light";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("rounded-full", className)}
          aria-label="انتخاب تم"
        >
          <Palette className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-2">
        <DropdownMenuLabel className="px-2 pb-2">تم برنامه</DropdownMenuLabel>
        {THEMES.map((theme) => {
          const isActive = active === theme.id;
          return (
            <DropdownMenuItem
              key={theme.id}
              onClick={() => setTheme(theme.id)}
              className={cn(
                "mb-1 flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2",
                isActive && "bg-accent text-accent-foreground",
              )}
            >
              <span className="flex -space-x-1.5 rtl:space-x-reverse">
                {theme.colors.map((c) => (
                  <span
                    key={c}
                    className="size-4 rounded-full border border-white/40 shadow-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </span>
              <span className="flex-1 truncate text-sm font-medium">
                {theme.name}
              </span>
              {isActive && <Check className="size-4 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
