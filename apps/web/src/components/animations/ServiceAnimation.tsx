"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ANIMATION_SPECS, type AnimationKey } from "@company/shared";
import { webglAvailable } from "@/lib/webgl";

const ServiceSceneCanvas = dynamic(() => import("@/components/three/ServiceSceneCanvas"), {
  ssr: false,
  loading: () => null,
});

interface ServiceAnimationProps {
  animationKey: AnimationKey;
  className?: string;
  /** Hide the fallback title when the surrounding page already shows it. */
  compact?: boolean;
}

export function ServiceAnimation({
  animationKey,
  className,
  compact = false,
}: ServiceAnimationProps) {
  const spec = ANIMATION_SPECS[animationKey];
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setWebglOk(webglAvailable());
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setReady(false);
    setUserPaused(false);
  }, [animationKey]);

  // Lazy mount: observe the frame and only initialize WebGL near the viewport.
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "260px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const live = webglOk === true && nearViewport && !reducedMotion && !failed;

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  const statusNote = useMemo(() => {
    if (reducedMotion) return "Reduced motion is on — showing the still frame.";
    if (failed || webglOk === false) {
      return "Interactive scene unavailable — showing the still frame.";
    }
    if (userPaused) return "Animation paused.";
    return "";
  }, [failed, reducedMotion, userPaused, webglOk]);

  const togglePlayback = () => {
    if (!live) return;
    setUserPaused((value) => !value);
  };

  return (
    <figure className={`animation-stage${className ? ` ${className}` : ""}`}>
      <div className="animation-frame" ref={frameRef}>
        <img
          className="animation-poster"
          src={`/animations/${animationKey}.webp`}
          alt={spec.posterAlt}
          width={1200}
          height={750}
          loading="lazy"
          decoding="async"
        />
        {live ? (
          <ServiceSceneCanvas
            sceneKey={animationKey}
            active={nearViewport}
            playing={!userPaused}
            onReady={onReady}
            onFail={onFail}
          />
        ) : null}
      </div>
      <figcaption>
        <div className="animation-meta">
          <div>
            {!compact ? <div className="form-label">{spec.title}</div> : null}
            <p className="animation-summary">{spec.fallbackDescription}</p>
          </div>
          <div className="animation-controls">
            {live ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={togglePlayback}
                aria-pressed={userPaused}
              >
                {userPaused ? "Play animation" : "Pause animation"}
              </button>
            ) : null}
          </div>
        </div>
        <p className="animation-note" role="status" aria-live="polite">
          {statusNote || (live ? (ready ? spec.interactionHint : "Preparing the interactive scene…") : "Still frame shown on this device.")}
        </p>
      </figcaption>
    </figure>
  );
}
