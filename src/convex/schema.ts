/**
 * ماژول schema.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed.
// Hierarchy (lowest → highest): member (مشتری) → representative (نماینده)
// → manager (سرپرست) → admin (مدیر کل). `user` is kept for legacy accounts.
export const ROLES = {
  ADMIN: "admin",
  MANAGER: "manager",
  REPRESENTATIVE: "representative",
  OPERATOR: "operator",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.MANAGER),
  v.literal(ROLES.REPRESENTATIVE),
  v.literal(ROLES.OPERATOR),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

export const bookingStatusValidator = v.union(
  v.literal("pending"),
  v.literal("confirmed"),
  v.literal("cancelled"),
  v.literal("completed"),
);
export type BookingStatus = Infer<typeof bookingStatusValidator>;

export const orderStatusValidator = v.union(
  v.literal("paid"),
  v.literal("pending"),
  v.literal("cancelled"),
);
export type OrderStatus = Infer<typeof orderStatusValidator>;

export const callDirectionValidator = v.union(
  v.literal("inbound"),
  v.literal("outbound"),
);
export type CallDirection = Infer<typeof callDirectionValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
      phone: v.optional(v.string()), // mobile number for SMS (Clubinex)
      nationalCode: v.optional(v.string()), // کدملی
      address: v.optional(v.string()), // آدرس
      territoryId: v.optional(v.id("territories")), // پیوند به منطقه تحت پوشش برای نماینده‌ها
      birthday: v.optional(v.string()), // تولد شمسی "MM-DD" — برای رویداد تبریک تولد
    }).index("email", ["email"]), // index for the email. do not remove or modify

    contacts: defineTable({
      ownerId: v.id("users"), // the user who owns this contact
      firstName: v.string(),
      lastName: v.string(),
      company: v.optional(v.string()),
      jobTitle: v.optional(v.string()),
      phone: v.optional(v.string()),
      email: v.optional(v.string()),
      tags: v.array(v.string()),
      notes: v.optional(v.string()),
      tier: v.optional(v.string()), // loyalty class: new / regular / loyal / vip
      accountId: v.optional(v.id("accounts")), // linked company (Vtiger Accounts)
      territoryId: v.optional(v.id("territories")),
      source: v.optional(v.string()), // lead source: website / ad / referral / phone / email / event
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_owner", ["ownerId"]),

    // ---- CRM: Leads (Vtiger-style سرنخ) ----
    leads: defineTable({
      firstName: v.string(),
      lastName: v.string(),
      company: v.optional(v.string()),
      title: v.optional(v.string()),
      phone: v.optional(v.string()),
      email: v.optional(v.string()),
      website: v.optional(v.string()),
      source: v.string(), // website / ad / referral / phone / email / event
      status: v.string(), // new / contacted / qualified / unqualified
      campaignId: v.optional(v.id("campaigns")), // marketing campaign
      territoryId: v.optional(v.id("territories")),
      notes: v.optional(v.string()),
      ownerId: v.id("users"),
      nextFollowUp: v.optional(v.number()), // epoch ms — پیگیری بعدی
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_owner", ["ownerId"]),

    // ---- CRM: Accounts (شرکت‌ها / حسابداری) ----
    accounts: defineTable({
      name: v.string(),
      industry: v.optional(v.string()),
      website: v.optional(v.string()),
      phone: v.optional(v.string()),
      email: v.optional(v.string()),
      employees: v.optional(v.number()),
      annualRevenue: v.optional(v.number()),
      territoryId: v.optional(v.id("territories")),
      ownerId: v.id("users"),
      notes: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_owner", ["ownerId"]),

    // ---- CRM: Potentials (فرصت‌های فروش / pipeline) ----
    potentials: defineTable({
      name: v.string(),
      accountId: v.optional(v.id("accounts")),
      contactId: v.optional(v.id("contacts")),
      amount: v.number(), // Toman
      stage: v.string(), // initial / qualified / needs_analysis / proposal / negotiation / won / lost
      probability: v.number(), // 0..100
      expectedClose: v.optional(v.string()), // ISO date
      nextStep: v.optional(v.string()),
      ownerId: v.id("users"),
      notes: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_owner", ["ownerId"])
      .index("by_stage", ["stage"]),

    // ---- CRM: Activities (وظایف / جلسات / تماس‌ها) ----
    activities: defineTable({
      type: v.union(v.literal("task"), v.literal("call"), v.literal("meeting")),
      subject: v.string(),
      description: v.optional(v.string()),
      status: v.string(), // planned / in_progress / completed / deferred
      priority: v.string(), // low / normal / high
      dueAt: v.number(), // epoch ms
      relatedType: v.optional(v.string()), // lead / account / contact / potential
      relatedId: v.optional(v.string()),
      ownerId: v.id("users"),
      createdAt: v.number(),
    })
      .index("by_owner", ["ownerId"])
      .index("by_due", ["dueAt"]),

    // ---- Clubinex catalog ----
    products: defineTable({
      name: v.string(),
      tagline: v.optional(v.string()),
      description: v.string(),
      price: v.number(), // in Toman
      category: v.string(),
      emoji: v.optional(v.string()),
      accent: v.optional(v.string()), // gradient key for the card visual
      duration: v.optional(v.number()), // minutes, for bookable sessions
      bookable: v.boolean(), // can be booked as a session
      featured: v.boolean(),
      active: v.boolean(),
      stock: v.optional(v.number()), // on-hand units (انبارداری); undefined = not tracked
      subscription: v.optional(v.boolean()), // خرید این محصول → ساخت خودکار اشتراک
      subscriptionInterval: v.optional(
        v.union(v.literal("monthly"), v.literal("yearly")),
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_active", ["active"])
      .index("by_category", ["category"]),

    // ---- Landing hero slides (full-screen, admin-configurable) ----
    heroSlides: defineTable({
      title: v.string(),
      subtitle: v.optional(v.string()),
      image: v.optional(v.string()), // hosted image URL
      emoji: v.optional(v.string()),
      accent: v.optional(v.string()), // gradient key
      font: v.optional(v.string()), // font key
      effect: v.optional(v.string()), // fade / slide / zoom / kenburns
      ctaText: v.optional(v.string()),
      ctaLink: v.optional(v.string()),
      secondaryText: v.optional(v.string()),
      secondaryLink: v.optional(v.string()),
      active: v.boolean(),
      order: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_active", ["active"]),

    // ---- Landing testimonials (small slider) ----
    testimonials: defineTable({
      quote: v.string(),
      author: v.string(),
      role: v.optional(v.string()),
      rating: v.optional(v.number()), // 1..5
      emoji: v.optional(v.string()),
      accent: v.optional(v.string()),
      active: v.boolean(),
      order: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_active", ["active"]),

    // ---- Bookings (scheduled sessions) ----
    bookings: defineTable({
      userId: v.id("users"),
      productId: v.id("products"),
      productName: v.string(),
      date: v.string(), // ISO "YYYY-MM-DD"
      dateJalali: v.string(), // pre-rendered Jalali label
      timeSlot: v.string(),
      notes: v.optional(v.string()),
      phone: v.optional(v.string()), // for SMS confirmation
      status: bookingStatusValidator,
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_product", ["productId"]),

    // ---- Orders (checkout / payments) ----
    orders: defineTable({
      userId: v.id("users"),
      productId: v.id("products"),
      productName: v.string(),
      quantity: v.number(),
      total: v.number(), // Toman
      status: orderStatusValidator,
      authority: v.optional(v.string()), // Zarinpal authority
      refId: v.optional(v.string()), // payment reference id
      createdAt: v.number(),
    }).index("by_user", ["userId"]),

    // ---- Community posts ----
    posts: defineTable({
      authorId: v.id("users"),
      authorName: v.string(),
      title: v.string(),
      body: v.string(),
      image: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_author", ["authorId"]),

    // ---- Comments on posts ----
    comments: defineTable({
      postId: v.id("posts"),
      authorId: v.id("users"),
      authorName: v.string(),
      body: v.string(),
      createdAt: v.number(),
    }).index("by_post", ["postId"]),

    // ---- Messages (member <-> club inbox) ----
    messages: defineTable({
      senderId: v.id("users"),
      recipientId: v.id("users"),
      senderName: v.string(),
      body: v.string(),
      read: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_recipient", ["recipientId"])
      .index("by_sender", ["senderId"]),

    // ---- Member-to-member direct conversations ----
    conversations: defineTable({
      participants: v.array(v.id("users")), // exactly two user ids
      lastMessageAt: v.number(),
      lastMessage: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_participants", ["participants"]),

    directMessages: defineTable({
      conversationId: v.id("conversations"),
      senderId: v.id("users"),
      body: v.string(),
      read: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_conversation", ["conversationId"])
      .index("by_sender", ["senderId"]),

    // ---- Caller ID / telephony call logs ----
    callLogs: defineTable({
      direction: callDirectionValidator,
      callerNumber: v.string(),
      contactId: v.optional(v.id("contacts")), // matched contact, if any
      contactName: v.optional(v.string()),
      notes: v.optional(v.string()),
      status: v.optional(v.string()), // ringing / in-progress / completed / missed
      duration: v.optional(v.number()), // seconds
      twilioSid: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_created", ["createdAt"]),

    // ---- Support tickets ----
    tickets: defineTable({
      userId: v.id("users"),
      authorName: v.string(),
      subject: v.string(),
      body: v.string(),
      department: v.optional(v.string()), // support / sales / finance / technical
      status: v.union(
        v.literal("open"),
        v.literal("in_progress"),
        v.literal("resolved"),
        v.literal("closed"),
      ),
      priority: v.union(
        v.literal("low"),
        v.literal("normal"),
        v.literal("high"),
        v.literal("urgent"),
      ),
      slaDeadline: v.optional(v.number()), // When this ticket breaches SLA
      slaBreached: v.optional(v.boolean()), // true if time > slaDeadline
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    // ---- Advanced Service: SLA Policies ----
    slaPolicies: defineTable({
      name: v.string(),
      department: v.string(), // e.g., support, technical, all
      priority: v.string(), // low, normal, high, urgent, all
      resolveWithinHours: v.number(),
      active: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),

    // ---- Advanced Service: Knowledge Base ----
    knowledgeBase: defineTable({
      title: v.string(),
      slug: v.string(),
      content: v.string(), // Markdown or HTML
      category: v.string(),
      authorId: v.optional(v.id("users")),
      isPublished: v.boolean(),
      views: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_published", ["isPublished"]),

    // ---- Live support chat (customer ↔ support queue) ----
    supportConversations: defineTable({
      customerId: v.id("users"),
      customerName: v.string(),
      department: v.string(), // support / sales / finance / technical
      status: v.string(), // open (queued) / claimed / closed
      assignedToId: v.optional(v.id("users")),
      lastMessageAt: v.number(),
      lastMessage: v.optional(v.string()),
      unreadByCustomer: v.boolean(),
      unreadByAdmins: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_customer", ["customerId"])
      .index("by_department", ["department"])
      .index("by_status", ["status"]),

    supportMessages: defineTable({
      conversationId: v.id("supportConversations"),
      senderId: v.id("users"),
      senderName: v.string(),
      fromCustomer: v.boolean(),
      body: v.string(),
      isAuto: v.optional(v.boolean()), // instant FAQ/AI reply from the assistant
      createdAt: v.number(),
    }).index("by_conversation", ["conversationId"]),

    // ---- FAQ knowledge base (live chat instant answers) ----
    faqs: defineTable({
      question: v.string(),
      answer: v.string(),
      category: v.string(), // support / sales / finance / technical
      keywords: v.array(v.string()),
      active: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_active", ["active"]),

    ticketReplies: defineTable({
      ticketId: v.id("tickets"),
      senderId: v.id("users"),
      senderName: v.string(),
      body: v.string(),
      read: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_ticket", ["ticketId"])
      .index("by_sender", ["senderId"]),

    // ---- Sales: Quotes (پیش‌فاکتور) ----
    quotes: defineTable({
      quoteNumber: v.string(), // e.g. PF-0001
      name: v.string(),
      potentialId: v.optional(v.id("potentials")),
      accountId: v.optional(v.id("accounts")),
      contactId: v.optional(v.id("contacts")),
      total: v.number(),
      status: v.string(), // draft / sent / accepted / rejected
      validUntil: v.optional(v.string()),
      notes: v.optional(v.string()),
      ownerId: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),

    // ---- Sales: Invoices (فاکتور) ----
    invoices: defineTable({
      invoiceNumber: v.string(), // e.g. F-0001
      orderId: v.optional(v.id("orders")),
      quoteId: v.optional(v.id("quotes")), // منشأ فاکتور: پیش‌فاکتور تبدیل‌شده
      userId: v.optional(v.id("users")),
      customerName: v.string(),
      total: v.number(),
      status: v.string(), // draft / issued / paid / cancelled
      dueAt: v.optional(v.number()),
      paidAt: v.optional(v.number()),
      syncStatus: v.optional(v.string()), // accounting sync: pending / synced / failed
      syncedAt: v.optional(v.number()),
      createdAt: v.number(),
    }),

    // ---- Marketing: Campaigns (کمپین) ----
    campaigns: defineTable({
      name: v.string(),
      type: v.string(), // email / sms / social / event / other
      status: v.string(), // planned / active / completed / abandoned
      budget: v.optional(v.number()),
      expectedRevenue: v.optional(v.number()),
      actualCost: v.optional(v.number()),
      startDate: v.optional(v.string()),
      endDate: v.optional(v.string()),
      notes: v.optional(v.string()),
      ownerId: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),

    // ---- Finance & Billing: Subscriptions (اشتراک‌ها) ----
    subscriptions: defineTable({
      userId: v.id("users"),
      productId: v.optional(v.id("products")),
      planName: v.string(),
      status: v.union(
        v.literal("active"),
        v.literal("past_due"),
        v.literal("canceled"),
      ),
      startDate: v.number(),
      currentPeriodEnd: v.number(),
      amount: v.number(),
      interval: v.union(v.literal("monthly"), v.literal("yearly")),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    // ---- Finance & Billing: Expenses (هزینه‌ها) ----
    expenses: defineTable({
      title: v.string(),
      amount: v.number(),
      category: v.string(), // marketing / office / travel / software / other
      date: v.string(), // ISO YYYY-MM-DD
      notes: v.optional(v.string()),
      recordedById: v.id("users"),
      createdAt: v.number(),
    }).index("by_date", ["date"]),

    // ---- Automation: workflow rules (گردش‌کار) ----
    workflowRules: defineTable({
      name: v.string(),
      module: v.string(), // lead / ticket
      trigger: v.string(), // created
      condition: v.optional(v.string()), // e.g. "source=website"
      action: v.string(), // create_activity / send_email
      actionSubject: v.optional(v.string()),
      actionBody: v.optional(v.string()),
      active: v.boolean(),
      createdAt: v.number(),
    }),

    // ---- Email templates (قالب‌های ایمیل) ----
    emailTemplates: defineTable({
      name: v.string(),
      subject: v.string(),
      body: v.string(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),

    // ---- Advanced Sales: Quotas & Goals ----
    salesGoals: defineTable({
      userId: v.id("users"), // Sales rep
      period: v.string(), // e.g. "2026-Q3", "2026-08"
      targetAmount: v.number(),
      achievedAmount: v.optional(v.number()), // Can be computed dynamically, but stored for snapshots
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    // ---- Advanced Sales: Territories ----
    territories: defineTable({
      name: v.string(),
      description: v.optional(v.string()),
      managerId: v.optional(v.id("users")), // Territory manager
      createdAt: v.number(),
      updatedAt: v.number(),
    }),

    // ---- Marketing: Surveys & NPS ----
    surveys: defineTable({
      title: v.string(),
      slug: v.optional(v.string()), // For short sharing links (e.g. nf-1)
      description: v.optional(v.string()),
      type: v.union(v.literal("nps"), v.literal("csat"), v.literal("general")),
      status: v.union(
        v.literal("draft"),
        v.literal("active"),
        v.literal("closed"),
      ),
      triggerEvent: v.optional(v.string()), // e.g. "ticket_closed", "order_paid"
      questions: v.optional(v.any()), // Array of question objects
      createdAt: v.number(),
      updatedAt: v.number(),
      ownerId: v.id("users"),
    }).index("by_slug", ["slug"]),
    surveyResponses: defineTable({
      surveyId: v.id("surveys"),
      userId: v.optional(v.id("users")),
      customerName: v.optional(v.string()),
      customerEmail: v.optional(v.string()),
      rating: v.number(), // e.g. 1-10 for NPS
      feedback: v.optional(v.string()),
      answers: v.optional(v.any()), // Object mapping question IDs to answers
      createdAt: v.number(),
    }).index("by_survey", ["surveyId"]),

    // ---- Marketing: Social Media Integrations ----
    socialIntegrations: defineTable({
      platform: v.union(
        v.literal("instagram"),
        v.literal("telegram"),
        v.literal("whatsapp"),
      ),
      accountName: v.string(),
      botToken: v.optional(v.string()), // For demo/mocking
      status: v.union(
        v.literal("active"),
        v.literal("inactive"),
        v.literal("error"),
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),
    socialMessages: defineTable({
      integrationId: v.id("socialIntegrations"),
      platform: v.string(),
      externalSenderId: v.string(),
      externalSenderName: v.string(),
      body: v.string(),
      leadId: v.optional(v.id("leads")), // Linked to CRM lead
      read: v.boolean(),
      createdAt: v.number(),
    }).index("by_integration", ["integrationId"]),

    // ---- Productivity: Projects (Kanban/Gantt) ----
    projects: defineTable({
      name: v.string(),
      description: v.optional(v.string()),
      status: v.union(
        v.literal("planning"),
        v.literal("active"),
        v.literal("on_hold"),
        v.literal("completed"),
      ),
      potentialId: v.optional(v.id("potentials")), // linked to sales pipeline
      accountId: v.optional(v.id("accounts")),
      startDate: v.optional(v.number()),
      dueDate: v.optional(v.number()),
      ownerId: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_owner", ["ownerId"]),

    projectTasks: defineTable({
      projectId: v.id("projects"),
      title: v.string(),
      description: v.optional(v.string()),
      status: v.string(), // todo, in_progress, review, done
      assigneeId: v.optional(v.id("users")),
      dueDate: v.optional(v.number()),
      order: v.number(), // for kanban sorting
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_project", ["projectId"])
      .index("by_assignee", ["assigneeId"]),

    // ---- Productivity: Time Tracking ----
    timeEntries: defineTable({
      userId: v.id("users"),
      taskId: v.optional(v.id("projectTasks")),
      ticketId: v.optional(v.id("tickets")),
      description: v.optional(v.string()),
      startTime: v.number(),
      endTime: v.optional(v.number()),
      duration: v.optional(v.number()), // computed in minutes/seconds
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_task", ["taskId"]),

    // ---- Marketing: Forms (Form Builder) ----
    forms: defineTable({
      title: v.string(),
      slug: v.string(), // for public link
      description: v.optional(v.string()),
      fields: v.any(), // array of field configs
      submitText: v.optional(v.string()),
      successMessage: v.optional(v.string()),
      active: v.boolean(),
      createLead: v.optional(v.boolean()), // Automatically create a lead on submission
      ownerId: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_slug", ["slug"]),

    formSubmissions: defineTable({
      formId: v.id("forms"),
      data: v.any(), // json payload
      leadId: v.optional(v.id("leads")), // automatically converted to lead
      createdAt: v.number(),
    }).index("by_form", ["formId"]),

    // ---- Productivity: Document Management ----
    documents: defineTable({
      title: v.string(),
      description: v.optional(v.string()),
      fileUrl: v.optional(v.string()), // URL if hosted externally or on Convex storage
      fileId: v.optional(v.id("_storage")),
      status: v.union(
        v.literal("draft"),
        v.literal("pending_signature"),
        v.literal("signed"),
        v.literal("archived"),
      ),
      uploadedBy: v.id("users"),
      relatedTo: v.optional(v.string()), // e.g., "account:XYZ" or "project:XYZ"
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_uploadedBy", ["uploadedBy"]),

    // ---- AI & Analytics: Chatbot & Dashboards ----
    aiChats: defineTable({
      userId: v.id("users"),
      prompt: v.string(),
      response: v.string(),
      createdAt: v.number(),
    }).index("by_user", ["userId"]),

    customDashboards: defineTable({
      name: v.string(),
      config: v.any(), // JSON representation of the dashboard layout and chart queries
      ownerId: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_owner", ["ownerId"]),

    inAppNotifications: defineTable({
      userId: v.id("users"),
      title: v.string(),
      body: v.string(),
      type: v.optional(v.string()), // ticket, message, system
      link: v.optional(v.string()), // route to navigate to
      isRead: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_unread", ["userId", "isRead"]),

    notificationJobs: defineTable({
      status: v.string(), // "pending" | "processing" | "completed" | "failed" | "cancelled"
      type: v.string(), // "in-app" | "sms" | "email"
      targetType: v.string(), // "all" | "role" | "custom"
      targetRoles: v.optional(v.array(v.string())),
      targetUserIds: v.optional(v.array(v.id("users"))),
      title: v.string(),
      body: v.string(),
      link: v.optional(v.string()),
      totalCount: v.number(),
      processedCount: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_status", ["status"]),

    notificationRules: defineTable({
      event: v.string(), // "user_signup" | "birthday" | "ticket_update" | "order_status"
      isActive: v.boolean(),
      channels: v.object({
        inApp: v.boolean(),
        sms: v.boolean(),
        email: v.boolean(),
      }),
      templateTitle: v.string(),
      templateBody: v.string(),
      updatedAt: v.number(),
    }).index("by_event", ["event"]),

    // ---- App settings (branding, appearance, license) ----
    settings: defineTable({
      key: v.string(),
      value: v.string(),
    }).index("by_key", ["key"]),

    // ---- Security audit trail ----
    auditLogs: defineTable({
      actorId: v.optional(v.id("users")),
      actorName: v.optional(v.string()),
      action: v.string(),
      entity: v.string(),
      entityId: v.optional(v.string()),
      details: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_created", ["createdAt"]),

    // ---- Lightweight rate limiting events (fixed window) ----
    rateLimitEvents: defineTable({
      key: v.string(),
      createdAt: v.number(),
    }).index("by_key", ["key"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
