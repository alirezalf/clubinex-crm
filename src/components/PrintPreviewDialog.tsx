/**
 * مودال پیش‌نمایش و چاپ فاکتور / پیش‌فاکتور
 * قابل استفاده مجدد برای هر دو بخش — با تنظیمات سفارشی شرکت
 */
import { api } from "@/convex/_generated/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useQuery } from "convex/react";
import { Printer, Download } from "lucide-react";

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface PrintItem {
  type: "quote" | "invoice";
  number: string;
  name: string;
  accountName?: string;
  total: number;
  status: string;
  statusLabel: string;
  createdAt: string;
  validUntil?: string;
  notes?: string;
  items?: InvoiceLineItem[];
}

function buildPrintHtml(
  item: PrintItem,
  template: {
    header?: string;
    footer?: string;
    companyName?: string;
    companyAddress?: string;
    companyPhone?: string;
    companyLogo?: string;
  },
) {
  const title = item.type === "quote" ? "پیش‌فاکتور" : "فاکتور فروش";
  const companyName = template.companyName || "شرکت";
  const header = template.header || "";
  const footer = template.footer || "";

  // Build items table
  let itemsTable = "";
  if (item.items && item.items.length > 0) {
    const rows = item.items
      .map(
        (it, i) =>
          `<tr>
            <td style="text-align:center;padding:10px;border-bottom:1px solid #e2e8f0">${i + 1}</td>
            <td style="text-align:right;padding:10px;border-bottom:1px solid #e2e8f0">${it.description}</td>
            <td style="text-align:center;padding:10px;border-bottom:1px solid #e2e8f0">${it.quantity}</td>
            <td style="text-align:center;padding:10px;border-bottom:1px solid #e2e8f0">${it.unitPrice.toLocaleString("fa-IR")}</td>
            <td style="text-align:center;padding:10px;border-bottom:1px solid #e2e8f0;font-weight:700">${(it.quantity * it.unitPrice).toLocaleString("fa-IR")}</td>
          </tr>`,
      )
      .join("");
    itemsTable = `
      <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:13px">
        <thead>
          <tr style="background:#f1f5f9">
            <th style="padding:10px;text-align:center;border-bottom:2px solid #cbd5e1;font-size:11px;color:#64748b">ردیف</th>
            <th style="padding:10px;text-align:right;border-bottom:2px solid #cbd5e1;font-size:11px;color:#64748b">شرح</th>
            <th style="padding:10px;text-align:center;border-bottom:2px solid #cbd5e1;font-size:11px;color:#64748b">تعداد</th>
            <th style="padding:10px;text-align:center;border-bottom:2px solid #cbd5e1;font-size:11px;color:#64748b">unitPrice</th>
            <th style="padding:10px;text-align:center;border-bottom:2px solid #cbd5e1;font-size:11px;color:#64748b">جمع</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr style="background:#f8fafc;font-weight:800">
            <td colspan="4" style="padding:12px;text-align:left;border-top:2px solid #3b82f6;font-size:14px">جمع کل</td>
            <td style="padding:12px;text-align:center;border-top:2px solid #3b82f6;font-size:16px;color:#3b82f6">${item.total.toLocaleString("fa-IR")} تومان</td>
          </tr>
        </tfoot>
      </table>`;
  }

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <title>${companyName} — ${item.number}</title>
  <style>
    * { font-family: 'Vazirmatn', 'IRANSans', Tahoma, sans-serif; box-sizing: border-box; }
    body { margin: 0; padding: 40px; color: #1e293b; background: #fff; }
    .company-header { text-align: center; margin-bottom: 8px; }
    .company-header img { max-height: 60px; margin-bottom: 8px; }
    .company-header h2 { font-size: 18px; margin: 4px 0; color: #0f172a; }
    .company-header p { font-size: 11px; color: #94a3b8; margin: 2px 0; }
    .doc-title { text-align: center; padding: 12px 0; margin: 16px 0; border-top: 3px solid #3b82f6; border-bottom: 3px solid #3b82f6; }
    .doc-title h1 { font-size: 22px; margin: 0; color: #1e40af; }
    .doc-title .number { font-size: 13px; color: #64748b; margin-top: 4px; }
    .custom-header { text-align: center; font-size: 12px; color: #475569; padding: 12px; background: #f8fafc; border-radius: 8px; margin-bottom: 16px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 24px; }
    .meta-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; }
    .meta-label { font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
    .meta-value { font-size: 13px; font-weight: 600; margin-top: 2px; }
    .total-bar { background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white; border-radius: 12px; padding: 16px 24px; text-align: center; margin: 20px 0; }
    .total-label { font-size: 11px; opacity: 0.85; }
    .total-value { font-size: 24px; font-weight: 800; }
    .notes { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 14px; margin: 16px 0; font-size: 12px; color: #92400e; }
    .custom-footer { text-align: center; font-size: 11px; color: #94a3b8; padding: 16px; margin-top: 24px; border-top: 1px solid #e2e8f0; }
    .print-footer { text-align: center; margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #cbd5e1; }
    @media print { body { padding: 20px; } @page { margin: 15mm; } }
  </style>
</head>
<body>
  <div class="company-header">
    ${template.companyLogo ? `<img src="${template.companyLogo}" alt="${companyName}">` : ""}
    <h2>${companyName}</h2>
    ${template.companyAddress ? `<p>${template.companyAddress}</p>` : ""}
    ${template.companyPhone ? `<p>تلفن: ${template.companyPhone}</p>` : ""}
  </div>

  ${header ? `<div class="custom-header">${header}</div>` : ""}

  <div class="doc-title">
    <h1>${title}</h1>
    <div class="number">شماره: ${item.number} — تاریخ صدور: ${item.createdAt}</div>
  </div>

  <div class="meta">
    <div class="meta-item">
      <div class="meta-label">${item.type === "quote" ? "عنوان پیش‌فاکتور" : "مشتری"}</div>
      <div class="meta-value">${item.type === "quote" ? item.name : item.accountName || item.name}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">وضعیت</div>
      <div class="meta-value">${item.statusLabel}</div>
    </div>
    ${item.accountName && item.type === "quote" ? `
    <div class="meta-item">
      <div class="meta-label">شرکت</div>
      <div class="meta-value">${item.accountName}</div>
    </div>` : ""}
    ${item.validUntil ? `
    <div class="meta-item">
      <div class="meta-label">اعتبار تا</div>
      <div class="meta-value">${item.validUntil}</div>
    </div>` : ""}
  </div>

  ${itemsTable}

  ${!itemsTable ? `
  <div class="total-bar">
    <div class="total-label">مبلغ کل</div>
    <div class="total-value">${item.total.toLocaleString("fa-IR")} تومان</div>
  </div>` : ""}

  ${item.notes ? `<div class="notes"><strong>توضیحات:</strong> ${item.notes}</div>` : ""}

  ${footer ? `<div class="custom-footer">${footer}</div>` : ""}

  <div class="print-footer">
    چاپ شده در ${new Date().toLocaleDateString("fa-IR")} — ${new Date().toLocaleTimeString("fa-IR")}
  </div>
</body>
</html>`;
}

export function PrintPreviewDialog({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item: PrintItem | null;
}) {
  const settings = useQuery(api.settings.appSettings);

  if (!item || !settings) return null;

  const template = {
    header: item.type === "quote" ? settings.quoteHeader : settings.invoiceHeader,
    footer: item.type === "quote" ? settings.quoteFooter : settings.invoiceFooter,
    companyName:
      item.type === "quote"
        ? settings.quoteCompanyName || settings.invoiceCompanyName || settings.brandName
        : settings.invoiceCompanyName || settings.brandName,
    companyAddress: settings.invoiceCompanyAddress,
    companyPhone: settings.invoiceCompanyPhone,
    companyLogo: settings.invoiceCompanyLogo,
  };

  const handlePrint = () => {
    const html = buildPrintHtml(item, template);
    const printWindow = window.open("", "_blank", "width=800,height=700");
    if (!printWindow) return;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  const handleDownload = () => {
    const html = buildPrintHtml(item, template);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${item.number}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>
              {item.type === "quote" ? "پیش‌فاکتور" : "فاکتور"} — {item.number}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="gap-1 rounded-full"
                onClick={handleDownload}
              >
                <Download className="size-3.5" />
                دانلود HTML
              </Button>
              <Button
                size="sm"
                className="gap-1 rounded-full"
                onClick={handlePrint}
              >
                <Printer className="size-3.5" />
                چاپ / PDF
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div
          id="print-preview-area"
          className="max-h-[65vh] overflow-y-auto rounded-xl border border-white/60 bg-white p-6 text-sm text-slate-800 scrollbar-hide dark:bg-slate-900 dark:text-slate-200"
          dangerouslySetInnerHTML={{ __html: buildPrintHtml(item, template) }}
        />
      </DialogContent>
    </Dialog>
  );
}
