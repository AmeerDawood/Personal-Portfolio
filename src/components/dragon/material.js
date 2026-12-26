import { Color, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3 } from "three";

// Shared with head.js, which has to find the mouth on the CPU.
export const NECK = [0.04, 0.42, 0.11];
export const WAVE = { base: 0.022, extra: 0.03, headAlong: 0.55, number: 4.4, speed: 1.2 };

const glsl = (v) => v.toFixed(4);

export function createUniforms(length) {
  return {
    uTime: { value: 0 },
    uLength: { value: length },
    uBreath: { value: 0 },
    uBlink: { value: 0 },
    uFlick: { value: 0 },
    uFlickPhase: { value: 0 },
    uHead: { value: new Vector3() },
    uThrust: { value: new Vector3() },
    uCharge: { value: 0 },
    uFire: { value: 0 },
    uLag: { value: new Vector2() },
    uPearl: { value: new Vector3() },
    uMotion: { value: 1 },
    uSurge: { value: 1 },
    uReveal: { value: 0 },
    uGlow: { value: 1 },
    uRimColor: { value: new Color("#ff7a5c") },
    uRimDirection: { value: new Vector3(1, 0.4, 0) },
  };
}

const vertexHeader = /* glsl */ `
attribute vec4 aWeights; // along body, head, mane, chest
attribute vec2 aExtras;  // tail tip, pearl
attribute vec3 aInflate;
uniform float uTime, uBreath, uFlick, uFlickPhase, uMotion, uSurge;
uniform vec3 uHead, uPearl, uThrust;
uniform vec2 uLag;
varying vec3 vRest;
varying vec3 vDragon; // head, along body, pearl

const vec3 NECK = vec3(${NECK.map(glsl)});

mat3 headRotation(float weight) {
  // The mane adds its own lag on top of the head's turn.
  float yaw = uHead.x * weight + uLag.x * aWeights.z * 0.9;
  float pitch = -(uHead.y * weight + uLag.y * aWeights.z * 0.9);
  float roll = uHead.z * weight;
  float cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
  float cr = cos(roll), sr = sin(roll);
  mat3 ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  mat3 rz = mat3(cp, sp, 0.0, -sp, cp, 0.0, 0.0, 0.0, 1.0);
  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cr, sr, 0.0, -sr, cr);
  return ry * rz * rx;
}
`;

const vertexDeform = /* glsl */ `
vRest = position;
float head = aWeights.y;
float mane = aWeights.z;
float tail = aExtras.x * aExtras.x;
float pearl = aExtras.y;
vDragon = vec3(head, aWeights.x, pearl);

// Breathing
transformed += aInflate * aWeights.w * (uBreath - 0.35) * 0.034 * uMotion;

// Mane and beard drift in a light wind, later the further from the roots.
float wind = position.x * 7.0;
transformed.y += mane * mane * (0.032 * sin(uTime * 2.3 - wind) + 0.012 * sin(uTime * 4.1 - wind * 1.8)) * uMotion;
transformed.z += mane * mane * 0.035 * sin(uTime * 1.7 - wind * 0.8 + 1.4) * uMotion;

// Tail tip trails the body wave, with the occasional flick.
float whip = aExtras.x * 3.2;
transformed.y += tail * (0.075 * sin(uTime * 1.5 + whip - 2.6) + 0.022 * sin(uTime * 2.9 + whip * 1.6)) * uMotion;
transformed.z += tail * 0.07 * sin(uTime * 1.1 + whip - 1.0) * uMotion;
transformed.y += tail * uFlick * 0.2 * sin(uFlickPhase - (1.0 - aExtras.x) * 3.0);

// Head turn, blended down the neck
transformed = NECK + headRotation(head) * (transformed - NECK) + uThrust * head;

// Serpent wave from head to tail. The head rides it rigidly.
float along = mix(aWeights.x, ${glsl(WAVE.headAlong)}, head);
float size = (${glsl(WAVE.base)} + ${glsl(WAVE.extra)} * smoothstep(0.5, 2.2, along)) * uSurge * uMotion;
float travel = along * ${glsl(WAVE.number)} - uTime * ${glsl(WAVE.speed)};
transformed.x += size * sin(travel);
transformed.z += size * 1.25 * sin(travel + 1.7);
transformed.y += size * 0.5 * sin(travel * 0.8 + 0.6);

// The pearl floats by itself.
transformed = mix(transformed, position + uPearl, pearl);
`;

const fragmentHeader = /* glsl */ `
uniform float uTime, uLength, uBlink, uReveal, uGlow, uCharge, uFire;
uniform vec3 uRimColor, uRimDirection;
varying vec3 vRest;
varying vec3 vDragon;

const vec3 MOUTH = vec3(-0.31, 0.44, 0.135);
const vec3 EYE_LEFT = vec3(-0.223, 0.553, 0.069);
const vec3 EYE_RIGHT = vec3(-0.223, 0.553, 0.2);
`;

// Entrance: the body materialises from tail to head behind a gold edge.
const fragmentReveal = /* glsl */ `
float order = 1.0 - mix(vDragon.y, 0.0, vDragon.x) / uLength;
order += 0.025 * sin(vRest.x * 41.0) * sin(vRest.y * 37.0) * sin(vRest.z * 43.0);
float front = uReveal * 1.2 - 0.08;
if (vDragon.z < 0.5 && order > front) discard;
float revealEdge = (1.0 - vDragon.z) * smoothstep(front - 0.04, front, order) * step(uReveal, 0.999);
`;

// Painted eyelids: the model has none.
const fragmentBlink = /* glsl */ `
float eyeDistance = min(distance(vRest, EYE_LEFT), distance(vRest, EYE_RIGHT));
float eye = 1.0 - smoothstep(0.027, 0.036, eyeDistance);
float lidLine = EYE_LEFT.y + 0.036 - 0.072 * uBlink;
float lid = eye * smoothstep(lidLine - 0.004, lidLine + 0.004, vRest.y) * step(0.02, uBlink);
diffuseColor.rgb *= 1.0 - 0.25 * vDragon.z;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.022, 0.03), lid);
diffuseColor.rgb *= 1.0 - 0.6 * eye * step(0.02, uBlink) * (1.0 - smoothstep(0.0, 0.006, abs(vRest.y - lidLine)));
`;

// Wet lacquer on the scales, soft on the white hair.
const fragmentWet = /* glsl */ `
float hair = smoothstep(0.32, 0.62, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)));
material.roughness = mix(material.roughness, 0.75, hair);
material.diffuseColor *= 1.0 - 0.3 * hair;
#ifdef USE_CLEARCOAT
  material.clearcoat *= 1.0 - 0.9 * hair;
#endif
`;

const fragmentGlow = /* glsl */ `
vec3 view = normalize(vViewPosition);
float fresnel = pow(1.0 - clamp(dot(normal, view), 0.0, 1.0), 3.0);
float facing = 0.3 + 0.7 * clamp(dot(normal, normalize(uRimDirection)), 0.0, 1.0);
totalEmissiveRadiance += uRimColor * fresnel * facing * 0.8 * (1.0 - vDragon.z);
totalEmissiveRadiance += vec3(1.0, 0.66, 0.24) * vDragon.z * (0.06 + 0.9 * fresnel) * uGlow;
totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * revealEdge * 1.6;
// Heat inside the mouth, spilling onto the lips and teeth.
float mouth = exp(-dot(vRest - MOUTH, vRest - MOUTH) / 0.0022) * (1.0 - vDragon.z);
// Firelight catches the edges of the whole body.
totalEmissiveRadiance += vec3(1.0, 0.3, 0.03) * fresnel * uFire * 0.9 * (1.0 - vDragon.z);
totalEmissiveRadiance += vec3(1.0, 0.36, 0.05) * mouth * (uCharge * 2.2 + uFire * 0.8);
// Eyes light up as the breath builds.
float eyes = 1.0 - smoothstep(0.016, 0.032, min(distance(vRest, EYE_LEFT), distance(vRest, EYE_RIGHT)));
totalEmissiveRadiance += vec3(1.0, 0.5, 0.08) * eyes * max(uCharge, uFire) * 0.8 * (1.0 - uBlink);
`;

export function createMaterial(source, uniforms, lite) {
  const Material = lite ? MeshStandardMaterial : MeshPhysicalMaterial;
  const material = new Material({
    map: source.map,
    normalMap: source.normalMap,
    roughnessMap: source.roughnessMap,
    metalnessMap: source.metalnessMap,
    metalness: source.metalness,
    roughness: source.roughness * 0.85,
    envMapIntensity: 0.45,
    ...(lite ? {} : { clearcoat: 0.75, clearcoatRoughness: 0.14 }),
  });

  // Animated through the material, which owns the values the shader reads.
  material.userData.uniforms = uniforms;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, material.userData.uniforms);

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexHeader}`)
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nobjectNormal = mix(headRotation(aWeights.y) * objectNormal, objectNormal, aExtras.y);",
      )
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertexDeform}`);

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${fragmentHeader}`)
      .replace("#include <map_fragment>", `${fragmentReveal}\n#include <map_fragment>\n${fragmentBlink}`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${fragmentWet}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${fragmentGlow}`);
  };
  material.customProgramCacheKey = () => `dragon-${lite ? "lite" : "full"}`;

  return material;
}

// Copies one frame of motion into the values the shader reads.
export function applyMotion(material, state, reduced) {
  const u = material.userData.uniforms;
  u.uTime.value = state.time;
  u.uBreath.value = state.breath;
  u.uBlink.value = state.blink;
  u.uFlick.value = state.flick;
  u.uFlickPhase.value = state.flickPhase;
  u.uHead.value.fromArray(state.head);
  u.uLag.value.fromArray(state.lag);
  u.uThrust.value.fromArray(state.thrust);
  u.uCharge.value = state.fire.charge;
  u.uFire.value = state.fire.power;
  u.uPearl.value.fromArray(state.pearl);
  u.uMotion.value = reduced ? 0 : 1;
  u.uSurge.value = state.surge;
  u.uReveal.value = state.reveal;
  u.uGlow.value = state.glow;
  // The rim light circles slowly behind the body.
  u.uRimDirection.value.set(Math.cos(state.time * 0.33), 0.35 + 0.3 * Math.sin(state.time * 0.21), -0.2);
}
