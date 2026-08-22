import { Button } from "@/components/ui/button";
import { FileText, Printer } from "lucide-react";
import { toast } from "sonner";

interface ExportToolbarProps {
  data: any[];
  columns: { key: string; label: string; format?: (val: any) => string }[];
  filename: string;
}

export function ExportToolbar({ data, columns, filename }: ExportToolbarProps) {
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

  // Print (PDF)
  const handlePrint = () => {
    try {
      if (!data || data.length === 0) {
        toast.error("داده‌ای برای چاپ وجود ندارد");
        return;
      }

      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        toast.error("لطفاً مسدودکننده پاپ‌آپ مرورگر خود را غیرفعال کنید");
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
        <html dir="rtl" lang="fa">
          <head>
            <title>چاپ - ${filename}</title>
            <style>
              body { font-family: Tahoma, Arial, sans-serif; padding: 20px; color: #333; }
              h1 { text-align: center; margin-bottom: 20px; font-size: 24px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
              @media print {
                body { padding: 0; }
                button { display: none; }
              }
            </style>
          </head>
          <body>
            <h1>${filename}</h1>
            <table>
              <thead>
                <tr>${tableHeaders}</tr>
              </thead>
              <tbody>
                ${tableRows}
              </tbody>
            </table>
            <script>
              window.onload = function() { window.print(); window.close(); }
            </script>
          </body>
        </html>
      `;

      printWindow.document.write(html);
      printWindow.document.close();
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
    </div>
  );
}
