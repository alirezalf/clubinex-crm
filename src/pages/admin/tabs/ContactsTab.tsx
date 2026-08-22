import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { DuplicateReviewDialog } from "@/components/DuplicateReviewDialog";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import { useTablePagination } from "@/hooks/use-table";
import type { DuplicateMatch } from "@/convex/duplicates";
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
import { formatPrice } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { TIER_STYLES, EMPTY_CONTACT, ContactForm } from "../Admin";

export function ContactsTab() {
  const rawContacts = useQuery(api.contacts.list);
  const contacts = rawContacts ?? [];
  const createContact = useMutation(api.contacts.create);
  const updateContact = useMutation(api.contacts.update);
  const removeContact = useMutation(api.contacts.remove);
  const checkDup = useMutation(api.duplicates.checkContactDuplicates);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ContactForm>(EMPTY_CONTACT);
  const [saving, setSaving] = useState(false);
  const [dupOpen, setDupOpen] = useState(false);
  const [dups, setDups] = useState<DuplicateMatch[]>([]);
  const [pendingPayload, setPendingPayload] = useState<
    Record<string, unknown> | null
  >(null);
  const pager = useTablePagination(contacts, 8);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_CONTACT);
    setOpen(true);
  };

  const openEdit = (c: (typeof contacts)[number]) => {
    setEditing(c._id);
    setForm({
      firstName: c.firstName,
      lastName: c.lastName,
      company: c.company ?? "",
      jobTitle: c.jobTitle ?? "",
      phone: c.phone ?? "",
      email: c.email ?? "",
      tags: c.tags.join("، "),
      notes: c.notes ?? "",
    });
    setOpen(true);
  };

  const performSave = async (payload: any) => {
    if (!form.firstName.trim()) return;
    setSaving(true);
    try {
      const data = {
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
      };
      if (editing) {
        await updateContact({ id: editing as never, ...payload });
        toast.success("مخاطب به‌روزرسانی شد");
      } else {
        await createContact(payload as never);
        toast.success("مخاطب اضافه شد");
      }
      setDupOpen(false);
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!form.firstName.trim()) return;
    const payload = {
      firstName: form.firstName,
      lastName: form.lastName,
      company: form.company || undefined,
      jobTitle: form.jobTitle || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      tags: form.tags
        .split("，")
        .map((t) => t.trim())
        .filter(Boolean),
      notes: form.notes || undefined,
    };
    if (editing) {
      await performSave(payload);
      return;
    }
    try {
      const res = await checkDup({
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        email: form.email || undefined,
      });
      if (res.duplicates.length > 0) {
        setDups(res.duplicates);
        setPendingPayload(payload);
        setDupOpen(true);
        return;
      }
    } catch {
      // Duplicate check failure must not block saving.
    }
    await performSave(payload);
  };

  return (
    <div className="glass rounded-3xl p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Package className="size-5 text-primary" />
          مخاطبان باشگاه
        </h2>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          مخاطب جدید
        </Button>
      </div>

      {rawContacts === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : contacts.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هیچ مخاطبی ثبت نشده است.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
          {pager.pageItems.map((c) => {
            const tierStyle = TIER_STYLES[c.tier ?? "new"] ?? TIER_STYLES.new;
            return (
              <div
                key={c._id}
                className="flex items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-3 transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <Link
                  to={`/admin/customer/${c._id}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary transition-transform hover:scale-105"
                >
                  {c.firstName[0]}
                  {c.lastName[0] ?? ""}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/admin/customer/${c._id}`}
                    className="flex items-center gap-2"
                  >
                    <p className="truncate font-bold hover:text-primary">
                      {c.firstName} {c.lastName}
                    </p>
                    <Badge className={tierStyle.className}>
                      {tierStyle.label}
                    </Badge>
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {[c.jobTitle, c.company].filter(Boolean).join(" · ") ||
                      c.email ||
                      c.phone}
                  </p>
                </div>
                <div className="hidden text-end text-xs text-muted-foreground sm:block">
                  <p className="font-bold text-primary">
                    {formatPrice(c.totalSpent ?? 0)}
                  </p>
                  <p>خرید</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 rounded-full"
                  onClick={() => openEdit(c)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 rounded-full text-muted-foreground hover:text-destructive"
                  onClick={async () => {
                    await removeContact({ id: c._id as never });
                    toast.success("مخاطب حذف شد");
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            );
          })}
          </div>
          <TablePaginationBar
            page={pager.page}
            setPage={pager.setPage}
            totalPages={pager.totalPages}
            total={pager.total}
            from={pager.from}
            to={pager.to}
            pageSize={8}
          />
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش مخاطب" : "مخاطب جدید"}</DialogTitle>
            <DialogDescription>
              اطلاعات تماس مخاطب را وارد کنید.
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
                  onChange={(e) =>
                    setForm({ ...form, lastName: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>شرکت</Label>
                <Input
                  value={form.company}
                  onChange={(e) =>
                    setForm({ ...form, company: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>سمت</Label>
                <Input
                  value={form.jobTitle}
                  onChange={(e) =>
                    setForm({ ...form, jobTitle: e.target.value })
                  }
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
              {editing ? "ذخیره تغییرات" : "افزودن مخاطب"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DuplicateReviewDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        duplicates={dups}
        entityLabel="مخاطب"
        proceeding={saving}
        onProceed={() => {
          if (pendingPayload) performSave(pendingPayload);
        }}
      />
    </div>
  );
}
