import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EnquiryForm, validateEnquiryValues } from "@/components/forms/EnquiryForm";

const SERVICES = [
  { id: "svc-web-development", name: "Website Development" },
  { id: "svc-ai-machine-learning", name: "AI & Machine Learning" },
];

const VALID_VALUES = {
  fullName: "Asha Rao",
  email: "asha@example.test",
  country: "India",
  serviceId: "svc-web-development",
  projectDescription: "We need a marketing site with a clear enquiry workflow and an editing dashboard.",
  budgetRange: "₹50,000 – ₹1,50,000 / $600 – $1,800",
  referenceLinks: "https://example.test/brief",
  privacyConsent: true,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fillForm(container: HTMLElement) {
  const setValue = (name: string, value: string) => {
    const field = container.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      `[name="${name}"]`,
    );
    if (!field) throw new Error(`Missing field ${name}`);
    fireEvent.change(field, { target: { value } });
  };
  setValue("fullName", VALID_VALUES.fullName);
  setValue("email", VALID_VALUES.email);
  setValue("country", VALID_VALUES.country);
  setValue("serviceId", VALID_VALUES.serviceId);
  setValue("projectDescription", VALID_VALUES.projectDescription);
  setValue("budgetRange", VALID_VALUES.budgetRange);
  setValue("referenceLinks", VALID_VALUES.referenceLinks);
  const consent = container.querySelector<HTMLInputElement>('[name="privacyConsent"]');
  if (!consent) throw new Error("Missing consent checkbox");
  fireEvent.click(consent);
}

describe("validateEnquiryValues", () => {
  it("accepts a fully valid enquiry", () => {
    expect(validateEnquiryValues(VALID_VALUES)).toEqual({});
  });

  it("allows optional reference links to be empty", () => {
    expect(validateEnquiryValues({ ...VALID_VALUES, referenceLinks: "" })).toEqual({});
  });

  it("rejects unsafe, malformed and excessive reference links", () => {
    for (const link of [
      "javascript:alert(1)",
      "ftp://example.test/file",
      "https://user:pass@example.test",
      "not a url",
    ]) {
      expect(validateEnquiryValues({ ...VALID_VALUES, referenceLinks: link }).referenceLinks).toBeTruthy();
    }
    const tooMany = Array.from({ length: 6 }, (_, index) => `https://example.test/${index}`).join("\n");
    expect(validateEnquiryValues({ ...VALID_VALUES, referenceLinks: tooMany }).referenceLinks).toMatch(
      /at most 5 links/i,
    );
  });

  it("requires all mandatory fields and privacy consent", () => {
    const errors = validateEnquiryValues({
      fullName: "",
      email: "not-an-email",
      country: "",
      serviceId: "",
      projectDescription: "short",
      budgetRange: "",
      referenceLinks: "",
      privacyConsent: false,
    });
    expect(Object.keys(errors).sort()).toEqual(
      [
        "budgetRange",
        "country",
        "email",
        "fullName",
        "privacyConsent",
        "projectDescription",
        "serviceId",
      ].sort(),
    );
  });
});

describe("EnquiryForm", () => {
  it("renders exactly the eight visible fields with no login requirement", () => {
    const { container } = render(<EnquiryForm services={SERVICES} />);
    const form = screen.getByRole("form", { name: "Project enquiry" });
    const visibleControls = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "input, select, textarea",
      ),
    ).filter((element) => !element.closest(".honeypot") && element.type !== "hidden");

    expect(visibleControls).toHaveLength(8);
    expect(visibleControls.map((element) => element.getAttribute("name"))).toEqual([
      "fullName",
      "email",
      "country",
      "serviceId",
      "projectDescription",
      "budgetRange",
      "referenceLinks",
      "privacyConsent",
    ]);
    expect(within(form).queryByLabelText(/password/i)).toBeNull();

    // Honeypot exists for bots but is hidden from assistive technology and tab order.
    const honeypot = container.querySelector<HTMLInputElement>('.honeypot input[name="website"]');
    expect(honeypot).toBeTruthy();
    expect(honeypot?.closest(".honeypot")?.getAttribute("aria-hidden")).toBe("true");
    expect(honeypot?.tabIndex).toBe(-1);

    for (const label of [
      "Full name",
      "Email",
      "Country",
      "Required service",
      "Project description",
      "Estimated budget",
      "Reference links",
      "I consent to the processing of this enquiry",
    ]) {
      expect(screen.getByLabelText(new RegExp(label, "i"))).toBeTruthy();
    }
  });

  it("blocks submission and shows a linked error summary when required fields are empty", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<EnquiryForm services={SERVICES} />);

    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/Fix the following fields/i);
    const links = within(alert).getAllByRole("link");
    expect(links).toHaveLength(7);
    expect(links[0]?.getAttribute("href")).toBe("#field-fullName");
    expect(screen.getByText("Enter your full name.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits the exact payload, idempotency key and honeypot, then reports not-configured email truthfully", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          data: {
            referenceCode: "ENQ-20261223-AB12",
            createdAt: "2026-12-23T10:00:00.000Z",
            notifications: { admin: "not_configured", client: "not_configured" },
          },
        },
        201,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<EnquiryForm services={SERVICES} apiBaseUrl="https://api.example.test" />);

    fillForm(container);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.example.test/api/v1/enquiries");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    const payload = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/i);
    expect(payload).toMatchObject({
      fullName: VALID_VALUES.fullName,
      email: VALID_VALUES.email,
      country: VALID_VALUES.country,
      serviceId: VALID_VALUES.serviceId,
      projectDescription: VALID_VALUES.projectDescription,
      budgetRange: VALID_VALUES.budgetRange,
      referenceLinks: VALID_VALUES.referenceLinks,
      privacyConsent: true,
      website: "",
      submissionKey: headers["Idempotency-Key"],
    });
    expect(typeof payload.formStartedAt).toBe("number");
    expect(payload.turnstileToken).toBeUndefined();

    const success = await screen.findByRole("status");
    expect(success.textContent).toContain("Enquiry received");
    expect(success.textContent).toContain("ENQ-20261223-AB12");
    expect(success.textContent).toMatch(/Email confirmation is not configured/i);
    expect(success.textContent).toMatch(/so no confirmation email was sent/i);
    expect(success.textContent).not.toMatch(/A confirmation email was sent/i);
  });

  it("reports sent and failed confirmation delivery without overclaiming", async () => {
    const cases: Array<{ client: "sent" | "failed"; expected: RegExp }> = [
      { client: "sent", expected: /A confirmation email was sent to asha@example\.test/i },
      {
        client: "failed",
        expected: /Email delivery failed; the owner can retry from the admin dashboard/i,
      },
    ];
    for (const { client, expected } of cases) {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () =>
          jsonResponse(
            {
              data: {
                referenceCode: "ENQ-20261223-CD34",
                createdAt: "2026-12-23T10:00:00.000Z",
                notifications: { admin: client, client },
              },
            },
            201,
          ),
        ),
      );
      const { container, unmount } = render(<EnquiryForm services={SERVICES} />);
      fillForm(container);
      fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
      const success = await screen.findByRole("status");
      expect(success.textContent).toMatch(expected);
      unmount();
    }
  });

  it("maps server field errors back onto the form fields", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Check the highlighted fields.",
              details: {
                email: "This email domain is not accepted.",
                serviceId: "That service is no longer available.",
              },
              requestId: "req-1",
            },
          },
          400,
        ),
      ),
    );
    const { container } = render(<EnquiryForm services={SERVICES} />);
    fillForm(container);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    expect(await screen.findByText("This email domain is not accepted.")).toBeTruthy();
    expect(screen.getByText("That service is no longer available.")).toBeTruthy();
    const email = container.querySelector<HTMLInputElement>('[name="email"]');
    expect(email?.getAttribute("aria-invalid")).toBe("true");
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toMatch(/Check the highlighted fields/i);
  });

  it("shows a plain network error and keeps the entered values", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const { container } = render(<EnquiryForm services={SERVICES} />);
    fillForm(container);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    expect(
      await screen.findByText(/The server could not be reached\. Check your connection and try again\./i),
    ).toBeTruthy();
    expect(container.querySelector<HTMLInputElement>('[name="fullName"]')?.value).toBe(
      VALID_VALUES.fullName,
    );
  });

  it("shows the specific duplicate and rate-limit messages returned by the API", async () => {
    const duplicate = vi.fn(async () =>
      jsonResponse(
        {
          error: {
            code: "DUPLICATE_ENQUIRY",
            message: "Duplicate",
            requestId: "req-dup",
          },
        },
        409,
      ),
    );
    vi.stubGlobal("fetch", duplicate);
    const first = render(<EnquiryForm services={SERVICES} />);
    fillForm(first.container);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(
      await screen.findByText(/A similar enquiry was sent in the last few minutes/i),
    ).toBeTruthy();
    first.unmount();

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "SPAM_SUSPECTED",
              message: "Spam",
              requestId: "req-spam",
            },
          },
          400,
        ),
      ),
    );
    const second = render(<EnquiryForm services={SERVICES} />);
    fillForm(second.container);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(await screen.findByText(/The form was submitted too quickly/i)).toBeTruthy();
  });

  it("honours a valid preselected service id", () => {
    render(<EnquiryForm services={SERVICES} initialServiceId="svc-ai-machine-learning" />);
    const select = document.querySelector<HTMLSelectElement>('[name="serviceId"]');
    expect(select?.value).toBe("svc-ai-machine-learning");
  });
});
