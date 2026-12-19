// World generation: sky gates, cargo boats, islands, drones, clouds.
import { COURSE_M, GATE_COUNT, seeded } from "./config.js";

export function buildWorld() {
  const rnd = seeded(20261220);
  const gates = [];
  for (let i = 0; i < GATE_COUNT; i++) {
    gates.push({
      id: i + 1, dist: 520 + i * 470, x: Math.sin(i * 1.7) * 0.85,
      alt: 120 + (i % 4) * 55 + rnd() * 30, r: 62, state: "open",
    });
  }
  const boats = [1750, 3550, 5350].map((dist, i) => ({
    id: i + 1, dist, x: [-0.9, 0.8, -0.4][i], state: "waiting", hue: [18, 200, 130][i],
  }));
  const islands = [];
  for (let d = 250; d < COURSE_M + 900; d += 330 + rnd() * 260) {
    const side = rnd() < 0.5 ? -1 : 1;
    islands.push({
      dist: d, x: side * (1.7 + rnd() * 1.6), w: 0.9 + rnd() * 1.3,
      peak: 90 + rnd() * 190, volcano: d > 2100 && d < 3900 && rnd() < 0.4,
      palms: 3 + Math.floor(rnd() * 6), seed: rnd() * 10,
    });
  }
  const drones = [];
  for (let i = 0; i < 9; i++) {
    drones.push({ dist: 900 + i * 720 + rnd() * 200, x: Math.sin(i * 2.3) * 1.1, alt: 150 + rnd() * 180, phase: rnd() * 6.28, hit: false });
  }
  const clouds = [];
  for (let i = 0; i < 46; i++) clouds.push({ dist: rnd() * (COURSE_M + 1200), x: (rnd() - 0.5) * 7, alt: 300 + rnd() * 260, s: 0.6 + rnd() * 1.5 });
  const buoys = [];
  for (let d = 300; d < COURSE_M; d += 300) buoys.push({ dist: d, x: (d / 300 % 2 ? -1.25 : 1.25) });
  return { gates, boats, islands, drones, clouds, buoys, runwayDist: COURSE_M };
}

export function newFlight(shot) {
  const presets = {
    1: { dist: -80, x: 0, alt: 150, speed: 118, score: 0, gates: 0, drops: 0 },
    2: { dist: 2880, x: -0.35, alt: 230, speed: 132, score: 4850, gates: 6, drops: 1 },
    3: { dist: 4080, x: -0.3, alt: 190, speed: 126, score: 8200, gates: 8, drops: 2 },
    4: { dist: 6880, x: 0.08, alt: 105, speed: 92, score: 12400, gates: 14, drops: 3 },
  };
  const p = presets[shot] || presets[1];
  return {
    mode: "flying", time: 0, dist: p.dist, x: p.x, alt: p.alt, speed: p.speed,
    throttle: 0.72, bank: 0, pitch: 0, heading: 42, fuel: 86, hull: 100,
    score: p.score, gatesDone: p.gates, dropsDone: p.drops, combo: 1,
    cargo: 3 - p.drops, message: "", messageT: 0, shake: 0, stall: false,
    bannerT: shot ? 0 : 5, result: "", drops: [], splashes: [],
  };
}
