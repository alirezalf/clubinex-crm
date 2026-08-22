import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { relativeDay } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { CalendarCheck } from "lucide-react";
import { toast } from "sonner";
import { BOOKING_STYLES } from "../Admin";

export function BookingsTab() {
  const rawBookings = useQuery(api.bookings.listAll);
  const bookings = rawBookings ?? [];
  const setStatus = useMutation(api.bookings.setStatus);

  return (
    <div className="glass rounded-3xl p-6">
      <h2 className="mb-5 flex items-center gap-2 text-lg font-bold">
        <CalendarCheck className="size-5 text-primary" />
        رزروهای اعضا
      </h2>
      {rawBookings === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : bookings.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هنوز رزروی ثبت نشده است.
        </p>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const style = BOOKING_STYLES[b.status] ?? BOOKING_STYLES.pending;
            return (
              <div
                key={b._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4"
              >
                <div>
                  <p className="font-bold">{b.productName}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {b.dateJalali} · ساعت {b.timeSlot} ·{" "}
                    {relativeDay(b.createdAt)}
                  </p>
                  {b.notes && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      یادداشت: {b.notes}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={style.className}>{style.label}</Badge>
                  {b.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full text-emerald-700"
                      onClick={async () => {
                        await setStatus({
                          id: b._id as never,
                          status: "confirmed",
                        });
                        toast.success("رزرو تأیید شد");
                      }}
                    >
                      تأیید
                    </Button>
                  )}
                  {(b.status === "pending" || b.status === "confirmed") && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full text-sky-700"
                        onClick={async () => {
                          await setStatus({
                            id: b._id as never,
                            status: "completed",
                          });
                          toast.success("انجام شد");
                        }}
                      >
                        انجام شد
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full text-destructive"
                        onClick={async () => {
                          await setStatus({
                            id: b._id as never,
                            status: "cancelled",
                          });
                          toast.success("رزرو لغو شد");
                        }}
                      >
                        لغو
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
