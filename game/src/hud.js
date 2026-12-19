// Cockpit HUD: gauges, heading tape, radar, mission panel and end cards.
import { W, H, GATE_COUNT, DROP_COUNT, clamp, zoneAt } from "./config.js";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(8,26,44,.72)"; ctx.strokeStyle = "rgba(160,220,255,.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}
function gauge(ctx, x, y, r, value, max, label, unit, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fillStyle = "rgba(6,20,36,.85)"; ctx.fill();
  ctx.strokeStyle = "rgba(190,230,255,.8)"; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 ? "rgba(200,230,255,.5)" : "#fff"; ctx.lineWidth = i % 5 ? 1.4 : 2.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(value / max, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 16), y + Math.sin(a) * (r - 16)); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.font = "800 19px system-ui"; ctx.fillText(Math.round(value), x, y + r * 0.52);
  ctx.font = "700 10px system-ui"; ctx.fillStyle = "#a9d6f2"; ctx.fillText(`${label} ${unit}`, x, y + r * 0.52 + 14);
}
function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.roundRect(x, y, w, 12, 6); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w * clamp(frac, 0, 1), 12, 6); ctx.fill();
  ctx.fillStyle = "#eaf6ff"; ctx.font = "700 11px system-ui"; ctx.textAlign = "left";
  ctx.fillText(label, x, y - 4);
}

export function drawHud(ctx, f, world) {
  const zone = zoneAt(f.dist);
  // Heading tape across the top.
  panel(ctx, W / 2 - 250, 14, 500, 52);
  ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - 242, 18, 484, 44); ctx.clip();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  for (let d = -60; d <= 60; d += 10) {
    const heading = ((Math.round(f.heading / 10) * 10 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (f.heading % 10)) * 4;
    ctx.fillRect(x, 22, 2, heading % 30 ? 9 : 15);
    if (heading % 30 === 0) { ctx.font = "700 13px system-ui"; ctx.fillText(heading === 0 ? "N" : heading === 90 ? "E" : String(heading), x, 58); }
  }
  ctx.restore();
  ctx.fillStyle = "#ffd23e"; ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 66); ctx.lineTo(W / 2 + 8, 66); ctx.lineTo(W / 2, 54); ctx.closePath(); ctx.fill();
  // Mission panel, top-left.
  panel(ctx, 16, 14, 322, 118);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd76a"; ctx.font = "900 21px system-ui";
  ctx.fillText("EMBERWING ARCHIPELAGO", 32, 44);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "700 14px system-ui";
  ctx.fillText(`${zone.name} · 14 GATES · 3 CARGO DROPS`, 32, 68);
  ctx.fillText(`SCORE ${f.score.toLocaleString()}   COMBO ×${f.combo}   ${Math.floor(f.time / 60)}:${String(Math.floor(f.time % 60)).padStart(2, "0")}`, 32, 92);
  for (let i = 0; i < GATE_COUNT; i++) {
    ctx.beginPath(); ctx.arc(38 + i * 21, 114, 7, 0, 6.29);
    ctx.fillStyle = world.gates[i].state === "done" ? "#57d98a" : world.gates[i].state === "missed" ? "#77828d" : "#ffd23e";
    ctx.fill();
  }
  // Gauges bottom-left, systems bottom-right.
  gauge(ctx, 86, H - 92, 62, f.speed, 220, "SPEED", "KT", "#ffd23e");
  gauge(ctx, 224, H - 92, 62, f.alt, 520, "ALT", "FT×10", "#7df0c8");
  panel(ctx, W - 286, H - 158, 270, 142);
  bar(ctx, W - 262, H - 118, 222, f.fuel / 100, f.fuel < 22 ? "#ff5a4a" : "#ffb03a", `FUEL ${Math.round(f.fuel)}%`);
  bar(ctx, W - 262, H - 84, 222, f.hull / 100, f.hull < 35 ? "#ff5a4a" : "#57d98a", `HULL ${Math.round(f.hull)}%`);
  bar(ctx, W - 262, H - 50, 222, f.throttle, "#6ac8ff", `THROTTLE ${Math.round(f.throttle * 100)}%  CARGO ${f.cargo}/${DROP_COUNT}`);
  // Radar, top-right.
  const rx = W - 104, ry = 104;
  ctx.beginPath(); ctx.arc(rx, ry, 82, 0, 6.29); ctx.fillStyle = "rgba(6,28,34,.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(125,240,200,.8)"; ctx.lineWidth = 2; ctx.stroke();
  for (const rr of [28, 55]) { ctx.beginPath(); ctx.arc(rx, ry, rr, 0, 6.29); ctx.strokeStyle = "rgba(125,240,200,.35)"; ctx.stroke(); }
  const sweep = f.time * 1.8 % 6.29;
  ctx.strokeStyle = "rgba(125,240,200,.9)"; ctx.beginPath(); ctx.moveTo(rx, ry);
  ctx.lineTo(rx + Math.cos(sweep) * 80, ry + Math.sin(sweep) * 80); ctx.stroke();
  const blip = (dist, x, color, r = 4) => {
    const dz = dist - f.dist; if (dz < -100 || dz > 1800) return;
    ctx.beginPath(); ctx.arc(rx + clamp(x - f.x, -1.8, 1.8) * 38, ry - dz / 1800 * 74, r, 0, 6.29);
    ctx.fillStyle = color; ctx.fill();
  };
  world.gates.forEach(g => g.state === "open" && blip(g.dist, g.x, "#ffd23e", 5));
  world.boats.forEach(b => b.state === "waiting" && blip(b.dist, b.x, "#6ac8ff", 5));
  world.drones.forEach(d => !d.hit && blip(d.dist, d.x, "#ff6a5a"));
  ctx.beginPath(); ctx.moveTo(rx, ry - 9); ctx.lineTo(rx - 7, ry + 8); ctx.lineTo(rx + 7, ry + 8);
  ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.fillStyle = "#a9f2d8"; ctx.font = "700 11px system-ui"; ctx.textAlign = "center"; ctx.fillText("RADAR", rx, ry + 100);
  // Next objective arrow.
  const nextGate = world.gates.find(g => g.state === "open");
  const target = nextGate ? { x: nextGate.x, alt: nextGate.alt, label: `GATE ${nextGate.id}` }
    : { x: 0, alt: 60, label: "RUNWAY" };
  const dx = clamp((target.x - f.x) * 180, -260, 260), dy = clamp((f.alt - target.alt) * 0.5, -90, 90);
  ctx.save(); ctx.translate(W / 2 + dx, 300 + dy); ctx.rotate(Math.atan2(dy, dx || 1) * 0.35);
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(-16, 0); ctx.moveTo(16, 0); ctx.lineTo(38, 0);
  ctx.moveTo(0, -38); ctx.lineTo(0, -16); ctx.moveTo(0, 16); ctx.lineTo(0, 38); ctx.stroke(); ctx.restore();
  ctx.fillStyle = "#fff"; ctx.font = "800 14px system-ui"; ctx.textAlign = "center";
  ctx.fillText(target.label, W / 2 + dx, 352 + dy);
  // Warnings and transient message.
  ctx.textAlign = "center";
  if (f.stall) { ctx.fillStyle = "#ff5a4a"; ctx.font = "900 30px system-ui"; ctx.fillText("⚠ STALL — NOSE DOWN + THROTTLE", W / 2, 150); }
  else if (f.alt < 55 && f.dist < 6900) { ctx.fillStyle = "#ffb03a"; ctx.font = "900 24px system-ui"; ctx.fillText("⚠ LOW ALTITUDE", W / 2, 150); }
  if (f.messageT > 0) {
    ctx.font = "900 34px system-ui"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 10;
    ctx.fillText(f.message, W / 2, 196); ctx.shadowBlur = 0;
  }
  if (f.bannerT > 0) {
    panel(ctx, W / 2 - 430, H - 118, 860, 86);
    ctx.fillStyle = "#ffd76a"; ctx.font = "900 27px system-ui";
    ctx.fillText("DAWN SEAPLANE RESCUE — 14 GATES · 3 DROPS · 4 ZONES", W / 2, H - 82);
    ctx.fillStyle = "#eaf6ff"; ctx.font = "700 17px system-ui";
    ctx.fillText("Arrows / WASD fly · Shift/Ctrl throttle · Space drop cargo · Mouse steers · P pause · R restart", W / 2, H - 52);
  }
  if (f.mode === "paused" || f.mode === "ended") {
    ctx.fillStyle = "rgba(5,16,30,.62)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 330, H / 2 - 150, 660, 300);
    ctx.fillStyle = "#ffd76a"; ctx.font = "900 42px system-ui";
    ctx.fillText(f.mode === "paused" ? "PAUSED" : f.result, W / 2, H / 2 - 72);
    ctx.fillStyle = "#eaf6ff"; ctx.font = "700 21px system-ui";
    ctx.fillText(`Score ${f.score.toLocaleString()} · Gates ${f.gatesDone}/${GATE_COUNT} · Drops ${f.dropsDone}/${DROP_COUNT}`, W / 2, H / 2 - 18);
    ctx.fillText(`Fuel ${Math.round(f.fuel)}% · Hull ${Math.round(f.hull)}% · Time ${Math.floor(f.time)}s`, W / 2, H / 2 + 22);
    ctx.font = "800 19px system-ui"; ctx.fillStyle = "#fff";
    ctx.fillText(f.mode === "paused" ? "P resume · R restart" : "Press R or Enter to fly again", W / 2, H / 2 + 82);
  }
}
