/**
 * Jalali (Persian / Shamsi) calendar utilities.
 *
 * Conversion algorithm is the well-known jalaali-js algorithm, which is
 * accurate for the years 1178–3177 (the valid range of the Persian calendar).
 * All date math is done in the local timezone on the calendar date only.
 */

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

function div(a: number, b: number) {
  return ~~(a / b);
}

function mod(a: number, b: number) {
  return a - ~~(a / b) * b;
}

/** Calculate the leap year and the Gregorian date of the Persian New Year. */
function jalCal(jy: number) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  let leap = 0;
  let leapG = 0;
  let march = 0;
  let n = 0;
  let i = 0;
  for (i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

/** Julian day number from a Gregorian date (proleptic). */
function g2d(gy: number, gm: number, gd: number) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

/** Gregorian date from a Julian day number. */
function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

/** Julian day number from a Jalali date. */
function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

/** Jalali date { jy, jm, jd } from a Julian day number. */
function d2j(jdn: number) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let jd = 0;
  let jm = 0;
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

/** Convert a JavaScript Date (calendar date portion) to a Jalali date. */
export function toJalali(date: Date): JalaliDate {
  const jdn = g2d(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return d2j(jdn);
}

/** Convert a Jalali date to a JavaScript Date (local, calendar date). */
export function fromJalali(jy: number, jm: number, jd: number): Date {
  const jdn = j2d(jy, jm, jd);
  const g = d2g(jdn);
  return new Date(g.gy, g.gm - 1, g.gd);
}

/** Number of days in a Jalali month (Esfand is 29 or 30). */
export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  const d = fromJalali(jy, 12, 30);
  return toJalali(d).jm === 12 ? 30 : 29;
}

/** Weekday index (0 = Saturday) for the first day of a Jalali month. */
export function jalaliMonthStartWeekday(jy: number, jm: number): number {
  return (fromJalali(jy, jm, 1).getDay() + 1) % 7;
}

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export const JALALI_WEEKDAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Convert any latin digits in a string/number to Persian digits. */
export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** Parse an ISO "YYYY-MM-DD" string into a local Date (no timezone shift). */
export function isoToDate(iso: string | undefined | null): Date | undefined {
  if (!iso) return undefined;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}

/** Format a Date as an ISO "YYYY-MM-DD" string in the local calendar. */
export function dateToIso(date: Date | undefined | null): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Persian weekday name for a Date. Saturday is the first day of the week. */
export function jalaliWeekday(date: Date): string {
  return JALALI_WEEKDAYS[(date.getDay() + 1) % 7];
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/**
 * Format a Date as a Jalali string.
 * Tokens: YYYY (year), MM (month), DD (day), MMMM (month name).
 * Numbers are rendered with Persian digits.
 */
export function formatJalali(date: Date, pattern = "YYYY/MM/DD"): string {
  const { jy, jm, jd } = toJalali(date);
  return pattern
    .replace("YYYY", toFaDigits(jy))
    .replace("MM", toFaDigits(pad2(jm)))
    .replace("DD", toFaDigits(pad2(jd)))
    .replace("MMMM", JALALI_MONTHS[jm - 1]);
}

/** e.g. "۲۸ مرداد ۱۴۰۴" */
export function formatJalaliLong(date: Date): string {
  const { jy, jm, jd } = toJalali(date);
  return `${toFaDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toFaDigits(jy)}`;
}

/** e.g. "پنجشنبه، ۲۸ مرداد ۱۴۰۴" */
export function formatJalaliFull(date: Date): string {
  return `${jalaliWeekday(date)}، ${formatJalaliLong(date)}`;
}

/**
 * Human friendly relative label for a date compared to today:
 * "امروز", "دیروز", "دیروزتر" fallback to a full Jalali date.
 */
export function relativeJalali(date: Date, now = new Date()): string {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);
  if (diffDays === 0) return "امروز";
  if (diffDays === 1) return "دیروز";
  return formatJalaliLong(date);
}
