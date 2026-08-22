import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Link } from "react-router";
import { Search, Book, FileText, ChevronLeft, Loader2 } from "lucide-react";

export default function KnowledgeBasePage() {
  const articles = useQuery(api.advancedService.getArticles, {
    adminView: false,
  });
  const [search, setSearch] = useState("");

  if (articles === undefined) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const filtered = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.content.toLowerCase().includes(search.toLowerCase()),
  );

  const categories = Array.from(
    new Set(filtered.map((a) => a.category || "سایر")),
  );

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-8 py-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-extrabold tracking-tight">
            چگونه می‌توانیم کمک کنیم؟
          </h1>
          <p className="text-lg text-muted-foreground">
            جستجو در مقالات پایگاه دانش، راهنماها و آموزش‌ها
          </p>
          <div className="relative max-w-xl mx-auto mt-6">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
            <Input
              className="pl-4 pr-12 py-6 text-lg rounded-full shadow-sm"
              placeholder="جستجوی موضوع مورد نظر..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {search && filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            مقاله‌ای با این عنوان یافت نشد.
          </div>
        )}

        <div className="space-y-8">
          {categories.map((cat) => {
            const catArticles = filtered.filter(
              (a) => (a.category || "سایر") === cat,
            );
            if (catArticles.length === 0) return null;
            return (
              <div key={cat} className="space-y-4">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <Book className="size-6 text-primary" />
                  {cat}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {catArticles.map((a) => (
                    <Link to={`/help/${a.slug}`} key={a._id}>
                      <Card className="hover:border-primary/50 transition-colors h-full">
                        <CardContent className="p-4 flex items-start gap-4">
                          <div className="rounded-full bg-primary/10 p-2 text-primary shrink-0">
                            <FileText className="size-5" />
                          </div>
                          <div className="flex-1 space-y-1">
                            <h3 className="font-semibold line-clamp-1">
                              {a.title}
                            </h3>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {a.content.substring(0, 100)}...
                            </p>
                          </div>
                          <ChevronLeft className="size-5 text-muted-foreground shrink-0 self-center" />
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
