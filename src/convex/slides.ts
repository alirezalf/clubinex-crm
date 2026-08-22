/**
 * ماژول slides.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isAdminUser } from "./helpers";
import { logAudit } from "./security";

/** Public: active hero slides, ordered for the landing full-screen slider. */
export const heroSlides = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("heroSlides")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
    return rows.sort((a, b) => a.order - b.order);
  },
});

/** Public: active testimonials, ordered for the landing small slider. */
export const testimonials = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("testimonials")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
    return rows.sort((a, b) => a.order - b.order);
  },
});

/** Admin: all hero slides (including inactive). */
export const listHeroSlides = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    const rows = await ctx.db.query("heroSlides").collect();
    return rows.sort((a, b) => a.order - b.order);
  },
});

/** Admin: all testimonials (including inactive). */
export const listTestimonials = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    const rows = await ctx.db.query("testimonials").collect();
    return rows.sort((a, b) => a.order - b.order);
  },
});

/** Admin: create or update a hero slide. */
export const saveHeroSlide = mutation({
  args: {
    id: v.optional(v.id("heroSlides")),
    title: v.string(),
    subtitle: v.optional(v.string()),
    image: v.optional(v.string()),
    emoji: v.optional(v.string()),
    accent: v.optional(v.string()),
    font: v.optional(v.string()),
    effect: v.optional(v.string()),
    ctaText: v.optional(v.string()),
    ctaLink: v.optional(v.string()),
    secondaryText: v.optional(v.string()),
    secondaryLink: v.optional(v.string()),
    active: v.boolean(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const { id, ...fields } = args;
    const now = Date.now();

    if (id) {
      await ctx.db.patch(id, { ...fields, updatedAt: now });
      await logAudit(ctx, {
        action: "slides.hero_updated",
        entity: "heroSlides",
        entityId: id,
        details: fields.title,
      });
      return id;
    }

    const newId = await ctx.db.insert("heroSlides", {
      ...fields,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "slides.hero_created",
      entity: "heroSlides",
      entityId: newId,
      details: fields.title,
    });
    return newId;
  },
});

/** Admin: delete a hero slide. */
export const removeHeroSlide = mutation({
  args: { id: v.id("heroSlides") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    await ctx.db.delete(args.id);
    await logAudit(ctx, {
      action: "slides.hero_deleted",
      entity: "heroSlides",
      entityId: args.id,
    });
  },
});

/** Admin: create or update a testimonial. */
export const saveTestimonial = mutation({
  args: {
    id: v.optional(v.id("testimonials")),
    quote: v.string(),
    author: v.string(),
    role: v.optional(v.string()),
    rating: v.optional(v.number()),
    emoji: v.optional(v.string()),
    accent: v.optional(v.string()),
    active: v.boolean(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const { id, ...fields } = args;
    const now = Date.now();

    if (id) {
      await ctx.db.patch(id, { ...fields, updatedAt: now });
      await logAudit(ctx, {
        action: "slides.testimonial_updated",
        entity: "testimonials",
        entityId: id,
        details: fields.author,
      });
      return id;
    }

    const newId = await ctx.db.insert("testimonials", {
      ...fields,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "slides.testimonial_created",
      entity: "testimonials",
      entityId: newId,
      details: fields.author,
    });
    return newId;
  },
});

/** Admin: delete a testimonial. */
export const removeTestimonial = mutation({
  args: { id: v.id("testimonials") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    await ctx.db.delete(args.id);
    await logAudit(ctx, {
      action: "slides.testimonial_deleted",
      entity: "testimonials",
      entityId: args.id,
    });
  },
});

/**
 * Seed default slides + testimonials when empty (idempotent). Called on boot
 * so a fresh project has a beautiful hero out of the box.
 */
export const seedSlides = mutation({
  args: {},
  handler: async (ctx) => {
    const slides = await ctx.db.query("heroSlides").collect();
    let seededSlides = 0;
    if (slides.length === 0) {
      const now = Date.now();
      const defaults = [
        {
          title: "همه ارتباطات باشگاه شما، در یک سامانه",
          subtitle:
            "Clubinex تمام چیزی است که مشتری‌های شما نیاز دارند: کاتالوگ، رزرو جلسه، خرید، انجمن، داشبورد شخصی و پشتیبانی زنده — همه با تقویم شمسی و رابط فارسی.",
          emoji: "🏛️",
          accent: "indigo",
          effect: "fade",
          ctaText: "شروع رایگان",
          ctaLink: "/auth?returnTo=/dashboard",
          secondaryText: "مشاهده کاتالوگ",
          secondaryLink: "/catalog",
        },
        {
          title: "قدرت یک CRM کامل، به‌علاوه باشگاه مشتریان",
          subtitle:
            "از سرنخ و فرصت فروش تا فاکتور، تیکت، کمپین و گزارش — همان قدرت Vtiger، با تجربه‌ای که مشتری‌های شما واقعاً دوست دارند.",
          emoji: "📈",
          accent: "violet",
          effect: "slide",
          ctaText: "آشنایی با امکانات",
          ctaLink: "/auth?returnTo=/dashboard",
          secondaryText: "ورود به انجمن",
          secondaryLink: "/community",
        },
        {
          title: "رزرو شمسی، پرداخت آنلاین و چت زنده",
          subtitle:
            "مشتری‌ها جلسه رزرو می‌کنند، آنلاین پرداخت می‌کنند و قبل از ورود هم با پشتیبانی زنده گفتگو می‌کنند — همه به زبان فارسی.",
          emoji: "🗓️",
          accent: "teal",
          effect: "zoom",
          ctaText: "شروع کنید",
          ctaLink: "/auth?returnTo=/dashboard",
          secondaryText: "ورود به انجمن",
          secondaryLink: "/community",
        },
      ];
      for (let i = 0; i < defaults.length; i++) {
        await ctx.db.insert("heroSlides", {
          ...defaults[i],
          active: true,
          order: i,
          createdAt: now,
          updatedAt: now,
        });
        seededSlides += 1;
      }
    }

    const testimonials = await ctx.db.query("testimonials").collect();
    let seededTestimonials = 0;
    if (testimonials.length === 0) {
      const now = Date.now();
      const defaults = [
        {
          quote:
            "همه فرآیندهای باشگاه — از رزرو تا پرداخت و پشتیبانی — یک‌جا جمع شد. دیگر هیچ مشتری‌ای بین بخش‌ها گم نمی‌شود.",
          author: "مدیر باشگاه",
          role: "ورزشی",
          rating: 5,
          emoji: "🏆",
          accent: "indigo",
        },
        {
          quote:
            "چت زنده قبل از ورود، همان چیزی بود که تیم پشتیبانی کم داشت. مشتری بدون ثبت‌نام سوالش را می‌پرسد و ما همان‌جا جواب می‌دهیم.",
          author: "کارشناس پشتیبانی",
          role: "خدمات",
          rating: 5,
          emoji: "🎧",
          accent: "sky",
        },
        {
          quote:
            "گزارش‌های فروش و قیف فرصت، دید ۳۶۰ درجه به من داد. حالا دقیق می‌دانم کجای فروش را باید تقویت کنم.",
          author: "مدیر فروش",
          role: "بازاریابی",
          rating: 4,
          emoji: "📊",
          accent: "violet",
        },
      ];
      for (let i = 0; i < defaults.length; i++) {
        await ctx.db.insert("testimonials", {
          ...defaults[i],
          active: true,
          order: i,
          createdAt: now,
          updatedAt: now,
        });
        seededTestimonials += 1;
      }
    }
    return { slides: seededSlides, testimonials: seededTestimonials };
  },
});
