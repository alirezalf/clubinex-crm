export const QUOTE_STATUSES = [
  { key: "draft", label: "پیشنویس" },
  { key: "sent", label: "ارسالشده" },
  { key: "accepted", label: "پذیرفتهشده" },
  { key: "rejected", label: "ردشده" },
] as const;

export interface QuoteForm {
  name: string;
  accountId: string;
  potentialId: string;
  total: string;
  status: string;
  validUntil: string;
  notes: string;
}

export const EMPTY_QUOTE: QuoteForm = {
  name: "",
  accountId: "",
  potentialId: "",
  total: "",
  status: "draft",
  validUntil: "",
  notes: "",
};
