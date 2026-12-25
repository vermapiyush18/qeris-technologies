import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

const globalWithAct = globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean };
if (globalWithAct.IS_REACT_ACT_ENVIRONMENT === undefined) {
  globalWithAct.IS_REACT_ACT_ENVIRONMENT = true;
}

if (typeof window !== "undefined" && typeof window.requestAnimationFrame !== "function") {
  window.requestAnimationFrame = ((callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(Date.now()), 0)) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = ((handle: number) =>
    window.clearTimeout(handle)) as typeof window.cancelAnimationFrame;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
