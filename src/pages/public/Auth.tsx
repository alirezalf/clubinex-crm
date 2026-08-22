/**
 * صفحه ورود و ثبت نام کاربران
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

import { useAuth } from "@/hooks/use-auth";
import logo from "@/assets/clubinex-mark.svg";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  User,
  UserX,
} from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

interface AuthProps {
  redirectAfterAuth?: string;
}

/** Map raw Convex Auth errors to clear Persian messages. */
function friendlyAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  const low = msg.toLowerCase();
  if (
    low.includes("invalid password") ||
    low.includes("wrong password") ||
    low.includes("password does not match") ||
    low.includes("invalidsecret") ||
    low.includes("invalid credentials")
  ) {
    return "رمز عبور اشتباه است. دوباره تلاش کنید.";
  }
  if (
    low.includes("no user") ||
    low.includes("not found") ||
    low.includes("does not exist")
  ) {
    return "کاربری با این ایمیل ثبت نشده است؛ ابتدا حساب بسازید.";
  }
  if (low.includes("already") || low.includes("exists")) {
    return "این ایمیل قبلاً ثبت شده است؛ از گزینه «ورود» استفاده کنید.";
  }
  if (low.includes("rate") || low.includes("too many")) {
    return "درخواست‌های زیادی ارسال کردید؛ کمی بعد دوباره تلاش کنید.";
  }
  return msg || "ورود انجام نشد. دوباره تلاش کنید.";
}

function resolveRedirectAfterAuth(
  returnTo: string | null,
  fallback = "/dashboard",
) {
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return fallback;
}

function Auth({ redirectAfterAuth }: AuthProps = {}) {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirectAfterAuth(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );
  const [method, setMethod] = useState<"otp" | "password">("otp");
  const [flow, setFlow] = useState<"signIn" | "signUp">("signUp");
  const [step, setStep] = useState<"signIn" | { email: string }>("signIn");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirect);
    }
  }, [authLoading, isAuthenticated, navigate, redirect]);

  // When an error appears, bring it into view instead of leaving it above
  // the fold (the form can sit below the toolbar on short windows).
  useEffect(() => {
    if (error) {
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [error]);

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      setStep({ email: formData.get("email") as string });
      setIsLoading(false);
    } catch (error) {
      console.error("Email sign-in error:", error);
      setError(friendlyAuthError(error));
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      navigate(redirect);
    } catch (error) {
      console.error("OTP verification error:", error);
      setError("کد تأیید واردشده صحیح نیست.");
      setIsLoading(false);
      setOtp("");
    }
  };

  const handlePasswordSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      formData.set("flow", flow);
      await signIn("password", formData);
      navigate(redirect);
    } catch (error) {
      console.error("Password sign-in error:", error);
      setError(friendlyAuthError(error));
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signIn("anonymous");
      navigate(redirect);
    } catch (error) {
      console.error("Guest login error:", error);
      setError(friendlyAuthError(error));
      setIsLoading(false);
    }
  };

  return (
    <div dir="rtl" className="relative min-h-screen">
      {/* decorative glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 start-1/4 h-96 w-96 rounded-full bg-sky-300/40 blur-3xl dark:bg-sky-500/20" />
        <div className="absolute bottom-0 end-1/4 h-96 w-96 rounded-full bg-violet-300/40 blur-3xl dark:bg-violet-500/20" />
      </div>

      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
        <div className="mb-6 flex items-center gap-2.5">
          <img
            src={logo}
            alt="Clubinex"
            width={44}
            height={44}
            className="cursor-pointer rounded-xl"
            onClick={() => navigate("/")}
          />
          <span className="text-xl font-extrabold tracking-tight">
            Clubinex
          </span>
        </div>

        <Card
          ref={cardRef}
          className="glass w-full max-w-md scroll-mt-24 border-white/70 pb-0 shadow-xl dark:border-white/10"
        >
          {/* method switcher */}
          <div className="flex gap-1 rounded-b-none border-b border-white/60 p-2 dark:border-white/10">
            {[
              { key: "otp" as const, label: "کد یکبارمصرف", icon: Mail },
              { key: "password" as const, label: "رمز عبور", icon: KeyRound },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => {
                  setMethod(key);
                  setError(null);
                  setStep("signIn");
                }}
                className={cn(
                  "flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  method === key
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-white/40 dark:hover:bg-white/5",
                )}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </div>

          {method === "otp" ? (
            step === "signIn" ? (
              <>
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">ورود / عضویت</CardTitle>
                  <CardDescription>
                    با ایمیل خود وارد شوید یا حساب جدید بسازید
                  </CardDescription>
                </CardHeader>
                <form onSubmit={handleEmailSubmit}>
                  <CardContent>
                    <div className="relative flex items-center gap-2">
                      <div className="relative flex-1">
                        <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          name="email"
                          placeholder="name@example.com"
                          type="email"
                          className="h-11 rounded-full ps-10"
                          dir="ltr"
                          disabled={isLoading}
                          required
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="outline"
                        size="icon"
                        className="size-11 rounded-full"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ArrowLeft className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {error && (
                      <p className="mt-3 text-center text-sm text-destructive">
                        {error}
                      </p>
                    )}

                    <div className="mt-5">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t border-white/60 dark:border-white/10" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="glass-chip rounded-full px-3 py-0.5 text-muted-foreground">
                            یا
                          </span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        className="mt-5 w-full rounded-full"
                        onClick={handleGuestLogin}
                        disabled={isLoading}
                      >
                        <UserX className="size-4" />
                        ادامه به‌عنوان مهمان
                      </Button>
                    </div>
                  </CardContent>
                </form>
              </>
            ) : (
              <>
                <CardHeader className="mt-4 text-center">
                  <CardTitle className="text-2xl">کد را بررسی کنید</CardTitle>
                  <CardDescription>
                    کد تأیید برای {step.email} ارسال شد
                  </CardDescription>
                </CardHeader>
                <form onSubmit={handleOtpSubmit}>
                  <CardContent>
                    <input type="hidden" name="email" value={step.email} />
                    <input type="hidden" name="code" value={otp} />

                    <div className="flex justify-center">
                      <InputOTP
                        value={otp}
                        onChange={setOtp}
                        maxLength={6}
                        disabled={isLoading}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            otp.length === 6 &&
                            !isLoading
                          ) {
                            const form = (e.target as HTMLElement).closest(
                              "form",
                            );
                            if (form) form.requestSubmit();
                          }
                        }}
                      >
                        <InputOTPGroup>
                          {Array.from({ length: 6 }).map((_, index) => (
                            <InputOTPSlot
                              key={index}
                              index={index}
                              className="glass-soft rounded-lg"
                            />
                          ))}
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    {error && (
                      <p className="mt-3 text-center text-sm text-destructive">
                        {error}
                      </p>
                    )}
                    <p className="mt-4 text-center text-sm text-muted-foreground">
                      کد را دریافت نکردید؟{" "}
                      <Button
                        variant="link"
                        className="h-auto p-0 text-primary"
                        onClick={() => setStep("signIn")}
                      >
                        ارسال دوباره
                      </Button>
                    </p>
                  </CardContent>
                  <CardFooter className="flex-col gap-2">
                    <Button
                      type="submit"
                      className="w-full rounded-full"
                      disabled={isLoading || otp.length !== 6}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          در حال بررسی…
                        </>
                      ) : (
                        <>
                          تأیید کد
                          <ArrowLeft className="size-4" />
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setStep("signIn")}
                      disabled={isLoading}
                      className="w-full rounded-full"
                    >
                      استفاده از ایمیل دیگر
                    </Button>
                  </CardFooter>
                </form>
              </>
            )
          ) : (
            <>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">
                  {flow === "signUp" ? "ساخت حساب" : "ورود با رمز عبور"}
                </CardTitle>
                <CardDescription>
                  {flow === "signUp"
                    ? "حساب باشگاه Clubinex خود را بسازید"
                    : "خوش برگشتید! رمز عبور خود را وارد کنید"}
                </CardDescription>
              </CardHeader>
              <form onSubmit={handlePasswordSubmit}>
                <CardContent>
                  <div className="space-y-4">
                    {flow === "signUp" && (
                      <div className="relative">
                        <User className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          name="name"
                          placeholder="نام و نام خانوادگی"
                          className="h-11 rounded-full ps-10"
                          disabled={isLoading}
                        />
                      </div>
                    )}
                    <div className="relative">
                      <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        name="email"
                        placeholder="name@example.com"
                        type="email"
                        className="h-11 rounded-full ps-10"
                        dir="ltr"
                        disabled={isLoading}
                        required
                      />
                    </div>
                    <div className="relative">
                      <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        name="password"
                        placeholder="رمز عبور (حداقل ۸ کاراکتر)"
                        type="password"
                        className="h-11 rounded-full ps-10"
                        dir="ltr"
                        minLength={8}
                        disabled={isLoading}
                        required
                      />
                    </div>
                    {error && (
                      <p className="text-center text-sm text-destructive">
                        {error}
                      </p>
                    )}
                    <Button
                      type="submit"
                      className="w-full rounded-full"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <KeyRound className="size-4" />
                      )}
                      {flow === "signUp" ? "ساخت حساب" : "ورود"}
                    </Button>
                    <div className="flex items-center justify-center gap-1 text-center text-sm text-muted-foreground">
                      <span>
                        {flow === "signUp"
                          ? "از قبل حساب دارید؟"
                          : "حساب ندارید؟"}
                      </span>
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-primary"
                        disabled={isLoading}
                        onClick={() => {
                          setFlow(flow === "signUp" ? "signIn" : "signUp");
                          setError(null);
                        }}
                      >
                        {flow === "signUp" ? "ورود" : "ساخت حساب"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </form>
            </>
          )}

          <div className="rounded-b-xl border-t border-white/60 bg-white/40 px-6 py-4 text-center text-xs text-muted-foreground dark:border-white/10 dark:bg-white/5">
            ورود به باشگاه Clubinex — با تقویم شمسی و رابط فارسی
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <KeyRound className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-semibold">حساب مدیر ارشد:</span>{" "}
              admin@clubinex.app — رمز عبور: <b dir="ltr">Clubinex@1403</b>
              <span className="mt-0.5 block text-amber-800/80 dark:text-amber-300/70">
                (در تب «رمز عبور» وارد شوید. قبل از انتشار، رمز را از تنظیمات
                کلیدها تغییر دهید.)
              </span>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function AuthPage(props: AuthProps) {
  return (
    <Suspense>
      <Auth {...props} />
    </Suspense>
  );
}
