/**
 * ماژول products.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isAdminUser, productFields } from "./helpers";

/** Public: all active products, newest first. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_active", (q) => q.eq("active", true))
      .order("desc")
      .collect();
    return products;
  },
});

/** Public: all products regardless of visibility (for admins). */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db.query("products").order("desc").collect();
  },
});

/** Public: single product. */
export const get = query({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => {
    const product = await ctx.db.get(id);
    if (!product || !product.active) return null;
    return product;
  },
});

/** Public: distinct categories among active products. */
export const categories = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
    const seen = new Set<string>();
    for (const p of products) seen.add(p.category);
    return Array.from(seen);
  },
});

export const create = mutation({
  args: { ...productFields },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    const now = Date.now();
    return await ctx.db.insert("products", {
      ...args,
      name: args.name.trim(),
      tagline: args.tagline?.trim() || undefined,
      description: args.description.trim(),
      category: args.category.trim(),
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: { id: v.id("products"), ...productFields },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Product not found");

    await ctx.db.patch(id, {
      ...fields,
      name: fields.name.trim(),
      tagline: fields.tagline?.trim() || undefined,
      description: fields.description.trim(),
      category: fields.category.trim(),
      updatedAt: Date.now(),
    });
    return id;
  },
});

export const remove = mutation({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Product not found");
    await ctx.db.delete(id);
  },
});

/**
 * Idempotent demo seed. Inserts the starter catalog only when the products
 * table is empty, so first-run previews feel alive. Safe to call repeatedly.
 */
export const seedIfEmpty = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("products").take(1);
    if (existing.length > 0) return false;

    const now = Date.now();
    const samples: Omit<
      Parameters<typeof ctx.db.insert<"products">>[1],
      "createdAt" | "updatedAt"
    >[] = [
      {
        name: "عضویت طلایی Clubinex",
        tagline: "دسترسی کامل به همه امکانات باشگاه برای یک سال",
        description:
          "عضویت طلایی همه‌چیز را باز می‌کند: رزرو نامحدود جلسات، تخفیف همیشگی روی خریدها، دعوت به رویدادهای اختصاصی و پشتیبانی ویژه. مناسب کسانی که می‌خواهند بیشترین بهره را از باشگاه ببرند.",
        price: 2900000,
        category: "عضویت",
        emoji: "👑",
        accent: "gold",
        duration: undefined,
        bookable: false,
        featured: true,
        active: true,
      },
      {
        name: "عضویت پایه Clubinex",
        tagline: "شروعی ساده برای آشنایی با باشگاه",
        description:
          "عضویت پایه شامل دسترسی به کاتالوگ، رزرو جلسات، انجمن اعضا و خرید محصولات است. هر وقت خواستید می‌توانید به عضویت طلایی ارتقا دهید.",
        price: 690000,
        category: "عضویت",
        emoji: "🪪",
        accent: "sky",
        duration: undefined,
        bookable: false,
        featured: false,
        active: true,
      },
      {
        name: "جلسه تمرین خصوصی",
        tagline: "یک ساعت تمرین اختصاصی با مربی باشگاه",
        description:
          "جلسه حضوری یک‌ساعته با مربی ارشد، کاملاً شخصی‌سازی‌شده بر اساس هدف شما. زمان را خودتان انتخاب می‌کنید و مربی برنامه اختصاصی‌تان را آماده می‌کند.",
        price: 850000,
        category: "جلسات",
        emoji: "🏋️",
        accent: "indigo",
        duration: 60,
        bookable: true,
        featured: true,
        active: true,
      },
      {
        name: "مشاوره استراتژی برند",
        tagline: "نشست آنلاین برای رشد کسب‌وکار شما",
        description:
          "یک جلسه مشاوره آنلاین ۴۵ دقیقه‌ای با تیم Clubinex درباره برند، مشتری‌ها و رشد. خروجی جلسه شامل یک نقشه‌راه عملی برای قدم بعدی شماست.",
        price: 1200000,
        category: "جلسات",
        emoji: "🎯",
        accent: "violet",
        duration: 45,
        bookable: true,
        featured: false,
        active: true,
      },
      {
        name: "رویداد شب باشگاه",
        tagline: "گردهمایی ماهانه اعضا با شبکه‌سازی و موسیقی",
        description:
          "هر ماه یک شب دور هم جمع می‌شویم؛ معرفی اعضای جدید، گفت‌وگو، شبکه‌سازی و موسیقی زنده. بلیت شامل پذیرایی کامل است.",
        price: 450000,
        category: "رویدادها",
        emoji: "🌙",
        accent: "night",
        duration: 180,
        bookable: true,
        featured: true,
        active: true,
      },
      {
        name: "ورکشاپ بازاریابی دیجیتال",
        tagline: "نیم‌روز یادگیری عملی با متخصص‌ها",
        description:
          "ورکشاپ حضوری چهارساعته با تمرین عملی روی پروژه واقعی شما. ظرفیت محدود تا کیفیت گفت‌وگو بالا بماند.",
        price: 980000,
        category: "رویدادها",
        emoji: "🚀",
        accent: "teal",
        duration: 240,
        bookable: true,
        featured: false,
        active: true,
      },
      {
        name: "تی‌شرت Clubinex",
        tagline: "پوشاک رسمی باشگاه، کیفیت بالا",
        description:
          "تی‌شرت نخی درجه‌یک با لوگوی Clubinex. سایزها از S تا XXL. سفارش آنلاین و تحویل در محل باشگاه یا ارسال به سراسر کشور.",
        price: 390000,
        category: "محصولات",
        emoji: "👕",
        accent: "ink",
        duration: undefined,
        bookable: false,
        featured: false,
        active: true,
      },
      {
        name: "کارت هدیه ۵۰۰ هزار تومانی",
        tagline: "هدیه‌ای که هر عضوی دوست دارد",
        description:
          "کارت هدیه قابل استفاده برای هر محصول، جلسه یا رویداد باشگاه. اعتبار یک‌ساله دارد و به نام هر کسی که دوست دارید صادر می‌شود.",
        price: 500000,
        category: "محصولات",
        emoji: "🎁",
        accent: "rose",
        duration: undefined,
        bookable: false,
        featured: false,
        active: true,
      },
    ];

    for (const p of samples) {
      await ctx.db.insert("products", { ...p, createdAt: now, updatedAt: now });
    }
    return true;
  },
});
