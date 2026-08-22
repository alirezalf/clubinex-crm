/**
 * ماژول GlobalSearch.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Global search (command palette).
//
// One component used in the landing header, the public header and the app
// shell toolbar. It searches the live catalog and community posts (both
// Convex-backed, nothing hardcoded) and offers instant navigation. Ctrl/Cmd+K
// opens it from anywhere on the page; the compact trigger shows in every
// header.
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useQuery } from "convex/react";
import {
  Search,
  SearchX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ALL_NAV_ITEMS } from "@/layouts/navItems";

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const products = useQuery(api.products.list);
  const posts = useQuery(api.posts.list);

  // Global shortcut: Ctrl/Cmd + K.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();

  const productHits = useMemo(() => {
    if (!q) return (products ?? []).slice(0, 5);
    return (products ?? [])
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.tagline ?? "").toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [products, q]);

  const navLinks = ALL_NAV_ITEMS.map((item) => ({
    name: item.label,
    path: item.to,
    icon: <item.icon className="size-4" />,
  }));

  const filteredNavs = useMemo(() => {
    if (!q) return navLinks;
    return navLinks
      .filter(
        (n) =>
          n.name.toLowerCase().includes(q) || n.path.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [q]);

  const go = (to: string) => {
    setOpen(false);
    setQuery("");
    navigate(to);
  };

  return (
    <>
      {/* desktop trigger */}
      <Button
        variant="outline"
        className="hidden h-10 w-full max-w-xs items-center justify-between gap-2 rounded-full border-white/70 bg-white/50 px-4 text-muted-foreground hover:text-foreground md:flex dark:border-white/10 dark:bg-white/5"
        onClick={() => setOpen(true)}
        aria-label="جستجوی صفحات"
      >
        <span className="flex items-center gap-2 truncate text-sm">
          <Search className="size-4 shrink-0" />
          <span>جستجوی صفحات و بخش‌ها…</span>
        </span>
        <kbd className="flex shrink-0 items-center gap-0.5 rounded-md border border-white/60 bg-white/60 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground dark:border-white/10 dark:bg-white/10">
          Ctrl K
        </kbd>
      </Button>

      {/* mobile trigger */}
      <Button
        variant="outline"
        aria-label="جستجو"
        onClick={() => setOpen(true)}
        className="size-10 shrink-0 rounded-full border-white/70 bg-white/50 p-0 md:hidden dark:border-white/10 dark:bg-white/5"
      >
        <Search className="size-4" />
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} title="پیمایش سریع">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="نام بخش مورد نظر را وارد کنید..."
          dir="rtl"
        />
        <CommandList>
          <CommandEmpty>
            <div className="flex flex-col items-center gap-2 py-6">
              <SearchX className="size-6 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                صفحه‌ای با عنوان «{query}» پیدا نشد
              </p>
            </div>
          </CommandEmpty>

          <CommandGroup heading="بخش‌های سیستم">
            {filteredNavs.map((n) => (
              <CommandItem key={n.path} onSelect={() => go(n.path)}>
                {n.icon}
                <span>{n.name}</span>
                <span className="ms-auto text-xs text-muted-foreground dir-ltr">
                  {n.path}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
