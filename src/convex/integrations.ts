/**
 * ماژول integrations.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Integration status (SMS / payment / email / telephony).
//
// Convex queries run in a V8 isolate without process.env, so this is an
// action (node runtime) that reports which service keys are configured.
// The frontend shows a live status card for each service and lets the admin
// run a test send through api.notifications.sendSms / sendEmail.

import { action } from "./_generated/server";

export const integrationStatus = action({
  args: {},
  handler: async () => {
    return {
      sms: {
        key: "KAVENEGAR_API_KEY",
        configured: Boolean(process.env.KAVENEGAR_API_KEY),
        sender: process.env.KAVENEGAR_SENDER ?? null,
      },
      email: {
        key: "RESEND_API_KEY",
        configured: Boolean(process.env.RESEND_API_KEY),
        from: process.env.RESEND_FROM_EMAIL ?? null,
      },
      payment: {
        key: "ZARINPAL_MERCHANT_ID",
        configured: Boolean(process.env.ZARINPAL_MERCHANT_ID),
        sandbox: process.env.ZARINPAL_SANDBOX === "true",
      },
      telephony: {
        key: "TWILIO_ACCOUNT_SID",
        configured: Boolean(process.env.TWILIO_ACCOUNT_SID),
        phone: process.env.TWILIO_PHONE_NUMBER ?? null,
      },
    };
  },
});
