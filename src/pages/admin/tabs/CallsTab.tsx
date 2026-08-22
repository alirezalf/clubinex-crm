import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { relativeDay } from "@/lib/format";
import { useAction, useMutation, useQuery } from "convex/react";
import { Loader2, Phone, PhoneCall } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CallerLookupPanel } from "./CallerLookupPanel";
import { CALL_STATUS } from "../Admin";

export function CallsTab() {
  const rawCalls = useQuery(api.telephony.listCallLogs);
  const calls = rawCalls ?? [];
  const placeOutboundCall = useAction(api.telephony.placeOutboundCall);
  const logCall = useMutation(api.telephony.logCall);
  const [phone, setPhone] = useState("");
  const [dialing, setDialing] = useState(false);
  const [manualPhone, setManualPhone] = useState("");
  const [manualNotes, setManualNotes] = useState("");

  const handleDial = async () => {
    if (!phone.trim()) return;
    setDialing(true);
    try {
      const res = await placeOutboundCall({ phone: phone.trim() });
      toast.success(
        res.simulated
          ? "تماس شبیه‌سازی‌شده ثبت شد (کلید Twilio تنظیم نشده)"
          : "تماس از طریق Twilio در حال برقراری است",
      );
      setPhone("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در برقراری تماس");
    } finally {
      setDialing(false);
    }
  };

  const handleManualLog = async () => {
    if (!manualPhone.trim()) return;
    try {
      await logCall({
        direction: "inbound",
        callerNumber: manualPhone.trim(),
        notes: manualNotes.trim() || undefined,
        status: "completed",
      });
      setManualPhone("");
      setManualNotes("");
      toast.success("تماس ثبت شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ثبت تماس");
    }
  };

  return (
    <div className="glass rounded-3xl p-6">
      <h2 className="mb-5 flex items-center gap-2 text-lg font-bold">
        <PhoneCall className="size-5 text-primary" />
        تلفن و شناسه تماس‌گیرنده
      </h2>

      <CallerLookupPanel />

      {/* dialer */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">تماس خروجی</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            از طریق Twilio؛ بدون کلید، تماس شبیه‌سازی و ثبت می‌شود.
          </p>
        </div>
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="09xxxxxxxxx"
          dir="ltr"
          className="w-44 rounded-full"
        />
        <Button
          className="rounded-full"
          disabled={!phone.trim() || dialing}
          onClick={handleDial}
        >
          {dialing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Phone className="size-4" />
          )}
          برقراری تماس
        </Button>
      </div>

      {/* manual log */}
      <details className="mb-5 rounded-2xl border border-white/60 bg-white/40 p-4 text-sm dark:border-white/10 dark:bg-white/5">
        <summary className="cursor-pointer font-medium text-muted-foreground">
          ثبت دستی تماس ورودی (بدون سامانه تلفنی)
        </summary>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input
            value={manualPhone}
            onChange={(e) => setManualPhone(e.target.value)}
            placeholder="شماره تماس‌گیرنده"
            dir="ltr"
            className="w-44 rounded-full"
          />
          <Input
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
            placeholder="یادداشت (اختیاری)"
            className="min-w-40 flex-1 rounded-full"
          />
          <Button
            variant="outline"
            className="rounded-full"
            disabled={!manualPhone.trim()}
            onClick={handleManualLog}
          >
            ثبت تماس
          </Button>
        </div>
      </details>

      {rawCalls === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : calls.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هنوز تماسی ثبت نشده است. وب‌هوک Twilio را به /webhooks/calls وصل کنید.
        </p>
      ) : (
        <div className="space-y-3">
          {calls.map((c) => {
            const style = CALL_STATUS[c.status ?? ""] ?? {
              label: c.status ?? "—",
              className: "bg-white/50 text-muted-foreground",
            };
            return (
              <div
                key={c._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex size-10 items-center justify-center rounded-xl ${
                      c.direction === "inbound"
                        ? "bg-emerald-500/15 text-emerald-600"
                        : "bg-sky-500/15 text-sky-600"
                    }`}
                  >
                    <Phone className="size-4" />
                  </div>
                  <div>
                    <p className="font-bold" dir="ltr">
                      {c.callerNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {c.direction === "inbound" ? "ورودی" : "خروجی"} ·{" "}
                      {relativeDay(c.createdAt)}
                      {c.contactName ? ` · ${c.contactName}` : ""}
                      {c.duration ? ` · ${c.duration} ثانیه` : ""}
                    </p>
                    {c.notes && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.notes}
                      </p>
                    )}
                  </div>
                </div>
                <Badge className={style.className}>{style.label}</Badge>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
