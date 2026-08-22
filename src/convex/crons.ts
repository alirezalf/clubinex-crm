/**
 * ماژول crons.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 *
 * Scheduled jobs: Convex picks up the default export of this file.
 */
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

/**
 * Runs every day at 06:00 UTC (≈ 09:30 تهران): finds every user whose
 * Jalali birthday ("MM-DD") matches today and fires the `birthday`
 * notification rule (in-app / SMS / email per the rule's channels).
 * Safe when the rule is disabled or no birthdays are set — it no-ops.
 */
crons.daily(
  "daily-birthday-check",
  { hourUTC: 6, minuteUTC: 0 },
  internal.inAppNotifications.fireBirthdays,
  {},
);

export default crons;
