import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Boxes,
  FolderTree,
  Layers,
  Package,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router";

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" as const },
};

const features = [
  {
    icon: FolderTree,
    chip: "bg-chart-1/15 text-chart-1",
    title: "Interactive file tree",
    description:
      "Explore every folder with plush, expandable rows that make the structure easy to feel your way through.",
  },
  {
    icon: Layers,
    chip: "bg-chart-3/15 text-chart-3",
    title: "At-a-glance stats",
    description:
      "File and directory counts, the biggest folders, and your extension breakdown — all on one soft surface.",
  },
  {
    icon: Package,
    chip: "bg-chart-2/15 text-chart-2",
    title: "Stack snapshot",
    description:
      "Your key dependencies are read straight from package.json so the review always matches reality.",
  },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const ctaHref = isAuthenticated ? "/dashboard" : "/auth";
  const ctaLabel = isAuthenticated ? "Open your review" : "Start the review";

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Decorative pastel blobs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-40 size-96 rounded-full bg-accent/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/3 size-80 rounded-full bg-chart-4/30 blur-3xl"
      />

      {/* Navbar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-full focus-visible:outline-none"
        >
          <span className="clay-pill clay-bump flex size-11 items-center justify-center bg-primary/15 text-primary">
            <FolderTree className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">Clayfold</span>
        </Link>

        <Button
          asChild
          className="clay-pill rounded-full cursor-pointer px-5"
        >
          <Link to={ctaHref}>
            {ctaLabel}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-6 pt-16 pb-20 text-center sm:pt-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="clay-pill mb-8 flex items-center gap-2 bg-card px-4 py-2 text-sm text-muted-foreground"
        >
          <Sparkles className="size-4 text-chart-1" />
          Version 1 · A personal project review
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="max-w-3xl text-5xl font-bold tracking-tight text-balance sm:text-6xl"
        >
          A soft look at your project&apos;s structure.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground text-balance"
        >
          Clayfold reviews your repository and turns it into a calm, tactile map
          of every file, folder, and dependency — built just for you.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-10 flex flex-col items-center gap-3 sm:flex-row"
        >
          <Button
            asChild
            size="lg"
            className="clay-pill rounded-full cursor-pointer px-7"
          >
            <Link to={ctaHref}>
              {ctaLabel}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="clay-pill rounded-full cursor-pointer px-7"
          >
            <Link to="/dashboard">
              <ScanSearch className="size-4" />
              Preview the review
            </Link>
          </Button>
        </motion.div>

        {/* Clay preview stack */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          className="relative mt-20 w-full max-w-3xl"
        >
          <div className="clay bg-card p-4 text-left">
            <div className="flex items-center gap-2 px-2 py-2 text-sm text-muted-foreground">
              <span className="size-2.5 rounded-full bg-chart-1/70" />
              <span className="size-2.5 rounded-full bg-chart-4/70" />
              <span className="size-2.5 rounded-full bg-chart-2/70" />
              <span className="ml-2 font-medium">project /</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="clay-inset bg-background/60 p-4">
                <FolderTree className="mb-3 size-5 text-chart-1" />
                <p className="text-sm font-semibold">src/</p>
                <p className="text-xs text-muted-foreground">pages · components · convex</p>
              </div>
              <div className="clay-inset bg-background/60 p-4">
                <Boxes className="mb-3 size-5 text-chart-3" />
                <p className="text-sm font-semibold">public/</p>
                <p className="text-xs text-muted-foreground">logo · manifest</p>
              </div>
              <div className="clay-inset bg-background/60 p-4">
                <Package className="mb-3 size-5 text-chart-2" />
                <p className="text-sm font-semibold">package.json</p>
                <p className="text-xs text-muted-foreground">stack snapshot</p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-24">
        <motion.div {...fadeUp} className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to review your structure
          </h2>
          <p className="mt-4 text-muted-foreground">
            One focused view, nothing more than version 1 needs.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              {...fadeUp}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="clay clay-bump bg-card p-7"
            >
              <span
                className={`clay-pill mb-5 flex size-12 items-center justify-center ${feature.chip}`}
              >
                <feature.icon className="size-6" />
              </span>
              <h3 className="text-lg font-bold tracking-tight">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-24">
        <motion.div
          {...fadeUp}
          className="clay bg-card px-8 py-14 text-center sm:px-16"
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to see your project in soft focus?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Sign in to open your private review — it&apos;s generated straight
            from the files you&apos;ve already connected.
          </p>
          <Button
            asChild
            size="lg"
            className="clay-pill mt-8 rounded-full cursor-pointer px-7"
          >
            <Link to={ctaHref}>
              {ctaLabel}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-muted-foreground sm:flex-row">
          <span className="flex items-center gap-2">
            <span className="clay-pill flex size-7 items-center justify-center bg-primary/15 text-primary">
              <FolderTree className="size-4" />
            </span>
            Clayfold · v1
          </span>
          <span>A personal project review.</span>
        </div>
      </footer>
    </div>
  );
}
