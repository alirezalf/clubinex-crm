import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

// ---- PROJECTS ----

export const listProjects = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return [];

    // Admins see all, others see their own (or we could add team access later)
    if (await isAdminUser(ctx)) {
      return await ctx.db.query("projects").order("desc").collect();
    } else {
      return await ctx.db
        .query("projects")
        .withIndex("by_owner", (q) => q.eq("ownerId", me._id))
        .order("desc")
        .collect();
    }
  },
});

export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    return await ctx.db.get(projectId);
  },
});

export const createProject = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    status: v.union(
      v.literal("planning"),
      v.literal("active"),
      v.literal("on_hold"),
      v.literal("completed"),
    ),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");

    const now = Date.now();
    const id = await ctx.db.insert("projects", {
      name: args.name,
      description: args.description,
      status: args.status,
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });

    await logAudit(ctx, {
      action: "project.created",
      entity: "projects",
      entityId: id,
      details: args.name,
    });

    return id;
  },
});

// ---- PROJECT TASKS ----

export const listTasks = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, { projectId }) => {
    return await ctx.db
      .query("projectTasks")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .collect();
  },
});

export const createTask = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    status: v.string(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");

    const now = Date.now();
    return await ctx.db.insert("projectTasks", {
      projectId: args.projectId,
      title: args.title,
      status: args.status,
      order: args.order,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateTaskStatus = mutation({
  args: {
    taskId: v.id("projectTasks"),
    status: v.string(),
    order: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.taskId, {
      status: args.status,
      order: args.order,
      updatedAt: Date.now(),
    });
  },
});

// ---- DOCUMENTS ----

export const listDocuments = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return [];

    if (await isAdminUser(ctx)) {
      return await ctx.db.query("documents").order("desc").collect();
    } else {
      return await ctx.db
        .query("documents")
        .withIndex("by_uploadedBy", (q) => q.eq("uploadedBy", me._id))
        .order("desc")
        .collect();
    }
  },
});

export const uploadDocument = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("pending_signature"),
      v.literal("signed"),
      v.literal("archived"),
    ),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");

    const now = Date.now();
    return await ctx.db.insert("documents", {
      title: args.title,
      description: args.description,
      status: args.status,
      uploadedBy: me._id,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const deleteDocument = mutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.documentId);
  },
});
