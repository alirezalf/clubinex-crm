import React, { useState } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { ExportToolbar } from "@/components/ExportToolbar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Loader2, Bot, Sparkles, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ForecastingPage() {
  const forecast = useQuery(api.advancedSales.getForecast);
  const generateInsight = useAction(api.ai.generateForecastInsight);

  const [insightLoading, setInsightLoading] = useState(false);
  const [insightResult, setInsightResult] = useState<{
    text: string;
    isFallback?: boolean;
  } | null>(null);

  const printRef = React.useRef<HTMLDivElement>(null);
  const tableRef = React.useRef<HTMLTableElement>(null);

  if (forecast === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const handleGenerateInsight = async () => {
    if (!forecast || forecast.length === 0) {
      toast.error("داده‌ای برای تحلیل وجود ندارد");
      return;
    }

    setInsightLoading(true);
    setInsightResult(null);
    try {
      const dataString = JSON.stringify(forecast);
      const res = await generateInsight({ forecastData: dataString });
      setInsightResult({ text: res.text || "", isFallback: res.isFallback });
    } catch (err) {
      toast.error("خطا در دریافت تحلیل هوشمند");
    } finally {
      setInsightLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              پیش‌بینی فروش (Forecasting)
            </h1>
            <p className="text-muted-foreground mt-1">
              تخمین درآمد ماه‌های آینده بر اساس فرصت‌های فروش (Pipeline).
            </p>
          </div>
          <ExportToolbar
            data={forecast}
            columns={[
              { key: "month", label: "ماه" },
              {
                key: "pipeline",
                label: "ارزش کل پایپ‌لاین",
                format: (v) => v.toLocaleString(),
              },
              {
                key: "expected",
                label: "درآمد مورد انتظار",
                format: (v) => v.toLocaleString(),
              },
              {
                key: "bestCase",
                label: "بهترین حالت",
                format: (v) => v.toLocaleString(),
              },
            ]}
            filename="sales-forecast"
          />
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bot className="size-5 text-primary" />
                تحلیل هوشمند (AI Insight)
              </CardTitle>
              <CardDescription>
                بررسی روند پیش‌بینی و دریافت پیشنهادات مدیریتی بر اساس هوش
                مصنوعی
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              className="gap-2"
              onClick={handleGenerateInsight}
              disabled={insightLoading}
            >
              {insightLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4 text-amber-500" />
              )}
              تولید تحلیل جدید
            </Button>
          </CardHeader>
          <CardContent>
            {insightResult ? (
              <div
                className={`mt-4 p-4 rounded-lg text-sm leading-relaxed ${insightResult.isFallback ? "bg-destructive/10 text-destructive border border-destructive/20" : "bg-primary/5 border border-primary/10"}`}
              >
                {insightResult.isFallback && (
                  <div className="flex items-center gap-2 mb-2 font-bold">
                    <AlertTriangle className="size-4" />
                    حالت آفلاین (بدون اتصال به سرور AI)
                  </div>
                )}
                <div className="whitespace-pre-wrap">{insightResult.text}</div>
              </div>
            ) : (
              <div className="mt-4 text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg flex items-center justify-center border border-dashed">
                برای دریافت تحلیل روی دکمه "تولید تحلیل جدید" کلیک کنید.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>نمودار پیش‌بینی درآمد</CardTitle>
            <CardDescription>
              بر اساس احتمال موفقیت فرصت‌های فروش
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={forecast}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis
                    tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`}
                  />
                  <RechartsTooltip
                    formatter={(val: number) => val.toLocaleString() + " تومان"}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    name="ارزش کل پایپ‌لاین"
                    dataKey="pipeline"
                    stroke="#94a3b8"
                    strokeDasharray="5 5"
                  />
                  <Line
                    type="monotone"
                    name="درآمد مورد انتظار (Expected)"
                    dataKey="expected"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    name="بهترین حالت (Best Case)"
                    dataKey="bestCase"
                    stroke="#22c55e"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>جزئیات پیش‌بینی</CardTitle>
          </CardHeader>
          <CardContent>
            {forecast.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                هیچ فرصت فروشی ثبت نشده است.
              </div>
            ) : (
              <div className="rounded-md border">
                <Table ref={tableRef}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ماه</TableHead>
                      <TableHead className="text-right">
                        ارزش کل پایپ‌لاین
                      </TableHead>
                      <TableHead className="text-right">
                        درآمد مورد انتظار (Expected)
                      </TableHead>
                      <TableHead className="text-right">
                        بهترین حالت (Best Case)
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forecast.map((f) => (
                      <TableRow key={f.month}>
                        <TableCell className="font-medium" dir="ltr">
                          {f.month}
                        </TableCell>
                        <TableCell className="text-right">
                          {f.pipeline.toLocaleString()} تومان
                        </TableCell>
                        <TableCell className="text-right text-sky-600 font-semibold">
                          {f.expected.toLocaleString()} تومان
                        </TableCell>
                        <TableCell className="text-right text-emerald-600 font-semibold">
                          {f.bestCase.toLocaleString()} تومان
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
