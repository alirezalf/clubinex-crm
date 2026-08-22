import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";
import {
  DEFAULT_TOOLBAR_COLOR,
  TOOLBAR_STYLES,
} from "@/hooks/use-app-settings";
import { useAppSettings } from "@/hooks/use-app-settings";

let savedScrollLeft = 0;

export function ToolbarNav({
  items,
  badgeCountFor,
}: {
  items: any[];
  badgeCountFor: any;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const { settings } = useAppSettings();
  const toolbarKey = settings?.toolbarColor || DEFAULT_TOOLBAR_COLOR;
  const toolbarStyle = TOOLBAR_STYLES[toolbarKey] ?? TOOLBAR_STYLES.auto;

  const checkScroll = () => {
    if (navRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = navRef.current;
      const maxScroll = scrollWidth - clientWidth;
      const currentScroll = Math.abs(scrollLeft);
      
      setShowRight(currentScroll > 1);
      setShowLeft(currentScroll < maxScroll - 1);
    }
  };

  useEffect(() => {
    if (navRef.current) {
      navRef.current.scrollLeft = savedScrollLeft;
      checkScroll();
      window.addEventListener('resize', checkScroll);
    }
    return () => window.removeEventListener('resize', checkScroll);
  }, [items]);

  // Wheel over the toolbar: when it overflows, vertical wheel scrolls the
  // toolbar horizontally; when it fits, the event passes through so the page
  // scrolls normally. Non-passive listener is required to preventDefault.
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const { scrollWidth, clientWidth, scrollLeft } = el;
      if (scrollWidth > clientWidth) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          el.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }
      // else: nothing to scroll horizontally — let the page scroll.
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    savedScrollLeft = e.currentTarget.scrollLeft;
    checkScroll();
  };

  const scrollBy = (offset: number) => {
    if (navRef.current) {
      navRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div
      className={cn(
        "relative hidden md:flex border-t border-white/60 bg-gradient-to-r group dark:border-white/10",
        toolbarStyle.light,
        toolbarStyle.dark,
      )}
    >
      {showRight && (
        <div className="absolute right-0 top-0 bottom-0 flex items-center justify-center bg-gradient-to-l from-sky-50/90 via-sky-50/70 to-transparent dark:from-sky-950/90 dark:via-sky-950/70 z-10 px-2">
          <Button variant="ghost" size="icon" className="size-7 rounded-full shadow-sm bg-background/50 hover:bg-background" onClick={() => scrollBy(200)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
      <nav
        ref={navRef}
        onScroll={handleScroll}
        className="scroll-thin flex items-center gap-1.5 overflow-x-auto px-6 py-2"
        style={{ direction: "rtl" }}
      >
        {items.map((item) => {
          const count = badgeCountFor(item.badge ?? null);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={
                item.to === "/admin" ||
                item.to === "/dashboard" ||
                item.to === "/crm"
              }
              className={({ isActive }) =>
                cn(
                  "flex shrink-0 rounded-2xl text-sm font-medium transition-colors relative flex-col items-center justify-center gap-1.5 px-3 py-2 text-[10.5px] min-w-[72px]",
                  isActive
                    ? "bg-primary/15 text-primary shadow-sm ring-1 ring-primary/20"
                    : "text-slate-600 hover:bg-white/60 hover:text-foreground dark:text-slate-400 dark:hover:bg-white/10",
                )
              }
            >
              <item.icon className="shrink-0 size-5" />
              <span className="truncate w-full text-center">{item.label}</span>
              {item.badge && count ? (
                <span className="flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground absolute top-1 end-1.5 size-4 text-[9px]">
                  {count > 9 ? "۹+" : count}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>
      {showLeft && (
        <div className="absolute left-0 top-0 bottom-0 flex items-center justify-center bg-gradient-to-r from-purple-50/90 via-purple-50/70 to-transparent dark:from-purple-950/90 dark:via-purple-950/70 z-10 px-2">
          <Button variant="ghost" size="icon" className="size-7 rounded-full shadow-sm bg-background/50 hover:bg-background" onClick={() => scrollBy(-200)}>
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
