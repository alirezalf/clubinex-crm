/**
 * Duplicate detection — a graduated, pragmatic check used before creating new
 * leads / contacts / accounts.
 *
 * Strictness philosophy:
 *  - Same normalized phone OR same normalized email → high confidence
 *    (a real duplicate is very likely; e.g. two operators entering the same
 *    customer from a phone call).
 *  - Same full name without any phone/email match → low confidence (could be
 *    two different people; only warn).
 *  - Never hard-block: the operator always gets the final word, because two
 *    customers can legitimately share a name or even a phone number (family).
 */
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { isStaffUser } from "./helpers";

/** Digits only, strip country/leading codes: ۰۹۱۲… / +98912… / 0098912… → 912… */
function normPhone(phone?: string | null): string {
  if (!phone) return "";
  return phone.replace(/\D/g, "").replace(/^(00|98|0)/, "");
}

function normEmail(email?: string | null): string {
  return (email ?? "").trim().toLowerCase().replace(/\s+/g, "");
}

function normName(...parts: (string | null | undefined)[]): string {
  return parts
    .filter(Boolean)
    .join(" ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export interface DuplicateMatch {
  _id: string;
  label: string;
  sub: string;
  reasons: string[];
  severity: "high" | "low";
}

async function collectMatches(
  ctx: any,
  table: "leads" | "contacts",
  args: {
    firstName: string;
    lastName: string;
    phone?: string;
    email?: string;
    excludeId?: string;
  },
): Promise<DuplicateMatch[]> {
  const phone = normPhone(args.phone);
  const email = normEmail(args.email);
  const fullName = normName(args.firstName, args.lastName);

  const rows = await ctx.db.query(table).collect();
  const out: DuplicateMatch[] = [];

  for (const r of rows) {
    if (args.excludeId && r._id === args.excludeId) continue;

    const rPhone = normPhone(r.phone);
    const rEmail = normEmail(r.email);
    const rName = normName(r.firstName, r.lastName);

    const reasons: string[] = [];
    if (phone && rPhone && phone === rPhone) {
      reasons.push("شماره تلفن یکسان");
    }
    if (email && rEmail && email === rEmail) {
      reasons.push("ایمیل یکسان");
    }
    if (reasons.length === 0 && fullName && rName && fullName === rName) {
      reasons.push("نام یکسان (بدون شماره/ایمیل)");
    }
    if (reasons.length === 0) continue;

    const severity: "high" | "low" =
      reasons.some((r) => r !== "نام یکسان (بدون شماره/ایمیل)")
        ? "high"
        : "low";

    out.push({
      _id: r._id,
      label: `${r.firstName} ${r.lastName ?? ""}`.trim(),
      sub: [r.company, r.phone, r.email].filter(Boolean).join(" · ") || "—",
      reasons,
      severity,
    });
  }

  // Most relevant first.
  return out.sort((a, b) =>
    a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1,
  );
}

/** Lead duplicate check — call before creating/updating a lead. */
export const checkLeadDuplicates = mutation({
  args: {
    firstName: v.string(),
    lastName: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    excludeId: v.optional(v.id("leads")),
  },
  handler: async (ctx, args) => {
    if (!(await isStaffUser(ctx))) throw new Error("دسترسی لازم نیست");
    const matches = await collectMatches(ctx, "leads", args);
    return { duplicates: matches };
  },
});

/** Contact duplicate check — call before creating/updating a contact. */
export const checkContactDuplicates = mutation({
  args: {
    firstName: v.string(),
    lastName: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    excludeId: v.optional(v.id("contacts")),
  },
  handler: async (ctx, args) => {
    if (!(await isStaffUser(ctx))) throw new Error("دسترسی لازم نیست");
    const matches = await collectMatches(ctx, "contacts", args);
    return { duplicates: matches };
  },
});

/** Account duplicate check — same company name is a strong signal. */
export const checkAccountDuplicates = mutation({
  args: { name: v.string(), excludeId: v.optional(v.id("accounts")) },
  handler: async (ctx, { name, excludeId }) => {
    if (!(await isStaffUser(ctx))) throw new Error("دسترسی لازم نیست");
    const target = normName(name);
    const rows = await ctx.db.query("accounts").collect();
    const duplicates: DuplicateMatch[] = [];
    for (const a of rows) {
      if (excludeId && a._id === excludeId) continue;
      if (!target) continue;
      if (normName(a.name) === target) {
        duplicates.push({
          _id: a._id,
          label: a.name,
          sub: [a.website, a.phone, a.email].filter(Boolean).join(" · ") || "—",
          reasons: ["شرکت با همین نام"],
          severity: "high",
        });
      }
    }
    return { duplicates };
  },
});
