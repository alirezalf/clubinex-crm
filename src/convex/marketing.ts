import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";

// ---- SURVEYS ----

/**
 * Internal: notify a member to fill active surveys whose trigger event
 * matches (e.g. "ticket_closed", "order_paid"). Called from the ticket and
 * payment flows so NPS/CSAT surveys fire automatically.
 */
export const triggerSurveyNotifications = internalMutation({
  args: { event: v.string(), userId: v.id("users") },
  returns: v.number(), // how many surveys were fired
  handler: async (ctx, args) => {
    const surveys = await ctx.db.query("surveys").collect();
    let fired = 0;
    for (const survey of surveys) {
      if (survey.status !== "active" || survey.triggerEvent !== args.event) {
        continue;
      }
      await ctx.db.insert("inAppNotifications", {
        userId: args.userId,
        title: `نظرسنجی: ${survey.title}`,
        body: "لطفاً با پاسخ به این نظرسنجی کوتاه، نظر خود را با ما در میان بگذارید.",
        type: "survey",
        link: `/s/${survey.slug ?? survey._id}`,
        isRead: false,
        createdAt: Date.now(),
      });
      fired += 1;
    }
    return fired;
  },
});

export const listSurveys = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db.query("surveys").order("desc").collect();
  },
});

export const getSurvey = query({
  args: { surveyId: v.id("surveys") },
  handler: async (ctx, { surveyId }) => {
    return await ctx.db.get(surveyId);
  },
});

export const getSurveyBySlug = query({
  args: { slugOrId: v.string() },
  handler: async (ctx, { slugOrId }) => {
    // First try by slug
    const bySlug = await ctx.db
      .query("surveys")
      .withIndex("by_slug", (q) => q.eq("slug", slugOrId))
      .first();

    if (bySlug) return bySlug;

    // Fallback to id if it's a valid ID format
    try {
      const doc = await ctx.db.get(slugOrId as any);
      // Ensure the returned document is actually a survey
      if (
        doc &&
        (doc as any).title !== undefined &&
        (doc as any).type !== undefined
      ) {
        return doc as any; // returning as any to avoid complex type unions
      }
      return null;
    } catch (e) {
      return null;
    }
  },
});

export const createSurvey = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    type: v.union(v.literal("nps"), v.literal("csat"), v.literal("general")),
    triggerEvent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me || !(await isAdminUser(ctx))) throw new Error("Unauthorized");

    const now = Date.now();

    // Generate short id for survey e.g., nf-1
    const allSurveys = await ctx.db.query("surveys").collect();
    const slug = `nf-${allSurveys.length + 1}`;

    const id = await ctx.db.insert("surveys", {
      title: args.title,
      slug,
      description: args.description,
      type: args.type,
      status: "draft",
      triggerEvent: args.triggerEvent,
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });

    await logAudit(ctx, {
      action: "survey.created",
      entity: "surveys",
      entityId: id,
      details: args.title,
    });

    return id;
  },
});

export const updateSurveyStatus = mutation({
  args: {
    surveyId: v.id("surveys"),
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("closed"),
    ),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.patch(args.surveyId, {
      status: args.status,
      updatedAt: Date.now(),
    });
  },
});

export const updateSurvey = mutation({
  args: {
    surveyId: v.id("surveys"),
    title: v.string(),
    description: v.optional(v.string()),
    questions: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");
    await ctx.db.patch(args.surveyId, {
      title: args.title,
      description: args.description,
      questions: args.questions,
      updatedAt: Date.now(),
    });
  },
});

export const deleteSurvey = mutation({
  args: {
    surveyId: v.id("surveys"),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    // Check if survey exists to prevent nonexistent document ID error
    const survey = await ctx.db.get(args.surveyId);
    if (!survey) return;

    // Also delete responses
    const responses = await ctx.db
      .query("surveyResponses")
      .withIndex("by_survey", (q) => q.eq("surveyId", args.surveyId))
      .collect();

    for (const res of responses) {
      await ctx.db.delete(res._id);
    }

    await ctx.db.delete(args.surveyId);
  },
});

export const getSurveyResponses = query({
  args: { surveyId: v.id("surveys") },
  handler: async (ctx, { surveyId }) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db
      .query("surveyResponses")
      .withIndex("by_survey", (q) => q.eq("surveyId", surveyId))
      .order("desc")
      .collect();
  },
});

export const submitSurveyResponse = mutation({
  args: {
    surveyId: v.id("surveys"),
    rating: v.number(),
    feedback: v.optional(v.string()),
    customerName: v.optional(v.string()),
    customerEmail: v.optional(v.string()),
    answers: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const survey = await ctx.db.get(args.surveyId);
    if (!survey || survey.status !== "active") {
      throw new Error("نظرسنجی یافت نشد یا غیرفعال است");
    }

    const me = await getMe(ctx);

    await ctx.db.insert("surveyResponses", {
      surveyId: args.surveyId,
      userId: me ? me._id : undefined,
      customerName: me ? me.name : args.customerName,
      customerEmail: me ? me.email : args.customerEmail,
      rating: args.rating,
      feedback: args.feedback,
      answers: args.answers,
      createdAt: Date.now(),
    });
  },
});

// ---- SOCIAL INTEGRATIONS ----

export const checkApiKeys = query({
  args: {},
  handler: async (ctx) => {
    return {
      whatsapp: !!process.env.WHATSAPP_API_KEY,
      telegram: !!process.env.TELEGRAM_BOT_TOKEN,
      gemini: !!process.env.GEMINI_API_KEY,
    };
  },
});

export const listIntegrations = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db.query("socialIntegrations").order("desc").collect();
  },
});

export const createIntegration = mutation({
  args: {
    platform: v.union(
      v.literal("instagram"),
      v.literal("telegram"),
      v.literal("whatsapp"),
    ),
    accountName: v.string(),
    botToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Unauthorized");

    const now = Date.now();
    await ctx.db.insert("socialIntegrations", {
      platform: args.platform,
      accountName: args.accountName,
      botToken: args.botToken,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const listSocialMessages = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db.query("socialMessages").order("desc").collect();
  },
});

export const mockReceiveSocialMessage = mutation({
  args: {
    integrationId: v.id("socialIntegrations"),
    externalSenderName: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const integration = await ctx.db.get(args.integrationId);
    if (!integration) throw new Error("Integration not found");

    await ctx.db.insert("socialMessages", {
      integrationId: integration._id,
      platform: integration.platform,
      externalSenderId: "ext_" + Math.random().toString(36).substring(7),
      externalSenderName: args.externalSenderName,
      body: args.body,
      read: false,
      createdAt: Date.now(),
    });
  },
});

export const convertSocialMessageToLead = mutation({
  args: {
    messageId: v.id("socialMessages"),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me || !(await isAdminUser(ctx))) throw new Error("Unauthorized");

    const msg = await ctx.db.get(args.messageId);
    if (!msg) throw new Error("Message not found");
    if (msg.leadId) throw new Error("Already converted to lead");

    const leadId = await ctx.db.insert("leads", {
      firstName: msg.externalSenderName,
      lastName: " (از " + msg.platform + ")",
      company: "",
      source: "social",
      status: "new",
      notes: "پیام اولیه: " + msg.body,
      ownerId: me._id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await ctx.db.patch(msg._id, {
      leadId,
      read: true,
    });

    return leadId;
  },
});

// ---- FORMS (Form Builder) ----

export const listForms = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return [];
    return await ctx.db.query("forms").order("desc").collect();
  },
});

export const getFormBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    return await ctx.db
      .query("forms")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
  },
});

export const getFormSubmissions = query({
  args: { formId: v.id("forms") },
  handler: async (ctx, args) => {
    const isAdmin = await isAdminUser(ctx);
    if (!isAdmin) throw new Error("Unauthorized");
    
    return await ctx.db
      .query("formSubmissions")
      .withIndex("by_form", (q) => q.eq("formId", args.formId))
      .order("desc")
      .collect();
  },
});

export const createForm = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    fields: v.any(),
    createLead: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me || !(await isAdminUser(ctx))) throw new Error("Unauthorized");

    const now = Date.now();
    const allForms = await ctx.db.query("forms").collect();
    const slug = `f-${allForms.length + 1}`;

    return await ctx.db.insert("forms", {
      title: args.title,
      slug,
      description: args.description,
      fields: args.fields,
      active: true,
      createLead: args.createLead ?? false,
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const deleteForm = mutation({
  args: { id: v.id("forms") },
  handler: async (ctx, args) => {
    const isAdmin = await isAdminUser(ctx);
    if (!isAdmin) throw new Error("Unauthorized");
    await ctx.db.delete(args.id);
  },
});

export const updateForm = mutation({
  args: {
    id: v.id("forms"),
    title: v.string(),
    description: v.optional(v.string()),
    createLead: v.optional(v.boolean()),
    fields: v.array(
      v.object({
        name: v.string(),
        label: v.string(),
        type: v.string(),
        required: v.boolean(),
        options: v.optional(v.array(v.string())),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const isAdmin = await isAdminUser(ctx);
    if (!isAdmin) throw new Error("Unauthorized");
    await ctx.db.patch(args.id, {
      title: args.title,
      description: args.description,
      createLead: args.createLead,
      fields: args.fields,
    });
  },
});

export const submitForm = mutation({
  args: {
    formId: v.id("forms"),
    data: v.any(),
  },
  handler: async (ctx, args) => {
    const form = await ctx.db.get(args.formId);
    if (!form || !form.active) throw new Error("Form is not active");

    let leadId;

    // Auto-create a lead if configured
    if (form.createLead) {
      const data = args.data as Record<string, any>;
      
      // Attempt to extract typical lead fields from form payload
      let firstName = data["firstName"] || data["نام"] || data["name"] || data["نام و نام خانوادگی"] || "بدون نام";
      let lastName = data["lastName"] || data["نام خانوادگی"] || "";
      
      // If single "name" field was provided with a space, split it
      if (!data["lastName"] && !data["نام خانوادگی"] && firstName.includes(" ")) {
        const parts = firstName.split(" ");
        firstName = parts[0];
        lastName = parts.slice(1).join(" ");
      }

      const email = data["email"] || data["ایمیل"];
      const phone = data["phone"] || data["تلفن"] || data["شماره تماس"] || data["موبایل"];
      const company = data["company"] || data["شرکت"] || data["نام شرکت"];
      const title = data["title"] || data["jobTitle"] || data["سمت"] || data["شغل"];

      leadId = await ctx.db.insert("leads", {
        firstName: String(firstName).substring(0, 50),
        lastName: String(lastName).substring(0, 50),
        company: company ? String(company) : undefined,
        title: title ? String(title) : undefined,
        email: email ? String(email) : undefined,
        phone: phone ? String(phone) : undefined,
        source: `فرم لندینگ: ${form.title}`,
        status: "new",
        ownerId: form.ownerId, // Assign to the creator of the form
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    await ctx.db.insert("formSubmissions", {
      formId: args.formId,
      data: args.data,
      leadId: leadId,
      createdAt: Date.now(),
    });
  },
});
