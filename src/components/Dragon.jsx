import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";

function DragonModel() {
  const { scene } = useGLTF("/models/dragon.glb");

  return (
    <primitive
      object={scene}
      scale={2.2}
      position={[0, 0.2, 0]}
      rotation={[0, 0, 0]}
    />
  );
}

function AnimatedSpotlights() {
  const warmLight = useRef();
  const whiteLight = useRef();

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();

    if (warmLight.current) {
      warmLight.current.position.x = Math.sin(time * 0.45) * 3;
    }

    if (whiteLight.current) {
      whiteLight.current.position.x = Math.cos(time * 0.35) * 3;
    }
  });

  return (
    <>
      <ambientLight intensity={0.25} />

      <spotLight
        ref={warmLight}
        position={[-3, 4, 4]}
        color="#ffad55"
        intensity={90}
        angle={0.55}
        penumbra={0.8}
        castShadow
      />

      <spotLight
        ref={whiteLight}
        position={[3, 3, 3]}
        color="#ffffff"
        intensity={65}
        angle={0.5}
        penumbra={0.9}
        castShadow
      />

      <pointLight
        position={[0, -2, -3]}
        color="#a83225"
        intensity={8}
      />
    </>
  );
}

export default function DragonScene() {
  return (
    <div className="dragon-scene">
      <Canvas
        camera={{ position: [0, 1, 7], fov: 40 }}
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <DragonModel />
          <AnimatedSpotlights />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/models/dragon.glb");
