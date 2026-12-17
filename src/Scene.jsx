import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";

import * as THREE from "three";

const N = 14000, TAU = Math.PI * 2, r = () => Math.random() - 0.5;
function shape(fn) {
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) a.set(fn(i / N, i), i * 3);
  return a;
}
const eye = shape((t, i) => {
  const u = Math.random() * 2 - 1, lid = (1 - u * u) * 1.25;
  if (i % 3 === 0) { const a = Math.random() * TAU, d = 0.45 + Math.random() * 0.5; return [Math.cos(a) * d, Math.sin(a) * d, r() * 0.3]; }
  return [u * 2.7, (i % 2 ? lid : -lid) + r() * 0.12, r() * 0.4];
});
const galaxy = shape((t, i) => { const d = Math.random() * 3.2, a = (i % 4) * TAU / 4 + d * 1.6 + r() * 0.5; return [Math.cos(a) * d, r() * 0.25, Math.sin(a) * d]; });
const knot = shape((t) => { const a = t * TAU, d = 1.5 + 0.6 * Math.cos(3 * a); return [d * Math.cos(2 * a) + r() * 0.3, d * Math.sin(2 * a) + r() * 0.3, Math.sin(3 * a) + r() * 0.3]; });
const globe = shape((t, i) => { const y = 1 - 2 * t, d = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * d * 2.2, y * 2.2, Math.sin(a) * d * 2.2]; });

const vertexShader = `
attribute vec3 b; attribute vec3 c; attribute vec3 d;
uniform float p, time; uniform vec2 m; varying float mixv;
void main(){
  vec3 x = mix(position, b, smoothstep(0.,1.,p));
  x = mix(x, c, smoothstep(1.,2.,p));
  x = mix(x, d, smoothstep(2.,3.,p));
  float burst = sin(fract(p)*3.14159);
  x += burst*.55*sin(x.yzx*1.7 + time*.65);
  x += .025*sin(x.zxy*3. + time*.8);
  x.xy += .35*normalize(x.xy - m + .001)*smoothstep(1.,0.,distance(x.xy,m));
  mixv = clamp(x.x*.2+.5, 0., 1.);
  vec4 v = modelViewMatrix*vec4(x,1.);
  gl_PointSize = 26./-v.z;
  gl_Position = projectionMatrix*v;
}`;
const fragmentShader = `
varying float mixv;
void main(){
  float a = smoothstep(.5,0.,length(gl_PointCoord-.5));
  gl_FragColor = vec4(mix(vec3(1.,.35,.24), vec3(.55,.45,1.), mixv), a*.9);
}`;

function Field({ progress, still }) {
  const ref = useRef();
  const uniforms = useMemo(() => ({ p: { value: 0 }, time: { value: 0 }, m: { value: new THREE.Vector2(9, 9) } }), []);
  useFrame(({ pointer, viewport, camera }, dt) => {
    const u = uniforms, k = progress.current * 3;
    u.p.value = THREE.MathUtils.damp(u.p.value, k, 4, dt);
    if (!still) u.time.value += dt;
    u.m.value.set(pointer.x * viewport.width / 2, pointer.y * viewport.height / 2);
    ref.current.rotation.x = -Math.sin(Math.min(u.p.value, 2) * Math.PI / 2) * -0.9;
    ref.current.rotation.y = pointer.x * 0.25 + Math.sin(u.time.value * 0.2) * 0.2;
    ref.current.scale.setScalar(Math.min(1, viewport.width / 6));
    camera.position.z = 7 - Math.sin(u.p.value * Math.PI) * 1.2;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[eye, 3]} />
        <bufferAttribute attach="attributes-b" args={[galaxy, 3]} />
        <bufferAttribute attach="attributes-c" args={[knot, 3]} />
        <bufferAttribute attach="attributes-d" args={[globe, 3]} />
      </bufferGeometry>
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function Scene({ progress, still }) {
  return (
    <div className="scene" aria-hidden="true">
      <ShaderGradientCanvas style={{ position: "absolute", inset: 0, opacity: 0.24 }} pixelDensity={0.65}>
        <ShaderGradient control="props" type="waterPlane" animate={still ? "off" : "on"} uSpeed={0.06} color1="#090a0b" color2="#242352" color3="#6e3428" grain="off" lightType="3d" cDistance={4.2} brightness={0.55} />
      </ShaderGradientCanvas>
      <Canvas dpr={[1, 1.5]} gl={{ alpha: true }} camera={{ position: [0, 0, 7], fov: 45 }} eventSource={document.body} eventPrefix="client" style={{ position: "absolute", inset: 0 }}>
        <Field progress={progress} still={still} />
        
      </Canvas>
    </div>
  );
}

