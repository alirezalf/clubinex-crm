/**
 * ماژول crmSeed.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// CRM demo data (Vtiger-style): accounts, leads, potentials (pipeline),
// and activities. Idempotent — skips when leads already exist.

import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const isoDate = (daysFromNow: number) => {
  const d = new Date(Date.now() + daysFromNow * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
};

export const seedCrmDemo = mutation({
  args: {},
  handler: async (ctx) => {
    const existingLead = await ctx.db.query("leads").take(1);
    if (existingLead.length > 0) return { seeded: false };

    const admin = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);
    const ownerId = admin[0]?._id;
    if (!ownerId) return { seeded: false };

    const now = Date.now();
    const day = 86_400_000;

    // ---- Accounts (شرکت‌ها) ----
    const accDefs = [
      {
        name: "شرکت آسمان",
        industry: "فناوری اطلاعات",
        website: "aseman-co.ir",
        phone: "02188776655",
        email: "info@aseman-co.ir",
        employees: 120,
        annualRevenue: 8500000000,
        notes: "مشتری قدیمی؛ قرارداد پشتیبانی سالانه.",
      },
      {
        name: "استودیو رضایی",
        industry: "طراحی",
        website: "rezaei.studio",
        phone: "02155667788",
        email: "hello@rezaei.studio",
        employees: 8,
        annualRevenue: 900000000,
        notes: "",
      },
      {
        name: "رستوران لوتوس",
        industry: "رستوران‌داری",
        website: "lotus-rest.ir",
        phone: "02122334455",
        email: "sales@lotus-rest.ir",
        employees: 45,
        annualRevenue: 3200000000,
        notes: "در حال مذاکره برای طرح وفاداری مشتریان.",
      },
      {
        name: "فروشگاه ارقام",
        industry: "خرده‌فروشی",
        website: "argham-shop.com",
        phone: "09123098765",
        email: "info@argham-shop.com",
        employees: 15,
        annualRevenue: 1500000000,
        notes: "",
      },
    ];
    const accountIds: Id<"accounts">[] = [];
    for (const a of accDefs) {
      accountIds.push(
        await ctx.db.insert("accounts", {
          ...a,
          ownerId,
          createdAt: now - 40 * day,
          updatedAt: now - 40 * day,
        }),
      );
    }

    // ---- Leads (سرنخ‌ها) ----
    const leadDefs = [
      {
        firstName: "کامران",
        lastName: "توکلی",
        company: "هولدینگ پیشرو",
        title: "مدیر بازاریابی",
        phone: "09125556677",
        email: "k.tavakoli@example.com",
        website: "pishro-holding.ir",
        source: "website",
        status: "new",
        notes: "فرم وب‌سایت را پر کرده؛ درخواست دموی سامانه.",
      },
      {
        firstName: "لیلا",
        lastName: "موسوی",
        company: "کلینیک مهر",
        title: "مدیر کلینیک",
        phone: "09121112233",
        email: "l.mousavi@example.com",
        website: "mehrclinic.ir",
        source: "ad",
        status: "contacted",
        notes: "از تبلیغات اینستاگرام؛ دو بار تماس گرفته شده.",
      },
      {
        firstName: "امید",
        lastName: "قاسمی",
        company: "آکادمی رشد",
        title: "بنیان‌گذار",
        phone: "09357778899",
        email: "o.ghasemi@example.com",
        website: "roshd.academy",
        source: "referral",
        status: "qualified",
        notes: "معرفی‌شده توسط رضا نادری؛ آماده جلسه.",
      },
      {
        firstName: "شیرین",
        lastName: "کاظمی",
        company: "مجتمع گلستان",
        title: "",
        phone: "09124445566",
        email: "s.kazemi@example.com",
        source: "event",
        status: "new",
        notes: "کارت ویزیت در رویداد شب باشگاه.",
      },
      {
        firstName: "بهرام",
        lastName: "شفیعی",
        company: "",
        title: "",
        phone: "09126667788",
        email: "b.shafiei@example.com",
        source: "phone",
        status: "unqualified",
        notes: "بودجه کافی ندارد؛ فعلاً پیگیری نمی‌شود.",
      },
    ];
    const leadIds: string[] = [];
    for (const l of leadDefs) {
      leadIds.push(
        await ctx.db.insert("leads", {
          ...l,
          ownerId,
          createdAt: now - (l.status === "new" ? 2 : 12) * day,
          updatedAt: now - 2 * day,
        }),
      );
    }

    // ---- Potentials (فرصت‌های فروش / pipeline) ----
    const potDefs = [
      {
        name: "پشتیبانی سالانه هلدینگ پیشرو",
        accountId: undefined as Id<"accounts"> | undefined,
        amount: 48000000,
        stage: "initial",
        expectedClose: isoDate(30),
        nextStep: "ارسال بروشور خدمات",
      },
      {
        name: "سامانه وفاداری کلینیک مهر",
        accountId: undefined as Id<"accounts"> | undefined,
        amount: 26000000,
        stage: "needs_analysis",
        expectedClose: isoDate(21),
        nextStep: "جلسه تحلیل نیاز با مدیر کلینیک",
      },
      {
        name: "طرح وفاداری رستوران لوتوس",
        accountId: accountIds[2],
        amount: 54000000,
        stage: "negotiation",
        expectedClose: isoDate(10),
        nextStep: "ارسال قرارداد نهایی",
      },
      {
        name: "پکیج آموزش کارکنان آکادمی رشد",
        accountId: undefined as Id<"accounts"> | undefined,
        amount: 19000000,
        stage: "proposal",
        expectedClose: isoDate(14),
        nextStep: "پیگیری تصویب پیشنهاد",
      },
      {
        name: "عضویت سازمانی فروشگاه ارقام",
        accountId: accountIds[3],
        amount: 32000000,
        stage: "qualified",
        expectedClose: isoDate(25),
        nextStep: "معرفی به مدیر فروش",
      },
      {
        name: "بازطراحی سایت استودیو رضایی",
        accountId: accountIds[1],
        amount: 15000000,
        stage: "won",
        expectedClose: isoDate(-20),
        nextStep: "شروع پروژه",
      },
      {
        name: "تبلیغات در رویدادهای باشگاه",
        accountId: accountIds[0],
        amount: 11000000,
        stage: "lost",
        expectedClose: isoDate(-8),
        nextStep: "ارسال پیشنهاد فصلی بعد",
      },
    ];
    for (const p of potDefs) {
      await ctx.db.insert("potentials", {
        name: p.name,
        accountId: p.accountId,
        contactId: undefined,
        amount: p.amount,
        stage: p.stage,
        probability:
          p.stage === "won"
            ? 100
            : p.stage === "lost"
              ? 0
              : p.stage === "initial"
                ? 10
                : p.stage === "qualified"
                  ? 25
                  : p.stage === "needs_analysis"
                    ? 45
                    : p.stage === "proposal"
                      ? 70
                      : 90,
        expectedClose: p.expectedClose,
        nextStep: p.nextStep,
        ownerId,
        notes: undefined,
        createdAt: now - 30 * day,
        updatedAt:
          p.stage === "won" || p.stage === "lost"
            ? now - 8 * day
            : now - 1 * day,
      });
    }

    // ---- Activities (وظایف / جلسات / تماس‌ها) ----
    const actDefs = [
      {
        type: "task" as const,
        subject: "پیگیری پیشنهاد آکادمی رشد",
        description: "تماس بگیرید و نتیجه جلسه را در سامانه ثبت کنید.",
        status: "planned" as const,
        priority: "high" as const,
        dueAt: now + 1 * day,
      },
      {
        type: "meeting" as const,
        subject: "جلسه با مدیر کلینیک مهر",
        description: "تحلیل نیاز سامانه وفاداری — دفتر کلینیک.",
        status: "planned" as const,
        priority: "high" as const,
        dueAt: now + 2 * day + 3 * 3_600_000,
      },
      {
        type: "call" as const,
        subject: "تماس با رستوران لوتوس",
        description: "بررسی بازخورد قرارداد نهایی.",
        status: "in_progress" as const,
        priority: "normal" as const,
        dueAt: now + 4 * 3_600_000,
      },
      {
        type: "task" as const,
        subject: "ارسال بروشور به هلدینگ پیشرو",
        description: "نسخه PDF + لینک دمو را ایمیل کنید.",
        status: "planned" as const,
        priority: "normal" as const,
        dueAt: now + 3 * day,
      },
      {
        type: "call" as const,
        subject: "تماس با لیلا موسوی",
        description: "معرفی اولیه و تعیین وقت جلسه.",
        status: "completed" as const,
        priority: "normal" as const,
        dueAt: now - 2 * day,
      },
      {
        type: "task" as const,
        subject: "به‌روزرسانی داده‌های فروشگاه ارقام",
        description: "اطلاعات تماس و سقف اعتبار را بررسی کنید.",
        status: "deferred" as const,
        priority: "low" as const,
        dueAt: now - 3 * day,
      },
    ];
    for (const a of actDefs) {
      await ctx.db.insert("activities", {
        ...a,
        ownerId,
        createdAt: now - 4 * day,
      });
    }

    return { seeded: true, accounts: accountIds.length, leads: leadIds.length };
  },
});

/** Seed quotes, invoices, campaigns, workflows and email templates. */
export const seedSalesDemo = mutation({
  args: {},
  handler: async (ctx) => {
    const existingQuote = await ctx.db.query("quotes").take(1);
    if (existingQuote.length > 0) return { seeded: false };

    const admin = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);
    const ownerId = admin[0]?._id;
    if (!ownerId) return { seeded: false };

    const now = Date.now();
    const day = 86_400_000;
    const accounts = await ctx.db.query("accounts").collect();
    const accountId = accounts[0]?._id;
    const potentials = await ctx.db.query("potentials").collect();
    const potentialId = potentials[0]?._id;
    const orders = await ctx.db.query("orders").collect();
    const paidOrder = orders.find((o) => o.status === "paid");

    // ---- Quotes (پیش‌فاکتور) ----
    await ctx.db.insert("quotes", {
      quoteNumber: "PF-0001",
      name: "پیش‌فاکتور پشتیبانی سالانه هلدینگ پیشرو",
      potentialId,
      accountId,
      contactId: undefined,
      total: 48000000,
      status: "sent",
      validUntil: new Date(now + 14 * day).toISOString().slice(0, 10),
      notes: "شامل ۱۲ ماه پشتیبانی و ۴ جلسه مشاوره حضوری.",
      ownerId,
      createdAt: now - 5 * day,
      updatedAt: now - 5 * day,
    });
    await ctx.db.insert("quotes", {
      quoteNumber: "PF-0002",
      name: "پیش‌فاکتور طرح وفاداری رستوران لوتوس",
      potentialId: undefined,
      accountId: accounts[2]?._id,
      contactId: undefined,
      total: 54000000,
      status: "draft",
      validUntil: new Date(now + 20 * day).toISOString().slice(0, 10),
      notes: "در حال مذاکره روی شرایط پرداخت.",
      ownerId,
      createdAt: now - 2 * day,
      updatedAt: now - 2 * day,
    });

    // ---- Invoices (فاکتور) ----
    if (paidOrder) {
      const customer = paidOrder.userId
        ? await ctx.db.get(paidOrder.userId)
        : null;
      await ctx.db.insert("invoices", {
        invoiceNumber: "F-0001",
        orderId: paidOrder._id,
        userId: paidOrder.userId,
        customerName: customer?.name || customer?.email || "مشتری باشگاه",
        total: paidOrder.total,
        status: "paid",
        dueAt: now + 7 * day,
        paidAt: now - 3 * day,
        createdAt: now - 3 * day,
      });
    }

    // ---- Campaigns (کمپین) ----
    const campaignIds: string[] = [];
    const campDefs = [
      {
        name: "کمپین پاییزی عضویت طلایی",
        type: "email",
        status: "active",
        budget: 5000000,
        expectedRevenue: 60000000,
        actualCost: 1200000,
        startDate: new Date(now - 5 * day).toISOString().slice(0, 10),
        endDate: new Date(now + 25 * day).toISOString().slice(0, 10),
        notes: "ارسال ایمیل به اعضای پایه برای ارتقا.",
      },
      {
        name: "تبلیغ اینستاگرامی معرفی باشگاه",
        type: "social",
        status: "completed",
        budget: 8000000,
        expectedRevenue: 35000000,
        actualCost: 6200000,
        startDate: new Date(now - 40 * day).toISOString().slice(0, 10),
        endDate: new Date(now - 10 * day).toISOString().slice(0, 10),
        notes: "۳ سرنخ جدید جذب شد.",
      },
      {
        name: "پیامک رویداد شب باشگاه",
        type: "sms",
        status: "planned",
        budget: 1500000,
        expectedRevenue: 9000000,
        actualCost: 0,
        startDate: new Date(now + 7 * day).toISOString().slice(0, 10),
        endDate: new Date(now + 10 * day).toISOString().slice(0, 10),
        notes: "ارسال به اعضای شهر تهران.",
      },
    ];
    for (const c of campDefs) {
      campaignIds.push(
        await ctx.db.insert("campaigns", {
          ...c,
          ownerId,
          createdAt: now - 20 * day,
          updatedAt: now - 20 * day,
        }),
      );
    }

    // Link the website-sourced lead to the social campaign (as a converted lead).
    const leads = await ctx.db.query("leads").collect();
    const websiteLead = leads.find((l) => l.source === "website");
    if (websiteLead && campaignIds[1]) {
      await ctx.db.patch(websiteLead._id, {
        campaignId: campaignIds[1] as never,
      });
    }

    // ---- Workflows (گردش‌کار) ----
    await ctx.db.insert("workflowRules", {
      name: "پیگیری خودکار سرنخ وب‌سایت",
      module: "lead",
      trigger: "created",
      condition: "source=website",
      action: "create_activity",
      actionSubject: "تماس با سرنخ وب‌سایت",
      actionBody: "طبق گردش‌کار، ظرف ۲۴ ساعت با این سرنخ تماس بگیرید.",
      active: true,
      createdAt: now - 30 * day,
    });
    await ctx.db.insert("workflowRules", {
      name: "اطلاع‌رسانی ایمیل تیکت فوری",
      module: "ticket",
      trigger: "created",
      condition: "priority=urgent",
      action: "send_email",
      actionSubject: "تیکت فوری جدید ثبت شد",
      actionBody: "یک تیکت با اولویت فوری در سامانه ثبت شده است.",
      active: true,
      createdAt: now - 30 * day,
    });

    // ---- Email templates (قالب ایمیل) ----
    await ctx.db.insert("emailTemplates", {
      name: "خوش‌آمدگویی عضو جدید",
      subject: "به باشگاه Clubinex خوش آمدید",
      body: "سلام، به خانواده باشگاه خوش آمدید! از کاتالوگ دیدن کنید و اولین رزرو خود را انجام دهید.",
      createdAt: now - 30 * day,
      updatedAt: now - 30 * day,
    });
    await ctx.db.insert("emailTemplates", {
      name: "یادآوری رویداد",
      subject: "یادآوری: رویداد پیش رو",
      body: "رویداد باشگاه در پیش است؛ جزئیات را در داشبورد خود ببینید.",
      createdAt: now - 25 * day,
      updatedAt: now - 25 * day,
    });

    return { seeded: true };
  },
});
