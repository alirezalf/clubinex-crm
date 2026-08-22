export const STAGES = [
  { key: "initial", label: "تماس اولیه", probability: 10 },
  { key: "qualified", label: "واجد شرایط", probability: 25 },
  { key: "needs_analysis", label: "تحلیل نیاز", probability: 45 },
  { key: "proposal", label: "ارائه پیشنهاد", probability: 70 },
  { key: "negotiation", label: "مذاکره", probability: 90 },
  { key: "won", label: "برنده", probability: 100 },
  { key: "lost", label: "بازنده", probability: 0 },
];

export const STAGE_COLORS: Record<string, string> = {
  initial: "bg-slate-400/20 text-slate-600",
  qualified: "bg-sky-400/20 text-sky-700",
  needs_analysis: "bg-indigo-400/20 text-indigo-700",
  proposal: "bg-violet-400/20 text-violet-700",
  negotiation: "bg-amber-400/25 text-amber-700",
  won: "bg-emerald-400/25 text-emerald-700",
  lost: "bg-rose-400/20 text-rose-700",
};

export interface DealForm {
  name: string;
  accountId: string;
  amount: string;
  stage: string;
  expectedClose: Date | null;
  nextStep: string;
  notes: string;
}

export const EMPTY_DEAL: DealForm = {
  name: "",
  accountId: "none",
  amount: "",
  stage: "initial",
  expectedClose: null,
  nextStep: "",
  notes: "",
};
