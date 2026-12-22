import { useEffect, useState } from "react";

const SESSION_KEY = "prashikshan_intro_seen";
const INTRO_DURATION_MS = 1200;

function shouldShowPreloader() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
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

  useEffect(() => {
    if (!visible) return undefined;

    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Storage may be unavailable in restricted browsing contexts.
    }

    // Never interrupt navigation or make users wait to interact.
    const dismiss = () => setVisible(false);
    const timer = window.setTimeout(dismiss, INTRO_DURATION_MS);
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMotionChange = (event) => {
      if (event.matches) dismiss();
    };
    motion?.addEventListener?.("change", onMotionChange);
    window.addEventListener("pointerdown", dismiss, { once: true });
    window.addEventListener("keydown", dismiss, { once: true });
    window.addEventListener("focusin", dismiss, { once: true });

    return () => {
      window.clearTimeout(timer);
      motion?.removeEventListener?.("change", onMotionChange);
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", dismiss);
      window.removeEventListener("focusin", dismiss);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="wordmark-preloader"
      className="brand-intro"
    >
      <div className="brand-intro-lockup">
        <div className="brand-intro-symbol">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect className="brand-intro-outline" x="2" y="2" width="28" height="28" rx="6" stroke="currentColor" strokeWidth="1.5" pathLength="1" />
            <path className="brand-intro-letter" d="M9 22V10H15.5C18.2614 10 20.5 12.0147 20.5 14.5C20.5 16.9853 18.2614 19 15.5 19H12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" pathLength="1" />
            <path className="brand-intro-detail" d="M17 19L23 23" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
            <circle className="brand-intro-detail" cx="22.5" cy="11.5" r="2.2" fill="#FBBF24" />
          </svg>
        </div>
        <div className="overflow-hidden">
          <p className="brand-intro-wordmark">Prashikshan</p>
        </div>
        <div className="brand-intro-rule" />
      </div>
    </div>
  );
}

export default WordmarkPreloader;
