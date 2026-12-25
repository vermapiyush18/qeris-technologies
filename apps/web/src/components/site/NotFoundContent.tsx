import Link from "next/link";
import { BrandMark } from "@/components/site/BrandMark";

export function NotFoundContent() {
  return (
    <div className="not-found">
      <div className="container not-found-inner">
        <div className="not-found-orbit" aria-hidden="true">
          <span className="not-found-code">404</span>
          <BrandMark className="not-found-sigil" />
        </div>
        <div className="not-found-copy">
          <span className="instrument-label instrument-label--cyan">
            Signal lost · Route unavailable
          </span>
          <h1 className="not-found-title">Page not found</h1>
          <p className="not-found-lede">
            The page or item you requested does not exist, or it is not published.
            Check the address, or continue through one of the routes below.
          </p>
          <div className="not-found-actions">
            <Link href="/" className="btn btn-primary">
              Home
            </Link>
            <Link href="/services" className="btn btn-secondary">
              Services
            </Link>
            <Link href="/contact" className="btn btn-secondary">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
