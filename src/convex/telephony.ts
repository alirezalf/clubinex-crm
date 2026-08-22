/**
 * ماژول telephony.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { v } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { isAdminUser, isStaffUser } from "./helpers";
import { logAudit } from "./security";

/** Normalize a phone number for caller-ID matching (digits only). */
export function normalizePhone(phone: string) {
  return phone
    .replace(/\D/g, "")
    .replace(/^(00|98|0)/, "")
    .replace(/^9/, "9");
}

/** Admin: recent call log. */
export const listCallLogs = query({
  args: {},
  handler: async (ctx) => {
    if (!(await isAdminUser(ctx))) return null;
    return await ctx.db
      .query("callLogs")
      .withIndex("by_created")
      .order("desc")
      .take(100);
  },
});

// ---- internal helpers (actions / webhooks have no direct db access) ----

/** Match a caller number against contacts — for the inbound webhook. */
export const matchContactForWebhook = internalQuery({
  args: { phone: v.string() },
  handler: async (ctx, args) => {
    const normalized = normalizePhone(args.phone);
    if (!normalized) return null;

    const contacts = await ctx.db.query("contacts").collect();
    const found = contacts.find((c) => {
      if (!c.phone) return false;
      return normalizePhone(c.phone) === normalized;
    });
    return found
      ? { _id: found._id, name: `${found.firstName} ${found.lastName}` }
      : null;
  },
});

export const recordCall = internalMutation({
  args: {
    direction: v.union(v.literal("inbound"), v.literal("outbound")),
    callerNumber: v.string(),
    contactId: v.optional(v.id("contacts")),
    contactName: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: v.optional(v.string()),
    duration: v.optional(v.number()),
    twilioSid: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("callLogs", {
      direction: args.direction,
      callerNumber: args.callerNumber,
      contactId: args.contactId,
      contactName: args.contactName,
      notes: args.notes,
      status: args.status,
      duration: args.duration,
      twilioSid: args.twilioSid,
      createdAt: Date.now(),
    });
  },
});

/** Update a call log by its Twilio call SID (status webhook). */
export const updateCallStatus = internalMutation({
  args: {
    twilioSid: v.string(),
    status: v.optional(v.string()),
    duration: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const logs = await ctx.db
      .query("callLogs")
      .filter((q) => q.eq(q.field("twilioSid"), args.twilioSid))
      .collect();
    for (const log of logs) {
      await ctx.db.patch(log._id, {
        status: args.status || log.status,
        duration:
          args.duration && args.duration > 0 ? args.duration : log.duration,
      });
    }
  },
});

// ---- public API ----

/** Admin: manually record a call (useful when no telephony provider is set). */
export const logCall = mutation({
  args: {
    direction: v.union(v.literal("inbound"), v.literal("outbound")),
    callerNumber: v.string(),
    contactId: v.optional(v.id("contacts")),
    contactName: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: v.optional(v.string()),
    duration: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (!(await isAdminUser(ctx))) throw new Error("Admins only");

    const id = await ctx.db.insert("callLogs", {
      direction: args.direction,
      callerNumber: args.callerNumber,
      contactId: args.contactId,
      contactName: args.contactName,
      notes: args.notes,
      status: args.status,
      duration: args.duration,
      twilioSid: undefined,
      createdAt: Date.now(),
    });
    await logAudit(ctx, {
      action: "call.logged",
      entity: "callLogs",
      entityId: id,
      details: `${args.direction === "inbound" ? "ورودی" : "خروجی"} ${args.callerNumber}`,
    });
    return id;
  },
});

/** Match a caller number against the club's contacts (caller ID lookup). */
export const matchContact = query({
  args: { phone: v.string() },
  handler: async (ctx, { phone }) => {
    if (!(await isAdminUser(ctx))) return null;

    const normalized = normalizePhone(phone);
    if (!normalized) return null;

    const contacts = await ctx.db.query("contacts").collect();
    const found = contacts.find((c) => {
      if (!c.phone) return false;
      return normalizePhone(c.phone) === normalized;
    });
    return found
      ? { _id: found._id, name: `${found.firstName} ${found.lastName}` }
      : null;
  },
});

/**
 * Staff: caller-ID lookup — match a phone number against contacts and the
 * linked member account. The frontend then opens the full history via
 * `contacts.history`, so a rep sees the caller's past in one click.
 */
export const callerLookup = query({
  args: { phone: v.string() },
  handler: async (ctx, { phone }) => {
    if (!(await isStaffUser(ctx))) return null;

    const normalized = normalizePhone(phone);
    if (!normalized) return null;

    const contacts = await ctx.db.query("contacts").collect();
    const matched = contacts.filter((c) => {
      if (!c.phone) return false;
      return normalizePhone(c.phone) === normalized;
    });

    const users = await ctx.db.query("users").collect();
    const member =
      users.find(
        (u) =>
          !u.isAnonymous && u.phone && normalizePhone(u.phone) === normalized,
      ) ?? null;

    return {
      matched: matched.length > 0 || member !== null,
      contacts: matched.map((c) => ({
        _id: c._id,
        name: `${c.firstName} ${c.lastName}`,
        phone: c.phone ?? null,
        email: c.email ?? null,
        company: c.company ?? null,
        jobTitle: c.jobTitle ?? null,
        tier: c.tier ?? null,
      })),
      member: member
        ? {
            _id: member._id,
            name: member.name ?? null,
            email: member.email ?? null,
            phone: member.phone ?? null,
          }
        : null,
    };
  },
});

function toBase64(str: string) {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = new TextEncoder().encode(str);
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = bytes[i + 1];
    const b3 = bytes[i + 2];
    const c1 = b1 >> 2;
    const c2 = ((b1 & 3) << 4) | (b2 >> 4);
    const c3 = b2 !== undefined ? ((b2 & 15) << 2) | (b3 >> 6) : 64;
    const c4 = b3 !== undefined ? b3 & 63 : 64;
    result +=
      chars[c1] +
      chars[c2] +
      (c3 === 64 ? "=" : chars[c3]) +
      (c4 === 64 ? "=" : chars[c4]);
  }
  return result;
}

/**
 * Place an outbound call via Twilio. Falls back to a simulated call log when
 * Twilio credentials are not configured, so the CRM keeps working in demo.
 */
export const placeOutboundCall = action({
  args: {
    phone: v.string(),
    contactId: v.optional(v.id("contacts")),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ simulated: boolean; callLogId: string; sid?: string }> => {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_PHONE_NUMBER;

    const limit = await ctx.runMutation(internal.security.consume, {
      kind: "call",
      subject: args.phone,
    });
    if (!limit.ok) {
      throw new Error(
        `محدودیت نرخ: کمی بعد دوباره تلاش کنید (${Math.ceil(limit.retryAfter / 1000)} ثانیه)`,
      );
    }

    if (!sid || !token || !from) {
      const id = (await ctx.runMutation(internal.telephony.recordCall, {
        direction: "outbound",
        callerNumber: args.phone,
        contactId: args.contactId,
        notes: "تماس شبیه‌سازی‌شده — Twilio پیکربندی نشده است",
        status: "simulated",
      })) as string;
      return { simulated: true, callLogId: id };
    }

    const form = new URLSearchParams({
      To: args.phone,
      From: from,
      Twiml:
        '<Response><Say language="fa-IR">سلام، با باشگاه Clubinex در تماس هستید. لطفاً منتظر بمانید.</Say></Response>',
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${toBase64(`${sid}:${token}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form,
      },
    );
    const data = (await res.json()) as {
      sid?: string;
      message?: string;
      status?: number;
    };

    if (!res.ok) {
      throw new Error(data.message || "خطا در برقراری تماس با Twilio");
    }

    const id = (await ctx.runMutation(internal.telephony.recordCall, {
      direction: "outbound",
      callerNumber: args.phone,
      contactId: args.contactId,
      status: "ringing",
      twilioSid: data.sid,
    })) as string;
    return { simulated: false, callLogId: id, sid: data.sid };
  },
});
