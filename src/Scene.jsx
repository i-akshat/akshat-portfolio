import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";
import * as THREE from "three";

const PARTICLE_COUNT = 16000;
const TAU = Math.PI * 2;
const rand = () => Math.random() - 0.5;

function buildShape(fn) {
  const arr = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    arr.set(fn(i / PARTICLE_COUNT, i), i * 3);
  }
  return arr;
}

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

const vertexShader = /* glsl */ `
  attribute vec3 b;
  attribute vec3 c;
  attribute vec3 d;
  attribute vec3 e;
  attribute vec3 f;
  attribute vec3 g;
  attribute vec3 h;
  uniform float p;
  uniform float time;
  uniform vec2 m;
  varying float mixv;
  varying float vDepth;

  void main() {
    vec3 x = mix(position, b, smoothstep(0.0, 1.0, p));
    x = mix(x, c, smoothstep(1.0, 2.0, p));
    x = mix(x, d, smoothstep(2.0, 3.0, p));
    x = mix(x, e, smoothstep(3.0, 4.0, p));
    x = mix(x, f, smoothstep(4.0, 5.0, p));
    x = mix(x, g, smoothstep(5.0, 6.0, p));
    x = mix(x, h, smoothstep(6.0, 7.0, p));

    float burst = sin(fract(p) * 3.14159265);
    x += burst * 0.6 * sin(x.yzx * 1.7 + time * 0.65);
    x += 0.028 * sin(x.zxy * 3.0 + time * 0.85);

    vec2 delta = x.xy - m;
    float dist = length(delta);
    x.xy += 0.42 * normalize(delta + vec2(0.001)) * (1.0 - smoothstep(0.0, 1.35, dist));

    mixv = clamp(x.x * 0.22 + 0.5, 0.0, 1.0);
    vec4 mvPosition = modelViewMatrix * vec4(x, 1.0);
    vDepth = clamp(-mvPosition.z / 12.0, 0.0, 1.0);
    gl_PointSize = clamp(28.0 / max(-mvPosition.z, 0.5), 1.5, 11.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = /* glsl */ `
  varying float mixv;
  varying float vDepth;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 coral = vec3(1.0, 0.4, 0.28);
    vec3 violet = vec3(0.62, 0.55, 1.0);
    vec3 lime = vec3(0.85, 1.0, 0.42);
    vec3 base = mix(coral, violet, mixv);
    base = mix(base, lime, smoothstep(0.75, 1.0, vDepth) * 0.25);
    gl_FragColor = vec4(base * 1.25, a * 0.9);
  }
`;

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

    const targetX = THREE.MathUtils.lerp(1.45, 0.0, Math.min(1, p * 2.2));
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

    if (ringA.current && !still) {
      ringA.current.rotation.z += dt * 0.18;
      ringB.current.rotation.z -= dt * 0.12;
    }
  });

  return (
    <Float speed={still ? 0 : 1.4} rotationIntensity={still ? 0 : 0.18} floatIntensity={still ? 0 : 0.35}>
      <group ref={root} position={[1.45, 0.05, -0.4]} scale={0.88}>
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
          <meshStandardMaterial
            color="#d9ff6b"
            emissive="#b6ff3b"
            emissiveIntensity={1.45}
            metalness={0.3}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0, 0, 0.51]} scale={[0.75, 0.77, 0.25]}>
          <sphereGeometry args={[0.35, 48, 36]} />
          <meshPhysicalMaterial color="#070709" metalness={0.6} roughness={0.05} clearcoat={1} />
        </mesh>

        <mesh position={[-0.1, 0.15, 0.61]}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshBasicMaterial color="#fff8eb" toneMapped={false} />
        </mesh>
        <mesh position={[0.15, -0.16, 0.59]}>
          <sphereGeometry args={[0.028, 16, 16]} />
          <meshBasicMaterial color="#ff6547" toneMapped={false} />
        </mesh>

        <mesh ref={ringA} rotation={[0.38, 0.22, -0.36]} position={[0.02, 0.01, 0.04]}>
          <torusGeometry args={[1.6, 0.008, 8, 140]} />
          <meshBasicMaterial color="#f5edda" transparent opacity={0.55} />
        </mesh>
        <mesh ref={ringB} rotation={[0.78, -0.25, 0.74]} position={[0, 0, 0.02]}>
          <torusGeometry args={[1.82, 0.007, 8, 140]} />
          <meshBasicMaterial color="#d9ff6b" transparent opacity={0.48} />
        </mesh>
      </group>
    </Float>
  );
}

function MorphField({ progress, still }) {
  const ref = useRef();
  const uniforms = useMemo(
    () => ({
      p: { value: 0 },
      time: { value: 0 },
      m: { value: new THREE.Vector2(9, 9) },
    }),
    [],
  );

  useFrame(({ pointer, viewport, camera }, dt) => {
    const k = progress.current * 7;
    uniforms.p.value = THREE.MathUtils.damp(uniforms.p.value, k, 4, dt);
    if (!still) uniforms.time.value += dt;
    uniforms.m.value.set((pointer.x * viewport.width) / 2, (pointer.y * viewport.height) / 2);

    if (ref.current) {
      ref.current.rotation.x = -Math.sin((Math.min(uniforms.p.value, 2) * Math.PI) / 2) * -0.85;
      ref.current.rotation.y = pointer.x * 0.25 + Math.sin(uniforms.time.value * 0.2) * 0.22;
      ref.current.scale.setScalar(Math.min(1.05, viewport.width / 5.8));
    }
    const chapter = progress.current * Math.PI * 3;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, Math.sin(chapter) * 0.28, 1.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, Math.cos(chapter * 0.5) * 0.16, 1.5, dt);
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      7.2 - Math.sin(uniforms.p.value * Math.PI / 7) * 1.15,
      2.2,
      dt,
    );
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

const lightChapters = ["#9d7bff", "#c86be5", "#ff815d", "#76c7ea", "#91bc9b", "#ac84ff", "#ffad6d"];

function MovingLights({ progress, still, stageIndex }) {
  const violet = useRef();
  const warm = useRef();
  const lastChapter = useRef(-1);

  useFrame((state) => {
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
      if (violet.current) violet.current.color.set(lightChapters[stageIndex] || lightChapters[0]);
      if (warm.current) warm.current.color.set(stageIndex > 4 ? "#ffc078" : "#ff6547");
      lastChapter.current = stageIndex;
    }
  });

  return (
    <>
      <pointLight ref={violet} intensity={26} distance={12} decay={2} />
      <pointLight ref={warm} intensity={17} distance={10} decay={2} />
    </>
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
          <meshBasicMaterial color="#ff9a72" transparent opacity={0.7} />
        </mesh>
        <mesh rotation={[Math.PI / 2.7, 0.3, 0]}>
          <torusGeometry args={[0.94, 0.009, 8, 120]} />
          <meshBasicMaterial color="#d9ff6b" transparent opacity={0.48} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <icosahedronGeometry args={[0.24, 2]} />
          <meshPhysicalMaterial color="#ff6547" metalness={0.72} roughness={0.16} emissive="#6d2016" emissiveIntensity={0.55} />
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
          <meshBasicMaterial color="#ff6547" transparent opacity={0.4} />
        </mesh>
        <mesh position={[0.82, 0.1, 0.12]}>
          <octahedronGeometry args={[0.1, 1]} />
          <meshBasicMaterial color="#d9ff6b" toneMapped={false} />
        </mesh>
      </group>

      <group ref={portal} position={[-2.7, 0.8, -2.2]}>
        <mesh rotation={[0, 0.35, 0.38]}>
          <torusGeometry args={[0.84, 0.018, 12, 128]} />
          <meshBasicMaterial color="#ff8a66" transparent opacity={0.72} />
        </mesh>
        <mesh rotation={[0, -0.35, -0.38]} scale={[0.78, 1.18, 0.78]}>
          <torusGeometry args={[0.84, 0.009, 8, 128]} />
          <meshBasicMaterial color="#d9ff6b" transparent opacity={0.5} />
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
          <meshBasicMaterial color="#d9ff6b" transparent opacity={0.5} />
        </mesh>
        <mesh rotation={[0.2, -0.6, 0.8]}>
          <torusGeometry args={[1.42, 0.005, 6, 128]} />
          <meshBasicMaterial color="#ff856d" transparent opacity={0.36} />
        </mesh>
        <mesh position={[0.5, 0.48, 0.1]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#fff4cf" toneMapped={false} />
        </mesh>
        <mesh position={[-0.92, -0.2, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color="#ff6547" toneMapped={false} />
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
          <meshBasicMaterial color="#ff8a66" transparent opacity={0.78} />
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
  ["#090a0b", "#30235f", "#d95743"],
  ["#080916", "#452481", "#a52d81"],
  ["#080b10", "#17435b", "#8a5538"],
  ["#090b14", "#29297b", "#b35bce"],
  ["#080a11", "#215a70", "#87b6a2"],
  ["#10080d", "#542349", "#e0444f"],
  ["#120b13", "#63352f", "#ffc078"],
];

export default function Scene({ progress, still, stageIndex = 0 }) {
  const palette = atmospherePalettes[stageIndex] || atmospherePalettes[0];
  return (
    <div className="scene" aria-hidden="true">
      <ShaderGradientCanvas
        style={{ position: "absolute", inset: 0, opacity: 0.34 }}
        pixelDensity={0.75}
      >
        <ShaderGradient
          control="props"
          type="waterPlane"
          animate={still ? "off" : "on"}
          uSpeed={still ? 0 : 0.065 + stageIndex * 0.018}
          uStrength={2.1 + stageIndex * 0.2}
          uDensity={1.15}
          color1={palette[0]}
          color2={palette[1]}
          color3={palette[2]}
          grain="on"
          grainBlending={0.18}
          lightType="3d"
          cDistance={4.0}
          brightness={0.68}
        />
      </ShaderGradientCanvas>

      <Canvas
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, 7.2], fov: 44 }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
        style={{ position: "absolute", inset: 0 }}
        onCreated={({ gl }) => gl.setClearColor("#000000", 0)}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff1dc" />
        <MovingLights progress={progress} still={still} stageIndex={stageIndex} />

        <Environment resolution={128}>
          <Lightformer form="ring" intensity={2} color="#ff7a59" position={[2, 2, 3]} scale={4} />
          <Lightformer form="rect" intensity={1.5} color="#a99bff" position={[-3, -1, 2]} scale={[5, 2, 1]} />
        </Environment>

        <RelicStages progress={progress} still={still} />
        <MorphField progress={progress} still={still} />
        <EyeSculpture progress={progress} still={still} />

        {!still && (
          <Sparkles
            count={90}
            scale={[10, 6, 4]}
            size={1.6}
            speed={0.25}
            opacity={0.45}
            color="#f1efe8"
          />
        )}

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.82}
            luminanceSmoothing={0.35}
            intensity={0.55}
          />
          <Vignette eskil={false} offset={0.18} darkness={0.58} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
