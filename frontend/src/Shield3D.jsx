import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Float,
  MeshTransmissionMaterial,
  Sparkles,
} from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

function createShieldShape() {
  const shape = new THREE.Shape();

  shape.moveTo(0, 1.35);
  shape.lineTo(1.05, 0.95);
  shape.lineTo(0.91, -0.28);
  shape.quadraticCurveTo(0.78, -1.02, 0, -1.48);
  shape.quadraticCurveTo(-0.78, -1.02, -0.91, -0.28);
  shape.lineTo(-1.05, 0.95);
  shape.closePath();

  return shape;
}

function ShieldBody() {
  const geometry = useMemo(() => {
    return new THREE.ExtrudeGeometry(createShieldShape(), {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.055,
      bevelThickness: 0.055,
    });
  }, []);

  return (
    <mesh geometry={geometry} position={[0, 0, -0.11]}>
      <meshPhysicalMaterial
        color="#173c69"
        metalness={0.85}
        roughness={0.19}
        clearcoat={1}
        clearcoatRoughness={0.08}
        reflectivity={1}
      />
    </mesh>
  );
}

function ShieldOutline() {
  const geometry = useMemo(() => {
    const edges = new THREE.EdgesGeometry(
      new THREE.ExtrudeGeometry(createShieldShape(), {
        depth: 0.22,
        bevelEnabled: false,
      })
    );
    return edges;
  }, []);

  return (
    <lineSegments geometry={geometry} position={[0, 0, -0.11]}>
      <lineBasicMaterial
        color="#8dc5ff"
        transparent
        opacity={0.8}
      />
    </lineSegments>
  );
}

function Emblem() {
  const geometry = useMemo(() => {
    const points = [
      new THREE.Vector3(-0.38, -0.02, 0.32),
      new THREE.Vector3(-0.12, -0.30, 0.32),
      new THREE.Vector3(0.43, 0.34, 0.32),
    ];

    const curve = new THREE.CatmullRomCurve3(points);

    return new THREE.TubeGeometry(curve, 32, 0.055, 12, false);
  }, []);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#d5ecff"
        emissive="#62adff"
        emissiveIntensity={1.5}
        metalness={0.7}
        roughness={0.15}
      />
    </mesh>
  );
}

function EnergyRing() {
  const ring = useRef();

  useFrame((state) => {
    if (ring.current) {
      ring.current.rotation.z = state.clock.elapsedTime * 0.25;
    }
  });

  return (
    <mesh ref={ring} position={[0, 0, -0.2]}>
      <torusGeometry args={[1.3, 0.008, 12, 100]} />
      <meshBasicMaterial
        color="#469cff"
        transparent
        opacity={0.5}
      />
    </mesh>
  );
}

function ShieldScene() {
  const group = useRef();

  useFrame((state) => {
    if (!group.current) return;

    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      state.pointer.x * 0.22,
      0.04
    );

    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      -state.pointer.y * 0.16,
      0.04
    );
  });

  return (
    <>
      <ambientLight intensity={0.8} />

      <directionalLight
        position={[4, 5, 6]}
        intensity={3}
        color="#d8eaff"
      />

      <pointLight
        position={[-3, 1, 3]}
        intensity={3}
        color="#328bff"
      />

      <pointLight
        position={[2, -3, 2]}
        intensity={2}
        color="#75c5ff"
      />

      <Environment preset="city" />

      <Float
        speed={1.4}
        rotationIntensity={0.08}
        floatIntensity={0.25}
      >
        <group ref={group} scale={0.95}>
          <ShieldBody />
          <ShieldOutline />
          <Emblem />
          <EnergyRing />
        </group>
      </Float>

      <Sparkles
        count={65}
        scale={4}
        size={2}
        speed={0.35}
        color="#80bdff"
        opacity={0.65}
      />
    </>
  );
}

export default function Shield3D() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 38 }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
    >
      <ShieldScene />
    </Canvas>
  );
}