import { expect, test, type Page } from "@playwright/test";
import { settlePage } from "./helpers";

async function prepare(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await expect(page.locator("main h1").first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    root.style.scrollBehavior = previousBehavior;
  });
  await settlePage(page);
}

test.describe("@visual visual snapshots", () => {
  test("home desktop viewport (permanent precision-in-motion folio theme)", async ({ page }) => {
    await prepare(page, "/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page).toHaveScreenshot("home-desktop.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("home desktop full page", async ({ page }) => {
    await prepare(page, "/");
    await expect(page).toHaveScreenshot("home-desktop-full.png", {
      fullPage: true,
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("services index desktop", async ({ page }) => {
    await prepare(page, "/services");
    await expect(page).toHaveScreenshot("services-desktop.png", {
      fullPage: true,
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("service detail desktop viewport", async ({ page }) => {
    await prepare(page, "/services/data-analytics-bi");
    await expect(page).toHaveScreenshot("service-detail-desktop.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("work index desktop viewport", async ({ page }) => {
    await prepare(page, "/work");
    await expect(page).toHaveScreenshot("work-desktop.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("about desktop viewport", async ({ page }) => {
    await prepare(page, "/about");
    await expect(page).toHaveScreenshot("about-desktop.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("contact page desktop", async ({ page }) => {
    await prepare(page, "/contact");
    await expect(page).toHaveScreenshot("contact-desktop.png", {
      fullPage: true,
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("admin gate and sign-in desktop viewports", async ({ page }) => {
    await prepare(page, "/admin");
    await expect(page).toHaveScreenshot("admin-gate-desktop.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
    await prepare(page, "/sign-in");
    await expect(page).toHaveScreenshot("sign-in-unconfigured-desktop.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });

  test("mobile home and navigation drawer", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await prepare(page, "/");
    await expect(page).toHaveScreenshot("home-mobile.png", {
      fullPage: true,
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toBeVisible();
    await expect(page).toHaveScreenshot("mobile-navigation.png", {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.02,
    });
  });
});
