/**
 * ماژول auth.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Auth providers for Clubinex.
// The Password provider adds email + password sign-up/sign-in (bcryptjs hashed).

import { convexAuth } from "@convex-dev/auth/server";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { Password } from "@convex-dev/auth/providers/Password";
import { emailOtp } from "./auth/emailOtp";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Password, emailOtp, Anonymous],
  signIn: {
    maxFailedAttempsPerHour: 1000, // Increased to prevent rate limiting during development/testing
  },
});
