import { Vector3 } from "three";
import { NECK, WAVE } from "./material";

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const neck = new Vector3(...NECK);

// Where a point on the head ends up after the vertex shader has moved it.
export function headPoint(target, rest, state) {
  const [yaw, pitch, roll] = state.head;
  target
    .fromArray(rest)
    .sub(neck)
    .applyAxisAngle(X, roll)
    .applyAxisAngle(Z, -pitch)
    .applyAxisAngle(Y, yaw)
    .add(neck);
  target.x += state.thrust[0];
  target.y += state.thrust[1];

  const size = (WAVE.base + WAVE.extra * smoothstep(0.5, 2.2, WAVE.headAlong)) * state.surge;
  const travel = WAVE.headAlong * WAVE.number - state.time * WAVE.speed;
  target.x += size * Math.sin(travel);
  target.z += size * 1.25 * Math.sin(travel + 1.7);
  target.y += size * 0.5 * Math.sin(travel * 0.8 + 0.6);
  return target;
}

function smoothstep(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
