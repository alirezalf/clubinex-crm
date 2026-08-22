/**
 * ماژول admin.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";

export const isAdmin = query({
  args: {},
  handler: async (ctx) => {
    return await isAdminUser(ctx);
  },
});

/** Promote the current user to admin when no admin exists yet. */
export const becomeAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const admins = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);

    if (admins.length === 0) {
      await ctx.db.patch(me._id, { role: "admin" });
      return true;
    }
    return me.role === "admin";
  },
});

/** Dashboard / admin overview numbers. */
export const stats = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const myBookings = await ctx.db
      .query("bookings")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    const myOrders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    const myPosts = await ctx.db
      .query("posts")
      .withIndex("by_author", (q) => q.eq("authorId", me._id))
      .collect();

    const base = {
      upcomingBookings: myBookings.filter(
        (b) => b.status === "pending" || b.status === "confirmed",
      ).length,
      totalBookings: myBookings.length,
      totalOrders: myOrders.length,
      totalSpent: myOrders
        .filter((o) => o.status === "paid")
        .reduce((sum, o) => sum + o.total, 0),
      totalPosts: myPosts.length,
    };

    if (!(await isAdminUser(ctx))) return base;

    const allBookings = await ctx.db.query("bookings").collect();
    const allOrders = await ctx.db.query("orders").collect();
    const allPosts = await ctx.db.query("posts").collect();
    const allUsers = await ctx.db.query("users").collect();
    const allContacts = await ctx.db.query("contacts").collect();

    return {
      ...base,
      admin: {
        members: allUsers.filter((u) => !u.isAnonymous).length,
        bookings: allBookings.length,
        pendingBookings: allBookings.filter((b) => b.status === "pending")
          .length,
        orders: allOrders.length,
        revenue: allOrders
          .filter((o) => o.status === "paid")
          .reduce((sum, o) => sum + o.total, 0),
        posts: allPosts.length,
        contacts: allContacts.length,
      },
    };
  },
});
