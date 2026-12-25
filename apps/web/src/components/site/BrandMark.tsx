import { brandParts, displayBrandName, isConfiguredBrand } from "@/lib/brand";

export { displayBrandName, isConfiguredBrand };

/**
 * Shared gradient definitions for the QERIS monogram. Rendered once in the
 * root layout so every inline mark can reference the same paint servers
 * without duplicate element ids.
 */
export function BrandDefs() {
  return (
    <svg className="brand-defs" aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        <linearGradient id="qeris-metal" x1="7" y1="4" x2="58" y2="61" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#DCC191" />
          <stop offset="0.24" stopColor="#B08A52" />
          <stop offset="0.46" stopColor="#8C6A3C" />
          <stop offset="0.68" stopColor="#4F8E82" />
          <stop offset="0.86" stopColor="#7E939D" />
          <stop offset="1" stopColor="#DCC191" />
        </linearGradient>
        <linearGradient id="qeris-champagne" x1="34" y1="32" x2="62" y2="61" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F1DDB8" />
          <stop offset="0.55" stopColor="#DCC191" />
          <stop offset="1" stopColor="#8C6A3C" />
        </linearGradient>
        <linearGradient id="qeris-shade" x1="10" y1="10" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3F423C" />
          <stop offset="1" stopColor="#141714" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface BrandMarkProps {
  className?: string;
  title?: string;
  variant?: "metal" | "mono";
}

/**
 * QERIS monogram — an architectural Q built from one continuous metallic band
 * with angled cuts at the aperture, a tapered Q tail that crosses the ring and
 * a brass inlay facet. Designed to remain legible from 16px to large format.
 */
export function BrandMark({
  className = "brand-mark",
  title,
  variant = "metal",
}: BrandMarkProps) {
  const mono = variant === "mono";
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        d="M45.34 10.52A25 25 0 1 0 54.49 22.45L45.67 27.88A15 15 0 1 1 37.81 17.63Z"
        fill={mono ? "currentColor" : "url(#qeris-metal)"}
      />
      {!mono ? (
        <path
          d="M39.42 15.2A17.2 17.2 0 0 0 17.1 19.4A16.1 16.1 0 0 1 39.42 15.2Z"
          fill="url(#qeris-shade)"
          opacity="0.55"
        />
      ) : null}
      <path
        d="M35.4 32.6L44.6 32.2L61 55.2L55.2 61.2L49 55.2Z"
        fill={mono ? "currentColor" : "url(#qeris-metal)"}
      />
      {!mono ? (
        <path
          d="M35.4 32.6L40.2 32.4L56.2 56.4L55.2 61.2L49 55.2Z"
          fill="url(#qeris-champagne)"
        />
      ) : null}
      <path
        d="M43.9 32.2L46.6 32.1L59.6 52.6L58.3 54.4Z"
        fill={mono ? "var(--qeris-cut, #0B0E0D)" : "#0B0E0D"}
        opacity={mono ? 1 : 0.82}
      />
      <path
        d="M8.17 22.57L10.54 18.48L12.9 19.84L10.54 23.94Z"
        fill={mono ? "currentColor" : "url(#qeris-champagne)"}
        opacity={mono ? 1 : 0.9}
      />
    </svg>
  );
}

/** Monogram plus tracked two-line wordmark for navigation, footers and documents. */
export function BrandLockup({
  companyName,
  className = "brand-lockup",
}: {
  companyName: string;
  className?: string;
}) {
  const { primary, secondary } = brandParts(companyName);
  return (
    <span className={className}>
      <span className="brand-lockup-mark" aria-hidden="true">
        <BrandMark />
      </span>
      <span className="brand-lockup-words">
        <span className="brand-lockup-primary">{primary}</span>
        {secondary ? <span className="brand-lockup-secondary">{secondary}</span> : null}
      </span>
    </span>
  );
}
