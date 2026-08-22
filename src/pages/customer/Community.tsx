/**
 * بخش انجمن و گفتگوی کاربران
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/layouts/AppShell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { relativeDay } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Loader2, MessageCircle, PenLine, Send, Trash2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, LayoutGrid, Table } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

export default function Community() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;
  const paged = useQuery(api.posts.listWithCommentsPaginated, { page, pageSize: PAGE_SIZE });
  const feed = paged?.posts ?? [];
  const totalPosts = paged?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalPosts / PAGE_SIZE));
  const createPost = useMutation(api.posts.create);
  const removePost = useMutation(api.posts.remove);
  const addComment = useMutation(api.comments.create);
  const removeComment = useMutation(api.comments.remove);
  const startConversation = useMutation(api.chat.startConversation);

  const handleMessageAuthor = async (authorId: string) => {
    try {
      const id = await startConversation({ otherUserId: authorId as never });
      navigate(`/chat?with=${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در شروع گفت‌وگو");
    }
  };

  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState("");
  const [posting, setPosting] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const handlePublish = async () => {
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    try {
      await createPost({
        title,
        body,
        image: image.trim() || undefined,
      });
      setTitle("");
      setBody("");
      setImage("");
      setComposeOpen(false);
      toast.success("پست شما منتشر شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در انتشار پست");
    } finally {
      setPosting(false);
    }
  };

  const handleComment = async (postId: string) => {
    const text = draft[postId]?.trim();
    if (!text) return;
    try {
      await addComment({ postId: postId as never, body: text });
      setDraft((d) => ({ ...d, [postId]: "" }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در ارسال نظر");
    }
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("");

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">انجمن اعضا</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            گفت‌وگوهای باشگاه
          </h1>
          <p className="mt-2 text-muted-foreground">
            تجربه‌ها، سؤال‌ها و ایده‌هایتان را با اعضای Clubinex به اشتراک
            بگذارید.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant={viewMode === "card" ? "default" : "outline"} size="icon-sm" className="rounded-full" onClick={() => setViewMode("card")}>
            <LayoutGrid className="size-4" />
          </Button>
          <Button variant={viewMode === "table" ? "default" : "outline"} size="icon-sm" className="rounded-full" onClick={() => setViewMode("table")}>
            <Table className="size-4" />
          </Button>
          <Button className="rounded-full" onClick={() => setComposeOpen(true)}>
            <PenLine className="size-4" />
            پست جدید
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-6">
        {feed === undefined ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-3xl" />
          ))
        ) : feed.length === 0 ? (
          <div className="glass flex flex-col items-center rounded-3xl px-6 py-16 text-center">
            <MessageCircle className="size-12 text-muted-foreground/50" />
            <h2 className="mt-4 text-lg font-bold">هنوز گفت‌وگویی شروع نشده</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              اولین پست را شما منتشر کنید.
            </p>
            <Button
              className="mt-6 rounded-full"
              onClick={() => setComposeOpen(true)}
            >
              نوشتن پست
            </Button>
          </div>
        ) : viewMode === "table" ? (
          <div className="glass overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/60 dark:border-white/10">
                    <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">نویسنده</th>
                    <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">عنوان</th>
                    <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">تاریخ</th>
                    <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">نظرات</th>
                    <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase text-muted-foreground">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {feed.map((post) => (
                    <tr key={post._id} className="border-b border-white/40 text-center transition-colors last:border-0 hover:bg-white/50 dark:border-white/5">
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Avatar className="size-6">
                            <AvatarFallback className="bg-primary/15 text-primary text-[10px]">{initials(post.authorName)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{post.authorName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold">{post.title}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{relativeDay(post.createdAt)}</td>
                      <td className="px-4 py-3"><Badge variant="secondary" className="text-xs">{post.comments.length}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-center gap-1">
                          {post.authorId !== user?._id && (
                            <Button variant="ghost" size="icon-sm" className="rounded-full" onClick={() => handleMessageAuthor(post.authorId)}>
                              <MessageCircle className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          feed.map((post) => {
            const canDelete =
              post.authorId === user?._id || user?.role === "admin";
            return (
              <article key={post._id} className="glass rounded-3xl p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarFallback className="bg-primary/15 text-primary">
                        {initials(post.authorName)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold">{post.authorName}</p>
                      <p className="text-xs text-muted-foreground">
                        {relativeDay(post.createdAt)}
                      </p>
                    </div>
                    {post.authorId !== user?._id && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="ms-1 rounded-full"
                        onClick={() => handleMessageAuthor(post.authorId)}
                      >
                        <MessageCircle className="size-3.5" />
                        پیام خصوصی
                      </Button>
                    )}
                  </div>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-full text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        toast("حذف پست", {
                          description: "آیا از حذف این پست اطمینان دارید؟",
                          action: {
                            label: "تایید و حذف",
                            onClick: async () => {
                              try {
                                await removePost({ id: post._id as never });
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
                  )}
                </div>

                <h2 className="text-xl font-extrabold">{post.title}</h2>
                <p className="mt-2 whitespace-pre-line leading-8 text-foreground/90">
                  {post.body}
                </p>
                {post.image && (
                  <img
                    src={post.image}
                    alt={post.title}
                    className="mt-4 max-h-80 w-full rounded-2xl object-cover"
                  />
                )}

                {/* comments */}
                <div className="mt-6 border-t border-white/60 pt-4">
                  <p className="mb-3 text-sm font-semibold text-muted-foreground">
                    {post.comments.length} نظر
                  </p>
                  <div className="space-y-3">
                    {post.comments.map((c) => {
                      const canDeleteComment =
                        c.authorId === user?._id || user?.role === "admin";
                      return (
                        <div
                          key={c._id}
                          className="flex items-start gap-3 rounded-2xl border border-white/60 bg-white/40 p-3"
                        >
                          <Avatar className="size-8">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {initials(c.authorName)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold">
                                {c.authorName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {relativeDay(c.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm leading-6">{c.body}</p>
                          </div>
                          {canDeleteComment && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                toast("حذف نظر", {
                                  description:
                                    "آیا از حذف این نظر اطمینان دارید؟",
                                  action: {
                                    label: "تایید و حذف",
                                    onClick: async () => {
                                      try {
                                        await removeComment({
                                          id: c._id as never,
                                        });
                                        toast.success("نظر حذف شد");
                                      } catch (err) {
                                        toast.error(
                                          err instanceof Error
                                            ? err.message
                                            : "خطا در حذف نظر",
                                        );
                                      }
                                    },
                                  },
                                  cancel: {
                                    label: "انصراف",
                                    onClick: () => {},
                                  },
                                });
                              }}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* comment composer */}
                  <div className="mt-3 flex items-center gap-2">
                    <Input
                      value={draft[post._id] ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [post._id]: e.target.value }))
                      }
                      placeholder="نظر خود را بنویسید…"
                      className="rounded-full"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleComment(post._id);
                      }}
                    />
                    <Button
                      size="icon"
                      className="shrink-0 rounded-full"
                      disabled={!draft[post._id]?.trim()}
                      onClick={() => handleComment(post._id)}
                    >
                      <Send className="size-4" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {totalPosts > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full"
            disabled={page === 0}
            onClick={() => setPage(0)}
          >
            <ChevronsRight className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
          <span className="px-3 text-sm text-muted-foreground">
            صفحه {page + 1} از {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full"
            disabled={page >= totalPages - 1}
            onClick={() => setPage(totalPages - 1)}
          >
            <ChevronsLeft className="size-4" />
          </Button>
        </div>
      )}

      {/* compose dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="glass sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>پست جدید</DialogTitle>
            <DialogDescription>
              تجربه یا ایده‌تان را با اعضای باشگاه به اشتراک بگذارید.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان پست"
              className="h-11"
            />
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="متن پست…"
              className="min-h-32"
            />
            <Input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="آدرس تصویر (اختیاری) https://…"
              dir="ltr"
              className="h-11 text-left"
            />
            <Button
              onClick={handlePublish}
              disabled={!title.trim() || !body.trim() || posting}
              className="w-full rounded-full"
            >
              {posting && <Loader2 className="size-4 animate-spin" />}
              انتشار پست
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
