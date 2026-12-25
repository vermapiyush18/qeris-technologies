/**
 * Lightweight WebGL capability check (no Three.js import, safe for the
 * initial bundle). Hardware-accelerated WebGL runs the live 3D scenes.
 * Software rasterisers such as SwiftShader or llvmpipe render the scenes at
 * only a few frames per second and block the main thread, so those devices
 * receive the composed still poster instead. Automated visual captures and
 * 3D tests can opt back in with `window.__QERIS_FORCE_LIVE_3D__ = true`.
 */

type ForceWindow = Window & { __QERIS_FORCE_LIVE_3D__?: boolean };

const FORCE_KEY = "__QERIS_FORCE_LIVE_3D__";

const SOFTWARE_RENDERER =
  /swiftshader|llvmpipe|softpipe|mesa offscreen|basic render|software rasterizer|software renderer/i;

let cached: boolean | null = null;

export function webglAvailable(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const forced = Boolean((window as ForceWindow)[FORCE_KEY]);
  if (!forced && cached !== null) return cached;
  try {
    const probe = document.createElement("canvas");
    const gl = (probe.getContext("webgl2") ||
      probe.getContext("webgl") ||
      probe.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) {
      if (!forced) cached = false;
      return false;
    }
    if (forced) return true;
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? "")
      : "";
    cached = !SOFTWARE_RENDERER.test(renderer);
    return cached;
  } catch {
    if (!forced) cached = false;
    return false;
  }
}
