import { mutation } from "./_generated/server";

export default mutation(async ({ db }) => {
  const limits = await db.query("authRateLimits").collect();
  for (const limit of limits) {
    await db.delete(limit._id);
  }
  return limits.length;
});
