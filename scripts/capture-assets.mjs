#!/usr/bin/env node
/**
 * Captures real renderings of the live Three.js scenes and turns them into the
 * production poster assets (WebP) plus the Open Graph image.
 *
 * Requires the local site at BASE_URL (default http://localhost:3000) with the
 * local Worker running, and Google Chrome available on PATH. Uses software
 * WebGL in headless Chrome so the capture works without a GPU.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = process.env.BASE_URL || "http://localhost:3000";
const tmpDir = "/tmp/opencode/qeris-capture";
const publicDir = resolve(root, "apps/web/public");
const animationsDir = resolve(publicDir, "animations");
const heroDir = resolve(publicDir, "hero");

mkdirSync(tmpDir, { recursive: true });
mkdirSync(animationsDir, { recursive: true });
mkdirSync(heroDir, { recursive: true });

const SCENES = [
  ["neural-network", "/services/ai-machine-learning"],
  ["digital-structure", "/services/web-development"],
  ["mobile-interface", "/services/mobile-app-development"],
  ["system-modules", "/services/custom-software-development"],
  ["workflow-routing", "/services/workflow-automation"],
  ["order-flow", "/services/ecommerce-development"],
  ["data-insight", "/services/data-analytics-bi"],
  ["layout-composition", "/services/ui-ux-design"],
  ["identity-formation", "/services/branding-identity"],
  ["api-roundtrip", "/services/api-cloud-integration"],
];

function convert(input, output, geometry, quality = 84) {
  const result = spawnSync(
    "convert",
    [
      input,
      "-resize",
      `${geometry}^`,
      "-gravity",
      "center",
      "-extent",
      geometry,
      "-strip",
      "-quality",
      String(quality),
      output,
    ],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`ImageMagick convert failed for ${output}: ${result.stderr}`);
  }
}

function convertPlain(input, output, quality = 84) {
  const result = spawnSync(
    "convert",
    [input, "-strip", "-quality", String(quality), output],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`ImageMagick convert failed for ${output}: ${result.stderr}`);
  }
}

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--hide-scrollbars",
  ],
});

try {
  // ---- Ten service scenes -------------------------------------------------
  const sceneContext = await browser.newContext({
    viewport: { width: 1600, height: 1100 },
    deviceScaleFactor: 2,
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  // Software WebGL is used on purpose here to render the live scenes without a GPU.
  await sceneContext.addInitScript(() => {
    window.__QERIS_FORCE_LIVE_3D__ = true;
  });
  for (const [key, path] of SCENES) {
    const page = await sceneContext.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle", timeout: 90_000 });
    const stage = page.locator(".animation-stage");
    await stage.scrollIntoViewIfNeeded();
    const canvas = stage.locator(".animation-canvas");
    await canvas.waitFor({ state: "attached", timeout: 30_000 });
    await page.waitForFunction(
      () => Boolean(document.querySelector(".animation-stage .animation-canvas.is-ready")),
      undefined,
      { timeout: 35_000 },
    );
    await page.waitForTimeout(2400);
    await page.addStyleTag({
      content: "header, .site-header, nextjs-portal, .animation-stage figcaption { visibility: hidden !important; }",
    });
    const png = `${tmpDir}/${key}.png`;
    await canvas.screenshot({ path: png });
    convert(png, `${animationsDir}/${key}.webp`, "1200x750", 84);
    const size = await canvas.evaluate((el) => ({
      css: [el.clientWidth, el.clientHeight],
      bitmap: [el.width, el.height],
    }));
    console.log(`scene ${key}: ${size.bitmap.join("x")} bitmap / ${size.css.join("x")} css, errors=${errors.length}`);
    await page.close();
  }
  await sceneContext.close();

  // ---- Desktop hero still ------------------------------------------------
  const heroContext = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 2,
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await heroContext.addInitScript(() => {
    window.__QERIS_FORCE_LIVE_3D__ = true;
  });
  const heroPage = await heroContext.newPage();
  await heroPage.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 90_000 });
  await heroPage.locator(".atelier-canvas").waitFor({ state: "attached", timeout: 30_000 });
  await heroPage.waitForTimeout(4600);
  await heroPage.addStyleTag({
    content:
      "header, .site-header, nextjs-portal, .atelier-copy, .atelier-stage-top, .atelier-caption, .atelier-corner, .atelier-stage-scrim, .precision-phases-wrap, .atelier-foot, .atelier-backdrop { visibility: hidden !important; }",
  });
  const heroCanvas = heroPage.locator(".atelier-canvas");
  const heroPng = `${tmpDir}/hero-desktop.png`;
  await heroCanvas.screenshot({ path: heroPng });
  convert(heroPng, `${heroDir}/atelier-poster.webp`, "1320x1180", 84);
  console.log("hero desktop captured");
  await heroContext.close();

  // ---- Mobile hero still -------------------------------------------------
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    colorScheme: "dark",
    reducedMotion: "no-preference",
    isMobile: true,
    hasTouch: true,
  });
  await mobileContext.addInitScript(() => {
    window.__QERIS_FORCE_LIVE_3D__ = true;
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 90_000 });
  await mobilePage.locator(".atelier-canvas").waitFor({ state: "attached", timeout: 30_000 });
  await mobilePage.waitForTimeout(4600);
  await mobilePage.addStyleTag({
    content:
      "header, .site-header, nextjs-portal, .atelier-copy, .atelier-stage-top, .atelier-caption, .atelier-corner, .atelier-stage-scrim, .precision-phases-wrap, .atelier-foot, .atelier-backdrop { visibility: hidden !important; }",
  });
  const mobilePng = `${tmpDir}/hero-mobile.png`;
  await mobilePage.locator(".atelier-canvas").screenshot({ path: mobilePng });
  convert(mobilePng, `${heroDir}/atelier-mobile-poster.webp`, "900x760", 84);
  console.log("hero mobile captured");
  await mobileContext.close();

  // ---- Open Graph image (1200x630) --------------------------------------
  const logoSvg = readFileSync(resolve(root, "brand/qeris-logo-primary.svg"), "utf8");
  const fontSerif = readFileSync(resolve(publicDir, "fonts/InstrumentSerif-Regular.woff2")).toString("base64");
  const fontSerifItalic = readFileSync(resolve(publicDir, "fonts/InstrumentSerif-Italic.woff2")).toString("base64");
  const fontManrope = readFileSync(resolve(publicDir, "fonts/manrope-latin-var.woff2")).toString("base64");
  const fontMono = readFileSync(resolve(publicDir, "fonts/jetbrains-mono-latin-var.woff2")).toString("base64");
  const heroPoster = readFileSync(resolve(heroDir, "atelier-poster.webp")).toString("base64");
  const ogHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: "Instrument Serif"; src: url(data:font/woff2;base64,${fontSerif}) format("woff2"); font-weight: 400; font-style: normal; }
  @font-face { font-family: "Instrument Serif"; src: url(data:font/woff2;base64,${fontSerifItalic}) format("woff2"); font-weight: 400; font-style: italic; }
  @font-face { font-family: "Manrope"; src: url(data:font/woff2;base64,${fontManrope}) format("woff2"); font-weight: 200 800; }
  @font-face { font-family: "JetBrains Mono"; src: url(data:font/woff2;base64,${fontMono}) format("woff2"); font-weight: 400 600; }
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    position: relative;
    background:
      radial-gradient(ellipse 46% 62% at 88% 16%, rgba(176,138,82,.2), transparent 64%),
      radial-gradient(ellipse 36% 48% at 6% 96%, rgba(46,128,113,.12), transparent 68%),
      #F2EEE4;
    color: #141714;
    font-family: "Manrope", sans-serif;
  }
  .grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(20,23,20,.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(20,23,20,.055) 1px, transparent 1px);
    background-size: 72px 72px;
    mask-image: radial-gradient(ellipse 90% 90% at 50% 50%, black, transparent 92%);
  }
  .reg {
    position: absolute; left: 56px; right: 56px; top: 40px;
    display: flex; justify-content: space-between;
    font-family: "JetBrains Mono", monospace; font-size: 10.5px; font-weight: 500;
    letter-spacing: .2em; text-transform: uppercase; color: #5E5C53;
  }
  .reg .hot { color: #B23A16; }
  .rule { position: absolute; left: 56px; right: 56px; top: 76px; height: 1px; background: rgba(20,23,20,.18); }
  .copy { position: absolute; left: 56px; top: 106px; width: 620px; }
  .logo { width: 238px; height: auto; display: block; }
  .eyebrow {
    margin-top: 34px; display: flex; align-items: center; gap: 12px;
    font-family: "JetBrains Mono", monospace; font-size: 11px; font-weight: 500;
    letter-spacing: .2em; text-transform: uppercase; color: #3F423C;
  }
  .eyebrow::before { content: ""; width: 26px; height: 1px; background: #B23A16; }
  h1 {
    margin: 16px 0 0; font-family: "Instrument Serif", serif; font-weight: 400;
    font-size: 74px; line-height: .92; letter-spacing: -.022em; color: #141714;
  }
  h1 em { font-style: italic; color: #B23A16; }
  p {
    margin: 18px 0 0; max-width: 448px; font-size: 17.5px; font-weight: 450;
    line-height: 1.56; color: #3F423C;
  }
  .foot {
    position: absolute; left: 56px; bottom: 38px; display: flex; align-items: center; gap: 12px;
    font-family: "JetBrains Mono", monospace; font-size: 10px; font-weight: 500;
    letter-spacing: .18em; text-transform: uppercase; color: #5E5C53;
  }
  .foot i { width: 26px; height: 1px; background: #B23A16; }
  .stage {
    position: absolute; right: 56px; top: 104px; width: 440px; height: 456px;
    border: 1px solid rgba(20,23,20,.34); border-radius: 2px; overflow: hidden;
    background: #0B0E0D;
    box-shadow: 0 34px 70px -40px rgba(11,14,13,.55);
  }
  .stage img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .stage::after {
    content: ""; position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(7,9,8,.42), transparent 24%, transparent 64%, rgba(7,9,8,.8));
  }
  .stage-top, .stage-tag {
    position: absolute; z-index: 2; left: 18px; right: 18px; display: flex; justify-content: space-between;
    font-family: "JetBrains Mono", monospace; font-size: 9.5px; font-weight: 500;
    letter-spacing: .16em; text-transform: uppercase; color: #F2EEE4;
  }
  .stage-top { top: 16px; }
  .stage-tag { bottom: 16px; }
  .stage-tag span:last-child { color: #DCC191; }
  .corner { position: absolute; z-index: 2; width: 16px; height: 16px; border-color: #DCC191; border-style: solid; }
  .corner.tl { top: 10px; left: 10px; border-width: 1px 0 0 1px; }
  .corner.br { right: 10px; bottom: 10px; border-width: 0 1px 1px 0; border-color: #82BFB0; }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="reg"><span>01 · Instrument / Field</span><span class="hot">Precision in motion</span><span>QERIS · P/M</span></div>
  <div class="rule"></div>
  <div class="copy">
    ${logoSvg}
    <div class="eyebrow">Qeris Technologies</div>
    <h1>Engineering the <em>next dimension</em> of digital.</h1>
    <p>We design and build intelligent digital experiences, products and technology that move businesses forward.</p>
  </div>
  <div class="foot"><i></i><span>Calibrate · Align · Vector · Flow · Resolve</span></div>
  <div class="stage">
    <img src="data:image/webp;base64,${heroPoster}" alt="" />
    <span class="corner tl"></span><span class="corner br"></span>
    <div class="stage-top"><span>The Precision Field</span><span>Still frame</span></div>
    <div class="stage-tag"><span>QERIS · 01</span><span>Composed still</span></div>
  </div>
</body>
</html>`;
  writeFileSync(`${tmpDir}/og.html`, ogHtml);
  const ogContext = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    colorScheme: "light",
  });
  const ogPage = await ogContext.newPage();
  await ogPage.goto(`file://${tmpDir}/og.html`, { waitUntil: "load" });
  await ogPage.evaluate(() => document.fonts.ready);
  await ogPage.waitForTimeout(400);
  const ogPng = `${tmpDir}/og.png`;
  await ogPage.screenshot({ path: ogPng });
  convertPlain(ogPng, resolve(publicDir, "og-image.png"), 88);
  console.log("og image captured");
  await ogContext.close();
} finally {
  await browser.close();
}

// Keep the temporary PNGs out of the repository; only optimised outputs ship.
if (existsSync(tmpDir)) {
  // Leave captures for optional inspection in /tmp rather than deleting immediately.
  console.log(`raw captures kept in ${tmpDir}`);
}
