import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Featured product lines: three alternating image/text rows. Normal scrolling (no pinning), so text and
 * images never overlap; each row fades in with a CSS scroll-driven animation (no JavaScript needed).
 */
const SCENES = [
  {
    img: "/media/laptop-performance.webp", alt: "Performance laptop with illuminated keyboard",
    eyebrow: "Laptops & Notebooks", title: ["Performance,", "unboxed."], body: "Business and performance laptops from the brands you trust — sourced genuine and configured for your team before they arrive.",
    cta: { label: "Explore laptops", href: "/products?category=laptop-notebook" },
  },
  {
    img: "/media/workstation-set.webp", alt: "Desktop workstation set with monitor, tower, keyboard, mouse and laptop",
    eyebrow: "Desktop Workstations", title: ["The complete", "desk."], body: "Desktops, monitors, keyboards and peripherals delivered as one standardised workstation — ready to plug in on day one.",
    cta: { label: "Explore desktops", href: "/products?category=desktop-computers" },
  },
  {
    img: "/media/server-rack.webp", alt: "Enterprise server rack with structured blue network cabling",
    eyebrow: "Servers & Infrastructure", title: ["Infrastructure", "that just runs."], body: "Racks, switching and structured cabling — engineered, labelled and documented by our implementation team.",
    cta: { label: "Server & data solutions", href: "/solutions/server-data-infrastructure" },
  },
];

export function ProductFilm() {
  return (
    <section className="bg-ink py-20 md:py-28" aria-label="Featured product lines">
      <div className="container-x space-y-20 md:space-y-28">
        {SCENES.map((s, i) => {
          const flip = i % 2 === 1;
          return (
            <div key={s.img} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className={`reveal relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-ink-2 ${flip ? "md:order-2" : ""}`}>
                <Image src={s.img} alt={s.alt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition duration-700 hover:scale-105" />
              </div>
              <div className="reveal max-w-md">
                <p className="eyebrow !text-glow">{String(i + 1).padStart(2, "0")} · {s.eyebrow}</p>
                <h2 className="display mt-4 text-4xl text-white md:text-6xl">{s.title[0]}<br /><span className="text-white/45">{s.title[1]}</span></h2>
                <p className="mt-5 text-base leading-relaxed text-white/70 md:text-lg">{s.body}</p>
                <Link href={s.cta.href} className="btn btn-ghost mt-7">{s.cta.label}<ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
