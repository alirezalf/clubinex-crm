import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarClock,
  Contact,
  CreditCard,
  Database,
  FileSpreadsheet,
  FileText,
  Filter,
  GitBranch,
  Headset,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Moon,
  Palette,
  Phone,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Store,
  UserCog,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";

export interface GuideItem {
  icon: typeof Store;
  title: string;
  location: string;
  description: string;
}

export const GUIDE_ROUTES: Record<string, string> = {
  "داشبورد من": "/dashboard",
  "کاتالوگ و جستجو": "/catalog",
  انجمن: "/community",
  گفت‌وگو: "/chat",
  "تیکت پشتیبانی": "/tickets",
  "پیام‌های باشگاه": "/inbox",
  "صف پشتیبانی (چت زنده)": "/support",
  "پنل مدیریت": "/admin",
  "مدیریت کاتالوگ": "/admin",
  "مدیریت رزروها": "/admin",
  "مدیریت سفارش‌ها": "/admin",
  "مدیریت محتوا": "/admin",
  "مخاطبان و مشتریان": "/crm/contacts",
  "مرکز تماس": "/admin",
  "گزارش فعالیت": "/admin",
  "پرونده مشتری": "/crm/contacts",
  "تنظیمات برنامه": "/admin/settings",
  "فرصت‌های فروش (لوله فروش)": "/crm/pipeline",
  "سرنخ‌ها و تبدیل": "/crm/leads",
  "شرکت‌ها (حساب‌ها)": "/crm/accounts",
  "مخاطبان (ماژول Contacts)": "/crm/contacts",
  فعالیت‌ها: "/crm/activities",
  پیش‌فاکتورها: "/crm/quotes",
  فاکتورها: "/crm/invoices",
  کمپین‌ها: "/crm/campaigns",
  گزارش‌ها: "/crm/reports",
  "قالب‌های ایمیل": "/crm/templates",
  گردش‌کار: "/crm/workflows",
  "کاربران و نقش‌ها": "/admin/users",
  "پیامک (SMS)": "/admin/settings",
  ایمیل: "/admin/settings",
  "درگاه پرداخت": "/admin/settings",
  "سامانه تلفنی": "/admin/settings",
  "رنگ و فونت برنامه": "/admin/settings",
  "حساب مدیر ارشد": "/auth",
};

export const MEMBER_ITEMS: GuideItem[] = [
  {
    icon: LayoutDashboard,
    title: "داشبورد من",
    location: "داشبورد",
    description:
      "نمای کلی حساب شما: رزروهای پیش‌رو، سفارش‌ها، هزینه کل و پست‌های شما. رزروها را از همین‌جا می‌توانید لغو کنید.",
  },
  {
    icon: Store,
    title: "کاتالوگ و جستجو",
    location: "کاتالوگ",
    description:
      "همه خدمات و محصولات باشگاه با جستجوی زنده و فیلتر دسته‌بندی. روی هر آیتم کلیک کنید تا جزئیات را ببینید.",
  },
  {
    icon: CalendarCheck,
    title: "رزرو نوبت",
    location: "صفحه هر آیتم ← دکمه رزرو",
    description:
      "تاریخ را با تقویم شمسی انتخاب کنید، ساعت را از بین ساعات خالی بردارید و نوبت‌تان ثبت می‌شود. تأیید نهایی با باشگاه است.",
  },
  {
    icon: CreditCard,
    title: "خرید و پرداخت",
    location: "صفحه هر آیتم ← پرداخت",
    description:
      "تعداد را انتخاب کنید، روش پرداخت (آنلاین یا در محل) را برگزینید و سفارش ثبت می‌شود. پرداخت آنلاین از درگاه زرین‌پال انجام می‌شود.",
  },
  {
    icon: MessagesSquare,
    title: "انجمن",
    location: "انجمن",
    description:
      "پست بگذارید، روی پست‌های دیگران نظر بدهید و با دکمه «پیام خصوصی» با هر عضو گفت‌وگوی مستقیم شروع کنید.",
  },
  {
    icon: MessageCircle,
    title: "گفت‌وگو",
    location: "گفت‌وگو",
    description:
      "چت لحظه‌ای عضو به عضو. گفت‌وگوهای جدید و پاسخ‌نخورده با نشانگر شمارنده در منو مشخص می‌شوند.",
  },
  {
    icon: LifeBuoy,
    title: "تیکت پشتیبانی",
    location: "تیکت‌ها",
    description:
      "مشکل یا سوال‌تان را به‌صورت تیکت ثبت کنید؛ پاسخ باشگاه با ایمیل و پیامک به شما اطلاع داده می‌شود.",
  },
  {
    icon: Inbox,
    title: "پیام‌های باشگاه",
    location: "پیام‌ها",
    description:
      "گفت‌وگوی مستقیم با باشگاه برای اعلان‌ها، ابلاغ‌ها و پرسش‌های اداری.",
  },
];

export const ADMIN_ITEMS: GuideItem[] = [
  {
    icon: ShieldCheck,
    title: "پنل مدیریت",
    location: "مدیریت",
    description:
      "نمای کلی باشگاه: تعداد اعضا، رزروها، درآمد و سفارش‌ها. دسترسی فقط برای حساب مدیر.",
  },
  {
    icon: Store,
    title: "مدیریت کاتالوگ",
    location: "مدیریت ← کاتالوگ",
    description:
      "افزودن، ویرایش و حذف خدمات و محصولات: نام، قیمت، دسته‌بندی، مدت زمان، امکان رزرو و نمایش در صفحه اصلی.",
  },
  {
    icon: CalendarCheck,
    title: "مدیریت رزروها",
    location: "مدیریت ← رزروها",
    description:
      "مشاهده همه نوبت‌ها، تأیید یا لغو رزرو. تأیید رزرو به‌صورت خودکار ایمیل و پیامک تأیید برای عضو می‌فرستد.",
  },
  {
    icon: CreditCard,
    title: "مدیریت سفارش‌ها",
    location: "مدیریت ← سفارش‌ها",
    description:
      "پیگیری پرداخت‌ها و وضعیت سفارش‌ها (پرداخت‌شده، در انتظار، لغوشده) و کد رهگیری پرداخت آنلاین.",
  },
  {
    icon: MessagesSquare,
    title: "مدیریت محتوا",
    location: "مدیریت ← محتوا",
    description:
      "حذف پست‌ها و دیدگاه‌های نامناسب انجمن برای سالم نگه‌داشتن فضای باشگاه.",
  },
  {
    icon: Users,
    title: "مخاطبان و مشتریان",
    location: "مدیریت ← مخاطبان",
    description:
      "دفترچه مخاطبان با طبقه‌بندی وفاداری (جدید، عادی، وفادار، VIP). روی هر مخاطب کلیک کنید تا پرونده کامل او باز شود.",
  },
  {
    icon: Phone,
    title: "مرکز تماس",
    location: "مدیریت ← تماس‌ها",
    description:
      "گوشی تلفن باشگاه: شماره‌گیری خروجی، تاریخچه تماس‌های ورودی/خروجی با شناسایی خودکار نام تماس‌گیرنده از دفترچه مخاطبان، و ثبت دستی تماس.",
  },
  {
    icon: ScrollText,
    title: "گزارش فعالیت",
    location: "مدیریت ← گزارش فعالیت",
    description:
      "صد رویداد آخر سیستم: چه کسی، چه زمانی، چه کاری انجام داده — برای پیگیری و امنیت.",
  },
  {
    icon: Users,
    title: "پرونده مشتری",
    location: "روی هر مخاطب در مدیریت ← مخاطبان",
    description:
      "تاریخچه کامل ارتباط با مشتری: سفارش‌ها، رزروها، تیکت‌ها، پیام‌ها و تماس‌ها در یک خط زمانی؛ تغییر دستی طبقه وفاداری.",
  },
  {
    icon: Settings,
    title: "تنظیمات برنامه",
    location: "آیکن چرخ‌دنده در نوار بالا یا مدیریت ← تنظیمات برنامه",
    description:
      "نام و شعار باشگاه، رنگ و فونت رابط، پیام اعلامیه صفحه اصلی و لایسنس زمان‌دار برنامه.",
  },
];

export const SALES_ITEMS: GuideItem[] = [
  {
    icon: Filter,
    title: "فرصت‌های فروش (لوله فروش)",
    location: "CRM ← فرصت‌های فروش",
    description:
      "کانبان مراحل فروش: تماس اولیه تا برنده/بازنده با مبلغ، احتمال موفقیت و تاریخ بسته شدن. فرصت‌ها را بین مراحل جابه‌جا کنید.",
  },
  {
    icon: UserPlus,
    title: "سرنخ‌ها و تبدیل",
    location: "CRM ← سرنخ‌ها",
    description:
      "ثبت مشتریان بالقوه با منبع و وضعیت. دکمه «تبدیل به فرصت» مثل Vtiger از سرنخ، شرکت + مخاطب + فرصت فروش می‌سازد.",
  },
  {
    icon: Building2,
    title: "شرکت‌ها (حساب‌ها)",
    location: "CRM ← شرکت‌ها",
    description:
      "مشتریان سازمانی با صنعت، تعداد پرسنل و درآمد سالانه؛ تعداد مخاطبان و فرصت‌های مرتبط هر شرکت نمایش داده می‌شود.",
  },
  {
    icon: Contact,
    title: "مخاطبان (ماژول Contacts)",
    location: "CRM ← مخاطبان",
    description:
      "اشخاص کلیدی هر شرکت با رده وفاداری (جدید/عادی/وفادار/ویژه)، منبع جذب و مجموع ارزش فرصت‌های مرتبط.",
  },
  {
    icon: CalendarClock,
    title: "فعالیت‌ها",
    location: "CRM ← فعالیت‌ها",
    description:
      "وظایف، جلسات و تماس‌های پیگیری با تاریخ سررسید شمسی، اولویت و وضعیت. عقب‌افتاده‌ها جداگانه هشدار داده می‌شوند.",
  },
  {
    icon: FileText,
    title: "پیش‌فاکتورها",
    location: "فروش ← پیش‌فاکتورها",
    description:
      "قیمت‌گذاری پیش از فروش با شماره سریال، وضعیت (پیش‌نویس/ارسال/پذیرفته/رد) و اتصال به فرصت و شرکت.",
  },
  {
    icon: FileSpreadsheet,
    title: "فاکتورها",
    location: "فروش ← فاکتورها",
    description:
      "صدور فاکتور از سفارش‌های پرداخت‌شده با یک کلیک یا ثبت دستی؛ تغییر وضعیت تا پرداخت و لغو.",
  },
  {
    icon: Megaphone,
    title: "کمپین‌ها",
    location: "فروش ← کمپین‌ها",
    description:
      "کمپین‌های بازاریابی (ایمیل/پیامک/شبکه‌های اجتماعی) با بودجه، بازده پیش‌بینی، هزینه واقعی و شمارش سرنخ‌های جذب‌شده.",
  },
  {
    icon: BarChart3,
    title: "گزارش‌ها",
    location: "گزارش‌ها ← گزارش‌های فروش",
    description:
      "قیف فروش، فروش ماهانه (۶ ماه)، سرنخ‌ها بر اساس منبع و شرکت‌های برتر بر اساس ارزش فرصت‌های باز.",
  },
  {
    icon: Headset,
    title: "صف پشتیبانی (چت زنده)",
    location: "پشتیبانی ← صف پشتیبانی",
    description:
      "گفتگوهای زنده مشتریان بر اساس دپارتمان (پشتیبانی/فروش/مالی/فنی). با باز کردن هر گفتگو به شما اختصاص می‌یابد؛ پاسخ شما به مشتری می‌رسد و پرونده او با یک کلیک باز می‌شود.",
  },
  {
    icon: Mail,
    title: "قالب‌های ایمیل",
    location: "پشتیبانی ← قالب‌های ایمیل",
    description:
      "قالب‌های آماده اطلاع‌رسانی به اعضا؛ از گردش‌کار برای ارسال خودکار استفاده می‌شوند.",
  },
  {
    icon: GitBranch,
    title: "گردش‌کار",
    location: "مدیریت باشگاه ← گردش‌کار",
    description:
      "قوانین خودکار: هنگام ثبت سرنخ یا تیکت، فعالیت پیگیری بساز یا ایمیل بفرست — با شرط و کلید روشن/خاموش.",
  },
  {
    icon: UserCog,
    title: "کاربران و نقش‌ها",
    location: "مدیریت باشگاه ← کاربران و نقش‌ها",
    description:
      "همه حساب‌های سامانه با شمار سفارش و رزرو؛ تغییر نقش هر کاربر بین مدیر، کاربر و عضو.",
  },
];

export const SERVICE_ITEMS: GuideItem[] = [
  {
    icon: Send,
    title: "پیامک (SMS)",
    location: "کلیدها ← KAVENEGAR_API_KEY",
    description:
      "ارسال خودکار پیامک تأیید رزرو، سفارش و پاسخ تیکت از پنل کاوه‌نگار. بدون کلید، ارسال انجام نمی‌شود.",
  },
  {
    icon: Mail,
    title: "ایمیل",
    location: "کلیدها ← RESEND_API_KEY",
    description:
      "ایمیل‌های تراکنشی فارسی با قالب باشگاه برای تأیید رزرو، سفارش و تیکت از سرویس Resend.",
  },
  {
    icon: CreditCard,
    title: "درگاه پرداخت",
    location: "کلیدها ← ZARINPAL_MERCHANT_ID",
    description:
      "پرداخت آنلاین واقعی از درگاه زرین‌پال. تا زمان تنظیم کلید، پرداخت به‌صورت آزمایشی (دمو) ثبت می‌شود.",
  },
  {
    icon: Phone,
    title: "سامانه تلفنی",
    location: "کلیدها ← TWILIO_*",
    description:
      "اتصال تماس‌های واقعی به وب‌هوک /webhooks/calls برای شناسایی تماس‌گیرنده و ثبت خودکار در مرکز تماس.",
  },
  {
    icon: Database,
    title: "پایگاه داده",
    location: "database/mysql-schema.sql",
    description:
      "طرح کامل داده همه بخش‌ها به‌صورت MySQL (اعضا، مخاطبان، کاتالوگ، رزرو، سفارش، انجمن، چت، تیکت، تماس، امنیت).",
  },
  {
    icon: Zap,
    title: "همگام‌سازی لحظه‌ای",
    location: "همه صفحات",
    description:
      "همه بخش‌ها به‌صورت زنده با هم همگام می‌شوند؛ چند کاربر هم‌زمان تغییرات یکدیگر را بدون تازه‌سازی صفحه می‌بینند.",
  },
];

export const APPEARANCE_ITEMS: GuideItem[] = [
  {
    icon: Moon,
    title: "حالت تاریک / روشن",
    location: "پایین منوی کناری ← «ظاهر»",
    description:
      "با یک کلیک بین شیشه‌ای روشن و تیره جابه‌جا شوید. انتخاب شما برای همه صفحات ذخیره می‌شود.",
  },
  {
    icon: Palette,
    title: "رنگ و فونت برنامه",
    location: "تنظیمات برنامه ← ظاهر",
    description:
      "رنگ اصلی (نیلی، سبز، سرخ، کهربایی، آبی) و فونت رابط را مطابق هویت باشگاه تغییر دهید؛ بلافاصله در همه‌جا اعمال می‌شود.",
  },
  {
    icon: KeyRound,
    title: "حساب مدیر ارشد",
    location: "صفحه ورود ← تب رمز عبور",
    description:
      "admin@clubinex.app با رمز پیش‌فرض وارد شوید (در صفحه ورود نمایش داده می‌شود). پیش از انتشار، رمز را از کلیدها تغییر دهید.",
  },
];
