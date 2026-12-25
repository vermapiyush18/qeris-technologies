import { expect, test } from "@playwright/test";

test.describe("responsive layout and mobile navigation", () => {
  test("mobile drawer opens accessibly, traps focus, closes on Escape and navigates", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const openButton = page.getByRole("button", { name: "Open navigation" });
    await expect(openButton).toBeVisible();
    await expect(page.locator('nav[aria-label="Primary"]')).toBeHidden();

    await openButton.click();
    const dialog = page.getByRole("dialog", { name: "Site navigation" });
    await expect(dialog).toBeVisible();
    const closeButton = dialog.getByRole("button", { name: "Close navigation" });
    await expect(closeButton).toBeFocused();
    for (const label of ["Home", "Capabilities", "Work", "About", "Insights", "Contact", "Team"]) {
      await expect(dialog.locator("nav").getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole("link", { name: "Start a Project" })).toBeVisible();

    // Focus stays inside the dialog: tabbing past the last item wraps to the first.
    await dialog.getByRole("link", { name: "Sign in" }).focus();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: /QERIS TECHNOLOGIES — home/ })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("link", { name: "Sign in" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(openButton).toBeFocused();

    await openButton.click();
    await dialog.getByRole("link", { name: "Capabilities", exact: true }).click();
    await expect(page).toHaveURL(/\/services$/);
    await expect(page.locator("main h1")).toHaveText("Services");
    await expect(page.getByRole("dialog", { name: "Site navigation" })).toHaveCount(0);
  });

  test("single permanent light theme with no toggle or stored preference", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => {
      try {
        localStorage.setItem("afterimage-theme", "dark");
      } catch {
        // Storage is optional in the test browser.
      }
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: /Switch to (dark|light) theme/ }),
    ).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("afterimage-theme"))).toBe("dark");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: /Switch to (dark|light) theme/ }),
    ).toHaveCount(0);
  });

  test("mobile pages do not overflow horizontally", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of [
      "/",
      "/services",
      "/services/ai-machine-learning",
      "/work",
      "/work/internal-demo-animation-study",
      "/about",
      "/team",
      "/insights",
      "/contact",
      "/sign-in",
      "/admin",
      "/privacy",
      "/terms",
      "/page-that-does-not-exist",
    ]) {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();
      const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        return {
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
          bodyScrollWidth: document.body.scrollWidth,
        };
      });
      expect(overflow.scrollWidth, `${path} document overflow`).toBeLessThanOrEqual(
        overflow.clientWidth + 1,
      );
      expect(overflow.bodyScrollWidth, `${path} body overflow`).toBeLessThanOrEqual(
        overflow.clientWidth + 1,
      );
    }
  });

  test("tablet and desktop breakpoints keep navigation and content within the viewport", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 820, height: 1180 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/services/workflow-automation");
      await expect(page.locator("main h1")).toBeVisible();
      if (viewport.width < 1060) {
        await expect(page.getByRole("button", { name: "Open navigation" })).toBeVisible();
        await expect(page.locator('nav[aria-label="Primary"]')).toBeHidden();
      } else {
        await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible();
        await expect(page.getByRole("button", { name: "Open navigation" })).toBeHidden();
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `width ${viewport.width}`).toBeLessThanOrEqual(1);
    }
  });

  test("skip link is the first keyboard stop and moves focus into main content", async ({
    page,
  }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.locator("a.skip-link");
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    await expect(page.locator("#main-content")).toBeFocused();
  });
});
