import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";


function MarkhorBody() {
  const geometry = useMemo(() => {
    // Each section: [length, vertical centre, height radius, width radius]
    const sections = [
      [-1.45, 0.00, 0.08, 0.10],
      [-1.25, 0.00, 0.48, 0.34],
      [-0.90, 0.02, 0.68, 0.46],
      [-0.45, 0.03, 0.73, 0.49],
      [ 0.05, 0.02, 0.70, 0.48],
      [ 0.45, 0.04, 0.76, 0.50],
      [ 0.78, 0.08, 0.84, 0.52],
      [ 1.05, 0.10, 0.70, 0.44],
      [ 1.25, 0.12, 0.12, 0.12],
    ];

    const vertices = [];
    const indices = [];
    const lengthSegments = 64;
    const radialSegments = 48;

    function interpolate(a, b, c, d, t) {
      return 0.5 * (
        (2 * b) +
        (-a + c) * t +
        (2 * a - 5 * b + 4 * c - d) * t * t +
        (-a + 3 * b - 3 * c + d) * t * t * t
      );
    }

    for (let i = 0; i <= lengthSegments; i++) {
      const progress = (i / lengthSegments) * (sections.length - 1);
      const index = Math.min(Math.floor(progress), sections.length - 2);
      const t = progress - index;

      const previous = sections[Math.max(0, index - 1)];
      const current = sections[index];
      const next = sections[index + 1];
      const following = sections[Math.min(sections.length - 1, index + 2)];

      const section = current.map((_, j) =>
        interpolate(previous[j], current[j], next[j], following[j], t)
      );

      const [x, centerY, radiusY, radiusZ] = section;

      for (let j = 0; j <= radialSegments; j++) {
        const angle = (j / radialSegments) * Math.PI * 2;

        vertices.push(
          x,
          centerY + Math.cos(angle) * radiusY,
          Math.sin(angle) * radiusZ
        );
      }
    }

    for (let i = 0; i < lengthSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * (radialSegments + 1) + j;
        const b = a + radialSegments + 1;

        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);
      }
    }

    const result = new THREE.BufferGeometry();
    result.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );
    result.setIndex(indices);
    result.computeVertexNormals();

    return result;
  }, []);

  return (
    <group>
      {/* Main custom torso */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color="#211e1b"
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* Curved muscular neck */}
      <mesh
        position={[1.12, 0.83, 0]}
        rotation={[0, 0, -0.28]}
        scale={[0.52, 1.0, 0.48]}
      >
        <capsuleGeometry args={[0.48, 1.0, 12, 32]} />
        <meshStandardMaterial
          color="#211e1b"
          roughness={0.95}
        />
      </mesh>

      {/* Neck-to-chest muscle transition */}
      <mesh
        position={[0.92, 0.48, 0]}
        rotation={[0, 0, -0.35]}
        scale={[0.53, 0.72, 0.49]}
      >
        <sphereGeometry args={[1, 40, 32]} />
        <meshStandardMaterial
          color="#211e1b"
          roughness={0.95}
        />
      </mesh>
    </group>
  );
}


function SpiralHorn({ side }) {
  const curve = useMemo(() => {
    const points = [];

    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const angle = t * Math.PI * 2.2;

      const radius = 0.08 + t * 0.22;

      points.push(
        new THREE.Vector3(
          -0.08 + Math.sin(angle) * radius,
          0.42 + t * 1.25,
          side * (0.2 + Math.cos(angle) * radius),
        ),
      );
    }

    return new THREE.CatmullRomCurve3(points);
  }, [side]);

  return (
    <mesh>
      <tubeGeometry args={[curve, 100, 0.055, 12, false]} />
      <meshStandardMaterial color="#29241f" roughness={0.65} metalness={0.15} />
    </mesh>
  );
}

function MarkhorLeg({ x, z }) {
  return (
    <group position={[x, -0.45, z]}>
      {/* Upper leg */}
      <mesh position={[0, -0.38, 0]} scale={[0.19, 0.55, 0.18]}>
        <cylinderGeometry args={[0.75, 0.48, 1, 24]} />
        <meshStandardMaterial color="#191919" roughness={0.95} />
      </mesh>

      {/* Lower leg */}
      <mesh position={[0.02, -1.02, 0]} scale={[0.105, 0.65, 0.11]}>
        <cylinderGeometry args={[0.65, 0.8, 1, 20]} />
        <meshStandardMaterial color="#242424" roughness={0.9} />
      </mesh>

      {/* Hoof */}
      <mesh position={[0.02, -1.65, 0]} scale={[0.15, 0.12, 0.17]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#080808" roughness={0.8} />
      </mesh>
    </group>
  );
}

function MarkhorHead() {
  const headRef = useRef();

  useFrame(({ pointer }, delta) => {
    if (!headRef.current) return;

    const targetY = pointer.x * 0.35;
    const targetX = -pointer.y * 0.2;

    headRef.current.rotation.y +=
      (targetY - headRef.current.rotation.y) * Math.min(1, delta * 3);

    headRef.current.rotation.x +=
      (targetX - headRef.current.rotation.x) * Math.min(1, delta * 3);
  });

  return (
    <group ref={headRef} position={[1.2, 1.65, 0]}>
      <SpiralHorn side={-1} />
      <SpiralHorn side={1} />

      {/* Pointed ears */}
      {[-1, 1].map((side) => (
        <mesh
          key={`ear-${side}`}
          position={[-0.12, 0.12, side * 0.42]}
          rotation={[side * 0.15, 0, -0.45]}
          scale={[0.12, 0.32, 0.1]}
        >
          <coneGeometry args={[1, 1, 24]} />
          <meshStandardMaterial color="#181818" roughness={0.9} />
        </mesh>
      ))}

      {/* Long chin beard */}
      <mesh
        position={[0.02, -0.78, 0]}
        rotation={[0, 0, -0.12]}
        scale={[0.16, 0.55, 0.18]}
      >
        <coneGeometry args={[1, 1, 24]} />
        <meshStandardMaterial color="#080808" roughness={1} />
      </mesh>

      {/* Head */}
      <mesh scale={[0.42, 0.62, 0.38]}>
        <sphereGeometry args={[1, 40, 32]} />
        <meshStandardMaterial color="#202020" roughness={0.85} />
      </mesh>

      {/* Muzzle */}
      <mesh position={[0.12, -0.35, 0]} scale={[0.3, 0.25, 0.29]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#090909" roughness={0.8} />
      </mesh>

      {/* Amber eyes */}
      {[-0.29, 0.29].map((z) => (
        <mesh key={z} position={[0.2, 0.08, z]} scale={[0.07, 0.07, 0.035]}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshStandardMaterial
            color="#d18b32"
            emissive="#8b4513"
            emissiveIntensity={0.6}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function MarkhorModel() {
  return (
    <group rotation={[0, Math.PI, 0]}>
      <MarkhorBody />

      {/* Four legs */}
      {[-0.75, 0.85].map((x) =>
        [-0.32, 0.32].map((z) => <MarkhorLeg key={`${x}-${z}`} x={x} z={z} />),
      )}

      <MarkhorHead />
    </group>
  );
}
