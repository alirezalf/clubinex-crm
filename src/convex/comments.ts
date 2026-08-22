/**
 * ماژول comments.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";

/** Comments for a post, oldest first. */
export const listByPost = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, { postId }) => {
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post", (q) => q.eq("postId", postId))
      .order("asc")
      .collect();

    const authorIds = Array.from(new Set(comments.map((c) => c.authorId)));
    const authors = new Map<string, string>();
    for (const id of authorIds) {
      const u = await ctx.db.get(id);
      authors.set(id, u?.name || u?.email || "عضو Clubinex");
    }

    return comments.map((c) => ({
      ...c,
      authorName: c.authorName || authors.get(c.authorId) || "عضو Clubinex",
    }));
  },
});

export const create = mutation({
  args: {
    postId: v.id("posts"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const body = args.body.trim();
    if (!body) throw new Error("Comment cannot be empty");

    const post = await ctx.db.get(args.postId);
    if (!post) throw new Error("Post not found");

    const authorName = me.name || me.email || "عضو Clubinex";
    return await ctx.db.insert("comments", {
      postId: args.postId,
      authorId: me._id,
      authorName,
      body,
      createdAt: Date.now(),
    });
  },
});

/** Remove a comment: the author or an admin. */
export const remove = mutation({
  args: { id: v.id("comments") },
  handler: async (ctx, { id }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const comment = await ctx.db.get(id);
    if (!comment) throw new Error("Comment not found");

    const admin = await isAdminUser(ctx);
    if (comment.authorId !== me._id && !admin) {
      throw new Error("Not allowed to remove this comment");
    }
    await ctx.db.delete(id);
  },
});
