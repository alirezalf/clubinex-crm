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

/**
 * Convert a sales opportunity (pipeline) into a project (Kanban). Links the
 * project to the potential and its account; idempotent — converting the same
 * opportunity twice returns the existing project.
 */
export const convertPotentialToProject = mutation({
  args: { potentialId: v.id("potentials") },
  handler: async (ctx, { potentialId }) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");

    const potential = await ctx.db.get(potentialId);
    if (!potential) throw new Error("Opportunity not found");

    // Idempotent: reuse an existing project for this opportunity.
    const existing = (await ctx.db.query("projects").collect()).find(
      (p) => p.potentialId === potentialId,
    );
    if (existing) return existing._id;

    const now = Date.now();
    const id = await ctx.db.insert("projects", {
      name: potential.name,
      description:
        potential.notes ||
        `تبدیل‌شده از فرصت فروش «${potential.name}» (${potential.amount} تومان)`,
      status: "planning",
      potentialId: potential._id,
      accountId: potential.accountId,
      startDate: now,
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });

    await logAudit(ctx, {
      action: "project.from_potential",
      entity: "projects",
      entityId: id,
      details: potential.name,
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

// ---- TIME TRACKING ----

/** My time entries, newest first, with the linked task title. */
export const listTimeEntries = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return [];

    const entries = await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .order("desc")
      .collect();

    const taskIds = [...new Set(entries.map((e) => e.taskId).filter(Boolean))] as string[];
    const titles = new Map<string, string>();
    for (const id of taskIds) {
      const task = await ctx.db.get(id as never);
      if (task) titles.set(id, (task as { title?: string }).title ?? "—");
    }

    return entries.map((e) => ({
      ...e,
      taskTitle: e.taskId ? (titles.get(e.taskId as string) ?? null) : null,
    }));
  },
});

/** Start a timer on a task (or a free entry with a description). */
export const startTimeEntry = mutation({
  args: {
    taskId: v.optional(v.id("projectTasks")),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");
    return await ctx.db.insert("timeEntries", {
      userId: me._id,
      taskId: args.taskId,
      description: args.description,
      startTime: Date.now(),
      createdAt: Date.now(),
    });
  },
});

/** Stop a running timer; duration is stored in minutes. */
export const stopTimeEntry = mutation({
  args: { id: v.id("timeEntries") },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");
    const entry = await ctx.db.get(args.id);
    if (!entry || entry.userId !== me._id) throw new Error("Unauthorized");
    const endTime = Date.now();
    await ctx.db.patch(args.id, {
      endTime,
      duration: Math.max(1, Math.round((endTime - entry.startTime) / 60000)),
    });
    return entry._id;
  },
});

/** Delete a time entry (owner only). */
export const deleteTimeEntry = mutation({
  args: { id: v.id("timeEntries") },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");
    const entry = await ctx.db.get(args.id);
    if (!entry || entry.userId !== me._id) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});
