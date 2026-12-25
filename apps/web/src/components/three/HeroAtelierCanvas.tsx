"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  PALETTE,
  addFloor,
  addGlowSprite,
  addStudioLights,
  anodizedMaterial,
  arcMaterial,
  brassMaterial,
  enamelMaterial,
  mountScene,
  signalMaterial,
  tickRing,
  type SceneController,
} from "./scene-kit";

interface HeroAtelierCanvasProps {
  active: boolean;
  playing: boolean;
  onReady?: () => void;
  onFail?: (reason: string) => void;
}

const TAU = Math.PI * 2;
const PHASE_DURATION = 4;
const PHASE_COUNT = 5;
const LOOP_DURATION = PHASE_DURATION * PHASE_COUNT;

const UP = new THREE.Vector3(0, 1, 0);

function hash(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface NeedleField {
  count: number;
  targets: Float32Array[];
  dirs: Float32Array[];
  mesh: THREE.InstancedMesh;
}

function buildNeedleTargets(count: number): { targets: Float32Array[]; dirs: Float32Array[] } {
  const targets: Float32Array[] = [];
  const dirs: Float32Array[] = [];

  // Phase 0 — CALIBRATE: a wide calibrated halo, evenly spaced, resting in depth.
  {
    const pos = new Float32Array(count * 3);
    const dir = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + (i % 4) * 0.018;
      const ring = i % 3;
      const radius = 2.72 + ring * 0.22 + hash(i, 1) * 0.08;
      const z = (hash(i, 2) - 0.5) * 1.1;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = Math.sin(angle) * radius * 0.94;
      pos[i * 3 + 2] = z;
      dir[i * 3] = -Math.sin(angle);
      dir[i * 3 + 1] = Math.cos(angle);
      dir[i * 3 + 2] = (hash(i, 3) - 0.5) * 0.25;
    }
    targets.push(pos);
    dirs.push(dir);
  }

  // Phase 1 — ALIGN: sixteen radial spokes pointing inward toward the aperture.
  {
    const pos = new Float32Array(count * 3);
    const dir = new Float32Array(count * 3);
    const spokes = 16;
    const perSpoke = Math.max(2, Math.floor(count / spokes));
    for (let i = 0; i < count; i += 1) {
      const spoke = i % spokes;
      const rank = Math.floor(i / spokes) % perSpoke;
      const angle = (spoke / spokes) * TAU + Math.PI / 16;
      const radius = 2.62 + (rank / Math.max(1, perSpoke - 1)) * 1.18;
      const z = -0.35 + rank * 0.16 + (hash(i, 4) - 0.5) * 0.08;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = Math.sin(angle) * radius * 0.94;
      pos[i * 3 + 2] = z;
      dir[i * 3] = Math.cos(angle);
      dir[i * 3 + 1] = Math.sin(angle);
      dir[i * 3 + 2] = 0;
    }
    targets.push(pos);
    dirs.push(dir);
  }

  // Phase 2 — VECTOR: a directed stream, needles pitched along the flow.
  {
    const pos = new Float32Array(count * 3);
    const dir = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU * 2.0;
      const radius = 2.5 + hash(i, 5) * 0.95;
      const z = Math.sin(angle * 2.0 + i * 0.12) * 0.95;
      pos[i * 3] = Math.cos(angle) * radius * 1.06;
      pos[i * 3 + 1] = Math.sin(angle) * radius * 0.86;
      pos[i * 3 + 2] = z;
      dir[i * 3] = -Math.sin(angle) * 1.0;
      dir[i * 3 + 1] = Math.cos(angle) * 0.86;
      dir[i * 3 + 2] = 0.55 * Math.cos(angle * 2.0 + i * 0.12);
    }
    targets.push(pos);
    dirs.push(dir);
  }

  // Phase 3 — FLOW: a weaving three-dimensional ribbon around the instrument.
  {
    const pos = new Float32Array(count * 3);
    const dir = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU * 2.0;
      const radius = 2.65 + 0.42 * Math.sin(angle * 2.0 + i * 0.18);
      const y = 0.95 * Math.sin(angle * 2.0) + (hash(i, 6) - 0.5) * 0.35;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * radius * 0.78;
      dir[i * 3] = -Math.sin(angle);
      dir[i * 3 + 1] = 1.9 * Math.cos(angle * 2.0);
      dir[i * 3 + 2] = Math.cos(angle) * 0.78;
    }
    targets.push(pos);
    dirs.push(dir);
  }

  // Phase 4 — RESOLVE: two precision gyroscope halos orbiting the dial.
  {
    const pos = new Float32Array(count * 3);
    const dir = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const ring = i % 2;
      const angle = (i / count) * TAU;
      const radius = ring === 0 ? 2.62 : 3.18;
      const y = (ring === 0 ? 0.58 : -0.62) + (hash(i, 7) - 0.5) * 0.08;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * radius * 0.86 - 0.1;
      dir[i * 3] = -Math.sin(angle);
      dir[i * 3 + 1] = 0;
      dir[i * 3 + 2] = Math.cos(angle) * 0.86;
    }
    targets.push(pos);
    dirs.push(dir);
  }

  return { targets, dirs };
}

export default function HeroAtelierCanvas({
  active,
  playing,
  onReady,
  onFail,
}: HeroAtelierCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const callbacks = useRef({ onReady, onFail });

  useEffect(() => {
    callbacks.current = { onReady, onFail };
  }, [onReady, onFail]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cleanup: (() => void) | null = null;

    try {
      const controller = mountScene({
        canvas,
        active,
        playing,
        cameraFov: 33,
        exposure: 1.12,
        onReady: () => callbacks.current.onReady?.(),
        setup: ({ scene, camera, quality }) => {
          scene.background = new THREE.Color(PALETTE.ground);
          scene.fog = new THREE.FogExp2(new THREE.Color(PALETTE.ground), 0.022);

          addStudioLights(scene, {
            key: "#fff1dc",
            keyIntensity: 2.9,
            rim: PALETTE.signal,
            rimIntensity: 3.0,
            fill: PALETTE.verdigrisBright,
            fillIntensity: 1.35,
            ambient: 0.42,
          });

          const mobile = quality.mobile;
          const root = new THREE.Group();
          scene.add(root);

          // Ground shadow catcher; kept dark so the dial reads as floating matter.
          addFloor(scene, -3.2, { color: "#080b0a", roughness: 0.32, metalness: 0.7, size: 26 });

          // ------------------------------------------------------------------
          // Upright polar field (GLSL): rings, radial spokes, travelling sweep.
          // ------------------------------------------------------------------
          const fieldMaterial = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uTime: { value: 0 },
              uPhase: { value: 0 },
            },
            vertexShader: /* glsl */ `
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              varying vec2 vUv;
              uniform float uTime;
              uniform float uPhase;

              float hairline(float x, float width) {
                return 1.0 - smoothstep(0.0, width, abs(x));
              }

              void main() {
                vec2 p = (vUv - 0.5) * 2.0;
                float r = length(p);
                float a = atan(p.y, p.x);
                float fade = smoothstep(1.0, 0.28, r);

                float rings = hairline(fract(r * 8.0 - uTime * 0.028) - 0.5, 0.035) * 0.6;
                float spokes = hairline(fract((a / 6.2831853) * 44.0 + 0.5) - 0.5, 0.028)
                  * smoothstep(0.12, 0.4, r) * 0.36;

                float sweepAngle = mod(a + uTime * 0.42 - uPhase * 0.7, 6.2831853);
                float sweep = smoothstep(0.7, 0.0, sweepAngle) * 0.5 * smoothstep(0.15, 0.5, r);

                float pulseRadius = 0.32 + mod(uTime * 0.11, 0.62);
                float pulse = hairline(r - pulseRadius, 0.012) * 0.55;

                float dotGrid = step(0.985, fract((a / 6.2831853) * 72.0))
                  * step(0.55, fract(r * 22.0)) * 0.28 * smoothstep(0.3, 0.85, r);

                vec3 ink = vec3(0.93, 0.91, 0.87);
                vec3 hot = vec3(0.96, 0.4, 0.16);
                vec3 cool = vec3(0.4, 0.72, 0.64);
                vec3 col = mix(ink, hot, clamp(sweep * 1.8, 0.0, 1.0));
                col = mix(col, cool, pulse * 0.8);

                float strength = (rings + spokes + sweep + pulse + dotGrid) * fade;
                gl_FragColor = vec4(col, strength * 0.24);
              }
            `,
          });
          const fieldPlane = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5, 1, 1), fieldMaterial);
          fieldPlane.position.set(0, 0.05, -3.4);
          root.add(fieldPlane);

          // Soft glow behind the aperture.
          const haloGlow = addGlowSprite(
            root,
            "rgba(255,214,170,0.5)",
            "rgba(228,80,31,0.14)",
            7.5,
            [0, 0, -2.4],
            0.5,
          );

          // ------------------------------------------------------------------
          // The instrument: bezel, rotating rings, ticks, compass needle, core.
          // ------------------------------------------------------------------
          const instrument = new THREE.Group();
          instrument.rotation.set(-0.12, 0, 0);
          root.add(instrument);

          const bezelMat = anodizedMaterial("#181d1b", 0.3);
          const ivoryMat = enamelMaterial(PALETTE.ivory, 0.16);
          const brassMat = brassMaterial(0.24);

          // Outer fixed bezel and major tick scale.
          const bezel = new THREE.Mesh(new THREE.TorusGeometry(2.46, 0.052, 12, mobile ? 96 : 180), bezelMat);
          instrument.add(bezel);

          const bezelInner = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.018, 8, mobile ? 80 : 160), brassMat);
          instrument.add(bezelInner);

          const outerTicks = tickRing(2.36, mobile ? 54 : 72, 0.105, 0.02, ivoryMat, 6, 1.7);
          instrument.add(outerTicks);

          // Rotating rings with distinct materials and gaps.
          const outerRing = new THREE.Group();
          const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.036, 10, mobile ? 80 : 140), ivoryMat);
          outerRing.add(ringA);
          // Vermilion calibration arcs riding the outer ring.
          for (let i = 0; i < 3; i += 1) {
            const arc = new THREE.Mesh(
              new THREE.TorusGeometry(1.92, 0.04, 8, 22, 0.42),
              signalMaterial(PALETTE.signal, 1.5),
            );
            arc.rotation.z = (i / 3) * TAU + 0.25;
            outerRing.add(arc);
          }
          instrument.add(outerRing);

          const midTicks = tickRing(1.68, mobile ? 30 : 40, 0.075, 0.016, brassMat, 5, 1.6);
          instrument.add(midTicks);

          const innerRing = new THREE.Group();
          const ringB = new THREE.Mesh(
            new THREE.TorusGeometry(1.5, 0.022, 8, mobile ? 72 : 128),
            brassMat,
          );
          innerRing.add(ringB);
          const innerArc = new THREE.Mesh(
            new THREE.TorusGeometry(1.5, 0.026, 8, 42, 1.35),
            arcMaterial(PALETTE.verdigrisBright, 0.95, 1.8),
          );
          innerRing.add(innerArc);
          const innerArc2 = new THREE.Mesh(
            new THREE.TorusGeometry(1.5, 0.026, 8, 26, 0.7),
            signalMaterial(PALETTE.signal, 1.6),
          );
          innerArc2.rotation.z = 3.3;
          innerRing.add(innerArc2);
          instrument.add(innerRing);

          const innerTicks = tickRing(1.22, mobile ? 24 : 32, 0.06, 0.015, ivoryMat, 4, 1.4);
          instrument.add(innerTicks);

          const coreRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.96, 0.016, 8, mobile ? 60 : 112),
            anodizedMaterial("#8e8a7e", 0.22),
          );
          instrument.add(coreRing);

          // Crosshair arms extending beyond the bezel.
          const crossMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(PALETTE.ivory),
            transparent: true,
            opacity: 0.32,
          });
          for (const rotation of [0, Math.PI / 2]) {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.42, 0.008), crossMat);
            arm.position.set(Math.cos(rotation + Math.PI / 2) * 2.9, Math.sin(rotation + Math.PI / 2) * 2.9, -0.1);
            arm.rotation.z = rotation;
            instrument.add(arm);

            const arm2 = arm.clone();
            arm2.position.multiplyScalar(-1);
            instrument.add(arm2);
          }

          // Central aperture: bone enamel sphere, brass equator and lit core.
          const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 28), ivoryMat);
          instrument.add(core);

          const coreEquator = new THREE.Mesh(
            new THREE.TorusGeometry(0.51, 0.022, 8, 72),
            brassMat,
          );
          coreEquator.rotation.x = Math.PI / 2;
          instrument.add(coreEquator);

          const coreGlowShell = new THREE.Mesh(
            new THREE.SphereGeometry(0.68, 24, 18),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(PALETTE.signal),
              transparent: true,
              opacity: 0.12,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          );
          instrument.add(coreGlowShell);

          const coreLight = new THREE.PointLight("#ffcf9c", 16, 8, 2);
          coreLight.position.set(0, 0, 0.5);
          instrument.add(coreLight);

          // Compass needle.
          const needleGroup = new THREE.Group();
          needleGroup.position.z = 0.72;
          const needleNorth = new THREE.Mesh(new THREE.ConeGeometry(0.068, 1.42, 4), brassMat);
          needleNorth.position.y = 0.71;
          needleGroup.add(needleNorth);
          const needleSouth = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.92, 4), signalMaterial(PALETTE.signal, 2.4));
          needleSouth.rotation.z = Math.PI;
          needleSouth.position.y = -0.46;
          needleGroup.add(needleSouth);
          const needlePivot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 24), ivoryMat);
          needlePivot.rotation.x = Math.PI / 2;
          needleGroup.add(needlePivot);
          instrument.add(needleGroup);

          // Tilted free-orbit ring around the whole instrument (verdigris signal).
          const gyro = new THREE.Mesh(
            new THREE.TorusGeometry(2.14, 0.015, 6, mobile ? 90 : 160, 2.4),
            arcMaterial(PALETTE.verdigrisBright, 0.85, 1.7),
          );
          gyro.rotation.set(1.05, 0.3, 0.4);
          root.add(gyro);

          const gyro2 = new THREE.Mesh(
            new THREE.TorusGeometry(2.72, 0.012, 6, mobile ? 84 : 150, 1.15),
            arcMaterial(PALETTE.signal, 0.9, 2.1),
          );
          gyro2.rotation.set(1.25, 0.1, 2.2);
          root.add(gyro2);

          // ------------------------------------------------------------------
          // The needle field — five choreographed phase formations.
          // ------------------------------------------------------------------
          const count = mobile ? 56 : 116;
          const { targets, dirs } = buildNeedleTargets(count);
          const needleGeo = new THREE.ConeGeometry(0.024, 0.24, 4);
          const needleMat = new THREE.MeshStandardMaterial({
            color: "#e9e1d2",
            emissive: new THREE.Color("#9c6a3e"),
            emissiveIntensity: 0.32,
            metalness: 0.45,
            roughness: 0.4,
          });
          const needleMesh = new THREE.InstancedMesh(needleGeo, needleMat, count);
          needleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          needleMesh.frustumCulled = false;
          root.add(needleMesh);
          const field: NeedleField = { count, targets, dirs, mesh: needleMesh };

          // A small set of vermilion beacon prisms ride with the same formations.
          const beaconCount = mobile ? 12 : 24;
          const beaconGeo = new THREE.OctahedronGeometry(0.045, 0);
          const beaconMat = signalMaterial(PALETTE.signal, 2.8);
          const beaconMesh = new THREE.InstancedMesh(beaconGeo, beaconMat, beaconCount);
          beaconMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          beaconMesh.frustumCulled = false;
          root.add(beaconMesh);

          const dummy = new THREE.Object3D();
          const posA = new THREE.Vector3();
          const posB = new THREE.Vector3();
          const dirA = new THREE.Vector3();
          const dirB = new THREE.Vector3();
          const dir = new THREE.Vector3();

          // Drift transforms per phase, evaluated for base + next during blends.
          const rotatedPosition = (
            phase: number,
            x: number,
            y: number,
            z: number,
            t: number,
            out: THREE.Vector3,
          ) => {
            if (phase === 2) {
              const a = t * 0.34;
              const c = Math.cos(a);
              const s = Math.sin(a);
              out.set(x * c - y * s, x * s + y * c, z + Math.sin(t * 0.7 + y) * 0.12);
            } else if (phase === 3) {
              const a = t * 0.42;
              const c = Math.cos(a);
              const s = Math.sin(a);
              out.set(x * c - z * s, y + Math.sin(t * 0.8 + x) * 0.1, x * s + z * c);
            } else if (phase === 4) {
              const a = t * 0.3 * (y > 0 ? 1 : -1);
              const c = Math.cos(a);
              const s = Math.sin(a);
              out.set(x * c - z * s, y + Math.sin(t * 0.9 + x) * 0.04, x * s + z * c);
            } else if (phase === 1) {
              const pulse = 1 + Math.sin(t * 0.9 + y * 1.3) * 0.014;
              out.set(x * pulse, y * pulse, z);
            } else {
              const pulse = 1 + Math.sin(t * 0.6 + x * 1.1) * 0.018;
              out.set(x * pulse, y * pulse, z + Math.sin(t * 0.8 + y * 0.6) * 0.08);
            }
            return out;
          };

          const rotatedDir = (
            phase: number,
            x: number,
            y: number,
            z: number,
            t: number,
            out: THREE.Vector3,
          ) => {
            if (phase === 2) {
              const a = t * 0.34;
              const c = Math.cos(a);
              const s = Math.sin(a);
              out.set(x * c - y * s, x * s + y * c, z);
            } else if (phase === 3) {
              const a = t * 0.42;
              const c = Math.cos(a);
              const s = Math.sin(a);
              out.set(x * c - z * s, y, x * s + z * c);
            } else if (phase === 4) {
              const a = t * 0.3 * (y > 0 ? 1 : -1);
              const c = Math.cos(a);
              const s = Math.sin(a);
              out.set(x * c - z * s, y, x * s + z * c);
            } else {
              out.set(x, y, z);
            }
            return out;
          };

          let lastWidth = 1;
          let lastHeight = 1;
          let baseZ = mobile ? 11.3 : 9.7;

          const enforceFraming = (w: number, h: number) => {
            lastWidth = w;
            lastHeight = h;
            const aspect = w / Math.max(1, h);
            camera.aspect = aspect;
            camera.fov = aspect < 0.82 ? 39 : aspect < 1.02 ? 36 : 33;
            baseZ = (mobile ? 11.3 : 9.7) * (aspect < 0.9 ? Math.min(1.45, 0.9 / aspect) : 1);
            camera.updateProjectionMatrix();
          };
          enforceFraming(
            Math.max(1, canvas.clientWidth || 1),
            Math.max(1, canvas.clientHeight || 1),
          );

          camera.position.set(0, 0.1, baseZ);
          camera.lookAt(0, 0, 0);

          return {
            resize: (w, h) => {
              enforceFraming(w, h);
            },
            update: (time, _dt, pointer) => {
              const cycleTime = time % LOOP_DURATION;
              const rawPhase = cycleTime / PHASE_DURATION;
              const phase = Math.min(PHASE_COUNT - 1, Math.floor(rawPhase));
              const local = rawPhase - phase;
              const nextPhase = (phase + 1) % PHASE_COUNT;
              const blend = smoothstep(0.68, 1.0, local);

              // Field shader + glow breathing.
              const fieldUniforms = fieldMaterial.uniforms as Record<string, { value: number }>;
              fieldUniforms.uTime!.value = time;
              fieldUniforms.uPhase!.value = rawPhase;

              // Whole instrument movement: slow, deliberate, pointer parallax.
              root.rotation.y = Math.sin(time * 0.09) * 0.12 + pointer.x * 0.16;
              root.rotation.x = Math.sin(time * 0.07 + 0.4) * 0.035 - pointer.y * 0.06;
              instrument.rotation.z = Math.sin(time * 0.11) * 0.02;
              instrument.rotation.y = Math.sin(time * 0.13 + 0.8) * 0.08;

              // Ring choreography: each phase settles at different angular offsets.
              const settle = smoothstep(0.0, 0.36, local) * (1 - smoothstep(0.86, 1.0, local));
              outerRing.rotation.z = time * 0.1 + phase * 0.42;
              innerRing.rotation.z = -time * 0.16 + phase * -0.62;
              midTicks.rotation.z = Math.sin(time * 0.08) * 0.18 + phase * 0.18;
              outerTicks.rotation.z = -time * 0.028;
              bezel.rotation.z = Math.sin(time * 0.05) * 0.02;
              gyro.rotation.z = time * 0.12 + 0.4;
              gyro.rotation.x = 1.05 + Math.sin(time * 0.16) * 0.12;
              gyro2.rotation.z = -time * 0.09 + 2.2;
              gyro2.rotation.x = 1.25 + Math.cos(time * 0.12) * 0.1;

              needleGroup.rotation.z =
                Math.sin(time * 0.24) * 0.5 + Math.PI * 0.16 + phase * 0.14 * settle;
              needleGroup.rotation.x = Math.sin(time * 0.3) * 0.06;

              core.rotation.y = time * 0.22;
              core.position.z = Math.sin(time * 0.9) * 0.02;
              const corePulse = 1 + Math.sin(time * 1.1) * 0.025;
              core.scale.setScalar(corePulse);
              coreGlowShell.scale.setScalar(1 + Math.sin(time * 1.1 + 0.6) * 0.06);
              coreLight.intensity = 15 + Math.sin(time * 1.2) * 3.2;
              haloGlow.material.opacity = 0.44 + Math.sin(time * 0.55) * 0.06;

              // Update needle instances.
              for (let i = 0; i < field.count; i += 1) {
                const idx = i * 3;
                rotatedPosition(
                  phase,
                  targets[phase]![idx]!,
                  targets[phase]![idx + 1]!,
                  targets[phase]![idx + 2]!,
                  time,
                  posA,
                );
                rotatedPosition(
                  nextPhase,
                  targets[nextPhase]![idx]!,
                  targets[nextPhase]![idx + 1]!,
                  targets[nextPhase]![idx + 2]!,
                  time,
                  posB,
                );
                posA.lerp(posB, blend);

                rotatedDir(
                  phase,
                  dirs[phase]![idx]!,
                  dirs[phase]![idx + 1]!,
                  dirs[phase]![idx + 2]!,
                  time,
                  dirA,
                );
                rotatedDir(
                  nextPhase,
                  dirs[nextPhase]![idx]!,
                  dirs[nextPhase]![idx + 1]!,
                  dirs[nextPhase]![idx + 2]!,
                  time,
                  dirB,
                );
                dirA.lerp(dirB, blend);

                dummy.position.copy(posA);
                if (dirA.lengthSq() > 0.0001) {
                  dir.copy(dirA).normalize();
                  dummy.quaternion.setFromUnitVectors(UP, dir);
                }
                const scale = 0.78 + hash(i, 9) * 0.65;
                dummy.scale.setScalar(scale);
                dummy.updateMatrix();
                field.mesh.setMatrixAt(i, dummy.matrix);
              }
              field.mesh.instanceMatrix.needsUpdate = true;

              // Beacon prisms sample the first N needles positions with a lift.
              for (let b = 0; b < beaconCount; b += 1) {
                const idx = (b * Math.floor(count / beaconCount)) * 3;
                rotatedPosition(
                  phase,
                  targets[phase]![idx]!,
                  targets[phase]![idx + 1]!,
                  targets[phase]![idx + 2]!,
                  time,
                  posA,
                );
                rotatedPosition(
                  nextPhase,
                  targets[nextPhase]![idx]!,
                  targets[nextPhase]![idx + 1]!,
                  targets[nextPhase]![idx + 2]!,
                  time,
                  posB,
                );
                posA.lerp(posB, blend);
                dummy.position.copy(posA);
                dummy.rotation.set(time * 0.7 + b, time * 0.5 + b * 0.6, 0);
                const pulse = 0.85 + Math.sin(time * 1.8 + b * 1.3) * 0.25;
                dummy.scale.setScalar(pulse);
                dummy.updateMatrix();
                beaconMesh.setMatrixAt(b, dummy.matrix);
              }
              beaconMesh.instanceMatrix.needsUpdate = true;

              // Camera drift.
              camera.position.x = pointer.x * 0.34 + Math.sin(time * 0.08) * 0.12;
              camera.position.y = 0.1 - pointer.y * 0.24 + Math.sin(time * 0.1 + 0.4) * 0.06;
              camera.position.z = baseZ;
              camera.lookAt(0, 0, 0);

              if (camera.aspect !== lastWidth / Math.max(1, lastHeight)) {
                enforceFraming(lastWidth, lastHeight);
              }
            },
          };
        },
      });
      controllerRef.current = controller;
      cleanup = () => controller.dispose();
    } catch (error) {
      const message = error instanceof Error ? error.message : "WebGL scene failed to start.";
      callbacks.current.onFail?.(message);
      return;
    }

    return () => {
      if (cleanup) cleanup();
      controllerRef.current = null;
    };
    // The scene boots once; activity and playback are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setActive(active);
    controllerRef.current?.setPlaying(playing);
  }, [active, playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleLost = (event: Event) => {
      event.preventDefault();
      callbacks.current.onFail?.("WebGL context lost.");
    };
    canvas.addEventListener("webglcontextlost", handleLost as EventListener);
    return () => canvas.removeEventListener("webglcontextlost", handleLost as EventListener);
  }, []);

  return <canvas ref={canvasRef} className="atelier-canvas" aria-hidden="true" />;
}
