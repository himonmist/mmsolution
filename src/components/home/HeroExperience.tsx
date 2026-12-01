"use client";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";

/**
 * Single-screen hero. The page is never pinned: text sits on the left, a product visual on the right.
 * Phones, tablets and reduced-motion visitors get a still image. Large screens swap in the interactive
 * 3D laptop once the page has finished loading, so Three.js never delays the first paint.
 */
const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

type Cta = { label: string; href: string };
type Props = { eyebrow: string; heading: string; description: string; primary: Cta; secondary: Cta };

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

/** Run after the load event and an idle period, so the 3D bundle never competes with page content. */
function whenIdle(cb: () => void) {
  let id = 0;
  const go = () => {
    const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    id = ric ? ric(cb, { timeout: 2500 }) : window.setTimeout(cb, 1200);
  };
  if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
  return () => { window.removeEventListener("load", go); window.clearTimeout(id); };
}

export function HeroExperience({ eyebrow, heading, description, primary, secondary }: Props) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0); // the scene stays on its opening shot (laptop beside the headline)
  const labels = useRef<Record<string, HTMLElement | null>>({});
  const [use3d, setUse3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const big = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!big || reduce || !webglOk()) return;
    return whenIdle(() => setUse3d(true));
  }, []);

  useEffect(() => {
    if (!use3d || !section.current) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(section.current);
    const t = window.setTimeout(() => setReady(true), 400); // let the first frame render before fading in
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, [use3d]);

  return (
    <section ref={section} className="relative overflow-hidden bg-ink" aria-label="Introduction">
      <div className="absolute inset-0 bg-[radial-gradient(1200px_600px_at_70%_40%,rgba(8,101,197,0.35),transparent_60%),radial-gradient(700px_400px_at_10%_90%,rgba(237,16,24,0.18),transparent_60%)]" />
      <div className="absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />

      {/* Still product image: the only visual on small screens, a placeholder until the 3D scene is ready on large ones */}
      <div className={`absolute inset-y-0 right-0 hidden w-[52%] transition-opacity duration-700 lg:block ${ready ? "opacity-0" : "opacity-100"}`} aria-hidden={ready}>
        <Image src="/media/laptop-performance.webp" alt="Performance business laptop" fill priority sizes="52vw" className="object-cover [mask-image:linear-gradient(to_left,black_55%,transparent)]" />
      </div>
      {use3d && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
          <HeroScene progress={progress} mobile={false} active={active} labels={labels} />
        </div>
      )}

      <div className="relative z-10 flex min-h-[min(100svh,860px)] flex-col pb-16 pt-[104px] max-lg:min-h-0 max-lg:pb-0">
        <div className="container-x my-auto">
          <div className="max-w-xl lg:max-w-[34rem] xl:max-w-[38rem]">
            <p className="hero-in eyebrow eyebrow-dot !text-white/70">{eyebrow}</p>
            <h1 style={{ animationDelay: "80ms" }}
              className="hero-in display mt-5 text-[2.3rem] leading-[1.05] text-white sm:text-5xl lg:text-[clamp(2.8rem,4.6vw,4.2rem)]">
              <span className="text-gradient">{heading}</span>
            </h1>
            <p style={{ animationDelay: "180ms" }} className="hero-in mt-6 max-w-lg text-base leading-relaxed text-white/70 sm:text-lg">
              {description}
            </p>
            <div style={{ animationDelay: "260ms" }} className="hero-in mt-8 flex flex-wrap gap-3">
              <Link href={primary.href} className="btn btn-primary">{primary.label}<ArrowRight className="h-4 w-4" /></Link>
              <Link href={secondary.href} className="btn btn-ghost">{secondary.label}</Link>
            </div>
          </div>
        </div>
        <a href="#after-hero" className="absolute inset-x-0 bottom-5 mx-auto hidden w-max flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-white/50 transition hover:text-white lg:flex">
          Scroll <ChevronDown className="h-4 w-4 animate-bounce" />
        </a>
      </div>

      {/* Phones and tablets: image below the text, never behind it */}
      <div className="relative mx-auto mt-10 aspect-[4/3] w-full max-w-2xl px-4 pb-12 lg:hidden">
        <div className="relative h-full overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_50%_55%,rgba(8,101,197,0.45),transparent_70%)]">
          <Image src="/media/studio/laptop.webp" alt="Business laptop" fill sizes="(max-width: 768px) 100vw, 672px" className="object-contain p-6" />
        </div>
      </div>
      <div id="after-hero" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-ink" />
    </section>
  );
}
