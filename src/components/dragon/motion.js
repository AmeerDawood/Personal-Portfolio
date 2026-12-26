// All of the dragon's timing and "personality", independent of rendering.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const between = (a, b) => a + Math.random() * (b - a);

export const ENTRANCE_SECONDS = 1.6;
const IDLE_AFTER = 2.6; // seconds without pointer movement

// Damped spring: gives the head weight instead of snapping to its target.
function spring(stiffness, damping) {
  const s = { x: 0, v: 0 };
  s.step = (target, dt, k = stiffness, c = damping) => {
    s.v += ((target - s.x) * k - s.v * c) * dt;
    s.x += s.v * dt;
    return s.x;
  };
  return s;
}

export function createMotion() {
  const yaw = spring(8, 4.6);
  const pitch = spring(8, 4.6);
  const roll = spring(12, 5);
  const lagYaw = spring(18, 4);
  const lagPitch = spring(18, 4);
  const leanX = spring(5, 3.8);
  const leanY = spring(5, 3.8);
  const reach = spring(90, 11); // head pulling back and lunging
  const lift = spring(60, 10);

  let time = 0;
  let intro = 0;
  let nextBlink = between(3.5, 5);
  let blinkAt = -10;
  let nextMoment = between(6, 9);
  let tilt = 0;
  let tiltUntil = 0;
  let flickAt = -10;
  let breathing = null; // the fire breath in progress
  let nextFire = Infinity;
  let openingFire = true;

  const state = {
    time: 0,
    breath: 0,
    blink: 0,
    flick: 0,
    flickPhase: 0,
    head: [0, 0, 0], // yaw, pitch, roll
    thrust: [0, 0, 0],
    lag: [0, 0],
    lean: [0, 0],
    pearl: [0, 0, 0],
    reveal: 0,
    rise: 1,
    surge: 1,
    glow: 1,
    // charge: glow gathering in the mouth. The flame occupies back..front.
    fire: { charge: 0, front: 0, back: 0, power: 0, seed: 0 },
  };

  const blink = () => {
    blinkAt = time;
  };
  const tiltHead = () => {
    tilt = between(0.12, 0.2) * (Math.random() < 0.5 ? -1 : 1);
    tiltUntil = time + between(1.2, 2.4);
  };
  const flickTail = () => {
    flickAt = time;
  };

  // Returns false if one is already under way.
  const breathe = (big = false) => {
    if (breathing) return false;
    breathing = {
      at: time,
      charge: big ? 0.6 : 0.75,
      burn: big ? 1.9 : between(1.1, 1.5),
      fade: 0.75,
      released: false,
    };
    state.fire.seed = Math.random() * 40;
    nextFire = Infinity;
    return true;
  };

  // pointer: { x, y } in -1..1 around the dragon, and `age` since it moved.
  function step(delta, pointer) {
    const dt = Math.min(delta, 1 / 30); // no jumps after a pause
    time += dt;
    intro = Math.min(ENTRANCE_SECONDS, intro + dt);
    const entered = intro / ENTRANCE_SECONDS;

    // Pearl: slow drift on unrelated periods, so the path never repeats visibly.
    const pearl = [
      0.022 * Math.sin(time * 0.43) + 0.012 * Math.sin(time * 1.13 + 2),
      -0.018 + 0.028 * Math.sin(time * 0.71) + 0.01 * Math.sin(time * 1.9),
      0.035 * Math.sin(time * 0.53 + 1),
    ];

    // Breath: a quicker inhale and a long, heavy exhale.
    const phase = time * 1.15;
    let breath = 0.5 - 0.5 * Math.cos(phase + 0.5 * Math.sin(phase));
    const headBreath = 0.5 - 0.5 * Math.cos(phase - 0.6);

    // Attention: the pearl by default, the pointer while it is moving.
    const attention = pointer ? clamp(1 - (pointer.age - IDLE_AFTER) / 1.2, 0, 1) : 0;
    let targetYaw = pearl[2] * 3.2 + pearl[0] * 1.5;
    let targetPitch = -0.02 + pearl[1] * 2.6;
    if (attention > 0) {
      const pointerYaw = clamp(0.18 + pointer.x * 0.46, -0.26, 0.64);
      const pointerPitch = clamp(pointer.y * 0.24, -0.1, 0.24);
      targetYaw += (pointerYaw - targetYaw) * attention;
      targetPitch += (pointerPitch - targetPitch) * attention;
    }
    // Entrance: rises with its head bowed, then squares up to the visitor.
    if (entered < 0.55) {
      targetYaw = 0.12;
      targetPitch = -0.1;
    }
    if (openingFire && entered > 0.6) {
      openingFire = false;
      breathe(true);
    }

    let stiffness;
    let damping;
    let reachTo = 0;
    let liftTo = 0;
    const fire = state.fire;
    fire.charge = fire.front = fire.back = fire.power = 0;

    if (breathing) {
      const t = time - breathing.at;
      const since = t - breathing.charge; // time since release
      if (since < 0) {
        // Build-up: draw the head back and up while the glow gathers.
        const k = t / breathing.charge;
        fire.charge = k * k;
        targetYaw = 0.16;
        targetPitch = 0.3;
        reachTo = 0.055;
        liftTo = 0.028;
        stiffness = 40;
        damping = 11;
        breath = Math.max(breath, Math.min(1, k * 1.4));
      } else {
        if (!breathing.released) {
          breathing.released = true;
          reach.v -= 0.75; // lunge
          state.flickPhase = 0;
          flickAt = time;
        }
        const fading = clamp((since - breathing.burn) / breathing.fade, 0, 1);
        fire.front = ease(since / 0.32);
        fire.back = fading;
        fire.power = clamp(since / 0.1, 0, 1) * (1 - fading);
        fire.charge = Math.max(0, 1 - since * 4);
        // Aim, with a slow heavy sweep, then settle back.
        targetYaw = 0.34 + 0.12 * Math.sin(since * 2.3);
        targetPitch = -0.03 + 0.03 * Math.sin(since * 3.1);
        reachTo = since < 0.2 ? -0.05 : 0.012; // recoil
        stiffness = 55;
        damping = 9;
        if (fading >= 1) {
          breathing = null;
          nextFire = time + between(9, 17);
        }
      }
    } else if (time > nextFire) {
      breathe();
    }

    if (time > nextBlink) {
      blink();
      // Occasionally a double blink.
      nextBlink = time + (Math.random() < 0.2 ? 0.34 : between(2.5, 6.5));
    }
    if (time > nextMoment) {
      (Math.random() < 0.5 ? tiltHead : flickTail)();
      nextMoment = time + between(4, 9);
    }

    const y = yaw.step(targetYaw, dt, stiffness, damping);
    const p = pitch.step(targetPitch, dt, stiffness, damping);
    const r = roll.step(time < tiltUntil && !breathing ? tilt : 0, dt);

    const sinceBlink = time - blinkAt;
    const sinceFlick = time - flickAt;

    state.time = time;
    state.breath = breath;
    // Eyes narrow while it burns.
    state.blink = Math.max(
      sinceBlink < 0.26 ? Math.sin((sinceBlink / 0.26) * Math.PI) : 0,
      fire.power * 0.3,
    );
    state.flick = sinceFlick < 1.6 ? Math.sin(Math.min(1, sinceFlick / 0.2) * Math.PI * 0.5) * Math.exp(-sinceFlick * 2.6) : 0;
    state.flickPhase = sinceFlick * 11;
    state.head = [y, clamp(p + (headBreath - 0.5) * 0.07, -0.12, 0.34), r];
    state.thrust = [reach.step(reachTo, dt), lift.step(liftTo, dt), 0];
    // The mane lags behind the head and overshoots a little.
    state.lag = [lagYaw.step(y, dt) - y, lagPitch.step(p, dt) - p];
    // The whole body leans and turns after the pointer.
    state.lean = [
      leanX.step(attention > 0 ? pointer.x * attention : 0, dt),
      leanY.step(attention > 0 ? pointer.y * attention : 0, dt),
    ];
    state.pearl = pearl;
    state.reveal = ease(intro / (ENTRANCE_SECONDS * 0.75));
    state.rise = 1 - ease(intro / (ENTRANCE_SECONDS * 0.9));
    state.surge = 1 + 2.2 * (1 - ease(entered));
    state.glow = 1 + 0.18 * Math.sin(time * 2.1) + 0.08 * Math.sin(time * 5.3);
    return state;
  }

  // A finished, neutral pose for visitors who prefer reduced motion.
  function still() {
    Object.assign(state, { reveal: 1, rise: 0, surge: 0, pearl: [0, -0.018, 0] });
    return state;
  }

  return { state, step, still, blink, tiltHead, flickTail, breathe };
}
