/**
 * ماژول helpers.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { QueryCtx, MutationCtx, query, mutation } from "./_generated/server";

/** The signed-in user, or null. */
export const getMe = async (ctx: QueryCtx | MutationCtx) => {
  const userId = await getAuthUserId(ctx);
  if (userId === null) return null;
  return await ctx.db.get(userId);
};

/** True when the signed-in user has the admin role. */
export const isAdminUser = async (ctx: QueryCtx | MutationCtx) => {
  const user = await getMe(ctx);
  return user?.role === "admin";
};

/**
 * True for staff roles (admin, manager, representative) — the people who
 * operate the CRM (support queue, caller-ID, reports), as opposed to members.
 */
export const isStaffUser = async (ctx: QueryCtx | MutationCtx) => {
  const user = await getMe(ctx);
  return (
    user?.role === "admin" ||
    user?.role === "manager" ||
    user?.role === "representative"
  );
};

export const isAdmin = query({
  args: {},
  handler: async (ctx) => {
    return await isAdminUser(ctx);
  },
});

/**
 * Promote the current user to admin when no admin exists yet.
 * Lets the very first member set the club up.
 */
export const becomeAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getMe(ctx);
    if (!user) throw new Error("Not authenticated");

    const admins = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);

    if (admins.length === 0) {
      await ctx.db.patch(user._id, { role: "admin" });
      return true;
    }
    return user.role === "admin";
  },
});

/**
 * Converts a Jalali date object { jy, jm, jd } into "YYYY-MM-DD".
 * Mirrors the client-side algorithm so server-stored dates stay consistent.
 */
export const jalaliToIso = (jy: number, jm: number, jd: number) => {
  const g = jalToJd(jy, jm, jd);
  const d = jdToG(g);
  return `${d.gy}-${String(d.gm).padStart(2, "0")}-${String(d.gd).padStart(
    2,
    "0",
  )}`;
};

// ---- jalaali-js algorithm (valid 1178–3177) ----
const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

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

function g2d(gy: number, gm: number, gd: number) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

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

export function jalToJd(jy: number, jm: number, jd: number) {
  return j2d(jy, jm, jd);
}

export function jdToG(jdn: number) {
  return d2g(jdn);
}

export function isoToJalali(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return d2j(g2d(y, m, d));
}

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const MONTHS = [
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

/** "۱۴۰۴/۰۵/۲۸" from a Jalali date object. */
export function formatJalali(jy: number, jm: number, jd: number) {
  const fa = String(jy).replace(/\d/g, (x) => FA_DIGITS[Number(x)]);
  const fm = String(jm)
    .padStart(2, "0")
    .replace(/\d/g, (x) => FA_DIGITS[Number(x)]);
  const fd = String(jd)
    .padStart(2, "0")
    .replace(/\d/g, (x) => FA_DIGITS[Number(x)]);
  return `${fa}/${fm}/${fd}`;
}

/** "۲۸ مرداد ۱۴۰۴" from a Jalali date object. */
export function formatJalaliLong(jy: number, jm: number, jd: number) {
  const fa = String(jy).replace(/\d/g, (x) => FA_DIGITS[Number(x)]);
  const fd = String(jd).replace(/\d/g, (x) => FA_DIGITS[Number(x)]);
  return `${fd} ${MONTHS[jm - 1]} ${fa}`;
}

/** Persian digits for a number (price, count, ...). */
export function toFa(input: string | number) {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** Format a Toman price with Persian digits, e.g. "۲٬۹۰۰٬۰۰۰". */
export function formatPrice(toman: number) {
  const grouped = toLocaleGroup(toman);
  return toFa(grouped);
}

function toLocaleGroup(n: number) {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
}

/** Validate a product input object used by create/update. */
export const productFields = {
  name: v.string(),
  tagline: v.optional(v.string()),
  description: v.string(),
  price: v.number(),
  category: v.string(),
  emoji: v.optional(v.string()),
  accent: v.optional(v.string()),
  duration: v.optional(v.number()),
  bookable: v.boolean(),
  featured: v.boolean(),
  active: v.boolean(),
  stock: v.optional(v.number()),
  subscription: v.optional(v.boolean()),
  subscriptionInterval: v.optional(
    v.union(v.literal("monthly"), v.literal("yearly")),
  ),
};
