import { useState } from "react";
import { useParams } from "react-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { CheckCircle2 } from "lucide-react";
import { Button } from "../../components/ui/button";

export default function SurveyForm() {
  const { id } = useParams();
  const surveyId = id as Id<"surveys">;

  const survey = useQuery(api.marketing.getSurvey, { surveyId });
  const submitResponse = useMutation(api.marketing.submitSurveyResponse);

  const [rating, setRating] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (survey === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        در حال بارگذاری...
      </div>
    );
  }

  if (survey === null || survey.status !== "active") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-sm border max-w-md w-full">
          <h1 className="text-xl font-bold text-slate-800 mb-2">
            نظرسنجی در دسترس نیست
          </h1>
          <p className="text-slate-500">
            این نظرسنجی وجود ندارد یا مهلت آن به پایان رسیده است.
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError("لطفاً یک امتیاز انتخاب کنید");

    setLoading(true);
    setError("");

    try {
      await submitResponse({
        surveyId,
        rating,
        feedback,
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 text-center">
        <div className="bg-white p-10 rounded-2xl shadow-sm border border-emerald-100 max-w-md w-full animate-in zoom-in-95 duration-500">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">
            با تشکر از شما!
          </h1>
          <p className="text-slate-500">
            پاسخ شما با موفقیت ثبت شد و به ما در ارائه خدمات بهتر کمک خواهد کرد.
          </p>
        </div>
      </div>
    );
  }

  const isNPS = survey.type === "nps";
  const maxRating = isNPS ? 10 : 5;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white p-8 rounded-3xl shadow-lg shadow-slate-200/50 border max-w-xl w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-slate-800 mb-2">
            {survey.title}
          </h1>
          {survey.description && (
            <p className="text-slate-500">{survey.description}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-4 text-center">
            <label className="block text-lg font-medium text-slate-700">
              {isNPS
                ? "احتمال اینکه ما را به دوستان خود پیشنهاد دهید چقدر است؟"
                : "میزان رضایت خود را ثبت کنید:"}
            </label>

            <div className="flex flex-wrap justify-center gap-2" dir="ltr">
              {Array.from({ length: maxRating }).map((_, i) => {
                const val = i + 1;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setRating(val);
                      setError("");
                    }}
                    className={`w-12 h-12 rounded-xl text-lg font-bold transition-all ${
                      rating === val
                        ? "bg-violet-600 text-white shadow-md shadow-violet-500/30 scale-110"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>

            {isNPS && (
              <div
                className="flex justify-between text-xs font-medium text-slate-400 px-2 mt-2"
                dir="ltr"
              >
                <span>Not Likely</span>
                <span>Very Likely</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              توضیحات تکمیلی (اختیاری)
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="نظرات، پیشنهادات یا انتقادات خود را بنویسید..."
              rows={4}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all resize-none"
            />
          </div>

          {error && (
            <div className="text-rose-500 text-sm font-medium text-center">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full py-6 rounded-2xl text-lg font-bold bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-500/25"
          >
            {loading ? "در حال ثبت..." : "ثبت نظرسنجی"}
          </Button>
        </form>
      </div>
    </div>
  );
}
