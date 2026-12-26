// Fire, sparks, smoke, embers and heat glow. Built imperatively so React only
// has to mount one object.
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  Data3DTexture,
  DynamicDrawUsage,
  Group,
  LinearFilter,
  Mesh,
  NormalBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  PointLight,
  Points,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

const X = new Vector3(1, 0, 0);
const random = (a, b) => a + Math.random() * (b - a);

// Tileable random volume: much cheaper than computing noise in the shader.
function createNoise(size = 32) {
  const data = new Uint8Array(size ** 3);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256;
  const texture = new Data3DTexture(data, size, size, size);
  texture.format = RedFormat;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Fades anything that nears the edge of the canvas, so nothing is cut off.
const edgeFade = /* glsl */ `
float edgeFade(vec2 uv) {
  vec2 d = min(uv, 1.0 - uv);
  return smoothstep(0.0, 0.07, d.x) * smoothstep(0.0, 0.07, d.y);
}
`;

const premultiplied = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
};

function createFlame(noise, uniforms, steps) {
  const geometry = new BoxGeometry(1, 2, 2).translate(0.5, 0, 0);
  const material = new ShaderMaterial({
    ...premultiplied,
    side: BackSide,
    depthTest: false,
    uniforms: {
      ...uniforms,
      uFront: { value: 0 },
      uBack: { value: 0 },
      uSeed: { value: 0 },
      uSize: { value: new Vector2(1, 1) },
    },
    defines: { STEPS: steps },
    vertexShader: /* glsl */ `
      varying vec3 vPosition;
      varying vec3 vCamera;
      void main() {
        vPosition = position;
        vCamera = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp sampler3D;
      uniform sampler3D uNoise;
      uniform float uTime, uFront, uBack, uSeed;
      uniform vec2 uSize, uResolution; // uSize: flame length and radius
      varying vec3 vPosition;
      varying vec3 vCamera;
      ${edgeFade}

      float noise(vec3 p) { return texture(uNoise, p / 32.0).r; }

      // p: x along the flame 0..1, yz across -1..1
      vec4 sampleFlame(vec3 p) {
        float x = p.x;
        vec3 q = vec3(x * uSize.x, p.yz * uSize.y);
        vec3 flow = q * 5.0 - vec3(uTime * 13.0, uTime * 2.2, 0.0) + uSeed;

        // Turbulence grows with distance: tight jet, then rolling billows.
        vec3 warp = vec3(noise(flow * 0.7), noise(flow * 0.7 + 11.3), noise(flow * 0.7 + 23.7)) - 0.5;
        vec2 across = p.yz + warp.yz * (0.25 + 1.25 * x);
        across.y -= x * x * 0.22; // hot gas lifts

        float n = noise(flow + warp * 2.5) * 0.57
                + noise(flow * 2.1 - vec3(uTime * 7.0, 0.0, 0.0)) * 0.29
                + noise(flow * 4.3) * 0.14;

        float radius = 0.07 + 0.86 * pow(x, 0.75);
        float r = length(across) / radius;
        float body = 1.0 - smoothstep(0.25, 1.05, r + (n - 0.5) * (1.1 + 2.4 * x));
        float ends = smoothstep(uFront, uFront - 0.22, x)
                   * smoothstep(uBack * 1.3 - 0.3, uBack * 1.3, x)
                   * (1.0 - smoothstep(0.68, 1.0, x + (n - 0.5) * 0.5))
                   * smoothstep(0.0, 0.035, x);
        float density = body * ends;
        if (density <= 0.001) return vec4(0.0);

        float heat = density * (1.18 - x) * (0.55 + 0.9 * n) + (1.0 - smoothstep(0.0, 0.3, x)) * (1.0 - r) * 0.8;
        vec3 color = mix(vec3(0.09, 0.05, 0.045), vec3(0.45, 0.02, 0.0), smoothstep(0.05, 0.22, heat));
        color = mix(color, vec3(1.0, 0.27, 0.01), smoothstep(0.22, 0.46, heat));
        color = mix(color, vec3(1.0, 0.64, 0.07), smoothstep(0.46, 0.74, heat));
        color = mix(color, vec3(1.0, 0.96, 0.78), smoothstep(0.74, 1.05, heat));
        return vec4(color, density);
      }

      void main() {
        vec3 direction = normalize(vPosition - vCamera);
        vec3 t0 = (vec3(0.0, -1.0, -1.0) - vCamera) / direction;
        vec3 t1 = (vec3(1.0, 1.0, 1.0) - vCamera) / direction;
        vec3 near = min(t0, t1), far = max(t0, t1);
        float start = max(max(near.x, near.y), near.z);
        float end = min(min(far.x, far.y), far.z);
        if (end <= start) discard;

        float stride = (end - start) / float(STEPS);
        // Stride measured in scene units, so density is independent of scale.
        float depth = stride * length(direction * vec3(uSize.x, uSize.y, uSize.y));
        float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        vec3 color = vec3(0.0);
        float alpha = 0.0;
        for (int i = 0; i < STEPS; i++) {
          vec4 s = sampleFlame(vCamera + direction * (start + (float(i) + jitter) * stride));
          float a = 1.0 - exp(-s.a * depth * 9.0);
          color += (1.0 - alpha) * a * s.rgb * 1.3;
          alpha += (1.0 - alpha) * a * 0.82;
          if (alpha > 0.97) break;
        }
        vec2 screen = gl_FragCoord.xy / uResolution;
        // A wider, ragged falloff on the sides the flame travels toward.
        float ragged = texture(uNoise, vec3(screen * 0.6, uTime * 0.5)).r;
        float fade = edgeFade(screen) * smoothstep(0.0, 0.17, screen.x - (ragged - 0.5) * 0.09);
        gl_FragColor = vec4(min(color, 1.0) * fade, alpha * fade);
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  return mesh;
}

// A fixed pool of particles, simulated on the CPU (a few hundred at most).
function createParticles(count, uniforms, { fragment, blending, order }) {
  const position = new Float32Array(count * 3);
  const look = new Float32Array(count * 4); // size, age 0..1, seed, alpha
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3).setUsage(DynamicDrawUsage));
  geometry.setAttribute("aLook", new BufferAttribute(look, 4).setUsage(DynamicDrawUsage));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 aLook;
      uniform float uPixels; // canvas pixels per scene unit at distance 1
      varying vec4 vLook;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = aLook.x * uPixels / -view.z;
        vLook = aLook;
      }
    `,
    fragmentShader: fragment,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = order;

  const pool = Array.from({ length: count }, () => ({
    life: 0,
    age: 1,
    at: new Vector3(),
    velocity: new Vector3(),
    size: 0,
    seed: Math.random(),
  }));
  let cursor = 0;

  return {
    points,
    emit(setup) {
      const p = pool[cursor];
      cursor = (cursor + 1) % count;
      setup(p);
      p.age = 0;
    },
    update(dt, move) {
      let alive = 0;
      pool.forEach((p, i) => {
        p.age += dt;
        const k = p.life ? p.age / p.life : 1;
        if (k >= 1) {
          look[i * 4 + 3] = 0;
          look[i * 4] = 0;
          return;
        }
        alive++;
        move(p, dt, k);
        p.at.toArray(position, i * 3);
        look.set([p.size, k, p.seed, 1], i * 4);
      });
      points.visible = alive > 0;
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.aLook.needsUpdate = true;
    },
  };
}

const sparkFragment = /* glsl */ `
  uniform vec2 uResolution;
  varying vec4 vLook;
  ${edgeFade}
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = exp(-d * d * 6.0);
    vec3 color = mix(vec3(1.0, 0.85, 0.45), vec3(1.0, 0.36, 0.03), smoothstep(0.0, 0.35, vLook.y));
    color = mix(color, vec3(0.55, 0.04, 0.0), smoothstep(0.45, 1.0, vLook.y));
    float twinkle = 0.75 + 0.25 * sin(vLook.y * 40.0 + vLook.z * 30.0);
    gl_FragColor = vec4(color, core * vLook.w * edgeFade(gl_FragCoord.xy / uResolution) * twinkle * (1.0 - smoothstep(0.7, 1.0, vLook.y)));
  }
`;

const smokeFragment = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uNoise;
  uniform float uTime;
  uniform vec2 uResolution;
  varying vec4 vLook;
  ${edgeFade}
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    vec3 q = vec3(uv * 4.0, uTime * 0.6) + vLook.z * 31.0;
    float n = texture(uNoise, q / 32.0).r * 0.65 + texture(uNoise, q * 2.3 / 32.0).r * 0.35;
    float body = 1.0 - smoothstep(0.1, 0.5, length(uv) + (n - 0.5) * 0.55);
    float life = smoothstep(0.0, 0.18, vLook.y) * (1.0 - smoothstep(0.35, 1.0, vLook.y));
    vec3 color = mix(vec3(0.34, 0.17, 0.11), vec3(0.2, 0.19, 0.19), vLook.y);
    gl_FragColor = vec4(color, body * life * n * 0.62 * vLook.w * smoothstep(0.0, 0.12, gl_FragCoord.x / uResolution.x) * edgeFade(gl_FragCoord.xy / uResolution));
  }
`;

// The glow that gathers between the teeth before the fire is released.
function createMouthGlow(uniforms) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms: { ...uniforms, uStrength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Always faces the camera.
        vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        view.xy += position.xy * length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp sampler3D;
      uniform sampler3D uNoise;
      uniform float uTime, uStrength;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float n = texture(uNoise, vec3(p * 2.0, uTime * 3.0) / 6.0).r;
        float d = length(p) + (n - 0.5) * 0.55;
        float core = exp(-d * d * 18.0);
        float halo = pow(max(0.0, 1.0 - d), 2.5);
        vec3 color = vec3(1.0, 0.9, 0.6) * core + vec3(1.0, 0.32, 0.02) * halo * 0.8;
        // Alpha follows brightness, or the quad would darken the page behind it.
        gl_FragColor = vec4(color, max(core, halo) * uStrength * step(d, 1.0));
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return mesh;
}

function createHeat(uniforms) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...uniforms, uStrength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp sampler3D;
      uniform sampler3D uNoise;
      uniform float uTime, uStrength;
      uniform vec2 uResolution;
      varying vec2 vUv;
      ${edgeFade}
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // Rising heat haze
        float n = texture(uNoise, vec3(p.x * 2.4, p.y * 1.7 - uTime * 0.28, uTime * 0.07) / 8.0).r;
        float d = length(p * vec2(1.15, 0.9)) + (n - 0.5) * 0.45;
        float glow = pow(max(0.0, 1.0 - d), 2.0);
        vec3 color = mix(vec3(0.55, 0.03, 0.01), vec3(1.0, 0.3, 0.05), glow);
        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0;
        gl_FragColor = vec4(color, (glow * uStrength + dither) * edgeFade(gl_FragCoord.xy / uResolution) * step(0.001, glow));
      }
    `,
  });
  const mesh = new Mesh(new PlaneGeometry(5.6, 6), material);
  mesh.position.set(0, 0.1, -1.6);
  mesh.renderOrder = -1;
  return mesh;
}

export function createEffects(lite) {
  const noise = createNoise();
  const shared = {
    uNoise: { value: noise },
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    uPixels: { value: 1 },
  };

  const flame = createFlame(noise, shared, lite ? 18 : 44);
  const heat = createHeat(shared);
  const gather = createMouthGlow(shared);
  const sparks = createParticles(lite ? 90 : 260, shared, {
    fragment: sparkFragment,
    blending: AdditiveBlending,
    order: 5,
  });
  const embers = createParticles(lite ? 36 : 110, shared, {
    fragment: sparkFragment,
    blending: AdditiveBlending,
    order: 4,
  });
  const smoke = createParticles(lite ? 24 : 60, shared, {
    fragment: smokeFragment,
    blending: NormalBlending,
    order: 2,
  });

  // Always present (at zero) so switching them on never recompiles shaders.
  const near = new PointLight("#ff8a1f", 0, 4.5, 1.6);
  const far = new PointLight("#ff5a14", 0, 5.5, 1.6);
  const mouthGlow = new PointLight("#ff7a1f", 0, 1.6, 2);

  const object = new Group();
  object.add(heat, gather, flame, smoke.points, embers.points, sparks.points, near, mouthGlow);
  if (!lite) object.add(far);

  let sparkDue = 0;
  let smokeDue = 0;
  let emberDue = 0;
  const along = new Vector3();

  const curl = (p, time, strength, dt) => {
    p.velocity.x += Math.sin(p.at.y * 5 + time * 3 + p.seed * 20) * strength * dt;
    p.velocity.y += Math.sin(p.at.z * 4 + time * 2.3 + p.seed * 9) * strength * dt;
    p.velocity.z += Math.sin(p.at.x * 5 - time * 2.7 + p.seed * 14) * strength * dt;
  };

  // mouth and direction are in scene space; length is how far the flame may go.
  function update(dt, state, mouth, direction, length) {
    const { time, fire } = state;
    shared.uTime.value = time;

    const radius = length * 0.3;
    flame.visible = fire.power > 0.001 || (fire.front > 0 && fire.back < 1);
    flame.position.copy(mouth);
    flame.quaternion.setFromUnitVectors(X, direction);
    flame.scale.set(length, radius, radius);
    const u = flame.material.uniforms;
    u.uFront.value = fire.front * 1.2;
    u.uBack.value = fire.back;
    u.uSeed.value = fire.seed;
    u.uSize.value.set(length, radius);

    // Firelight, with a gentle flicker rather than a strobe.
    const flicker = 0.9 + 0.07 * Math.sin(time * 23) + 0.05 * Math.sin(time * 37 + 1);
    const burn = fire.power * fire.front * flicker;
    near.position.copy(mouth).addScaledVector(direction, length * 0.2);
    near.position.z += 0.75;
    near.intensity = burn * 12;
    far.position.copy(mouth).addScaledVector(direction, length * 0.55);
    far.intensity = burn * 12;
    mouthGlow.position.copy(mouth).addScaledVector(direction, 0.1);
    mouthGlow.intensity = fire.charge * 2.5 + burn * 1.5;

    heat.material.uniforms.uStrength.value = 0.36 + 0.07 * Math.sin(time * 1.15) + burn * 0.3 + fire.charge * 0.08;

    // Swells while charging, flares on release, then only a flicker remains.
    gather.visible = fire.charge > 0.01 || burn > 0.01;
    gather.position.copy(mouth).addScaledVector(direction, 0.04);
    gather.scale.setScalar(0.3 + fire.charge * 0.6 * (1 + 0.08 * Math.sin(time * 31)));
    gather.material.uniforms.uStrength.value = Math.min(1, fire.charge * 1.2 + burn * 0.35);

    // Charge: sparks are drawn into the mouth.
    sparkDue += dt * (lite ? 0.4 : 1) * (fire.charge > 0.05 && fire.front === 0 ? fire.charge * 90 : fire.power * 170);
    for (; sparkDue >= 1; sparkDue--) {
      sparks.emit((p) => {
        if (fire.front === 0) {
          p.life = random(0.22, 0.4);
          p.at.set(random(-1, 1), random(-1, 1), random(-1, 1)).normalize().multiplyScalar(random(0.2, 0.45));
          p.velocity.copy(p.at).multiplyScalar(-1 / p.life);
          p.at.add(mouth);
          p.size = random(0.025, 0.05);
        } else {
          p.life = random(0.5, 1.15);
          p.at.copy(mouth).addScaledVector(direction, random(0, length * 0.3));
          p.velocity.copy(direction).multiplyScalar(random(0.8, 1.9) * length / 1.1);
          p.velocity.x += random(-0.5, 0.5);
          p.velocity.y += random(-0.5, 0.6);
          p.velocity.z += random(-0.5, 0.5);
          p.size = random(0.025, 0.075);
        }
      });
    }
    sparks.update(dt, (p, step, k) => {
      if (fire.front > 0 && k > 0.02) {
        p.velocity.multiplyScalar(Math.exp(-1.7 * step));
        p.velocity.y += 0.55 * step;
        curl(p, time, 3.5, step);
      }
      p.at.addScaledVector(p.velocity, step);
    });

    // Smoke peels off the far half of the flame and keeps rising afterwards.
    smokeDue += dt * (fire.front > 0.8 && fire.back < 0.85 ? (lite ? 12 : 30) : 0);
    for (; smokeDue >= 1; smokeDue--) {
      smoke.emit((p) => {
        p.life = random(1.4, 2.4);
        along.copy(direction).multiplyScalar(random(0.45, 0.82) * length);
        p.at.copy(mouth).add(along);
        p.at.x += random(-0.25, 0.25);
        p.at.y += random(-0.2, 0.3);
        p.velocity.copy(direction).multiplyScalar(random(0.15, 0.45));
        p.velocity.y += random(0.15, 0.45);
        p.size = random(0.18, 0.5) * (length / 2.4);
      });
    }
    smoke.update(dt, (p, step) => {
      p.velocity.multiplyScalar(Math.exp(-0.8 * step));
      p.velocity.y += 0.22 * step;
      curl(p, time, 0.5, step);
      p.at.addScaledVector(p.velocity, step);
      p.size += 0.22 * step;
    });

    // Idle embers drifting up around the body.
    emberDue += dt * (lite ? 10 : 30);
    for (; emberDue >= 1; emberDue--) {
      embers.emit((p) => {
        p.life = random(2.2, 4);
        p.at.set(random(-1.6, 1.6), random(-2.4, 0.6), random(-0.9, 0.7));
        p.velocity.set(random(-0.12, 0.12), random(0.2, 0.55), random(-0.08, 0.08));
        p.size = random(0.025, 0.075);
      });
    }
    embers.update(dt, (p, step) => {
      curl(p, time, 0.35, step);
      p.at.addScaledVector(p.velocity, step);
    });
  }

  function show(visible) {
    object.visible = visible;
  }

  function resize(width, height, pixels) {
    shared.uResolution.value.set(width, height);
    shared.uPixels.value = pixels;
  }

  function dispose() {
    noise.dispose();
    object.traverse((child) => {
      child.geometry?.dispose();
      child.material?.dispose();
    });
  }

  return { object, update, resize, show, dispose };
}
