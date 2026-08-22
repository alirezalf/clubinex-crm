import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CreditCard,
  Mail,
  MessageSquareText,
  Phone,
  Unplug,
  Save,
  
} from "lucide-react";
import { toast } from "sonner";
import { TestSmsRow } from "./TestSmsRow";
import { TestEmailRow } from "./TestEmailRow";

export function IntegrationsCard() {
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success("تنظیمات با موفقیت ذخیره شد");
    }, 600);
  };

  const services = [
    {
      id: "sms",
      icon: MessageSquareText,
      title: "پنل پیامک (SMS)",
      desc: "تنظیمات اتصال به وب‌سرویس پیامکی برای ارسال کدهای تایید و اطلاع‌رسانی",
      providerOptions: [
        { value: "kavenegar", label: "کاوه‌نگار" },
        { value: "faraz", label: "فراز اس‌ام‌اس" },
        { value: "melipayamak", label: "ملی پیامک" },
        { value: "custom", label: "سایر (Custom API)" },
      ],
      fields: [
        { id: "sms_url", label: "لینک وب‌سرویس (API URL)", type: "url", placeholder: "https://api.kavenegar.com/v1/" },
        { id: "sms_key", label: "کلید دسترسی (API Key)", type: "password", placeholder: "کلید دریافتی از پنل پیامک..." },
        { id: "sms_secret", label: "کد امنیتی (Secret Code)", type: "password", placeholder: "کد امنیتی یا رمز عبور..." },
        { id: "sms_sender", label: "خط فرستنده", type: "text", placeholder: "مثلا: 10008663" },
      ],
      hasTest: "sms",
    },
    {
      id: "email",
      icon: Mail,
      title: "ایمیل تراکنشی",
      desc: "تنظیمات سرویس ایمیل برای ارسال فاکتورها، گزارش‌ها و خبرنامه",
      providerOptions: [
        { value: "resend", label: "Resend" },
        { value: "mailgun", label: "Mailgun" },
        { value: "smtp", label: "SMTP اختصاصی" },
      ],
      fields: [
        { id: "email_url", label: "آدرس سرویس (Endpoint/Host)", type: "url", placeholder: "smtp.example.com" },
        { id: "email_key", label: "کلید دسترسی (API Key)", type: "password", placeholder: "کلید API..." },
        { id: "email_sender", label: "ایمیل فرستنده (From)", type: "email", placeholder: "noreply@clubinex.com" },
      ],
      hasTest: "email",
    },
    {
      id: "payment",
      icon: CreditCard,
      title: "درگاه پرداخت",
      desc: "تنظیمات درگاه بانکی برای پرداخت آنلاین سفارش‌ها و فاکتورها",
      providerOptions: [
        { value: "zarinpal", label: "زرین‌پال" },
        { value: "nextpay", label: "نکست‌پی" },
        { value: "idpay", label: "آیدی‌پی" },
      ],
      fields: [
        { id: "pay_merchant", label: "کد پذیرنده (Merchant ID)", type: "password", placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" },
        { id: "pay_secret", label: "کلید امنیتی (Secret Key)", type: "password", placeholder: "در صورت نیاز..." },
      ],
    },
    {
      id: "telephony",
      icon: Phone,
      title: "مرکز تماس (VoIP)",
      desc: "اتصال به سرویس‌های تلفنی ابری برای ثبت تماس‌ها و پاسخگویی خودکار",
      providerOptions: [
        { value: "twilio", label: "Twilio" },
        { value: "asiatech", label: "آسیاتک / الوات" },
        { value: "custom", label: "سرویس اختصاصی SIP" },
      ],
      fields: [
        { id: "tel_url", label: "لینک وب‌سرویس (API URL)", type: "url", placeholder: "https://api.twilio.com/..." },
        { id: "tel_sid", label: "شناسه حساب (Account SID)", type: "text", placeholder: "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" },
        { id: "tel_token", label: "توکن دسترسی (Auth Token)", type: "password", placeholder: "توکن دریافتی از سرویس‌دهنده..." },
        { id: "tel_number", label: "شماره اختصاصی", type: "text", placeholder: "+1234567890" },
      ],
    },
  ];

  return (
    <div>
      <h2 className="mb-2 flex items-center gap-2 text-xl font-bold">
        <Unplug className="size-5 text-primary" />
        یکپارچه‌سازی و سرویس‌های خارجی
      </h2>
      <p className="mb-8 text-sm leading-relaxed text-muted-foreground max-w-2xl">
        تنظیمات اتصال به درگاه‌های پرداخت، پنل‌های پیامکی، ایمیل و مرکز تماس را 
        با دقت مدیریت کنید. برای هر سرویس باید کلیدهای دسترسی (API Key) و آدرس‌های معتبر 
        را از پنل ارائه‌دهنده دریافت و اینجا وارد نمایید.
      </p>

      <Accordion type="single" collapsible className="w-full space-y-4">
        {services.map((svc) => (
          <AccordionItem
            key={svc.id}
            value={svc.id}
            className="rounded-2xl border border-white/10 bg-background/30 px-2 shadow-sm transition-all hover:bg-background/50 hover:shadow-md data-[state=open]:bg-background/80"
          >
            <AccordionTrigger className="px-4 py-4 hover:no-underline [&[data-state=open]>div>div>div]:text-primary">
              <div className="flex items-center gap-4 text-start">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-muted-foreground transition-colors">
                  <svc.icon className="size-6" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-base mb-1">{svc.title}</h3>
                  <p className="text-sm font-normal text-muted-foreground line-clamp-1">{svc.desc}</p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-6 pt-2">
              <div className="grid gap-6 md:grid-cols-2 mt-4">
                <div className="space-y-2 md:col-span-2">
                  <Label>ارائه‌دهنده سرویس (Provider)</Label>
                  <Select defaultValue={svc.providerOptions[0].value}>
                    <SelectTrigger className="w-full md:w-1/2 h-11" dir="rtl">
                      <SelectValue placeholder="انتخاب سرویس‌دهنده..." />
                    </SelectTrigger>
                    <SelectContent dir="rtl">
                      {svc.providerOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {svc.fields.map((field) => (
                  <div key={field.id} className="space-y-2">
                    <Label htmlFor={field.id}>{field.label}</Label>
                    <Input
                      id={field.id}
                      type={field.type}
                      placeholder={field.placeholder}
                      className="h-11 font-mono text-left"
                      dir="ltr"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/5 pt-6">
                <div className="w-full sm:w-auto">
                  {svc.hasTest === "sms" && <TestSmsRow />}
                  {svc.hasTest === "email" && <TestEmailRow />}
                </div>
                <Button 
                  onClick={handleSave} 
                  disabled={loading} 
                  className="w-full sm:w-auto px-8 h-11"
                >
                  {loading ? (
                    <span className="animate-pulse">در حال ذخیره...</span>
                  ) : (
                    <>
                      <Save className="size-4 ml-2" />
                      ذخیره تنظیمات
                    </>
                  )}
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
