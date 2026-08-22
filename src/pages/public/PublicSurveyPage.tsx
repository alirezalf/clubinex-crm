import { useState } from "react";
import { useParams } from "react-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function PublicSurveyPage() {
  const { id } = useParams<{ id: string }>();
  const survey = useQuery(api.marketing.getSurveyBySlug, {
    slugOrId: id as string,
  });
  const submitResponse = useMutation(api.marketing.submitSurveyResponse);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [feedback, setFeedback] = useState("");
  const [rating, setRating] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});

  if (survey === undefined) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (survey === null || survey.status !== "active") {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-muted/20 p-4"
        dir="rtl"
      >
        <div className="max-w-md w-full text-center space-y-4 p-8 glass rounded-3xl">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            نظرسنجی یافت نشد
          </h1>
          <p className="text-muted-foreground">
            این نظرسنجی وجود ندارد یا در حال حاضر غیرفعال است.
          </p>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-muted/20 p-4"
        dir="rtl"
      >
        <div className="max-w-md w-full text-center space-y-4 p-8 glass rounded-3xl animate-in fade-in zoom-in-95">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-extrabold text-foreground">
            از مشارکت شما سپاسگزاریم
          </h1>
          <p className="text-muted-foreground">
            نظرات شما برای ما بسیار ارزشمند است و به بهبود خدمات ما کمک می‌کند.
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await submitResponse({
        surveyId: survey._id,
        rating: rating || 5, // fallback for legacy
        feedback,
        customerName,
        customerEmail,
        answers,
      });
      setIsSuccess(true);
    } catch (err) {
      console.error(err);
      toast.error("خطا در ثبت اطلاعات. لطفاً دوباره تلاش کنید.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/10 py-12 px-4" dir="rtl">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold text-foreground">
            {survey.title}
          </h1>
          {survey.description && (
            <p className="text-muted-foreground text-lg">
              {survey.description}
            </p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass p-8 rounded-3xl shadow-sm border border-white/60 dark:border-white/10 space-y-8"
        >
          <div className="space-y-4">
            <h3 className="text-lg font-bold border-b pb-2">
              اطلاعات شما (اختیاری)
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>نام و نام خانوادگی</Label>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: علی محمدی"
                />
              </div>
              <div className="space-y-2">
                <Label>شماره تماس یا ایمیل</Label>
                <Input
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="جهت پیگیری در صورت نیاز"
                />
              </div>
            </div>
          </div>

          <div className="space-y-8 pt-4">
            <h3 className="text-lg font-bold border-b pb-2">پاسخ به سوالات</h3>

            {survey.questions && survey.questions.length > 0 ? (
              survey.questions.map((q: any) => (
                <div
                  key={q.id}
                  className="space-y-3 p-4 bg-background/50 rounded-2xl border"
                >
                  <Label className="text-base font-semibold text-foreground flex items-start gap-1">
                    {q.required && <span className="text-destructive">*</span>}
                    {q.title}
                  </Label>

                  {q.type === "text" && (
                    <Textarea
                      required={q.required}
                      placeholder="پاسخ خود را بنویسید..."
                      className="min-h-[100px]"
                      value={answers[q.id] || ""}
                      onChange={(e) =>
                        setAnswers({ ...answers, [q.id]: e.target.value })
                      }
                    />
                  )}

                  {q.type === "choice" && (
                    <RadioGroup
                      required={q.required}
                      value={answers[q.id]}
                      onValueChange={(v) =>
                        setAnswers({ ...answers, [q.id]: v })
                      }
                      className="space-y-2 mt-3"
                    >
                      {q.options?.map((opt: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <RadioGroupItem value={opt} id={`${q.id}-${idx}`} />
                          <Label
                            htmlFor={`${q.id}-${idx}`}
                            className="cursor-pointer font-normal"
                          >
                            {opt}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}

                  {q.type === "rating" && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() =>
                            setAnswers({ ...answers, [q.id]: num })
                          }
                          className={`w-10 h-10 rounded-xl flex items-center justify-center border font-bold transition-all ${
                            answers[q.id] === num
                              ? "bg-primary text-primary-foreground border-primary scale-110 shadow-md"
                              : "bg-background hover:bg-muted text-muted-foreground"
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              // Fallback for legacy surveys (without custom questions)
              <>
                <div className="space-y-3 p-4 bg-background/50 rounded-2xl border">
                  <Label className="text-base font-semibold">
                    از ۱ تا ۱۰، چقدر احتمال دارد ما را به دوستان خود معرفی کنید؟
                  </Label>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border font-bold transition-all ${
                          rating === num
                            ? "bg-primary text-primary-foreground border-primary scale-110 shadow-md"
                            : "bg-background hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3 p-4 bg-background/50 rounded-2xl border">
                  <Label className="text-base font-semibold">
                    توضیحات و بازخورد بیشتر (اختیاری)
                  </Label>
                  <Textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="نظرات، پیشنهادات یا انتقادات خود را بنویسید..."
                    className="min-h-[100px]"
                  />
                </div>
              </>
            )}
          </div>

          <div className="pt-6">
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-2xl text-lg h-14"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="w-5 h-5 animate-spin ml-2" />
              ) : null}
              ثبت پاسخ
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
