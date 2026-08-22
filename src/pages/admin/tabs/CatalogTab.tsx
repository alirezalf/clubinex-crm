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

import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatNumber, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Pencil, Plus, Store, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ACCENTS, EMPTY_FORM, ProductForm } from "../Admin";

export function CatalogTab() {
  const rawProducts = useQuery(api.products.listAll);
  const products = rawProducts ?? [];
  const createProduct = useMutation(api.products.create);
  const updateProduct = useMutation(api.products.update);
  const removeProduct = useMutation(api.products.remove);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (p: (typeof products)[number]) => {
    setEditing(p._id);
    setForm({
      name: p.name,
      tagline: p.tagline ?? "",
      description: p.description,
      price: String(p.price),
      category: p.category,
      emoji: p.emoji ?? "",
      accent: p.accent ?? "indigo",
      duration: p.duration ? String(p.duration) : "",
      bookable: p.bookable,
      featured: p.featured,
      active: p.active,
      stock: p.stock !== undefined ? String(p.stock) : "",
      subscription: p.subscription === true,
      subscriptionInterval: p.subscriptionInterval || "monthly",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.description.trim() || !form.price) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        tagline: form.tagline || undefined,
        description: form.description,
        price: Number(form.price),
        category: form.category.trim() || "عمومی",
        emoji: form.emoji || undefined,
        accent: form.accent,
        duration: form.duration ? Number(form.duration) : undefined,
        bookable: form.bookable,
        featured: form.featured,
        active: form.active,
        stock: form.stock.trim() ? Number(form.stock) : undefined,
        subscription: form.subscription,
        subscriptionInterval: form.subscription
          ? form.subscriptionInterval
          : undefined,
      };
      if (editing) {
        await updateProduct({ id: editing as never, ...payload });
        toast.success("کالا به‌روزرسانی شد");
      } else {
        await createProduct(payload);
        toast.success("کالای جدید اضافه شد");
      }
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass rounded-3xl p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Store className="size-5 text-primary" />
          کاتالوگ باشگاه
        </h2>
        <Button className="rounded-full" onClick={openNew}>
          <Plus className="size-4" />
          کالای جدید
        </Button>
      </div>

      {rawProducts === undefined ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl bg-white/60"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          کاتالوگ خالی است. اولین کالا را اضافه کنید.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {products.map((p) => (
            <div
              key={p._id}
              className={cn(
                "flex items-center gap-3 rounded-2xl border border-white/60 bg-white/50 p-3",
                !p.active && "opacity-60",
              )}
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-violet-200 text-2xl">
                {p.emoji || "✦"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="text-xs text-muted-foreground">
                  {p.category} · {formatPrice(p.price)}
                  {p.bookable ? " · قابل رزرو" : ""}
                  {!p.active ? " · مخفی" : ""}
                  {p.stock !== undefined
                    ? p.stock === 0
                      ? " · ناموجود"
                      : ` · موجودی ${formatNumber(p.stock)}`
                    : ""}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 rounded-full"
                onClick={() => openEdit(p)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 rounded-full text-muted-foreground hover:text-destructive"
                onClick={async () => {
                  await removeProduct({ id: p._id as never });
                  toast.success("کالا حذف شد");
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش کالا" : "کالای جدید"}</DialogTitle>
            <DialogDescription>
              مشخصات کالا یا سرویس را وارد کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>نام</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>دسته‌بندی</Label>
                <Input
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  placeholder="عضویت / جلسات / …"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>شعار کوتاه</Label>
              <Input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>توضیحات</Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="min-h-24"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>قیمت (تومان)</Label>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>مدت (دقیقه، اختیاری)</Label>
                <Input
                  type="number"
                  value={form.duration}
                  onChange={(e) =>
                    setForm({ ...form, duration: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>موجودی انبار (عدد، اختیاری)</Label>
              <Input
                type="number"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="خالی = بدون ردیابی موجودی"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>ایموجی</Label>
                <Input
                  value={form.emoji}
                  onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                  placeholder="👑"
                />
              </div>
              <div className="space-y-1.5">
                <Label>رنگ پس‌زمینه</Label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ACCENTS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setForm({ ...form, accent: a })}
                      className={cn(
                        "size-7 rounded-full border-2 transition-transform",
                        form.accent === a
                          ? "scale-110 border-primary"
                          : "border-white/70",
                      )}
                      style={{
                        background: `linear-gradient(135deg, ${
                          {
                            gold: "#fde68a",
                            sky: "#bae6fd",
                            indigo: "#c7d2fe",
                            violet: "#ddd6fe",
                            night: "#cbd5e1",
                            teal: "#99f6e4",
                            ink: "#e2e8f0",
                            rose: "#fecdd3",
                            cyan: "#a5f3fc",
                          }[a]
                        }, #fff)`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-3 rounded-2xl border border-white/60 bg-white/40 p-4">
              <div className="flex items-center justify-between">
                <Label className="cursor-pointer">قابل رزرو (جلسه)</Label>
                <Switch
                  checked={form.bookable}
                  onCheckedChange={(v) => setForm({ ...form, bookable: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="cursor-pointer">
                  ویژه (نمایش در صفحه اصلی)
                </Label>
                <Switch
                  checked={form.featured}
                  onCheckedChange={(v) => setForm({ ...form, featured: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="cursor-pointer">
                  فعال (نمایش در کاتالوگ)
                </Label>
                <Switch
                  checked={form.active}
                  onCheckedChange={(v) => setForm({ ...form, active: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label className="cursor-pointer">محصول اشتراکی</Label>
                <Switch
                  checked={form.subscription}
                  onCheckedChange={(v) =>
                    setForm({ ...form, subscription: v })
                  }
                />
              </div>
              {form.subscription && (
                <div className="flex items-center justify-between">
                  <Label className="cursor-pointer">دورهٔ صورتحساب</Label>
                  <select
                    value={form.subscriptionInterval}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        subscriptionInterval: e.target.value as
                          | "monthly"
                          | "yearly",
                      })
                    }
                    className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
                  >
                    <option value="monthly">ماهانه</option>
                    <option value="yearly">سالانه</option>
                  </select>
                </div>
              )}
            </div>
            <Button
              onClick={handleSave}
              disabled={
                saving ||
                !form.name.trim() ||
                !form.description.trim() ||
                !form.price
              }
              className="w-full rounded-full"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {editing ? "ذخیره تغییرات" : "افزودن کالا"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
