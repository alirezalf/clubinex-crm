import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdminUser, isoToJalali } from "./helpers";

export const listJobs = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db.query("notificationJobs").order("desc").collect();
  },
});

export const cancelJob = mutation({
  args: { jobId: v.id("notificationJobs") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    const job = await ctx.db.get(args.jobId);
    if (job && (job.status === "pending" || job.status === "processing")) {
      await ctx.db.patch(args.jobId, { status: "cancelled", updatedAt: Date.now() });
    }
  },
});

export const retryJob = mutation({
  args: { jobId: v.id("notificationJobs") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    const job = await ctx.db.get(args.jobId);
    if (job && (job.status === "failed" || job.status === "cancelled")) {
      await ctx.db.patch(args.jobId, { status: "pending", updatedAt: Date.now() });
      await ctx.scheduler.runAfter(0, internal.inAppNotifications.processJob, { jobId: args.jobId });
    }
  },
});

export const createBulkJob = mutation({
  args: {
    type: v.string(),
    targetType: v.string(),
    targetRoles: v.optional(v.array(v.string())),
    targetUserIds: v.optional(v.array(v.id("users"))),
    title: v.string(),
    body: v.string(),
    link: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    let totalCount = 0;
    if (args.targetType === "all") {
      const users = await ctx.db.query("users").collect();
      totalCount = users.length;
    } else if (args.targetType === "role" && args.targetRoles) {
      const users = await ctx.db.query("users").collect();
      totalCount = users.filter((u) => args.targetRoles!.includes(u.role || "member")).length;
    } else if (args.targetType === "custom" && args.targetUserIds) {
      totalCount = args.targetUserIds.length;
    }

    if (totalCount === 0) throw new Error("No users found for this target");

    const jobId = await ctx.db.insert("notificationJobs", {
      status: "pending",
      type: args.type,
      targetType: args.targetType,
      targetRoles: args.targetRoles,
      targetUserIds: args.targetUserIds,
      title: args.title,
      body: args.body,
      link: args.link,
      totalCount,
      processedCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Schedule processing
    await ctx.scheduler.runAfter(0, internal.inAppNotifications.processJob, { jobId });
    return jobId;
  },
});

export const processJob = internalMutation({
  args: { jobId: v.id("notificationJobs") },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job || (job.status !== "pending" && job.status !== "processing")) return;

    await ctx.db.patch(job._id, { status: "processing", updatedAt: Date.now() });

    try {
      const batchSize = 50;
      let usersToProcess: any[] = [];

      if (job.targetType === "all") {
        usersToProcess = await ctx.db.query("users").collect();
      } else if (job.targetType === "role" && job.targetRoles) {
        const users = await ctx.db.query("users").collect();
        usersToProcess = users.filter((u) => job.targetRoles!.includes(u.role || "member"));
      } else if (job.targetType === "custom" && job.targetUserIds) {
        for (const uid of job.targetUserIds) {
          const u = await ctx.db.get(uid);
          if (u) usersToProcess.push(u);
        }
      }

      // Slice the remaining users
      const remainingUsers = usersToProcess.slice(job.processedCount);
      const batch = remainingUsers.slice(0, batchSize);

      for (const u of batch) {
        if (job.type === "in-app") {
          await ctx.db.insert("inAppNotifications", {
            userId: u._id,
            title: job.title,
            body: job.body,
            link: job.link,
            type: "system",
            isRead: false,
            createdAt: Date.now(),
          });
        } else if (job.type === "sms" && u.phone) {
          await ctx.scheduler.runAfter(0, api.notifications.sendSms, {
            to: u.phone,
            text: job.body,
          });
        } else if (job.type === "email" && u.email) {
          await ctx.scheduler.runAfter(0, api.notifications.sendEmail, {
            to: u.email,
            subject: job.title,
            html: job.body,
          });
        }
      }

      const newProcessedCount = job.processedCount + batch.length;
      
      if (newProcessedCount >= usersToProcess.length) {
        await ctx.db.patch(job._id, { 
          status: "completed", 
          processedCount: newProcessedCount,
          updatedAt: Date.now() 
        });
      } else {
        await ctx.db.patch(job._id, { 
          processedCount: newProcessedCount,
          updatedAt: Date.now() 
        });
        // Schedule next batch
        await ctx.scheduler.runAfter(0, internal.inAppNotifications.processJob, { jobId: job._id });
      }

    } catch (e) {
      console.error("Job failed:", e);
      await ctx.db.patch(job._id, { status: "failed", updatedAt: Date.now() });
    }
  },
});

/**
 * Daily cron target: fire the `birthday` notification rule for every user
 * whose Jalali birthday (stored as "MM-DD") matches today.
 */
export const fireBirthdays = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const { jm, jd } = isoToJalali(iso);
    const today = `${String(jm).padStart(2, "0")}-${String(jd).padStart(2, "0")}`;

    const users = await ctx.db.query("users").collect();
    let fired = 0;
    for (const u of users) {
      if (u.birthday === today) {
        await ctx.runMutation(internal.inAppNotifications.triggerEvent, {
          event: "birthday",
          userId: u._id,
        });
        fired += 1;
      }
    }
    return { checked: users.length, fired };
  },
});

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    
    const q = ctx.db
      .query("inAppNotifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc");
      
    if (args.limit) {
      return await q.take(args.limit);
    }
    return await q.collect();
  },
});

export const listRules = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db.query("notificationRules").collect();
  },
});

export const updateRule = mutation({
  args: { 
    id: v.id("notificationRules"), 
    isActive: v.boolean(),
    channels: v.object({
      inApp: v.boolean(),
      sms: v.boolean(),
      email: v.boolean(),
    }),
    templateTitle: v.string(),
    templateBody: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.patch(args.id, {
      isActive: args.isActive,
      channels: args.channels,
      templateTitle: args.templateTitle,
      templateBody: args.templateBody,
      updatedAt: Date.now(),
    });
  },
});

export const seedRules = mutation({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return;
    const existing = await ctx.db.query("notificationRules").collect();
    if (existing.length > 0) return;

    const defaultRules = [
      {
        event: "user_signup",
        isActive: true,
        channels: { inApp: true, sms: false, email: false },
        templateTitle: "خوش آمدید!",
        templateBody: "به کلابینکس خوش آمدید. از حضور شما خوشحالیم.",
      },
      {
        event: "birthday",
        isActive: false,
        channels: { inApp: true, sms: true, email: false },
        templateTitle: "تولدت مبارک!",
        templateBody: "تولد شما را صمیمانه تبریک می‌گوییم. به همین مناسبت یک هدیه برای شما در نظر گرفته‌ایم.",
      },
      {
        event: "ticket_update",
        isActive: true,
        channels: { inApp: true, sms: false, email: true },
        templateTitle: "بروزرسانی تیکت",
        templateBody: "تیکت شما با موفقیت پاسخ داده شد.",
      },
      {
        event: "order_status",
        isActive: true,
        channels: { inApp: true, sms: true, email: false },
        templateTitle: "تغییر وضعیت سفارش",
        templateBody: "سفارش شما در مرحله جدیدی قرار گرفت.",
      },
    ];

    for (const r of defaultRules) {
      await ctx.db.insert("notificationRules", {
        ...r,
        updatedAt: Date.now(),
      });
    }
  },
});

export const triggerEvent = internalMutation({
  args: {
    event: v.string(),
    userId: v.id("users"),
    dynamicData: v.optional(v.any()), // e.g. { orderId: "123", ticketSubject: "Support" }
  },
  returns: v.boolean(), // true when an active rule fired (lets callers fall back)
  handler: async (ctx, args) => {
    const rule = await ctx.db
      .query("notificationRules")
      .withIndex("by_event", (q) => q.eq("event", args.event))
      .first();

    if (!rule || !rule.isActive) return false; // Event not configured or disabled

    let title = rule.templateTitle;
    let body = rule.templateBody;

    // Simple template string replacement (e.g. {{orderId}})
    if (args.dynamicData) {
      for (const [key, value] of Object.entries(args.dynamicData)) {
        title = title.replace(new RegExp(`{{${key}}}`, "g"), String(value));
        body = body.replace(new RegExp(`{{${key}}}`, "g"), String(value));
      }
    }

    if (rule.channels.inApp) {
      await ctx.db.insert("inAppNotifications", {
        userId: args.userId,
        title,
        body,
        type: args.event,
        isRead: false,
        createdAt: Date.now(),
      });
    }

    const user = await ctx.db.get(args.userId);
    if (user) {
      if (rule.channels.sms && user.phone) {
        await ctx.scheduler.runAfter(0, api.notifications.sendSms, {
          to: user.phone,
          text: body,
        });
      }
      if (rule.channels.email && user.email) {
        await ctx.scheduler.runAfter(0, api.notifications.sendEmail, {
          to: user.email,
          subject: title,
          html: body,
        });
      }
    }
    return true;
  },
});

export const getUnreadCount = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return 0;
    
    const unread = await ctx.db
      .query("inAppNotifications")
      .withIndex("by_user_unread", (q) => q.eq("userId", userId).eq("isRead", false))
      .collect();
      
    return unread.length;
  },
});

export const markAsRead = mutation({
  args: { id: v.optional(v.id("inAppNotifications")) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    
    if (args.id) {
      const notif = await ctx.db.get(args.id);
      if (notif && notif.userId === userId) {
        await ctx.db.patch(args.id, { isRead: true });
      }
    } else {
      // Mark all as read
      const unread = await ctx.db
        .query("inAppNotifications")
        .withIndex("by_user_unread", (q) => q.eq("userId", userId).eq("isRead", false))
        .collect();
        
      for (const notif of unread) {
        await ctx.db.patch(notif._id, { isRead: true });
      }
    }
  },
});

export const remove = mutation({
  args: { id: v.optional(v.id("inAppNotifications")) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    
    if (args.id) {
      const notif = await ctx.db.get(args.id);
      if (notif && notif.userId === userId) {
        await ctx.db.delete(args.id);
      }
    } else {
      // Delete all
      const all = await ctx.db
        .query("inAppNotifications")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
        
      for (const notif of all) {
        await ctx.db.delete(notif._id);
      }
    }
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    title: v.string(),
    body: v.string(),
    type: v.optional(v.string()),
    link: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Only admins may notify arbitrary users; a member may only create a
    // notification for themselves (their own user id).
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    const me = await ctx.db.get(userId);
    const isAdmin = me?.role === "admin";
    if (!isAdmin && userId !== args.userId) {
      throw new Error("Unauthorized");
    }

    await ctx.db.insert("inAppNotifications", {
      ...args,
      isRead: false,
      createdAt: Date.now(),
    });
  },
});

export const seedDummyNotifications = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;

    // Check if user already has notifications
    const existing = await ctx.db
      .query("inAppNotifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existing) return; // Only seed if empty

    // Gather some data for this user to make it realistic
    const tickets = await ctx.db.query("tickets").withIndex("by_user", (q) => q.eq("userId", userId)).take(1);
    const orders = await ctx.db.query("orders").withIndex("by_user", (q) => q.eq("userId", userId)).take(1);
    
    // Add welcome notification
    await ctx.db.insert("inAppNotifications", {
      userId,
      title: "به کلابینکس خوش آمدید",
      body: "حساب کاربری شما با موفقیت ایجاد شد. از این پس اعلان‌های مهم سیستم را از اینجا دریافت خواهید کرد.",
      type: "system",
      link: "/dashboard",
      isRead: false,
      createdAt: Date.now() - 86400000 * 2, // 2 days ago
    });

    if (tickets.length > 0) {
      await ctx.db.insert("inAppNotifications", {
        userId,
        title: "بروزرسانی تیکت پشتیبانی",
        body: `تیکت پشتیبانی شما با عنوان "${tickets[0].subject}" پاسخ داده شد.`,
        type: "ticket",
        link: `/tickets/${tickets[0]._id}`,
        isRead: false,
        createdAt: Date.now() - 3600000 * 5, // 5 hours ago
      });
    } else {
      await ctx.db.insert("inAppNotifications", {
        userId,
        title: "سیستم پشتیبانی فعال است",
        body: "در صورت بروز هرگونه مشکل یا داشتن سوال، می‌توانید از طریق بخش تیکت‌ها با کارشناسان ما در ارتباط باشید.",
        type: "system",
        link: "/tickets",
        isRead: false,
        createdAt: Date.now() - 3600000 * 5,
      });
    }

    if (orders.length > 0) {
      await ctx.db.insert("inAppNotifications", {
        userId,
        title: "وضعیت سفارش شما",
        body: `سفارش شماره ${orders[0]._id.substring(0,6)} با موفقیت ثبت شد و در حال پردازش است.`,
        type: "marketing",
        link: `/dashboard`,
        isRead: false,
        createdAt: Date.now() - 1800000, // 30 mins ago
      });
    }

    // Add a general marketing/alert notification
    await ctx.db.insert("inAppNotifications", {
      userId,
      title: "جشنواره فروش ویژه پاییزی",
      body: "تا ۵۰٪ تخفیف برای خرید اشتراک‌های یکساله. همین حالا اقدام کنید!",
      type: "marketing",
      link: "/catalog",
      isRead: false,
      createdAt: Date.now() - 7200000, // 2 hours ago
    });
  },
});


