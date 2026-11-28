// Turns a flag image into pie slices and groups look-alike flags (SPEC 3.5 and 6.2).
import { Resvg } from "@resvg/resvg-js";
import { deltaE2000, fromHex, rgbToLab, toHex } from "./color.mjs";

export const DEFAULTS = { mergeDeltaE: 5, minShare: 0.15, tieShare: 0.2 };
export const MATCH = { shareTolerance: 2, maxDeltaE: 14 };

export function render(svg, width = 1200) {
  const image = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    shapeRendering: 1, // crisp edges, so borders between colours add no blended pixels
    font: { loadSystemFonts: false },
  }).render();
  return { pixels: image.pixels, width: image.width, height: image.height };
}

/** Slices of an RGBA buffer, largest first. */
export function slicesFromPixels(pixels, options = {}) {
  const { mergeDeltaE, minShare, tieShare } = { ...DEFAULTS, ...options };
  const histogram = new Map();
  for (let i = 0, index = 0; i < pixels.length; i += 4, index++) {
    const alpha = pixels[i + 3];
    if (alpha < 128) continue;
    // resvg returns premultiplied alpha.
    const rgb = [0, 1, 2].map((c) => Math.min(255, Math.round((pixels[i + c] * 255) / alpha)));
    const key = (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
    const entry = histogram.get(key);
    if (entry) entry.count++;
    else histogram.set(key, { rgb, count: 1, first: index });
  }

  const clusters = [];
  for (const colour of [...histogram.values()].sort((a, b) => b.count - a.count || a.first - b.first)) {
    const lab = rgbToLab(colour.rgb);
    const near = nearest(clusters, lab);
    if (near && near.distance < mergeDeltaE) {
      near.cluster.count += colour.count;
      near.cluster.first = Math.min(near.cluster.first, colour.first);
    } else {
      clusters.push({ ...colour, lab });
    }
  }

  const total = clusters.reduce((sum, c) => sum + c.count, 0);
  const kept = clusters.filter((c) => (c.count / total) * 100 >= minShare);
  for (const small of clusters) {
    if (!kept.includes(small)) nearest(kept, small.lab).cluster.count += small.count;
  }

  const slices = kept.map((c) => ({ color: toHex(c.rgb), share: (c.count / total) * 100, order: c.first }));
  return roundShares(orderSlices(slices, tieShare));
}

function nearest(clusters, lab) {
  let best = null;
  for (const cluster of clusters) {
    const distance = deltaE2000(cluster.lab, lab);
    if (!best || distance < best.distance) best = { cluster, distance };
  }
  return best;
}

/** Largest first; shares within `tieShare` of each other keep their `order`. */
export function orderSlices(slices, tieShare = DEFAULTS.tieShare) {
  const sorted = [...slices].sort((a, b) => b.share - a.share);
  const result = [];
  for (let start = 0; start < sorted.length; ) {
    let end = start + 1;
    while (end < sorted.length && sorted[start].share - sorted[end].share <= tieShare) end++;
    result.push(...sorted.slice(start, end).sort((a, b) => a.order - b.order));
    start = end;
  }
  return result;
}

/** One decimal place, with the largest slice corrected so the total is exactly 100. */
export function roundShares(slices) {
  const tenths = slices.map((s) => Math.round(s.share * 10));
  const largest = tenths.indexOf(Math.max(...tenths));
  tenths[largest] += 1000 - tenths.reduce((a, b) => a + b, 0);
  return slices.map((s, i) => ({ color: s.color, share: tenths[i] / 10 }));
}

/** Pairs every slice of `a` with a similar slice of `b`. Returns indexes into `b`, or null. */
export function matchSlices(a, b, options = {}) {
  const { shareTolerance, maxDeltaE } = { ...MATCH, ...options };
  if (a.length !== b.length) return null;
  const labs = (slices) => slices.map((s) => rgbToLab(fromHex(s.color)));
  const [la, lb] = [labs(a), labs(b)];
  const candidates = a.map((slice, i) =>
    b
      .map((other, j) => ({ j, distance: deltaE2000(la[i], lb[j]), gap: Math.abs(slice.share - other.share) }))
      .filter((c) => c.gap <= shareTolerance + 1e-9 && c.distance < maxDeltaE)
      .sort((x, y) => x.distance - y.distance),
  );
  const pairs = new Array(a.length);
  const used = new Set();
  const search = (i) => {
    if (i === a.length) return true;
    for (const { j } of candidates[i]) {
      if (used.has(j)) continue;
      used.add(j);
      pairs[i] = j;
      if (search(i + 1)) return true;
      used.delete(j);
    }
    return false;
  };
  return search(0) ? pairs : null;
}

/**
 * Groups codes so that every pair inside a group matches (near matches cannot chain).
 * `together` forces codes into one group; `apart` keeps two codes in different groups.
 */
export function groupFlags(slicesByCode, { together = [], apart = [] } = {}) {
  const forced = new Set(together.flat());
  const groups = together.map((codes) => [...codes]);
  const kept = (a, b) => apart.some((pair) => pair.includes(a) && pair.includes(b));
  for (const code of Object.keys(slicesByCode).sort()) {
    if (forced.has(code)) continue;
    const home = groups.find(
      (group) =>
        !group.some((member) => forced.has(member)) &&
        group.every((member) => !kept(code, member) && matchSlices(slicesByCode[member], slicesByCode[code])),
    );
    if (home) home.push(code);
    else groups.push([code]);
  }
  return groups.map((group) => group.sort()).sort((a, b) => a[0].localeCompare(b[0]));
}

/** The average chart of a group, so it favours none of its flags. */
export function averageSlices(members) {
  const [base, ...others] = members;
  if (others.length === 0) return base;
  const sums = base.map((s, order) => ({ rgb: fromHex(s.color), share: s.share, order }));
  for (const other of others) {
    // Forced groups may not match within the normal limits, so widen them.
    const pairs = matchSlices(base, other, { shareTolerance: 100, maxDeltaE: 200 });
    if (!pairs) throw new Error("Grouped flags must have the same number of slices");
    pairs.forEach((j, i) => {
      sums[i].share += other[j].share;
      fromHex(other[j].color).forEach((value, c) => (sums[i].rgb[c] += value));
    });
  }
  const n = members.length;
  return roundShares(
    orderSlices(sums.map((s) => ({ color: toHex(s.rgb.map((v) => v / n)), share: s.share / n, order: s.order }))),
  );
}
