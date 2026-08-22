/**
 * ماژول format.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { formatJalali, toFaDigits } from "./jalali";

/** "۲٬۹۰۰٬۰۰۰ تومان" */
export function formatPrice(toman: number) {
  const grouped = Math.round(toman)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return `${toFaDigits(grouped)} تومان`;
}

/** "۲٬۹۰۰٬۰۰۰" (no currency label) */
export function formatNumber(n: number) {
  const grouped = Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return toFaDigits(grouped);
}

/** "۱۴۰۴/۰۵/۲۸" from an ISO "YYYY-MM-DD" string. */
export function isoToJalaliLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return formatJalali(new Date(y, m - 1, d));
}

/** "۱۴۰۴/۰۵/۲۸" from an epoch timestamp. */
export function formatDate(timestamp: number) {
  return formatJalali(new Date(timestamp));
}

/** "۱۴۰۴/۰۵/۲۸ — ۱۴:۳۰" from an epoch timestamp. */
export function formatDateTime(timestamp: number) {
  const d = new Date(timestamp);
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
  return `${formatJalali(d)} — ${toFaDigits(time)}`;
}

/** Relative day label for a timestamp: امروز / دیروز / Jalali date. */
export function relativeDay(timestamp: number) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(timestamp);
  const day = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate(),
  );
  const diff = Math.round((today.getTime() - day.getTime()) / 86400000);
  if (diff === 0) return "امروز";
  if (diff === 1) return "دیروز";
  return formatJalali(day);
}
