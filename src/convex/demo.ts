/**
 * ماژول demo.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Demo-data seeder for Clubinex.
//
// `seedDemoData` fills every section with realistic Persian sample data so the
// club owner can click through the whole app (dashboard, community, chat,
// inbox, tickets, admin console, call center, customer profiles) and see real
// content instead of empty states.
//
// Idempotent: skips entirely when bookings already exist. The catalog itself
// is seeded separately by `products.seedIfEmpty` (also idempotent) — the boot
// sequence in main.tsx runs it first so bookings/orders can reference items.

import { formatJalali, isoToJalali } from "./helpers";
import { mutation, query } from "./_generated/server";

/** ISO date string for `daysFromNow` days ahead, e.g. "2026-08-24". */
function isoDate(daysFromNow: number) {
  const d = new Date(Date.now() + daysFromNow * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/** Jalali label like "۳ شهریور ۱۴۰۵" for `daysFromNow` days ahead. */
function jalaliLabel(daysFromNow: number) {
  const { jy, jm, jd } = isoToJalali(isoDate(daysFromNow));
  return formatJalali(jy, jm, jd);
}

export const seedDemoData = mutation({
  args: {},
  handler: async (ctx) => {
    // Idempotency guard: only seed once.
    const existingBooking = await ctx.db.query("bookings").take(1);
    if (existingBooking.length > 0) return { seeded: false };

    const now = Date.now();
    const hour = 3_600_000;

    // ---- Demo members (plain users, not log-in accounts) ----
    const mkUser = async (name: string, email: string, phone: string) => {
      const found = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", email))
        .unique();
      if (found) return found._id;
      return await ctx.db.insert("users", {
        name,
        email,
        emailVerificationTime: now - 30 * 24 * hour,
        role: "member",
        isAnonymous: false,
        phone,
      });
    };

    const sara = await mkUser("سارا احمدی", "sara@example.com", "09121234567");
    const ali = await mkUser("علی محمدی", "ali@example.com", "09129876543");
    const negar = await mkUser(
      "نگار کریمی",
      "negar@example.com",
      "09352223344",
    );

    // Club contact: the admin account (for inbox + chat demo).
    const adminUser = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);
    const adminId = adminUser[0]?._id ?? sara;
    const adminName = adminUser[0]?.name || "باشگاه Clubinex";

    // ---- Contacts (CRM / loyalty) ----
    const contactDefs = [
      {
        firstName: "رضا",
        lastName: "نادری",
        company: "شرکت آسمان",
        jobTitle: "مدیرعامل",
        phone: "09121010101",
        email: "reza.naderi@example.com",
        tags: ["VIP", "همکاری تجاری"],
        notes: "مشتری قدیمی؛ سالانه عضویت طلایی تمدید می‌کند.",
        tier: "vip",
      },
      {
        firstName: "مریم",
        lastName: "حسینی",
        company: "",
        jobTitle: "فریلنسر",
        phone: "09122020202",
        email: "maryam.h@example.com",
        tags: ["وفادار"],
        notes: "هر ماه در رویدادها شرکت می‌کند.",
        tier: "loyal",
      },
      {
        firstName: "حسین",
        lastName: "رضایی",
        company: "استودیو رضایی",
        jobTitle: "گرافیست",
        phone: "09123030303",
        email: "hossein.r@example.com",
        tags: [],
        notes: "",
        tier: "regular",
      },
      {
        firstName: "الهام",
        lastName: "صادقی",
        company: "",
        jobTitle: "",
        phone: "09124040404",
        email: "elham.s@example.com",
        tags: ["جذب‌شده از اینستاگرام"],
        notes: "اولین خرید را هنوز انجام نداده.",
        tier: "new",
      },
    ] as const;

    const contactIds: string[] = [];
    for (const c of contactDefs) {
      contactIds.push(
        await ctx.db.insert("contacts", {
          ownerId: adminId,
          firstName: c.firstName,
          lastName: c.lastName,
          company: c.company || undefined,
          jobTitle: c.jobTitle || undefined,
          phone: c.phone,
          email: c.email,
          tags: [...c.tags],
          notes: c.notes || undefined,
          tier: c.tier,
          createdAt: now - 20 * 24 * hour,
          updatedAt: now - 20 * 24 * hour,
        }),
      );
    }

    // ---- Catalog items (Landing seeds them, but seed a few here as a
    // fallback so bookings/orders below never dangle) ----
    const products = await ctx.db.query("products").collect();

    if (!products.length) {
      const samples = [
        {
          name: "جلسه تمرین خصوصی",
          tagline: "یک ساعت تمرین اختصاصی",
          description: "جلسه حضوری یک‌ساعته با مربی ارشد باشگاه.",
          price: 850000,
          category: "جلسات",
          emoji: "🏋️",
          accent: "indigo",
          duration: 60,
          bookable: true,
          featured: true,
          active: true,
        },
        {
          name: "رویداد شب باشگاه",
          tagline: "گردهمایی ماهانه اعضا",
          description: "شب شبکه‌سازی با موسیقی زنده و پذیرایی کامل.",
          price: 450000,
          category: "رویدادها",
          emoji: "🌙",
          accent: "night",
          duration: 180,
          bookable: true,
          featured: true,
          active: true,
        },
        {
          name: "عضویت طلایی Clubinex",
          tagline: "دسترسی کامل برای یک سال",
          description: "رزرو نامحدود، تخفیف همیشگی و رویدادهای اختصاصی.",
          price: 2900000,
          category: "عضویت",
          emoji: "👑",
          accent: "gold",
          duration: undefined,
          bookable: false,
          featured: true,
          active: true,
        },
        {
          name: "تی‌شرت Clubinex",
          tagline: "پوشاک رسمی باشگاه",
          description: "تی‌شرت نخی با لوگوی Clubinex، سایز S تا XXL.",
          price: 390000,
          category: "محصولات",
          emoji: "👕",
          accent: "ink",
          duration: undefined,
          bookable: false,
          featured: false,
          active: true,
        },
        {
          name: "کارت هدیه ۵۰۰ هزار تومانی",
          tagline: "هدیه‌ای برای هر عضوی",
          description: "قابل استفاده برای هر محصول، جلسه یا رویداد.",
          price: 500000,
          category: "محصولات",
          emoji: "🎁",
          accent: "rose",
          duration: undefined,
          bookable: false,
          featured: false,
          active: true,
        },
      ] as const;
      for (const p of samples) {
        await ctx.db.insert("products", {
          ...p,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    const allProducts = await ctx.db.query("products").collect();
    const personalTraining = allProducts.find((p) => p.category === "جلسات");
    const eventNight = allProducts.find((p) => p.emoji === "🌙");
    const gold = allProducts.find((p) => p.emoji === "👑");
    const tshirt = allProducts.find((p) => p.emoji === "👕");
    const giftCard = allProducts.find((p) => p.emoji === "🎁");

    // ---- Bookings ----
    if (personalTraining) {
      await ctx.db.insert("bookings", {
        userId: sara,
        productId: personalTraining._id,
        productName: personalTraining.name,
        date: isoDate(2),
        dateJalali: jalaliLabel(2),
        timeSlot: "۱۶:۰۰",
        notes: "تمرکز روی عضلات مرکزی",
        phone: "09121234567",
        status: "confirmed",
        createdAt: now - 2 * 24 * hour,
      });
      await ctx.db.insert("bookings", {
        userId: sara,
        productId: personalTraining._id,
        productName: personalTraining.name,
        date: isoDate(-9),
        dateJalali: jalaliLabel(-9),
        timeSlot: "۱۰:۰۰",
        status: "completed",
        createdAt: now - 12 * 24 * hour,
      });
    }
    if (eventNight) {
      await ctx.db.insert("bookings", {
        userId: ali,
        productId: eventNight._id,
        productName: eventNight.name,
        date: isoDate(5),
        dateJalali: jalaliLabel(5),
        timeSlot: "۱۹:۰۰",
        phone: "09129876543",
        status: "pending",
        createdAt: now - 1 * 24 * hour,
      });
    }

    // ---- Orders ----
    const orderDefs = [
      gold
        ? {
            user: sara,
            productId: gold._id,
            productName: gold.name,
            quantity: 1,
            total: gold.price,
            status: "paid" as const,
            refId: "۷۲۴۵۹۱۳۸",
          }
        : null,
      tshirt
        ? {
            user: ali,
            productId: tshirt._id,
            productName: tshirt.name,
            quantity: 2,
            total: tshirt.price * 2,
            status: "paid" as const,
            refId: "۷۴۱۲۸۵۰۲",
          }
        : null,
      giftCard
        ? {
            user: negar,
            productId: giftCard._id,
            productName: giftCard.name,
            quantity: 1,
            total: giftCard.price,
            status: "pending" as const,
            refId: undefined,
          }
        : null,
      giftCard
        ? {
            user: sara,
            productId: giftCard._id,
            productName: giftCard.name,
            quantity: 1,
            total: giftCard.price,
            status: "cancelled" as const,
            refId: undefined,
          }
        : null,
    ];
    for (const o of orderDefs) {
      if (!o) continue;
      await ctx.db.insert("orders", {
        userId: o.user,
        productId: o.productId,
        productName: o.productName,
        quantity: o.quantity,
        total: o.total,
        status: o.status,
        authority: o.refId
          ? `A000000000000000000000000000${o.refId}`
          : undefined,
        refId: o.refId,
        createdAt: now - (o.status === "paid" ? 6 : 1) * 24 * hour,
      });
    }

    // ---- Community posts + comments ----
    const post1 = await ctx.db.insert("posts", {
      authorId: sara,
      authorName: "سارا احمدی",
      title: "تجربه‌ام از جلسات تمرین خصوصی",
      body: "سه جلسه رفتم و نتیجه فوق‌العاده بوده. مربی‌ها واقعاً حرفه‌ای‌اند و برنامه دقیقاً با هدف من جلو می‌رود. به همه پیشنهاد می‌کنم حداقل یک جلسه را امتحان کنند.",
      image: undefined,
      createdAt: now - 3 * 24 * hour,
    });
    await ctx.db.insert("comments", {
      postId: post1,
      authorId: ali,
      authorName: "علی محمدی",
      body: "ممنون از اشتراک تجربه! من هم ثبت‌نام کردم.",
      createdAt: now - 2 * 24 * hour,
    });
    await ctx.db.insert("comments", {
      postId: post1,
      authorId: adminId,
      authorName: adminName,
      body: "سارا جان ممنون! خوشحالیم که راضی هستی 🌟",
      createdAt: now - 1 * 24 * hour,
    });

    const post2 = await ctx.db.insert("posts", {
      authorId: ali,
      authorName: "علی محمدی",
      title: "پیشنهاد: شب‌های کافه‌نشینی اعضا",
      body: "چرا یک برنامه ماهانه کافه‌نشینی برای اعضا نداشته باشیم؟ محیط راحت‌تر از رویدادهای رسمی و فرصت خوبی برای آشنایی بیشتر.",
      image: undefined,
      createdAt: now - 5 * 24 * hour,
    });
    await ctx.db.insert("comments", {
      postId: post2,
      authorId: negar,
      authorName: "نگار کریمی",
      body: "ایده عالی‌ای است، حتماً شرکت می‌کنم!",
      createdAt: now - 4 * 24 * hour,
    });

    await ctx.db.insert("posts", {
      authorId: negar,
      authorName: "نگار کریمی",
      title: "معرفی کتابی که این ماه خواندم",
      body: "کتاب «قدرت عادت» را تمام کردم؛ ترکیبش با جلسات مشاوره باشگاه خیلی به‌دردبخور بود. اگر کسی کتاب خوبی معرفی کند ممنون می‌شوم.",
      image: undefined,
      createdAt: now - 7 * 24 * hour,
    });

    // ---- Member-to-member chat (one conversation includes the admin) ----
    const conv1 = await ctx.db.insert("conversations", {
      participants: [sara, ali],
      lastMessageAt: now - 5 * hour,
      lastMessage: "باشه، آخر هفته می‌بینمت",
      createdAt: now - 6 * 24 * hour,
    });
    await ctx.db.insert("directMessages", {
      conversationId: conv1,
      senderId: ali,
      body: "سلام سارا! برای رویداد شب باشگاه ثبت‌نام کردی؟",
      read: true,
      createdAt: now - 6 * hour,
    });
    await ctx.db.insert("directMessages", {
      conversationId: conv1,
      senderId: sara,
      body: "آره، بلیت گرفتم. تو چطور؟",
      read: true,
      createdAt: now - 5 * hour + 30 * 60_000,
    });
    await ctx.db.insert("directMessages", {
      conversationId: conv1,
      senderId: ali,
      body: "باشه، آخر هفته می‌بینمت",
      read: false,
      createdAt: now - 5 * hour,
    });

    const conv2 = await ctx.db.insert("conversations", {
      participants: [sara, adminId],
      lastMessageAt: now - 1 * hour,
      lastMessage: "ممنون از پاسخ‌گویی سریع‌تان",
      createdAt: now - 2 * 24 * hour,
    });
    await ctx.db.insert("directMessages", {
      conversationId: conv2,
      senderId: sara,
      body: "سلام، در مورد تمدید عضویتم سوال داشتم.",
      read: true,
      createdAt: now - 2 * hour,
    });
    await ctx.db.insert("directMessages", {
      conversationId: conv2,
      senderId: adminId,
      body: "سلام سارا جان، در خدمتیم. چه سوالی دارید؟",
      read: true,
      createdAt: now - 1 * hour + 30 * 60_000,
    });
    await ctx.db.insert("directMessages", {
      conversationId: conv2,
      senderId: sara,
      body: "ممنون از پاسخ‌گویی سریع‌تان",
      read: false,
      createdAt: now - 1 * hour,
    });

    // ---- Inbox (member ↔ club messages) ----
    await ctx.db.insert("messages", {
      senderId: sara,
      recipientId: adminId,
      senderName: "سارا احمدی",
      body: "سلام، مهلت استفاده از کارت هدیه‌ام تا کی است؟",
      read: false,
      createdAt: now - 8 * hour,
    });
    await ctx.db.insert("messages", {
      senderId: adminId,
      recipientId: sara,
      senderName: adminName,
      body: "سلام، کارت‌های هدیه یک سال اعتبار دارند.",
      read: true,
      createdAt: now - 7 * hour,
    });
    await ctx.db.insert("messages", {
      senderId: negar,
      recipientId: adminId,
      senderName: "نگار کریمی",
      body: "برای ورکشاپ بازاریابی ظرفیت باقی مانده؟",
      read: false,
      createdAt: now - 3 * hour,
    });

    // ---- Support tickets ----
    const ticket1 = await ctx.db.insert("tickets", {
      userId: sara,
      authorName: "سارا احمدی",
      subject: "مشکل در پرداخت آنلاین",
      body: "موقع پرداخت عضویت طلایی، درگاه بعد از وارد کردن اطلاعات کارت خطا داد و پول کسر نشد. لطفاً بررسی کنید.",
      status: "in_progress",
      priority: "urgent",
      createdAt: now - 26 * hour,
      updatedAt: now - 20 * hour,
    });
    await ctx.db.insert("ticketReplies", {
      ticketId: ticket1,
      senderId: adminId,
      senderName: adminName,
      body: "سلام، بررسی کردیم؛ تراکنش انجام نشده و هیچ مبلغی کسر نشده. می‌توانید دوباره اقدام کنید.",
      read: false,
      createdAt: now - 20 * hour,
    });

    await ctx.db.insert("tickets", {
      userId: ali,
      authorName: "علی محمدی",
      subject: "درخواست تغییر ساعت رزرو",
      body: "رزرو شب باشگاه را دارم ولی ساعت ۱۹ برایم مناسب نیست. امکان تغییر هست؟",
      status: "open",
      priority: "normal",
      createdAt: now - 4 * hour,
      updatedAt: now - 4 * hour,
    });

    const ticket3 = await ctx.db.insert("tickets", {
      userId: negar,
      authorName: "نگار کریمی",
      subject: "پیشنهاد برنامه جدید",
      body: "پیشنهاد می‌کنم کلاس‌های یوگا صبح جمعه اضافه کنید.",
      status: "resolved",
      priority: "low",
      createdAt: now - 10 * 24 * hour,
      updatedAt: now - 8 * 24 * hour,
    });
    await ctx.db.insert("ticketReplies", {
      ticketId: ticket3,
      senderId: adminId,
      senderName: adminName,
      body: "پیشنهادتان ثبت شد و در برنامه فصل بعد لحاظ می‌کنیم. ممنون!",
      read: true,
      createdAt: now - 8 * 24 * hour,
    });

    // ---- Call center log ----
    await ctx.db.insert("callLogs", {
      direction: "inbound",
      callerNumber: "09121010101",
      contactId: contactIds[0] as never,
      contactName: "رضا نادری",
      notes: "پیگیری تمدید قرارداد همکاری",
      status: "completed",
      duration: 420,
      createdAt: now - 2 * 24 * hour,
    });
    await ctx.db.insert("callLogs", {
      direction: "inbound",
      callerNumber: "09127778899",
      contactId: undefined,
      contactName: undefined,
      notes: "پرسش درباره قیمت عضویت",
      status: "missed",
      duration: undefined,
      createdAt: now - 1 * 24 * hour,
    });
    await ctx.db.insert("callLogs", {
      direction: "outbound",
      callerNumber: "09129876543",
      contactId: undefined,
      contactName: "علی محمدی",
      notes: "یادآوری رویداد شب باشگاه",
      status: "completed",
      duration: 95,
      createdAt: now - 6 * hour,
    });
    await ctx.db.insert("callLogs", {
      direction: "inbound",
      callerNumber: "09124040404",
      contactId: contactIds[3] as never,
      contactName: "الهام صادقی",
      notes: "ثبت‌نام آزمایشی در سامانه",
      status: "simulated",
      duration: undefined,
      createdAt: now - 2 * hour,
    });

    // ---- Audit trail ----
    const audit = [
      {
        action: "booking.confirmed",
        entity: "bookings",
        details: "جلسه تمرین خصوصی",
      },
      {
        action: "order.paid",
        entity: "orders",
        details: "عضویت طلایی Clubinex",
      },
      {
        action: "ticket.admin_replied",
        entity: "tickets",
        details: "مشکل در پرداخت آنلاین",
      },
      {
        action: "contact.created",
        entity: "contacts",
        details: "رضا نادری (VIP)",
      },
      {
        action: "settings.updated",
        entity: "settings",
        details: "accent → indigo",
      },
    ];
    for (const a of audit) {
      await ctx.db.insert("auditLogs", {
        actorId: adminId as never,
        actorName: adminName,
        action: a.action,
        entity: a.entity,
        entityId: undefined,
        details: a.details,
        createdAt: now - Math.floor(Math.random() * 5) * hour,
      });
    }

    return { seeded: true };
  },
});

const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/** ISO "YYYY-MM-DD" (local) for an epoch-ms timestamp. */
function isoOf(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/**
 * Public aggregate stats for the pre-login landing page.
 *
 * Everything here is a live rollup over real tables (members, paid orders,
 * bookings, open support chats) — nothing hardcoded — so the landing's
 * preview cards, hero counters and sales chart update as the club grows.
 */
export const landingStats = query({
  args: {},
  handler: async (ctx) => {
    const [orders, bookings, chats, users] = await Promise.all([
      ctx.db.query("orders").collect(),
      ctx.db.query("bookings").collect(),
      ctx.db.query("supportConversations").collect(),
      ctx.db.query("users").collect(),
    ]);

    const paid = orders.filter((o) => o.status === "paid");
    const totalRevenue = paid.reduce((sum, o) => sum + o.total, 0);
    const memberCount = users.filter((u) => u.role === "member").length;

    const todayISO = isoOf(Date.now());
    const bookingsToday = bookings.filter(
      (b) => b.date === todayISO && b.status !== "cancelled",
    ).length;

    // Nearest upcoming booking (confirmed or pending, soonest date first).
    const upcoming = bookings
      .filter((b) => b.status === "confirmed" || b.status === "pending")
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const nextBooking = upcoming[0]
      ? {
          productName: upcoming[0].productName,
          timeSlot: upcoming[0].timeSlot,
          dateJalali: upcoming[0].dateJalali,
        }
      : null;

    const openChats = chats.filter(
      (c) => c.status === "open" || c.status === "claimed",
    ).length;

    // Paid orders per month for the last six Jalali months (chart bars).
    const { jy, jm } = isoToJalali(todayISO);
    const monthlyOrders: { label: string; count: number }[] = [];
    for (let back = 5; back >= 0; back -= 1) {
      let month = jm - back;
      let year = jy;
      while (month < 1) {
        month += 12;
        year -= 1;
      }
      const key = `${year}/${month}`;
      const count = paid.filter((o) => {
        const oj = isoToJalali(isoOf(o.createdAt));
        return `${oj.jy}/${oj.jm}` === key;
      }).length;
      monthlyOrders.push({ label: JALALI_MONTHS[month - 1], count });
    }

    return {
      memberCount,
      totalRevenue,
      paidOrders: paid.length,
      bookingsToday,
      nextBooking,
      openChats,
      monthlyOrders,
    };
  },
});
