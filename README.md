# Emberwing Archipelago — Dawn Seaplane Rescue

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200) [![rank](https://make.fun/badge/best-flight-game-20261219-1200/ChristaNavisa/emberwing-archipelago-flight-20261220/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200) [![reward](https://make.fun/badge/best-flight-game-20261219-1200/ChristaNavisa/emberwing-archipelago-flight-20261220/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

A complete flight game in static files: pilot the Emberwing seaplane in chase
view over a dawn archipelago — lagoon islands, a smoking volcano, a rain
strait, sunset harbor — through **14 sky gates** and **3 cargo drops** to
waiting boats across **4 zones**, dodge 9 traffic drones, manage fuel, hull,
throttle, stall and combo scoring, then land slow and centered on the lit
harbor runway.

On screen from the first frame: the aircraft large in frame with lit
cockpit instruments, a gold gate ring ahead over recognisable islands and
sea, speed + altitude gauges, heading tape, fuel/hull/throttle bars, radar
with sweep and blips, gate-progress pips, objective reticle, low-altitude
and stall warnings.

Source split by job: `game/src/config.js` (zones), `world.js` (gates,
boats, islands), `render.js` (sky/sea/plane), `hud.js` (gauges/radar),
`audio.js` (engine + chimes), `main.js` (flight model + missions).

Play: open `game/index.html` in a desktop browser (offline, no network).
Arrows/WASD fly, Shift/Ctrl throttle, Space drop cargo, B boost, mouse
steers, touch drags, P pause, R restart, M mute. Hand in with
`node main.ts` (see `MAKEFUN_OUTPUT_DIR`); serve locally with `node serve.ts`.
