import { query } from "./_generated/server";
export const test = query(async (ctx) => {
  const ts = await ctx.db.query("tickets").collect();
  return ts.length;
});
