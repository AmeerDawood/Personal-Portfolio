// dragon.glb is a single static mesh with no skeleton, so this builds the
// "rig" as per-vertex weights that the vertex shader deforms with.
// All coordinates are in model space: the head is at the top, facing -x.

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// UV seams duplicate vertices; merge them by position so nothing can split.
function weld(position) {
  const ids = new Int32Array(position.count);
  const points = [];
  const seen = new Map();

  for (let i = 0; i < position.count; i++) {
    const p = [position.getX(i), position.getY(i), position.getZ(i)];
    const key = p.map((v) => v.toFixed(5)).join();
    if (!seen.has(key)) {
      seen.set(key, points.length);
      points.push(p);
    }
    ids[i] = seen.get(key);
  }

  return { ids, points };
}

function neighbours(index, ids, count) {
  const sets = Array.from({ length: count }, () => new Set());
  for (let t = 0; t < index.count; t += 3) {
    const tri = [0, 1, 2].map((k) => ids[index.getX(t + k)]);
    for (let k = 0; k < 3; k++) {
      const a = tri[k];
      const b = tri[(k + 1) % 3];
      if (a !== b) {
        sets[a].add(b);
        sets[b].add(a);
      }
    }
  }
  return sets.map((s) => [...s]);
}

// Distance along the surface from one vertex (Dijkstra with a binary heap).
function surfaceDistance(points, edges, start) {
  const dist = new Float64Array(points.length).fill(Infinity);
  const heap = [[0, start]];
  dist[start] = 0;

  const push = (item) => {
    let i = heap.push(item) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= item[0]) break;
      heap[i] = heap[up];
      i = up;
    }
    heap[i] = item;
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
        if (heap[child][0] >= last[0]) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };

  while (heap.length) {
    const [d, i] = pop();
    if (d > dist[i]) continue;
    for (const j of edges[i]) {
      const next = d + Math.hypot(...points[i].map((v, k) => v - points[j][k]));
      if (next < dist[j]) {
        dist[j] = next;
        push([next, j]);
      }
    }
  }

  return dist;
}

function relax(values, edges, passes) {
  let current = values;
  for (let pass = 0; pass < passes; pass++) {
    current = current.map((v, i) => {
      if (!edges[i].length) return v;
      let sum = 0;
      for (const j of edges[i]) sum += current[j];
      return (v + sum / edges[i].length) / 2;
    });
  }
  return current;
}

const lowest = (points, score, keep) =>
  points.reduce(
    (best, p, i) => (keep(p, i) && (best < 0 || score(p) < score(points[best])) ? i : best),
    -1,
  );

export function buildRig(geometry) {
  const { ids, points } = weld(geometry.attributes.position);
  const edges = neighbours(geometry.index, ids, points.length);

  // The dragon is the largest connected piece; anything else is the pearl.
  const piece = new Int32Array(points.length).fill(-1);
  const sizes = [];
  for (let i = 0; i < points.length; i++) {
    if (piece[i] >= 0) continue;
    const id = sizes.push(0) - 1;
    const stack = [i];
    piece[i] = id;
    while (stack.length) {
      const v = stack.pop();
      sizes[id]++;
      for (const j of edges[v]) {
        if (piece[j] < 0) {
          piece[j] = id;
          stack.push(j);
        }
      }
    }
  }
  const body = sizes.indexOf(Math.max(...sizes));
  const isBody = (i) => piece[i] === body;

  const nose = lowest(points, (p) => p[0], (p, i) => isBody(i) && p[1] > 0.4);
  const tailTip = lowest(points, (p) => p[0], (p, i) => isBody(i) && p[1] < 0.25);
  const fromNose = relax(surfaceDistance(points, edges, nose), edges, 12);
  const fromTail = relax(surfaceDistance(points, edges, tailTip), edges, 6);
  const length = Math.max(...fromNose.filter((d, i) => isBody(i)));

  // Head weight is diffused over the surface so the neck bends without a crease.
  const headWeight = relax(
    points.map(([, y], i) =>
      isBody(i) ? Math.max(1 - smooth(0.36, 0.95, fromNose[i]), smooth(0.4, 0.58, y)) : 0,
    ),
    edges,
    40,
  );

  const rows = points.map(([x, y, z], i) => {
    if (!isBody(i)) return { along: 0, head: 0, mane: 0, chest: 0, tail: 0, pearl: 1 };

    const head = headWeight[i];
    const mane = smooth(-0.02, 0.6, x) * smooth(0.38, 0.52, y);
    const chest = Math.exp(-((x - 0.07) ** 2 + (y - 0.13) ** 2 + (z - 0.1) ** 2) / 0.022);
    const tail = 1 - Math.min(1, fromTail[i] / 0.7);
    return { along: fromNose[i], head, mane, chest, tail, pearl: 0 };
  });

  // Averaged normals, so breathing cannot open the UV seams.
  const normal = geometry.attributes.normal;
  const sum = points.map(() => [0, 0, 0]);
  for (let i = 0; i < ids.length; i++) {
    sum[ids[i]][0] += normal.getX(i);
    sum[ids[i]][1] += normal.getY(i);
    sum[ids[i]][2] += normal.getZ(i);
  }

  const count = ids.length;
  const weights = new Float32Array(count * 4); // along, head, mane, chest
  const extras = new Float32Array(count * 2); // tail, pearl
  const inflate = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const row = rows[ids[i]];
    weights.set([row.along, row.head, row.mane, row.chest], i * 4);
    extras.set([row.tail, row.pearl], i * 2);
    const n = sum[ids[i]];
    const len = Math.hypot(...n) || 1;
    inflate.set([n[0] / len, n[1] / len, n[2] / len], i * 3);
  }

  return { weights, extras, inflate, length };
}
