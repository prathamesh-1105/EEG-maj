import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** Deterministic pseudo-random so SSR/CSR geometry stays identical. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Points distributed on a brain-like double-lobe shape. */
function brainPoints(count: number): THREE.Vector3[] {
  const rand = rng(9301);
  const pts: THREE.Vector3[] = [];
  while (pts.length < count) {
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const r = Math.cbrt(rand());
    const s = Math.sqrt(1 - u * u);
    let x = r * s * Math.cos(theta) * 1.32;
    const y = r * s * Math.sin(theta) * 0.94;
    const z = r * u * 1.12;
    // Split into two hemispheres with a central fissure.
    x += x >= 0 ? 0.14 : -0.14;
    // Frontal taper + occipital bulge for a brain silhouette.
    const taper = 1 - 0.22 * Math.max(0, z);
    pts.push(new THREE.Vector3(x * taper, y * taper - 0.05 * z, z));
  }
  return pts;
}

function NeuralBrain({ pointer }: { pointer: React.MutableRefObject<{ x: number; y: number }> }) {
  const group = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Points>(null);
  const { nodes, positions, lineGeometry, pulsePath } = useMemo(() => {
    const nodes = brainPoints(520);
    const positions = new Float32Array(nodes.length * 3);
    nodes.forEach((p, i) => {
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });

    // Connect near neighbours -> synaptic web.
    const segs: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      let made = 0;
      for (let j = i + 1; j < nodes.length && made < 3; j++) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        if (a.distanceTo(b) < 0.24) {
          segs.push(a.x, a.y, a.z, b.x, b.y, b.z);
          made++;
        }
      }
    }
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));

    // Travelling electrical pulses ride along a subset of node paths.
    const pulsePath = nodes.filter((_, i) => i % 7 === 0);
    return { nodes, positions, lineGeometry, pulsePath };
  }, []);

  const pulseGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(60 * 3), 3));
    return g;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y += delta * 0.18;
      const targetX = pointer.current.y * 0.28;
      const targetZ = pointer.current.x * 0.14;
      group.current.rotation.x += (targetX - group.current.rotation.x) * 0.05;
      group.current.rotation.z += (targetZ - group.current.rotation.z) * 0.05;
      group.current.position.y = Math.sin(t * 0.6) * 0.06;
    }
    if (pulseRef.current) {
      const attr = pulseRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < 60; i++) {
        const idx = Math.floor((t * 9 + i * 3.7) % pulsePath.length);
        const p = pulsePath[idx]!;
        attr.setXYZ(i, p.x * 1.02, p.y * 1.02, p.z * 1.02);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group ref={group} scale={1.35}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.028}
          color={new THREE.Color("#7fd8ff")}
          transparent
          opacity={0.9}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial
          color={new THREE.Color("#4d7dff")}
          transparent
          opacity={0.24}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      <points ref={pulseRef} geometry={pulseGeom}>
        <pointsMaterial
          size={0.075}
          color={new THREE.Color("#b98bff")}
          transparent
          opacity={0.95}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Holographic shell + inner glow */}
      <mesh scale={1.06}>
        <sphereGeometry args={[1.18, 48, 48]} />
        <meshBasicMaterial
          color={new THREE.Color("#2b6bff")}
          transparent
          opacity={0.07}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.55, 32, 32]} />
        <meshBasicMaterial
          color={new THREE.Color("#00e0ff")}
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {nodes.length ? null : null}
    </group>
  );
}

/** Rotating EEG trace rings orbiting the brain. */
function EegRings() {
  const g = useRef<THREE.Group>(null);
  const rings = useMemo(() => {
    return [0, 1, 2].map((k) => {
      const pts: THREE.Vector3[] = [];
      const radius = 1.85 + k * 0.22;
      for (let i = 0; i <= 260; i++) {
        const a = (i / 260) * Math.PI * 2;
        const wobble = Math.sin(a * (9 + k * 4)) * 0.06;
        pts.push(new THREE.Vector3(Math.cos(a) * (radius + wobble), wobble * 1.6, Math.sin(a) * (radius + wobble)));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(k === 1 ? "#9b6bff" : "#42f5e0"),
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      line.rotation.set(0.3 + k * 0.45, 0, k * 0.4);
      return line;
    });
  }, []);

  useFrame((_s, d) => {
    if (g.current) g.current.rotation.y -= d * 0.08;
  });

  return (
    <group ref={g}>
      {rings.map((r, i) => (
        <primitive key={i} object={r} />
      ))}
    </group>
  );
}

function Rig({ pointer }: { pointer: React.MutableRefObject<{ x: number; y: number }> }) {
  const { camera } = useThree();
  useFrame(() => {
    camera.position.x += (pointer.current.x * 0.5 - camera.position.x) * 0.04;
    camera.position.y += (-pointer.current.y * 0.35 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function BrainScene() {
  const pointer = useRef({ x: 0, y: 0 });

  return (
    <div
      className="absolute inset-0"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = {
          x: ((e.clientX - r.left) / r.width) * 2 - 1,
          y: ((e.clientY - r.top) / r.height) * 2 - 1,
        };
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5.4], fov: 45 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.6} />
        <NeuralBrain pointer={pointer} />
        <EegRings />
        <Rig pointer={pointer} />
      </Canvas>
    </div>
  );
}
