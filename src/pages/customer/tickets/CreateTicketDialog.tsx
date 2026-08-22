import { api } from "@/convex/_generated/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { DEPARTMENTS } from "@/lib/departments";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PRIORITY } from "./ticketTypes";

export function CreateTicketDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useMutation(api.tickets.create);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [department, setDepartment] = useState("support");
  const [priority, setPriority] = useState<
    "low" | "normal" | "high" | "urgent"
  >("normal");
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!subject.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await create({ subject, body, department, priority });
      setSubject("");
      setBody("");
      setDepartment("support");
      setPriority("normal");
      onOpenChange(false);
      toast.success("تیکت شما ثبت شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ثبت تیکت");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>تیکت جدید</DialogTitle>
          <DialogDescription>
            موضوع و شرح مشکل را بنویسید تا باشگاه پاسخ دهد.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="عنوان تیکت"
            className="h-11"
          />
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="شرح کامل مشکل یا سؤال…"
            className="min-h-32"
          />
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">
              ارسال به دپارتمان
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEPARTMENTS.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setDepartment(d.key)}
                  className={cn(
                    "rounded-xl border-2 px-3 py-2 text-xs font-medium transition-colors",
                    department === d.key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-white/70 bg-white/60 hover:bg-white/70 dark:border-white/15 dark:bg-white/10",
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">
              اولویت
            </p>
            <div className="flex flex-wrap gap-2">
              {(["low", "normal", "high", "urgent"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    priority === p
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-white/70 bg-white/60 dark:border-white/15 dark:bg-white/10",
                  )}
                >
                  {PRIORITY[p].label}
                </button>
              ))}
            </div>
          </div>
          <Button
            onClick={handleCreate}
            disabled={!subject.trim() || !body.trim() || saving}
            className="w-full rounded-full"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            ثبت تیکت
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
