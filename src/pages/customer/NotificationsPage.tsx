import { AppShell } from "@/layouts/AppShell";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, BellRing, Trash2, CheckCircle2, Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Link } from "react-router";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function NotificationsPage() {
  const notifications = useQuery(api.inAppNotifications.list, {});
  const markAsRead = useMutation(api.inAppNotifications.markAsRead);
  const remove = useMutation(api.inAppNotifications.remove);

  const handleMarkAll = async () => {
    try {
      await markAsRead({});
      toast.success("همه اعلان‌ها خوانده شدند");
    } catch {
      toast.error("خطا در عملیات");
    }
  };

  const handleClearAll = async () => {
    try {
      await remove({});
      toast.success("همه اعلان‌ها پاک شدند");
    } catch {
      toast.error("خطا در عملیات");
    }
  };

  return (
    <AppShell>
      <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BellRing className="size-6 text-primary" />
              همه اعلان‌ها
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              تاریخچه تمام پیام‌ها و نوتیفیکیشن‌های سیستم
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleMarkAll}>
              <CheckCircle2 className="size-4 ms-2" />
              خواندن همه
            </Button>
            <Button variant="destructive" size="sm" onClick={handleClearAll}>
              <Trash2 className="size-4 ms-2" />
              حذف همه
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {notifications === undefined ? (
              <div className="text-center py-12 text-muted-foreground">در حال بارگذاری...</div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-16 flex flex-col items-center">
                <Bell className="size-12 text-muted-foreground/30 mb-4" />
                <p className="text-lg font-medium text-foreground">هیچ اعلانی ندارید</p>
                <p className="text-muted-foreground">پیام‌های جدید در اینجا نمایش داده خواهند شد.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px] text-center">وضعیت</TableHead>
                      <TableHead>عنوان اعلان</TableHead>
                      <TableHead>متن پیام</TableHead>
                      <TableHead className="w-[120px]">تاریخ</TableHead>
                      <TableHead className="w-[100px] text-left">عملیات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {notifications.map((notif) => (
                      <TableRow 
                        key={notif._id}
                        className={cn(
                          "transition-colors",
                          !notif.isRead ? "bg-primary/5 hover:bg-primary/10 font-medium" : "text-muted-foreground"
                        )}
                      >
                        <TableCell className="text-center" title={!notif.isRead ? "خوانده نشده" : "خوانده شده"}>
                          {!notif.isRead ? (
                            <Check className="size-4 mx-auto text-primary" />
                          ) : (
                            <CheckCheck className="size-4 mx-auto text-muted-foreground" />
                          )}
                        </TableCell>
                        <TableCell>
                          <div className={cn("flex items-center gap-2", !notif.isRead && "text-primary")}>
                            {notif.title}
                            {!notif.isRead && (
                              <Badge variant="default" className="h-5 px-1.5 text-[10px]">جدید</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[300px] truncate" title={notif.body}>
                          {notif.body}
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap" dir="ltr" style={{ textAlign: 'right' }}>
                          {new Date(notif.createdAt).toLocaleDateString("fa-IR")}
                        </TableCell>
                        <TableCell className="text-left whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {notif.link && (
                              <Button 
                                asChild 
                                variant="ghost" 
                                size="sm" 
                                className="h-8 text-xs px-2"
                              >
                                <Link 
                                  to={notif.link}
                                  onClick={() => {
                                    if (!notif.isRead) {
                                      markAsRead({ id: notif._id }).catch(console.error);
                                    }
                                  }}
                                >
                                  مشاهده
                                </Link>
                              </Button>
                            )}
                            {!notif.isRead && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                title="علامت به عنوان خوانده شده"
                                onClick={() => markAsRead({ id: notif._id })}
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                              >
                                <CheckCircle2 className="size-3.5" />
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              title="حذف"
                              onClick={() => remove({ id: notif._id })}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
