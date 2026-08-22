/**
 * ماژول settings.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isAdminUser } from "./helpers";
import { logAudit } from "./security";

/** Keys admins may edit. Anything else is rejected. */
const ALLOWED_KEYS = [
  "brandName",
  "accent",
  "font",
  "toolbarColor", // toolbar gradient (auto/sky/indigo/emerald/amber/rose/slate/transparent)
  "modalColor", // dialog surface color (auto/white/cream/slate/navy/black)
  "modalOpacity", // dialog surface opacity 50-100 (percent)
  "announcement",
  "licenseOwner",
  "licenseExpiry", // ISO "YYYY-MM-DD"
  "navOrder", // comma-separated route slugs; controls sidebar/toolbar order
  "demoDataEnabled", // "1" = auto-seed demo data on boot (default), "0" = off
  // integrations
  "smsProvider", "smsEndpoint", "smsApiKey", "smsSecret", "smsSender",
  "emailProvider", "emailEndpoint", "emailApiKey", "emailSender",
  "paymentProvider", "paymentMerchantId", "paymentSecret",
  "telephonyProvider", "telephonySid", "telephonyToken", "telephonyNumber"
] as const;
type SettingKey = (typeof ALLOWED_KEYS)[number];

const DEFAULTS: Record<SettingKey, string> = {
  brandName: "Clubinex",
  accent: "indigo",
  font: "default",
  toolbarColor: "auto",
  modalColor: "auto",
  modalOpacity: "100",
  announcement: "",
  licenseOwner: "",
  licenseExpiry: "",
  navOrder: "",
  demoDataEnabled: "1",
  smsProvider: "kavenegar", smsEndpoint: "", smsApiKey: "", smsSecret: "", smsSender: "",
  emailProvider: "resend", emailEndpoint: "", emailApiKey: "", emailSender: "",
  paymentProvider: "zarinpal", paymentMerchantId: "", paymentSecret: "",
  telephonyProvider: "twilio", telephonySid: "", telephonyToken: "", telephonyNumber: "",
};

async function getSetting(ctx: Parameters<typeof isAdminUser>[0], key: string) {
  const row = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", key))
    .first();
  return row?.value;
}

/** Public, safe app settings for theming + banners. */
export const appSettings = query({
  args: {},
  handler: async (ctx) => {
    const out: Record<string, string> = {};
    for (const key of ALLOWED_KEYS) {
      out[key] = (await getSetting(ctx, key)) ?? DEFAULTS[key];
    }
    return out;
  },
});

/** License status: valid while an expiry is set and still in the future. */
export const licenseStatus = query({
  args: {},
  handler: async (ctx) => {
    const expiry = await getSetting(ctx, "licenseExpiry");
    const owner = await getSetting(ctx, "licenseOwner");
    if (!expiry) {
      return {
        configured: false,
        valid: true,
        daysLeft: null,
        expiry: null,
        owner: null,
      };
    }
    const now = new Date();
    const exp = new Date(`${expiry}T23:59:59`);
    const diff = Math.ceil((exp.getTime() - now.getTime()) / 86400000);
    return {
      configured: true,
      valid: diff >= 0,
      daysLeft: diff,
      expiry,
      owner: owner || null,
    };
  },
});

/** Admin: create / update a setting. Empty value deletes the setting. */
export const set = mutation({
  args: { key: v.string(), value: v.string() },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    if (!ALLOWED_KEYS.includes(args.key as SettingKey)) {
      throw new Error("کلید نامعتبر");
    }

    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();

    if (!args.value.trim()) {
      if (existing) await ctx.db.delete(existing._id);
    } else if (existing) {
      await ctx.db.patch(existing._id, { value: args.value.trim() });
    } else {
      await ctx.db.insert("settings", {
        key: args.key,
        value: args.value.trim(),
      });
    }

    await logAudit(ctx, {
      action: `settings.${args.key}`,
      entity: "settings",
      details: args.value ? "به‌روزرسانی شد" : "حذف شد",
    });
  },
});
