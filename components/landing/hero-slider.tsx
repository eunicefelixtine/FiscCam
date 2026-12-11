"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";

export interface HeroSlide {
  eyebrow: string;
  title: string;
  text: string;
  primary: string;
  secondary: string;
  alt: string;
}

const photos = [
  {
    src: "/images/marche-commercante.jpg",
    position: "object-[52%_28%]",
  },
  {
    src: "/images/boutique-commercant.jpg",
    position: "object-[50%_32%]",
  },
  {
    src: "/images/calcul-bureau.jpg",
    position: "object-center",
  },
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
    }, 9000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const slide = slides[index];
  const photo = photos[index % photos.length];

  return (
    <section
      aria-roledescription="carrousel"
      aria-label={labels.slideNav}
      className="relative isolate overflow-hidden rounded-2xl bg-primary-dark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <Image
        key={photo.src}
        src={photo.src}
        alt=""
        fill
        priority={index === 0}
        sizes="(min-width: 1440px) 1400px, 100vw"
        className={`hero-photo object-cover ${photo.position}`}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-primary-dark via-primary-dark/88 to-primary-dark/25"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-primary-dark/70 via-transparent to-primary-dark/20"
      />

      <div className="relative flex min-h-[480px] flex-col justify-between px-6 py-8 text-white sm:px-10 sm:py-10 lg:min-h-[540px] lg:px-14 lg:py-12">
        <div className="max-w-3xl">
          <div key={`text-${index}`} className="hero-in">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              <span className="h-px w-7 bg-accent" aria-hidden />
              {slide.eyebrow}
            </p>
            <h1 className="mt-4 max-w-2xl text-[2rem] font-semibold leading-[1.08] sm:text-[2.6rem] lg:text-[3.1rem]">
              {slide.title}
            </h1>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-white/85 sm:text-[15.5px]">
              {slide.text}
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                href={primaryHrefs[index] ?? primaryHrefs[0]}
                className="btn bg-accent text-primary-dark hover:bg-accent/90"
              >
                {slide.primary}
                <Icon name="arrow-right" className="size-4" />
              </Link>
              <Link
                href={secondaryHrefs[index] ?? secondaryHrefs[0]}
                className="btn border border-white/35 bg-white/10 text-white hover:bg-white/20"
              >
                {slide.secondary}
              </Link>
            </div>
          </div>

          <p className="sr-only">{slide.alt}</p>
        </div>

        {slides.length > 1 ? (
          <div className="mt-8 flex items-center gap-2">
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full border border-white/30 text-white/85 transition-colors hover:bg-white/15 hover:text-white"
              aria-label={labels.previous}
              onClick={() =>
                setIndex((current) => (current - 1 + slides.length) % slides.length)
              }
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
                    dotIndex === index
                      ? "w-7 bg-accent"
                      : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              className="grid size-9 place-items-center rounded-full border border-white/30 text-white/85 transition-colors hover:bg-white/15 hover:text-white"
              aria-label={labels.next}
              onClick={() => setIndex((current) => (current + 1) % slides.length)}
            >
              <Icon name="arrow-right" className="size-4" />
            </button>

            <button
              type="button"
              className="ml-1 grid size-9 place-items-center rounded-full border border-white/25 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
              aria-label={paused ? labels.play : labels.pause}
              aria-pressed={paused}
              onClick={() => setPaused((current) => !current)}
            >
              <Icon name={paused ? "play" : "pause"} className="size-3.5" />
            </button>

            <span className="ml-1 text-[11px] font-medium tabular-nums text-white/60">
              {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
