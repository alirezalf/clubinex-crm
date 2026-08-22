import { motion } from "framer-motion";
import { Counter } from "./Counter";

export function LiveStatsSection({
  stats,
  landingStats: _landingStats,
}: {
  stats: any[];
  landingStats: any;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.6 }}
        className="glass-soft grid grid-cols-2 gap-4 rounded-3xl p-6 shadow-xl shadow-black/5 sm:grid-cols-3 lg:grid-cols-6"
      >
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06 }}
            className="group rounded-2xl px-4 py-5 text-center transition-all hover:bg-white/50 dark:hover:bg-white/5"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 text-primary transition-all group-hover:scale-110 group-hover:from-primary/20 group-hover:to-primary/10">
              <s.icon className="size-5" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-primary">
              {s.value === undefined ? (
                <span className="inline-block h-8 w-12 animate-pulse rounded-md bg-primary/10" />
              ) : (
                <Counter to={s.value} />
              )}
            </div>
            <div className="mt-1 text-xs font-medium text-muted-foreground">
              {s.label}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
