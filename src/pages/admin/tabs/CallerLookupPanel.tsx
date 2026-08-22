import { api } from "@/convex/_generated/api";

import { Input } from "@/components/ui/input";

import { useQuery } from "convex/react";
import { History, Search, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

export function CallerLookupPanel() {
  const [input, setInput] = useState("");
  const [phone, setPhone] = useState("");
  const lookup = useQuery(
    api.telephony.callerLookup,
    phone ? { phone } : "skip",
  );

  // Debounce: fetch history automatically as the rep types the number.
  useEffect(() => {
    const t = setTimeout(() => setPhone(input.trim()), 400);
    return () => clearTimeout(t);
  }, [input]);

  return (
    <div className="mb-5 rounded-2xl border border-white/60 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="mb-3 flex items-center gap-2">
        <History className="size-4 text-primary" />
        <p className="text-sm font-bold">شناسه تماس‌گیرنده (Caller ID)</p>
        <p className="text-xs text-muted-foreground">
          — سوابق شماره به‌صورت خودکار نمایش داده می‌شود
        </p>
      </div>

      <div className="relative">
        <Search className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          dir="ltr"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="شماره را وارد کنید…"
          className="h-11 rounded-full ps-10"
        />
      </div>

      {lookup && lookup.matched ? (
        <div className="mt-4 space-y-2">
          {lookup.contacts.map((c) => (
            <Link
              key={c._id}
              to={`/admin/customer/${c._id}`}
              className="flex items-center gap-3 rounded-2xl border border-white/60 bg-white/60 px-4 py-3 transition-colors hover:bg-white dark:border-white/10 dark:bg-white/10"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                {c.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {[c.jobTitle, c.company].filter(Boolean).join(" · ") ||
                    "مخاطب CRM"}
                </p>
              </div>
              <span className="text-xs text-primary">مشاهده پرونده ←</span>
            </Link>
          ))}
          {lookup.member && (
            <Link
              to={`/admin/user/${lookup.member._id}`}
              className="flex items-center gap-3 rounded-2xl border border-white/60 bg-white/60 px-4 py-3 transition-colors hover:bg-white dark:border-white/10 dark:bg-white/10"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{lookup.member.name || "حساب عضو"}</p>
                <p className="text-xs text-muted-foreground" dir="ltr">
                  {lookup.member.email || lookup.member.phone || ""}
                </p>
              </div>
              <span className="text-xs text-primary">پرونده عضو ←</span>
            </Link>
          )}
        </div>
      ) : lookup && !lookup.matched && phone ? (
        <p className="mt-3 rounded-2xl border border-dashed border-white/70 px-4 py-3 text-sm text-muted-foreground">
          شماره‌ای با این مشخصات در مخاطبان یافت نشد.
        </p>
      ) : null}
    </div>
  );
}
