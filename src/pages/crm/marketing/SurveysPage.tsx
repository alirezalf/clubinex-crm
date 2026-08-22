import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Plus, BarChart, Settings2, Link2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";
import { AppShell } from "@/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { SurveyBuilder } from "./SurveyBuilder";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export default function SurveysPage() {
  const surveys = useQuery(api.marketing.listSurveys) || [];
  const createSurvey = useMutation(api.marketing.createSurvey);
  const updateStatus = useMutation(api.marketing.updateSurveyStatus);

  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"nps" | "csat" | "general">("nps");

  const [selectedSurveyId, setSelectedSurveyId] =
    useState<Id<"surveys"> | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await createSurvey({ title, type });
      setTitle("");
      setIsCreating(false);
      toast.success("نظرسنجی ایجاد شد");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleStatusChange = async (
    surveyId: Id<"surveys">,
    status: "draft" | "active" | "closed",
  ) => {
    try {
      await updateStatus({ surveyId, status });
      toast.success("وضعیت تغییر کرد");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">CRM / Marketing</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            نظرسنجی‌ها
          </h1>
          <p className="mt-2 text-muted-foreground">
            ساخت فرم نظرسنجی رضایت برای مشتریان و تحلیل پاسخ‌ها.
          </p>
        </div>
        <Button
          className="rounded-full"
          onClick={() => setIsCreating(!isCreating)}
        >
          <Plus className="size-4" />
          نظرسنجی جدید
        </Button>
      </div>

      {isCreating && (
        <Card className="mb-8 border-primary/20 shadow-sm animate-in zoom-in-95 duration-200">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">ایجاد نظرسنجی جدید</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid md:grid-cols-3 gap-4 items-end"
            >
              <div className="md:col-span-2 space-y-2">
                <Label>عنوان نظرسنجی</Label>
                <Input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: نظرسنجی رضایت پس از خرید"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>نوع (قالب پایه)</Label>
                <Select value={type} onValueChange={(v: any) => setType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">فرم عمومی / سفارشی</SelectItem>
                    <SelectItem value="nps">
                      شاخص ترویج‌کنندگان (NPS)
                    </SelectItem>
                    <SelectItem value="csat">رضایت مشتری (CSAT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3 flex justify-end gap-2 mt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsCreating(false)}
                >
                  انصراف
                </Button>
                <Button type="submit">ایجاد اولیه</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-4 space-y-4">
          <h3 className="font-semibold text-foreground px-1">
            لیست نظرسنجی‌ها
          </h3>
          <div className="space-y-2">
            {surveys.length === 0 ? (
              <div className="text-sm text-muted-foreground p-8 text-center glass rounded-2xl">
                هنوز نظرسنجی ایجاد نکرده‌اید.
              </div>
            ) : (
              surveys.map((survey: any) => (
                <button
                  key={survey._id}
                  onClick={() => setSelectedSurveyId(survey._id)}
                  className={cn(
                    "w-full text-right p-4 rounded-2xl border transition-all block",
                    selectedSurveyId === survey._id
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-white/60 bg-white/50 hover:border-white/80 hover:bg-white/60 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10",
                  )}
                >
                  <div className="font-bold text-foreground truncate mb-2">
                    {survey.title}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <Badge variant="outline" className="uppercase font-medium">
                      {survey.type}
                    </Badge>
                    <Badge
                      variant={
                        survey.status === "active"
                          ? "default"
                          : survey.status === "draft"
                            ? "secondary"
                            : "destructive"
                      }
                      className={
                        survey.status === "active"
                          ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                          : ""
                      }
                    >
                      {survey.status === "active"
                        ? "فعال"
                        : survey.status === "draft"
                          ? "پیشنویس"
                          : "بسته شده"}
                    </Badge>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="md:col-span-8">
          {selectedSurveyId ? (
            <SurveyDetails
              surveyId={selectedSurveyId}
              onStatusChange={handleStatusChange}
              onClose={() => setSelectedSurveyId(null)}
            />
          ) : (
            <div className="glass rounded-3xl h-64 flex flex-col items-center justify-center text-muted-foreground">
              <BarChart className="w-12 h-12 mb-3 opacity-30" />
              <p>برای مشاهده نتایج و ویرایش، یک نظرسنجی را انتخاب کنید</p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function SurveyDetails({
  surveyId,
  onStatusChange,
  onClose,
}: {
  surveyId: Id<"surveys">;
  onStatusChange: any;
  onClose: any;
}) {
  const survey = useQuery(api.marketing.getSurvey, { surveyId });
  const responses =
    useQuery(api.marketing.getSurveyResponses, { surveyId }) || [];
  const updateSurvey = useMutation(api.marketing.updateSurvey);
  const deleteSurvey = useMutation(api.marketing.deleteSurvey);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  if (!survey) return null;

  const averageRating =
    responses.length > 0
      ? (
          responses.reduce((acc: any, r: any) => acc + (r.rating || 0), 0) /
          responses.length
        ).toFixed(1)
      : "0";

  const handleCopyLink = () => {
    const url = `${window.location.origin}/s/${survey.slug || survey._id}`;
    navigator.clipboard.writeText(url);
    toast.success("لینک نظرسنجی کپی شد");
  };

  const handleDelete = async () => {
    try {
      await deleteSurvey({ surveyId: survey._id });
      toast.success("نظرسنجی حذف شد");
      setIsDeleteDialogOpen(false);
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSaveQuestions = async (questions: any[]) => {
    try {
      await updateSurvey({
        surveyId: survey._id,
        title: survey.title,
        description: survey.description,
        questions,
      });
      toast.success("فرم نظرسنجی ذخیره شد");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <Card className="animate-in fade-in zoom-in-95 duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 bg-muted/30 pb-4">
          <div>
            <CardTitle className="text-xl">{survey.title}</CardTitle>
            <CardDescription className="mt-1.5">
              ایجاد شده در:{" "}
              {new Date(survey.createdAt).toLocaleDateString("fa-IR")}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={survey.status}
              onValueChange={(v) => onStatusChange(survey._id, v)}
            >
              <SelectTrigger className="w-32 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">پیشنویس</SelectItem>
                <SelectItem value="active">فعال</SelectItem>
                <SelectItem value="closed">بسته شده</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsBuilderOpen(true)}
              title="طراحی سوالات"
            >
              <Pencil className="w-4 h-4 text-primary" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyLink}
              title="کپی لینک انتشار"
            >
              <Link2 className="w-4 h-4 text-blue-500" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsDeleteDialogOpen(true)}
              className="text-destructive hover:bg-destructive/10"
              title="حذف"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="grid grid-cols-2 gap-px bg-border/50 border-y">
            <div className="p-6 bg-background">
              <div className="text-sm text-muted-foreground mb-1">
                تعداد پاسخ‌ها
              </div>
              <div className="text-3xl font-black text-foreground">
                {responses.length}
              </div>
            </div>
            <div className="p-6 bg-background">
              <div className="text-sm text-muted-foreground mb-1">
                میانگین امتیاز (عمومی)
              </div>
              <div className="text-3xl font-black text-primary">
                {averageRating}
              </div>
            </div>
          </div>

          <div className="p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Settings2 className="w-4 h-4" /> پاسخ‌های ثبت شده
            </h3>

            {responses.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-10 glass rounded-2xl">
                هیچ پاسخی برای این نظرسنجی ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-3">
                {responses.map((r: any) => (
                  <div
                    key={r._id}
                    className="p-4 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="font-semibold text-foreground">
                        {r.customerName || r.customerEmail || "ناشناس"}
                      </div>
                      {r.rating !== undefined && (
                        <div className="flex items-center gap-1.5 bg-background px-2.5 py-1 rounded-full border shadow-sm">
                          <span className="text-xs font-medium text-muted-foreground">
                            امتیاز کلی:
                          </span>
                          <span
                            className={cn(
                              "font-bold",
                              r.rating >= 8
                                ? "text-emerald-500"
                                : r.rating <= 4
                                  ? "text-rose-500"
                                  : "text-amber-500",
                            )}
                          >
                            {r.rating}
                          </span>
                        </div>
                      )}
                    </div>
                    {r.feedback && (
                      <div className="text-foreground/80 text-sm bg-background p-3 rounded-lg border border-border/50 mb-3">
                        <span className="text-xs text-muted-foreground block mb-1">
                          بازخورد متنی:
                        </span>
                        "{r.feedback}"
                      </div>
                    )}
                    {r.answers && Object.keys(r.answers).length > 0 && (
                      <div className="text-sm space-y-2 mt-2 bg-background p-3 rounded-lg border border-border/50">
                        {survey.questions?.map((q: any) =>
                          r.answers[q.id] !== undefined ? (
                            <div key={q.id}>
                              <span className="text-xs text-muted-foreground">
                                {q.title}
                              </span>
                              <div className="font-medium mt-0.5">
                                {r.answers[q.id]}
                              </div>
                            </div>
                          ) : null,
                        )}
                      </div>
                    )}
                    <div className="text-[10px] text-muted-foreground mt-3">
                      {new Date(r.createdAt).toLocaleString("fa-IR")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <SurveyBuilder
        survey={survey}
        open={isBuilderOpen}
        onOpenChange={setIsBuilderOpen}
        onSave={handleSaveQuestions}
      />

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>حذف نظرسنجی</DialogTitle>
            <DialogDescription>
              آیا از حذف این نظرسنجی و تمام پاسخ‌های ثبت شده‌ی آن مطمئن هستید؟
              این کار غیرقابل بازگشت است.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-start">
            <Button variant="destructive" onClick={handleDelete}>
              بله، حذف شود
            </Button>
            <Button
              variant="ghost"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              انصراف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
