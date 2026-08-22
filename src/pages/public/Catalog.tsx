import { api } from "@/convex/_generated/api";
import { ProductCard } from "@/components/ProductCard";
import { AppShell } from "@/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";

export default function Catalog() {
  const products = useQuery(api.products.list);
  const categories = useQuery(api.products.categories);
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [category, setCategory] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim();
    return (products ?? []).filter((p) => {
      const matchesCategory = !category || p.category === category;
      const matchesQuery =
        !q ||
        p.name.includes(q) ||
        (p.tagline ?? "").includes(q) ||
        p.description.includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [products, query, category]);

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <p className="text-sm font-semibold text-primary">کاتالوگ باشگاه</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            محصولات و خدمات Clubinex
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            عضویت‌ها، جلسات، رویدادها و محصولات باشگاه را مرور کنید.
          </p>
        </div>

        {/* search + filters */}
        <div className="mb-8 flex flex-col gap-4">
          <div className="relative max-w-md">
            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در کاتالوگ…"
              className="h-11 rounded-full ps-10 shadow-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCategory(null)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                !category
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-white/70 bg-white/60 text-muted-foreground hover:text-foreground",
              )}
            >
              همه
            </button>
            {(categories ?? []).map((c) => (
              <button
                key={c}
                onClick={() => setCategory(category === c ? null : c)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  category === c
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-white/70 bg-white/60 text-muted-foreground hover:text-foreground",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* grid */}
        {products === undefined ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass flex flex-col items-center justify-center rounded-3xl px-6 py-20 text-center">
            <SearchX className="size-12 text-muted-foreground/50" />
            <h2 className="mt-4 text-lg font-bold">نتیجه‌ای پیدا نشد</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              عبارت یا دسته‌بندی دیگری را امتحان کنید.
            </p>
            <Button
              variant="outline"
              className="mt-6 rounded-full"
              onClick={() => {
                setQuery("");
                setCategory(null);
              }}
            >
              پاک کردن فیلترها
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}
