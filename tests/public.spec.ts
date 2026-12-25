import { expect, test } from "@playwright/test";
import { CANONICAL_SERVICES, PUBLIC_ROUTES, expectOk } from "./helpers";

test.describe("public pages and navigation", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} renders with its heading and metadata`, async ({ page }) => {
      const response = await page.goto(route.path);
      expectOk(response, route.path);
      await expect(page.locator("main h1").first()).toHaveText(route.heading);
      await expect(page).toHaveTitle(/.+/);
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description?.trim().length ?? 0).toBeGreaterThan(20);
      await expect(page.locator("header.site-header")).toBeVisible();
      await expect(page.locator("footer.site-footer")).toBeVisible();
      await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#main-content");
    });
  }

  test("primary navigation reaches every top-level public page", async ({ page }) => {
    await page.goto("/");
    const desktopNav = page.locator('nav[aria-label="Primary"]');
    for (const [label, path] of [
      ["Capabilities", "/services"],
      ["Work", "/work"],
      ["About", "/about"],
      ["Insights", "/insights"],
      ["Contact", "/contact"],
    ] as const) {
      const link = desktopNav.getByRole("link", { name: label, exact: true });
      await expect(link).toBeVisible();
      expect(await link.getAttribute("href")).toBe(path);
    }
    await desktopNav.getByRole("link", { name: "Capabilities", exact: true }).click();
    await expect(page).toHaveURL(/\/services$/);
    await expect(page.locator("main h1")).toHaveText("Services");
  });

  test("services index lists all ten canonical services and each detail page works", async ({ page }) => {
    const response = await page.goto("/services");
    expectOk(response, "/services");
    const rows = page.locator(".service-index .service-row");
    await expect(rows).toHaveCount(10);
    const hrefs = await rows.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
    expect(hrefs).toEqual(CANONICAL_SERVICES.map((service) => `/services/${service.slug}`));

    for (const service of CANONICAL_SERVICES) {
      await page.goto(`/services/${service.slug}`);
      await expect(page.locator("main h1")).toHaveText(service.name);
      await expect(page.locator(".animation-stage")).toBeVisible();
      const poster = page.locator(".animation-stage .animation-poster");
      await expect(poster).toHaveAttribute("src", `/animations/${service.animationKey}.webp`);
      await expect(poster).toHaveAttribute("alt", /.{12,}/);
      await expect(page.locator(".animation-summary")).not.toBeEmpty();
      await expect(page.locator('a[href="/contact?service="]')).toHaveCount(0);
      const contactHref = await page.getByRole("link", { name: "Enquire about this service" }).getAttribute("href");
      expect(contactHref).toMatch(/^\/contact\?service=svc-/);
    }
  });

  test("work index shows the labelled internal demo and its case study discloses it", async ({ page }) => {
    await page.goto("/work");
    await expect(page.locator("main h1")).toHaveText("Work");
    await expect(page.getByText("Internal demo", { exact: false }).first()).toBeVisible();
    const card = page.locator(".work-card").filter({ hasText: "Internal demo: service animation study" });
    await expect(card).toHaveCount(1);
    await card.getByRole("link", { name: "Internal demo: service animation study" }).click();
    await expect(page).toHaveURL(/\/work\/internal-demo-animation-study$/);
    await expect(page.locator("main h1")).toHaveText("Internal demo: service animation study");
    await expect(page.locator(".demo-disclosure")).toContainText("Internal demo.");
    await expect(page.locator(".demo-disclosure")).toContainText("no client work");
    await expect(page.getByRole("heading", { name: "Services used" })).toBeVisible();
  });

  test("work filters search, type and clear state through the server", async ({ page }) => {
    await page.goto("/work");
    await page.getByLabel("Project type").selectOption("internal_demo");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/type=internal_demo/);
    await expect(page.locator(".work-card")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Clear filters" })).toBeVisible();

    await page.goto("/work?q=this-query-matches-nothing");
    await expect(page.getByRole("heading", { name: "No projects match these filters" })).toBeVisible();
    await page.locator(".empty-state").getByRole("link", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(page.locator(".work-card")).toHaveCount(1);
  });

  test("empty public sections communicate honest empty states", async ({ page }) => {
    await page.goto("/insights");
    await expect(page.getByRole("heading", { name: "No published articles yet" })).toBeVisible();

    await page.goto("/team");
    await expect(page.getByRole("heading", { name: "No team profiles published yet" })).toBeVisible();

    await page.goto("/insights/not-a-real-article");
    await expect(page.locator("main h1")).toHaveText("Page not found");

    await page.goto("/work/not-a-real-project");
    await expect(page.locator("main h1")).toHaveText("Page not found");

    await page.goto("/services/not-a-real-service");
    await expect(page.locator("main h1")).toHaveText("Page not found");
  });

  test("contact page hides unconfigured payments and direct contact details", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { name: "Project enquiry" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Direct payment details" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Direct contact" })).toHaveCount(0);
    await expect(page.locator(".contact-aside")).toContainText("Enquiry details are visible only to the site owner");
  });
});
