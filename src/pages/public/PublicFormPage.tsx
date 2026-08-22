import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle2 } from "lucide-react";
import { ThemeProvider } from "next-themes";

export default function PublicFormPage() {
  const { slug } = useParams();
  const form = useQuery(api.marketing.getFormBySlug, slug ? { slug } : "skip");
  const submitForm = useMutation(api.marketing.submitForm);

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  if (form === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (form === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Card className="max-w-md w-full text-center py-12">
          <CardTitle>فرم یافت نشد</CardTitle>
          <CardDescription className="mt-2">
            این فرم وجود ندارد یا غیرفعال شده است.
          </CardDescription>
        </Card>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitForm({
        formId: form._id,
        data: formData,
      });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <div
        className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 font-sans"
        dir="rtl"
      >
        <Card className="max-w-xl w-full shadow-lg">
          {submitted ? (
            <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
              <CheckCircle2 className="size-16 text-emerald-500" />
              <h2 className="text-2xl font-bold">
                اطلاعات شما با موفقیت ثبت شد
              </h2>
              <p className="text-muted-foreground">
                با تشکر از شما، کارشناسان ما به زودی با شما تماس خواهند گرفت.
              </p>
            </CardContent>
          ) : (
            <>
              <CardHeader className="text-center space-y-2 pb-8 border-b bg-muted/30">
                <CardTitle className="text-2xl">{form.title}</CardTitle>
                {form.description && (
                  <CardDescription className="text-base">
                    {form.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="pt-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {form.fields.map((field: any) => (
                    <div key={field.name} className="space-y-2">
                      <Label className="text-base">
                        {field.label}
                        {field.required && (
                          <span className="text-destructive mr-1">*</span>
                        )}
                      </Label>
                      <Input
                        type={field.type}
                        required={field.required}
                        value={formData[field.name] || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            [field.name]: e.target.value,
                          })
                        }
                        className="h-12 text-base"
                      />
                    </div>
                  ))}
                  <Button
                    type="submit"
                    className="w-full h-12 text-lg mt-4"
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="size-5 animate-spin" />
                    ) : (
                      "ثبت اطلاعات"
                    )}
                  </Button>
                </form>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </ThemeProvider>
  );
}
