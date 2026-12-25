import * as THREE from "three";
import {
  PALETTE,
  addGlowSprite,
  anodizedMaterial,
  brassMaterial,
  enamelMaterial,
  frameGeometry,
  frostedMaterial,
  glassMaterial,
  iridescentMaterial,
  plateGeometry,
  signalMaterial,
  tickRing,
} from "../scene-kit";
import {
  TAU,
  seg,
  setupStage,
  type ServiceSceneContext,
  type ServiceSceneHandle,
} from "./scene-helpers";

/**
 * THE MARK
 * A glazed ceramic seal and brass stamp rings press around an illuminated
 * Q monogram while editorial campaign frames orbit like a stamp wheel.
 */
export function buildIdentityFormationScene(ctx: ServiceSceneContext): ServiceSceneHandle {
  const { scene, quality } = ctx;
  const mobile = quality.mobile;
  const root = new THREE.Group();
  scene.add(root);

  const stage = setupStage(ctx, {
    camera: [0, 0.85, 10.7],
    look: [0, 0.02, 0],
    fov: 34,
    mobileFov: 42,
    fog: 0.026,
    floorY: -2.35,
  });

  root.rotation.set(0.03, -0.06, 0);

  const bone = enamelMaterial(PALETTE.ivory, 0.14);
  const boneSoft = enamelMaterial(PALETTE.bone, 0.24);
  const brass = brassMaterial(0.24);
  const graphite = anodizedMaterial("#1d2321", 0.32);
  const dark = anodizedMaterial("#111513", 0.38);
  const signal = signalMaterial(PALETTE.signal, 2.6);
  const frost = frostedMaterial("#b6c2bc", 0.32, 0.32);
  const glass = glassMaterial("#dce6e0", 0.24);
  const irid = iridescentMaterial("#eef0e8");

  // ------------------------------------------------------------------------
  // Orbiting editorial campaign frames (stamp wheel)
  // ------------------------------------------------------------------------
  const wheel = new THREE.Group();
  root.add(wheel);

  const cardCount = mobile ? 5 : 7;
  const cards: Array<{ group: THREE.Group; angle: number; baseScale: number }> = [];
  const cardMats: THREE.Material[] = [boneSoft, graphite, frost, irid, dark];

  for (let i = 0; i < cardCount; i += 1) {
    const angle = (i / cardCount) * TAU;
    const card = new THREE.Group();
    const w = 0.86;
    const h = 1.12;
    const radius = 2.42;

    const body = new THREE.Mesh(
      plateGeometry(w, h, 0.09, 0.09, 0.018),
      cardMats[i % cardMats.length]!,
    );
    card.add(body);

    const frame = new THREE.Mesh(
      frameGeometry(w + 0.07, h + 0.07, 0.12, w - 0.02, h - 0.02, 0.09, 0.09),
      i % 3 === 0 ? brass : bone,
    );
    card.add(frame);

    // Mini composition inside each campaign card.
    const variant = i % 4;
    if (variant === 0) {
      const vin = new THREE.Mesh(plateGeometry(0.56, 0.62, 0.06, 0.05, 0.012), irid);
      vin.position.set(0, 0.12, 0.07);
      const bar = new THREE.Mesh(plateGeometry(0.5, 0.09, 0.03, 0.04, 0.01), bone);
      bar.position.set(-0.03, -0.36, 0.07);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 20), signal);
      dot.rotation.x = Math.PI / 2;
      dot.position.set(0.24, 0.32, 0.09);
      card.add(vin, bar, dot);
    } else if (variant === 1) {
      const big = new THREE.Mesh(plateGeometry(0.5, 0.36, 0.06, 0.05, 0.012), bone);
      big.position.set(-0.06, 0.26, 0.07);
      const lineA = new THREE.Mesh(plateGeometry(0.56, 0.05, 0.02, 0.04, 0.01), boneSoft);
      lineA.position.set(0, -0.06, 0.07);
      const lineB = new THREE.Mesh(plateGeometry(0.42, 0.05, 0.02, 0.04, 0.01), boneSoft);
      lineB.position.set(-0.07, -0.2, 0.07);
      const chip = new THREE.Mesh(plateGeometry(0.32, 0.14, 0.04, 0.05, 0.01), signal);
      chip.position.set(-0.12, -0.42, 0.08);
      card.add(big, lineA, lineB, chip);
    } else if (variant === 2) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 12, 44), brass);
      ring.position.set(0, 0.2, 0.08);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.07), bone);
      tail.position.set(0.16, 0.04, 0.09);
      tail.rotation.z = -0.72;
      const strip = new THREE.Mesh(plateGeometry(0.56, 0.3, 0.05, 0.05, 0.01), frost);
      strip.position.set(0, -0.36, 0.07);
      card.add(ring, tail, strip);
    } else {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 20), signal);
      orb.position.set(0, 0.18, 0.12);
      const line = new THREE.Mesh(plateGeometry(0.5, 0.07, 0.03, 0.04, 0.01), bone);
      line.position.set(0, -0.24, 0.07);
      const line2 = new THREE.Mesh(plateGeometry(0.34, 0.05, 0.02, 0.04, 0.01), graphite);
      line2.position.set(-0.08, -0.38, 0.07);
      card.add(orb, line, line2);
    }

    card.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.82, -0.35);
    card.rotation.z = angle * 0.35;
    wheel.add(card);
    cards.push({ group: card, angle, baseScale: 1 });
  }

  // Structural orbit ring carrying the cards.
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.42, 0.02, 8, seg(120, quality)),
    brass,
  );
  orbitRing.scale.y = 0.82;
  orbitRing.position.z = -0.45;
  root.add(orbitRing);
  const orbitTicks = tickRing(2.56, mobile ? 40 : 60, 0.1, 0.018, boneSoft, 5, 1.5);
  orbitTicks.scale.y = 0.82;
  orbitTicks.position.z = -0.5;
  root.add(orbitTicks);

  // ------------------------------------------------------------------------
  // The seal
  // ------------------------------------------------------------------------
  const stamp = new THREE.Group();
  stamp.position.z = 0.55;
  root.add(stamp);

  // Outer brass bezel
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.09, 18, seg(90, quality)),
    brass,
  );
  bezel.position.z = -0.03;
  stamp.add(bezel);

  const bezelInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.025, 10, seg(84, quality)),
    signal,
  );
  bezelInner.position.z = 0.1;
  stamp.add(bezelInner);

  // Ceramic seal body (glazed porcelain disc)
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.12, 0.24, seg(72, quality)),
    new THREE.MeshPhysicalMaterial({
      color: "#e9e2d4",
      metalness: 0.08,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.5,
    }),
  );
  seal.rotation.x = Math.PI / 2;
  seal.position.z = 0.03;
  stamp.add(seal);

  // Embossed Q monogram — dark graphite inlay on the ceramic face
  const markGroup = new THREE.Group();
  markGroup.position.z = 0.17;
  stamp.add(markGroup);

  const markRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.47, 0.13, 22, seg(72, quality)),
    anodizedMaterial("#0f1312", 0.26),
  );
  markGroup.add(markRing);

  const markCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.12, 32),
    signal,
  );
  markCore.rotation.x = Math.PI / 2;
  markGroup.add(markCore);

  const markTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.54, 0.14),
    anodizedMaterial("#0f1312", 0.26),
  );
  markTail.position.set(0.38, -0.38, 0);
  markTail.rotation.z = -0.72;
  markGroup.add(markTail);

  // Registration ticks on the seal face
  const sealTicks = tickRing(0.9, mobile ? 32 : 48, 0.08, 0.02, dark, 4, 1.5);
  sealTicks.position.z = 0.16;
  stamp.add(sealTicks);

  // Glass protective cover over the seal face
  const sealGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.98, seg(56, quality)),
    glass,
  );
  sealGlass.position.z = 0.19;
  stamp.add(sealGlass);

  // Stamp impact pulse ring
  const pulseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.28, 0.025, 8, seg(80, quality)),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(PALETTE.signal),
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  stamp.add(pulseRing);

  const sealGlow = addGlowSprite(
    stamp,
    "rgba(255,214,170,0.65)",
    "rgba(228,80,31,0.12)",
    3.6,
    [0, 0, 0.2],
    0.45,
  );

  // Second tilted brass stamp ring crossing the seal
  const crossRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.035, 10, seg(96, quality), 4.3),
    brass,
  );
  crossRing.position.z = 0.12;
  crossRing.rotation.set(0.24, 0.3, 0);
  root.add(crossRing);

  const crossRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.98, 0.018, 8, seg(110, quality)),
    new THREE.MeshStandardMaterial({
      color: "#0b0e0d",
      emissive: new THREE.Color(PALETTE.verdigrisBright),
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.75,
    }),
  );
  crossRing2.position.z = -0.15;
  crossRing2.rotation.set(0.16, -0.24, 0.4);
  root.add(crossRing2);

  // Ambient warm/cool glows behind the composition
  const warmGlow = addGlowSprite(
    root,
    "rgba(255,178,120,0.45)",
    "rgba(228,80,31,0.1)",
    6.6,
    [0, 0, -1.5],
    0.5,
  );
  const coolGlow = addGlowSprite(
    root,
    "rgba(120,198,182,0.32)",
    "rgba(46,128,113,0.08)",
    5.6,
    [1.2, -1.1, -1.3],
    0.45,
  );

  return {
    resize: (width, height) => stage.resize(width, height),
    update: (time, _dt, pointer) => {
      stage.update(time, pointer);

      root.rotation.y = -0.06 + Math.sin(time * 0.1) * 0.08 + pointer.x * 0.13;
      root.rotation.x = 0.03 - pointer.y * 0.045 + Math.sin(time * 0.08) * 0.015;

      // Stamp press cycle
      const pressT = (time % 5) / 5;
      const press = Math.exp(-Math.pow((pressT - 0.48) * 9, 2));
      const pulseT = (pressT + 0.52) % 1;
      stamp.position.z = 0.55 + press * 0.22;
      stamp.scale.setScalar(1 - press * 0.02);
      pulseRing.scale.setScalar(1 + pulseT * 1.1);
      (pulseRing.material as THREE.MeshBasicMaterial).opacity =
        Math.max(0, 0.55 * (1 - pulseT * 1.25)) * (pressT > 0.45 ? 1 : 0.4);

      markGroup.rotation.z = Math.sin(time * 0.35) * 0.04;
      seal.rotation.y = Math.sin(time * 0.4) * 0.1;
      stamp.rotation.y = Math.sin(time * 0.32) * 0.22;
      stamp.rotation.x = Math.sin(time * 0.27 + 0.6) * 0.1;
      sealTicks.rotation.z = time * 0.08;
      sealGlow.material.opacity = 0.4 + press * 0.3 + Math.sin(time * 1.2) * 0.04;

      crossRing.rotation.z = time * 0.16;
      crossRing.rotation.y = 0.3 + Math.sin(time * 0.3) * 0.14;
      crossRing2.rotation.z = 0.4 - time * 0.12;

      orbitRing.rotation.z = time * 0.1;
      orbitTicks.rotation.z = -time * 0.07;

      cards.forEach((card, index) => {
        const angle = card.angle + time * 0.14 + Math.sin(time * 0.3 + index) * 0.04;
        const z = Math.sin(angle) * 0.55;
        card.group.position.x = Math.cos(angle) * 2.42;
        card.group.position.y = Math.sin(angle) * 2.42 * 0.82;
        card.group.position.z = -0.35 + z;
        card.group.rotation.z = Math.sin(angle) * 0.3 + Math.sin(time * 0.5 + index) * 0.06;
        card.group.rotation.y = -Math.cos(angle) * 0.28;
        const depthScale = 0.86 + (z + 0.55) * 0.16;
        card.group.scale.setScalar(depthScale);
      });

      warmGlow.material.opacity = 0.44 + press * 0.12 + Math.sin(time * 0.5) * 0.05;
      coolGlow.material.opacity = 0.4 + Math.sin(time * 0.45 + 1.5) * 0.06;
    },
  };
}
