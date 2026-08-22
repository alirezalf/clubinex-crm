import { useState, useEffect } from "react";
import { AppShell } from "@/layouts/AppShell";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Send, Bell, Mail, Smartphone, RefreshCw, XCircle, ListOrdered, Bot, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

export default function NotificationsAdminPage() {
  const users = useQuery(api.users.listUsers) || [];
  const jobs = useQuery(api.inAppNotifications.listJobs) || [];
  const rules = useQuery(api.inAppNotifications.listRules) || [];
  const templates = useQuery(api.workflows.listTemplates) || [];
  
  const [targetType, setTargetType] = useState("all");
  const [selectedRole, setSelectedRole] = useState("member");
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
  const [isUserSelectOpen, setIsUserSelectOpen] = useState(false);
  
  const [channels, setChannels] = useState({ inApp: true, sms: false, email: false });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  
  const [isSending, setIsSending] = useState(false);
  const createBulkJob = useMutation(api.inAppNotifications.createBulkJob);
  const cancelJob = useMutation(api.inAppNotifications.cancelJob);
  const retryJob = useMutation(api.inAppNotifications.retryJob);
  const updateRule = useMutation(api.inAppNotifications.updateRule);
  const seedRules = useMutation(api.inAppNotifications.seedRules);

  useEffect(() => {
    seedRules().catch(console.error);
  }, [seedRules]);

  const handleSend = async () => {
    if (!title || !body) {
      toast.error("عنوان و متن پیام الزامی است");
      return;
    }
    
    if (targetType === "custom" && selectedUsers.length === 0) {
      toast.error("لطفاً حداقل یک کاربر را انتخاب کنید");
      return;
    }
    
    if (!channels.inApp && !channels.sms && !channels.email) {
      toast.error("لطفاً حداقل یک کانال ارسال را انتخاب کنید");
      return;
    }
    
    setIsSending(true);
    try {
      if (channels.inApp) {
        await createBulkJob({
          type: "in-app",
          targetType,
          targetRoles: targetType === "role" ? [selectedRole] : undefined,
          targetUserIds: targetType === "custom" ? selectedUsers.map(u => u._id) : undefined,
          title,
          body,
          link: link || undefined,
        });
      }
      if (channels.sms) {
        await createBulkJob({
          type: "sms",
          targetType,
          targetRoles: targetType === "role" ? [selectedRole] : undefined,
          targetUserIds: targetType === "custom" ? selectedUsers.map(u => u._id) : undefined,
          title,
          body,
          link: link || undefined,
        });
      }
      if (channels.email) {
        await createBulkJob({
          type: "email",
          targetType,
          targetRoles: targetType === "role" ? [selectedRole] : undefined,
          targetUserIds: targetType === "custom" ? selectedUsers.map(u => u._id) : undefined,
          title,
          body,
          link: link || undefined,
        });
      }
      
      toast.success("اعلان(ها) با موفقیت در صف ارسال قرار گرفتند");
      setTitle("");
      setBody("");
      setLink("");
    } catch (e: any) {
      toast.error("خطا در ایجاد صف ارسال: " + (e.message || ""));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AppShell>
      <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <Bell className="size-6 text-primary" />
            مدیریت نوتیفیکیشن‌ها
          </h1>
          <p className="text-muted-foreground mt-1">
            ارسال اعلان‌ها، مدیریت صف پردازش و اتوماسیون رویدادها
          </p>
        </div>

        <Tabs defaultValue="send" className="w-full" dir="rtl">
          <TabsList className="mb-4">
            <TabsTrigger value="send" className="gap-2">
              <Send className="size-4" />
              ارسال اعلان
            </TabsTrigger>
            <TabsTrigger value="queue" className="gap-2">
              <ListOrdered className="size-4" />
              صف ارسال (Queue)
            </TabsTrigger>
            <TabsTrigger value="automation" className="gap-2">
              <Bot className="size-4" />
              قوانین خودکار
            </TabsTrigger>
          </TabsList>

          <TabsContent value="send">
            <Card>
              <CardHeader>
                <CardTitle>ارسال اعلان گروهی و تکی</CardTitle>
                <CardDescription>
                  این پیام با استفاده از صف پردازش (Queue) به کاربران ارسال می‌شود تا از افت سرعت سیستم جلوگیری شود.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">گروه هدف</label>
                    <Select value={targetType} onValueChange={setTargetType} dir="rtl">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">همه کاربران (عمومی)</SelectItem>
                        <SelectItem value="role">بر اساس نقش کاربری</SelectItem>
                        <SelectItem value="custom">کاربران خاص (انتخابی)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {targetType === "role" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">انتخاب نقش</label>
                      <Select value={selectedRole} onValueChange={setSelectedRole} dir="rtl">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">مدیران سیستم</SelectItem>
                          <SelectItem value="agent">نمایندگان پشتیبانی</SelectItem>
                          <SelectItem value="member">مشتریان / اعضا</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {targetType === "custom" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">انتخاب کاربران خاص</label>
                      <Popover open={isUserSelectOpen} onOpenChange={setIsUserSelectOpen}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-between" role="combobox" aria-expanded={isUserSelectOpen}>
                            {selectedUsers.length > 0 ? `${selectedUsers.length} کاربر انتخاب شده` : "جستجوی کاربر..."}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0" align="start">
                          <Command>
                            <CommandInput placeholder="جستجو بر اساس نام، ایمیل یا موبایل..." />
                            <CommandEmpty>کاربری یافت نشد.</CommandEmpty>
                            <CommandList>
                              <CommandGroup>
                                {users.map(u => {
                                  const isSelected = selectedUsers.some(su => su._id === u._id);
                                  return (
                                    <CommandItem
                                      key={u._id}
                                      onSelect={() => {
                                        if (isSelected) {
                                          setSelectedUsers(selectedUsers.filter(su => su._id !== u._id));
                                        } else {
                                          setSelectedUsers([...selectedUsers, u]);
                                        }
                                      }}
                                    >
                                      <div className={cn("mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary", isSelected ? "bg-primary text-primary-foreground" : "opacity-50 [&_svg]:invisible")}>
                                        <Check className={cn("h-4 w-4")} />
                                      </div>
                                      {u.name || "کاربر بدون نام"} ({u.phone || u.email})
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                  )}
                </div>

                {targetType === "custom" && selectedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t">
                    {selectedUsers.map(u => (
                      <Badge key={u._id} variant="secondary" className="flex items-center gap-1 text-sm py-1 px-2">
                        {u.name || u.phone || u.email}
                        <XCircle 
                          className="size-3.5 cursor-pointer text-muted-foreground hover:text-foreground ms-1" 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedUsers(prev => prev.filter(su => su._id !== u._id));
                          }} 
                        />
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="space-y-4 pt-4 border-t">
                  <h3 className="text-sm font-semibold">کانال‌های ارسال</h3>
                  <div className="flex flex-wrap gap-6">
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <Checkbox checked={channels.inApp} onCheckedChange={(c) => setChannels({...channels, inApp: c === true})} />
                      <Bell className="size-4 text-primary" />
                      درون‌برنامه‌ای (زنگوله)
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <Checkbox checked={channels.sms} onCheckedChange={(c) => setChannels({...channels, sms: c === true})} />
                      <Smartphone className="size-4 text-emerald-600" />
                      پیامک
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <Checkbox checked={channels.email} onCheckedChange={(c) => setChannels({...channels, email: c === true})} />
                      <Mail className="size-4 text-blue-600" />
                      ایمیل
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">استفاده از قالب‌های ذخیره‌شده (اختیاری)</label>
                    <Select onValueChange={(val) => {
                      const tpl = templates.find(t => t._id === val);
                      if (tpl) {
                        setTitle(tpl.subject || tpl.name);
                        setBody(tpl.body);
                      }
                    }} dir="rtl">
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب قالب ایمیل..." />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map(t => (
                          <SelectItem key={t._id} value={t._id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">انتخاب قالب باعث پر شدن خودکار فیلدهای زیر می‌شود.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">عنوان پیام</label>
                  <Input 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    placeholder="مثال: آپدیت جدید سیستم"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">متن پیام (SMS / Email / In-App)</label>
                  <Textarea 
                    value={body} 
                    onChange={e => setBody(e.target.value)} 
                    placeholder="جزئیات پیام را اینجا بنویسید..."
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">این متن برای تمامی کانال‌های انتخاب شده استفاده خواهد شد.</p>
                </div>

                {channels.inApp && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">لینک ارجاع (فقط درون‌برنامه‌ای)</label>
                    <Input 
                      value={link} 
                      onChange={e => setLink(e.target.value)} 
                      placeholder="مثال: /dashboard"
                      dir="ltr"
                      className="text-left"
                    />
                  </div>
                )}

                <Button onClick={handleSend} disabled={isSending} className="w-full sm:w-auto">
                  <Send className="size-4 ms-2" />
                  شروع ارسال
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="queue">
            <Card>
              <CardHeader>
                <CardTitle>مدیریت صف (Queue)</CardTitle>
                <CardDescription>
                  مشاهده وضعیت اعلان‌های در حال ارسال. پردازش‌ها در دسته‌های ۵۰تایی انجام می‌شوند.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {jobs.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    صف ارسال خالی است.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {jobs.map(job => (
                      <div key={job._id} className="flex flex-col sm:flex-row gap-4 p-4 border rounded-lg items-center justify-between">
                        <div className="flex-1 space-y-1">
                          <h4 className="font-semibold flex items-center gap-2">
                            {job.type === "sms" && <Smartphone className="size-4 text-emerald-600" />}
                            {job.type === "email" && <Mail className="size-4 text-blue-600" />}
                            {job.type === "in-app" && <Bell className="size-4 text-primary" />}
                            {job.title}
                          </h4>
                          <div className="text-sm text-muted-foreground flex items-center gap-2">
                            <span>هدف: {job.targetType === "all" ? "همه" : job.targetType === "role" ? "نقش خاص" : "کاربران خاص"}</span>
                            <span>•</span>
                            <span>وضعیت: 
                              <span className={cn(
                                "ms-1 font-medium",
                                job.status === "completed" && "text-emerald-500",
                                job.status === "processing" && "text-blue-500",
                                job.status === "failed" && "text-red-500",
                                job.status === "cancelled" && "text-muted-foreground",
                                job.status === "pending" && "text-amber-500"
                              )}>
                                {job.status === "completed" ? "تکمیل شده" : 
                                 job.status === "processing" ? "در حال پردازش" :
                                 job.status === "failed" ? "خطا" :
                                 job.status === "cancelled" ? "لغو شده" : "در انتظار"}
                              </span>
                            </span>
                            <span>•</span>
                            <span>پیشرفت: {job.processedCount} از {job.totalCount}</span>
                          </div>
                          {job.status === "processing" && (
                            <div className="w-full h-1.5 bg-secondary rounded-full mt-2 overflow-hidden">
                              <div 
                                className="h-full bg-primary transition-all" 
                                style={{ width: `${Math.max(5, (job.processedCount / job.totalCount) * 100)}%` }} 
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          {(job.status === "pending" || job.status === "processing") && (
                            <Button variant="outline" size="sm" onClick={() => cancelJob({ jobId: job._id })}>
                              <XCircle className="size-4 ms-2" />
                              لغو عملیات
                            </Button>
                          )}
                          {(job.status === "failed" || job.status === "cancelled") && (
                            <Button variant="outline" size="sm" onClick={() => retryJob({ jobId: job._id })}>
                              <RefreshCw className="size-4 ms-2" />
                              تلاش مجدد
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="automation">
            <Card>
              <CardHeader>
                <CardTitle>قوانین ارسال خودکار</CardTitle>
                <CardDescription>
                  این قوانین به صورت خودکار در صورت بروز رویدادها در سیستم اجرا می‌شوند.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {rules.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    هیچ قانونی تعریف نشده است.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {rules.map(rule => (
                      <div key={rule._id} className="p-4 border rounded-lg space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <h4 className="font-semibold text-lg flex items-center gap-2">
                            <Bot className="size-5 text-primary" />
                            {rule.event === "user_signup" ? "ثبت نام کاربر جدید" :
                             rule.event === "birthday" ? "سالروز تولد کاربر" :
                             rule.event === "ticket_update" ? "بروزرسانی تیکت" :
                             rule.event === "order_status" ? "تغییر وضعیت سفارش" : rule.event}
                          </h4>
                          <div className="flex items-center gap-2 bg-secondary/50 p-1.5 rounded-full px-4">
                            <span className="text-sm font-medium">{rule.isActive ? "قانون فعال است" : "قانون غیرفعال است"}</span>
                            <Switch 
                              checked={rule.isActive} 
                              onCheckedChange={(c) => updateRule({
                                id: rule._id,
                                isActive: c,
                                channels: rule.channels,
                                templateTitle: rule.templateTitle,
                                templateBody: rule.templateBody
                              })} 
                            />
                          </div>
                        </div>
                        
                        <div className="pt-2">
                          <h3 className="text-sm font-semibold mb-3">کانال‌های ارسال</h3>
                          <div className="flex flex-wrap gap-6 bg-secondary/20 p-3 rounded-md">
                            <label className="flex items-center gap-2 cursor-pointer text-sm">
                              <Checkbox checked={rule.channels.inApp} 
                                onCheckedChange={(c) => updateRule({
                                  id: rule._id,
                                  isActive: rule.isActive,
                                  channels: { ...rule.channels, inApp: c === true },
                                  templateTitle: rule.templateTitle,
                                  templateBody: rule.templateBody
                                })} 
                              />
                              <Bell className="size-4 text-primary" />
                              درون برنامه‌ای
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer text-sm">
                              <Checkbox checked={rule.channels.sms} 
                                onCheckedChange={(c) => updateRule({
                                  id: rule._id,
                                  isActive: rule.isActive,
                                  channels: { ...rule.channels, sms: c === true },
                                  templateTitle: rule.templateTitle,
                                  templateBody: rule.templateBody
                                })} 
                              />
                              <Smartphone className="size-4 text-emerald-600" />
                              پیامک
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer text-sm">
                              <Checkbox checked={rule.channels.email} 
                                onCheckedChange={(c) => updateRule({
                                  id: rule._id,
                                  isActive: rule.isActive,
                                  channels: { ...rule.channels, email: c === true },
                                  templateTitle: rule.templateTitle,
                                  templateBody: rule.templateBody
                                })} 
                              />
                              <Mail className="size-4 text-blue-600" />
                              ایمیل
                            </label>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium">انتخاب سریع از قالب‌ها</label>
                            <Select onValueChange={(val) => {
                              const tpl = templates.find(t => t._id === val);
                              if (tpl) {
                                updateRule({
                                  id: rule._id,
                                  isActive: rule.isActive,
                                  channels: rule.channels,
                                  templateTitle: tpl.subject || tpl.name,
                                  templateBody: tpl.body
                                });
                              }
                            }} dir="rtl">
                              <SelectTrigger>
                                <SelectValue placeholder="قالب ایمیل..." />
                              </SelectTrigger>
                              <SelectContent>
                                {templates.map(t => (
                                  <SelectItem key={t._id} value={t._id}>{t.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-sm font-medium">عنوان پیام</label>
                            <Input 
                              value={rule.templateTitle} 
                              onChange={(e) => updateRule({
                                id: rule._id,
                                isActive: rule.isActive,
                                channels: rule.channels,
                                templateTitle: e.target.value,
                                templateBody: rule.templateBody
                              })} 
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">متن پیام خودکار</label>
                          <Textarea 
                            value={rule.templateBody} 
                            rows={3}
                            onChange={(e) => updateRule({
                              id: rule._id,
                              isActive: rule.isActive,
                              channels: rule.channels,
                              templateTitle: rule.templateTitle,
                              templateBody: e.target.value
                            })} 
                          />
                          <p className="text-xs text-muted-foreground">متغیرهای مجاز به صورت {'{{variable}}'} پشتیبانی می‌شوند.</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
