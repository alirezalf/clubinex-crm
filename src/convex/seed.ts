/**
 * ماژول seed.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Super admin seeding.
//
// Creates (once) a fixed super admin account so the club owner can sign in
// right away with known credentials. The password is hashed with the same
// Scrypt (Lucia) implementation the Password provider uses, so the standard
// password sign-in flow accepts it without any custom crypto.
//
// Override the defaults through the project's Keys/API keys tab:
//   SUPER_ADMIN_EMAIL     (default admin@clubinex.app)
//   SUPER_ADMIN_PASSWORD  (default Clubinex@1403)
//   SUPER_ADMIN_NAME      (default مدیر ارشد باشگاه)

import { Scrypt } from "lucia";
import { mutation } from "./_generated/server";

const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL ?? "admin@clubinex.app";
const SUPER_ADMIN_PASSWORD =
  process.env.SUPER_ADMIN_PASSWORD ?? "Clubinex@1403";
const SUPER_ADMIN_NAME = process.env.SUPER_ADMIN_NAME ?? "مدیر ارشد باشگاه";

/**
 * Ensure a super admin account exists. Idempotent — safe to call on every
 * app boot. Creates the user + password credential only if missing, and
 * promotes the user to admin if they already exist with a lower role.
 */
export const ensureSuperAdmin = mutation({
  args: {},
  handler: async (ctx) => {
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
        const secret = await new Scrypt().hash(SUPER_ADMIN_PASSWORD);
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
          SUPER_ADMIN_PASSWORD,
        );
      } catch {
        valid = false;
      }
      if (!valid) {
        await ctx.db.patch(existingAccount._id, {
          secret: await new Scrypt().hash(SUPER_ADMIN_PASSWORD),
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
    const secret = await new Scrypt().hash(SUPER_ADMIN_PASSWORD);
    await ctx.db.insert("authAccounts", {
      userId,
      provider: "password",
      providerAccountId: email,
      secret,
    });

    return { email, passwordConfigured: true };
  },
});
