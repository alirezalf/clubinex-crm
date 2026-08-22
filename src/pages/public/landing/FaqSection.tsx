import { Search, Headset } from "lucide-react";
import { motion } from "framer-motion";
import { SectionHeader } from "./SectionHeader";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useMemo, useState } from "react";

export function FaqSection({
  faqs,
  openLiveChat,
}: {
  faqs: any[] | undefined;
  openLiveChat: () => void;
}) {
  const [faqQuery, setFaqQuery] = useState("");
  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return faqs ?? [];
    return (faqs ?? []).filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.keywords.some((k: string) => k.toLowerCase().includes(q)),
    );
  }, [faqs, faqQuery]);

  return (
    <section
      id="faq"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6"
    >
      <div className="glass rounded-3xl border border-white/30 p-8 shadow-2xl shadow-black/5 backdrop-blur-xl dark:border-white/10 sm:p-12">
        <SectionHeader
          badge="پاسخ سریع"
          title="سوالات متداول"
          description="این پاسخ‌ها از دانش‌نامه پشتیبانی خوانده می‌شوند و در گفتگوی زنده هم همان‌ها را می‌بینید."
        />
        <div className="relative mx-auto max-w-md">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            placeholder="جستجو در سوالات متداول…"
            className="h-11 rounded-full ps-10 shadow-sm"
          />
        </div>

        {faqs === undefined ? (
          <div className="mt-8 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : filteredFaqs.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center py-12 text-center"
          >
            <Search className="size-10 text-muted-foreground/30" />
            <p className="mt-4 text-lg font-semibold">
              سوالی برای «{faqQuery}» پیدا نشد
            </p>
            <Button
              className="mt-6 rounded-full shadow-lg shadow-primary/20"
              onClick={openLiveChat}
            >
              <Headset className="size-4" />
              بپرسید — پشتیبانی زنده
            </Button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            className="mx-auto mt-8 max-w-3xl"
          >
            <Accordion type="single" collapsible className="w-full">
              {filteredFaqs.map((f) => (
                <AccordionItem
                  key={f._id}
                  value={f._id}
                  className="border-b border-white/20 dark:border-white/5"
                >
                  <AccordionTrigger className="text-start font-medium hover:no-underline">
                    {f.question}
                  </AccordionTrigger>
                  <AccordionContent className="leading-7 text-muted-foreground">
                    {f.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        )}
      </div>
    </section>
  );
}
