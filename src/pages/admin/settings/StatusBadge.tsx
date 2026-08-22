import { Badge } from "@/components/ui/badge";

export function StatusBadge({ configured }: { configured: boolean }) {
  return configured ? (
    <Badge className="gap-1 bg-emerald-500/15 text-emerald-700">
      <span className="size-1.5 rounded-full bg-emerald-500" />
      متصل
    </Badge>
  ) : (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <span className="size-1.5 rounded-full bg-amber-500" />
      بدون کلید — حالت دمو
    </Badge>
  );
}
