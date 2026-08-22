import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SLIDE_ACCENTS, SLIDE_EFFECTS, SLIDE_FONTS } from "@/lib/slides";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  Image as ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Quote,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  EMPTY_HERO,
  EMPTY_TESTIMONIAL,
  HeroSlideForm,
  TestimonialForm,
} from "../Admin";

export function SlidesTab() {
  const heroSlides = useQuery(api.slides.listHeroSlides) ?? [];
  const testimonials = useQuery(api.slides.listTestimonials) ?? [];
  const saveHero = useMutation(api.slides.saveHeroSlide);
  const removeHero = useMutation(api.slides.removeHeroSlide);
  const saveTestimonial = useMutation(api.slides.saveTestimonial);
  const removeTestimonial = useMutation(api.slides.removeTestimonial);

  const [heroForm, setHeroForm] = useState<HeroSlideForm | null>(null);
  const [testimonialForm, setTestimonialForm] =
    useState<TestimonialForm | null>(null);
  const [savingHero, setSavingHero] = useState(false);
  const [savingTestimonial, setSavingTestimonial] = useState(false);

  const submitHero = async () => {
    if (!heroForm || !heroForm.title.trim()) {
      toast.error("عنوان اسلاید را وارد کنید");
      return;
    }
    setSavingHero(true);
    try {
      await saveHero({
        id: heroForm.id as (string & { __tableName: "heroSlides" }) | undefined,
        title: heroForm.title.trim(),
        subtitle: heroForm.subtitle.trim() || undefined,
        image: heroForm.image.trim() || undefined,
        emoji: heroForm.emoji.trim() || undefined,
        accent: heroForm.accent,
        font: heroForm.font,
        effect: heroForm.effect,
        ctaText: heroForm.ctaText.trim() || undefined,
        ctaLink: heroForm.ctaLink.trim() || undefined,
        secondaryText: heroForm.secondaryText.trim() || undefined,
        secondaryLink: heroForm.secondaryLink.trim() || undefined,
        active: heroForm.active,
        order: Number(heroForm.order) || 0,
      });
      setHeroForm(null);
      toast.success("اسلاید ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSavingHero(false);
    }
  };

  const submitTestimonial = async () => {
    if (!testimonialForm || !testimonialForm.quote.trim()) {
      toast.error("متن نظر را وارد کنید");
      return;
    }
    setSavingTestimonial(true);
    try {
      await saveTestimonial({
        id: testimonialForm.id as
          | (string & { __tableName: "testimonials" })
          | undefined,
        quote: testimonialForm.quote.trim(),
        author: testimonialForm.author.trim() || "مشتری Clubinex",
        role: testimonialForm.role.trim() || undefined,
        rating: Number(testimonialForm.rating) || 5,
        emoji: testimonialForm.emoji.trim() || undefined,
        accent: testimonialForm.accent,
        active: testimonialForm.active,
        order: Number(testimonialForm.order) || 0,
      });
      setTestimonialForm(null);
      toast.success("نظر ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSavingTestimonial(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* hero slides */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="size-5 text-primary" />
            <div>
              <h2 className="font-bold">اسلایدر تمام‌صفحه (صفحه اول)</h2>
              <p className="text-xs text-muted-foreground">
                متن، تصویر، فونت و افکت هر اسلاید را از اینجا کنترل کنید.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="rounded-full"
            onClick={() =>
              setHeroForm({ ...EMPTY_HERO, order: String(heroSlides.length) })
            }
          >
            <Plus className="size-4" />
            اسلاید جدید
          </Button>
        </div>

        {heroSlides.length === 0 ? (
          <div className="glass flex flex-col items-center rounded-3xl px-6 py-12 text-center">
            <Layers className="size-9 text-muted-foreground/40" />
            <p className="mt-3 text-sm font-semibold">هنوز اسلایدی ندارید</p>
            <p className="mt-1 text-xs text-muted-foreground">
              اولین اسلاید صفحه اول را بسازید.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {heroSlides.map((s) => (
              <div
                key={s._id}
                className="glass flex items-center gap-3 rounded-2xl p-3"
              >
                <div
                  className={cn(
                    "flex size-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-2xl text-white",
                    SLIDE_ACCENTS[s.accent || "indigo"]?.gradient ||
                      SLIDE_ACCENTS.indigo.gradient,
                  )}
                >
                  {s.emoji || <ImageIcon className="size-6" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{s.title}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>ترتیب {s.order}</span>
                    <span>·</span>
                    <span>
                      {SLIDE_EFFECTS[s.effect || "fade"]?.label || "محو"}
                    </span>
                  </div>
                </div>
                <Badge
                  variant={s.active ? "default" : "outline"}
                  className="shrink-0"
                >
                  {s.active ? "فعال" : "غیرفعال"}
                </Badge>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-8 rounded-full"
                    onClick={() =>
                      setHeroForm({
                        id: s._id,
                        title: s.title,
                        subtitle: s.subtitle ?? "",
                        image: s.image ?? "",
                        emoji: s.emoji ?? "",
                        accent: s.accent ?? "indigo",
                        font: s.font ?? "default",
                        effect: s.effect ?? "fade",
                        ctaText: s.ctaText ?? "",
                        ctaLink: s.ctaLink ?? "",
                        secondaryText: s.secondaryText ?? "",
                        secondaryLink: s.secondaryLink ?? "",
                        active: s.active,
                        order: String(s.order),
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-8 rounded-full text-destructive"
                    onClick={async () => {
                      await removeHero({ id: s._id });
                      toast.success("اسلاید حذف شد");
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* testimonials */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Quote className="size-5 text-primary" />
            <div>
              <h2 className="font-bold">اسلایدر نظرات مشتریان</h2>
              <p className="text-xs text-muted-foreground">
                تعریف و نقل‌قول‌های اعضا و مشتریان را مدیریت کنید.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="rounded-full"
            onClick={() =>
              setTestimonialForm({
                ...EMPTY_TESTIMONIAL,
                order: String(testimonials.length),
              })
            }
          >
            <Plus className="size-4" />
            نظر جدید
          </Button>
        </div>

        {testimonials.length === 0 ? (
          <div className="glass flex flex-col items-center rounded-3xl px-6 py-12 text-center">
            <Quote className="size-9 text-muted-foreground/40" />
            <p className="mt-3 text-sm font-semibold">هنوز نظری ثبت نشده</p>
            <p className="mt-1 text-xs text-muted-foreground">
              اولین نظر را اضافه کنید تا در صفحه اول نمایش داده شود.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {testimonials.map((t) => (
              <div key={t._id} className="glass rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "size-3.5",
                          i < (t.rating ?? 5)
                            ? "fill-amber-400 text-amber-400"
                            : "fill-transparent text-muted-foreground/30",
                        )}
                      />
                    ))}
                  </div>
                  <Badge variant={t.active ? "default" : "outline"}>
                    {t.active ? "فعال" : "غیرفعال"}
                  </Badge>
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-7 text-foreground">
                  «{t.quote}»
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-lg">{t.emoji || "⭐"}</span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">
                        {t.author}
                      </div>
                      {t.role && (
                        <div className="truncate text-xs text-muted-foreground">
                          {t.role}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-8 rounded-full"
                      onClick={() =>
                        setTestimonialForm({
                          id: t._id,
                          quote: t.quote,
                          author: t.author,
                          role: t.role ?? "",
                          rating: String(t.rating ?? 5),
                          emoji: t.emoji ?? "",
                          accent: t.accent ?? "indigo",
                          active: t.active,
                          order: String(t.order),
                        })
                      }
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-8 rounded-full text-destructive"
                      onClick={async () => {
                        await removeTestimonial({ id: t._id });
                        toast.success("نظر حذف شد");
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* hero slide dialog */}
      <Dialog
        open={heroForm !== null}
        onOpenChange={(o) => !o && setHeroForm(null)}
      >
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {heroForm?.id ? "ویرایش اسلاید" : "اسلاید جدید"}
            </DialogTitle>
            <DialogDescription>
              برای پس‌زمینه از آدرس تصویر استفاده کنید؛ بدون تصویر از گرادیان
              رنگی استفاده می‌شود.
            </DialogDescription>
          </DialogHeader>
          {heroForm && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 col-span-2">
                  <Label>عنوان</Label>
                  <Input
                    value={heroForm.title}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, title: e.target.value })
                    }
                    placeholder="همه ارتباطات باشگاه شما، در یک سامانه"
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>توضیح</Label>
                  <Textarea
                    value={heroForm.subtitle}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, subtitle: e.target.value })
                    }
                    placeholder="یک توضیح کوتاه و جذاب…"
                    className="min-h-20"
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>آدرس تصویر پس‌زمینه (اختیاری)</Label>
                  <Input
                    dir="ltr"
                    value={heroForm.image}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, image: e.target.value })
                    }
                    placeholder="https://…/image.jpg"
                    className="text-start"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>شکلک</Label>
                  <Input
                    value={heroForm.emoji}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, emoji: e.target.value })
                    }
                    placeholder="🏛️"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ترتیب</Label>
                  <Input
                    type="number"
                    value={heroForm.order}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, order: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>رنگ پس‌زمینه</Label>
                  <Select
                    value={heroForm.accent}
                    onValueChange={(v) =>
                      setHeroForm({ ...heroForm, accent: v })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SLIDE_ACCENTS).map(([k, a]) => (
                        <SelectItem key={k} value={k}>
                          {a.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>فونت</Label>
                  <Select
                    value={heroForm.font}
                    onValueChange={(v) => setHeroForm({ ...heroForm, font: v })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SLIDE_FONTS).map(([k, f]) => (
                        <SelectItem key={k} value={k}>
                          {f.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>افکت</Label>
                  <Select
                    value={heroForm.effect}
                    onValueChange={(v) =>
                      setHeroForm({ ...heroForm, effect: v })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SLIDE_EFFECTS).map(([k, e]) => (
                        <SelectItem key={k} value={k}>
                          {e.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>متن دکمه اصلی</Label>
                  <Input
                    value={heroForm.ctaText}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, ctaText: e.target.value })
                    }
                    placeholder="شروع رایگان"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>لینک دکمه اصلی</Label>
                  <Input
                    dir="ltr"
                    value={heroForm.ctaLink}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, ctaLink: e.target.value })
                    }
                    placeholder="/auth?returnTo=/dashboard"
                    className="text-start"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>متن دکمه دوم</Label>
                  <Input
                    value={heroForm.secondaryText}
                    onChange={(e) =>
                      setHeroForm({
                        ...heroForm,
                        secondaryText: e.target.value,
                      })
                    }
                    placeholder="مشاهده کاتالوگ"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>لینک دکمه دوم</Label>
                  <Input
                    dir="ltr"
                    value={heroForm.secondaryLink}
                    onChange={(e) =>
                      setHeroForm({
                        ...heroForm,
                        secondaryLink: e.target.value,
                      })
                    }
                    placeholder="/catalog"
                    className="text-start"
                  />
                </div>
                <div className="col-span-2 flex items-center justify-between rounded-2xl bg-white/50 px-4 py-3 dark:bg-white/5">
                  <Label>نمایش در صفحه اول</Label>
                  <Switch
                    checked={heroForm.active}
                    onCheckedChange={(v) =>
                      setHeroForm({ ...heroForm, active: v })
                    }
                  />
                </div>
              </div>
              <Button
                onClick={submitHero}
                disabled={savingHero || !heroForm.title.trim()}
                className="w-full rounded-full"
              >
                {savingHero && <Loader2 className="size-4 animate-spin" />}
                ذخیره اسلاید
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* testimonial dialog */}
      <Dialog
        open={testimonialForm !== null}
        onOpenChange={(o) => !o && setTestimonialForm(null)}
      >
        <DialogContent className="glass max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {testimonialForm?.id ? "ویرایش نظر" : "نظر جدید"}
            </DialogTitle>
            <DialogDescription>
              این نظرها در اسلایدر کوچک صفحه اول نمایش داده می‌شوند.
            </DialogDescription>
          </DialogHeader>
          {testimonialForm && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="col-span-2 space-y-1.5">
                  <Label>متن نظر</Label>
                  <Textarea
                    value={testimonialForm.quote}
                    onChange={(e) =>
                      setTestimonialForm({
                        ...testimonialForm,
                        quote: e.target.value,
                      })
                    }
                    placeholder="مشتری چه می‌گوید؟"
                    className="min-h-24"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>نام</Label>
                  <Input
                    value={testimonialForm.author}
                    onChange={(e) =>
                      setTestimonialForm({
                        ...testimonialForm,
                        author: e.target.value,
                      })
                    }
                    placeholder="مشتری Clubinex"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>سمت / عنوان</Label>
                  <Input
                    value={testimonialForm.role}
                    onChange={(e) =>
                      setTestimonialForm({
                        ...testimonialForm,
                        role: e.target.value,
                      })
                    }
                    placeholder="مدیر فروش"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>امتیاز</Label>
                  <Select
                    value={testimonialForm.rating}
                    onValueChange={(v) =>
                      setTestimonialForm({ ...testimonialForm, rating: v })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["1", "2", "3", "4", "5"].map((r) => (
                        <SelectItem key={r} value={r}>
                          {r} ستاره
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>شکلک / آواتار</Label>
                  <Input
                    value={testimonialForm.emoji}
                    onChange={(e) =>
                      setTestimonialForm({
                        ...testimonialForm,
                        emoji: e.target.value,
                      })
                    }
                    placeholder="⭐"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>رنگ</Label>
                  <Select
                    value={testimonialForm.accent}
                    onValueChange={(v) =>
                      setTestimonialForm({ ...testimonialForm, accent: v })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SLIDE_ACCENTS).map(([k, a]) => (
                        <SelectItem key={k} value={k}>
                          {a.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>ترتیب</Label>
                  <Input
                    type="number"
                    value={testimonialForm.order}
                    onChange={(e) =>
                      setTestimonialForm({
                        ...testimonialForm,
                        order: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="col-span-2 flex items-center justify-between rounded-2xl bg-white/50 px-4 py-3 dark:bg-white/5">
                  <Label>نمایش در صفحه اول</Label>
                  <Switch
                    checked={testimonialForm.active}
                    onCheckedChange={(v) =>
                      setTestimonialForm({ ...testimonialForm, active: v })
                    }
                  />
                </div>
              </div>
              <Button
                onClick={submitTestimonial}
                disabled={savingTestimonial || !testimonialForm.quote.trim()}
                className="w-full rounded-full"
              >
                {savingTestimonial && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                ذخیره نظر
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
