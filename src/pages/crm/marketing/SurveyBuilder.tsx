import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Trash2, Plus, GripVertical } from "lucide-react";

export function SurveyBuilder({ survey, open, onOpenChange, onSave }: any) {
  const [questions, setQuestions] = useState<any[]>(survey?.questions || []);

  const addQuestion = (type: string) => {
    setQuestions([
      ...questions,
      {
        id: Math.random().toString(36).substring(7),
        type,
        title: "",
        options: type === "choice" ? ["گزینه 1"] : [],
        required: false,
      },
    ]);
  };

  const updateQuestion = (index: number, updates: any) => {
    const newQs = [...questions];
    newQs[index] = { ...newQs[index], ...updates };
    setQuestions(newQs);
  };

  const removeQuestion = (index: number) => {
    const newQs = [...questions];
    newQs.splice(index, 1);
    setQuestions(newQs);
  };

  const handleSave = () => {
    onSave(questions);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>طراحی فرم نظرسنجی: {survey?.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {questions.length === 0 ? (
            <div className="text-center p-8 border border-dashed rounded-xl text-muted-foreground">
              هنوز سوالی اضافه نشده است. برای شروع از دکمه‌های زیر استفاده کنید.
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 border rounded-xl bg-muted/20 relative group"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <GripVertical className="w-5 h-5 text-muted-foreground opacity-50 cursor-move" />
                    <Badge variant="outline">
                      {q.type === "text"
                        ? "متنی"
                        : q.type === "choice"
                          ? "چندگزینه‌ای"
                          : "امتیاز"}
                    </Badge>
                    <div className="ms-auto">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive h-8 w-8"
                        onClick={() => removeQuestion(idx)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-4 pl-8">
                    <div>
                      <Label>متن سوال</Label>
                      <Input
                        value={q.title}
                        onChange={(e) =>
                          updateQuestion(idx, { title: e.target.value })
                        }
                        placeholder="مثال: نظر شما درباره محصول ما چیست؟"
                      />
                    </div>

                    {q.type === "choice" && (
                      <div className="space-y-2">
                        <Label>گزینه‌ها</Label>
                        {q.options.map((opt: string, optIdx: number) => (
                          <div key={optIdx} className="flex gap-2">
                            <Input
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...q.options];
                                newOpts[optIdx] = e.target.value;
                                updateQuestion(idx, { options: newOpts });
                              }}
                            />
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => {
                                const newOpts = [...q.options];
                                newOpts.splice(optIdx, 1);
                                updateQuestion(idx, { options: newOpts });
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            updateQuestion(idx, {
                              options: [
                                ...q.options,
                                `گزینه ${q.options.length + 1}`,
                              ],
                            })
                          }
                        >
                          <Plus className="w-4 h-4" /> افزودن گزینه
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-4 border-t">
            <Button
              className="gap-2"
              variant="outline"
              onClick={() => addQuestion("text")}
            >
              <Plus className="w-4 h-4" /> سوال متنی
            </Button>
            <Button
              className="gap-2"
              variant="outline"
              onClick={() => addQuestion("choice")}
            >
              <Plus className="w-4 h-4" /> چندگزینه‌ای
            </Button>
            <Button
              className="gap-2"
              variant="outline"
              onClick={() => addQuestion("rating")}
            >
              <Plus className="w-4 h-4" /> امتیاز (1 تا 10)
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            انصراف
          </Button>
          <Button onClick={handleSave}>ذخیره تغییرات</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
