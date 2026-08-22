import { api } from "@/convex/_generated/api";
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
import { useMutation, useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function EditContactDialog({
  open,
  onOpenChange,
  contactId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contactId: never;
}) {
  const history = useQuery(api.contacts.history, { contactId });
  const updateContact = useMutation(api.contacts.update);
  const c = history?.contact;
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    company: "",
    jobTitle: "",
    phone: "",
    email: "",
    tags: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  // Sync the form when the contact loads.
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    if (c && !synced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm({
        firstName: c.firstName,
        lastName: c.lastName ?? "",
        company: c.company ?? "",
        jobTitle: c.jobTitle ?? "",
        phone: c.phone ?? "",
        email: c.email ?? "",
        tags: c.tags.join("، "),
        notes: c.notes ?? "",
      });
      setSynced(true);
    }
  }, [c, synced]);

  const handleSave = async () => {
    if (!form.firstName.trim()) return;
    setSaving(true);
    try {
      await updateContact({
        id: contactId,
        firstName: form.firstName,
        lastName: form.lastName,
        company: form.company || undefined,
        jobTitle: form.jobTitle || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        tags: form.tags
          .split("،")
          .map((t) => t.trim())
          .filter(Boolean),
        notes: form.notes || undefined,
      });
      onOpenChange(false);
      toast.success("مخاطب به‌روزرسانی شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>ویرایش مشتری</DialogTitle>
          <DialogDescription>
            اطلاعات تماس و جزئیات مشتری را ویرایش کنید.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>نام</Label>
              <Input
                value={form.firstName}
                onChange={(e) =>
                  setForm({ ...form, firstName: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>نام خانوادگی</Label>
              <Input
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>شرکت</Label>
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>سمت</Label>
              <Input
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>ایمیل</Label>
              <Input
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>تلفن</Label>
              <Input
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>برچسب‌ها (با ویرگول جدا کنید)</Label>
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="VIP، مشتری وفادار، …"
            />
          </div>
          <div className="space-y-1.5">
            <Label>یادداشت</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-20"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !form.firstName.trim()}
            className="w-full rounded-full"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            ذخیره تغییرات
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
