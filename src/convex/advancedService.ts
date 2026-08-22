import { v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdminUser } from "./helpers";

// --- Knowledge Base ---
export const getArticles = query({
  args: { adminView: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    if (args.adminView) {
      if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
      const articles = await ctx.db
        .query("knowledgeBase")
        .order("desc")
        .collect();
      return Promise.all(
        articles.map(async (a) => {
          const author = a.authorId ? await ctx.db.get(a.authorId) : null;
          return {
            ...a,
            authorName: author?.name || "مدیر سیستم",
          };
        }),
      );
    } else {
      const articles = await ctx.db
        .query("knowledgeBase")
        .withIndex("by_published", (q) => q.eq("isPublished", true))
        .order("desc")
        .collect();
      return Promise.all(
        articles.map(async (a) => {
          const author = a.authorId ? await ctx.db.get(a.authorId) : null;
          return {
            ...a,
            authorName: author?.name || "مدیر سیستم",
          };
        }),
      );
    }
  },
});

export const getArticleBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const article = await ctx.db
      .query("knowledgeBase")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!article || !article.isPublished) return null;
    return article;
  },
});

export const incrementView = mutation({
  args: { id: v.id("knowledgeBase") },
  handler: async (ctx, args) => {
    const article = await ctx.db.get(args.id);
    if (article) {
      await ctx.db.patch(args.id, { views: article.views + 1 });
    }
  },
});

export const saveArticle = mutation({
  args: {
    id: v.optional(v.id("knowledgeBase")),
    title: v.string(),
    slug: v.string(),
    content: v.string(),
    category: v.string(),
    isPublished: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId || !(await isAdminUser(ctx))) throw new Error("Unauthorized");

    if (args.id) {
      await ctx.db.patch(args.id, {
        title: args.title,
        slug: args.slug,
        content: args.content,
        category: args.category,
        isPublished: args.isPublished,
        updatedAt: Date.now(),
      });
      return args.id;
    } else {
      return await ctx.db.insert("knowledgeBase", {
        title: args.title,
        slug: args.slug,
        content: args.content,
        category: args.category,
        authorId: userId,
        isPublished: args.isPublished,
        views: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const deleteArticle = mutation({
  args: { id: v.id("knowledgeBase") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

// --- SLA Policies ---
export const getPolicies = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    return await ctx.db.query("slaPolicies").order("desc").collect();
  },
});

export const savePolicy = mutation({
  args: {
    id: v.optional(v.id("slaPolicies")),
    name: v.string(),
    department: v.string(),
    priority: v.string(),
    resolveWithinHours: v.number(),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    if (args.id) {
      await ctx.db.patch(args.id, {
        name: args.name,
        department: args.department,
        priority: args.priority,
        resolveWithinHours: args.resolveWithinHours,
        active: args.active,
        updatedAt: Date.now(),
      });
      return args.id;
    } else {
      return await ctx.db.insert("slaPolicies", {
        name: args.name,
        department: args.department,
        priority: args.priority,
        resolveWithinHours: args.resolveWithinHours,
        active: args.active,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const deletePolicy = mutation({
  args: { id: v.id("slaPolicies") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

/**
 * Internal: compute and store the SLA deadline for a ticket.
 * No admin check — called automatically when a member creates a ticket.
 */
export const applySlaToTicket = internalMutation({
  args: { ticketId: v.id("tickets") },
  handler: async (ctx, args) => {
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");

    if (ticket.status === "resolved" || ticket.status === "closed") {
      return; // Already resolved, don't update SLA as breached
    }

    const policies = await ctx.db
      .query("slaPolicies")
      .filter((q) => q.eq(q.field("active"), true))
      .collect();

    // Find matching policy (most specific first, then 'all')
    let matchedPolicy = policies.find(
      (p) =>
        p.department === ticket.department && p.priority === ticket.priority,
    );
    if (!matchedPolicy)
      matchedPolicy = policies.find(
        (p) => p.department === "all" && p.priority === ticket.priority,
      );
    if (!matchedPolicy)
      matchedPolicy = policies.find(
        (p) => p.department === ticket.department && p.priority === "all",
      );
    if (!matchedPolicy)
      matchedPolicy = policies.find(
        (p) => p.department === "all" && p.priority === "all",
      );

    if (matchedPolicy) {
      const ms = matchedPolicy.resolveWithinHours * 60 * 60 * 1000;
      const deadline = ticket.createdAt + ms;
      const isBreached = Date.now() > deadline;

      await ctx.db.patch(ticket._id, {
        slaDeadline: deadline,
        slaBreached: isBreached,
      });
    }
  },
});

/** Public: admin can (re)calculate SLA for a ticket manually. */
export const calculateTicketSLA = mutation({
  args: { ticketId: v.id("tickets") },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.runMutation(internal.advancedService.applySlaToTicket, {
      ticketId: args.ticketId,
    });
  },
});
