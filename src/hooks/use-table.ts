/**
 * Reusable sorting + pagination hooks for tables and card lists.
 * Sorting handles numbers, strings (Persian-aware) and null/undefined.
 */
import { useMemo, useState } from "react";

export type SortDir = "asc" | "desc";

export function useTableSort<T extends object>(
  items: readonly T[],
  opts?: { initialKey?: keyof T; initialDir?: SortDir },
) {
  const [sortKey, setSortKey] = useState<keyof T | null>(
    opts?.initialKey ?? null,
  );
  const [sortDir, setSortDir] = useState<SortDir>(opts?.initialDir ?? "asc");

  const toggleSort = (key: keyof T) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sorted = useMemo(() => {
    if (!sortKey) return [...items];
    const k = sortKey;
    const dir = sortDir;
    return [...items].sort((a, b) => {
      const av = a[k];
      const bv = b[k];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "number" && typeof bv === "number") {
        return dir === "asc" ? av - bv : bv - av;
      }
      const as = String(av);
      const bs = String(bv);
      return dir === "asc"
        ? as.localeCompare(bs, "fa")
        : bs.localeCompare(as, "fa");
    });
  }, [items, sortKey, sortDir]);

  return { sorted, sortKey, sortDir, toggleSort };
}

export function useTablePagination<T>(items: readonly T[], pageSize = 10) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageItems = useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize],
  );
  return {
    page: safePage,
    setPage,
    totalPages,
    pageItems,
    total: items.length,
    from: items.length === 0 ? 0 : (safePage - 1) * pageSize + 1,
    to: Math.min(safePage * pageSize, items.length),
  };
}
