import { api } from "@/convex/_generated/api";

import { relativeDay } from "@/lib/format";
import { useQuery } from "convex/react";
import { ScrollText } from "lucide-react";

export function AuditTab() {
  const rawLogs = useQuery(api.security.listAudit);
  const logs = rawLogs ?? [];

  return (
    <div className="glass rounded-3xl p-6">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
        <ScrollText className="size-5 text-primary" />
        گزارش فعالیت (Audit Trail)
      </h2>
      <p className="mb-5 text-sm text-muted-foreground">
        آخرین ۱۰۰ رویداد امنیتی و عملیاتی سیستم به‌همراه عامل هر تغییر.
      </p>
      {rawLogs === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : logs.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هنوز رویدادی ثبت نشده است.
        </p>
      ) : (
        <div className="space-y-2">
          {logs.map((l) => (
            <div
              key={l._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ScrollText className="size-4" />
                </span>
                <div>
                  <p className="font-mono text-xs font-bold" dir="ltr">
                    {l.action}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {l.actorName || "سیستم"} · {l.entity}
                    {l.details ? ` · ${l.details}` : ""}
                  </p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground">
                {relativeDay(l.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
