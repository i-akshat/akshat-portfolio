import React, { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";
import * as THREE from "three";

function makeEyeShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.27, 0);
  shape.bezierCurveTo(-0.65, 0.8, 0.65, 0.8, 1.27, 0);
  shape.bezierCurveTo(0.65, -0.8, -0.65, -0.8, -1.27, 0);
  return shape;
}

function EyeSculpture() {
  const root = useRef();
  const { pointer } = useThree();
  const eyeShape = useMemo(makeEyeShape, []);
  const eyeGeometry = useMemo(
    () =>
      new THREE.ExtrudeGeometry(eyeShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: 0.065,
        bevelThickness: 0.075,
        curveSegments: 48,
      }),
    [eyeShape],
  );
  const motePositions = useMemo(() => {
    const values = [];
    let seed = 12;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 180; i += 1) {
      const radius = 1.7 + next() * 1.7;
      const angle = next() * Math.PI * 2;
      values.push(
        Math.cos(angle) * radius,
        (next() - 0.5) * 3.2,
        Math.sin(angle) * radius - 0.4,
      );
    }
    return new Float32Array(values);
  }, []);

  useFrame((state, delta) => {
    if (!root.current) return;
    const t = state.clock.elapsedTime;
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      Math.sin(t * 0.24) * 0.17 + pointer.x * 0.2,
      2.2,
      delta,
    );
    root.current.rotation.x = THREE.MathUtils.damp(
      root.current.rotation.x,
      -pointer.y * 0.13 + Math.sin(t * 0.31) * 0.04,
      2.2,
      delta,
    );
    root.current.position.y = Math.sin(t * 0.68) * 0.045;
  });

  return (
    <group ref={root} scale={0.92}>
      <mesh geometry={eyeGeometry} position={[0, 0, -0.11]} castShadow>
        <meshPhysicalMaterial
          color="#17171d"
          metalness={0.84}
          roughness={0.24}
          clearcoat={1}
          clearcoatRoughness={0.17}
        />
      </mesh>
      <mesh position={[0, 0, 0.11]} scale={[1.15, 0.81, 0.42]}>
        <sphereGeometry args={[0.49, 64, 48]} />
        <meshPhysicalMaterial
          color="#67545b"
          metalness={0.63}
          roughness={0.25}
          clearcoat={1}
          clearcoatRoughness={0.12}
        />
      </mesh>
      <mesh position={[0, 0, 0.48]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.36, 0.075, 20, 96]} />
        <meshStandardMaterial color="#d9ff6b" emissive="#9cbf36" emissiveIntensity={0.78} metalness={0.42} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.51]} scale={[0.75, 0.77, 0.25]}>
        <sphereGeometry args={[0.35, 64, 48]} />
        <meshPhysicalMaterial color="#0a090d" metalness={0.5} roughness={0.08} clearcoat={1} />
      </mesh>
      <mesh position={[-0.1, 0.15, 0.61]}>
        <sphereGeometry args={[0.064, 24, 24]} />
        <meshBasicMaterial color="#fff8e9" />
      </mesh>
      <mesh position={[0.15, -0.16, 0.59]}>
        <sphereGeometry args={[0.026, 16, 16]} />
        <meshBasicMaterial color="#ff735e" />
      </mesh>
      <mesh rotation={[0.33, 0.2, -0.36]} position={[0.02, 0.01, 0.04]}>
        <torusGeometry args={[1.57, 0.008, 8, 140]} />
        <meshBasicMaterial color="#f5edda" transparent opacity={0.56} />
      </mesh>
      <mesh rotation={[0.75, -0.22, 0.74]} position={[0, 0, 0.02]}>
        <torusGeometry args={[1.76, 0.006, 8, 140]} />
        <meshBasicMaterial color="#d9ff6b" transparent opacity={0.46} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#e8d7bc" size={0.018} sizeAttenuation transparent opacity={0.64} />
      </points>
    </group>
  );
}

export default function EyeStage({ reducedMotion }) {
  return (
    <div className="eye-scene" aria-hidden="true">
      <ShaderGradientCanvas
        className="shader-gradient"
        style={{ position: "absolute", inset: 0 }}
        pixelDensity={0.9}
        fov={42}
        lazyLoad
        threshold={0.02}
        rootMargin="240px"
      >
        <ShaderGradient
          control="props"
          type="sphere"
          shader="defaults"
          animate={reducedMotion ? "off" : "on"}
          uSpeed={0.16}
          uStrength={2.45}
          uDensity={1.2}
          uFrequency={4.9}
          uAmplitude={1.55}
          color1="#ff735e"
          color2="#9b4dff"
          color3="#171527"
          cDistance={3.8}
          cPolarAngle={90}
          cAzimuthAngle={180}
          brightness={0.86}
          lightType="3d"
          grain="on"
          grainBlending={0.24}
          enableTransition={false}
        />
      </ShaderGradientCanvas>
      <Canvas
        className="eye-canvas"
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.6], fov: 34 }}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        onCreated={({ gl }) => gl.setClearColor("#000000", 0)}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[2.2, 3.5, 4]} intensity={2.5} color="#fff0d4" />
        <pointLight position={[-3, 1.8, 2.8]} intensity={27} color="#a976ff" />
        <pointLight position={[2.4, -2.2, 2.2]} intensity={18} color="#ff735e" />
        <EyeSculpture />
      </Canvas>
      <div className="eye-vignette" />
    </div>
  );
}


