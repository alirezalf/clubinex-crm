import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function LogCallDialog({
  open,
  onOpenChange,
  phone,
  logCall,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
  logCall: (args: {
    direction: "inbound";
    callerNumber: string;
    notes?: string;
    status?: string;
  }) => Promise<unknown>;
}) {
  const [number, setNumber] = useState(phone);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!number.trim()) return;
    setSaving(true);
    try {
      await logCall({
        direction: "inbound",
        callerNumber: number.trim(),
        notes: notes.trim() || undefined,
        status: "completed",
      });
      onOpenChange(false);
      toast.success("تماس ثبت شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ثبت تماس");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-md">
        <DialogHeader>
          <DialogTitle>ثبت تماس</DialogTitle>
          <DialogDescription>
            تماس با این مشتری را در تاریخچه ثبت کنید.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>شماره</Label>
            <Input
              dir="ltr"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="09xxxxxxxxx"
            />
          </div>
          <div className="space-y-1.5">
            <Label>یادداشت تماس (اختیاری)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="موضوع تماس و نتیجه…"
              className="min-h-20"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !number.trim()}
            className="w-full rounded-full"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            ثبت تماس
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
