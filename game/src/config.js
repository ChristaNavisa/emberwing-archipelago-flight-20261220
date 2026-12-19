// Emberwing Archipelago — course constants and the four island zones.
export const W = 1280, H = 720;
export const COURSE_M = 7600;
export const GATE_COUNT = 14;
export const DROP_COUNT = 3;
export const ZONES = [
  { name: "LAGOON DAWN", until: 1900, sky: ["#2b6ea8", "#f7c873", "#ffe9bd"], sea: ["#1b7f9e", "#0d4d6e"], sun: "#fff3c4", wind: 0.2 },
  { name: "VOLCANO PASS", until: 3800, sky: ["#4a5f9e", "#e88a5a", "#ffd9a0"], sea: ["#17617f", "#0a3d5c"], sun: "#ffe1a8", wind: 0.55 },
  { name: "STORM STRAIT", until: 5700, sky: ["#2c3e63", "#6f87a8", "#c8d4de"], sea: ["#14506e", "#082f4a"], sun: "#dfe9f2", wind: 1.15 },
  { name: "SUNSET HARBOR", until: 99999, sky: ["#3d3f7d", "#e2705e", "#ffc98a"], sea: ["#155e7d", "#0a3a5e"], sun: "#ffd9a0", wind: 0.35 },
];
export function zoneAt(dist) { return ZONES.find(z => dist < z.until) || ZONES[3]; }
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
// Small deterministic generator so every run flies the same archipelago.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
