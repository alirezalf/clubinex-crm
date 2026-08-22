/**
 * ماژول UserAvatar.tsx — آواتار یکپارچه کاربر
 * اگر تصویری تنظیم نشده باشد، یک آواتار پیش‌فرض ساده و زیبا
 * (گرادیان نرم + حروف اول نام یا آیکون کاربر) نمایش داده می‌شود.
 */
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { UserRound } from "lucide-react";

export function UserAvatar({
  name,
  image,
  className,
}: {
  name?: string | null;
  image?: string | null;
  className?: string;
}) {
  const initials = (name || "")
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Avatar className={cn("shrink-0", className)}>
      {image ? <AvatarImage src={image} alt={name || "آواتار کاربر"} /> : null}
      <AvatarFallback className="bg-gradient-to-br from-primary/30 via-primary/10 to-secondary text-primary shadow-inner">
        {initials ? (
          <span className="font-bold">{initials}</span>
        ) : (
          <UserRound className="size-1/2 opacity-80" />
        )}
      </AvatarFallback>
    </Avatar>
  );
}
