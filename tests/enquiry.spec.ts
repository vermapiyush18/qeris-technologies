import { expect, test } from "@playwright/test";
import { uniqueEmail } from "./helpers";

test.describe("enquiry form end to end", () => {
  test("shows exactly eight labelled fields, validates before sending and stores an enquiry", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/contact?service=svc-workflow-automation");

    const form = page.getByRole("form", { name: "Project enquiry" });
    await expect(form).toBeVisible();
    await expect(form.locator(".form-field")).toHaveCount(8);
    await expect(form.locator(".honeypot")).toHaveAttribute("aria-hidden", "true");
    await expect(form.locator('input[name="website"]')).toHaveAttribute("tabindex", "-1");

    // The eight visible fields, in order, with accessible labels.
    const expectedLabels = [
      /Full name/,
      /Email/,
      /Country/,
      /Required service/,
      /Project description/,
      /Estimated budget/,
      /Reference links/,
      /Privacy consent/,
    ];
    for (const label of expectedLabels) {
      await expect(form.getByLabel(label)).toBeVisible();
    }
    await expect(form.locator("#field-serviceId")).toHaveValue("svc-workflow-automation");

    // Empty submit is rejected client-side and moves focus to the first error.
    await form.getByRole("button", { name: "Send enquiry" }).click();
    const errorSummary = form.locator(".form-error-summary");
    await expect(errorSummary).toBeVisible();
    await expect(errorSummary).toContainText("Fix the following fields before sending");
    // Seven required fields, minus the service preselected by the query parameter;
    // reference links are optional.
    await expect(errorSummary.locator("li")).toHaveCount(6);
    await expect(page.locator("#field-fullName")).toBeFocused();
    await expect(form.locator("#error-privacyConsent")).toContainText("Privacy consent is required");

    const email = uniqueEmail("e2e-enquiry");
    const payloads: Array<Record<string, unknown>> = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().endsWith("/api/v1/enquiries")) {
        try {
          payloads.push(request.postDataJSON() as Record<string, unknown>);
        } catch {
          // Ignore non-JSON bodies; the assertions below fail if the real payload is missing.
        }
      }
    });

    await form.locator("#field-fullName").fill("Asha Rao");
    await form.locator("#field-email").fill(email);
    await form.locator("#field-country").fill("India");
    await form.locator("#field-projectDescription").fill(
      "We need a workflow that routes incoming support requests to the right queue and records review decisions.",
    );
    await form.locator("#field-budgetRange").selectOption({ index: 2 });
    await form
      .locator("#field-referenceLinks")
      .fill("https://example.test/brief\nhttps://example.test/process-notes");
    await form.locator("#field-privacyConsent").check();
    // The error summary is silenced once every field validates.
    await expect(form.locator(".form-error-summary")).toHaveCount(0);
    await expect(form.locator(".field-error")).toHaveCount(0);

    // Minimum fill time is 2.5 s; the form has already been open longer, but wait
    // explicitly so the test is stable on a fast machine.
    await page.waitForTimeout(2600);
    await form.getByRole("button", { name: "Send enquiry" }).click();

    const success = page.locator(".success-panel");
    await expect(success).toBeVisible({ timeout: 20_000 });
    await expect(success.getByRole("heading", { name: "Enquiry received" })).toBeVisible();
    const reference = (await success.locator(".success-ref").textContent())?.trim() ?? "";
    expect(reference).toMatch(/^ENQ-\d{8}-[0-9A-F]{4}$/);
    await expect(success).toContainText(
      "Email confirmation is not configured on this site, so no confirmation email was sent.",
    );
    await expect(success).not.toContainText("A confirmation email was sent");

    expect(payloads).toHaveLength(1);
    expect(Object.keys(payloads[0]!).sort()).toEqual(
      [
        "budgetRange",
        "country",
        "email",
        "formStartedAt",
        "fullName",
        "privacyConsent",
        "projectDescription",
        "referenceLinks",
        "serviceId",
        "submissionKey",
        "website",
      ].sort(),
    );
    expect(payloads[0]).toMatchObject({
      fullName: "Asha Rao",
      email,
      country: "India",
      serviceId: "svc-workflow-automation",
      privacyConsent: true,
      website: "",
      referenceLinks: "https://example.test/brief\nhttps://example.test/process-notes",
    });

    // Stored enquiries are private: none of the public HTML or API exposes them.
    const home = await page.request.get("/");
    const homeText = await home.text();
    expect(homeText).not.toContain(email);
    expect(homeText).not.toContain(reference);
    const publicList = await page.request.get("http://localhost:8787/api/v1/enquiries");
    expect(publicList.status()).toBe(405);
    const publicListText = await publicList.text();
    expect(publicListText).not.toContain(email);
    expect(publicListText).not.toContain(reference);
    const adminAnonymous = await page.request.get("http://localhost:8787/api/v1/admin/enquiries");
    expect(adminAnonymous.status()).toBe(401);
    const adminText = await adminAnonymous.text();
    expect(adminText).not.toContain(email);
    expect(adminText).not.toContain(reference);

    await success.getByRole("button", { name: "Send another enquiry" }).click();
    await expect(form).toBeVisible();
    await expect(form.locator("#field-fullName")).toHaveValue("");
    await expect(form.locator("#field-privacyConsent")).not.toBeChecked();
  });

  test("rejects invalid reference links and short descriptions with clear messages", async ({
    page,
  }) => {
    await page.goto("/contact");
    const form = page.getByRole("form", { name: "Project enquiry" });
    await form.locator("#field-fullName").fill("Asha Rao");
    await form.locator("#field-email").fill("not-an-email");
    await form.locator("#field-country").fill("India");
    await form.locator("#field-serviceId").selectOption("svc-web-development");
    await form.locator("#field-projectDescription").fill("Too short");
    await form.locator("#field-budgetRange").selectOption({ index: 1 });
    await form.locator("#field-referenceLinks").fill("javascript:alert(1)");
    await form.locator("#field-privacyConsent").check();
    await form.getByRole("button", { name: "Send enquiry" }).click();

    await expect(form.locator("#error-email")).toContainText("Enter a valid email address.");
    await expect(form.locator("#error-projectDescription")).toContainText("at least 20 characters");
    await expect(form.locator("#error-referenceLinks")).toContainText("http:// or https://");
    await expect(page.locator("#field-email")).toBeFocused();
  });
});
