import { useMemo, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Search,
  User,
  Loader2,
} from "lucide-react";
import { formatDateTime, formatNumber } from "@/lib/format";
import { toast } from "sonner";

const CALL_STATUS: Record<string, { label: string; cls: string }> = {
  ringing: { label: "زنگ می‌خورد", cls: "bg-amber-500/15 text-amber-700" },
  "in-progress": { label: "در حال مکالمه", cls: "bg-sky-500/15 text-sky-700" },
  completed: { label: "پایان یافته", cls: "bg-emerald-500/15 text-emerald-700" },
  missed: { label: "بی‌پاسخ", cls: "bg-rose-500/15 text-rose-700" },
  simulated: { label: "شبیه‌سازی", cls: "bg-slate-500/15 text-slate-700" },
};

export default function CallCenterPage() {
  const calls = useQuery(api.telephony.listCallLogs);
  const placeCall = useAction(api.telephony.placeOutboundCall);

  const [phone, setPhone] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const lookup = useQuery(
    api.telephony.callerLookup,
    lookupPhone.trim() ? { phone: lookupPhone.trim() } : "skip",
  );
  const [dialing, setDialing] = useState(false);

  const stats = useMemo(() => {
    const all = calls ?? [];
    return {
      total: all.length,
      inbound: all.filter((c) => c.direction === "inbound").length,
      outbound: all.filter((c) => c.direction === "outbound").length,
      missed: all.filter(
        (c) => c.status === "missed" || c.status === "no-answer",
      ).length,
      matched: all.filter((c) => c.contactId || c.contactName).length,
    };
  }, [calls]);

  const handleDial = async (e: React.FormEvent) => {
    e.preventDefault();
    const number = phone.trim();
    if (!number) return;
    setDialing(true);
    try {
      const res = await placeCall({ phone: number });
      toast.success(
        res.simulated
          ? "تماس شبیه‌سازی شد (Twilio پیکربندی نشده)"
          : "تماس برقرار شد",
      );
      setPhone("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در برقراری تماس");
    } finally {
      setDialing(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold text-primary">مرکز تماس</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            مرکز تماس تلفنی 📞
          </h1>
          <p className="mt-2 text-muted-foreground">
            تماس‌های ورودی/خروجی، جستجوی شماره (Caller ID) و برقراری تماس با
            مشتریان از همین‌جا.
          </p>
        </div>

        {/* stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { icon: Phone, label: "کل تماس‌ها", value: stats.total },
            { icon: PhoneIncoming, label: "ورودی", value: stats.inbound },
            { icon: PhoneOutgoing, label: "خروجی", value: stats.outbound },
            { icon: PhoneMissed, label: "بی‌پاسخ", value: stats.missed },
            { icon: User, label: "شناسایی‌شده", value: stats.matched },
          ].map((s) => (
            <Card key={s.label} className="glass">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </div>
                <div>
                  <div className="text-xl font-extrabold">
                    {formatNumber(s.value)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {s.label}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* dial + caller lookup */}
          <div className="space-y-6 lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PhoneCall className="size-4 text-primary" />
                  برقراری تماس خروجی
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleDial} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="dial">شماره تلفن</Label>
                    <Input
                      id="dial"
                      dir="ltr"
                      placeholder="09xxxxxxxxx"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={dialing}>
                    {dialing ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Phone className="size-4" />
                    )}
                    شماره‌گیری
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Search className="size-4 text-primary" />
                  جستجوی شماره (Caller ID)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="lookup">شماره تلفن</Label>
                  <Input
                    id="lookup"
                    dir="ltr"
                    placeholder="09xxxxxxxxx"
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                  />
                </div>
                {lookup === undefined ? (
                  <p className="text-sm text-muted-foreground">در حال جستجو…</p>
                ) : lookup === null ? (
                  <p className="text-sm text-muted-foreground">
                    دسترسی محدود به کارکنان.
                  </p>
                ) : lookup.matched ? (
                  <div className="space-y-2">
                    {lookup.contacts.map((c) => (
                      <div
                        key={c._id}
                        className="rounded-xl border bg-muted/40 p-3 text-sm"
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          <User className="size-4 text-primary" />
                          {c.name}
                          {c.tier && (
                            <Badge variant="secondary" className="text-[10px]">
                              {c.tier}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 text-muted-foreground">
                          {c.company || c.jobTitle || c.email || c.phone}
                        </div>
                      </div>
                    ))}
                    {lookup.member && (
                      <div className="rounded-xl border bg-primary/5 p-3 text-sm">
                        <div className="font-semibold">
                          عضو باشگاه: {lookup.member.name || lookup.member.email}
                        </div>
                        <div className="text-muted-foreground">
                          {lookup.member.phone || lookup.member.email}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    مخاطبی با این شماره یافت نشد.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* call log table */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">گزارش تماس‌ها</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {calls === undefined ? (
                <div className="flex h-32 items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : (calls ?? []).length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  هنوز تماسی ثبت نشده است. تماس‌های ورودی از وبهوک Twilio و
                  تماس‌های خروجی از همین صفحه ثبت می‌شوند.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-right text-muted-foreground">
                      <th className="pb-2 font-medium">نوع</th>
                      <th className="pb-2 font-medium">شماره</th>
                      <th className="pb-2 font-medium">مخاطب</th>
                      <th className="pb-2 font-medium">وضعیت</th>
                      <th className="pb-2 font-medium">مدت</th>
                      <th className="pb-2 font-medium">زمان</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(calls ?? []).map((c) => (
                      <tr
                        key={c._id}
                        className="border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="py-2.5">
                          {c.direction === "inbound" ? (
                            <Badge variant="outline" className="gap-1">
                              <PhoneIncoming className="size-3" /> ورودی
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <PhoneOutgoing className="size-3" /> خروجی
                            </Badge>
                          )}
                        </td>
                        <td className="py-2.5 font-mono" dir="ltr">
                          {c.callerNumber}
                        </td>
                        <td className="py-2.5">
                          {c.contactName || (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                              CALL_STATUS[c.status ?? ""]?.cls ??
                              "bg-slate-500/15 text-slate-700"
                            }`}
                          >
                            {CALL_STATUS[c.status ?? ""]?.label ?? c.status}
                          </span>
                        </td>
                        <td className="py-2.5">
                          {c.duration != null
                            ? `${Math.round(c.duration)} ثانیه`
                            : "—"}
                        </td>
                        <td className="py-2.5 text-muted-foreground">
                          {formatDateTime(c.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
