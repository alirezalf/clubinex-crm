export const SOURCES = [
  { key: "website", label: "وب‌سایت", cls: "bg-sky-500/15 text-sky-700" },
  { key: "ad", label: "تبلیغات", cls: "bg-violet-500/15 text-violet-700" },
  {
    key: "referral",
    label: "معرفی",
    cls: "bg-emerald-500/15 text-emerald-700",
  },
  { key: "phone", label: "تلفنی", cls: "bg-amber-500/15 text-amber-700" },
  { key: "email", label: "ایمیل", cls: "bg-indigo-500/15 text-indigo-700" },
  { key: "event", label: "رویداد", cls: "bg-rose-500/15 text-rose-700" },
];

export const STATUSES = [
  { key: "new", label: "جدید", cls: "bg-slate-500/15 text-slate-600" },
  { key: "contacted", label: "در حال تماس", cls: "bg-sky-500/15 text-sky-700" },
  {
    key: "qualified",
    label: "واجد شرایط",
    cls: "bg-emerald-500/15 text-emerald-700",
  },
  { key: "unqualified", label: "نامرتبط", cls: "bg-rose-500/15 text-rose-700" },
];

export interface LeadForm {
  firstName: string;
  lastName: string;
  company: string;
  title: string;
  phone: string;
  email: string;
  website: string;
  source: string;
  status: string;
  notes: string;
  /** Epoch ms of the next follow-up date (optional). */
  nextFollowUp: number | undefined;
}

export const EMPTY_LEAD: LeadForm = {
  firstName: "",
  lastName: "",
  company: "",
  title: "",
  phone: "",
  email: "",
  website: "",
  source: "website",
  status: "new",
  notes: "",
  nextFollowUp: undefined,
};

export interface ConvertForm {
  accountChoice: "existing" | "new";
  accountId: string;
  newAccountName: string;
  amount: string;
  expectedClose: Date | null;
  nextStep: string;
}

export const EMPTY_CONVERT: ConvertForm = {
  accountChoice: "existing",
  accountId: "none",
  newAccountName: "",
  amount: "",
  expectedClose: null,
  nextStep: "",
};
