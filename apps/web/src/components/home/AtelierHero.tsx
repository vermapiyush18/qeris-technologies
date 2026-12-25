"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/site/BrandMark";
import { webglAvailable } from "@/lib/webgl";

const AtelierCanvas = dynamic(() => import("../three/HeroAtelierCanvas"), {
  ssr: false,
  loading: () => null,
});

const PHASES = ["Calibrate", "Align", "Vector", "Flow", "Resolve"] as const;

export function AtelierHero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setWebgl(webglAvailable());
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "80px 0px", threshold: 0.02 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const live = webgl && !reducedMotion && !failed;
  const still = reducedMotion || failed || !webgl;

  return (
    <section className="atelier-hero precision-hero" aria-labelledby="hero-title" ref={sectionRef}>
      <link
        rel="preload"
        as="image"
        href="/hero/atelier-poster.webp"
        media="(min-width: 641px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/hero/atelier-mobile-poster.webp"
        media="(max-width: 640px)"
        fetchPriority="high"
      />
      <div className="atelier-backdrop" aria-hidden="true" />
      <div className="precision-hero-registration" aria-hidden="true">
        <span>01</span>
        <span>INSTRUMENT / FIELD</span>
        <span>QERIS · P/M</span>
      </div>

      <div className="container atelier-grid">
        <div className="atelier-copy">
          <div className="atelier-copy-top">
            <span className="eyebrow atelier-eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              QERIS TECHNOLOGIES
            </span>
            <span className="precision-hero-edition">Precision in motion</span>
          </div>

          <h1 className="atelier-title" id="hero-title">
            <span className="atelier-title-line">Engineering the </span>
            <span className="atelier-title-line">
              <em>next dimension</em>{" "}
            </span>
            <span className="atelier-title-line">of digital.</span>
          </h1>

          <p className="atelier-lede">
            We design and build intelligent digital experiences, products and technology
            that move businesses forward.
          </p>

          <div className="atelier-actions">
            <Link href="/contact" className="btn btn-primary btn-lg">
              <span>Start a Project</span>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </Link>
            <Link href="/work" className="btn btn-ghost btn-lg">
              Explore Our Work
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </Link>
          </div>

          <ul className="atelier-disciplines" aria-label="Areas of practice">
            <li>Intelligent systems</li>
            <li>Software engineering</li>
            <li>Experience design</li>
            <li>Digital products</li>
          </ul>
        </div>

        <div className="atelier-visual">
          <figure
            className={`atelier-stage${ready && live ? " is-live" : ""}${still ? " is-fallback" : ""}`}
          >
            <picture>
              <source media="(max-width: 640px)" srcSet="/hero/atelier-mobile-poster.webp" />
              <img
                className="atelier-poster"
                src="/hero/atelier-poster.webp"
                alt="The Precision Field: a bone-enamel instrument dial with brass rings, radial tick marks and a needle field arranged around a vermilion signal core."
                width={1320}
                height={1180}
                fetchPriority="high"
                decoding="async"
              />
            </picture>
            {live ? (
              <div className="atelier-canvas-wrap">
                <AtelierCanvas
                  active={inView}
                  playing={inView}
                  onReady={() => setReady(true)}
                  onFail={() => {
                    setFailed(true);
                    setReady(false);
                  }}
                />
              </div>
            ) : null}
            <div className="atelier-stage-scrim" aria-hidden="true" />
            <div className="atelier-stage-top">
              <span className="instrument-label">The Precision Field</span>
              <span className="atelier-live">
                <i aria-hidden="true" />
                {still ? "Still frame" : "Live field"}
              </span>
            </div>

            <div className="precision-phases-wrap" aria-hidden="true">
              <div className="precision-phases-head">
                <span>Storyboard</span>
                <span>20s loop</span>
              </div>
              <ol className="precision-phases">
                {PHASES.map((phase, index) => (
                  <li key={phase} data-phase={index}>
                    <span className="precision-phase-index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="precision-phase-name">{phase}</span>
                    <span className="precision-phase-bar" />
                  </li>
                ))}
              </ol>
            </div>

            <figcaption className="atelier-caption">
              <div className="brand-reveal" aria-hidden="true">
                <span className="brand-reveal-mark">
                  <BrandMark />
                </span>
                <span className="brand-reveal-words">
                  <b>QERIS</b>
                  <span>TECHNOLOGIES</span>
                </span>
              </div>
              <span className="atelier-hint">
                {still ? "Composed still" : "Move to shift the field"}
              </span>
            </figcaption>
            <span className="atelier-corner atelier-corner--tl" aria-hidden="true" />
            <span className="atelier-corner atelier-corner--br" aria-hidden="true" />
          </figure>
        </div>
      </div>

      <div className="container atelier-foot" aria-hidden="true">
        <span className="atelier-scroll-cue">
          <span>Scroll to explore</span>
          <i />
        </span>
        <span className="atelier-foot-note">Calibrate · Align · Vector · Flow · Resolve</span>
      </div>
    </section>
  );
}
