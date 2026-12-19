// Scene rendering: sky, sea, islands, gates, boats, runway and the seaplane.
import { W, H, clamp, lerp, zoneAt } from "./config.js";

const HORIZON = 330;
function project(f, dist, x, alt) {
  const dz = Math.max(24, dist - f.dist);
  const s = 620 / dz;
  return {
    x: W / 2 + (x - f.x) * 300 * s,
    y: HORIZON + (f.alt - alt) * 1.25 * s + 26 * s,
    s, dz,
  };
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 6.29);
  ctx.fillStyle = fill; ctx.fill();
}

export function drawSky(ctx, f) {
  const z = zoneAt(f.dist);
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  g.addColorStop(0, z.sky[0]); g.addColorStop(0.62, z.sky[1]); g.addColorStop(1, z.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 42);
  // Sun with a wide warm halo, low over the water.
  const sx = W * 0.72 - f.x * 26, sy = 196 - f.alt * 0.06;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 250);
  halo.addColorStop(0, "rgba(255,244,200,.95)"); halo.addColorStop(0.25, "rgba(255,205,130,.45)");
  halo.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = halo; ctx.fillRect(sx - 260, sy - 260, 520, 520);
  ellipse(ctx, sx, sy, 44, 44, z.sun);
  // Distant island silhouettes in two parallax layers.
  for (const [off, col, amp] of [[0.012, "rgba(52,84,120,.55)", 74], [0.03, "rgba(38,70,96,.8)", 52]]) {
    ctx.beginPath(); ctx.moveTo(0, HORIZON + 4);
    for (let x = 0; x <= W; x += 32) {
      const n = Math.sin((x + f.dist * off * 60) * 0.008) + Math.sin((x - f.dist * off * 34) * 0.021) * 0.6;
      ctx.lineTo(x, HORIZON + 2 - Math.max(0, n) * amp);
    }
    ctx.lineTo(W, HORIZON + 4); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  // Birds.
  ctx.strokeStyle = "rgba(30,48,72,.75)"; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 211 + f.time * 22) % (W + 120)) - 60, by = 92 + (i % 3) * 34 + Math.sin(f.time * 3 + i) * 4;
    ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by); ctx.stroke();
  }
}

export function drawSea(ctx, f) {
  const z = zoneAt(f.dist);
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, z.sea[0]); g.addColorStop(1, z.sea[1]);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // Sun glitter path.
  const gx = W * 0.72 - f.x * 26;
  for (let i = 0; i < 42; i++) {
    const t = i / 42, y = HORIZON + 8 + t * t * 350;
    const wdt = 14 + t * 150, wob = Math.sin(i * 7.3 + f.time * 2) * (6 + t * 26);
    ctx.fillStyle = `rgba(255,220,150,${0.34 - t * 0.2})`;
    ctx.fillRect(gx - wdt / 2 + wob, y, wdt, 2 + t * 3);
  }
  // Moving wave bands give the speed away.
  for (let i = 0; i < 26; i++) {
    const rel = ((i * 160 - (f.dist % 160)) + 160) % 160;
    const t = 1 - rel / 160, y = HORIZON + 6 + t * t * 372;
    ctx.strokeStyle = `rgba(220,245,255,${0.05 + t * 0.2})`; ctx.lineWidth = 1 + t * 2.4;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 3 + f.time * 2) * 3 * t);
    ctx.stroke();
  }
  if (f.dist > 3800 && f.dist < 5700) drawRain(ctx, f);
}
function drawRain(ctx, f) {
  ctx.strokeStyle = "rgba(210,230,245,.4)"; ctx.lineWidth = 1.4; ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (i * 173 + f.time * 620) % (W + 80) - 40, y = (i * 97 + f.time * 880) % H;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
}

function drawIsland(ctx, f, isl) {
  const p = project(f, isl.dist, isl.x, 0);
  if (p.dz > 2600 || p.x < -700 || p.x > W + 700) return;
  const wdt = isl.w * 240 * p.s, peak = isl.peak * 1.25 * p.s;
  ellipse(ctx, p.x, p.y + 8 * p.s, wdt * 0.62, 20 * p.s, "rgba(255,240,200,.35)");
  poly(ctx, [[p.x - wdt, p.y], [p.x - wdt * 0.42, p.y - peak * 0.55], [p.x, p.y - peak],
    [p.x + wdt * 0.5, p.y - peak * 0.5], [p.x + wdt, p.y]], isl.volcano ? "#5b4a52" : "#2e6b57");
  poly(ctx, [[p.x - wdt * 0.42, p.y - peak * 0.55], [p.x, p.y - peak], [p.x + wdt * 0.2, p.y - peak * 0.42],
    [p.x - wdt * 0.1, p.y - peak * 0.3]], isl.volcano ? "#7a5c58" : "#3d8567");
  ellipse(ctx, p.x, p.y - 2, wdt * 0.98, 13 * p.s, "#e8d29a");
  if (isl.volcano) {
    ellipse(ctx, p.x, p.y - peak, wdt * 0.16, 9 * p.s, "#ff7a3c");
    ctx.fillStyle = "rgba(240,240,245,.5)";
    for (let i = 0; i < 4; i++) ellipse(ctx, p.x + Math.sin(f.time + i) * 14 * p.s + i * 16 * p.s,
      p.y - peak - (26 + i * 30) * p.s, (22 + i * 13) * p.s, (12 + i * 6) * p.s, "rgba(238,238,244,.42)");
    ctx.fillStyle = "#ffb03a";
    ctx.fillRect(p.x - 3 * p.s, p.y - peak, 6 * p.s, peak * 0.72);
  }
  // Palms and a lit village hut cluster on the shore.
  for (let i = 0; i < isl.palms; i++) {
    const px = p.x + Math.sin(isl.seed + i * 2.1) * wdt * 0.72, py = p.y - 4 * p.s;
    const th = (34 + (i % 3) * 10) * p.s;
    ctx.strokeStyle = "#5a4630"; ctx.lineWidth = Math.max(1, 3.4 * p.s);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 7 * p.s, py - th * 0.6, px + 13 * p.s, py - th); ctx.stroke();
    ctx.strokeStyle = "#2f9e63"; ctx.lineWidth = Math.max(1, 3 * p.s);
    for (let k = 0; k < 5; k++) {
      const a = -2.6 + k * 0.62;
      ctx.beginPath(); ctx.moveTo(px + 13 * p.s, py - th);
      ctx.quadraticCurveTo(px + 13 * p.s + Math.cos(a) * 20 * p.s, py - th + Math.sin(a) * 13 * p.s - 6 * p.s,
        px + 13 * p.s + Math.cos(a) * 30 * p.s, py - th + Math.sin(a) * 20 * p.s + 8 * p.s); ctx.stroke();
    }
  }
  if (p.s > 0.22) {
    for (let i = 0; i < 4; i++) {
      const hx = p.x - wdt * 0.4 + i * wdt * 0.24, hy = p.y - 8 * p.s;
      ctx.fillStyle = "#f2e3c2"; ctx.fillRect(hx, hy - 15 * p.s, 24 * p.s, 15 * p.s);
      poly(ctx, [[hx - 3 * p.s, hy - 15 * p.s], [hx + 12 * p.s, hy - 27 * p.s], [hx + 27 * p.s, hy - 15 * p.s]], "#b5523c");
      ctx.fillStyle = "#ffd76a"; ctx.fillRect(hx + 8 * p.s, hy - 10 * p.s, 7 * p.s, 7 * p.s);
    }
  }
}

function drawGate(ctx, f, gate, isNext) {
  const p = project(f, gate.dist, gate.x, gate.alt);
  if (p.dz > 1500 || p.dz < 12) return;
  const r = gate.r * p.s * 1.3;
  const col = gate.state === "done" ? "rgba(90,220,150,.5)" : gate.state === "missed" ? "rgba(160,170,180,.4)" : isNext ? "#ffd23e" : "#ff9a3c";
  ctx.save();
  ctx.shadowColor = col; ctx.shadowBlur = isNext ? 26 : 10;
  ctx.strokeStyle = col; ctx.lineWidth = clamp(9 * p.s, 2, 13);
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = clamp(3 * p.s, 1, 4);
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86, 0, 6.29); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.29 + f.time * (isNext ? 1.4 : 0.4);
    ellipse(ctx, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, clamp(6 * p.s, 1.6, 7), clamp(6 * p.s, 1.6, 7), "#fff6d8");
  }
  if (isNext && p.dz < 900) {
    ctx.fillStyle = "#fff"; ctx.font = `700 ${clamp(22 * p.s, 13, 30)}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText(`GATE ${gate.id}`, p.x, p.y - r - 14);
  }
}

function drawBoat(ctx, f, boat) {
  const p = project(f, boat.dist, boat.x, 0);
  if (p.dz > 2200 || p.dz < 14) return;
  const s = Math.min(p.s, 1.25), bob = Math.sin(f.time * 2 + boat.id) * 3 * s;
  ellipse(ctx, p.x, p.y + 10 * s, 120 * s, 13 * s, "rgba(255,255,255,.35)");
  poly(ctx, [[p.x - 105 * s, p.y + bob], [p.x + 105 * s, p.y + bob], [p.x + 72 * s, p.y + 30 * s + bob], [p.x - 66 * s, p.y + 30 * s + bob]], `hsl(${boat.hue} 62% 42%)`);
  ctx.fillStyle = "#f4ead2"; ctx.fillRect(p.x - 52 * s, p.y - 34 * s + bob, 78 * s, 34 * s);
  ctx.fillStyle = "#274b63"; ctx.fillRect(p.x - 42 * s, p.y - 27 * s + bob, 16 * s, 13 * s);
  ctx.fillRect(p.x - 16 * s, p.y - 27 * s + bob, 16 * s, 13 * s);
  ctx.strokeStyle = "#3a3a3a"; ctx.lineWidth = Math.max(1, 3 * s);
  ctx.beginPath(); ctx.moveTo(p.x + 42 * s, p.y + bob); ctx.lineTo(p.x + 42 * s, p.y - 92 * s + bob); ctx.stroke();
  poly(ctx, [[p.x + 42 * s, p.y - 92 * s + bob], [p.x + 42 * s, p.y - 14 * s + bob], [p.x + 92 * s, p.y - 14 * s + bob]], "rgba(255,250,235,.92)");
  const done = boat.state === "supplied";
  ctx.fillStyle = done ? "#57d98a" : "#ffd23e"; ctx.font = `800 ${clamp(24 * s, 12, 30)}px system-ui`; ctx.textAlign = "center";
  ctx.fillText(done ? "SUPPLIED ✓" : `DROP ${boat.id} — SPACE`, p.x, p.y - 112 * s + bob);
  if (!done) { ctx.strokeStyle = "rgba(255,210,62,.8)"; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(p.x, p.y - 10 * s, 128 * s, 0, 6.29); ctx.stroke(); ctx.setLineDash([]); }
}

function drawDrone(ctx, f, d) {
  const p = project(f, d.dist, d.x + Math.sin(f.time * 1.7 + d.phase) * 0.22, d.alt + Math.sin(f.time * 2.4 + d.phase) * 14);
  if (p.dz > 1600 || p.dz < 150 || d.hit) return;
  const s = Math.min(p.s, 1.05);
  ctx.fillStyle = "#39424e"; ctx.fillRect(p.x - 26 * s, p.y - 7 * s, 52 * s, 14 * s);
  ctx.strokeStyle = "rgba(230,240,250,.85)"; ctx.lineWidth = Math.max(1, 3 * s);
  for (const dx of [-34, 34]) { ctx.beginPath(); ctx.moveTo(p.x + (dx - 22) * s, p.y - 13 * s); ctx.lineTo(p.x + (dx + 22) * s, p.y - 13 * s); ctx.stroke(); }
  ellipse(ctx, p.x, p.y, 6 * s, 6 * s, Math.sin(f.time * 9) > 0 ? "#ff4444" : "#7a1d1d");
}

function drawRunway(ctx, f, world) {
  const dz = world.runwayDist - f.dist;
  if (dz > 2400 || dz < -200) return;
  const t = clamp(1 - dz / 2400, 0, 1);
  const cx = W / 2 - f.x * 210;
  const farY = HORIZON + 26 + t * 90, nearY = H + 30;
  const farHalf = 26 + t * 74, nearHalf = 190 + t * 190;
  poly(ctx, [[cx - nearHalf, nearY], [cx + nearHalf, nearY], [cx + farHalf, farY], [cx - farHalf, farY]], "#2e3b47");
  poly(ctx, [[cx - nearHalf, nearY], [cx - farHalf, farY], [cx - farHalf + 12, farY], [cx - nearHalf + 34, nearY]], "#46586a");
  ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 4; ctx.setLineDash([22, 18]);
  ctx.beginPath(); ctx.moveTo(cx, nearY); ctx.lineTo(cx, farY); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 9; i++) {
    const k = i / 8, y = lerp(nearY - 26, farY + 8, k), half = lerp(nearHalf - 14, farHalf - 4, k);
    ellipse(ctx, cx - half, y, 6, 6, "#ffd76a");
    ellipse(ctx, cx + half, y, 6, 6, "#ffd76a");
  }
  if (dz < 1500) {
    ctx.fillStyle = "#fff"; ctx.font = "800 24px system-ui"; ctx.textAlign = "center";
    ctx.fillText("HARBOR RUNWAY — LAND SLOW + CENTERED", cx, farY - 20);
  }
}

export function drawWorld(ctx, f, world) {
  drawSky(ctx, f); drawSea(ctx, f);
  const items = [];
  for (const isl of world.islands) items.push([isl.dist, () => drawIsland(ctx, f, isl)]);
  for (const b of world.buoys) items.push([b.dist, () => {
    const p = project(f, b.dist, b.x, 0); if (p.dz > 1800 || p.dz < 18) return;
    poly(ctx, [[p.x - 12 * p.s, p.y], [p.x + 12 * p.s, p.y], [p.x, p.y - 34 * p.s]], "#ff6a3c");
    ellipse(ctx, p.x, p.y - 36 * p.s, 5 * p.s, 5 * p.s, Math.sin(f.time * 5 + b.dist) > 0 ? "#ffe27a" : "#8a6a20");
  }]);
  for (const boat of world.boats) items.push([boat.dist, () => drawBoat(ctx, f, boat)]);
  const next = world.gates.find(g => g.state === "open");
  for (const gate of world.gates) items.push([gate.dist, () => drawGate(ctx, f, gate, gate === next)]);
  for (const d of world.drones) items.push([d.dist, () => drawDrone(ctx, f, d)]);
  for (const c of world.clouds) items.push([c.dist, () => {
    const p = project(f, c.dist, c.x, c.alt); if (p.dz > 2400 || p.dz < 60) return;
    const s = p.s * c.s;
    for (const [dx, dy, r] of [[-70, 8, 52], [0, -14, 72], [74, 10, 54], [8, 16, 80]])
      ellipse(ctx, p.x + dx * s, p.y + dy * s, r * s, r * 0.42 * s, "rgba(255,251,244,.82)");
  }]);
  items.push([world.runwayDist, () => drawRunway(ctx, f, world)]);
  items.filter(([d]) => d > f.dist - 80).sort((a, b) => b[0] - a[0]).forEach(([, fn]) => fn());
  // Falling cargo crates and splashes.
  for (const c of f.drops) {
    const p = project(f, c.dist, c.x, c.alt);
    ctx.fillStyle = "#c98a3d"; ctx.fillRect(p.x - 13 * p.s, p.y - 13 * p.s, 26 * p.s, 26 * p.s);
    poly(ctx, [[p.x - 34 * p.s, p.y - 34 * p.s], [p.x + 34 * p.s, p.y - 34 * p.s], [p.x, p.y - 14 * p.s]], "#fff2d8");
  }
  for (const sp of f.splashes) {
    const p = project(f, sp.dist, sp.x, 0);
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, sp.r * p.s, sp.r * 0.3 * p.s, 0, 0, 6.29); ctx.stroke();
  }
}

export function drawPlane(ctx, f) {
  const cx = W / 2 + f.bank * 34, cy = 548 + f.pitch * 26 + Math.sin(f.time * 2.2) * 4;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(f.bank * 0.34);
  // Wake shadow on the water when low.
  ellipse(ctx, 0, 150 - f.alt * 0.12, 210, 22, "rgba(4,30,48,.28)");
  // Wings with ember tips and lit navigation lights.
  poly(ctx, [[-18, -34], [-292, 26], [-306, 52], [-30, 18]], "#e8eef2");
  poly(ctx, [[18, -34], [292, 26], [306, 52], [30, 18]], "#d7e2ea");
  poly(ctx, [[-292, 26], [-306, 52], [-238, 44], [-226, 20]], "#e4572e");
  poly(ctx, [[292, 26], [306, 52], [238, 44], [226, 20]], "#e4572e");
  ellipse(ctx, -300, 42, 9, 9, Math.sin(f.time * 6) > 0 ? "#ff3b30" : "#7a1d18");
  ellipse(ctx, 300, 42, 9, 9, Math.sin(f.time * 6) > 0 ? "#35e065" : "#176b34");
  // Tailplane and fin.
  poly(ctx, [[-16, 78], [-118, 112], [-124, 128], [-14, 104]], "#cfdce6");
  poly(ctx, [[16, 78], [118, 112], [124, 128], [14, 104]], "#cfdce6");
  poly(ctx, [[-10, 62], [0, -2], [16, 66], [4, 92]], "#e4572e");
  ctx.fillStyle = "#fff"; ctx.font = "800 17px system-ui"; ctx.textAlign = "center"; ctx.fillText("E1", 2, 58);
  // Fuselage, cheatline, windows.
  const body = ctx.createLinearGradient(-58, 0, 58, 0);
  body.addColorStop(0, "#b9c9d6"); body.addColorStop(0.5, "#ffffff"); body.addColorStop(1, "#a9bdcd");
  ctx.beginPath(); ctx.ellipse(0, 22, 57, 108, 0, 0, 6.29); ctx.fillStyle = body; ctx.fill();
  ctx.fillStyle = "#e4572e"; ctx.fillRect(-57, 34, 114, 13);
  ctx.fillStyle = "#17384f";
  for (const wy of [8, 58, 76]) { ellipse(ctx, -34, wy, 9, 7, "#17384f"); ellipse(ctx, 34, wy, 9, 7, "#17384f"); }
  // Cockpit glass with the pilot and a lit instrument glow.
  const glass = ctx.createLinearGradient(0, -86, 0, -18);
  glass.addColorStop(0, "#bfe9ff"); glass.addColorStop(1, "#1d5f86");
  ctx.beginPath(); ctx.ellipse(0, -48, 38, 42, 0, 0, 6.29); ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = "#f4f8fb"; ctx.lineWidth = 5; ctx.stroke();
  ellipse(ctx, 0, -38, 13, 14, "#8a5a3b");
  poly(ctx, [[-15, -50], [15, -50], [11, -62], [-11, -62]], "#274b63");
  ellipse(ctx, -17, -20, 5, 5, "#7df0c8"); ellipse(ctx, 0, -16, 5, 5, "#ffd76a"); ellipse(ctx, 17, -20, 5, 5, "#ff9a6a");
  // Propeller blur disc and spinner at the nose.
  ctx.save(); ctx.translate(0, -104);
  ellipse(ctx, 0, 0, 96, 17, "rgba(230,240,248,.30)");
  ctx.rotate(f.time * 38);
  ctx.fillStyle = "rgba(40,48,58,.75)";
  ctx.fillRect(-94, -4, 188, 8); ctx.fillRect(-4, -15, 8, 30);
  ctx.restore();
  ellipse(ctx, 0, -104, 15, 15, "#e4572e"); ellipse(ctx, 0, -104, 6, 6, "#fff");
  // Pontoons on struts.
  for (const sx of [-86, 86]) {
    ctx.strokeStyle = "#5b7183"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sx * 0.45, 66); ctx.lineTo(sx, 112); ctx.moveTo(sx * 0.45, 96); ctx.lineTo(sx, 112); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, 122, 24, 62, 0, 0, 6.29); ctx.fillStyle = "#e4572e"; ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx - 6, 104, 8, 34, 0, 0, 6.29); ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fill();
  }
  ctx.restore();
  if (f.shake > 0) { ctx.fillStyle = `rgba(255,70,40,${f.shake * 0.16})`; ctx.fillRect(0, 0, W, H); }
}
