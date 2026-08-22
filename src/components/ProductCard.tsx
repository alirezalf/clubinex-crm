/**
 * ماژول ProductCard.tsx برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import type { Doc } from "@/convex/_generated/dataModel";
import { formatNumber, formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";
import { ProductVisual } from "./ProductVisual";

type Product = Doc<"products">;

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/catalog/${product._id}`}
      className="glass group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <ProductVisual
        emoji={product.emoji}
        accent={product.accent}
        className="aspect-[4/3] w-full"
        emojiClassName="text-6xl transition-transform duration-300 group-hover:scale-110"
      />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-snug">{product.name}</h3>
          {product.bookable && (
            <Badge variant="secondary" className="shrink-0">
              قابل رزرو
            </Badge>
          )}
        </div>
        {product.tagline && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {product.tagline}
          </p>
        )}
        {product.stock !== undefined && product.stock <= 5 && (
          <p
            className={cn(
              "text-xs font-semibold",
              product.stock === 0
                ? "text-destructive"
                : "text-amber-600 dark:text-amber-400",
            )}
          >
            {product.stock === 0
              ? "ناموجود"
              : `فقط ${formatNumber(product.stock)} عدد باقی مانده`}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-base font-extrabold text-primary">
            {formatPrice(product.price)}
          </span>
          {product.duration ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="size-3.5" />
              {product.duration} دقیقه
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
