import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Plus, MessageCircle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Id } from "../../../convex/_generated/dataModel";
import { AppShell } from "@/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SocialIntegrationPage() {
  const integrations = useQuery(api.marketing.listIntegrations) || [];
  const messages = useQuery(api.marketing.listSocialMessages) || [];
  const apiStatus = useQuery(api.marketing.checkApiKeys);

  const createIntegration = useMutation(api.marketing.createIntegration);
  const convertToLead = useMutation(api.marketing.convertSocialMessageToLead);
  const mockReceive = useMutation(api.marketing.mockReceiveSocialMessage);

  const [platform, setPlatform] = useState<
    "telegram" | "instagram" | "whatsapp"
  >("telegram");
  const [accountName, setAccountName] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createIntegration({ platform, accountName });
      setAccountName("");
      toast.success("حساب متصل شد");
    } catch (err: any) {
      toast.error(err.message || "خطا در اتصال");
    }
  };

  const handleSimulateMsg = async (integrationId: Id<"socialIntegrations">) => {
    try {
      await mockReceive({
        integrationId,
        externalSenderName: "کاربر تستی",
        body: "سلام، من اطلاعات بیشتری درباره محصولات شما می‌خواستم.",
      });
      toast.success("پیام تستی دریافت شد");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleConvertToLead = async (messageId: Id<"socialMessages">) => {
    try {
      await convertToLead({ messageId });
      toast.success("پیام به سرنخ تبدیل شد!");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">CRM / Marketing</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            ادغام شبکه‌های اجتماعی
          </h1>
          <p className="mt-2 text-muted-foreground">
            اتصال به تلگرام، اینستاگرام و واتس‌اپ برای دریافت مستقیم پیام‌ها و
            سرنخ‌ها
          </p>
        </div>
      </div>

      {/* API Status Alert for Graceful Degradation */}
      {apiStatus && (!apiStatus.whatsapp || !apiStatus.telegram) && (
        <div className="mb-6 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-4 rounded-xl text-sm">
          <strong>توجه:</strong> کلیدهای اتصال رسمی (API Keys) برای تلگرام یا
          واتس‌اپ در تنظیمات سرور (env) یافت نشدند. سیستم بدون خطا در{" "}
          <strong>حالت شبیه‌سازی (Simulated)</strong> کار می‌کند تا زمانی که
          مقادیر واقعی را وارد کنید.
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Form to add integration */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg border-b border-border/50 pb-3">
              اتصال حساب جدید
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label>پلتفرم</Label>
                <Select
                  value={platform}
                  onValueChange={(v: any) => setPlatform(v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="telegram">تلگرام (Telegram)</SelectItem>
                    <SelectItem value="instagram">
                      اینستاگرام (Instagram)
                    </SelectItem>
                    <SelectItem value="whatsapp">واتس‌اپ (WhatsApp)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>نام حساب / آیدی</Label>
                <Input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="@clubinex_bot"
                  required
                />
              </div>
              <Button type="submit" className="w-full gap-2">
                <Plus className="size-4" />
                اتصال حساب
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* List of active integrations */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg border-b border-border/50 pb-3">
              حساب‌های متصل
            </CardTitle>
          </CardHeader>
          <CardContent>
            {integrations.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8 glass rounded-xl">
                هیچ حسابی متصل نیست.
              </p>
            ) : (
              <div className="space-y-3">
                {integrations.map((int: any) => (
                  <div
                    key={int._id}
                    className="p-4 border rounded-xl flex flex-wrap items-center justify-between gap-4 bg-muted/20"
                  >
                    <div>
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        <span className="capitalize">{int.platform}</span>
                        <Badge
                          variant="default"
                          className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] h-5"
                        >
                          فعال
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {int.accountName}
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSimulateMsg(int._id)}
                    >
                      شبیه‌سازی دریافت پیام
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Inbox */}
      <Card>
        <CardHeader className="bg-muted/30">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-muted-foreground" />
            <CardTitle className="text-lg">
              صندوق پیام‌های شبکه‌های اجتماعی
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border/50">
          {messages.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground text-sm glass">
              پیامی دریافت نشده است.
            </div>
          ) : (
            messages.map((msg: any) => (
              <div
                key={msg._id}
                className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/10 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold text-foreground">
                      {msg.externalSenderName}
                    </span>
                    <Badge
                      variant="secondary"
                      className="capitalize font-normal text-xs"
                    >
                      {msg.platform}
                    </Badge>
                    {msg.leadId && (
                      <Badge
                        variant="outline"
                        className="text-primary border-primary/20 bg-primary/5 text-xs font-normal"
                      >
                        تبدیل شده به سرنخ
                      </Badge>
                    )}
                  </div>
                  <p className="text-foreground/80 text-sm">{msg.body}</p>
                </div>
                {!msg.leadId && (
                  <Button
                    variant="outline"
                    className="text-primary hover:text-primary hover:bg-primary/5"
                    onClick={() => handleConvertToLead(msg._id)}
                  >
                    تبدیل به سرنخ (Lead)
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
