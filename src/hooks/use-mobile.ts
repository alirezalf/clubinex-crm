/**
 * ماژول use-mobile.ts برای مدیریت بخش مرتبط
 * این فایل بخشی از ماژول‌بندی ساختاریافته پروژه است.
 */
import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

    // Set initial state without triggering a re-render warning inside effect
    if (isMobile === undefined) {
      setTimeout(() => {
        setIsMobile(mql.matches);
      }, 0);
    }

    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);

    return () => mql.removeEventListener("change", onChange);
  }, [isMobile]); // Removed setIsMobile and handled initial state differently

  return !!isMobile;
}
