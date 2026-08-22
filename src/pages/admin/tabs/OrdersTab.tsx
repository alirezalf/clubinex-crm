import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { formatPrice, relativeDay } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import { ORDER_STYLES } from "../Admin";

export function OrdersTab() {
  const rawOrders = useQuery(api.orders.listAll);
  const orders = rawOrders ?? [];
  const setStatus = useMutation(api.orders.setStatus);

  return (
    <div className="glass rounded-3xl p-6">
      <h2 className="mb-5 flex items-center gap-2 text-lg font-bold">
        <CreditCard className="size-5 text-primary" />
        سفارش‌ها و پرداخت‌ها
      </h2>
      {rawOrders === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : orders.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هنوز سفارشی ثبت نشده است.
        </p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const style = ORDER_STYLES[o.status] ?? ORDER_STYLES.pending;
            return (
              <div
                key={o._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4"
              >
                <div>
                  <p className="font-bold">{o.productName}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {o.quantity} عدد · {relativeDay(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-primary">
                    {formatPrice(o.total)}
                  </span>
                  <Badge className={style.className}>{style.label}</Badge>
                  {o.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full text-emerald-700"
                      onClick={async () => {
                        await setStatus({ id: o._id as never, status: "paid" });
                        toast.success("سفارش پرداخت شد");
                      }}
                    >
                      پرداخت شد
                    </Button>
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
