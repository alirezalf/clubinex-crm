import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { departmentCls, departmentLabel, DEPARTMENTS } from "@/lib/departments";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import { HelpCircle, Loader2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function FaqManager() {
  const all = useQuery(api.support.listAllFaqs);
  const saveFaq = useMutation(api.support.saveFaq);
  const deleteFaq = useMutation(api.support.deleteFaq);

  const [editingId, setEditingId] = useState<Id<"faqs"> | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("support");
  const [keywords, setKeywords] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setQuestion("");
    setAnswer("");
    setCategory("support");
    setKeywords("");
    setActive(true);
  };

  const startEdit = (f: NonNullable<typeof all>[number]) => {
    setEditingId(f._id);
    setQuestion(f.question);
    setAnswer(f.answer);
    setCategory(f.category);
    setKeywords(f.keywords.join("، "));
    setActive(f.active);
  };

  const handleSave = async () => {
    if (!question.trim() || !answer.trim()) {
      toast.error("متن سوال و پاسخ را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      await saveFaq({
        id: editingId ?? undefined,
        question,
        answer,
        category,
        keywords: keywords.split(/[،,]/).map((k) => k.trim()),
        active,
      });
      toast.success(editingId ? "سوال بهروزرسانی شد" : "سوال جدید ثبت شد");
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: Id<"faqs">) => {
    toast("این سوال حذف شود؟", {
      description: "آیا از انجام این عملیات اطمینان دارید؟",
      action: {
        label: "تأیید",
        onClick: async () => {
          try {
            await deleteFaq({ id });
            toast.success("حذف شد");
            if (editingId === id) resetForm();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "خطا");
          }
        },
      },
      cancel: { label: "انصراف", onClick: () => {} },
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      {/* form */}
      <div className="glass h-fit rounded-3xl p-5">
        <h2 className="flex items-center gap-2 text-base font-extrabold">
          <Plus className="size-4 text-primary" />
          {editingId ? "ویرایش سوال" : "سوال جدید"}
        </h2>
        <div className="mt-4 space-y-3">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="سوال (مثال: چطور رزرو کنم؟)"
            className="h-10 rounded-full"
          />
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="پاسخ کامل…"
            rows={4}
            className="rounded-2xl"
          />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-10 w-full rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DEPARTMENTS.map((d) => (
                <SelectItem key={d.key} value={d.key}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="کلمات کلیدی (با ویرگول جدا کنید)"
            className="h-10 rounded-full"
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="size-4 accent-primary"
            />
            فعال (نمایش در گفتگوی زنده و صفحه اصلی)
          </label>
          <div className="flex gap-2">
            <Button
              className="flex-1 rounded-full"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              {editingId ? "ذخیره تغییرات" : "افزودن سوال"}
            </Button>
            {editingId && (
              <Button
                variant="ghost"
                className="rounded-full"
                onClick={resetForm}
              >
                انصراف
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* list */}
      <div className="space-y-2.5">
        {!all ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
        ) : all.length === 0 ? (
          <div className="glass flex flex-col items-center rounded-3xl px-6 py-14 text-center">
            <HelpCircle className="size-10 text-muted-foreground/40" />
            <p className="mt-3 text-sm font-bold">هنوز سوالی ثبت نشده</p>
            <p className="mt-1 text-xs text-muted-foreground">
              اولین سوال متداول را اضافه کنید تا در گفتگوی زنده و صفحه اصلی
              نمایش داده شود.
            </p>
          </div>
        ) : (
          all.map((f) => (
            <div
              key={f._id}
              className={cn(
                "glass rounded-2xl p-4 transition-opacity",
                !f.active && "opacity-60",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold leading-snug">{f.question}</p>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                    {f.answer}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="size-8 rounded-full"
                    onClick={() => startEdit(f)}
                    title="ویرایش"
                  >
                    <HelpCircle className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-8 rounded-full text-destructive"
                    onClick={() => handleDelete(f._id)}
                    title="حذف"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge className={departmentCls(f.category)}>
                  {departmentLabel(f.category)}
                </Badge>
                {!f.active && <Badge variant="secondary">غیرفعال</Badge>}
                {f.keywords.length > 0 && (
                  <span className="text-[10px] text-muted-foreground">
                    {f.keywords.join(" · ")}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
