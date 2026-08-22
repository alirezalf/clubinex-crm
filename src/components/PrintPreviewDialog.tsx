/**
 * مودال پیش‌نمایش و چاپ فاکتور / پیش‌فاکتور
 * قابل استفاده مجدد برای هر دو بخش
 */
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, Download } from "lucide-react";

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
  if (!item) return null;

  const handlePrint = () => {
    const el = document.getElementById("print-preview-area");
    if (!el) return;
    const printWindow = window.open("", "_blank", "width=800,height=600");
    if (!printWindow) return;
    printWindow.document.write(`<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${item.number}</title><style>
      * { font-family: 'Vazirmatn', Tahoma, sans-serif; box-sizing: border-box; }
      body { margin: 0; padding: 32px; color: #1e293b; }
      .header { text-align: center; margin-bottom: 32px; border-bottom: 2px solid #3b82f6; padding-bottom: 16px; }
      .header h1 { font-size: 24px; margin: 0 0 4px; }
      .header p { color: #64748b; font-size: 13px; margin: 0; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
      .meta-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; }
      .meta-label { font-size: 11px; color: #94a3b8; }
      .meta-value { font-size: 14px; font-weight: 600; }
      .total { background: #3b82f6; color: white; border-radius: 10px; padding: 16px 20px; text-align: center; margin: 24px 0; }
      .total-label { font-size: 12px; opacity: 0.8; }
      .total-value { font-size: 22px; font-weight: 800; }
      .notes { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-top: 16px; font-size: 13px; color: #64748b; }
      .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; }
      @media print { body { padding: 16px; } }
    </style></head><body>${el.innerHTML}</body></html>`);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 400);
  };

  const handleDownload = () => {
    const el = document.getElementById("print-preview-area");
    if (!el) return;
    const html = `<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${item.number}</title><style>
      * { font-family: Tahoma, sans-serif; box-sizing: border-box; }
      body { margin: 0; padding: 32px; color: #1e293b; }
      .header { text-align: center; margin-bottom: 32px; border-bottom: 2px solid #3b82f6; padding-bottom: 16px; }
      .header h1 { font-size: 24px; margin: 0 0 4px; }
      .header p { color: #64748b; font-size: 13px; margin: 0; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
      .meta-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; }
      .meta-label { font-size: 11px; color: #94a3b8; }
      .meta-value { font-size: 14px; font-weight: 600; }
      .total { background: #3b82f6; color: white; border-radius: 10px; padding: 16px 20px; text-align: center; margin: 24px 0; }
      .total-label { font-size: 12px; opacity: 0.8; }
      .total-value { font-size: 22px; font-weight: 800; }
      .notes { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-top: 16px; font-size: 13px; color: #64748b; }
      .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; }
    </style></head><body>${el.innerHTML}</body></html>`;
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
      <DialogContent className="glass sm:max-w-lg">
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
          className="rounded-xl border border-white/60 bg-white p-6 text-sm text-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <div className="header">
            <h1>{item.type === "quote" ? "پیش‌فاکتور" : "فاکتور فروش"}</h1>
            <p>شماره: {item.number}</p>
          </div>
          <div className="meta">
            <div className="meta-item">
              <div className="meta-label">
                {item.type === "quote" ? "عنوان" : "مشتری"}
              </div>
              <div className="meta-value">
                {item.type === "quote" ? item.name : item.accountName || item.name}
              </div>
            </div>
            <div className="meta-item">
              <div className="meta-label">وضعیت</div>
              <div className="meta-value">{item.statusLabel}</div>
            </div>
            <div className="meta-item">
              <div className="meta-label">تاریخ صدور</div>
              <div className="meta-value">{item.createdAt}</div>
            </div>
            {item.validUntil && (
              <div className="meta-item">
                <div className="meta-label">اعتبار تا</div>
                <div className="meta-value">{item.validUntil}</div>
              </div>
            )}
            {item.accountName && item.type === "quote" && (
              <div className="meta-item">
                <div className="meta-label">شرکت</div>
                <div className="meta-value">{item.accountName}</div>
              </div>
            )}
          </div>
          <div className="total">
            <div className="total-label">مبلغ کل</div>
            <div className="total-value">
              {item.total.toLocaleString("fa-IR")} تومان
            </div>
          </div>
          {item.notes && (
            <div className="notes">
              <strong>توضیحات:</strong> {item.notes}
            </div>
          )}
          <div className="footer">
            چاپ شده در {new Date().toLocaleDateString("fa-IR")} —{" "}
            {new Date().toLocaleTimeString("fa-IR")}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
