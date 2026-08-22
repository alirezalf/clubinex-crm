/**
 * ماژول crm.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// CRM core (Vtiger-style): Leads, Accounts, Potentials (sales pipeline),
// conversion wizard, and sales reports.

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { getMe, isAdminUser } from "./helpers";
import { logAudit } from "./security";
import { runWorkflows } from "./workflows";

// Pipeline stages with Persian labels and default probability (Vtiger order).
export const PIPELINE_STAGES = [
  { key: "initial", label: "تماس اولیه", probability: 10 },
  { key: "qualified", label: "واجد شرایط", probability: 25 },
  { key: "needs_analysis", label: "تحلیل نیاز", probability: 45 },
  { key: "proposal", label: "ارائه پیشنهاد", probability: 70 },
  { key: "negotiation", label: "مذاکره", probability: 90 },
  { key: "won", label: "برنده", probability: 100 },
  { key: "lost", label: "بازنده", probability: 0 },
] as const;

export const LEAD_SOURCES = [
  "website",
  "ad",
  "referral",
  "phone",
  "email",
  "event",
] as const;

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "unqualified",
] as const;

export const stageLabel = (key: string) =>
  PIPELINE_STAGES.find((s) => s.key === key)?.label ?? key;
export const sourceLabel = (key: string) =>
  ({
    website: "وب‌سایت",
    ad: "تبلیغات",
    referral: "معرفی",
    phone: "تلفنی",
    email: "ایمیل",
    event: "رویداد",
  })[key] ?? key;

const assertStaff = async (ctx: Parameters<typeof getMe>[0]) => {
  const me = await getMe(ctx);
  if (!me) throw new Error("Not authenticated");
  if (!(await isAdminUser(ctx))) throw new Error("دسترسی مدیر لازم است");
  return me;
};

/* ---------------- Leads ---------------- */

export const listLeads = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const leads = await ctx.db.query("leads").order("desc").collect();
    const owners = new Map<string, string>();
    for (const l of leads) {
      if (!owners.has(l.ownerId)) {
        const u = await ctx.db.get(l.ownerId);
        owners.set(l.ownerId, u?.name || u?.email || "—");
      }
    }
    return leads.map((l) => ({
      ...l,
      ownerName: owners.get(l.ownerId) ?? "—",
    }));
  },
});

export const createLead = mutation({
  args: {
    firstName: v.string(),
    lastName: v.string(),
    company: v.optional(v.string()),
    title: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    website: v.optional(v.string()),
    source: v.string(),
    status: v.string(),
    campaignId: v.optional(v.id("campaigns")),
    notes: v.optional(v.string()),
    nextFollowUp: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const me = await assertStaff(ctx);
    const now = Date.now();
    const id = await ctx.db.insert("leads", {
      ...args,
      firstName: args.firstName.trim(),
      lastName: args.lastName.trim(),
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "lead.created",
      entity: "leads",
      entityId: id,
      details: `${args.firstName} ${args.lastName}`,
    });
    // Workflow automation (گردش‌کار) for new leads.
    await runWorkflows(ctx, "lead", { ...args, ownerId: me._id });
    return id;
  },
});

export const updateLead = mutation({
  args: {
    id: v.id("leads"),
    firstName: v.string(),
    lastName: v.string(),
    company: v.optional(v.string()),
    title: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    website: v.optional(v.string()),
    source: v.string(),
    status: v.string(),
    campaignId: v.optional(v.id("campaigns")),
    notes: v.optional(v.string()),
    nextFollowUp: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Lead not found");
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    return id;
  },
});

export const removeLead = mutation({
  args: { id: v.id("leads") },
  handler: async (ctx, { id }) => {
    await assertStaff(ctx);
    await ctx.db.delete(id);
  },
});

/**
 * Vtiger-style lead conversion: سرنخ → حساب + مخاطب + فرصت فروش.
 * Creates (or reuses) an account, creates a contact and a qualified
 * potential, then marks the lead as converted.
 */
export const convertLead = mutation({
  args: {
    leadId: v.id("leads"),
    accountId: v.optional(v.id("accounts")), // reuse existing account
    newAccountName: v.optional(v.string()), // or create a new one
    potentialAmount: v.number(),
    expectedClose: v.optional(v.string()),
    nextStep: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertStaff(ctx);
    const lead = await ctx.db.get(args.leadId);
    if (!lead) throw new Error("Lead not found");

    let accountId = args.accountId;
    if (!accountId && args.newAccountName?.trim()) {
      accountId = await ctx.db.insert("accounts", {
        name: args.newAccountName.trim(),
        industry: undefined,
        website: lead.website,
        phone: lead.phone,
        email: lead.email,
        ownerId: me._id,
        notes: `از سرنخ ${lead.firstName} ${lead.lastName} ایجاد شد`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    const now = Date.now();
    const contactId = await ctx.db.insert("contacts", {
      ownerId: me._id,
      firstName: lead.firstName,
      lastName: lead.lastName,
      company: accountId ? undefined : lead.company,
      jobTitle: lead.title,
      phone: lead.phone,
      email: lead.email,
      tags: [],
      notes: lead.notes,
      accountId: accountId ?? undefined,
      source: lead.source,
      createdAt: now,
      updatedAt: now,
    });

    const potentialId = await ctx.db.insert("potentials", {
      name: `${lead.firstName} ${lead.lastName} — ${lead.company || "مشتری جدید"}`,
      accountId: accountId ?? undefined,
      contactId,
      amount: args.potentialAmount,
      stage: "qualified",
      probability: 25,
      expectedClose: args.expectedClose,
      nextStep: args.nextStep,
      ownerId: me._id,
      notes: `از سرنخ «${lead.firstName} ${lead.lastName}»`,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(lead._id, { status: "qualified", updatedAt: now });
    await logAudit(ctx, {
      action: "lead.converted",
      entity: "leads",
      entityId: lead._id,
      details: `${lead.firstName} ${lead.lastName} → فرصت + حساب + مخاطب`,
    });
    return { contactId, potentialId, accountId };
  },
});

/* ---------------- Accounts ---------------- */

export const listAccounts = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const accounts = await ctx.db.query("accounts").order("desc").collect();
    const contacts = await ctx.db.query("contacts").collect();
    const potentials = await ctx.db.query("potentials").collect();
    const result = [];
    for (const a of accounts) {
      const linkedContacts = contacts.filter((c) => c.accountId === a._id);
      const deals = potentials.filter((p) => p.accountId === a._id);
      result.push({
        ...a,
        contactCount: linkedContacts.length,
        openDealCount: deals.filter(
          (d) => d.stage !== "won" && d.stage !== "lost",
        ).length,
        dealValue: deals.reduce((s, d) => s + d.amount, 0),
      });
    }
    return result;
  },
});

export const createAccount = mutation({
  args: {
    name: v.string(),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    employees: v.optional(v.number()),
    annualRevenue: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertStaff(ctx);
    const now = Date.now();
    const id = await ctx.db.insert("accounts", {
      ...args,
      name: args.name.trim(),
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "account.created",
      entity: "accounts",
      entityId: id,
      details: args.name,
    });
    return id;
  },
});

export const updateAccount = mutation({
  args: {
    id: v.id("accounts"),
    name: v.string(),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    employees: v.optional(v.number()),
    annualRevenue: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Account not found");
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    return id;
  },
});

export const removeAccount = mutation({
  args: { id: v.id("accounts") },
  handler: async (ctx, { id }) => {
    await assertStaff(ctx);
    await ctx.db.delete(id);
  },
});

/* ---------------- Potentials / pipeline ---------------- */

export const listPotentials = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const potentials = await ctx.db.query("potentials").order("desc").collect();
    const ids = new Set<string>();
    for (const p of potentials) {
      if (p.accountId) ids.add(p.accountId);
      if (p.contactId) ids.add(p.contactId);
      ids.add(p.ownerId);
    }
    const cache = new Map<string, { name?: string } | null>();
    for (const id of ids) {
      const doc = await ctx.db.get(id as never);
      cache.set(id, doc ? { name: (doc as { name?: string }).name } : null);
    }
    return potentials.map((p) => ({
      ...p,
      accountName: p.accountId ? (cache.get(p.accountId)?.name ?? null) : null,
      contactName: p.contactId ? (cache.get(p.contactId)?.name ?? null) : null,
      ownerName: cache.get(p.ownerId)?.name ?? "—",
    }));
  },
});

export const createPotential = mutation({
  args: {
    name: v.string(),
    accountId: v.optional(v.id("accounts")),
    contactId: v.optional(v.id("contacts")),
    amount: v.number(),
    stage: v.string(),
    expectedClose: v.optional(v.string()),
    nextStep: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertStaff(ctx);
    const stage =
      PIPELINE_STAGES.find((s) => s.key === args.stage) ?? PIPELINE_STAGES[0];
    const now = Date.now();
    const id = await ctx.db.insert("potentials", {
      ...args,
      name: args.name.trim(),
      probability: stage.probability,
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: `potential.created`,
      entity: "potentials",
      entityId: id,
      details: args.name,
    });
    return id;
  },
});

export const updatePotential = mutation({
  args: {
    id: v.id("potentials"),
    name: v.string(),
    accountId: v.optional(v.id("accounts")),
    contactId: v.optional(v.id("contacts")),
    amount: v.number(),
    stage: v.string(),
    expectedClose: v.optional(v.string()),
    nextStep: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Potential not found");
    const stage =
      PIPELINE_STAGES.find((s) => s.key === args.stage) ?? PIPELINE_STAGES[0];
    await ctx.db.patch(id, {
      ...fields,
      probability: stage.probability,
      updatedAt: Date.now(),
    });
    if (existing.stage !== args.stage) {
      await logAudit(ctx, {
        action: `potential.stage_${args.stage}`,
        entity: "potentials",
        entityId: id,
        details: `${existing.name}: ${stageLabel(existing.stage)} ← ${stage.label}`,
      });
      // Track quota achievement: +amount when won, −amount when leaving won.
      const delta =
        args.stage === "won"
          ? existing.amount
          : existing.stage === "won"
            ? -existing.amount
            : 0;
      if (delta !== 0) {
        await ctx.runMutation(internal.advancedSales.adjustGoalAchieved, {
          userId: existing.ownerId,
          amount: delta,
        });
      }
    }
    return id;
  },
});

/** Quick stage move from the kanban card. */
export const setStage = mutation({
  args: { id: v.id("potentials"), stage: v.string() },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Potential not found");
    const stage = PIPELINE_STAGES.find((s) => s.key === args.stage);
    if (!stage) throw new Error("Invalid stage");
    await ctx.db.patch(args.id, {
      stage: args.stage,
      probability: stage.probability,
      updatedAt: Date.now(),
    });
    await logAudit(ctx, {
      action: `potential.stage_${args.stage}`,
      entity: "potentials",
      entityId: args.id,
      details: `${existing.name}: ${stageLabel(existing.stage)} ← ${stage.label}`,
    });
    // Track quota achievement: +amount when won, −amount when leaving won.
    const delta =
      args.stage === "won"
        ? existing.amount
        : existing.stage === "won"
          ? -existing.amount
          : 0;
    if (delta !== 0) {
      await ctx.runMutation(internal.advancedSales.adjustGoalAchieved, {
        userId: existing.ownerId,
        amount: delta,
      });
    }
  },
});

export const removePotential = mutation({
  args: { id: v.id("potentials") },
  handler: async (ctx, { id }) => {
    await assertStaff(ctx);
    await ctx.db.delete(id);
  },
});

/* ---------------- Reports & dashboard ---------------- */

/** Sales funnel: count + sum per pipeline stage. */
export const funnel = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const potentials = await ctx.db.query("potentials").collect();
    return PIPELINE_STAGES.map((s) => {
      const deals = potentials.filter((p) => p.stage === s.key);
      return {
        stage: s.key,
        label: s.label,
        count: deals.length,
        value: deals.reduce((sum, d) => sum + d.amount, 0),
      };
    });
  },
});

/** Won deals per month (last 6 months) + paid orders per month. */
export const salesByMonth = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const potentials = await ctx.db.query("potentials").collect();
    const orders = await ctx.db.query("orders").collect();

    const months: {
      key: string;
      label: string;
      deals: number;
      orders: number;
    }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.now() - i * 30 * 86_400_000);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = `${["دی", "بهمن", "اسفند", "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر"][d.getMonth()]} ${d.getFullYear()}`;
      months.push({ key, label, deals: 0, orders: 0 });
    }
    for (const p of potentials) {
      if (p.stage !== "won") continue;
      const d = new Date(p.updatedAt);
      const m = months.find(
        (m) => m.key === `${d.getFullYear()}-${d.getMonth()}`,
      );
      if (m) m.deals += p.amount;
    }
    for (const o of orders) {
      if (o.status !== "paid") continue;
      const d = new Date(o.createdAt);
      const m = months.find(
        (m) => m.key === `${d.getFullYear()}-${d.getMonth()}`,
      );
      if (m) m.orders += o.total;
    }
    return months;
  },
});

/** Lead counts by source. */
export const leadsBySource = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const leads = await ctx.db.query("leads").collect();
    return LEAD_SOURCES.map((s) => ({
      source: s,
      label: sourceLabel(s),
      count: leads.filter((l) => l.source === s).length,
    })).filter((r) => r.count > 0);
  },
});

/** Top accounts by open deal value. */
export const topAccounts = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const potentials = await ctx.db.query("potentials").collect();
    const accounts = await ctx.db.query("accounts").collect();
    const rows = accounts.map((a) => ({
      id: a._id,
      name: a.name,
      value: potentials
        .filter(
          (p) =>
            p.accountId === a._id && p.stage !== "won" && p.stage !== "lost",
        )
        .reduce((s, p) => s + p.amount, 0),
      deals: potentials.filter(
        (p) => p.accountId === a._id && p.stage !== "lost",
      ).length,
    }));
    return rows.sort((a, b) => b.value - a.value).slice(0, 5);
  },
});

/** Sales dashboard: open pipeline value, leads, today's activities, wins. */
export const salesSummary = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const potentials = await ctx.db.query("potentials").collect();
    const leads = await ctx.db.query("leads").collect();
    const activities = await ctx.db.query("activities").collect();
    const now = Date.now();
    const day = 86_400_000;

    const open = potentials.filter(
      (p) => p.stage !== "won" && p.stage !== "lost",
    );
    const today = activities.filter(
      (a) =>
        a.status !== "completed" &&
        a.dueAt >= now - day &&
        a.dueAt <= now + day,
    );
    const thisMonthWon = potentials.filter((p) => {
      if (p.stage !== "won") return false;
      const d = new Date(p.updatedAt);
      const t = new Date();
      return (
        d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear()
      );
    });

    return {
      openDeals: open.length,
      openValue: open.reduce((s, p) => s + p.amount, 0),
      wonThisMonth: thisMonthWon.reduce((s, p) => s + p.amount, 0),
      newLeads: leads.filter((l) => l.status === "new").length,
      totalLeads: leads.length,
      todayActivities: today.length,
      overdueActivities: activities.filter(
        (a) => a.status !== "completed" && a.dueAt < now,
      ).length,
      wonDeals: potentials.filter((p) => p.stage === "won").length,
    };
  },
});

/* ---------------- CRM Contacts (مخاطبان) ---------------- */

/** Contacts with linked account name + deal counts (Vtiger Contacts module). */
export const listContactsCrm = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    const contacts = await ctx.db.query("contacts").order("desc").collect();
    const accounts = await ctx.db.query("accounts").collect();
    const potentials = await ctx.db.query("potentials").collect();
    return contacts.map((c) => {
      const account = c.accountId
        ? accounts.find((a) => a._id === c.accountId)
        : undefined;
      const deals = potentials.filter((p) => p.contactId === c._id);
      return {
        ...c,
        accountName: account?.name ?? null,
        dealCount: deals.length,
        dealValue: deals.reduce((s, d) => s + d.amount, 0),
      };
    });
  },
});

export const createContactCrm = mutation({
  args: {
    firstName: v.string(),
    lastName: v.string(),
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    accountId: v.optional(v.id("accounts")),
    source: v.optional(v.string()),
    tier: v.optional(v.string()),
    tags: v.array(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await assertStaff(ctx);
    const now = Date.now();
    const id = await ctx.db.insert("contacts", {
      ...args,
      firstName: args.firstName.trim(),
      lastName: args.lastName.trim(),
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
    await logAudit(ctx, {
      action: "contact.created",
      entity: "contacts",
      entityId: id,
      details: `${args.firstName} ${args.lastName}`,
    });
    return id;
  },
});

export const updateContactCrm = mutation({
  args: {
    id: v.id("contacts"),
    firstName: v.string(),
    lastName: v.string(),
    company: v.optional(v.string()),
    jobTitle: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    accountId: v.optional(v.id("accounts")),
    source: v.optional(v.string()),
    tier: v.optional(v.string()),
    tags: v.array(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaff(ctx);
    const { id, ...fields } = args;
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Contact not found");
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    return id;
  },
});

export const removeContactCrm = mutation({
  args: { id: v.id("contacts") },
  handler: async (ctx, { id }) => {
    await assertStaff(ctx);
    await ctx.db.delete(id);
  },
});
