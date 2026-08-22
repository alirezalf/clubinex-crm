import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMutation } from "convex/react";
import { Loader2, Rocket } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function BrandCard({
  settings,
}: {
  settings: Record<string, string> | undefined;
}) {
  const set = useMutation(api.settings.set);
  const [brandName, setBrandName] = useState(settings?.brandName ?? "Clubinex");
  const [announcement, setAnnouncement] = useState(
    settings?.announcement ?? "",
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await set({ key: "brandName", value: brandName });
      await set({ key: "announcement", value: announcement });
      toast.success("برند و اطلاعیه ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
        <Rocket className="size-5 text-primary" />
        برند و نوار اطلاعیه
      </h2>

      <div className="space-y-6">
        <div className="space-y-2">
          <Label>نام برنامه (برند)</Label>
          <Input
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="h-11 rounded-xl bg-background/50"
          />
        </div>

        <div className="space-y-2">
          <Label>نوار اطلاعیه عمومی (Banner)</Label>
          <Textarea
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="مثلاً: باشگاه روز جمعه تعطیل است."
            className="min-h-[100px] rounded-xl bg-background/50 resize-y"
          />
          <p className="text-xs text-muted-foreground mt-1">
            با خالی گذاشتن این فیلد، نوار اطلاعیه غیرفعال می‌شود.
          </p>
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl px-8 h-10 shadow-sm"
        >
          {saving && <Loader2 className="size-4 animate-spin me-2" />}
          ذخیره اطلاعات
        </Button>
      </div>
    </div>
  );
}
