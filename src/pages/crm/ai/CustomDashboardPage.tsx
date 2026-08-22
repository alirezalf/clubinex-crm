import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";


import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  LayoutDashboard,
  Plus,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Activity,
  Trash2,
  TrendingUp,
  Users,
  Sparkles,
  Headphones,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import { toast } from "sonner";
import { formatPrice, formatNumber, formatDate } from "@/lib/format";
import { Id } from "@/convex/_generated/dataModel";

// Predefined available widget types and their metadata
export interface WidgetConfig {
  id: string;
  type:
    | "kpi"
    | "funnel_bar"
    | "monthly_revenue"
    | "leads_source_pie"
    | "tickets_status"
    | "top_accounts"
    | "pipeline_area";
  title: string;
  metricKey?: string;
  colorScheme?: string;
  width: "full" | "half" | "third";
}

const WIDGET_TEMPLATES: {
  type: WidgetConfig["type"];
  title: string;
  desc: string;
  icon: any;
  defaultWidth: WidgetConfig["width"];
  category: "فروش و مالی" | "سرنخ‌ها و مشتریان" | "پشتیبانی و تیکت‌ها";
}[] = [
  {
    type: "kpi",
    title: "کارت شاخص کلیدی (KPI Card)",
    desc: "نمایش یک عدد آماری کلیدی همراه روند رشد (درآمد، فرصت‌ها، سرنخ‌ها)",
    icon: Activity,
    defaultWidth: "third",
    category: "فروش و مالی",
  },
  {
    type: "monthly_revenue",
    title: "نمودار خطی/میله‌ای درآمد ماهانه",
    desc: "روند فروش و سفارشات پرداخت‌شده در ۶ ماه اخیر",
    icon: TrendingUp,
    defaultWidth: "half",
    category: "فروش و مالی",
  },
  {
    type: "funnel_bar",
    title: "نمودار میله‌ای قیف فروش (Funnel)",
    desc: "توزیع ارزش و تعداد فرصت‌های معاملاتی در مراحل ۷‌گانه پایپ‌لاین",
    icon: BarChart3,
    defaultWidth: "half",
    category: "فروش و مالی",
  },
  {
    type: "leads_source_pie",
    title: "نمودار دایره‌ای منابع جذب سرنخ",
    desc: "سهم کانال‌های ورودی (وب‌سایت، تبلیغات، معرفی، تلفن و رویداد)",
    icon: PieChartIcon,
    defaultWidth: "half",
    category: "سرنخ‌ها و مشتریان",
  },
  {
    type: "top_accounts",
    title: "جدول و میله‌ای ۵ حساب برتر تجاری",
    desc: "حساب‌های مشتری با بیشترین حجم مالی معاملات برنده و باز",
    icon: Users,
    defaultWidth: "half",
    category: "سرنخ‌ها و مشتریان",
  },
  {
    type: "tickets_status",
    title: "وضعیت تیکت‌های پشتیبانی و رضایت",
    desc: "تعداد تیکت‌های باز، در حال اقدام و اولویت‌بندی فوریت‌ها",
    icon: Headphones,
    defaultWidth: "half",
    category: "پشتیبانی و تیکت‌ها",
  },
  {
    type: "pipeline_area",
    title: "نمودار انباشته ارزش خط لوله فروش",
    desc: "روند تجمعی ارزش فرصت‌های معامله به تفکیک مراحل",
    icon: LineChartIcon,
    defaultWidth: "full",
    category: "فروش و مالی",
  },
];

const COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#06b6d4",
  "#f43f5e",
];

export default function CustomDashboardPage() {
  const dashboards = useQuery(api.dashboards.listDashboards, {});
  const metricsData = useQuery(api.dashboards.getAvailableMetrics, {});
  const createDashboard = useMutation(api.dashboards.createDashboard);
  const updateDashboard = useMutation(api.dashboards.updateDashboard);
  const deleteDashboard = useMutation(api.dashboards.deleteDashboard);

  // States
  const [selectedDashboardId, setSelectedDashboardId] = useState<string | null>(
    null,
  );
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [addWidgetDialogOpen, setAddWidgetDialogOpen] = useState(false);
  const [newDashName, setNewDashName] = useState("");
  const [newDashDesc, setNewDashDesc] = useState("");
  const [selectedTemplatePreset, setSelectedTemplatePreset] =
    useState<string>("sales_executive");

  // State for adding a custom widget
  const [widgetType, setWidgetType] =
    useState<WidgetConfig["type"]>("monthly_revenue");
  const [widgetTitle, setWidgetTitle] = useState("");
  const [widgetMetricKey, setWidgetMetricKey] = useState("totalRevenue");
  const [widgetWidth, setWidgetWidth] = useState<WidgetConfig["width"]>("half");

  const activeDashboard = dashboards?.find(
    (d) => d._id === selectedDashboardId,
  );

  // Default preset generator
  const getPresetWidgets = (preset: string): WidgetConfig[] => {
    if (preset === "sales_executive") {
      return [
        {
          id: "w_kpi_1",
          type: "kpi",
          title: "مجموع درآمد و سفارشات",
          metricKey: "totalRevenue",
          width: "third",
        },
        {
          id: "w_kpi_2",
          type: "kpi",
          title: "ارزش خط لوله باز",
          metricKey: "openPipelineValue",
          width: "third",
        },
        {
          id: "w_kpi_3",
          type: "kpi",
          title: "نرخ تبدیل سرنخ‌ها",
          metricKey: "conversionRate",
          width: "third",
        },
        {
          id: "w_rev",
          type: "monthly_revenue",
          title: "روند فروش و وصولی ۶ ماه اخیر",
          width: "half",
        },
        {
          id: "w_funnel",
          type: "funnel_bar",
          title: "توزیع مراحل پایپ‌لاین فروش",
          width: "half",
        },
        {
          id: "w_top",
          type: "top_accounts",
          title: "مشتریان و حساب‌های برتر",
          width: "full",
        },
      ];
    } else if (preset === "marketing_leads") {
      return [
        {
          id: "w_kpi_leads",
          type: "kpi",
          title: "کل سرنخ‌های ثبت‌شده",
          metricKey: "totalLeads",
          width: "third",
        },
        {
          id: "w_kpi_new",
          type: "kpi",
          title: "سرنخ‌های جدید",
          metricKey: "newLeads",
          width: "third",
        },
        {
          id: "w_kpi_camp",
          type: "kpi",
          title: "کمپین‌های فعال",
          metricKey: "activeCampaigns",
          width: "third",
        },
        {
          id: "w_leads_pie",
          type: "leads_source_pie",
          title: "سهم کانال‌های جذب ورودی",
          width: "half",
        },
        {
          id: "w_pipeline",
          type: "pipeline_area",
          title: "جریان ارزش معامله در مراحل",
          width: "half",
        },
      ];
    } else if (preset === "support_crm") {
      return [
        {
          id: "w_kpi_act_tick",
          type: "kpi",
          title: "تیکت‌های در دست اقدام",
          metricKey: "activeTickets",
          width: "third",
        },
        {
          id: "w_kpi_all_tick",
          type: "kpi",
          title: "کل تیکت‌های پشتیبانی",
          metricKey: "totalTickets",
          width: "third",
        },
        {
          id: "w_kpi_act_tasks",
          type: "kpi",
          title: "فعالیت‌های باز CRM",
          metricKey: "pendingActivities",
          width: "third",
        },
        {
          id: "w_ticket_chart",
          type: "tickets_status",
          title: "تفکیک وضعیت و اولویت پاسخگویی",
          width: "half",
        },
        {
          id: "w_top_cust",
          type: "top_accounts",
          title: "سازمان‌ها و حساب‌های درگیر",
          width: "half",
        },
      ];
    }
    return [];
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDashName.trim()) return;

    try {
      const initialWidgets = getPresetWidgets(selectedTemplatePreset);
      const newId = await createDashboard({
        name: newDashName,
        description: newDashDesc || undefined,
        config: { widgets: initialWidgets },
      });
      toast.success("داشبورد اختصاصی با ویجت‌های تحلیلی ایجاد شد.");
      setNewDashName("");
      setNewDashDesc("");
      setCreateDialogOpen(false);
      setSelectedDashboardId(newId as string);
    } catch {
      toast.error("خطا در ایجاد داشبورد سفارشی.");
    }
  };

  const handleAddWidget = async () => {
    if (!activeDashboard) return;

    const currentWidgets: WidgetConfig[] =
      activeDashboard.config?.widgets || [];
    const newWidget: WidgetConfig = {
      id: `w_${crypto.randomUUID()}`,
      type: widgetType,
      title:
        widgetTitle ||
        WIDGET_TEMPLATES.find((t) => t.type === widgetType)?.title ||
        "ویجت تحلیلی",
      metricKey: widgetMetricKey,
      width: widgetWidth,
    };

    const updatedWidgets = [...currentWidgets, newWidget];

    try {
      await updateDashboard({
        dashboardId: activeDashboard._id,
        name: activeDashboard.name,
        config: { ...activeDashboard.config, widgets: updatedWidgets },
      });
      toast.success("ویجت جدید با موفقیت به داشبورد افزوده شد.");
      setAddWidgetDialogOpen(false);
      setWidgetTitle("");
    } catch {
      toast.error("خطا در افزودن ویجت.");
    }
  };

  const handleDeleteWidget = async (widgetId: string) => {
    if (!activeDashboard) return;
    const currentWidgets: WidgetConfig[] =
      activeDashboard.config?.widgets || [];
    const updatedWidgets = currentWidgets.filter((w) => w.id !== widgetId);

    try {
      await updateDashboard({
        dashboardId: activeDashboard._id,
        name: activeDashboard.name,
        config: { ...activeDashboard.config, widgets: updatedWidgets },
      });
      toast.success("ویجت از داشبورد حذف شد.");
    } catch {
      toast.error("خطا در حذف ویجت.");
    }
  };

  const handleDeleteDashboard = (id: Id<"customDashboards">) => {
    toast("حذف داشبورد سفارشی", {
      description:
        "آیا از حذف این داشبورد اطمینان دارید؟ این عمل قابل بازگشت نیست.",
      action: {
        label: "تایید و حذف",
        onClick: async () => {
          try {
            await deleteDashboard({ dashboardId: id });
            if (selectedDashboardId === id) {
              setSelectedDashboardId(null);
            }
            toast.success("داشبورد با موفقیت حذف شد.");
          } catch {
            toast.error("خطا در حذف داشبورد.");
          }
        },
      },
      cancel: {
        label: "انصراف",
        onClick: () => {},
      },
    });
  };

  if (dashboards === undefined || metricsData === undefined) {
    return (
      <AppShell>
        <div className="flex h-72 items-center justify-center flex-col gap-3">
          <Loader2 className="size-9 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            در حال بارگذاری داده‌های داشبوردساز و شاخص‌های کسب‌وکار...
          </p>
        </div>
      </AppShell>
    );
  }

  // Auto-select first dashboard if none selected
  if (!selectedDashboardId && dashboards.length > 0) {
    setSelectedDashboardId(dashboards[0]._id);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header and Action Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-primary/10 text-primary">
                <LayoutDashboard className="size-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  داشبوردساز سفارشی (Custom Dashboards)
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  طراحی پنل‌های تحلیلی دلخواه، ترکیب ویجت‌های زنده CRM، فروش و
                  پشتیبانی
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {dashboards.length > 0 && (
              <Select
                value={selectedDashboardId || ""}
                onValueChange={(val) => setSelectedDashboardId(val)}
              >
                <SelectTrigger className="w-[190px] h-9 text-xs font-semibold bg-background shadow-xs">
                  <SelectValue placeholder="انتخاب داشبورد..." />
                </SelectTrigger>
                <SelectContent align="end">
                  {dashboards.map((d) => (
                    <SelectItem key={d._id} value={d._id} className="text-xs">
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Button
              onClick={() => setCreateDialogOpen(true)}
              size="sm"
              className="gap-1.5 rounded-xl shadow-xs font-bold text-xs h-9"
            >
              <Plus className="size-4" />
              ساخت داشبورد جدید
            </Button>
          </div>
        </div>

        {/* Dashboard Empty State */}
        {dashboards.length === 0 ? (
          <Card className="border-dashed bg-card/60 backdrop-blur-sm">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center max-w-lg mx-auto space-y-4">
              <div className="size-16 rounded-3xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                <LayoutDashboard className="size-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-foreground">
                  هنوز هیچ داشبورد سفارشی نساخته‌اید
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  با داشبوردساز اختصاصی می‌توانید نماهای مدیریتی و اجرایی دلخواه
                  شامل نمودارهای فروش، وضعیت تیکت‌ها و قیف بازاریابی بسازید.
                </p>
              </div>
              <Button
                onClick={() => setCreateDialogOpen(true)}
                className="rounded-full gap-2 px-6 shadow-md text-xs font-bold"
              >
                <Plus className="size-4" />
                ایجاد اولین داشبورد با الگوهای آماده
              </Button>
            </CardContent>
          </Card>
        ) : (
          /* Active Dashboard Canvas */
          activeDashboard && (
            <div className="space-y-5">
              {/* Dashboard Sub-Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/40 p-3.5 rounded-2xl border">
                <div className="flex items-center gap-3">
                  <Badge
                    variant="outline"
                    className="bg-primary/5 text-primary border-primary/20 px-2.5 py-1 text-xs"
                  >
                    داشبورد فعال
                  </Badge>
                  <h2 className="text-base font-extrabold text-foreground">
                    {activeDashboard.name}
                  </h2>
                  <span className="text-xs text-muted-foreground hidden md:inline">
                    (به‌روزرسانی:{" "}
                    {formatDate(
                      activeDashboard.updatedAt || activeDashboard.createdAt,
                    )}
                    )
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAddWidgetDialogOpen(true)}
                    className="h-8 gap-1.5 text-xs rounded-xl bg-card hover:bg-primary/5 border-primary/30 text-primary font-bold shadow-2xs"
                  >
                    <Plus className="size-3.5" />
                    افزودن ویجت تحلیلی
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteDashboard(activeDashboard._id)}
                    className="h-8 gap-1 text-xs rounded-xl text-destructive hover:bg-destructive/10"
                    title="حذف کل داشبورد"
                  >
                    <Trash2 className="size-3.5" />
                    <span className="hidden sm:inline">حذف داشبورد</span>
                  </Button>
                </div>
              </div>

              {/* Widgets Grid Container */}
              {!activeDashboard.config?.widgets ||
              activeDashboard.config.widgets.length === 0 ? (
                <div className="border border-dashed rounded-3xl p-12 text-center space-y-3 bg-card/40">
                  <BarChart3 className="size-10 text-muted-foreground/40 mx-auto" />
                  <h4 className="text-sm font-bold text-foreground">
                    این داشبورد هنوز ویجتی ندارد
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    برای شروع تحلیل و پایش، روی دکمه افزودن ویجت تحلیلی کلیک
                    کنید.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAddWidgetDialogOpen(true)}
                    className="gap-1.5 text-xs rounded-full"
                  >
                    <Plus className="size-3.5" />
                    افزودن ویجت به این صفحه
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5">
                  {activeDashboard.config.widgets.map(
                    (widget: WidgetConfig) => (
                      <WidgetRenderer
                        key={widget.id}
                        widget={widget}
                        metrics={metricsData}
                        onDelete={() => handleDeleteWidget(widget.id)}
                      />
                    ),
                  )}
                </div>
              )}
            </div>
          )
        )}

        {/* Dialog: Create Dashboard */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <LayoutDashboard className="size-5 text-primary" />
                ایجاد داشبورد تحلیلی جدید
              </DialogTitle>
              <DialogDescription className="text-xs">
                یک نام انتخاب کرده و در صورت تمایل از الگوهای آماده برای چیدمان
                اولیه استفاده کنید.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">نام داشبورد</Label>
                <Input
                  required
                  value={newDashName}
                  placeholder="مثلاً: گزارش ماهانه مدیران، پایش سرنخ‌های پاییز"
                  onChange={(e) => setNewDashName(e.target.value)}
                  className="text-xs sm:text-sm h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  الگوی اولیه و پیش‌فرض ویجت‌ها
                </Label>
                <div className="grid grid-cols-1 gap-2 pt-1">
                  {[
                    {
                      id: "sales_executive",
                      title: "داشبورد جامع فروش و درآمد",
                      desc: "شاخص‌های مالی، نمودار ۶ ماهه، قیف پایپ‌لاین و مشتریان برتر",
                    },
                    {
                      id: "marketing_leads",
                      title: "داشبورد بازاریابی و سرنخ‌ها",
                      desc: "کانال‌های جذب، سرنخ‌های جدید و ارزش تجمیعی فرصت‌ها",
                    },
                    {
                      id: "support_crm",
                      title: "داشبورد عملیات و تیکت‌ها",
                      desc: "وضعیت تیکت‌های باز، فعالیت‌های معوق و سازمان‌های فعال",
                    },
                    {
                      id: "empty",
                      title: "صفحه خام (بدون ویجت اولیه)",
                      desc: "شروع از صفحه سفید و افزودن دستی ویجت‌ها",
                    },
                  ].map((preset) => (
                    <div
                      key={preset.id}
                      onClick={() => setSelectedTemplatePreset(preset.id)}
                      className={`p-3 rounded-xl border text-start cursor-pointer transition-all ${
                        selectedTemplatePreset === preset.id
                          ? "bg-primary/10 border-primary shadow-xs"
                          : "bg-card hover:bg-muted/50 border-border"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">
                          {preset.title}
                        </span>
                        {selectedTemplatePreset === preset.id && (
                          <CheckCircle2 className="size-4 text-primary" />
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {preset.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <DialogFooter className="pt-3 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateDialogOpen(false)}
                >
                  انصراف
                </Button>
                <Button type="submit" size="sm" className="font-bold gap-1.5">
                  <Plus className="size-4" />
                  ایجاد داشبورد
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog: Add Widget */}
        <Dialog
          open={addWidgetDialogOpen}
          onOpenChange={setAddWidgetDialogOpen}
        >
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base font-bold">
                <Sparkles className="size-5 text-primary" />
                افزودن ویجت تحلیلی به داشبورد
              </DialogTitle>
              <DialogDescription className="text-xs">
                نوع ویجت و ابعاد نمایش آن را در بوم داشبورد تعیین کنید.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">
                  انتخاب نوع ویجت و نمودار
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto p-1">
                  {WIDGET_TEMPLATES.map((tmpl) => {
                    const Icon = tmpl.icon;
                    const isSelected = widgetType === tmpl.type;
                    return (
                      <div
                        key={tmpl.type}
                        onClick={() => {
                          setWidgetType(tmpl.type);
                          setWidgetWidth(tmpl.defaultWidth);
                          if (!widgetTitle) setWidgetTitle(tmpl.title);
                        }}
                        className={`p-2.5 rounded-xl border text-start cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? "bg-primary/10 border-primary shadow-xs"
                            : "bg-card hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="p-1 rounded-lg bg-primary/10 text-primary">
                            <Icon className="size-3.5" />
                          </div>
                          <span className="text-xs font-bold text-foreground">
                            {tmpl.title}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1.5 line-clamp-2">
                          {tmpl.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {widgetType === "kpi" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    شاخص مورد سنجش در کارت
                  </Label>
                  <Select
                    value={widgetMetricKey}
                    onValueChange={setWidgetMetricKey}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="انتخاب شاخص..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="totalRevenue" className="text-xs">
                        مجموع کل درآمد و فروش
                      </SelectItem>
                      <SelectItem value="wonDealsValue" className="text-xs">
                        ارزش فرصت‌های برنده شده
                      </SelectItem>
                      <SelectItem value="openPipelineValue" className="text-xs">
                        ارزش باز خط لوله فروش
                      </SelectItem>
                      <SelectItem value="totalLeads" className="text-xs">
                        تعداد کل سرنخ‌ها
                      </SelectItem>
                      <SelectItem value="newLeads" className="text-xs">
                        سرنخ‌های جدید پیگیری نشده
                      </SelectItem>
                      <SelectItem value="conversionRate" className="text-xs">
                        درصد نرخ تبدیل سرنخ‌ها
                      </SelectItem>
                      <SelectItem value="activeTickets" className="text-xs">
                        تیکت‌های در دست اقدام پشتیبانی
                      </SelectItem>
                      <SelectItem value="pendingActivities" className="text-xs">
                        فعالیت‌های باز CRM
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">
                    عنوان سفارشی روی ویجت
                  </Label>
                  <Input
                    value={widgetTitle}
                    placeholder="مثلاً: وضعیت فروش فصل جاری"
                    onChange={(e) => setWidgetTitle(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">عرض در صفحه</Label>
                  <Select
                    value={widgetWidth}
                    onValueChange={(val: any) => setWidgetWidth(val)}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="third" className="text-xs">
                        یک‌سوم عرض (کوچک - ۱ ستون)
                      </SelectItem>
                      <SelectItem value="half" className="text-xs">
                        نصف عرض (متوسط - ۲ ستون)
                      </SelectItem>
                      <SelectItem value="full" className="text-xs">
                        تمام عرض (بزرگ - ۳ ستون)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter className="pt-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddWidgetDialogOpen(false)}
                >
                  انصراف
                </Button>
                <Button
                  type="button"
                  onClick={handleAddWidget}
                  size="sm"
                  className="font-bold gap-1.5"
                >
                  <Plus className="size-4" />
                  افزودن به بوم
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}

/**
 * Individual widget renderer with responsive Recharts charts
 */
function WidgetRenderer({
  widget,
  metrics,
  onDelete,
}: {
  widget: WidgetConfig;
  metrics: any;
  onDelete: () => void;
}) {
  const colSpanClass =
    widget.width === "full"
      ? "md:col-span-2 lg:col-span-3"
      : widget.width === "half"
        ? "md:col-span-1 lg:col-span-2"
        : "md:col-span-1 lg:col-span-1";

  // KPI Widget render
  if (widget.type === "kpi") {
    const kpis = metrics?.kpis || {};
    let valueDisplay = "—";
    let subText = "شاخص لحظه‌ای سیستم";
    const key = widget.metricKey || "totalRevenue";

    if (
      key === "totalRevenue" ||
      key === "wonDealsValue" ||
      key === "openPipelineValue"
    ) {
      valueDisplay = formatPrice(kpis[key] || 0);
    } else if (key === "conversionRate") {
      valueDisplay = `${kpis[key] || 0}٪`;
      subText = "نرخ تبدیل سرنخ‌ها به فرصت/مشتری";
    } else {
      valueDisplay = `${formatNumber(kpis[key] || 0)} مورد`;
    }

    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold text-muted-foreground">
            {widget.title}
          </CardTitle>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-1">
          <div className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
            {valueDisplay}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-emerald-500 inline-block" />
            {subText}
          </p>
        </CardContent>
      </Card>
    );
  }

  // Monthly Revenue Chart
  if (widget.type === "monthly_revenue") {
    const data = metrics?.monthlyTrends || [];
    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              {widget.title}
            </CardTitle>
            <CardDescription className="text-[11px]">
              مجموع فرصت‌های برنده و سفارشات وصولی
            </CardDescription>
          </div>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`}
                />
                <Tooltip
                  formatter={(value: any) => [
                    formatPrice(Number(value)),
                    "درآمد",
                  ]}
                  contentStyle={{
                    backgroundColor: "#1e1e2d",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Bar
                  dataKey="deals"
                  name="فرصت‌های برنده"
                  fill="#6366f1"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="orders"
                  name="سفارشات پرداختی"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Legend
                  wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Funnel Stage Bar Chart
  if (widget.type === "funnel_bar") {
    const data = metrics?.funnel || [];
    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <BarChart3 className="size-4 text-primary" />
              {widget.title}
            </CardTitle>
            <CardDescription className="text-[11px]">
              ارزش ریالی مراحل هفت‌گانه خط لوله فروش
            </CardDescription>
          </div>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`}
                  tick={{ fontSize: 10 }}
                />
                <YAxis
                  dataKey="label"
                  type="category"
                  width={80}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip
                  formatter={(value: any, name: any, item: any) => [
                    `${formatPrice(Number(value))} (${item.payload.count} معامله)`,
                    "ارزش مرحله",
                  ]}
                  contentStyle={{
                    backgroundColor: "#1e1e2d",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]}>
                  {data.map((_: any, index: number) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Leads by Source Pie Chart
  if (widget.type === "leads_source_pie") {
    const data = metrics?.leadsBySource || [];
    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <PieChartIcon className="size-4 text-primary" />
              {widget.title}
            </CardTitle>
            <CardDescription className="text-[11px]">
              تفکیک کانال‌های جذب مشتری و ورودی‌ها
            </CardDescription>
          </div>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            {data.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                هنوز داده‌ای برای منابع سرنخ ثبت نشده است.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="label"
                    label={({ label, percent }) =>
                      `${label} (${(percent * 100).toFixed(0)}%)`
                    }
                    labelLine={false}
                  >
                    {data.map((_: any, index: number) => (
                      <Cell
                        key={`pie-cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any) => [`${value} سرنخ`, "تعداد"]}
                    contentStyle={{
                      backgroundColor: "#1e1e2d",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "11px",
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "11px", paddingTop: "5px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Top Accounts Table & List
  if (widget.type === "top_accounts") {
    const data = metrics?.topAccounts || [];
    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Users className="size-4 text-primary" />
              {widget.title}
            </CardTitle>
            <CardDescription className="text-[11px]">
              مشتریان با بالاترین گردش مالی
            </CardDescription>
          </div>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {data.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-muted-foreground">
              حساب تجاری با فرصت معامله فعال یافت نشد.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.map((acc: any, i: number) => (
                <div
                  key={acc.id}
                  className="p-2.5 rounded-xl border bg-muted/20 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="size-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-[11px]">
                      {i + 1}
                    </span>
                    <div>
                      <div className="font-bold text-foreground">
                        {acc.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {acc.dealCount} فرصت معامله
                      </div>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="font-extrabold text-primary">
                      {formatPrice(acc.totalValue)}
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      برنده: {formatPrice(acc.wonValue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Tickets Status & Resolution
  if (widget.type === "tickets_status") {
    const data = metrics?.ticketsByStatus || [];
    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Headphones className="size-4 text-primary" />
              {widget.title}
            </CardTitle>
            <CardDescription className="text-[11px]">
              تفکیک درخواست‌های پشتیبانی
            </CardDescription>
          </div>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(value: any) => [`${value} تیکت`, "تعداد"]}
                  contentStyle={{
                    backgroundColor: "#1e1e2d",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Bar
                  dataKey="count"
                  name="تعداد تیکت"
                  fill="#06b6d4"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Pipeline Area Trend
  if (widget.type === "pipeline_area") {
    const data = metrics?.monthlyTrends || [];
    return (
      <Card
        className={`${colSpanClass} relative group border shadow-xs hover:shadow-sm transition-all bg-card/90`}
      >
        <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <LineChartIcon className="size-4 text-primary" />
              {widget.title}
            </CardTitle>
            <CardDescription className="text-[11px]">
              مجموع ارزش تراکنش‌های مالی و درآمد ناخالص ماهانه
            </CardDescription>
          </div>
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all rounded"
            title="حذف ویجت"
          >
            <Trash2 className="size-3.5" />
          </button>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
              >
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`}
                />
                <Tooltip
                  formatter={(value: any) => [
                    formatPrice(Number(value)),
                    "مجموع درآمد",
                  ]}
                  contentStyle={{
                    backgroundColor: "#1e1e2d",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#6366f1"
                  fillOpacity={1}
                  fill="url(#colorRev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}
