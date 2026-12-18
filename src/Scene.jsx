import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, Sparkles, Stars } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer, Pixelation, Vignette } from "@react-three/postprocessing";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";
import * as THREE from "three";
import { scrollState } from "./lib/scrollState.js";

const isSmallScreen =
  typeof window !== "undefined" && window.matchMedia("(max-width: 859px)").matches;
const isLowPowerDevice =
  typeof navigator !== "undefined" &&
  ((typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4) ||
    (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4));
const PARTICLE_COUNT = isSmallScreen ? 9000 : 16000;
const PRISM_COUNT = isSmallScreen || isLowPowerDevice ? 4 : 8;
const TAU = Math.PI * 2;
const rand = () => Math.random() - 0.5;

function buildShape(fn) {
  const arr = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    arr.set(fn(i / PARTICLE_COUNT, i), i * 3);
  }
  return arr;
}

const seeds = new Float32Array(PARTICLE_COUNT);
for (let i = 0; i < PARTICLE_COUNT; i += 1) seeds[i] = Math.random();

const eyeCloud = buildShape((_, i) => {
  const u = Math.random() * 2 - 1;
  const lid = (1 - u * u) * 1.25;
  if (i % 3 === 0) {
    const a = Math.random() * TAU;
    const d = 0.42 + Math.random() * 0.52;
    return [Math.cos(a) * d, Math.sin(a) * d, rand() * 0.3];
  }
  return [u * 2.8, (i % 2 ? lid : -lid) + rand() * 0.14, rand() * 0.42];
});

const galaxyCloud = buildShape((_, i) => {
  const d = Math.random() * 3.4;
  const a = ((i % 4) * TAU) / 4 + d * 1.65 + rand() * 0.5;
  return [Math.cos(a) * d, rand() * 0.28, Math.sin(a) * d];
});

const knotCloud = buildShape((t) => {
  const a = t * TAU;
  const d = 1.55 + 0.62 * Math.cos(3 * a);
  return [
    d * Math.cos(2 * a) + rand() * 0.28,
    d * Math.sin(2 * a) + rand() * 0.28,
    Math.sin(3 * a) + rand() * 0.28,
  ];
});

const globeCloud = buildShape((t, i) => {
  const y = 1 - 2 * t;
  const d = Math.sqrt(Math.max(0, 1 - y * y));
  const a = i * 2.39996;
  return [Math.cos(a) * d * 2.25, y * 2.25, Math.sin(a) * d * 2.25];
});

const crystalCloud = buildShape((t, i) => {
  const y = 1 - 2 * t;
  const ring = Math.sqrt(Math.max(0, 1 - y * y));
  const a = i * 2.39996;
  const facet = 1 + 0.16 * Math.cos(5 * a) * Math.sin(y * Math.PI * 3);
  const r = 2.05 * facet;
  return [Math.cos(a) * ring * r, y * r, Math.sin(a) * ring * r];
});

const waveCloud = buildShape((t) => {
  const x = (t - 0.5) * 6.2;
  const u = t * TAU * 5;
  return [x, Math.sin(u) * 0.68 + rand() * 0.14, Math.cos(u * 0.48) * 1.1 + rand() * 0.18];
});

const portalCloud = buildShape(() => {
  const a = Math.random() * TAU;
  const z = rand() * 4.2;
  const r = 1.12 + 0.34 * Math.sin(z * 2.2) + Math.random() * 0.16;
  return [Math.cos(a) * r, Math.sin(a) * r, z];
});

const constellationCloud = buildShape((_, i) => {
  const node = i % 9;
  const a = (node * TAU) / 9;
  const center = [Math.cos(a) * 2.35, Math.sin(a * 2) * 0.55, Math.sin(a) * 1.6];
  const radius = Math.random() ** 0.7 * 0.3;
  const theta = Math.random() * TAU;
  const phi = Math.acos(rand() * 2);
  return [
    center[0] + Math.sin(phi) * Math.cos(theta) * radius,
    center[1] + Math.cos(phi) * radius,
    center[2] + Math.sin(phi) * Math.sin(theta) * radius,
  ];
});

/* Finale: a double helix spiralling up through the scene. */
const helixCloud = buildShape((t, i) => {
  const strand = i % 2;
  const a = t * TAU * 3.1 + strand * Math.PI;
  const r = 1.05 + 0.28 * Math.sin(t * TAU * 2.4);
  return [
    Math.cos(a) * r + rand() * 0.08,
    (t - 0.5) * 5.4,
    Math.sin(a) * r + rand() * 0.08,
  ];
});

/* Coda: a Möbius ribbon — the loop the whole scroll resolves into. */
const mobiusCloud = buildShape((t) => {
  const u = t * TAU;
  const v = (Math.random() - 0.5) * 1.7;
  const r = 1.9 + v * Math.cos(u / 2);
  return [r * Math.cos(u), v * Math.sin(u / 2) * 0.9, r * Math.sin(u)];
});

const vertexShader = /* glsl */ `
  attribute vec3 b;
  attribute vec3 c;
  attribute vec3 d;
  attribute vec3 e;
  attribute vec3 f;
  attribute vec3 g;
  attribute vec3 h;
  attribute vec3 i;
  attribute vec3 j;
  attribute float seed;
  uniform float p;
  uniform float time;
  uniform float vel;
  uniform vec2 m;
  varying float mixv;
  varying float vDepth;
  varying float vTwinkle;

  void main() {
    vec3 x = position;
    x = mix(x, b, smoothstep(0.0, 1.0, p));
    x = mix(x, c, smoothstep(1.0, 2.0, p));
    x = mix(x, d, smoothstep(2.0, 3.0, p));
    x = mix(x, e, smoothstep(3.0, 4.0, p));
    x = mix(x, f, smoothstep(4.0, 5.0, p));
    x = mix(x, g, smoothstep(5.0, 6.0, p));
    x = mix(x, h, smoothstep(6.0, 7.0, p));
    x = mix(x, i, smoothstep(7.0, 8.0, p));
    x = mix(x, j, smoothstep(8.0, 9.0, p));

    float burst = sin(fract(p) * 3.14159265);
    x += burst * (0.14 + 0.06 * vel) * sin(x.yzx * 1.7 + time * 0.45 + seed * 2.0);
    x += 0.018 * sin(x.zxy * 2.4 + time * 0.55);

    float swirl = (0.05 + 0.34 * vel) * sin(time * 0.4 + x.y * 0.55 + seed * 6.2831853);
    float cs = cos(swirl);
    float sn = sin(swirl);
    x.xz = mat2(cs, -sn, sn, cs) * x.xz;

    vec2 delta = x.xy - m;
    float dist = length(delta);
    x.xy += 0.16 * normalize(delta + vec2(0.001)) * (1.0 - smoothstep(0.0, 1.35, dist));

    float twinkle = 0.65 + 0.35 * sin(time * (1.1 + seed * 2.4) + seed * 42.0);

    mixv = clamp(x.x * 0.22 + 0.5, 0.0, 1.0);
    vec4 mvPosition = modelViewMatrix * vec4(x, 1.0);
    vDepth = clamp(-mvPosition.z / 12.0, 0.0, 1.0);
    vTwinkle = twinkle;
    gl_PointSize = clamp((23.0 + 3.0 * vel) / max(-mvPosition.z, 0.5), 1.5, 10.0) * (0.9 + 0.2 * twinkle);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform vec3 uC;
  varying float mixv;
  varying float vDepth;
  varying float vTwinkle;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 base = mix(uA, uB, smoothstep(0.0, 1.0, mixv));
    base = mix(base, uC, smoothstep(0.72, 1.0, vDepth) * 0.4);
    gl_FragColor = vec4(base * (1.45 + 0.35 * vTwinkle), a * 0.84 * (0.55 + 0.45 * vTwinkle));
  }
`;

/* Per-chapter particle palette: [coral/primary, secondary, accent]. */
const particlePalettes = [
  ["#ff8066", "#a99bff", "#9fe6d4"],
  ["#ff9b83", "#c7a2ed", "#f2f1ee"],
  ["#83cce2", "#a99bff", "#ff8066"],
  ["#ff8066", "#f0ad88", "#a99bff"],
  ["#9fe6d4", "#83cce2", "#9fe6d4"],
  ["#c7a2ed", "#ff8066", "#f2c4a8"],
  ["#f0ad88", "#ff8066", "#9fe6d4"],
].map((set) => set.map((hex) => new THREE.Color(hex)));

function makeEyeShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.27, 0);
  s.bezierCurveTo(-0.65, 0.8, 0.65, 0.8, 1.27, 0);
  s.bezierCurveTo(0.65, -0.8, -0.65, -0.8, -1.27, 0);
  return s;
}

function EyeSculpture({ progress, still }) {
  const root = useRef();
  const ringA = useRef();
  const ringB = useRef();
  const ringMaterial = useRef();
  const ringColorTarget = useRef(new THREE.Color("#9fe6d4"));
  const ringPalette = useMemo(() => particlePalettes.map((palette) => palette[2]), []);

  const eyeGeometry = useMemo(
    () =>
      new THREE.ExtrudeGeometry(makeEyeShape(), {
        depth: 0.16,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: 0.065,
        bevelThickness: 0.075,
        curveSegments: 48,
      }),
    [],
  );

  useFrame((state, dt) => {
    if (!root.current) return;
    const t = still ? 0 : state.clock.elapsedTime;
    const p = progress.current;
    const paletteProgress = THREE.MathUtils.clamp(p, 0, 1) * (ringPalette.length - 1);
    const paletteIndex = Math.min(ringPalette.length - 2, Math.floor(paletteProgress));
    ringColorTarget.current
      .copy(ringPalette[paletteIndex])
      .lerp(ringPalette[paletteIndex + 1], paletteProgress - paletteIndex);
    if (ringMaterial.current) {
      const colorBlend = still ? 1 : 1 - Math.exp(-dt * 2.6);
      ringMaterial.current.color.lerp(ringColorTarget.current, colorBlend);
      ringMaterial.current.emissive.lerp(ringColorTarget.current, colorBlend);
      const scrollEnergy = still ? 0 : THREE.MathUtils.clamp(Math.abs(scrollState.velocity) / 60, 0, 1);
      const targetRoughness = still ? 0.18 : 0.18 - scrollEnergy * 0.07;
      ringMaterial.current.roughness = THREE.MathUtils.damp(
        ringMaterial.current.roughness,
        targetRoughness,
        3.8,
        dt,
      );
    }

    // Keep the eye clearly to the right of the name while pulling the hero
    // focal point inward from the far edge.
    const openingOffset = Math.min(0.86, state.viewport.width * 0.09);
    const heroClearance = 1 - THREE.MathUtils.smoothstep(p, 0, 0.22);
    const targetX = THREE.MathUtils.lerp(0.72, 0.0, Math.min(1, p * 2.2)) + openingOffset * heroClearance;
    const targetY = THREE.MathUtils.lerp(0.05, 0.35, p);
    const targetScale = THREE.MathUtils.lerp(0.88, 0.48, Math.min(1, p * 1.6));

    root.current.position.x = THREE.MathUtils.damp(root.current.position.x, targetX, 3, dt);
    root.current.position.y = THREE.MathUtils.damp(
      root.current.position.y,
      targetY + Math.sin(t * 0.8) * 0.06,
      3,
      dt,
    );
    root.current.scale.setScalar(
      THREE.MathUtils.damp(root.current.scale.x, targetScale, 3, dt),
    );
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      state.pointer.x * 0.38 + Math.sin(t * 0.35) * 0.22 + p * 1.4,
      2.6,
      dt,
    );
    root.current.rotation.x = THREE.MathUtils.damp(
      root.current.rotation.x,
      -state.pointer.y * 0.24 + Math.cos(t * 0.3) * 0.08,
      2.6,
      dt,
    );

    if (ringA.current && ringB.current) {
      const motionProgress = still ? 0 : p;
      ringA.current.rotation.z = -0.36 + t * 0.18 + motionProgress * TAU * 0.4;
      ringB.current.rotation.z = 0.74 - t * 0.12 - motionProgress * TAU * 0.52;
    }
  });

  return (
    <Float speed={still ? 0 : 1.4} rotationIntensity={still ? 0 : 0.18} floatIntensity={still ? 0 : 0.35}>
      <group ref={root} position={[0.72, 0.05, -0.4]} scale={0.88}>
        <mesh geometry={eyeGeometry} position={[0, 0, -0.11]}>
          <meshPhysicalMaterial
            color="#14141a"
            metalness={0.92}
            roughness={0.16}
            clearcoat={1}
            clearcoatRoughness={0.1}
            envMapIntensity={1.6}
          />
        </mesh>

        <mesh position={[0, 0, 0.12]} scale={[1.15, 0.82, 0.42]}>
          <sphereGeometry args={[0.49, 48, 36]} />
          <meshPhysicalMaterial
            color="#5b496e"
            metalness={0.7}
            roughness={0.18}
            clearcoat={1}
            iridescence={0.8}
            iridescenceIOR={1.3}
          />
        </mesh>

        <mesh position={[0, 0, 0.48]}>
          <torusGeometry args={[0.36, 0.068, 20, 96]} />
          <meshPhysicalMaterial
            ref={ringMaterial}
            color="#9fe6d4"
            emissive="#9fe6d4"
            emissiveIntensity={0.9}
            metalness={0.76}
            roughness={0.18}
            clearcoat={0.9}
            clearcoatRoughness={0.08}
            iridescence={0.5}
            iridescenceIOR={1.3}
            iridescenceThicknessRange={[120, 420]}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0, 0, 0.51]} scale={[0.75, 0.77, 0.25]}>
          <sphereGeometry args={[0.35, 48, 36]} />
          <meshPhysicalMaterial color="#070709" metalness={0.6} roughness={0.05} clearcoat={1} />
        </mesh>

        <mesh position={[-0.1, 0.15, 0.61]}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshBasicMaterial color="#f2f1ee" toneMapped={false} />
        </mesh>
        <mesh position={[0.15, -0.16, 0.59]}>
          <sphereGeometry args={[0.028, 16, 16]} />
          <meshBasicMaterial color="#ff8066" toneMapped={false} />
        </mesh>

        <mesh ref={ringA} rotation={[0.38, 0.22, -0.36]} position={[0.02, 0.01, 0.04]}>
          <torusGeometry args={[1.6, 0.008, 8, 140]} />
          <meshBasicMaterial color="#e2dfd8" transparent opacity={0.55} />
        </mesh>
        <mesh ref={ringB} rotation={[0.78, -0.25, 0.74]} position={[0, 0, 0.02]}>
          <torusGeometry args={[1.82, 0.007, 8, 140]} />
          <meshBasicMaterial color="#9fe6d4" transparent opacity={0.48} />
        </mesh>
      </group>
    </Float>
  );
}

function MorphField({ progress, still, stageIndex }) {
  const ref = useRef();
  const spin = useRef(0);
  const uniforms = useMemo(
    () => ({
      p: { value: 0 },
      time: { value: 0 },
      vel: { value: 0 },
      m: { value: new THREE.Vector2(9, 9) },
      uA: { value: particlePalettes[0][0].clone() },
      uB: { value: particlePalettes[0][1].clone() },
      uC: { value: particlePalettes[0][2].clone() },
    }),
    [],
  );

  useFrame(({ pointer, viewport, camera }, dt) => {
    const k = progress.current * 9;
    uniforms.p.value = THREE.MathUtils.damp(uniforms.p.value, k, 4, dt);
    if (!still) uniforms.time.value += dt;

    const energy = still ? 0 : Math.min(Math.abs(scrollState.velocity) / 14, 1);
    uniforms.vel.value = THREE.MathUtils.damp(uniforms.vel.value, energy, 6, dt);

    const target = particlePalettes[stageIndex] || particlePalettes[0];
    const blend = 1 - Math.exp(-3.2 * dt);
    uniforms.uA.value.lerp(target[0], blend);
    uniforms.uB.value.lerp(target[1], blend);
    uniforms.uC.value.lerp(target[2], blend);

    uniforms.m.value.set((pointer.x * viewport.width) / 2, (pointer.y * viewport.height) / 2);

    spin.current = THREE.MathUtils.damp(
      spin.current,
      still ? 0 : THREE.MathUtils.clamp(scrollState.velocity * 0.02, -1.3, 1.3),
      4,
      dt,
    );

    if (ref.current) {
      const openingOffset = Math.min(3.8, viewport.width * 0.35);
      const heroClearance = 1 - THREE.MathUtils.smoothstep(progress.current, 0, 0.22);
      const openingScale = THREE.MathUtils.lerp(0.9, 1, 1 - heroClearance);
      ref.current.rotation.x = -Math.sin((Math.min(uniforms.p.value, 2) * Math.PI) / 2) * -0.85;
      ref.current.rotation.y =
        pointer.x * 0.25 + Math.sin(uniforms.time.value * 0.2) * 0.22 + spin.current * 0.6;
      ref.current.rotation.z = spin.current * 0.14;
      ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, openingOffset * heroClearance, 2.6, dt);
      ref.current.scale.setScalar(Math.min(1.05, viewport.width / 5.8) * openingScale);
    }
    const chapter = progress.current * Math.PI * 2;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, Math.sin(chapter) * 0.2, 1.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, Math.cos(chapter * 0.5) * 0.12, 1.5, dt);
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      7.2 - Math.sin((uniforms.p.value * Math.PI) / 9) * 0.55 - uniforms.vel.value * 0.12,
      2.2,
      dt,
    );
    const targetFov = 44 + uniforms.vel.value * 1.2;
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
      camera.updateProjectionMatrix();
    }
    camera.lookAt(0, 0, 0);
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[eyeCloud, 3]} />
        <bufferAttribute attach="attributes-b" args={[galaxyCloud, 3]} />
        <bufferAttribute attach="attributes-c" args={[knotCloud, 3]} />
        <bufferAttribute attach="attributes-d" args={[globeCloud, 3]} />
        <bufferAttribute attach="attributes-e" args={[crystalCloud, 3]} />
        <bufferAttribute attach="attributes-f" args={[waveCloud, 3]} />
        <bufferAttribute attach="attributes-g" args={[portalCloud, 3]} />
        <bufferAttribute attach="attributes-h" args={[constellationCloud, 3]} />
        <bufferAttribute attach="attributes-i" args={[helixCloud, 3]} />
        <bufferAttribute attach="attributes-j" args={[mobiusCloud, 3]} />
        <bufferAttribute attach="attributes-seed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * OrbitalChoir — a slow gyroscopic ring-formation of ember pearls that
 * counter-rotates behind the morph field. Always present, breathing with
 * scroll progress, so every chapter shares one spatial "stage".
 */
function OrbitalChoir({ progress, still }) {
  const group = useRef();
  const pearls = useRef();
  const COUNT = 168;

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const palette = [
      new THREE.Color("#ff8066"),
      new THREE.Color("#a99bff"),
      new THREE.Color("#9fe6d4"),
      new THREE.Color("#67e8f9"),
    ];
    for (let idx = 0; idx < COUNT; idx += 1) {
      const ringIdx = idx % 3;
      const a = (idx / Math.floor(COUNT / 3)) * TAU + ringIdx * 0.9;
      const radius = 3.1 + ringIdx * 0.55;
      pos.set(
        [Math.cos(a) * radius, Math.sin(a) * radius * 0.62, Math.sin(a * 2 + ringIdx) * 0.45],
        idx * 3,
      );
      const c = palette[(idx + ringIdx) % palette.length];
      col.set([c.r, c.g, c.b], idx * 3);
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((state, dt) => {
    void dt;
    if (!group.current) return;
    const t = still ? 0 : state.clock.elapsedTime;
    const p = progress.current;
    group.current.rotation.z = t * 0.045 + p * 1.6;
    group.current.rotation.x = Math.sin(t * 0.11 + p * 3.2) * 0.34;
    group.current.rotation.y = Math.cos(t * 0.09) * 0.22 - p * 0.8;
    const breathe = 1 + Math.sin(t * 0.28) * 0.008;
    group.current.scale.setScalar(breathe);
    if (pearls.current) pearls.current.rotation.z = -t * 0.07;
  });

  return (
    <group ref={group} position={[0, 0, -1.6]}>
      <points ref={pearls} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.055}
          vertexColors
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <mesh rotation={[0.4, 0.2, -0.2]}>
        <torusGeometry args={[3.1, 0.004, 8, 180]} />
        <meshBasicMaterial color="#f4f1ea" transparent opacity={0.22} />
      </mesh>
      <mesh rotation={[-0.25, 0.5, 0.6]}>
        <torusGeometry args={[3.65, 0.003, 8, 180]} />
        <meshBasicMaterial color="#ff8066" transparent opacity={0.16} />
      </mesh>
    </group>
  );
}

/** A lightweight orbital accent for the About-to-Work transition. */
function IdeaOrbit({ progress, still }) {
  const group = useRef();
  const prisms = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, dt) => {
    if (!group.current || !prisms.current) return;
    const p = progress.current;
    const reveal =
      THREE.MathUtils.smoothstep(p, 0.1, 0.17) *
      (1 - THREE.MathUtils.smoothstep(p, 0.26, 0.34));
    const targetScale = reveal * 0.72;
    const t = still ? 0 : state.clock.elapsedTime;
    if (targetScale < 0.001 && group.current.scale.x < 0.01) {
      group.current.scale.setScalar(0);
      return;
    }

    group.current.scale.setScalar(
      still ? targetScale : THREE.MathUtils.damp(group.current.scale.x, targetScale, 3.8, dt),
    );
    group.current.position.set(
      Math.min(3.1, state.viewport.width * 0.34),
      1.25 + (still ? 0 : Math.sin(t * 0.3) * 0.06),
      -2.6,
    );
    group.current.rotation.set(
      still ? 0.12 : Math.sin(t * 0.16) * 0.08,
      p * 0.35 + (still ? 0 : t * 0.08 + scrollState.velocity * 0.002),
      still ? 0 : Math.sin(t * 0.12) * 0.04,
    );

    for (let i = 0; i < PRISM_COUNT; i += 1) {
      const angle = (i / PRISM_COUNT) * TAU + t * 0.18 + p * 0.45;
      const radius = 0.92 + Math.sin(t * 0.42 + i) * 0.06;
      dummy.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle * 2) * 0.16,
        Math.sin(angle) * 0.28,
      );
      dummy.rotation.set(angle * 0.35, t * 0.28 + i, angle * 0.2);
      dummy.scale.setScalar(0.72 + Math.sin(t * 0.5 + i) * 0.08);
      dummy.updateMatrix();
      prisms.current.setMatrixAt(i, dummy.matrix);
    }
    prisms.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group} position={[0, 0, -2.6]} scale={0.001}>
      <mesh rotation={[0.55, 0.15, 0.15]}>
        <torusGeometry args={[1.05, 0.005, 6, 96]} />
        <meshBasicMaterial color="#a99bff" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh rotation={[-0.4, 0.3, 0.4]}>
        <torusGeometry args={[1.24, 0.003, 6, 96]} />
        <meshBasicMaterial color="#9fe6d4" transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <instancedMesh ref={prisms} args={[undefined, undefined, PRISM_COUNT]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial
          color="#c4b8ff"
          emissive="#593d82"
          emissiveIntensity={0.3}
          metalness={0.65}
          roughness={0.26}
        />
      </instancedMesh>
    </group>
  );
}

const lightChapters = ["#a99bff", "#c7a2ed", "#ff8066", "#83cce2", "#9fe6d4", "#b79be5", "#f0ad88"];

function MovingLights({ progress, still, stageIndex }) {
  const violet = useRef();
  const warm = useRef();
  const lastChapter = useRef(-1);
  const coolTarget = useRef(new THREE.Color(lightChapters[0]));
  const warmTarget = useRef(new THREE.Color("#ff8066"));

  useFrame((state, dt) => {
    const t = still ? 0 : state.clock.elapsedTime;
    const p = progress.current;
    if (violet.current) {
      violet.current.position.set(
        -3.2 + Math.sin(t * 0.27 + p * TAU) * 1.5,
        1.8 + Math.cos(t * 0.22) * 1.2,
        1.8 + Math.sin(t * 0.19) * 1.1,
      );
    }
    if (warm.current) {
      warm.current.position.set(
        2.7 + Math.cos(t * 0.2 + p * TAU) * 1.4,
        -1.3 + Math.sin(t * 0.29) * 1.5,
        1.2 + Math.cos(t * 0.23) * 1.2,
      );
    }
    if (lastChapter.current !== stageIndex) {
      coolTarget.current.set(lightChapters[stageIndex] || lightChapters[0]);
      warmTarget.current.set(stageIndex > 4 ? "#f0ad88" : "#ff8066");
      lastChapter.current = stageIndex;
    }
    if (violet.current) violet.current.color.lerp(coolTarget.current, 1 - Math.exp(-dt * 1.6));
    if (warm.current) warm.current.color.lerp(warmTarget.current, 1 - Math.exp(-dt * 1.6));
  });

  return (
    <>
      <pointLight ref={violet} intensity={22} distance={12} decay={2} />
      <pointLight ref={warm} intensity={14} distance={10} decay={2} />
    </>
  );
}

/**
 * ConstellationLinks — a glowing scribe-line network joining the nine
 * constellation nodes (Vanta NET / globe-arc pattern). It brightens
 * only while the constellation chapter owns the stage, tying the
 * particle morph to a hand-drawn star chart.
 */
function ConstellationLinks({ progress, still }) {
  const matRef = useRef();
  const groupRef = useRef();

  const geometry = useMemo(() => {
    const nodes = Array.from({ length: 9 }, (_, node) => {
      const a = (node * TAU) / 9;
      return [Math.cos(a) * 2.35, Math.sin(a * 2) * 0.55, Math.sin(a) * 1.6];
    });
    const pairs = [];
    nodes.forEach((node, i) => {
      pairs.push(node, nodes[(i + 1) % 9]);
      pairs.push(node, nodes[(i + 4) % 9]);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pairs.flat(), 3));
    return geo;
  }, []);

  useFrame((state, dt) => {
    const p = progress.current;
    const reveal =
      THREE.MathUtils.smoothstep(p, 0.58, 0.68) * (1 - THREE.MathUtils.smoothstep(p, 0.8, 0.9));
    if (matRef.current) {
      matRef.current.opacity = THREE.MathUtils.damp(matRef.current.opacity, reveal * 0.55, 3.5, dt);
    }
    if (groupRef.current && !still) {
      groupRef.current.rotation.y += dt * 0.045;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.18) * 0.1;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, -0.6]} scale={0.92}>
      <lineSegments geometry={geometry} frustumCulled={false}>
        <lineBasicMaterial ref={matRef} color="#9fe6d4" transparent opacity={0} depthWrite={false} />
      </lineSegments>
    </group>
  );
}

function RelicStages({ progress, still }) {
  const archive = useRef();
  const system = useRef();
  const portal = useRef();
  const constellation = useRef();
  const horizon = useRef();

  useFrame((state, dt) => {
    const p = progress.current;
    const reveal = (start, end) => THREE.MathUtils.smoothstep(p, start, start + 0.1) *
      (1 - THREE.MathUtils.smoothstep(p, end - 0.1, end));
    const t = still ? 0 : state.clock.elapsedTime;
    const animate = (ref, weight, speed, y) => {
      if (!ref.current) return;
      ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, weight, 3.5, dt));
      ref.current.rotation.y += dt * (still ? 0 : speed);
      ref.current.rotation.x = Math.sin(t * 0.22 + y) * 0.12;
      ref.current.position.y = y + Math.sin(t * 0.6 + y) * 0.09;
    };
    animate(archive, reveal(0.06, 0.42), 0.13, 1.1);
    animate(system, reveal(0.2, 0.49), -0.16, -1.1);
    animate(portal, reveal(0.4, 0.7), 0.11, 0.8);
    animate(constellation, reveal(0.58, 0.86), -0.1, -0.8);
    animate(horizon, reveal(0.77, 1), 0.14, 0.9);
  });

  return (
    <>
      <group ref={archive} position={[-2.75, 1.1, -1.9]}>
        <mesh rotation={[0.4, 0.2, 0.25]}>
          <torusKnotGeometry args={[0.68, 0.012, 180, 12, 2, 5]} />
          <meshBasicMaterial color="#ff8066" transparent opacity={0.7} />
        </mesh>
        <mesh rotation={[Math.PI / 2.7, 0.3, 0]}>
          <torusGeometry args={[0.94, 0.009, 8, 120]} />
          <meshBasicMaterial color="#9fe6d4" transparent opacity={0.48} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <icosahedronGeometry args={[0.24, 2]} />
          <meshPhysicalMaterial color="#ff8066" metalness={0.72} roughness={0.16} emissive="#3b3d40" emissiveIntensity={0.55} />
        </mesh>
      </group>

      <group ref={system} position={[2.8, -1.1, -2.4]}>
        <mesh rotation={[0.55, 0.2, 0.4]}>
          <icosahedronGeometry args={[0.8, 1]} />
          <meshBasicMaterial color="#a99bff" wireframe transparent opacity={0.48} />
        </mesh>
        <mesh rotation={[1.1, 0.3, 0.2]}>
          <torusGeometry args={[1.05, 0.008, 8, 128]} />
          <meshBasicMaterial color="#f1efe8" transparent opacity={0.55} />
        </mesh>
        <mesh rotation={[0.2, 1.2, 0.4]}>
          <torusGeometry args={[1.22, 0.006, 8, 128]} />
          <meshBasicMaterial color="#ff8066" transparent opacity={0.4} />
        </mesh>
        <mesh position={[0.82, 0.1, 0.12]}>
          <octahedronGeometry args={[0.1, 1]} />
          <meshBasicMaterial color="#9fe6d4" toneMapped={false} />
        </mesh>
      </group>

      <group ref={portal} position={[-2.7, 0.8, -2.2]}>
        <mesh rotation={[0, 0.35, 0.38]}>
          <torusGeometry args={[0.84, 0.018, 12, 128]} />
          <meshBasicMaterial color="#ff8066" transparent opacity={0.72} />
        </mesh>
        <mesh rotation={[0, -0.35, -0.38]} scale={[0.78, 1.18, 0.78]}>
          <torusGeometry args={[0.84, 0.009, 8, 128]} />
          <meshBasicMaterial color="#9fe6d4" transparent opacity={0.5} />
        </mesh>
        <mesh>
          <dodecahedronGeometry args={[0.3, 1]} />
          <meshPhysicalMaterial color="#6e63a6" metalness={0.8} roughness={0.2} clearcoat={1} />
        </mesh>
      </group>

      <group ref={constellation} position={[2.65, 0.75, -2.7]}>
        <mesh rotation={[0.45, 0.2, 0.4]}>
          <icosahedronGeometry args={[0.95, 1]} />
          <meshBasicMaterial color="#c4b8ff" wireframe transparent opacity={0.3} />
        </mesh>
        <mesh rotation={[1.1, 0.5, 0.2]}>
          <torusGeometry args={[1.24, 0.007, 6, 128]} />
          <meshBasicMaterial color="#9fe6d4" transparent opacity={0.5} />
        </mesh>
        <mesh rotation={[0.2, -0.6, 0.8]}>
          <torusGeometry args={[1.42, 0.005, 6, 128]} />
          <meshBasicMaterial color="#ff8066" transparent opacity={0.36} />
        </mesh>
        <mesh position={[0.5, 0.48, 0.1]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#f2f1ee" toneMapped={false} />
        </mesh>
        <mesh position={[-0.92, -0.2, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color="#ff8066" toneMapped={false} />
        </mesh>
      </group>

      <group ref={horizon} position={[-2.35, 0.9, -2.4]}>
        <mesh>
          <sphereGeometry args={[0.62, 48, 48]} />
          <meshPhysicalMaterial
            color="#ffc078"
            emissive="#d84437"
            emissiveIntensity={1.15}
            metalness={0.28}
            roughness={0.22}
            clearcoat={1}
          />
        </mesh>
        <mesh rotation={[0.4, 0.15, -0.3]}>
          <torusGeometry args={[0.92, 0.012, 8, 128]} />
          <meshBasicMaterial color="#ff8066" transparent opacity={0.78} />
        </mesh>
        <mesh rotation={[0.9, -0.3, 0.52]}>
          <torusGeometry args={[1.1, 0.007, 6, 128]} />
          <meshBasicMaterial color="#f1e7cd" transparent opacity={0.46} />
        </mesh>
        <mesh position={[1.18, 0.25, 0.02]}>
          <sphereGeometry args={[0.13, 24, 24]} />
          <meshPhysicalMaterial color="#a99bff" metalness={0.8} roughness={0.18} emissive="#29204d" emissiveIntensity={0.45} />
        </mesh>
      </group>
    </>
  );
}

const atmospherePalettes = [
  ["#080b12", "#302e66", "#d96c63"],
  ["#080b12", "#3e326e", "#b79be5"],
  ["#080b12", "#17445c", "#ff8066"],
  ["#080b12", "#2c3476", "#c7a2ed"],
  ["#080b12", "#215a70", "#67e8f9"],
  ["#080b12", "#542c59", "#d96c73"],
  ["#080b12", "#59404a", "#f0ad88"],
];

/** A prismatic wake and three moving lights link every chapter into one scene. */
function TidalFilament({ progress, still }) {
  const rig = useRef();
  const runners = useRef([]);
  const paths = useMemo(() => [
    [[-5.1, -1.3, -3.2], [-3.5, 1.9, -3.8], [-1.2, -1.7, -3.5], [1.1, 1.7, -3.9], [3.5, -1.4, -3.4], [5.1, 1.2, -3.7]],
    [[-5.2, 1.1, -3.8], [-3.4, -1.8, -3.5], [-1.1, 1.8, -4.0], [1.3, -1.7, -3.6], [3.4, 1.5, -3.9], [5.2, -1.1, -3.4]],
    [[-4.7, 0, -4.2], [-2.7, 0.9, -3.8], [-0.8, -0.8, -3.7], [1.2, 0.8, -4.1], [3.1, -0.8, -3.8], [4.8, 0, -4.2]],
  ].map((points, index) => {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, "centripetal", 0.5);
    return { curve, geometry: new THREE.TubeGeometry(curve, 140, index === 2 ? 0.009 : 0.014, 7, false) };
  }), []);

  useFrame((state, dt) => {
    if (!rig.current) return;
    const t = still ? 0 : state.clock.elapsedTime;
    const p = progress.current;
    const scrollVelocity = still ? 0 : scrollState.velocity;
    const scrollEnergy = THREE.MathUtils.clamp(Math.abs(scrollVelocity) / 28, 0, 1);
    rig.current.rotation.y = THREE.MathUtils.damp(
      rig.current.rotation.y,
      Math.sin(t * 0.12) * 0.08 + (p - 0.5) * 0.16 + scrollVelocity * 0.0015,
      2.2,
      dt,
    );
    rig.current.rotation.z = THREE.MathUtils.damp(
      rig.current.rotation.z,
      Math.sin(t * 0.16) * 0.018 + THREE.MathUtils.clamp(scrollVelocity / 140, -0.035, 0.035),
      2,
      dt,
    );
    rig.current.position.y = THREE.MathUtils.damp(
      rig.current.position.y,
      Math.sin(t * 0.24) * 0.09 + Math.sin(p * TAU) * 0.045,
      2,
      dt,
    );
    runners.current.forEach((runner, index) => {
      if (!runner) return;
      const phase = still
        ? index / paths.length
        : THREE.MathUtils.euclideanModulo(p * 1.6 + t * 0.008 + index / paths.length, 1);
      runner.position.copy(paths[index].curve.getPointAt(phase));
      runner.scale.setScalar(
        0.96 + Math.sin(t * 0.8 + index * 2.2) * 0.025 + scrollEnergy * 0.1,
      );
    });
  });

  return (
    <group ref={rig}>
      {paths.map(({ geometry }, index) => (
        <mesh key={`strand-${index}`} geometry={geometry}>
          <meshBasicMaterial
            color={["#a99bff", "#ff8066", "#9fe6d4"][index]}
            transparent
            opacity={[0.16, 0.19, 0.14][index]}
            depthWrite={false}
          />
        </mesh>
      ))}
      {paths.map((_, index) => (
        <mesh key={`runner-${index}`} ref={(node) => { runners.current[index] = node; }}>
          <sphereGeometry args={[0.045, 20, 20]} />
          <meshBasicMaterial color={["#c4b8ff", "#fff1dd", "#9fe6d4"][index]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Pops bloom intensity briefly whenever the scroll chapter changes. */
function BloomPulse({ bloomRef, stageIndex, still }) {
  const prev = useRef(stageIndex);
  const energy = useRef(0);

  useFrame((_, dt) => {
    if (prev.current !== stageIndex) {
      prev.current = stageIndex;
      if (!still) energy.current = 1;
    }
    energy.current = THREE.MathUtils.damp(energy.current, 0, 2.4, dt);
    const fx = bloomRef.current;
    if (fx) fx.intensity = 0.62 + energy.current * 0.55;
  });

  return null;
}

/** Scroll-velocity pixel dissolve (reels pixelation/dissolve pattern):
 *  the frame pixelates while you fling through chapters, then settles
 *  back to a clean image as momentum decays. Zero when still. */
function VelocityPixelate({ pixelRef, still }) {
  const energy = useRef(0);

  useFrame((_, dt) => {
    const target = still ? 0 : THREE.MathUtils.clamp(Math.abs(scrollState.velocity) / 60, 0, 1);
    energy.current = THREE.MathUtils.damp(energy.current, target, 5, dt);
    const fx = pixelRef.current;
    if (fx) fx.granularity = energy.current * 5;
  });

  return null;
}

/** Measures average FPS after warm-up; degrades post FX once if the device struggles. */
function FpsWatcher({ still, onDegrade }) {
  const acc = useRef({ frames: 0, time: 0, done: false });

  useFrame((_, dt) => {
    if (still || acc.current.done) return;
    acc.current.frames += 1;
    acc.current.time += dt;
    if (acc.current.time >= 3.2) {
      acc.current.done = true;
      const fps = acc.current.frames / acc.current.time;
      if (fps < 42) onDegrade();
    }
  });

  return null;
}

export default function Scene({ progress, still, stageIndex = 0 }) {
  const [ready, setReady] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === "undefined" || document.visibilityState === "visible",
  );
  const bloomRef = useRef(null);
  const pixelRef = useRef(null);
  const palette = atmospherePalettes[stageIndex] || atmospherePalettes[0];
  const chromaticOffset = useMemo(() => new THREE.Vector2(0.0005, 0.0008), []);
  const frameloop = tabVisible ? "always" : "never";

  useEffect(() => {
    const updateVisibility = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  return (
    <div className={`scene ${ready ? "is-ready" : ""}`} aria-hidden="true">
      {/* This canvas has no frameloop prop, so unmount it while the tab is hidden. */}
      {tabVisible && (
        <ShaderGradientCanvas
          style={{ position: "absolute", inset: 0, opacity: 0.5 }}
          pixelDensity={0.75}
        >
          <ShaderGradient
            control="props"
            type="waterPlane"
            animate={still ? "off" : "on"}
            uSpeed={still ? 0 : 0.065 + stageIndex * 0.018}
            uStrength={2.45 + stageIndex * 0.18}
            uDensity={1.15}
            color1={palette[0]}
            color2={palette[1]}
            color3={palette[2]}
            grain="on"
            grainBlending={0.18}
            lightType="3d"
            cDistance={4.0}
            brightness={0.86}
          />
        </ShaderGradientCanvas>
      )}

      <Canvas
        dpr={isLowPowerDevice || isSmallScreen ? [1, 1.25] : [1, 1.6]}
        frameloop={frameloop}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 7.2], fov: 44 }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
        style={{ position: "absolute", inset: 0 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#000000", 0);
          setReady(true);
        }}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#e2dfd8" />
        <MovingLights progress={progress} still={still} stageIndex={stageIndex} />
        <fog attach="fog" args={["#07060b", 9, 26]} />
        <FpsWatcher still={still} onDegrade={() => setDegraded(true)} />

        <Environment resolution={128}>
          <Lightformer form="ring" intensity={2} color="#ff8066" position={[2, 2, 3]} scale={4} />
          <Lightformer form="rect" intensity={1.5} color="#a99bff" position={[-3, -1, 2]} scale={[5, 2, 1]} />
        </Environment>

        <BloomPulse bloomRef={bloomRef} stageIndex={stageIndex} still={still} />
        <VelocityPixelate pixelRef={pixelRef} still={still} />
        <TidalFilament progress={progress} still={still} />
        <RelicStages progress={progress} still={still} />
        <OrbitalChoir progress={progress} still={still} />
        <ConstellationLinks progress={progress} still={still} />
        <IdeaOrbit progress={progress} still={still} />
        <MorphField progress={progress} still={still} stageIndex={stageIndex} />
        <EyeSculpture progress={progress} still={still} />

        {!still && (
          <>
            <Stars
              radius={60}
              depth={40}
              count={degraded ? 300 : isSmallScreen ? 500 : 1100}
              factor={2.6}
              saturation={0.42}
              fade
              speed={0.6}
            />
            <Sparkles
              count={degraded ? 24 : isSmallScreen ? 50 : 90}
              scale={[10, 6, 4]}
              size={1.6}
              speed={0.25}
              opacity={0.45}
              color="#ff8066"
            />
            <Sparkles
              count={degraded ? 12 : isSmallScreen ? 30 : 60}
              scale={[12, 7, 5]}
              size={2.4}
              speed={0.16}
              opacity={0.35}
              color="#9fe6d4"
            />
          </>
        )}

        {!degraded && (
          <EffectComposer multisampling={0}>
            <Bloom
              ref={bloomRef}
              mipmapBlur
              luminanceThreshold={0.78}
              luminanceSmoothing={0.35}
              intensity={0.62}
            />
            <ChromaticAberration
              offset={chromaticOffset}
              radialModulation
              modulationOffset={0.42}
            />
            <Pixelation ref={pixelRef} granularity={0} />
            <Vignette eskil={false} offset={0.18} darkness={0.6} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
