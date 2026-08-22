/**
 * ماژول posts.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";

/** All posts, newest first, with author info attached. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db.query("posts").order("desc").collect();

    const authorIds = Array.from(new Set(posts.map((p) => p.authorId)));
    const authors = new Map<string, string>();
    for (const id of authorIds) {
      const u = await ctx.db.get(id);
      authors.set(id, u?.name || u?.email || "عضو Clubinex");
    }

    return posts.map((p) => ({
      ...p,
      authorName: p.authorName || authors.get(p.authorId) || "عضو Clubinex",
    }));
  },
});

export const get = query({
  args: { id: v.id("posts") },
  handler: async (ctx, { id }) => {
    const post = await ctx.db.get(id);
    if (!post) return null;
    const author = await ctx.db.get(post.authorId);
    return {
      ...post,
      authorName: post.authorName || author?.name || "عضو Clubinex",
    };
  },
});

/** Posts with every comment embedded, newest posts first (all). */
export const listWithComments = query({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db.query("posts").order("desc").collect();
    const comments = await ctx.db.query("comments").order("asc").collect();

    const byPost = new Map<string, (typeof comments)[number][]>();
    for (const c of comments) {
      const arr = byPost.get(c.postId) ?? [];
      arr.push(c);
      byPost.set(c.postId, arr);
    }

    const userIds = new Set<string>();
    for (const p of posts) userIds.add(p.authorId);
    for (const c of comments) userIds.add(c.authorId);
    const names = new Map<string, string>();
    for (const id of userIds) {
      const u = await ctx.db.get(id as Id<"users">);
      names.set(id, u?.name || u?.email || "عضو Clubinex");
    }

    return posts.map((p) => ({
      ...p,
      authorName: p.authorName || names.get(p.authorId) || "عضو Clubinex",
      comments: (byPost.get(p._id) ?? []).map((c) => ({
        ...c,
        authorName: c.authorName || names.get(c.authorId) || "عضو Clubinex",
      })),
    }));
  },
});

/** Paginated posts with comments (newest first). */
export const listWithCommentsPaginated = query({
  args: {
    page: v.number(),
    pageSize: v.number(),
  },
  handler: async (ctx, { page, pageSize }) => {
    const allPosts = await ctx.db.query("posts").order("desc").collect();
    const total = allPosts.length;
    const offset = Math.max(0, page * pageSize);
    const posts = allPosts.slice(offset, offset + pageSize);

    const comments = await ctx.db.query("comments").order("asc").collect();

    const byPost = new Map<string, (typeof comments)[number][]>();
    for (const c of comments) {
      const arr = byPost.get(c.postId) ?? [];
      arr.push(c);
      byPost.set(c.postId, arr);
    }

    const userIds = new Set<string>();
    for (const p of posts) userIds.add(p.authorId);
    for (const c of comments) userIds.add(c.authorId);
    const names = new Map<string, string>();
    for (const id of userIds) {
      const u = await ctx.db.get(id as Id<"users">);
      names.set(id, u?.name || u?.email || "عضو Clubinex");
    }

    return {
      posts: posts.map((p) => ({
        ...p,
        authorName: p.authorName || names.get(p.authorId) || "عضو Clubinex",
        comments: (byPost.get(p._id) ?? []).map((c) => ({
          ...c,
          authorName: c.authorName || names.get(c.authorId) || "عضو Clubinex",
        })),
      })),
      total,
      page,
      pageSize,
    };
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    body: v.string(),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const title = args.title.trim();
    const body = args.body.trim();
    if (!title || !body) throw new Error("Title and body are required");

    const authorName = me.name || me.email || "عضو Clubinex";
    return await ctx.db.insert("posts", {
      authorId: me._id,
      authorName,
      title,
      body,
      image: args.image?.trim() || undefined,
      createdAt: Date.now(),
    });
  },
});

/** Remove a post: the author or an admin. */
export const remove = mutation({
  args: { id: v.id("posts") },
  handler: async (ctx, { id }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Not authenticated");

    const post = await ctx.db.get(id);
    if (!post) throw new Error("Post not found");

    const admin = await isAdminUser(ctx);
    if (post.authorId !== me._id && !admin) {
      throw new Error("Not allowed to remove this post");
    }

    // cascade: remove comments on this post
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post", (q) => q.eq("postId", id))
      .collect();
    for (const c of comments) {
      await ctx.db.delete(c._id);
    }

    await ctx.db.delete(id);
  },
});
