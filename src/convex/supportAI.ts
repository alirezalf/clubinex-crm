/**
 * ماژول supportAI.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
// Auto-reply assistant for the live chat widget.
//
// When a customer sends a message, the widget calls maybeAutoReply:
//   1. First we look for an exact-ish FAQ match (keyword scoring) and reply
//      instantly with the stored answer — zero cost, fully dynamic.
//   2. If there is no FAQ match and the VLY AI integration key is present, we
//      generate a short Persian answer grounded in the live catalog.
//   3. Otherwise we stay quiet and let a human support agent answer.
//
// The "use node" directive means this file can only export actions; all reads
// and writes go through internal queries/mutations in support.ts.

"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { vly } from "../lib/vly-integrations";

const hasAI = !!process.env.VLY_INTEGRATION_KEY;

type FaqLite = { question: string; answer: string; keywords: string[] };

/** Normalize Persian text for loose keyword matching. */
function normalize(s: string) {
  return s
    .replace(/[،؛:«»"'.!؟?()\-–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Score the customer message against every FAQ and return the best answer
 * when the match is strong enough (at least one keyword or a near question).
 */
function findFaqAnswer(body: string, faqs: FaqLite[]): string | null {
  const q = normalize(body);
  if (!q) return null;
  const words = q.split(" ").filter((w) => w.length > 1);

  let best: { answer: string; score: number } | null = null;
  for (const f of faqs) {
    const needle = normalize(f.question);
    const kws = f.keywords.map(normalize).filter(Boolean);
    let score = 0;
    if (needle && q.includes(needle)) score += 3;
    if (needle && needle.includes(q)) score += 2;
    for (const kw of kws) if (q.includes(kw)) score += 1;
    for (const w of words) {
      if (needle.includes(w)) score += 0.5;
      for (const kw of kws) if (kw.includes(w)) score += 0.25;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { answer: f.answer, score };
    }
  }
  return best && best.score >= 1 ? best.answer : null;
}

export const maybeAutoReply = action({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, { conversationId }) => {
    const context = await ctx.runQuery(internal.support.getAutoReplyContext, {
      conversationId,
    });
    if (!context) return { replied: false, source: "none" };

    // 1. Instant FAQ answer — no AI cost, fully dynamic from the DB.
    const faq = findFaqAnswer(context.latestBody, context.faqs);
    if (faq) {
      await ctx.runMutation(internal.support.insertSystemReply, {
        conversationId,
        body: faq,
      });
      return { replied: true, source: "faq" };
    }

    // 2. AI assistant fallback (only when the integration key is configured).
    if (!hasAI) return { replied: false, source: "none" };

    try {
      const catalog = context.products
        .slice(0, 12)
        .map((p) => `- ${p.name}${p.tagline ? ` (${p.tagline})` : ""}`)
        .join("\n");
      const completion = await vly.ai.completion({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "تو دستیار پشتیبانی فارسی باشگاه Clubinex هستی. کوتاه، دوستانه و دقیق پاسخ بده (حداکثر ۴-۵ جمله). اگر سوال درباره محصولات است از کاتالوگ زیر استفاده کن. اگر پاسخ را نمی‌دانی، بگو کارشناس پشتیبانی به‌زودی پاسخ می‌دهد.\n\nکاتالوگ باشگاه:\n" +
              (catalog || "(خالی)"),
          },
          { role: "user", content: context.latestBody },
        ],
        temperature: 0.4,
        maxTokens: 240,
      });

      const text = completion?.data?.choices?.[0]?.message?.content?.trim();
      if (!text) return { replied: false, source: "none" };

      await ctx.runMutation(internal.support.insertSystemReply, {
        conversationId,
        body: text,
      });
      return { replied: true, source: "ai" };
    } catch (err) {
      // Fail soft: a human agent will pick the conversation up.
      console.error("supportAI.maybeAutoReply failed:", err);
      return { replied: false, source: "none" };
    }
  },
});
