import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";

import { relativeDay } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { MessageSquareText, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function PostsTab() {
  const posts = useQuery(api.posts.list);
  const removePost = useMutation(api.posts.remove);

  return (
    <div className="glass rounded-3xl p-6">
      <h2 className="mb-5 flex items-center gap-2 text-lg font-bold">
        <MessageSquareText className="size-5 text-primary" />
        محتوای انجمن
      </h2>
      {posts === undefined ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : posts.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          هنوز پستی منتشر نشده است.
        </p>
      ) : (
        <div className="space-y-3">
          {posts.map((p) => (
            <div
              key={p._id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-white/60 bg-white/50 p-4"
            >
              <div>
                <p className="font-bold">{p.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {p.body}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {p.authorName} · {relativeDay(p.createdAt)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 rounded-full text-muted-foreground hover:text-destructive"
                onClick={() => {
                  toast("حذف پست", {
                    description: "آیا از حذف این پست اطمینان دارید؟",
                    action: {
                      label: "تایید و حذف",
                      onClick: async () => {
                        try {
                          await removePost({ id: p._id as never });
                          toast.success("پست حذف شد");
                        } catch (err) {
                          toast.error(
                            err instanceof Error
                              ? err.message
                              : "خطا در حذف پست",
                          );
                        }
                      },
                    },
                    cancel: { label: "انصراف", onClick: () => {} },
                  });
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
