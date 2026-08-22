import { action, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { GoogleGenAI } from "@google/genai";
import { getMe } from "./helpers";

export const generateForecastInsight = action({
  args: { forecastData: v.string() },
  handler: async (ctx, args) => {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        text: "کلید API هوش مصنوعی (GEMINI_API_KEY) در سرور یافت نشد. تحلیل هوشمند غیرفعال است.",
        isFallback: true,
      };
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `شما یک تحلیلگر ارشد فروش هستید. داده‌های پیش‌بینی فروش زیر را بررسی کنید و در ۲ پاراگراف کوتاه به زبان فارسی تحلیل کنید. نقاط قوت و ضعف را بگویید و پیشنهادی بدهید.
      داده‌ها: ${args.forecastData}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      return { success: true, text: response.text };
    } catch (error: any) {
      console.error("Gemini API Error in Forecast:", error);
      return {
        success: false,
        text: "خطا در ارتباط با سرور هوش مصنوعی برای تحلیل پیش‌بینی.",
        isFallback: true,
      };
    }
  },
});

export const chatWithAssistant = action({
  args: { prompt: v.string() },
  handler: async (ctx, args) => {
    const apiKey = process.env.GEMINI_API_KEY;

    // Graceful degradation: If no API key, do not crash. Return a fallback message.
    if (!apiKey) {
      return {
        success: false,
        text: "متاسفانه کلید API هوش مصنوعی (GEMINI_API_KEY) در سرور تنظیم نشده است. این بخش از سیستم تا زمان وارد کردن کلید، غیرفعال خواهد بود.",
        isFallback: true,
      };
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents:
          "You are an AI assistant for a CRM called Clubinex. Reply in Persian. User prompt: " +
          args.prompt,
      });

      return { success: true, text: response.text };
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      return {
        success: false,
        text: "خطا در ارتباط با سرور هوش مصنوعی. لطفاً مجدداً تلاش کنید.",
        isFallback: true,
      };
    }
  },
});

export const logChat = mutation({
  args: {
    prompt: v.string(),
    response: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) return;

    await ctx.db.insert("aiChats", {
      userId: me._id,
      prompt: args.prompt,
      response: args.response,
      createdAt: Date.now(),
    });
  },
});

export const getChatHistory = query({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return [];

    return await ctx.db
      .query("aiChats")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .order("desc")
      .take(50);
  },
});

export const clearChatHistory = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await getMe(ctx);
    if (!me) return;

    const chats = await ctx.db
      .query("aiChats")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();

    for (const chat of chats) {
      await ctx.db.delete(chat._id);
    }
  },
});

export const deleteChatMessage = mutation({
  args: { chatId: v.id("aiChats") },
  handler: async (ctx, args) => {
    const me = await getMe(ctx);
    if (!me) return;

    const chat = await ctx.db.get(args.chatId);
    if (chat && chat.userId === me._id) {
      await ctx.db.delete(args.chatId);
    }
  },
});
