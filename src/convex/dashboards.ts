import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMe } from "./helpers";

export const listDashboards = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return [];

    // Everyone can see their own dashboards
    return await ctx.db
      .query("customDashboards")
      .withIndex("by_owner", (q) => q.eq("ownerId", me._id))
      .order("desc")
      .collect();
  },
});

export const getDashboard = query({
  args: { dashboardId: v.id("customDashboards") },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const dashboard = await ctx.db.get(args.dashboardId);
    if (!dashboard || dashboard.ownerId !== me._id) return null;
    return dashboard;
  },
});

/**
 * Returns aggregated live business metrics from CRM, Orders, Tickets, Leads, Campaigns, Contacts, etc.
 * for real-time visualization in custom dashboard widgets.
 */
export const getAvailableMetrics = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return null;

    const potentials = await ctx.db.query("potentials").collect();
    const leads = await ctx.db.query("leads").collect();
    const accounts = await ctx.db.query("accounts").collect();
    const contacts = await ctx.db.query("contacts").collect();
    const orders = await ctx.db.query("orders").collect();
    const tickets = await ctx.db.query("tickets").collect();
    const activities = await ctx.db.query("activities").collect();
    const campaigns = await ctx.db.query("campaigns").collect();

    const now = Date.now();
    const wonDeals = potentials.filter((p) => p.stage === "won");
    const openDeals = potentials.filter(
      (p) => p.stage !== "won" && p.stage !== "lost",
    );
    const totalWonAmount = wonDeals.reduce((sum, p) => sum + p.amount, 0);
    const totalOpenAmount = openDeals.reduce((sum, p) => sum + p.amount, 0);
    const paidOrders = orders.filter((o) => o.status === "paid");
    const totalPaidOrders = paidOrders.reduce((sum, o) => sum + o.total, 0);

    // Pipeline funnel breakdown
    const stageMap: Record<
      string,
      { label: string; count: number; value: number }
    > = {
      initial: { label: "تماس اولیه", count: 0, value: 0 },
      qualified: { label: "واجد شرایط", count: 0, value: 0 },
      needs_analysis: { label: "تحلیل نیاز", count: 0, value: 0 },
      proposal: { label: "ارائه پیشنهاد", count: 0, value: 0 },
      negotiation: { label: "مذاکره", count: 0, value: 0 },
      won: { label: "برنده", count: 0, value: 0 },
      lost: { label: "بازنده", count: 0, value: 0 },
    };

    for (const p of potentials) {
      if (stageMap[p.stage]) {
        stageMap[p.stage].count += 1;
        stageMap[p.stage].value += p.amount;
      }
    }

    const funnelData = Object.entries(stageMap).map(([stage, d]) => ({
      stage,
      label: d.label,
      count: d.count,
      value: d.value,
    }));

    // Leads by source breakdown
    const sourceCount: Record<string, number> = {};
    for (const l of leads) {
      const s = l.source || "سایر";
      sourceCount[s] = (sourceCount[s] || 0) + 1;
    }
    const leadsBySource = Object.entries(sourceCount).map(([source, count]) => {
      const persianNames: Record<string, string> = {
        website: "وب‌سایت",
        ad: "تبلیغات",
        referral: "معرفی",
        phone: "تلفنی",
        email: "ایمیل",
        event: "رویداد",
      };
      return {
        source,
        label: persianNames[source] || source,
        count,
      };
    });

    // 6-Month Sales & Revenue trend
    const monthlyTrends: {
      label: string;
      deals: number;
      orders: number;
      revenue: number;
    }[] = [];
    const monthNames = [
      "دی",
      "بهمن",
      "اسفند",
      "فروردین",
      "اردیبهشت",
      "خرداد",
      "تیر",
      "مرداد",
      "شهریور",
      "مهر",
      "آبان",
      "آذر",
    ];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now - i * 30 * 86_400_000);
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      monthlyTrends.push({ label, deals: 0, orders: 0, revenue: 0 });
    }

    for (const p of wonDeals) {
      const d = new Date(p.updatedAt);
      const mIdx = monthlyTrends.findIndex((m) =>
        m.label.startsWith(monthNames[d.getMonth()]),
      );
      if (mIdx !== -1) {
        monthlyTrends[mIdx].deals += p.amount;
        monthlyTrends[mIdx].revenue += p.amount;
      }
    }

    for (const o of paidOrders) {
      const d = new Date(o.createdAt);
      const mIdx = monthlyTrends.findIndex((m) =>
        m.label.startsWith(monthNames[d.getMonth()]),
      );
      if (mIdx !== -1) {
        monthlyTrends[mIdx].orders += o.total;
        monthlyTrends[mIdx].revenue += o.total;
      }
    }

    // Tickets by Status & Priority
    const ticketsByStatus = [
      {
        status: "open",
        label: "باز",
        count: tickets.filter((t) => t.status === "open").length,
      },
      {
        status: "in_progress",
        label: "در حال بررسی",
        count: tickets.filter((t) => t.status === "in_progress").length,
      },
      {
        status: "resolved",
        label: "حل‌شده",
        count: tickets.filter((t) => t.status === "resolved").length,
      },
      {
        status: "closed",
        label: "بسته‌شده",
        count: tickets.filter((t) => t.status === "closed").length,
      },
    ];

    const ticketsByPriority = [
      {
        priority: "low",
        label: "کم",
        count: tickets.filter((t) => t.priority === "low").length,
      },
      {
        priority: "normal",
        label: "معمولی",
        count: tickets.filter((t) => t.priority === "normal").length,
      },
      {
        priority: "high",
        label: "بالا",
        count: tickets.filter((t) => t.priority === "high").length,
      },
      {
        priority: "urgent",
        label: "بحرانی",
        count: tickets.filter((t) => t.priority === "urgent").length,
      },
    ];

    // Top 5 Accounts by deal volume
    const topAccountsList = accounts
      .map((a) => {
        const accDeals = potentials.filter((p) => p.accountId === a._id);
        const won = accDeals
          .filter((p) => p.stage === "won")
          .reduce((s, p) => s + p.amount, 0);
        const open = accDeals
          .filter((p) => p.stage !== "won" && p.stage !== "lost")
          .reduce((s, p) => s + p.amount, 0);
        return {
          id: a._id,
          name: a.name,
          wonValue: won,
          openValue: open,
          totalValue: won + open,
          dealCount: accDeals.length,
        };
      })
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 5);

    // Lead Conversion Ratio
    const totalLeadsCount = leads.length;
    const qualifiedLeadsCount = leads.filter(
      (l) => l.status === "qualified",
    ).length;
    const convertedLeadsCount = leads.filter(
      (l) => (l as any).convertedToAccountId || l.status === "qualified",
    ).length;
    const conversionRate =
      totalLeadsCount > 0
        ? Math.round((convertedLeadsCount / totalLeadsCount) * 100)
        : 0;

    return {
      kpis: {
        totalRevenue: totalWonAmount + totalPaidOrders,
        wonDealsValue: totalWonAmount,
        openPipelineValue: totalOpenAmount,
        wonDealsCount: wonDeals.length,
        openDealsCount: openDeals.length,
        totalLeads: totalLeadsCount,
        newLeads: leads.filter((l) => l.status === "new").length,
        conversionRate,
        totalAccounts: accounts.length,
        totalContacts: contacts.length,
        activeTickets: tickets.filter(
          (t) => t.status !== "closed" && t.status !== "resolved",
        ).length,
        totalTickets: tickets.length,
        activeCampaigns: campaigns.filter((c) => c.status === "active").length,
        pendingActivities: activities.filter((a) => a.status !== "completed")
          .length,
      },
      funnel: funnelData,
      leadsBySource,
      monthlyTrends,
      ticketsByStatus,
      ticketsByPriority,
      topAccounts: topAccountsList,
    };
  },
});

export const createDashboard = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    config: v.any(),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) throw new Error("Unauthorized");

    const now = Date.now();
    return await ctx.db.insert("customDashboards", {
      name: args.name,
      config: args.config,
      ownerId: me._id,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateDashboard = mutation({
  args: {
    dashboardId: v.id("customDashboards"),
    name: v.string(),
    config: v.any(),
  },
  handler: async (ctx, args) => {
    const dashboard = await ctx.db.get(args.dashboardId);
    if (!dashboard) throw new Error("Not found");

    await ctx.db.patch(args.dashboardId, {
      name: args.name,
      config: args.config,
      updatedAt: Date.now(),
    });
  },
});

export const deleteDashboard = mutation({
  args: {
    dashboardId: v.id("customDashboards"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.dashboardId);
  },
});
