import { Users, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router";
import { SectionHeader } from "./SectionHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { relativeDay } from "@/lib/format";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

export function CommunityPreviewSection({
  posts,
}: {
  posts: any[] | undefined;
}) {
  const latestPosts = (posts ?? []).slice(0, 3);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <SectionHeader
          badge="صدای اعضا"
          title="اعضای Clubinex چه می‌گویند"
          description="نظرات، تجربیات و گفتگوهای اعضای باشگاه"
          align="right"
        />
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <Button variant="outline" asChild className="rounded-full shadow-sm">
            <Link to="/community">
              ورود به انجمن
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
        </motion.div>
      </div>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-60px" }}
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {posts === undefined ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))
        ) : latestPosts.length === 0 ? (
          <div className="glass col-span-full flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <Users className="size-12 text-muted-foreground/30" />
            <p className="mt-4 text-lg font-semibold">
              هنوز پستی در انجمن ثبت نشده
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              اولین عضو باشگاه باشید و گفتگو را شروع کنید.
            </p>
          </div>
        ) : (
          latestPosts.map((p, i) => (
            <motion.div
              key={p._id}
              variants={fadeUp}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="group relative flex flex-col rounded-3xl bg-white/50 p-6 shadow-lg shadow-black/5 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl dark:bg-white/5"
            >
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="relative mb-4 flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {p.authorName ? (
                    p.authorName[0]
                  ) : (
                    <Users className="size-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {p.authorName || "کاربر ناشناس"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {relativeDay(p._creationTime)}
                  </p>
                </div>
              </div>
              <div className="relative mb-6 flex-1">
                <h4 className="font-bold line-clamp-1">{p.title}</h4>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                  {p.body}
                </p>
              </div>
              <div className="relative mt-auto flex items-center gap-4 text-xs font-medium text-muted-foreground border-t border-border/50 pt-4">
                <span className="ms-auto shrink-0 text-muted-foreground">
                  {relativeDay(p.createdAt || p._creationTime)}
                </span>
              </div>
            </motion.div>
          ))
        )}
      </motion.div>
    </section>
  );
}
