"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ANIMATION_SPECS, isAnimationKey, type ServiceSummary } from "@company/shared";
import { webglAvailable } from "@/lib/webgl";

const ServiceSceneCanvas = dynamic(() => import("@/components/three/ServiceSceneCanvas"), {
  ssr: false,
  loading: () => null,
});

const SCENE_TINTS: Record<string, string> = {
  "neural-network": "#82BFB0",
  "digital-structure": "#DCC191",
  "mobile-interface": "#A7BCC4",
  "system-modules": "#DCC191",
  "workflow-routing": "#82BFB0",
  "order-flow": "#F2885C",
  "data-insight": "#82BFB0",
  "layout-composition": "#B7C9D1",
  "identity-formation": "#F2885C",
  "api-roundtrip": "#82BFB0",
};

interface ServiceExplorerProps {
  services: ServiceSummary[];
  headingLevel?: 2 | 3;
  className?: string;
}

export function ServiceExplorer({ services, headingLevel = 2, className }: ServiceExplorerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [nearViewport, setNearViewport] = useState(false);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hoverTimer = useRef<number | null>(null);
  const Heading = headingLevel === 2 ? "h2" : "h3";

  const active = services[activeIndex] ?? services[0];
  const activeKey = active && isAnimationKey(active.animationKey) ? active.animationKey : null;
  const spec = activeKey ? ANIMATION_SPECS[activeKey] : null;

  useEffect(() => {
    setWebglOk(webglAvailable());
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 1.4) {
          setNearViewport(true);
        }
      },
      { rootMargin: "320px 0px", threshold: 0.02 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const activeFailed = Boolean(activeKey && failedKeys[activeKey]);
  const showCanvas =
    activeKey !== null &&
    spec !== null &&
    webglOk === true &&
    nearViewport &&
    !reducedMotion &&
    !activeFailed;

  const onReady = useCallback(() => {
    if (activeKey) setReadyKey(activeKey);
  }, [activeKey]);

  const onFail = useCallback(() => {
    if (activeKey) setFailedKeys((current) => ({ ...current, [activeKey]: true }));
  }, [activeKey]);

  useEffect(
    () => () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    },
    [],
  );

  const selectIndex = useCallback((index: number, delay = 0) => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    const apply = () => setActiveIndex(index);
    if (delay > 0) {
      hoverTimer.current = window.setTimeout(apply, delay);
    } else {
      apply();
    }
  }, []);

  const stageNote = useMemo(() => {
    if (reducedMotion) return "Reduced motion is on — showing the still frame.";
    if (activeFailed || webglOk === false) {
      return "Interactive scene unavailable — showing the still frame.";
    }
    if (showCanvas && readyKey === activeKey) return spec?.interactionHint ?? "";
    if (showCanvas) return "Preparing the interactive scene…";
    return "Still frame shown on this device.";
  }, [activeFailed, activeKey, readyKey, reducedMotion, showCanvas, spec, webglOk]);

  if (!active || !activeKey || !spec) {
    return (
      <div className="empty-state">
        <h2 className="section-title-sm">Capabilities are being updated</h2>
        <p className="muted">
          No capabilities are published right now. Send an enquiry and we will describe
          what is available.
        </p>
        <Link href="/contact" className="text-link">
          Send an enquiry
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`explorer${className ? ` ${className}` : ""}`}
      data-world={activeKey}
      data-active-index={activeIndex}
      style={{ "--scene-tint": SCENE_TINTS[activeKey] ?? "#DCC191" } as CSSProperties}
    >
      <div className="explorer-stage-col">
        <div className="explorer-stage-sticky" ref={stageRef}>
          <figure className="explorer-stage">
            <div className="explorer-frame">
              <img
                key={`poster-${activeKey}`}
                className="explorer-poster"
                src={`/animations/${activeKey}.webp`}
                alt={spec.posterAlt}
                width={1200}
                height={750}
                loading="lazy"
                decoding="async"
              />
              {showCanvas ? (
                <ServiceSceneCanvas
                  key={activeKey}
                  sceneKey={activeKey}
                  className="explorer-canvas"
                  active={inView}
                  playing={!reducedMotion}
                  onReady={onReady}
                  onFail={onFail}
                />
              ) : null}
              <span className="explorer-frame-index" aria-hidden="true">
                {activeIndex >= 0 ? String(activeIndex + 1).padStart(2, "0") : "01"}
              </span>
              <span className="explorer-frame-line" aria-hidden="true" />
            </div>
            <figcaption className="explorer-caption">
              <div className="explorer-caption-head">
                <span className="instrument-label">{spec.title}</span>
                <span className="explorer-caption-count">
                  {String(activeIndex + 1).padStart(2, "0")} / {String(services.length).padStart(2, "0")}
                </span>
              </div>
              <p className="explorer-caption-text">{spec.fallbackDescription}</p>
              <p className="animation-note" role="status">
                {stageNote}
              </p>
            </figcaption>
          </figure>
        </div>
      </div>

      <div className="explorer-list-col">
        <div className="service-index">
          <div className="service-index-head" aria-hidden="true">
            <span>Capability index</span>
            <span>{String(services.length).padStart(2, "0")} disciplines · one connected practice</span>
          </div>
          {services.map((service, index) => {
            const key = isAnimationKey(service.animationKey) ? service.animationKey : null;
            const activeRow = index === activeIndex;
            return (
              <Link
                key={service.id}
                href={`/services/${service.slug}`}
                className={`service-row${activeRow ? " is-active" : ""}`}
                data-world={key ?? undefined}
                onMouseEnter={() => selectIndex(index, 130)}
                onFocus={() => selectIndex(index)}
                onClick={() => selectIndex(index)}
              >
                <span className="service-row-index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="service-row-poster" aria-hidden="true">
                  {key ? (
                    <img
                      src={`/animations/${key}.webp`}
                      alt=""
                      loading="lazy"
                      width={240}
                      height={150}
                    />
                  ) : null}
                </span>
                <span className="service-row-copy">
                  <Heading className="service-row-name">{service.name}</Heading>
                  <span className="service-row-tagline">{service.tagline || service.summary}</span>
                  {key ? <span className="service-row-scene">{ANIMATION_SPECS[key].title}</span> : null}
                </span>
                <span className="service-row-action" aria-hidden="true">
                  <span>View capability</span>
                  <svg viewBox="0 0 16 16" fill="none" className="service-row-arrow">
                    <path d="M2 8H13M9 4L13 8L9 12" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
