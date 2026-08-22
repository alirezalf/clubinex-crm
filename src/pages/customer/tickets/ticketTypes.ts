export const STATUS: Record<string, { label: string; className: string }> = {
  open: { label: "باز", className: "bg-rose-500/15 text-rose-700" },
  in_progress: {
    label: "در حال بررسی",
    className: "bg-amber-500/15 text-amber-700",
  },
  resolved: {
    label: "پاسخ داده شده",
    className: "bg-emerald-500/15 text-emerald-700",
  },
  closed: { label: "بسته شده", className: "bg-slate-500/15 text-slate-600" },
};

export const PRIORITY: Record<string, { label: string; className: string }> = {
  low: { label: "کم", className: "bg-slate-500/15 text-slate-600" },
  normal: { label: "عادی", className: "bg-sky-500/15 text-sky-700" },
  high: { label: "زیاد", className: "bg-amber-500/15 text-amber-700" },
  urgent: { label: "فوری", className: "bg-rose-500/15 text-rose-700" },
};
