/**
 * ماژول seed.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Super admin seeding.
//
// Creates (once) a super admin account when a password is configured in the
// environment. The password is hashed with the same Scrypt (Lucia)
// implementation the Password provider uses, so the standard password
// sign-in flow accepts it without any custom crypto.
//
// Configure through the project's Keys/API keys tab:
//   SUPER_ADMIN_EMAIL     (default admin@clubinex.app)
//   SUPER_ADMIN_PASSWORD  (NO default — required)
//   SUPER_ADMIN_NAME      (default مدیر ارشد باشگاه)
//
// Security: the account is only created/updated when SUPER_ADMIN_PASSWORD
// is explicitly set in the deployment environment. There is deliberately NO
// fallback password: a hard-coded default would be publicly known (this
// repository is public) and would hand anyone the admin account on a fresh
// deployment. Without the env var, the first member to sign in is promoted
// automatically via `admin.becomeAdmin` instead.

import { Scrypt } from "lucia";
import { mutation } from "./_generated/server";

const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL ?? "admin@clubinex.app";
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD;
const SUPER_ADMIN_NAME = process.env.SUPER_ADMIN_NAME ?? "مدیر ارشد باشگاه";

/**
 * Ensure a super admin account exists. Idempotent — safe to call on every
 * app boot. Creates the user + password credential only when a password is
 * explicitly configured, and promotes the user to admin if they already
 * exist with a lower role.
 */
export const ensureSuperAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    // No configured password → do not create/repair the default account.
    if (!SUPER_ADMIN_PASSWORD) {
      return { skipped: true, reason: "SUPER_ADMIN_PASSWORD not set" };
    }
    const password = SUPER_ADMIN_PASSWORD;

    const email = SUPER_ADMIN_EMAIL.trim().toLowerCase();

    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();

    if (existingUser) {
      if (existingUser.role !== "admin") {
        await ctx.db.patch(existingUser._id, { role: "admin" });
      }
      // Make sure this user has a password credential for this email.
      const existingAccount = await ctx.db
        .query("authAccounts")
        .withIndex("providerAndAccountId", (q) =>
          q.eq("provider", "password").eq("providerAccountId", email),
        )
        .unique();

      if (!existingAccount) {
        const secret = await new Scrypt().hash(password);
        await ctx.db.insert("authAccounts", {
          userId: existingUser._id,
          provider: "password",
          providerAccountId: email,
          secret,
        });
        return { email, passwordConfigured: true, repaired: false };
      }

      // Repair: if the stored hash doesn't verify against the configured
      // password (e.g. it was created by an older implementation or with a
      // different env value), re-hash it so the documented credentials always
      // work. A malformed hash makes Scrypt.verify throw, which we treat as
      // "needs repair" too.
      let valid = false;
      try {
        valid = await new Scrypt().verify(
          existingAccount.secret ?? "",
          password,
        );
      } catch {
        valid = false;
      }
      if (!valid) {
        await ctx.db.patch(existingAccount._id, {
          secret: await new Scrypt().hash(password),
        });
        return { email, passwordConfigured: true, repaired: true };
      }
      return { email, passwordConfigured: false, repaired: false };
    }

    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      name: SUPER_ADMIN_NAME,
      email,
      emailVerificationTime: now,
      role: "admin",
      isAnonymous: false,
    });
    const secret = await new Scrypt().hash(password);
    await ctx.db.insert("authAccounts", {
      userId,
      provider: "password",
      providerAccountId: email,
      secret,
    });

    return { email, passwordConfigured: true };
  },
});
