import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  brassMaterial,
  canvasTexture,
  enamelMaterial,
  frostedMaterial,
  glassMaterial,
  iridescentMaterial,
  plateGeometry,
  signalMaterial,
} from "../scene-kit";
import {
  seg,
  setupStage,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

function gridSheetTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 680, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const pad = 56;
    ctx.strokeStyle = "rgba(242,238,228,0.32)";
    ctx.lineWidth = 1;
    // Outer margin box
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    // 12-column grid
    const innerW = w - pad * 2;
    const cols = 12;
    const colW = innerW / cols;
    for (let i = 0; i <= cols; i += 1) {
      const x = pad + i * colW;
      ctx.globalAlpha = i % 4 === 0 ? 0.7 : 0.25;
      ctx.beginPath();
      ctx.moveTo(x, pad);
      ctx.lineTo(x, h - pad);
      ctx.stroke();
    }

    // Baseline grid
    const rows = 9;
    const rowH = (h - pad * 2) / rows;
    ctx.strokeStyle = "rgba(228,80,31,0.55)";
    for (let r = 0; r <= rows; r += 1) {
      const y = pad + r * rowH;
      ctx.globalAlpha = r % 3 === 0 ? 0.65 : 0.3;
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(w - pad, y);
      ctx.stroke();
    }

    // Registration crosses at corners
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "rgba(242,238,228,0.75)";
    const marks: Array<[number, number]> = [
      [pad, pad],
      [w - pad, pad],
      [pad, h - pad],
      [w - pad, h - pad],
    ];
    for (const [x, y] of marks) {
      ctx.beginPath();
      ctx.moveTo(x - 14, y);
      ctx.lineTo(x + 14, y);
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x, y + 14);
      ctx.stroke();
    }

    // Small measure numerals
    ctx.fillStyle = "rgba(242,238,228,0.55)";
    ctx.font = "500 18px ui-monospace, monospace";
    ctx.fillText("12 COL / 24 GUTTER", pad + 8, pad - 14);
    ctx.fillText("8 PT BASELINE", w - pad - 160, h - pad + 24);
    ctx.fillStyle = "rgba(228,80,31,0.9)";
    ctx.fillText("Q / 04", w - pad - 76, pad - 14);
  });
}

/**
 * THE INTERFACE STUDY
 * A column grid, typographic blocks and Bézier pen guides align across a
 * floating glass board while a brass examination lens tests proportion.
 */
export function buildLayoutCompositionScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 0.8, 10.5],
    look: [0, 0.02, 0],
    fov: 34,
    mobileFov: 42,
    fog: 0.024,
    floorY: -2.35,
  });

  root.rotation.set(0.03, -0.08, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.17);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.26);
  const brass = brassMaterial(0.24);
  const graphite = anodizedMaterial("#1e2422", 0.32);
  const dark = anodizedMaterial("#111513", 0.38);
  const signal = signalMaterial(PALETTE.signal, 2.7);
  const verdigris = signalMaterial(PALETTE.verdigrisBright, 2.0);
  const frost = frostedMaterial("#b9c4be", 0.3, 0.32);
  const irid = iridescentMaterial("#eef0e8");
  const glass = glassMaterial("#d6e2dc", 0.22);

  // ------------------------------------------------------------------------
  // Study board
  // ------------------------------------------------------------------------
  const board = new THREE.Group();
  board.position.set(-0.12, 0.02, 0);
  root.add(board);

  const backing = new THREE.Mesh(
    plateGeometry(5.24, 3.42, 0.14, 0.12, 0.025, seg(12, quality)),
    anodizedMaterial("#141917", 0.34),
  );
  board.add(backing);

  const rim = new THREE.Mesh(
    plateGeometry(5.34, 3.52, 0.16, 0.06, 0.02),
    brass,
  );
  rim.position.z = -0.055;
  board.add(rim);

  const glassCover = new THREE.Mesh(
    plateGeometry(5.2, 3.38, 0.13, 0.015),
    glass,
  );
  glassCover.position.z = 0.09;
  board.add(glassCover);

  // Grid sheet overlay
  const gridSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(5.16, 3.34),
    new THREE.MeshBasicMaterial({
      map: gridSheetTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  gridSheet.position.z = 0.1;
  board.add(gridSheet);

  // ------------------------------------------------------------------------
  // Typographic composition — big display bars, body lines, image block
  // ------------------------------------------------------------------------
  const headlineA = new THREE.Mesh(plateGeometry(2.5, 0.5, 0.07, 0.14, 0.02), bone);
  headlineA.position.set(-0.85, 0.88, 0.2);
  board.add(headlineA);
  const headlineB = new THREE.Mesh(plateGeometry(1.72, 0.5, 0.07, 0.14, 0.02), boneSoft);
  headlineB.position.set(-1.24, 0.24, 0.2);
  board.add(headlineB);
  const accentUnderline = new THREE.Mesh(plateGeometry(1.08, 0.1, 0.04, 0.08, 0.015), signal);
  accentUnderline.position.set(-1.52, -0.33, 0.22);
  board.add(accentUnderline);

  // Body copy rhythm
  const bodyLines = [1.5, 1.32, 1.44, 1.18, 1.4];
  bodyLines.forEach((width, index) => {
    const line = new THREE.Mesh(
      plateGeometry(width, 0.075, 0.03, 0.05, 0.01),
      index === 1 ? boneSoft : graphite,
    );
    line.position.set(-1.72 + width / 2, -0.68 - index * 0.22, 0.16);
    board.add(line);
  });

  // Editorial image slot (right side of the board)
  const imageFrame = new THREE.Mesh(
    plateGeometry(1.92, 1.62, 0.1, 0.1, 0.02),
    dark,
  );
  imageFrame.position.set(1.35, 0.64, 0.16);
  board.add(imageFrame);
  const imageGlass = new THREE.Mesh(plateGeometry(1.8, 1.5, 0.08, 0.03), frost);
  imageGlass.position.set(1.35, 0.64, 0.22);
  board.add(imageGlass);
  const imageOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 28), irid);
  imageOrb.position.set(1.35, 0.64, 0.36);
  board.add(imageOrb);
  const imageOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.022, 8, seg(60, quality)),
    brass,
  );
  imageOrbit.position.set(1.35, 0.64, 0.36);
  imageOrbit.rotation.set(0.9, 0.3, 0);
  board.add(imageOrbit);
  const imageCaption = new THREE.Mesh(plateGeometry(1.04, 0.08, 0.03, 0.05, 0.01), boneSoft);
  imageCaption.position.set(1.05, -0.34, 0.18);
  board.add(imageCaption);

  // Swatch strip at bottom right
  [signal, verdigris, bone, brass, graphite].forEach((mat, index) => {
    const swatch = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24), mat);
    swatch.rotation.x = Math.PI / 2;
    swatch.position.set(0.84 + index * 0.28, -0.62, 0.2);
    board.add(swatch);
  });

  // Corner pins
  const cornerPins: Array<[number, number]> = [
    [-2.45, 1.52],
    [2.45, 1.52],
    [-2.45, -1.52],
    [2.45, -1.52],
  ];
  cornerPins.forEach(([x, y]) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 16), brass);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(x, y, 0.18);
    board.add(pin);
  });

  // ------------------------------------------------------------------------
  // Bézier pen guides arcing over the board
  // ------------------------------------------------------------------------
  const guideDefs = [
    {
      color: PALETTE.signal,
      points: [
        new THREE.Vector3(-2.55, 1.7, 0.65),
        new THREE.Vector3(-0.4, 2.55, 0.95),
        new THREE.Vector3(2.2, 1.45, 0.6),
      ],
    },
    {
      color: PALETTE.verdigrisBright,
      points: [
        new THREE.Vector3(2.45, -1.45, 0.72),
        new THREE.Vector3(0.6, -2.55, 1.0),
        new THREE.Vector3(-2.4, -1.62, 0.66),
      ],
    },
    {
      color: PALETTE.brassBright,
      points: [
        new THREE.Vector3(-2.62, -0.4, 0.55),
        new THREE.Vector3(-3.15, 0.45, 0.9),
        new THREE.Vector3(-2.38, 1.32, 0.5),
      ],
    },
  ];

  const guides: Array<{
    line: THREE.Line;
    anchors: THREE.Mesh[];
    handles: THREE.Line[];
    color: string;
  }> = [];

  const makeHandleGeo = (a: THREE.Vector3, b: THREE.Vector3) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z], 3),
    );
    return geo;
  };

  guideDefs.forEach((def) => {
    const curve = new THREE.QuadraticBezierCurve3(def.points[0]!, def.points[1]!, def.points[2]!);
    const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(seg(40, quality)));
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: new THREE.Color(def.color),
        transparent: true,
        opacity: 0.85,
      }),
    );
    root.add(line);

    // Control handles
    const handleMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(def.color),
      transparent: true,
      opacity: 0.35,
    });
    const handles: THREE.Line[] = [];
    [def.points[0]!, def.points[2]!].forEach((anchor, idx) => {
      const ctrl = def.points[1]!;
      const lineGeo = makeHandleGeo(idx === 0 ? anchor : ctrl, idx === 0 ? ctrl : anchor);
      const handleLine = new THREE.Line(lineGeo, handleMat);
      root.add(handleLine);
      handles.push(handleLine);
    });

    const anchors: THREE.Mesh[] = [];
    def.points.forEach((p, idx) => {
      const anchor = new THREE.Mesh(
        idx === 1 ? new THREE.SphereGeometry(0.055, 16, 12) : new THREE.BoxGeometry(0.11, 0.11, 0.05),
        idx === 1 ? signal : bone,
      );
      anchor.position.copy(p);
      root.add(anchor);
      anchors.push(anchor);
    });

    guides.push({ line, anchors, handles, color: def.color });
  });

  // ------------------------------------------------------------------------
  // Examination lens
  // ------------------------------------------------------------------------
  const lens = new THREE.Group();
  lens.position.set(0.9, 0.7, 1.05);
  root.add(lens);

  const lensRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.062, 14, seg(72, quality)),
    brass,
  );
  lens.add(lensRing);
  const lensInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.655, 0.02, 10, seg(64, quality)),
    signal,
  );
  lensInner.position.z = 0.03;
  lens.add(lensInner);
  const lensGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.63, seg(56, quality)),
    glassMaterial("#e3ece7", 0.32),
  );
  lens.add(lensGlass);

  // Enlarged typographic specimen inside the lens.
  const specimen = new THREE.Group();
  const specBarA = new THREE.Mesh(plateGeometry(0.74, 0.2, 0.06, 0.06, 0.015), bone);
  specBarA.position.set(-0.06, 0.22, 0.06);
  const specBarB = new THREE.Mesh(plateGeometry(0.5, 0.2, 0.06, 0.06, 0.015), boneSoft);
  specBarB.position.set(-0.16, -0.04, 0.06);
  const specDot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 26), signal);
  specDot.rotation.x = Math.PI / 2;
  specDot.position.set(0.26, 0.24, 0.07);
  const specLine = new THREE.Mesh(plateGeometry(0.56, 0.05, 0.02, 0.04, 0.01), graphite);
  specLine.position.set(0.02, -0.27, 0.06);
  specimen.add(specBarA, specBarB, specDot, specLine);
  specimen.position.z = 0.1;
  lens.add(specimen);

  // Handle
  const handle = new THREE.Group();
  handle.position.set(0.56, -0.58, 0.02);
  handle.rotation.z = Math.PI / 4;
  const handleGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.98, 22), graphite);
  handleGrip.position.y = -0.46;
  const handleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 22), brass);
  handle.add(handleGrip, handleCollar);
  lens.add(handle);

  const lensGlow = addGlowSprite(
    lens,
    "rgba(255,235,210,0.55)",
    "rgba(228,80,31,0.08)",
    2.1,
    [0, 0, 0.02],
    0.4,
  );
  lens.rotation.z = -0.12;

  // Soft spotlight cone from the top.
  const keyBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 6.5, 40, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffe8ce"),
      transparent: true,
      opacity: 0.035,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  keyBeam.position.set(-0.4, 2.6, 0.4);
  keyBeam.rotation.z = -0.12;
  root.add(keyBeam);

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = -0.08 + Math.sin(time * 0.1) * 0.09 + pointer.x * 0.12;
      root.rotation.x = 0.03 - pointer.y * 0.045 + Math.sin(time * 0.08 + 0.3) * 0.015;

      board.position.y = 0.02 + Math.sin(time * 0.5) * 0.03;
      glassCover.material.opacity = 0.2 + Math.sin(time * 0.6) * 0.03;

      imageOrb.rotation.y = time * 0.2;
      imageOrb.position.y = 0.64 + Math.sin(time * 0.9) * 0.05;
      imageOrbit.rotation.z = time * 0.22;
      imageOrbit.rotation.x = 0.9 + Math.sin(time * 0.5) * 0.15;

      // Lens sweeps across the board studying proportions.
      const lx = Math.cos(time * 0.42) * 1.15 + 0.15;
      const ly = Math.sin(time * 0.58) * 0.72 + 0.1;
      lens.position.x = lx;
      lens.position.y = ly;
      lens.position.z = 0.98 + Math.sin(time * 0.8) * 0.05;
      lens.rotation.z = -0.12 + Math.sin(time * 0.4) * 0.08;
      lensGlass.material.opacity = 0.28 + Math.sin(time * 1.1) * 0.04;
      lensGlow.material.opacity = 0.35 + Math.sin(time * 1.3) * 0.06;
      specimen.position.x = Math.sin(time * 0.7) * 0.03;
      specimen.position.y = Math.cos(time * 0.6) * 0.025;

      // Bézier handles breathe as if being edited by hand.
      guides.forEach((guide, index) => {
        const base = guideDefs[index]!.points[1]!;
        const t = time * 0.45;
        const pos = guide.anchors[1]!;
        pos.position.set(
          base.x + Math.sin(t + index * 1.3) * 0.16,
          base.y + Math.cos(t * 0.8 + index) * 0.16,
          base.z,
        );
        const curve = new THREE.QuadraticBezierCurve3(
          guide.anchors[0]!.position,
          pos.position,
          guide.anchors[2]!.position,
        );
        const steps = seg(40, quality);
        const attr = guide.line.geometry.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i <= steps; i += 1) {
          const u = i / steps;
          const inv = 1 - u;
          const x =
            inv * inv * curve.v0.x + 2 * inv * u * curve.v1.x + u * u * curve.v2.x;
          const y =
            inv * inv * curve.v0.y + 2 * inv * u * curve.v1.y + u * u * curve.v2.y;
          const z =
            inv * inv * curve.v0.z + 2 * inv * u * curve.v1.z + u * u * curve.v2.z;
          attr.setXYZ(i, x, y, z);
        }
        attr.needsUpdate = true;

        guide.handles.forEach((handleLine, hi) => {
          const ha = handleLine.geometry.getAttribute("position") as THREE.BufferAttribute;
          const a = guide.anchors[0]!.position;
          const b = guide.anchors[1]!.position;
          const c = guide.anchors[2]!.position;
          if (hi === 0) {
            ha.setXYZ(0, a.x, a.y, a.z);
            ha.setXYZ(1, b.x, b.y, b.z);
          } else {
            ha.setXYZ(0, b.x, b.y, b.z);
            ha.setXYZ(1, c.x, c.y, c.z);
          }
          ha.needsUpdate = true;
        });

        guide.anchors.forEach((anchor, ai) => {
          if (ai === 1) return;
          anchor.rotation.z = Math.sin(time * 0.6 + ai) * 0.2;
        });
      });

      keyBeam.rotation.y = Math.sin(time * 0.15) * 0.2;
    },
  };
}
