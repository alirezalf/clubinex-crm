import { useState } from "react";
import { Bell, Trash2, CheckCircle2 } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useNavigate } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  
  const notifications = useQuery(api.inAppNotifications.list, { limit: 10 });
  const unreadCount = useQuery(api.inAppNotifications.getUnreadCount) || 0;
  
  const markAsRead = useMutation(api.inAppNotifications.markAsRead);
  const remove = useMutation(api.inAppNotifications.remove);
  const seedNotifications = useMutation(api.inAppNotifications.seedDummyNotifications);

  // Seed on open if empty
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
  };

  const displayNotifications = notifications?.filter(n => !n.isRead) || [];

  const handleMarkAllAsRead = async () => {
    try {
      await markAsRead({});
      toast.success("همه اعلان‌ها به عنوان خوانده شده علامت‌گذاری شدند");
    } catch (e) {
      toast.error("خطا در ارتباط با سرور");
    }
  };
  
  const handleRemoveAll = async () => {
    try {
      await remove({});
      toast.success("همه اعلان‌ها حذف شدند");
    } catch (e) {
      toast.error("خطا در ارتباط با سرور");
    }
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.isRead) {
      await markAsRead({ id: notif._id });
    }
    setOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleRemoveSingle = async (e: React.MouseEvent, id: any) => {
    e.stopPropagation();
    try {
      await remove({ id });
      toast.success("اعلان حذف شد");
    } catch (error) {
      toast.error("خطا در حذف اعلان");
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange} dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10 rounded-full relative"
          aria-label="اعلان‌ها"
          title="اعلان‌ها"
        >
          <Bell className="size-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 end-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground ring-2 ring-background">
              {unreadCount > 9 ? "۹+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between px-3 py-2">
          <span>اعلان‌ها</span>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-6 rounded-md hover:bg-primary/10 hover:text-primary"
              onClick={handleMarkAllAsRead}
              title="خواندن همه"
            >
              <CheckCircle2 className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-6 rounded-md hover:bg-destructive/10 hover:text-destructive"
              onClick={handleRemoveAll}
              title="حذف همه"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <div className="max-h-[300px] overflow-y-auto">
          {notifications === undefined ? (
            <div className="p-4 text-center text-xs text-muted-foreground">در حال بارگذاری...</div>
          ) : displayNotifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
              <Bell className="size-8 opacity-20" />
              <span>هیچ اعلان خوانده‌نشده‌ای ندارید</span>
            </div>
          ) : (
            <DropdownMenuGroup>
              {displayNotifications.map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => handleNotificationClick(notif)}
                  className={cn(
                    "flex flex-col gap-1 cursor-pointer p-3 text-sm transition-colors hover:bg-muted relative group border-b last:border-0",
                    !notif.isRead && "bg-primary/5"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={cn("font-medium", !notif.isRead && "text-primary")}>
                      {notif.title}
                    </span>
                    <button
                      onClick={(e) => handleRemoveSingle(e, notif._id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-opacity"
                      title="حذف"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <span className="text-xs text-muted-foreground line-clamp-2">
                    {notif.body}
                  </span>
                  {!notif.isRead && (
                    <span className="absolute top-1/2 start-1.5 size-1.5 -translate-y-1/2 rounded-full bg-primary" />
                  )}
                </div>
              ))}
            </DropdownMenuGroup>
          )}
        </div>
        <DropdownMenuSeparator />
        <div className="p-2">
          <Button
            variant="ghost"
            className="w-full text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              setOpen(false);
              navigate("/notifications");
            }}
          >
            مشاهده همه اعلان‌ها
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
