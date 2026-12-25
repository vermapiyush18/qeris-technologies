import { expect, type Page, type Response } from "@playwright/test";

export const API_ORIGIN = "http://localhost:8787";

export const CANONICAL_SERVICES = [
  { slug: "ai-machine-learning", name: "AI & Machine Learning", animationKey: "neural-network" },
  { slug: "web-development", name: "Website Development", animationKey: "digital-structure" },
  { slug: "mobile-app-development", name: "Mobile App Development", animationKey: "mobile-interface" },
  { slug: "custom-software-development", name: "Custom Software Development", animationKey: "system-modules" },
  { slug: "workflow-automation", name: "Workflow Automation", animationKey: "workflow-routing" },
  { slug: "ecommerce-development", name: "E-commerce Development", animationKey: "order-flow" },
  { slug: "data-analytics-bi", name: "Data Analytics & BI", animationKey: "data-insight" },
  { slug: "ui-ux-design", name: "UI/UX Design", animationKey: "layout-composition" },
  { slug: "branding-identity", name: "Branding & Identity", animationKey: "identity-formation" },
  { slug: "api-cloud-integration", name: "API & Cloud Integration", animationKey: "api-roundtrip" },
] as const;

export const PUBLIC_ROUTES = [
  { path: "/", heading: "Engineering the next dimension of digital." },
  { path: "/services", heading: "Services" },
  { path: "/work", heading: "Work" },
  { path: "/about", heading: "About" },
  { path: "/team", heading: "Team" },
  { path: "/insights", heading: "Insights" },
  { path: "/contact", heading: "Contact" },
  { path: "/privacy", heading: "Privacy Policy" },
  { path: "/terms", heading: "Terms of Use" },
] as const;

export function expectOk(response: Response | null, label: string): Response {
  expect(response, `${label} should return a response`).not.toBeNull();
  expect(response!.status(), `${label} status`).toBe(200);
  return response!;
}

/** Waits for bundled fonts and lazy images so layout and visual tests are stable. */
export async function settlePage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = Array.from(document.images);
    await Promise.all(
      images.map((image) =>
        image.complete
          ? Promise.resolve()
          : Promise.race([
              new Promise<void>((resolve) => {
                image.addEventListener("load", () => resolve(), { once: true });
                image.addEventListener("error", () => resolve(), { once: true });
              }),
              // Lazy images below the fold may never request until scrolled; never hang a snapshot.
              new Promise<void>((resolve) => setTimeout(resolve, 3000)),
            ]),
      ),
    );
  });
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
}
