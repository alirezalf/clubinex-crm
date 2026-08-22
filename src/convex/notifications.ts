/**
 * ماژول notifications.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "./_generated/api";
import { v } from "convex/values";
import { action } from "./_generated/server";

/**
 * Transactional messaging layer.
 * - Email goes through Resend (RESEND_API_KEY, optional RESEND_FROM_EMAIL).
 * - SMS goes through Kavenegar (KAVENEGAR_API_KEY, optional KAVENEGAR_SENDER).
 * Both are no-ops (returning { sent: false, reason: "no-key" }) until the
 * matching keys exist in the project's Keys/API keys tab, so the app works
 * in demo mode without any external credentials.
 */

export const sendEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
  },
  handler: async (_ctx, args) => {
    const key = process.env.RESEND_API_KEY;
    if (!key) return { sent: false, reason: "no-key" };
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from:
            process.env.RESEND_FROM_EMAIL || "Clubinex <onboarding@resend.dev>",
          to: [args.to],
          subject: args.subject,
          html: args.html,
        }),
      });
      const data = (await res.json()) as { id?: string };
      return { sent: res.ok, id: data.id ?? null };
    } catch (error) {
      return {
        sent: false,
        error: error instanceof Error ? error.message : "unknown",
      };
    }
  },
});

export const sendSms = action({
  args: {
    to: v.string(),
    text: v.string(),
  },
  handler: async (_ctx, args) => {
    const key = process.env.KAVENEGAR_API_KEY;
    if (!key) return { sent: false, reason: "no-key" };
    try {
      const params = new URLSearchParams({
        receptor: args.to,
        message: args.text,
        sender: process.env.KAVENEGAR_SENDER || "",
      });
      const res = await fetch(
        `https://api.kavenegar.com/v1/${key}/sms/send.json`,
        {
          method: "POST",
          body: params,
        },
      );
      return { sent: res.ok, status: res.status };
    } catch (error) {
      return {
        sent: false,
        error: error instanceof Error ? error.message : "unknown",
      };
    }
  },
});

/** Fire both channels for a booking confirmation. */
export const sendBookingConfirmation = action({
  args: {
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    productName: v.string(),
    dateJalali: v.string(),
    timeSlot: v.string(),
  },
  handler: async (ctx, args) => {
    const results: Record<string, unknown> = {};

    if (args.email) {
      results.email = await ctx.runAction(api.notifications.sendEmail, {
        to: args.email,
        subject: `تأیید رزرو: ${args.productName} — Clubinex`,
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f4f7ff; border-radius: 16px;">
            <h2 style="color: #4f46e5; margin-top: 0;">باشگاه Clubinex</h2>
            <p>رزرو شما با موفقیت ثبت شد:</p>
            <table style="width: 100%; background: #fff; border-radius: 12px; padding: 16px;">
              <tr><td style="padding: 6px 0; color: #64748b;">خدمت</td><td style="font-weight: bold;">${args.productName}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">تاریخ</td><td style="font-weight: bold;">${args.dateJalali}</td></tr>
              <tr><td style="padding: 6px 0; color: #64748b;">ساعت</td><td style="font-weight: bold;">${args.timeSlot}</td></tr>
            </table>
            <p style="color: #64748b; font-size: 13px;">جزئیات بیشتر را در داشبورد Clubinex ببینید.</p>
          </div>`,
      });
    }

    if (args.phone) {
      results.sms = await ctx.runAction(api.notifications.sendSms, {
        to: args.phone,
        text: `Clubinex: رزرو "${args.productName}" برای ${args.dateJalali} ساعت ${args.timeSlot} ثبت شد.`,
      });
    }

    return results;
  },
});

/** Notify a member that the club replied to their support ticket. */
export const sendTicketReplyNotification = action({
  args: {
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    subject: v.string(),
    body: v.string(),
    ticketId: v.id("tickets"),
  },
  handler: async (ctx, args) => {
    const results: Record<string, unknown> = {};

    if (args.email) {
      results.email = await ctx.runAction(api.notifications.sendEmail, {
        to: args.email,
        subject: `پاسخ به تیکت: ${args.subject} — Clubinex`,
        html: `
          <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f4f7ff; border-radius: 16px;">
            <h2 style="color: #4f46e5; margin-top: 0;">باشگاه Clubinex</h2>
            <p>باشگاه به تیکت شما پاسخ داد:</p>
            <div style="background: #fff; border-radius: 12px; padding: 16px;">
              <p style="font-weight: bold; margin: 0 0 8px;">${args.subject}</p>
              <p style="color: #334155; margin: 0;">${args.body}</p>
            </div>
            <p style="color: #64748b; font-size: 13px;">برای پیگیری، از بخش «تیکت‌ها» وارد شوید.</p>
          </div>`,
      });
    }

    if (args.phone) {
      results.sms = await ctx.runAction(api.notifications.sendSms, {
        to: args.phone,
        text: `Clubinex: باشگاه به تیکت شما پاسخ داد (${args.subject}). برای مشاهده وارد سامانه شوید.`,
      });
    }

    return results;
  },
});

/** Fire an email confirmation for a paid order. */
export const sendOrderConfirmation = action({
  args: {
    email: v.optional(v.string()),
    productName: v.string(),
    quantity: v.number(),
    total: v.number(),
    refId: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<Record<string, unknown>> => {
    if (!args.email) return { skipped: true };

    const totalFa = args.total
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, "٬")
      .replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

    return await ctx.runAction(api.notifications.sendEmail, {
      to: args.email,
      subject: `سفارش ثبت شد: ${args.productName} — Clubinex`,
      html: `
        <div dir="rtl" style="font-family: Tahoma, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f4f7ff; border-radius: 16px;">
          <h2 style="color: #4f46e5; margin-top: 0;">باشگاه Clubinex</h2>
          <p>سفارش شما با موفقیت ثبت و پرداخت شد:</p>
          <table style="width: 100%; background: #fff; border-radius: 12px; padding: 16px;">
            <tr><td style="padding: 6px 0; color: #64748b;">کالا</td><td style="font-weight: bold;">${args.productName}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">تعداد</td><td style="font-weight: bold;">${args.quantity}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">مبلغ</td><td style="font-weight: bold;">${totalFa} تومان</td></tr>
            ${args.refId ? `<tr><td style="padding: 6px 0; color: #64748b;">کد پیگیری</td><td style="font-weight: bold;" dir="ltr">${args.refId}</td></tr>` : ""}
          </table>
          <p style="color: #64748b; font-size: 13px;">از همراهی شما سپاسگزاریم.</p>
        </div>`,
    });
  },
});
