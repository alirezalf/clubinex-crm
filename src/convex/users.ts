/**
 * ماژول users.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import {
  getAuthUserId,
  modifyAccountCredentials,
  retrieveAccount,
} from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

/**
 * Get the current signed in user. Returns null if the user is not signed in.
 * Usage: const signedInUser = await ctx.runQuery(api.authHelpers.currentUser);
 * THIS FUNCTION IS READ-ONLY. DO NOT MODIFY.
 */
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);

    if (user === null) {
      return null;
    }

    return user;
  },
});

/**
 * Use this function internally to get the current user data. Remember to handle the null user case.
 * @param ctx
 * @returns
 */
export const getCurrentUser = async (ctx: QueryCtx) => {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    return null;
  }
  return await ctx.db.get(userId);
};

/* ---- User management (Vtiger: کاربران) ---- */

/** Admin: every user with account stats (orders, bookings). */
export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const users = await ctx.db.query("users").collect();
    const orders = await ctx.db.query("orders").collect();
    const bookings = await ctx.db.query("bookings").collect();
    return users
      .map((u) => ({
        _id: u._id,
        name: u.name ?? null,
        email: u.email ?? null,
        image: u.image ?? null,
        phone: u.phone ?? null,
        nationalCode: u.nationalCode ?? null,
        address: u.address ?? null,
        territoryId: u.territoryId ?? null,
        role: u.role ?? "member",
        isAnonymous: u.isAnonymous ?? false,
        createdAt: u._creationTime,
        orderCount: orders.filter((o) => o.userId === u._id).length,
        bookingCount: bookings.filter((b) => b.userId === u._id).length,
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

/** Admin: change a user's role (customer → representative → manager → admin). */
export const adminCreateUser = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    role: v.union(
      v.literal("admin"),
      v.literal("manager"),
      v.literal("operator"),
      v.literal("representative"),
      v.literal("user"),
      v.literal("member"),
    ),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    // Check if email already exists
    const existing = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();

    if (existing) {
      throw new Error("کاربری با این ایمیل از قبل وجود دارد");
    }

    const newUserId = await ctx.db.insert("users", {
      name: args.name,
      email: args.email,
      phone: args.phone,
      role: args.role as any,
    });

    await logAudit(ctx, {
      action: "user.created",
      entity: "users",
      entityId: newUserId,
      details: `کاربر جدید: ${args.name} با نقش ${args.role}`,
    });

    // Fire the "user_signup" notification rule (welcome message) if configured.
    await ctx.runMutation(internal.inAppNotifications.triggerEvent, {
      event: "user_signup",
      userId: newUserId,
      dynamicData: { name: args.name },
    });

    return newUserId;
  },
});

export const adminUpdateUser = mutation({
  args: {
    id: v.id("users"),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    nationalCode: v.optional(v.string()),
    address: v.optional(v.string()),
    territoryId: v.optional(v.id("territories")),
    birthday: v.optional(v.string()), // شمسی "MM-DD"
    role: v.union(
      v.literal("admin"),
      v.literal("manager"),
      v.literal("operator"),
      v.literal("representative"),
      v.literal("user"),
      v.literal("member"),
    ),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    const { id, ...updates } = args;
    const user = await ctx.db.get(id);
    if (!user) throw new Error("User not found");

    if (updates.email && updates.email !== user.email) {
      const existing = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", updates.email))
        .first();
      if (existing && existing._id !== id) {
        throw new Error("کاربری با این ایمیل از قبل وجود دارد");
      }
    }

    await ctx.db.patch(id, updates);
    await logAudit(ctx, {
      action: "user.updated",
      entity: "users",
      entityId: id,
      details: `پروفایل کاربر به‌روزرسانی شد: ${user.name || "کاربر"}`,
    });
  },
});

export const adminDeleteUser = mutation({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const user = await ctx.db.get(args.id);
    if (!user) throw new Error("User not found");
    if (user.email === "admin@clubinex.com" || user.role === "admin") {
      throw new Error("حذف حساب ادمین اصلی یا مدیر مجاز نیست.");
    }
    await ctx.db.delete(args.id);
    await logAudit(ctx, {
      action: "user.deleted",
      entity: "users",
      entityId: args.id,
      details: `حساب کاربری حذف شد: ${user.email || user.name || "کاربر"}`,
    });
  },
});

export const adminResetPassword = mutation({
  args: {
    id: v.id("users"),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const user = await ctx.db.get(args.id);
    if (!user) throw new Error("User not found");
    if (!user.email) throw new Error("این کاربر ایمیل ثبت‌شده ندارد.");

    if (args.newPassword.length < 8) {
      throw new Error("رمز عبور جدید باید حداقل ۸ کاراکتر باشد");
    }

    const email = user.email;
    const passwordAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", email),
      )
      .unique();

    if (!passwordAccount) {
      throw new Error("این حساب با رمز عبور ساخته نشده است.");
    }

    const authCtx = ctx as unknown as Parameters<
      typeof modifyAccountCredentials
    >[0];
    await modifyAccountCredentials(authCtx, {
      provider: "password",
      account: { id: email, secret: args.newPassword },
    });

    await logAudit(ctx, {
      action: "user.password_reset_by_admin",
      entity: "users",
      entityId: args.id,
      details: "رمز عبور کاربر توسط مدیر بازنشانی شد.",
    });
  },
});

export const setRole = mutation({
  args: {
    id: v.id("users"),
    role: v.union(
      v.literal("admin"),
      v.literal("manager"),
      v.literal("operator"),
      v.literal("representative"),
      v.literal("user"),
      v.literal("member"),
    ),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");
    const user = await ctx.db.get(args.id);
    if (!user) throw new Error("User not found");
    await ctx.db.patch(args.id, { role: args.role });
    await logAudit(ctx, {
      action: "user.role_changed",
      entity: "users",
      entityId: args.id,
      details: `${user.email || user.name || "کاربر"} → ${args.role}`,
    });
  },
});

/**
 * Change the signed-in user's own password (email + password accounts).
 * Verifies the current password, then re-hashes and stores the new one via
 * Convex Auth's Password provider.
 */
export const changePassword = mutation({
  args: {
    currentPassword: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getMe(ctx);
    if (!user) throw new Error("ابتدا وارد حساب شوید");
    if (!user.email) {
      throw new Error("این حساب با ایمیل و رمز عبور ساخته نشده است");
    }
    if (!args.newPassword || args.newPassword.length < 8) {
      throw new Error("رمز عبور جدید باید حداقل ۸ کاراکتر باشد");
    }

    const email = user.email; // narrowed to `string` by the guard above
    const passwordAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", email),
      )
      .unique();
    if (!passwordAccount) {
      throw new Error(
        "این حساب رمز عبوری ندارد (با کد یکبارمصرف یا مهمان ساخته شده است)",
      );
    }

    // The auth helpers internally call the `auth:store` mutation, so they
    // accept any ctx that has `runMutation` (mutations included).
    const authCtx = ctx as unknown as Parameters<typeof retrieveAccount>[0];

    try {
      await retrieveAccount(authCtx, {
        provider: "password",
        account: { id: email, secret: args.currentPassword },
      });
    } catch {
      throw new Error("رمز عبور فعلی نادرست است");
    }

    await modifyAccountCredentials(authCtx, {
      provider: "password",
      account: { id: email, secret: args.newPassword },
    });

    await logAudit(ctx, {
      action: "user.password_changed",
      entity: "users",
      entityId: user._id,
      details: "رمز عبور حساب تغییر کرد",
    });
  },
});

/**
 * Update the signed-in user's own profile (self-service). Only the account
 * holder can change these fields; role/email are managed by admins.
 */
export const updateOwnProfile = mutation({
  args: {
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    nationalCode: v.optional(v.string()),
    address: v.optional(v.string()),
    birthday: v.optional(v.string()), // شمسی "MM-DD"
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getMe(ctx);
    if (!user) throw new Error("ابتدا وارد حساب شوید");

    const patch: Record<string, string> = {};
    if (args.name !== undefined) patch.name = args.name.trim();
    if (args.phone !== undefined) patch.phone = args.phone.trim();
    if (args.nationalCode !== undefined)
      patch.nationalCode = args.nationalCode.trim();
    if (args.address !== undefined) patch.address = args.address.trim();
    if (args.birthday !== undefined) patch.birthday = args.birthday.trim();
    if (args.image !== undefined) patch.image = args.image.trim();

    await ctx.db.patch(user._id, patch);
    await logAudit(ctx, {
      action: "user.profile_updated",
      entity: "users",
      entityId: user._id,
      details: "کاربر پروفایل خود را به‌روزرسانی کرد",
    });
  },
});

/**
 * Get a fresh upload URL for the signed-in user's avatar image.
 * Client uploads the file with `fetch(uploadUrl, { method: "POST", body })`
 * and receives `{ storageId }`, then calls `setProfileImage`.
 */
export const generateAvatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getMe(ctx);
    if (!user) throw new Error("ابتدا وارد حساب شوید");
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Store the uploaded avatar for the signed-in user. The storage URL is
 * resolved server-side and persisted on the user document.
 */
export const setProfileImage = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const user = await getMe(ctx);
    if (!user) throw new Error("ابتدا وارد حساب شوید");
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new Error("فایل یافت نشد؛ دوباره تلاش کنید");
    await ctx.db.patch(user._id, { image: url });
    await logAudit(ctx, {
      action: "user.avatar_updated",
      entity: "users",
      entityId: user._id,
      details: "کاربر تصویر پروفایل خود را به‌روزرسانی کرد",
    });
  },
});

/**
 * Full records of one member (Vtiger-style record detail): the account,
 * stats, and a merged timeline of orders, bookings, tickets, messages and
 * audit events — so support can open a caller's full history in one screen.
 */
export const userProfile = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    if (!(await isAdminUser(ctx))) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const bookings = await ctx.db
      .query("bookings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const tickets = await ctx.db
      .query("tickets")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const messages = await ctx.db
      .query("messages")
      .filter((q) =>
        q.or(
          q.eq(q.field("senderId"), userId),
          q.eq(q.field("recipientId"), userId),
        ),
      )
      .collect();
    const audit = await ctx.db
      .query("auditLogs")
      .filter((q) => q.eq(q.field("actorId"), userId))
      .collect();

    const totalSpent = orders
      .filter((o) => o.status === "paid")
      .reduce((s, o) => s + o.total, 0);

    const timeline: {
      type: "order" | "booking" | "ticket" | "message" | "audit";
      label: string;
      detail: string;
      at: number;
    }[] = [];
    for (const o of orders) {
      timeline.push({
        type: "order",
        label: `سفارش: ${o.productName} × ${o.quantity}`,
        detail: `${o.total.toLocaleString("fa-IR")} تومان — ${
          o.status === "paid"
            ? "پرداخت‌شده"
            : o.status === "pending"
              ? "در انتظار"
              : "لغو شده"
        }`,
        at: o.createdAt,
      });
    }
    for (const b of bookings) {
      timeline.push({
        type: "booking",
        label: `رزرو: ${b.productName}`,
        detail: `${b.dateJalali} — ${b.timeSlot} — ${
          b.status === "confirmed"
            ? "تأییدشده"
            : b.status === "pending"
              ? "در انتظار"
              : b.status === "completed"
                ? "انجام‌شده"
                : "لغو شده"
        }`,
        at: b.createdAt,
      });
    }
    for (const t of tickets) {
      timeline.push({
        type: "ticket",
        label: `تیکت: ${t.subject}`,
        detail: `اولویت ${t.priority} — وضعیت ${t.status}`,
        at: t.createdAt,
      });
    }
    for (const m of messages) {
      const sent = m.senderId === userId;
      timeline.push({
        type: "message",
        label: sent ? "پیام ارسالی" : "پیام دریافتی",
        detail: m.body.slice(0, 120),
        at: m.createdAt,
      });
    }
    for (const a of audit) {
      timeline.push({
        type: "audit",
        label: a.action,
        detail: a.details ?? "",
        at: a.createdAt,
      });
    }
    timeline.sort((x, y) => y.at - x.at);

    return {
      user: {
        _id: user._id,
        name: user.name ?? null,
        email: user.email ?? null,
        phone: user.phone ?? null,
        nationalCode: user.nationalCode ?? null,
        address: user.address ?? null,
        territoryId: user.territoryId ?? null,
        role: user.role ?? "member",
        isAnonymous: user.isAnonymous ?? false,
        createdAt: user._creationTime,
      },
      stats: {
        orderCount: orders.length,
        bookingCount: bookings.length,
        ticketCount: tickets.length,
        totalSpent,
      },
      timeline,
    };
  },
});
