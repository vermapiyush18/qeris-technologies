import { expect, test } from "@playwright/test";

const firebaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
);

test.describe("auth and admin gate without Firebase configuration", () => {
  test.skip(
    firebaseConfigured,
    "Firebase public environment variables are set; unconfigured-state assertions do not apply.",
  );

  test("sign-in page explains that auth is not configured and allows public browsing", async ({
    page,
  }) => {
    const response = await page.goto("/sign-in?next=/admin");
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1")).toHaveText("Sign in");
    await expect(page.locator(".notice-info")).toContainText(
      "Sign-in is not configured yet. You can still browse the site and send an enquiry.",
    );
    await expect(page.locator('input[type="email"]')).toHaveCount(0);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await page.locator("main").getByRole("link", { name: "Send an enquiry" }).click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("account page is honest about the unconfigured state", async ({ page }) => {
    await page.goto("/account");
    await expect(page.locator("main h1")).toHaveText("Account");
    await expect(page.locator(".notice-info")).toContainText("Sign-in is not configured yet.");
    await expect(page.getByRole("link", { name: "Send an enquiry instead" })).toHaveAttribute(
      "href",
      "/contact",
    );
  });

  test("admin routes show the administration gate, not public chrome or private data", async ({
    page,
  }) => {
    for (const path of [
      "/admin",
      "/admin/enquiries",
      "/admin/settings",
      "/admin/audit",
      "/admin/projects/proj-internal-demo-001/preview",
      "/admin/insights/some-id/preview",
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator(".admin-gate")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Admin sign-in is not configured",
      );
      await expect(page.locator("header.site-header")).toHaveCount(0);
      await expect(page.locator("footer.site-footer")).toHaveCount(0);
      await expect(page.locator("nav.admin-nav")).toHaveCount(0);
      const text = await page.locator("body").innerText();
      expect(text).not.toContain("Enquiry inbox");
      expect(text).not.toContain("Audit log");
      expect(text).not.toContain("private.enquiryNotificationEmail");
      expect(text).not.toMatch(/@example\.(test|com)/);
    }
    await page.goto("/admin");
    await page.getByRole("link", { name: "Back to site" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("main h1")).toHaveText("Engineering the next dimension of digital.");
  });

  test("public navigation never links to the admin area", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
    await expect(page.locator("header.site-header")).not.toContainText("Admin");
  });
});
