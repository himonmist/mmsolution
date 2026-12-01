"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

const R = 22, C = 2 * Math.PI * R;

/**
 * "Back to top" button. Appears after roughly one screen of scrolling, shows reading progress as a ring,
 * scrolls smoothly (instantly for reduced-motion users) and returns keyboard focus to the top of the page.
 * Scroll handling is passive and rAF-throttled; the ring is updated directly, so scrolling never re-renders React.
 */
export function BackToTop({ hidden = false }: { hidden?: boolean }) {
  const [show, setShow] = useState(false);
  const ring = useRef<SVGCircleElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setShow(y > Math.min(600, window.innerHeight * 0.8));
      if (ring.current) ring.current.style.strokeDashoffset = String(C * (1 - (max > 0 ? Math.min(1, y / max) : 0)));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    // Keyboard and screen-reader users continue from the top of the page, not from the button.
    const target = document.getElementById("main");
    if (target) { target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); }
  };

  const visible = show && !hidden;
  return (
    <button
      type="button" onClick={toTop} aria-label="Back to top" title="Back to top"
      tabIndex={visible ? 0 : -1} aria-hidden={!visible}
      className={`group relative grid h-12 w-12 place-items-center rounded-full bg-brand-blue text-white shadow-[0_12px_30px_-10px_rgba(8,101,197,.8)] transition duration-300 hover:-translate-y-0.5 hover:bg-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue sm:h-12 sm:w-12 ${visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={R} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="2.5" />
        <circle ref={ring} cx="24" cy="24" r={R} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C} />
      </svg>
      <ArrowUp className="relative h-5 w-5 transition group-hover:-translate-y-0.5" />
    </button>
  );
}
