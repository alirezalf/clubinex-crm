/**
 * ماژول http.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { auth } from "./auth";
import { normalizePhone } from "./telephony";

const http = httpRouter();

auth.addHttpRoutes(http);

/**
 * Twilio inbound-call webhook.
 * Point your Twilio phone number's "A call comes in" webhook here:
 *   https://<site>/webhooks/calls
 * Records the call, matches the caller number against contacts (caller ID),
 * and answers with a Persian greeting. No credentials required to test —
 * without Twilio this endpoint still logs the call for manual review.
 */
http.route({
  path: "/webhooks/calls",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const form = await request.formData();
    const from = String(form.get("From") ?? "").trim();
    const callSid = String(form.get("CallSid") ?? "").trim();
    const callStatus = String(form.get("CallStatus") ?? "ringing").trim();

    let contactId: string | undefined;
    let contactName: string | undefined;

    if (from) {
      const normalized = normalizePhone(from);
      const contactMatch = await ctx.runQuery(
        internal.telephony.matchContactForWebhook,
        { phone: normalized },
      );
      if (contactMatch) {
        contactId = contactMatch._id;
        contactName = contactMatch.name;
      }
    }

    await ctx.runMutation(internal.telephony.recordCall, {
      direction: "inbound",
      callerNumber: from || "ناشناس",
      contactId: contactId as never,
      contactName,
      status: callStatus,
      twilioSid: callSid || undefined,
    });

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response><Say language="fa-IR">سلام، به باشگاه Clubinex خوش آمدید. تماس شما ثبت شد و به زودی پاسخ می‌دهیم.</Say></Response>`;

    return new Response(twiml, {
      headers: { "Content-Type": "text/xml" },
    });
  }),
});

/**
 * Twilio call-status webhook (optional).
 * Point your Twilio number's "Call status changes" webhook here to keep
 * call durations and final statuses in sync.
 */
http.route({
  path: "/webhooks/call-status",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const form = await request.formData();
    const callSid = String(form.get("CallSid") ?? "").trim();
    const callStatus = String(form.get("CallStatus") ?? "").trim();
    const duration = Number(form.get("CallDuration") ?? 0);

    if (!callSid) {
      return new Response("missing sid", { status: 400 });
    }

    await ctx.runMutation(internal.telephony.updateCallStatus, {
      twilioSid: callSid,
      status: callStatus || undefined,
      duration: duration > 0 ? duration : undefined,
    });

    return new Response("ok");
  }),
});

/**
 * Zarinpal payment callback.
 * The gateway redirects the shopper here after payment (GET with
 * `Authority` and `Status`). We verify the payment server-side and
 * redirect the browser back into the app's result page.
 */
http.route({
  path: "/payments/callback",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url);
    const authority = url.searchParams.get("Authority") ?? "";
    const status = url.searchParams.get("Status") ?? "NOK";
    const origin = url.origin;

    if (!authority) {
      return Response.redirect(`${origin}/checkout/result?success=0`, 302);
    }

    const order = await ctx.runQuery(internal.payments.findByAuthority, {
      authority,
    });
    if (!order) {
      return Response.redirect(`${origin}/checkout/result?success=0`, 302);
    }

    if (status !== "OK") {
      await ctx.runMutation(internal.payments.recordPaymentResult, {
        orderId: order._id,
        success: false,
      });
      return Response.redirect(
        `${origin}/checkout/result?success=0&orderId=${order._id}`,
        302,
      );
    }

    const result = await ctx.runAction(api.payments.verifyPayment, {
      authority,
      orderId: order._id,
    });

    if (result.success) {
      return Response.redirect(
        `${origin}/checkout/result?success=1&orderId=${order._id}&refId=${result.refId ?? ""}`,
        302,
      );
    }
    return Response.redirect(
      `${origin}/checkout/result?success=0&orderId=${order._id}`,
      302,
    );
  }),
});

export default http;
