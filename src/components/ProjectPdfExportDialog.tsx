/**
 * ProjectPdfExportDialog — a print-ready PDF export for a project board.
 *
 * Why not window.open + window.print? In embedded/iframe previews popups are
 * often blocked, which is why a "PDF" button can appear dead. Here we render
 * a live preview inside a normal dialog and print the report through the
 * current document using a dedicated #print-report area (see index.css
 * @media print rules) — no popups involved. A "دانلود HTML" fallback is also
 * offered so the report can be printed to PDF from the downloaded file even
 * if the in-app print dialog is unavailable.
 */
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toFaDigits, formatJalali } from "@/lib/jalali";
import { formatNumber } from "@/lib/format";
import {
  Download,
  Printer,
  FileText,
  CalendarDays,
  User,
  Building2,
  Target,
} from "lucide-react";
import { toast } from "sonner";

export interface ProjectOverview {
  _id: string;
  name: string;
  description?: string | null;
  status: string;
  ownerName?: string | null;
  accountName?: string | null;
  potentialName?: string | null;
  startDate?: number | null;
  dueDate?: number | null;
  taskCounts?: Record<string, number>;
  totalTasks?: number;
  doneTasks?: number;
  trackedMinutes?: number;
  documentsCount?: number;
}

interface TaskRow {
  _id: string;
  title: string;
  status: string;
  order?: number;
  createdAt?: number;
}

interface TimeEntryRow {
  _id: string;
  taskId?: string | null;
  taskTitle?: string | null;
  startTime?: number;
  endTime?: number | null;
  duration?: number | null;
}

const COLUMNS: { id: string; title: string }[] = [
  { id: "todo", title: "برای انجام" },
  { id: "in_progress", title: "در حال انجام" },
  { id: "review", title: "در حال بررسی" },
  { id: "done", title: "انجام شده" },
];

const STATUS_LABELS: Record<string, string> = {
  planning: "در حال برنامه‌ریزی",
  active: "فعال (در حال اجرا)",
  on_hold: "متوقف شده",
  completed: "تکمیل شده",
};

function minutesLabel(minutes: number): string {
  if (minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${toFaDigits(m)} دقیقه`;
  if (m === 0) return `${toFaDigits(h)} ساعت`;
  return `${toFaDigits(h)} ساعت و ${toFaDigits(m)} دقیقه`;
}

function taskTitles(entries: TimeEntryRow[], tasks: TaskRow[]): TimeEntryRow[] {
  const map = new Map(tasks.map((t) => [t._id, t.title]));
  return entries.map((e) => ({
    ...e,
    taskTitle: e.taskId ? (map.get(e.taskId) ?? "—") : "—",
  }));
}

export function ProjectPdfExportDialog({
  open,
  onOpenChange,
  overview,
  tasks,
  timeEntries,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  overview: ProjectOverview | null;
  tasks: TaskRow[];
  timeEntries: TimeEntryRow[];
}) {
  const entries = taskTitles(timeEntries, tasks);
  const totalMinutes = overview?.trackedMinutes ?? 0;
  const progress =
    (overview?.totalTasks ?? 0) > 0
      ? Math.round(((overview?.doneTasks ?? 0) / (overview?.totalTasks ?? 1)) * 100)
      : 0;

  const buildHtml = (): string => {
    const esc = (s: unknown) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const date = (ts?: number | null) =>
      ts ? formatJalali(new Date(ts), "YYYY/MM/DD") : "—";

    const colsHtml = COLUMNS.map((col) => {
      const colTasks = tasks
        .filter((t) => t.status === col.id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const rows = colTasks
        .map(
          (t) =>
            `<tr><td style="padding:8px 10px;border:1px solid #ddd;text-align:right;">${esc(
              t.title,
            )}</td></tr>`,
        )
        .join("");
      return `<h4 style="margin:14px 0 6px;color:#334155;">${esc(col.title)} (${toFaDigits(
        colTasks.length,
      )})</h4>
      <table style="width:100%;border-collapse:collapse;font-size:13px;direction:rtl;">
        <tbody>${rows || '<tr><td style="padding:8px 10px;border:1px solid #ddd;color:#94a3b8;text-align:right;">—</td></tr>'}</tbody>
      </table>`;
    }).join("");

    const timeRows = entries
      .slice(0, 30)
      .map(
        (e) => `<tr>
          <td style="padding:8px 10px;border:1px solid #ddd;text-align:right;">${esc(
            e.taskTitle,
          )}</td>
          <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;">${date(
            e.startTime,
          )}</td>
          <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;">${
            e.endTime ? minutesLabel(e.duration ?? 0) : "در حال اجرا"
          }</td>
        </tr>`,
      )
      .join("");

    return `<!doctype html>
<html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>${esc(overview?.name ?? "گزارش پروژه")}</title>
<style>
  body{font-family:Vazirmatn,Tahoma,sans-serif;color:#1e293b;padding:24px;line-height:1.9;}
  h1{text-align:center;margin:0 0 4px;}
  h2{color:#475569;font-size:14px;font-weight:normal;text-align:center;margin:0 0 20px;}
  table{border-collapse:collapse;width:100%;font-size:13px;}
  th{background:#f1f5f9;padding:8px 10px;border:1px solid #ddd;text-align:center;}
  td{border:1px solid #ddd;}
  .meta{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:0 0 16px;}
  .meta span{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:4px 12px;font-size:12px;}
  .box{border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin:14px 0;}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
  @media(max-width:700px){.grid{grid-template-columns:1fr;}}
</style></head><body>
<h1>${esc(overview?.name ?? "گزارش پروژه")}</h1>
<h2>${esc(STATUS_LABELS[overview?.status ?? ""] ?? overview?.status ?? "")}</h2>
<div class="meta">
  <span>👤 ${esc(overview?.ownerName ?? "—")}</span>
  ${overview?.accountName ? `<span>🏢 ${esc(overview.accountName)}</span>` : ""}
  ${overview?.potentialName ? `<span>🎯 ${esc(overview.potentialName)}</span>` : ""}
  <span>📅 شروع: ${date(overview?.startDate)}</span>
  <span>⏰ پایان: ${date(overview?.dueDate)}</span>
</div>
<div class="box">
  <strong>پیشرفت:</strong> ${toFaDigits(overview?.doneTasks ?? 0)} از ${toFaDigits(
      overview?.totalTasks ?? 0,
    )} وظیفه انجام شده (${toFaDigits(progress)}٪) — زمان ثبت‌شده: ${minutesLabel(totalMinutes)} — اسناد مرتبط: ${toFaDigits(
      overview?.documentsCount ?? 0,
    )}
</div>
<div class="grid">${colsHtml}</div>
${
  entries.length
    ? `<div class="box"><h3 style="margin-top:0;">سوابق زمان‌سنجی</h3>
        <table><thead><tr><th>وظیفه</th><th>شروع</th><th>مدت</th></tr></thead><tbody>${timeRows}</tbody></table></div>`
    : ""
}
<p style="text-align:center;color:#94a3b8;font-size:11px;margin-top:24px;">تولید شده توسط سیستم مدیریت باشگاه مشتریان</p>
</body></html>`;
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch (err) {
      console.error(err);
      toast.error("خطا در باز کردن پنجره چاپ");
    }
  };

  const handleDownload = () => {
    try {
      const blob = new Blob([buildHtml()], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${(overview?.name ?? "project").replace(/[\\/:*?"<>|]/g, "-")}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("فایل گزارش دانلود شد — آن را در مرورگر باز کرده و چاپ/PDF بگیرید");
    } catch (err) {
      console.error(err);
      toast.error("خطا در دانلود گزارش");
    }
  };

  const date = (ts?: number | null) =>
    ts ? formatJalali(new Date(ts), "YYYY/MM/DD") : "—";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="glass max-h-[88dvh] overflow-y-auto scrollbar-hide sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 text-primary" />
              گزارش و خروجی PDF پروژه
            </DialogTitle>
          </DialogHeader>

          {overview ? (
            <div className="space-y-4">
              <div className="rounded-2xl border bg-background/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{overview.name}</h3>
                  <Badge variant="outline" className="rounded-lg">
                    {STATUS_LABELS[overview.status] ?? overview.status}
                  </Badge>
                </div>
                {overview.description && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {overview.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2 py-1">
                    <User className="size-3.5" /> {overview.ownerName ?? "—"}
                  </span>
                  {overview.accountName && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2 py-1">
                      <Building2 className="size-3.5" /> {overview.accountName}
                    </span>
                  )}
                  {overview.potentialName && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2 py-1">
                      <Target className="size-3.5" /> {overview.potentialName}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2 py-1">
                    <CalendarDays className="size-3.5" /> شروع: {date(overview.startDate)} · پایان: {date(overview.dueDate)}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">
                      پیشرفت: {toFaDigits(overview.doneTasks ?? 0)} از{" "}
                      {toFaDigits(overview.totalTasks ?? 0)} وظیفه
                    </span>
                    <span className="text-primary font-bold">
                      {toFaDigits(progress)}٪
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    زمان ثبت‌شده: {minutesLabel(totalMinutes)} · اسناد مرتبط:{" "}
                    {toFaDigits(overview.documentsCount ?? 0)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {COLUMNS.map((col) => {
                  const colTasks = tasks
                    .filter((t) => t.status === col.id)
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
                  return (
                    <div
                      key={col.id}
                      className="rounded-2xl border bg-background/40 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between text-sm font-bold">
                        {col.title}
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                          {toFaDigits(colTasks.length)}
                        </span>
                      </div>
                      <ul className="space-y-1.5">
                        {colTasks.length === 0 ? (
                          <li className="text-xs text-muted-foreground">—</li>
                        ) : (
                          colTasks.map((t) => (
                            <li
                              key={t._id}
                              className="rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm"
                            >
                              {t.title}
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {entries.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border bg-background/40">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-xs text-muted-foreground">
                        <th className="p-2.5 text-center font-medium">وظیفه</th>
                        <th className="p-2.5 text-center font-medium">شروع</th>
                        <th className="p-2.5 text-center font-medium">مدت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.slice(0, 30).map((e) => (
                        <tr key={e._id} className="border-b last:border-0">
                          <td className="p-2.5 text-center">{e.taskTitle}</td>
                          <td className="p-2.5 text-center text-muted-foreground">
                            {date(e.startTime)}
                          </td>
                          <td className="p-2.5 text-center">
                            {e.endTime
                              ? minutesLabel(e.duration ?? 0)
                              : "در حال اجرا"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              داده‌ای برای گزارش وجود ندارد.
            </p>
          )}

          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={handleDownload} className="gap-2">
              <Download className="size-4" />
              دانلود HTML
            </Button>
            <Button onClick={handlePrint} className="gap-2">
              <Printer className="size-4" />
              چاپ / ذخیره PDF
            </Button>
          </DialogFooter>
          <p className="text-center text-[11px] text-muted-foreground">
            در پنجره چاپ مرورگر گزینه «Save as PDF» را انتخاب کنید.
          </p>
        </DialogContent>
      </Dialog>

      {/* Print-only area — rendered while the dialog is open so window.print() shows it */}
      {open && overview && (
        <div id="print-report">
          <div
            style={{
              fontFamily: "Vazirmatn, Tahoma, sans-serif",
              color: "#1e293b",
              lineHeight: 1.9,
            }}
          >
            <h1 style={{ textAlign: "center", fontSize: 22, margin: 0 }}>
              {overview.name}
            </h1>
            <p style={{ textAlign: "center", color: "#475569", margin: "0 0 14px" }}>
              {STATUS_LABELS[overview.status] ?? overview.status}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 12 }}>
              {[
                `کارفرما/مسئول: ${overview.ownerName ?? "—"}`,
                overview.accountName ? `شرکت: ${overview.accountName}` : "",
                overview.potentialName ? `فرصت فروش: ${overview.potentialName}` : "",
                `شروع: ${date(overview.startDate)}`,
                `پایان: ${date(overview.dueDate)}`,
              ]
                .filter(Boolean)
                .map((s) => (
                  <span
                    key={s}
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      padding: "2px 10px",
                      fontSize: 12,
                    }}
                  >
                    {s}
                  </span>
                ))}
            </div>
            <p style={{ fontSize: 13, margin: "0 0 10px" }}>
              پیشرفت: {toFaDigits(overview.doneTasks ?? 0)} از {toFaDigits(overview.totalTasks ?? 0)} وظیفه (
              {toFaDigits(progress)}٪) — زمان ثبت‌شده: {minutesLabel(totalMinutes)} — اسناد مرتبط:{" "}
              {toFaDigits(overview.documentsCount ?? 0)}
            </p>
            {COLUMNS.map((col) => {
              const colTasks = tasks
                .filter((t) => t.status === col.id)
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
              return (
                <div key={col.id} style={{ pageBreakInside: "avoid" }}>
                  <h4 style={{ margin: "12px 0 4px", color: "#334155" }}>
                    {col.title} ({toFaDigits(colTasks.length)})
                  </h4>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <tbody>
                      {colTasks.length === 0 ? (
                        <tr>
                          <td style={{ padding: "6px 10px", border: "1px solid #ddd", color: "#94a3b8" }}>—</td>
                        </tr>
                      ) : (
                        colTasks.map((t) => (
                          <tr key={t._id}>
                            <td style={{ padding: "6px 10px", border: "1px solid #ddd" }}>{t.title}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              );
            })}
            {entries.length > 0 && (
              <div>
                <h4 style={{ margin: "14px 0 4px", color: "#334155" }}>سوابق زمان‌سنجی</h4>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ padding: "6px 10px", border: "1px solid #ddd", background: "#f1f5f9" }}>وظیفه</th>
                      <th style={{ padding: "6px 10px", border: "1px solid #ddd", background: "#f1f5f9" }}>شروع</th>
                      <th style={{ padding: "6px 10px", border: "1px solid #ddd", background: "#f1f5f9" }}>مدت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.slice(0, 30).map((e) => (
                      <tr key={e._id}>
                        <td style={{ padding: "6px 10px", border: "1px solid #ddd" }}>{e.taskTitle}</td>
                        <td style={{ padding: "6px 10px", border: "1px solid #ddd", textAlign: "center" }}>
                          {date(e.startTime)}
                        </td>
                        <td style={{ padding: "6px 10px", border: "1px solid #ddd", textAlign: "center" }}>
                          {e.endTime ? minutesLabel(e.duration ?? 0) : "در حال اجرا"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p style={{ textAlign: "center", color: "#94a3b8", fontSize: 11, marginTop: 18 }}>
              تولید شده توسط سیستم مدیریت باشگاه مشتریان
            </p>
          </div>
        </div>
      )}
    </>
  );
}
