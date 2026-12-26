import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useProgress } from "@react-three/drei";
import {
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  Vector3,
} from "three";
import { buildRig } from "./dragon/rig";
import { createMotion } from "./dragon/motion";
import { applyMotion, createMaterial, createUniforms } from "./dragon/material";
import { addReflections } from "./dragon/environment";
import { createEffects } from "./dragon/effects";
import { headPoint } from "./dragon/head";

const MODEL = "/models/dragon.glb";
const SCALE = 2.55;
const HEIGHT = 0.24;
const PEARL_REST = [-0.215, 0.16, 0.19];
const MOUTH_REST = [-0.318, 0.437, 0.135]; // between the teeth
const AHEAD_REST = [-1.318, 0.335, 0.135]; // the direction the muzzle points

function applyFraming(camera, frame) {
  const { width, height, left, right, top, bottom } = frame;
  const halfFov = Math.tan((camera.fov * Math.PI) / 360);
  const widthDistance = 3.8 / (2 * halfFov * (width / height));
  camera.manual = true; // stops the canvas size from overriding the aspect
  camera.aspect = width / height;
  camera.position.set(0, 1, Math.max(7, widthDistance));
  camera.lookAt(0, 0, 0);
  camera.setViewOffset(width, height, -left, -top, width + left + right, height + top + bottom);
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

// Tracks the pointer across the whole page, relative to the dragon's head.
function usePointer(container) {
  const pointer = useRef({ x: 0, y: 0, movedAt: -Infinity });
  useEffect(() => {
    const onMove = (event) => {
      const box = container.current?.getBoundingClientRect();
      if (!box) return;
      const x = (event.clientX - (box.left + box.width * 0.4)) / (window.innerWidth * 0.4);
      const y = (box.top + box.height * 0.28 - event.clientY) / (window.innerHeight * 0.5);
      pointer.current = {
        x: Math.max(-1, Math.min(1, x)),
        y: Math.max(-1, Math.min(1, y)),
        movedAt: performance.now(),
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
    };
  }, [container]);
  return pointer;
}

function createHaloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 214, 140, 0.9)");
  gradient.addColorStop(0.25, "rgba(255, 170, 80, 0.35)");
  gradient.addColorStop(1, "rgba(255, 130, 50, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

// Frames the layout box as before; the canvas just shows more around it.
function FitCamera({ frame }) {
  const { camera, invalidate, size } = useThree();
  useEffect(() => {
    applyFraming(camera, frame);
    invalidate();
  }, [camera, invalidate, frame, size]);
  return null;
}

// How much empty space around the layout box the canvas may spill into,
// without ever reaching the heading.
function useStageFrame(container) {
  const [frame, setFrame] = useState(null);
  useEffect(() => {
    const box = container.current;
    const main = box.closest(".final-main");
    const heading = main.querySelector("h2");
    const measure = () => {
      const b = box.getBoundingClientRect();
      // The heading's text, which is narrower than its element box.
      const text = document.createRange();
      text.selectNodeContents(heading);
      const h = text.getBoundingClientRect();
      const page = document.documentElement.clientWidth;
      const room = (v, max) => Math.round(Math.max(0, Math.min(max, v)));
      const beside = h.right <= b.left;
      setFrame({
        width: Math.round(b.width),
        height: Math.round(b.height),
        left: beside ? room(b.left - h.right - 12, 340) : room(b.left, 340),
        right: room(page - b.right, 200),
        top: beside ? 80 : room(b.top - h.bottom - 6, 80),
        bottom: 60,
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    observer.observe(heading);
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [container]);
  return frame;
}

function Reflections() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => addReflections(gl, scene), [gl, scene]);
  return null;
}

function Dragon({ pointer, frame, controlsRef, lite, reduced, onReady }) {
  const { scene } = useGLTF(MODEL);
  const invalidate = useThree((state) => state.invalidate);
  const group = useRef();
  const halo = useRef();
  const pearlLight = useRef();
  const motion = useRef(null);

  const source = useMemo(() => scene.getObjectByProperty("isMesh", true), [scene]);

  const { geometry, uniforms } = useMemo(() => {
    const copy = source.geometry.clone();
    const rig = buildRig(copy);
    copy.setAttribute("aWeights", new BufferAttribute(rig.weights, 4));
    copy.setAttribute("aExtras", new BufferAttribute(rig.extras, 2));
    copy.setAttribute("aInflate", new BufferAttribute(rig.inflate, 3));
    return { geometry: copy, uniforms: createUniforms(rig.length) };
  }, [source]);

  const material = useMemo(
    () => createMaterial(source.material, uniforms, lite),
    [source, uniforms, lite],
  );
  const haloTexture = useMemo(() => createHaloTexture(), []);
  const effects = useMemo(() => createEffects(lite), [lite]);
  const scratch = useMemo(() => [new Vector3(), new Vector3(), new Vector3()], []);

  useEffect(() => () => effects.dispose(), [effects]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => haloTexture.dispose(), [haloTexture]);

  useEffect(() => {
    onReady();
    invalidate();
  }, [onReady, invalidate, reduced]);

  useFrame((root, delta) => {
    motion.current ??= createMotion();
    controlsRef.current = motion.current;
    const input = pointer.current;
    const state = reduced
      ? motion.current.still()
      : motion.current.step(delta, {
          x: input.x,
          y: input.y,
          age: (performance.now() - input.movedAt) / 1000,
        });

    applyMotion(material, state, reduced);

    // On narrow screens, sit to the right to leave the flame some room.
    const narrow = frame.left + frame.width / 2 < 240;
    const [leanX, leanY] = state.lean;
    const body = group.current;
    body.position.set(
      (narrow ? 0.45 : 0) + leanX * 0.1,
      HEIGHT - state.rise * 0.45 + (reduced ? 0 : Math.sin(state.time * 0.5) * 0.04) + leanY * 0.04,
      0,
    );
    body.rotation.set(-leanY * 0.08, -state.rise * 0.5 + leanX * 0.26, -leanX * 0.025);

    effects.show(!reduced);
    if (!reduced) {
      body.updateMatrixWorld();
      const [mouth, direction, screen] = scratch;
      body.localToWorld(headPoint(mouth, MOUTH_REST, state));
      body.localToWorld(headPoint(direction, AHEAD_REST, state)).sub(mouth).normalize();

      // Never let the flame reach past the left edge of the canvas.
      const { camera, gl } = root;
      const canvasWidth = gl.domElement.width;
      const canvasHeight = gl.domElement.height;
      const pixels = (canvasHeight * camera.projectionMatrix.elements[5]) / 2;
      const perUnit = pixels / camera.position.distanceTo(mouth);
      screen.copy(mouth).project(camera);
      const room = ((screen.x + 1) / 2) * canvasWidth;
      const length = Math.min(4.2, (room * 0.86) / (perUnit * Math.max(0.55, -direction.x)));

      effects.resize(canvasWidth, canvasHeight, pixels);
      effects.update(Math.min(delta, 1 / 30), state, mouth, direction, length);
    }

    const pearl = halo.current.position
      .fromArray(PEARL_REST)
      .add(new Vector3().fromArray(state.pearl));
    pearlLight.current.position.copy(pearl).z += 0.12;
    pearlLight.current.intensity = 0.7 * state.glow;
    halo.current.scale.setScalar(0.42 * state.glow);
  });

  return (
    <>
      <primitive object={effects.object} />
      <group ref={group} scale={SCALE} position={[0, HEIGHT, 0]}>
      <mesh geometry={geometry} material={material} frustumCulled={false} />
      <sprite ref={halo} position={PEARL_REST}>
        <spriteMaterial
          map={haloTexture}
          blending={AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.6}
        />
      </sprite>
        <pointLight ref={pearlLight} color="#ffb254" distance={2.4} decay={2} />
      </group>
    </>
  );
}

function Lights({ pointer, lite, reduced }) {
  const warmLight = useRef();
  const whiteLight = useRef();

  useFrame(({ clock }, delta) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    const { x, y } = pointer.current;
    const blend = Math.min(1, delta * 2);

    // Slow drift, nudged by the pointer, so highlights slide over the scales.
    const move = (light, targetX, targetY) => {
      if (!light) return;
      light.position.x += (targetX - light.position.x) * blend;
      light.position.y += (targetY - light.position.y) * blend;
    };
    move(warmLight.current, x * 3 + Math.sin(t * 0.37) * 2.5, 3.5 + y * 1.5 + Math.sin(t * 0.26));
    move(whiteLight.current, x * 3 + 1.2 + Math.cos(t * 0.29) * 2.5, 3 + y + Math.cos(t * 0.19));
  });

  return (
    <>
      <ambientLight intensity={0.18} />
      <spotLight ref={warmLight} position={[-3, 4, 4]} color="#ffad55" intensity={52} angle={0.55} penumbra={0.8} />
      <spotLight ref={whiteLight} position={[3, 3, 3]} color="#ffffff" intensity={34} angle={0.5} penumbra={0.9} />
      {!lite && <directionalLight position={[4, 2, -4]} color="#ff6a55" intensity={2.2} />}
      <directionalLight position={[-4, 3, -3]} color="#ffe2bd" intensity={1.4} />
      <pointLight position={[0, -2, -3]} color="#a83225" intensity={8} />
    </>
  );
}

class ModelBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <p className="dragon-status">THE DRAGON COULD NOT BE LOADED</p>;
  }
}

function Loading({ ready }) {
  const progress = useProgress((state) => state.progress);
  return (
    <div className={`dragon-status${ready ? " is-hidden" : ""}`} role="status" aria-hidden={ready}>
      <span>AWAKENING THE DRAGON</span>
      <span className="dragon-status-track">
        <span style={{ transform: `scaleX(${Math.max(0.06, progress / 100)})` }} />
      </span>
    </div>
  );
}

export default function DragonScene() {
  const container = useRef();
  const controlsRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const lite = useMediaQuery("(max-width: 768px), (pointer: coarse)");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const pointer = usePointer(container);
  const frame = useStageFrame(container);

  // Render only while on screen; this also holds the entrance until then.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.3 },
    );
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const [markReady] = useState(() => () => setReady(true));
  const frameloop = !visible ? "never" : reduced ? "demand" : "always";

  return (
    <div className="dragon-scene" ref={container}>
      <ModelBoundary>
        {frame && (
          <div
            className="dragon-stage"
            role="img"
            aria-label="A red and gold serpent dragon breathing fire beside a glowing pearl"
            style={{ top: -frame.top, right: -frame.right, bottom: -frame.bottom, left: -frame.left }}
          >
            <Canvas
              key={lite ? "lite" : "full"}
              camera={{ position: [0, 1, 7], fov: 40 }}
              dpr={lite ? [1, 1.5] : [1, 1.6]}
              gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
              frameloop={frameloop}
            >
              <Suspense fallback={null}>
                <FitCamera frame={frame} />
                <Reflections />
                <Dragon
                  pointer={pointer}
                  frame={frame}
                  controlsRef={controlsRef}
                  lite={lite}
                  reduced={reduced}
                  onReady={markReady}
                />
                <Lights pointer={pointer} lite={lite} reduced={reduced} />
              </Suspense>
            </Canvas>
          </div>
        )}
        {ready && !reduced && (
          <button
            type="button"
            className="dragon-hit"
            aria-label="Make the dragon breathe fire"
            onClick={() => controlsRef.current?.breathe()}
          />
        )}
        <Loading ready={ready} />
      </ModelBoundary>
    </div>
  );
}

useGLTF.preload(MODEL);
