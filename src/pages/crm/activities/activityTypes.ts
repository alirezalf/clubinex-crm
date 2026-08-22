import { CheckCircle2, Phone, CalendarClock } from "lucide-react";

export const TYPES = [
  { key: "task", label: "وظیفه", icon: CheckCircle2 },
  { key: "call", label: "تماس", icon: Phone },
  { key: "meeting", label: "جلسه", icon: CalendarClock },
] as const;

export const STATUSES = [
  { key: "planned", label: "برنامه‌ریزی‌شده" },
  { key: "in_progress", label: "در حال انجام" },
  { key: "completed", label: "انجام‌شده" },
  { key: "deferred", label: "به تعویق افتاده" },
];

export const PRIORITY_CLS: Record<string, string> = {
  low: "bg-slate-500/15 text-slate-600",
  normal: "bg-sky-500/15 text-sky-700",
  high: "bg-rose-500/15 text-rose-700",
};

export interface ActivityForm {
  type: "task" | "call" | "meeting";
  subject: string;
  description: string;
  status: string;
  priority: string;
  dueDate: Date | null;
  dueTime: string;
}

export const EMPTY_ACTIVITY: ActivityForm = {
  type: "task",
  subject: "",
  description: "",
  status: "planned",
  priority: "normal",
  dueDate: new Date(),
  dueTime: "10:00",
};
