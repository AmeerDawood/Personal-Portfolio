import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Soft studio reflections, generated locally, so the scales read as glossy.
// Returns a cleanup function.
export function addReflections(renderer, scene) {
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = target.texture;
  scene.environmentIntensity = 0.35;

  return () => {
    scene.environment = null;
    target.dispose();
    generator.dispose();
  };
}
