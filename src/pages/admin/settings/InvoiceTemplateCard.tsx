/**
 * تنظیمات قالب فاکتور و پیش‌فاکتور
 * شامل هدر، پایین، نام شرکت، آدرس و تلفن
 */
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useMutation } from "convex/react";
import { Loader2, FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function InvoiceTemplateCard({
  settings,
}: {
  settings: Record<string, string> | undefined;
}) {
  const set = useMutation(api.settings.set);

  const [invoiceHeader, setInvoiceHeader] = useState(settings?.invoiceHeader ?? "");
  const [invoiceFooter, setInvoiceFooter] = useState(settings?.invoiceFooter ?? "");
  const [invoiceCompanyName, setInvoiceCompanyName] = useState(settings?.invoiceCompanyName ?? "");
  const [invoiceCompanyAddress, setInvoiceCompanyAddress] = useState(settings?.invoiceCompanyAddress ?? "");
  const [invoiceCompanyPhone, setInvoiceCompanyPhone] = useState(settings?.invoiceCompanyPhone ?? "");
  const [invoiceCompanyLogo, setInvoiceCompanyLogo] = useState(settings?.invoiceCompanyLogo ?? "");
  const [quoteHeader, setQuoteHeader] = useState(settings?.quoteHeader ?? "");
  const [quoteFooter, setQuoteFooter] = useState(settings?.quoteFooter ?? "");
  const [quoteCompanyName, setQuoteCompanyName] = useState(settings?.quoteCompanyName ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await set({ key: "invoiceHeader", value: invoiceHeader });
      await set({ key: "invoiceFooter", value: invoiceFooter });
      await set({ key: "invoiceCompanyName", value: invoiceCompanyName });
      await set({ key: "invoiceCompanyAddress", value: invoiceCompanyAddress });
      await set({ key: "invoiceCompanyPhone", value: invoiceCompanyPhone });
      await set({ key: "invoiceCompanyLogo", value: invoiceCompanyLogo });
      await set({ key: "quoteHeader", value: quoteHeader });
      await set({ key: "quoteFooter", value: quoteFooter });
      await set({ key: "quoteCompanyName", value: quoteCompanyName });
      toast.success("تنظیمات قالب فاکتور ذخیره شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
        <FileText className="size-5 text-primary" />
        تنظیمات قالب فاکتور و پیش‌فاکتور
      </h2>
      <p className="mb-6 text-sm text-muted-foreground">
        اطلاعات شرکت و متن‌های سر و ته فاکتور و پیش‌فاکتور را اینجا تنظیم کنید.
        این اطلاعات هنگام چاپ یا خروجی PDF در پیش‌نمایش فاکتور نمایش داده می‌شوند.
      </p>

      {/* Company Info */}
      <Card className="mb-4">
        <CardContent className="space-y-4 p-5">
          <h3 className="text-sm font-bold">اطلاعات شرکت صادرکننده</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>نام شرکت</Label>
              <Input
                value={invoiceCompanyName}
                onChange={(e) => setInvoiceCompanyName(e.target.value)}
                placeholder="نام شرکت شما"
              />
            </div>
            <div className="space-y-1.5">
              <Label>تلفن</Label>
              <Input
                value={invoiceCompanyPhone}
                onChange={(e) => setInvoiceCompanyPhone(e.target.value)}
                placeholder="۰۲۱-XXXXXXXX"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>آدرس</Label>
            <Input
              value={invoiceCompanyAddress}
              onChange={(e) => setInvoiceCompanyAddress(e.target.value)}
              placeholder="آدرس کامل شرکت"
            />
          </div>
          <div className="space-y-1.5">
            <Label>آدرس تصویر لوگو (URL)</Label>
            <Input
              dir="ltr"
              value={invoiceCompanyLogo}
              onChange={(e) => setInvoiceCompanyLogo(e.target.value)}
              placeholder="https://example.com/logo.png"
            />
          </div>
        </CardContent>
      </Card>

      {/* Invoice Settings */}
      <Card className="mb-4">
        <CardContent className="space-y-4 p-5">
          <h3 className="text-sm font-bold">تنظیمات فاکتور</h3>
          <div className="space-y-1.5">
            <Label>متن هدر فاکتور (بالای سند)</Label>
            <Textarea
              value={invoiceHeader}
              onChange={(e) => setInvoiceHeader(e.target.value)}
              placeholder="مثلاً: با تشکر از اعتماد شما، لطفاً پرداخت را تا تاریخ مشخص انجام دهید."
              className="min-h-16"
            />
          </div>
          <div className="space-y-1.5">
            <Label>متن پایین فاکتور (زیر سند)</Label>
            <Textarea
              value={invoiceFooter}
              onChange={(e) => setInvoiceFooter(e.target.value)}
              placeholder="مثلاً: این فاکتور از طرف شرکت ... صادر شده و مورد تایید مدیریت می‌باشد."
              className="min-h-16"
            />
          </div>
        </CardContent>
      </Card>

      {/* Quote Settings */}
      <Card className="mb-4">
        <CardContent className="space-y-4 p-5">
          <h3 className="text-sm font-bold">تنظیمات پیش‌فاکتور</h3>
          <div className="space-y-1.5">
            <Label>نام شرکت (پیش‌فاکتور)</Label>
            <Input
              value={quoteCompanyName}
              onChange={(e) => setQuoteCompanyName(e.target.value)}
              placeholder="اگر خالی باشد از نام شرکت فاکتور استفاده می‌شود"
            />
          </div>
          <div className="space-y-1.5">
            <Label>متن هدر پیش‌فاکتور</Label>
            <Textarea
              value={quoteHeader}
              onChange={(e) => setQuoteHeader(e.target.value)}
              placeholder="مثلاً: این پیش‌فاکتور صرفاً جهت اطلاع‌رسانی بوده و تعهدی ایجاد نمی‌کند."
              className="min-h-16"
            />
          </div>
          <div className="space-y-1.5">
            <Label>متن پایین پیش‌فاکتور</Label>
            <Textarea
              value={quoteFooter}
              onChange={(e) => setQuoteFooter(e.target.value)}
              placeholder="مثلاً: اعتبار این پیش‌فاکتور ۷ روز می‌باشد."
              className="min-h-16"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleSave}
        disabled={saving}
        className="rounded-full"
      >
        {saving && <Loader2 className="size-4 animate-spin" />}
        ذخیره تنظیمات قالب
      </Button>
    </div>
  );
}
