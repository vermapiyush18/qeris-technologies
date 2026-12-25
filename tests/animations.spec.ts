import { expect, test } from "@playwright/test";
import { uniqueEmail } from "./helpers";

async function forceLive3d(page: import("@playwright/test").Page) {
  // Headless Chrome generally exposes SwiftShader (software WebGL), which the app
  // intentionally treats as a still-frame fallback. Force live scenes for the
  // Three.js interaction tests, matching the experience on hardware WebGL.
  await page.addInitScript(() => {
    (window as unknown as { __QERIS_FORCE_LIVE_3D__?: boolean }).__QERIS_FORCE_LIVE_3D__ = true;
  });
}

test.describe("service animations and fallbacks", () => {
  test("canvas scene loads near the viewport and can be paused and resumed", async ({ page }) => {
    await forceLive3d(page);
    await page.goto("/services/web-development");
    const stage = page.locator(".animation-stage");
    await stage.scrollIntoViewIfNeeded();
    const canvas = stage.locator(".animation-canvas");
    await expect(canvas).toHaveClass(/is-ready/, { timeout: 20_000 });
    const pause = stage.getByRole("button", { name: "Pause animation" });
    await expect(pause).toBeVisible();
    await pause.click();
    await expect(stage.getByRole("button", { name: "Play animation" })).toBeVisible();
    await expect(stage.locator(".animation-note")).toContainText("Animation paused.");
    await stage.getByRole("button", { name: "Play animation" }).click();
    await expect(stage.getByRole("button", { name: "Pause animation" })).toBeVisible();
    await expect(stage.locator(".animation-poster")).toBeVisible();
    await expect(stage.locator("figcaption")).not.toBeEmpty();
  });

  test("neural network page uses the isolated three renderer and exposes controls", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await forceLive3d(page);
    await page.goto("/services/ai-machine-learning");
    const stage = page.locator(".animation-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator(".animation-summary")).toBeVisible();
    await expect(stage.locator(".animation-poster")).toBeVisible();
    await expect(stage.locator(".animation-canvas.is-ready")).toHaveCount(1, { timeout: 25_000 });
    await expect(stage.getByRole("button", { name: "Pause animation" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("software WebGL renderers receive the still poster instead of a CPU-bound canvas", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        const context = (original as (...params: unknown[]) => unknown).call(this, type, ...args);
        if (!context || typeof type !== "string" || !type.toLowerCase().includes("webgl")) {
          return context;
        }
        return new Proxy(context as WebGLRenderingContext, {
          get(target, prop) {
            if (prop === "getExtension") {
              return (name: string) =>
                name === "WEBGL_debug_renderer_info"
                  ? { UNMASKED_RENDERER_WEBGL: 0x9246 }
                  : target.getExtension(name);
            }
            if (prop === "getParameter") {
              return (parameter: number) =>
                parameter === 0x9246
                  ? "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)"
                  : target.getParameter(parameter);
            }
            const value = Reflect.get(target, prop, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await page.goto("/");
    await expect(page.locator(".atelier-stage")).toHaveClass(/is-fallback/);
    await expect(page.locator(".atelier-hint")).toHaveText("Composed still");
    await expect(page.locator(".atelier-canvas")).toHaveCount(0);

    await page.goto("/services/ai-machine-learning");
    const stage = page.locator(".animation-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator(".animation-poster")).toBeVisible();
    await expect(stage.locator(".animation-note")).toContainText(
      "Interactive scene unavailable — showing the still frame.",
    );
    await expect(stage.locator(".animation-canvas")).toHaveCount(0);
  });

  test("no-WebGL browser falls back to the poster and explains the state", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (typeof type === "string" && type.toLowerCase().includes("webgl")) return null;
        return (original as (...params: unknown[]) => unknown).call(this, type, ...args);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await page.goto("/services/ai-machine-learning");
    const stage = page.locator(".animation-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator(".animation-poster")).toBeVisible();
    await expect(stage.locator(".animation-note")).toContainText(
      "Interactive scene unavailable — showing the still frame.",
    );
    await expect(stage.locator(".animation-canvas")).toHaveCount(0);
    await expect(stage.getByRole("button", { name: /Pause animation|Play animation/ })).toHaveCount(0);
  });

  test("reduced-motion preference keeps posters and suppresses live scenes", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/services/data-analytics-bi");
    const stage = page.locator(".animation-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator(".animation-poster")).toBeVisible();
    await expect(stage.locator(".animation-note")).toContainText(
      "Reduced motion is on — showing the still frame.",
    );
    await expect(stage.getByRole("button", { name: /Pause animation|Play animation/ })).toHaveCount(0);

    await page.goto("/services/ai-machine-learning");
    const neural = page.locator(".animation-stage");
    await neural.scrollIntoViewIfNeeded();
    await expect(neural.locator(".animation-poster")).toBeVisible();
    await expect(neural.locator(".animation-note")).toContainText(
      "Reduced motion is on — showing the still frame.",
    );
    await expect(neural.locator(".animation-canvas")).toHaveCount(0);
    await context.close();
  });
});
