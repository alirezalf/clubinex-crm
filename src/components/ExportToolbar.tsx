import { Button } from "@/components/ui/button";
import { FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface ExportToolbarProps {
  data: any[];
  columns: { key: string; label: string; format?: (val: any) => string }[];
  filename: string;
}

export function ExportToolbar({ data, columns, filename }: ExportToolbarProps) {
  const [printHtml, setPrintHtml] = useState<string | null>(null);
  // Export to CSV (Excel compatible)
  const handleExportExcel = () => {
    try {
      if (!data || data.length === 0) {
        toast.error("داده‌ای برای خروجی وجود ندارد");
        return;
      }

      const headers = columns.map((c) => c.label).join(",");
      const rows = data.map((item) => {
        return columns
          .map((col) => {
            let val = item[col.key];
            if (col.format) {
              val = col.format(val);
            }
            // Escape quotes and wrap in quotes to handle commas and newlines
            const stringVal = String(val ?? "").replace(/"/g, '""');
            return `"${stringVal}"`;
          })
          .join(",");
      });

      const csvContent = [headers, ...rows].join("\n");
      // Add UTF-8 BOM for proper Arabic/Persian character rendering in Excel
      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `${filename}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("خروجی اکسل با موفقیت ایجاد شد");
    } catch (err) {
      console.error(err);
      toast.error("خطا در ایجاد خروجی اکسل");
    }
  };

  // Print (PDF) — renders into #print-report and prints the current window.
  // No window.open: popups are often blocked in embedded previews, which made
  // this button appear "dead". See the @media print rules in index.css.
  const handlePrint = () => {
    try {
      if (!data || data.length === 0) {
        toast.error("داده‌ای برای چاپ وجود ندارد");
        return;
      }

      const tableHeaders = columns
        .map(
          (c) =>
            `<th style="padding: 12px; border: 1px solid #ddd; text-align: right; background-color: #f8f9fa;">${c.label}</th>`,
        )
        .join("");

      const tableRows = data
        .map((item) => {
          const tds = columns
            .map((col) => {
              let val = item[col.key];
              if (col.format) {
                val = col.format(val);
              }
              return `<td style="padding: 12px; border: 1px solid #ddd; text-align: right;">${val ?? ""}</td>`;
            })
            .join("");
          return `<tr>${tds}</tr>`;
        })
        .join("");

      const html = `
        <div style="font-family: Vazirmatn, Tahoma, Arial, sans-serif; color: #333; line-height: 1.9;">
          <h1 style="text-align: center; font-size: 22px; margin: 0 0 18px;">${filename}</h1>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
            <thead>
              <tr>${tableHeaders}</tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
        </div>
      `;

      setPrintHtml(html);
      // Defer so the #print-report node is in the DOM before printing.
      setTimeout(() => {
        window.print();
      }, 60);
    } catch (err) {
      console.error(err);
      toast.error("خطا در آماده‌سازی چاپ");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleExportExcel}
        className="gap-2 h-9"
      >
        <FileText className="size-4" />
        خروجی اکسل
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handlePrint}
        className="gap-2 h-9"
      >
        <Printer className="size-4" />
        چاپ / PDF
      </Button>

      {printHtml && (
        <div id="print-report" dangerouslySetInnerHTML={{ __html: printHtml }} />
      )}
    </div>
  );
}
