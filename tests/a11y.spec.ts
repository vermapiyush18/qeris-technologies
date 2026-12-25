import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function analyze(page: Page) {
  return new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
}

function describeViolations(violations: Awaited<ReturnType<typeof analyze>>["violations"]): string {
  return violations
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help}\n${violation.nodes
          .slice(0, 4)
          .map((node) => `  ${node.target.join(" ")} :: ${node.failureSummary ?? ""}`)
          .join("\n")}`,
    )
    .join("\n");
}

test.describe("@a11y accessibility checks", () => {
  const pages = [
    { path: "/", name: "home" },
    { path: "/services", name: "services index" },
    { path: "/services/web-development", name: "service detail" },
    { path: "/work", name: "work index" },
    { path: "/work/internal-demo-animation-study", name: "project detail" },
    { path: "/about", name: "about" },
    { path: "/team", name: "team" },
    { path: "/insights", name: "insights" },
    { path: "/contact", name: "contact" },
    { path: "/privacy", name: "privacy policy" },
    { path: "/terms", name: "terms" },
    { path: "/sign-in", name: "sign-in" },
    { path: "/admin", name: "admin gate" },
    { path: "/page-that-does-not-exist", name: "404" },
  ];

  for (const item of pages) {
    test(`${item.name} has no serious or critical axe violations`, async ({ page }) => {
      await page.goto(item.path);
      await expect(page.locator("main")).toBeVisible();
      const results = await analyze(page);
      const serious = results.violations.filter(
        (violation) => violation.impact === "serious" || violation.impact === "critical",
      );
      expect(serious, describeViolations(serious)).toEqual([]);
    });
  }

  test("contact form validation errors are announced and associated with fields", async ({
    page,
  }) => {
    await page.goto("/contact");
    const form = page.getByRole("form", { name: "Project enquiry" });
    await form.getByRole("button", { name: "Send enquiry" }).click();
    const alert = form.locator('[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(page.locator("#field-fullName")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#field-fullName")).toHaveAttribute(
      "aria-describedby",
      "error-fullName",
    );
    await expect(page.locator("#error-fullName")).toContainText("Enter your full name.");
    const results = await analyze(page);
    const serious = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    expect(serious, describeViolations(serious)).toEqual([]);
  });
});
