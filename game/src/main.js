// Emberwing Archipelago — flight model, missions, input and the game loop.
import { W, H, COURSE_M, clamp, zoneAt } from "./config.js";
import { buildWorld, newFlight } from "./world.js";
import { drawWorld, drawPlane } from "./render.js";
import { drawHud } from "./hud.js";
import { makeAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = clamp(parseInt(params.get("shot") || "0", 10) || 0, 0, 4);
const audio = makeAudio();
let world = buildWorld();
let f = newFlight(shot);
const keys = new Set();
let mouse = null, last = performance.now();

if (shot) { // Preset screenshot scenes: mark earlier objectives complete.
  world.gates.forEach(g => { if (g.dist < f.dist) g.state = "done"; });
  world.boats.forEach(b => { if (b.dist < f.dist - 300) b.state = "supplied"; });
  f.message = ["", "GATE 1 AHEAD — THREAD THE RING", "CARGO AWAY — VOLCANO PASS", "STORM STRAIT — HOLD HER STEADY", "FINAL APPROACH — HARBOR RUNWAY"][shot];
  f.messageT = 99;
  f.time = shot * 41 + 17;
}
function say(text) { f.message = text; f.messageT = 2.6; }
function restart() { world = buildWorld(); f = newFlight(0); }
function end(result, win) {
  f.mode = "ended"; f.result = result;
  if (win) { f.score += Math.round(f.fuel * 8 + f.hull * 6); audio.win(); }
}
function dropCargo() {
  if (f.mode !== "flying" || f.cargo <= 0) return;
  f.cargo--; f.drops.push({ dist: f.dist + 30, x: f.x, alt: f.alt, vy: 0 });
  audio.drop(); say("CARGO AWAY!");
}

addEventListener("keydown", e => {
  audio.ensure();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "Space" && !e.repeat) dropCargo();
  if (e.code === "KeyP") f.mode = f.mode === "paused" ? "flying" : f.mode === "flying" ? "paused" : f.mode;
  if (e.code === "KeyR" || (e.code === "Enter" && f.mode === "ended")) restart();
  if (e.code === "KeyM") say(audio.toggleMute() ? "SOUND OFF" : "SOUND ON");
  keys.add(e.code);
});
addEventListener("keyup", e => keys.delete(e.code));
canvas.addEventListener("pointermove", e => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1 };
});
canvas.addEventListener("pointerdown", () => audio.ensure());
canvas.addEventListener("touchmove", e => {
  const t = e.touches[0], r = canvas.getBoundingClientRect();
  mouse = { x: (t.clientX - r.left) / r.width * 2 - 1, y: (t.clientY - r.top) / r.height * 2 - 1 };
  e.preventDefault();
}, { passive: false });

function step(dt) {
  if (f.mode !== "flying") return;
  f.time += dt;
  f.bannerT = Math.max(0, f.bannerT - dt);
  f.messageT = Math.max(0, f.messageT - dt);
  f.shake = Math.max(0, f.shake - dt * 2.2);
  const zone = zoneAt(f.dist);
  const gust = Math.sin(f.time * 0.9 + f.dist * 0.004) * zone.wind;
  let rollIn = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
  let pitchIn = (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0) - (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0);
  if (mouse && !keys.size) { rollIn = clamp(mouse.x * 1.6, -1, 1); pitchIn = clamp(-mouse.y * 1.4, -1, 1); }
  if (shot) { // Gentle autopilot so screenshot scenes stay composed.
    const next = world.gates.find(g => g.state === "open");
    const tx = next && next.dist - f.dist < 900 ? next.x : 0;
    rollIn = clamp((tx - f.x) * 1.4, -0.7, 0.7);
    pitchIn = clamp(((next ? next.alt : 120) - f.alt) * 0.01, -0.5, 0.5);
    f.throttle = 0.74;
  }
  if (keys.has("ShiftLeft") || keys.has("ShiftRight")) f.throttle = clamp(f.throttle + dt * 0.55, 0.15, 1);
  if (keys.has("ControlLeft") || keys.has("ControlRight")) f.throttle = clamp(f.throttle - dt * 0.55, 0.15, 1);
  f.bank += (rollIn - f.bank) * Math.min(1, dt * 5);
  f.pitch += (pitchIn - f.pitch) * Math.min(1, dt * 4);
  const targetSpeed = 52 + f.throttle * 128 - f.pitch * 26 + (keys.has("KeyB") ? 26 : 0);
  f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 0.9);
  f.stall = f.speed < 68 && f.pitch > 0.25;
  f.x = clamp(f.x + (f.bank * 1.55 + gust * 0.16) * dt * (f.speed / 110), -2.1, 2.1);
  f.alt = clamp(f.alt + (f.pitch * 62 - (f.stall ? 74 : 0) + (f.speed - 105) * 0.14) * dt, 18, 520);
  f.heading = (42 + f.x * 14 + f.bank * 9 + 360) % 360;
  f.dist += f.speed * 0.62 * dt;
  f.fuel = Math.max(0, f.fuel - dt * (0.55 + f.throttle * 0.85));
  audio.engine(f.throttle, f.speed);
  if (f.fuel <= 0) return end("OUT OF FUEL — DITCHED IN THE LAGOON", false);
  if (f.alt <= 20 && f.dist < COURSE_M - 500) return end("CRASHED INTO THE SEA", false);

  for (const gate of world.gates) {
    if (gate.state !== "open" || f.dist < gate.dist) continue;
    const dx = Math.abs(f.x - gate.x), da = Math.abs(f.alt - gate.alt);
    if (dx < 0.42 && da < 62) {
      gate.state = "done"; f.gatesDone++; f.combo = Math.min(8, f.combo + 1);
      const pts = 400 * f.combo; f.score += pts; f.fuel = Math.min(100, f.fuel + 4);
      say(`GATE ${gate.id} ✓ +${pts}  COMBO ×${f.combo}`); audio.gate(f.combo);
    } else {
      gate.state = "missed"; f.combo = 1; say(`GATE ${gate.id} MISSED`); audio.splash();
    }
  }
  for (const d of world.drones) {
    if (d.hit || Math.abs(d.dist - f.dist) > 26) continue;
    if (Math.abs(d.x - f.x) < 0.3 && Math.abs(d.alt - f.alt) < 42) {
      d.hit = true; f.hull -= 18; f.shake = 1; f.combo = 1;
      say("DRONE STRIKE — HULL DAMAGE!"); audio.hit();
      if (f.hull <= 0) return end("HULL GONE — DOWN IN THE STRAIT", false);
    }
  }
  for (const isl of world.islands) {
    if (Math.abs(isl.dist - f.dist) < 40 && Math.abs(isl.x - f.x) < isl.w * 0.55 && f.alt < isl.peak * 0.62) {
      f.hull -= 26; f.shake = 1; f.alt = isl.peak * 0.62 + 40; f.x += f.x < isl.x ? -0.5 : 0.5;
      say("TERRAIN! CLIMB!"); audio.hit();
      if (f.hull <= 0) return end("STRUCK THE ISLAND PEAK", false);
    }
  }
  for (const c of [...f.drops]) {
    c.vy += 190 * dt; c.alt -= c.vy * dt; c.dist += f.speed * 0.34 * dt;
    if (c.alt > 8) continue;
    f.drops.splice(f.drops.indexOf(c), 1);
    f.splashes.push({ dist: c.dist, x: c.x, r: 18 });
    const boat = world.boats.find(b => b.state === "waiting" && Math.abs(b.dist - c.dist) < 190 && Math.abs(b.x - c.x) < 0.75);
    if (boat) {
      boat.state = "supplied"; f.dropsDone++; f.score += 1500;
      say(`BOAT ${boat.id} SUPPLIED ✓ +1500`); audio.gate(4);
    } else say("CARGO IN THE SEA — LEAD THE BOAT");
  }
  for (const sp of f.splashes) sp.r += dt * 130;
  f.splashes = f.splashes.filter(sp => sp.r < 190);

  if (f.dist >= COURSE_M) {
    const centered = Math.abs(f.x) < 0.45, slow = f.speed < 122, low = f.alt < 150;
    if (centered && slow && low) end("TOUCHDOWN! HARBOR DELIVERY COMPLETE 🏆", true);
    else if (!slow) end("TOO FAST — OVERRAN THE RUNWAY", false);
    else if (!centered) end("OFF THE RUNWAY — INTO THE HARBOR", false);
    else end("FLEW OVER THE HARBOR — NO LANDING", false);
  }
}

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  step(shot ? dt * 0.35 : dt);
  ctx.save();
  if (f.shake > 0) ctx.translate((Math.random() - 0.5) * f.shake * 14, (Math.random() - 0.5) * f.shake * 10);
  drawWorld(ctx, f, world);
  drawPlane(ctx, f);
  ctx.restore();
  drawHud(ctx, f, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
