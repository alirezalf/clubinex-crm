import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ROLE_LABELS } from "@/lib/roles";
import { formatJalaliLong } from "@/lib/jalali";
import { toast } from "sonner";
import { CircleUserRound, KeyRound, Loader2, Save } from "lucide-react";
import { useEffect, useState } from "react";

export default function ProfilePage() {
  const { user, isLoading } = useAuth();
  const updateProfile = useMutation(api.users.updateOwnProfile);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nationalCode, setNationalCode] = useState("");
  const [address, setAddress] = useState("");
  const [birthday, setBirthday] = useState("");
  const [image, setImage] = useState("");

  // Sync form fields whenever the user document loads/updates.
  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setPhone(user.phone ?? "");
    setNationalCode(user.nationalCode ?? "");
    setAddress(user.address ?? "");
    setBirthday(user.birthday ?? "");
    setImage(user.image ?? "");
  }, [user]);

  if (isLoading || !user) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-3xl items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
          <span className="ms-2">در حال بارگذاری پروفایل…</span>
        </div>
      </AppShell>
    );
  }

  const initials = (user.name || "C")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        name,
        phone,
        nationalCode,
        address,
        birthday,
        image,
      });
      toast.success("پروفایل شما با موفقیت ذخیره شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "خطا در ذخیره‌سازی پروفایل",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 px-1 py-2">
        {/* header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <CircleUserRound className="size-6 text-primary" />
              پروفایل من
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              اطلاعات حساب و مشخصات شخصی خود را اینجا مدیریت کنید.
            </p>
          </div>
        </div>

        {/* identity card */}
        <Card>
          <CardContent className="flex flex-col items-center gap-4 p-6 sm:flex-row sm:items-center sm:gap-5">
            <Avatar className="size-20">
              <AvatarImage src={user.image || image || ""} />
              <AvatarFallback className="bg-primary/15 text-xl text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 text-center sm:text-start">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="text-lg font-extrabold tracking-tight">
                  {user.name || "عضو Clubinex"}
                </h2>
                {!user.isAnonymous && user.role && (
                  <Badge variant="secondary">
                    {ROLE_LABELS[user.role] ?? user.role}
                  </Badge>
                )}
              </div>
              <p className="mt-1 truncate text-sm text-muted-foreground" dir="ltr">
                {user.email}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                عضویت از {formatJalaliLong(new Date(user._creationTime))}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* editable fields */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">مشخصات شخصی</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pf-name">نام و نام خانوادگی</Label>
                <Input
                  id="pf-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: علی رضایی"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-phone">شماره موبایل</Label>
                <Input
                  id="pf-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912xxxxxxx"
                  dir="ltr"
                  className="h-11 text-start"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-national">کد ملی</Label>
                <Input
                  id="pf-national"
                  value={nationalCode}
                  onChange={(e) => setNationalCode(e.target.value)}
                  placeholder="۱۰ رقمی"
                  dir="ltr"
                  className="h-11 text-start"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-birthday">
                  تاریخ تولد (شمسی، قالب MM-DD)
                </Label>
                <Input
                  id="pf-birthday"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  placeholder="مثلاً: ۰۵-۱۴ برای ۱۴ خرداد"
                  dir="ltr"
                  className="h-11 text-start"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-address">آدرس</Label>
              <Textarea
                id="pf-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="آدرس کامل محل سکونت"
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-image">آدرس تصویر پروفایل (اختیاری)</Label>
              <Input
                id="pf-image"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://…"
                dir="ltr"
                className="h-11 text-start"
              />
              <p className="text-xs text-muted-foreground">
                لینک مستقیم یک تصویر را وارد کنید تا به‌عنوان آواتار نمایش داده
                شود.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => document.getElementById("pf-name")?.focus()}
                type="button"
              >
                <KeyRound className="size-4" />
                تغییر رمز عبور (از منوی حساب)
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="gap-2 font-bold"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                <Save className="size-4" />
                ذخیره تغییرات
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
