import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

function MarkhorAsset() {
  const { scene } = useGLTF("/models/markhor.glb");

  return <primitive object={scene.clone()} />;
}

export default function MarkhorPreview() {
  return (
    <div style={{ width: "100%", height: "650px", background: "#080808" }}>
      <Canvas camera={{ position: [0, 1, 7], fov: 40 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 7, 5]} intensity={2.5} />
        <directionalLight position={[-4, 3, -5]} intensity={1.2} />

        <MarkhorAsset />

        <OrbitControls enableDamping />
      </Canvas>
    </div>
  );
}

useGLTF.preload("/models/markhor.glb");