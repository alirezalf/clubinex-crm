/**
 * هدر بخش عمومی و صفحات لندینگ
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GlobalSearch } from "@/components/GlobalSearch";
import logo from "@/assets/clubinex-mark.svg";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

export function PublicHeader() {
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/50 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/50">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src={logo}
            alt="Clubinex"
            width={36}
            height={36}
            className="rounded-xl"
          />
          <span className="text-lg font-extrabold tracking-tight">
            Clubinex
          </span>
        </Link>
        <div className="mx-auto hidden w-full max-w-sm justify-center md:flex">
          <GlobalSearch />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {isAuthenticated ? (
            <Button asChild className="rounded-full">
              <Link to="/dashboard">
                داشبورد من
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button asChild className="rounded-full">
              <Link to="/auth?returnTo=/catalog">
                ورود / عضویت
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
