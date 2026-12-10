"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import {
  CalendarIllustration,
  DocumentsIllustration,
  EstimationIllustration,
} from "./illustrations";

export interface HeroSlide {
  eyebrow: string;
  title: string;
  text: string;
  primary: string;
  secondary: string;
  alt: string;
}

const illustrations = [
  EstimationIllustration,
  CalendarIllustration,
  DocumentsIllustration,
];

export function HeroSlider({
  slides,
  primaryHrefs,
  secondaryHrefs,
  labels,
}: {
  slides: HeroSlide[];
  primaryHrefs: string[];
  secondaryHrefs: string[];
  labels: {
    slideNav: string;
    previous: string;
    next: string;
    pause: string;
    play: string;
  };
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) setPaused(true);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setPaused(true);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const slide = slides[index];
  const Illustration = illustrations[index % illustrations.length];

  return (
    <section
      ref={regionRef}
      aria-roledescription="carrousel"
      aria-label={labels.slideNav}
      className="relative overflow-hidden rounded-2xl bg-primary text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      <div className="relative grid items-center gap-8 px-6 py-9 sm:px-10 sm:py-11 lg:grid-cols-[1.04fr_0.96fr] lg:gap-6 lg:py-12">
        <div aria-live="polite" aria-atomic="true">
          <div key={`text-${index}`} className="hero-in">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-white/75">
              <span className="h-px w-6 bg-accent" aria-hidden />
              {slide.eyebrow}
            </p>
            <h1 className="mt-4 max-w-xl text-[1.8rem] font-semibold leading-[1.14] sm:text-[2.35rem] lg:min-h-[7.3rem]">
              {slide.title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-[15px] lg:min-h-[5.2rem]">
              {slide.text}
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href={primaryHrefs[index] ?? primaryHrefs[0]}
                className="btn bg-white text-primary-dark hover:bg-white/90"
              >
                {slide.primary}
                <Icon name="arrow-right" className="size-4" />
              </Link>
              <Link
                href={secondaryHrefs[index] ?? secondaryHrefs[0]}
                className="btn border border-white/30 bg-white/5 text-white hover:bg-white/15"
              >
                {slide.secondary}
              </Link>
            </div>
          </div>

          {slides.length > 1 ? (
            <div className="mt-7 flex items-center gap-2">
              <button
                type="button"
                className="grid size-8 place-items-center rounded-full border border-white/25 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={labels.previous}
                onClick={() => setIndex((current) => (current - 1 + slides.length) % slides.length)}
              >
                <Icon name="arrow-left" className="size-4" />
              </button>

              <div className="flex items-center gap-1.5 px-1">
                {slides.map((item, dotIndex) => (
                  <button
                    key={item.title}
                    type="button"
                    aria-label={`${labels.slideNav} ${dotIndex + 1}`}
                    aria-current={dotIndex === index ? "true" : undefined}
                    onClick={() => setIndex(dotIndex)}
                    className={`h-1.5 rounded-full transition-all ${
                      dotIndex === index ? "w-6 bg-white" : "w-1.5 bg-white/35 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                className="grid size-8 place-items-center rounded-full border border-white/25 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={labels.next}
                onClick={() => setIndex((current) => (current + 1) % slides.length)}
              >
                <Icon name="arrow-right" className="size-4" />
              </button>

              <button
                type="button"
                className="ml-1 grid size-8 place-items-center rounded-full border border-white/20 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={paused ? labels.play : labels.pause}
                aria-pressed={paused}
                onClick={() => setPaused((current) => !current)}
              >
                <Icon name={paused ? "play" : "pause"} className="size-3.5" />
              </button>

              <span className="ml-1 text-[11px] font-medium tabular-nums text-white/55">
                {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
              </span>
            </div>
          ) : null}
        </div>

        <div key={`art-${index}`} className="hero-in relative mx-auto w-full max-w-[440px] lg:max-w-none">
          <span className="sr-only">{slide.alt}</span>
          <Illustration />
        </div>
      </div>
    </section>
  );
}
