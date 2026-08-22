/**
 * ماژول settings.ts برای ذخیره‌سازی تنظیمات سراسری برنامه
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { isAdminUser } from "./helpers";

const ALLOWED_KEYS = [
  "brandName",
  "accent",
  "font",
  "toolbarColor",
  "modalColor",
  "modalOpacity",
  "announcement",
  "licenseOwner",
  "licenseExpiry",
  "navOrder",
  "demoDataEnabled",
  "smsProvider", "smsEndpoint", "smsApiKey", "smsSecret", "smsSender",
  "emailProvider", "emailEndpoint", "emailApiKey", "emailSender",
  "paymentProvider", "paymentMerchantId", "paymentSecret",
  "telephonyProvider", "telephonySid", "telephonyToken", "telephonyNumber",
  // invoice/quote template
  "invoiceHeader",
  "invoiceFooter",
  "invoiceCompanyName",
  "invoiceCompanyAddress",
  "invoiceCompanyPhone",
  "invoiceCompanyLogo",
  "quoteHeader",
  "quoteFooter",
  "quoteCompanyName",
  // module toggles (JSON string: { "moduleId": "0"|"1" })
  "modules",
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
  invoiceHeader: "",
  invoiceFooter: "",
  invoiceCompanyName: "",
  invoiceCompanyAddress: "",
  invoiceCompanyPhone: "",
  invoiceCompanyLogo: "",
  quoteHeader: "",
  quoteFooter: "",
  quoteCompanyName: "",
  modules: "{}",
};

async function getSetting(ctx: Parameters<typeof isAdminUser>[0], key: string) {
  const row = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", key))
    .first();
  return row?.value;
}

/** Public: get all settings (read-only). */
export const appSettings = query({
  args: {},
  handler: async (ctx) => {
    const settings: Record<string, string> = {};
    for (const key of ALLOWED_KEYS) {
      settings[key] = (await getSetting(ctx, key)) ?? DEFAULTS[key] ?? "";
    }
    return settings;
  },
});

/** Alias for backwards compatibility */
export const getAll = appSettings;

/** Admin-only: set a single setting value. */
export const set = mutation({
  args: { key: v.string(), value: v.string() },
  handler: async (ctx, args) => {
    const admin = await isAdminUser(ctx);
    if (!admin) throw new Error("فقط مدیر می‌تواند تنظیمات را تغییر دهد");
    if (!ALLOWED_KEYS.includes(args.key as SettingKey)) {
      throw new Error("کلید نامعتبر");
    }
    const row = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .first();
    if (row) {
      await ctx.db.patch(row._id, { value: args.value });
    } else {
      await ctx.db.insert("settings", { key: args.key, value: args.value });
    }
    return true;
  },
});

/** Admin-only: set multiple settings at once. */
export const setMany = mutation({
  args: { entries: v.array(v.object({ key: v.string(), value: v.string() })) },
  handler: async (ctx, args) => {
    const admin = await isAdminUser(ctx);
    if (!admin) throw new Error("فقط مدیر می‌تواند تنظیمات را تغییر دهد");
    for (const { key, value } of args.entries) {
      if (!ALLOWED_KEYS.includes(key as SettingKey)) continue;
      const row = await ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", key))
        .first();
      if (row) {
        await ctx.db.patch(row._id, { value });
      } else {
        await ctx.db.insert("settings", { key, value });
      }
    }
    return true;
  },
});

/** License validation helper. */
export const licenseStatus = query({
  args: {},
  handler: async (ctx) => {
    const owner = await getSetting(ctx, "licenseOwner");
    const expiry = await getSetting(ctx, "licenseExpiry");
    if (!owner || !expiry) {
      return { configured: false, valid: false, owner: "", expiry: "", daysLeft: 0 };
    }
    const expiryMs = new Date(expiry).getTime();
    const valid = expiryMs > Date.now();
    const daysLeft = Math.max(0, Math.ceil((expiryMs - Date.now()) / 86400000));
    return { configured: true, valid, owner, expiry, daysLeft };
  },
});

/** Alias for backwards compatibility */
export const getLicense = licenseStatus;
