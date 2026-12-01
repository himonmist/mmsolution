import type { CSSProperties, ReactNode } from "react";

/**
 * Scroll reveal in pure CSS (scroll-driven animation, see globals.css). Content is visible in the server
 * HTML, so nothing waits for JavaScript; browsers without scroll timelines simply show it straight away.
 */
export function Reveal({ children, delay = 0, className, y = 24 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <div className={`reveal ${className ?? ""}`} style={{ "--reveal-y": `${y}px`, "--reveal-shift": `${Math.round(delay * 40)}%` } as CSSProperties}>
      {children}
    </div>
  );
}
