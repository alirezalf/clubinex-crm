import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { useParams, Link } from "react-router";
import { useEffect } from "react";
import { ChevronRight, FileText, Eye, Calendar, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function KnowledgeBaseArticlePage() {
  const { slug } = useParams();
  const article = useQuery(
    api.advancedService.getArticleBySlug,
    slug ? { slug } : "skip",
  );
  const incrementView = useMutation(api.advancedService.incrementView);

  useEffect(() => {
    if (article) {
      incrementView({ id: article._id });
    }
  }, [article?._id, incrementView, article]);

  if (article === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  if (article === null) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl py-12 text-center">
          <h1 className="text-2xl font-bold mb-4">مقاله یافت نشد</h1>
          <p className="text-muted-foreground mb-8">
            ممکن است مقاله حذف شده باشد یا آدرس آن اشتباه باشد.
          </p>
          <Button asChild>
            <Link to="/help">بازگشت به پایگاه دانش</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl py-8">
        <Link
          to="/help"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6 transition-colors"
        >
          <ChevronRight className="size-4 ml-1" />
          بازگشت به پایگاه دانش
        </Link>

        <article className="glass rounded-3xl p-8 md:p-12">
          <div className="flex items-center gap-2 text-primary text-sm font-medium mb-4">
            <FileText className="size-4" />
            {article.category || "مقاله آموزشی"}
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-6 leading-tight">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground mb-10 pb-8 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Calendar className="size-4" />
              <span dir="ltr">
                {new Date(article.createdAt).toLocaleDateString("fa-IR")}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="size-4" />
              {article.views + 1} بازدید
            </div>
          </div>

          <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:font-bold prose-a:text-primary">
            {article.content.split("\n").map((paragraph, i) => (
              <p key={i} className="mb-4 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        </article>
      </div>
    </AppShell>
  );
}
