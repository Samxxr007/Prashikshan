import { useEffect, useState } from "react";

const SESSION_KEY = "prashikshan_intro_seen";

function shouldShowPreloader() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  try {
    return !window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return false;
  }
}

export function WordmarkPreloader() {
  const [visible, setVisible] = useState(shouldShowPreloader);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return undefined;

    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage access errors in restricted browsing contexts.
    }

    const exitTimer = window.setTimeout(() => setExiting(true), 850);
    const removeTimer = window.setTimeout(() => setVisible(false), 1250);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Opening Prashikshan"
      data-testid="wordmark-preloader"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#182230] text-white transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? "pointer-events-none -translate-y-full opacity-95" : "translate-y-0 opacity-100"
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[8px] border border-white/20 bg-white/5">
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="text-white"
          >
            <path
              d="M5 21V7h8.2c3.2 0 5.3 1.8 5.3 4.6 0 2.9-2.1 4.7-5.3 4.7H9.2"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="square"
            />
            <path
              d="M15 21l7.5-7.5M22.5 21L15 13.5"
              stroke="#60A5FA"
              strokeWidth="2"
              strokeLinecap="square"
              opacity="0.85"
            />
          </svg>
        </div>

        <p className="font-display text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
          Prashikshan
        </p>

        <div className="mt-4 h-[2px] w-40 overflow-hidden bg-white/15">
          <div className="preloader-rule h-full w-full origin-left bg-[#2457D6]" />
        </div>

        <p className="mt-3 text-xs tracking-[0.14em] text-[#94A3B8] uppercase">
          Student · Industry · Academia
        </p>
      </div>
    </div>
  );
}

export default WordmarkPreloader;
