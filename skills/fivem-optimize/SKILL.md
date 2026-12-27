---
name: fivem-optimize
description: Performance optimization for FiveM resources on any framework - ESX, QBCore, Qbox, ox_core, standalone or a custom in-house one. Use whenever a developer works on FiveM Lua or JS and mentions lag, resmon, high ms, FPS drops, server hitches, "hitch warning", a heavy script, or asks to optimize, clean up or review a resource - "mon script consomme trop", "optimise cette ressource". Also use when writing a new FiveM loop, marker, zone or sync. Not for security audits or for non-FiveM Lua.
---

# FiveM optimize

Make a resource cheaper **without changing what it does**. A faster script that loses a feature or breaks on the server's framework is a regression.

Reply in the user's language.

## 1. Learn the framework first

Never assume ESX or QBCore. Read before changing anything:

- `fxmanifest.lua`: dependencies, `shared_scripts`, `@resource/file` imports, `lua54`;
- how this resource gets the player, job, money and items: which `exports`, events and globals it calls;
- for a custom or unknown framework, open the core resource it depends on and find what it already offers: player cache, player-loaded and job-changed events, callbacks, zones or points.

Use what the project already has. Do not introduce another framework, library or naming style. If `ox_lib` is already a dependency, `cache`, `lib.points` and `lib.zones` are good tools; if it is not, do not add it without asking. If the core resource is not available, say what you assumed.

## 2. Measure

Ask for numbers when the developer can give them: `resmon 1` in the F8 console (idle and active ms per resource), and for detail `profiler record 500` then `profiler view`. Without measurements, you can find likely costs, but say they are estimates and never announce a gain you did not measure.

## 3. Find the cost

Work from what runs most often.

**Client**
- `Wait(0)` loops that do nothing most of the time. Sleep long by default, short only when the player is near or the menu is open.
- Polling for a change the game or framework already announces: events, state bag handlers (`AddStateBagChangeHandler`), framework job or money events.
- Key checks in a loop: `RegisterCommand` with `RegisterKeyMapping` costs nothing while idle.
- The same native called repeatedly per frame (`PlayerPedId()`, coords): read once per iteration, or use the existing cache.
- `GetDistanceBetweenCoords`: use `#(a - b)`.
- One thread per marker, NPC or zone: one thread over the list, checking distance rarely and drawing only what is close.
- `GetGamePool` or entity scans every frame.
- `SendNUIMessage` every frame: send only when the value changes.
- Models and animation dictionaries requested and never released.

**Server and network**
- `TriggerServerEvent` inside a client loop.
- `TriggerClientEvent(..., -1, ...)` where only some players need it, or large payloads (consider `TriggerLatentClientEvent` or state bags).
- Database queries in loops, per tick or per player; `SELECT *` for one column. Cache, batch, or query on change.
- Timers that run while nobody is connected or nothing has changed.

## 4. Know what must stay every frame

`DrawMarker`, text and sprite drawing, `DisableControlAction` and `...ThisFrame` natives only last one frame. Adding a longer `Wait` while they are active makes them flicker or stop working. Keep `Wait(0)` there, and only there.

## 5. Change and check

- Fix the biggest costs first; leave readable code that costs nothing alone.
- Keep event names, exports and config keys: other resources depend on them.
- Do not move money, item or permission checks to the client to save server time.
- Check the syntax, then list what to test in game, since you cannot run the game here.

## Report

**Framework:** what you found, and what you assumed.
**Changes:** `file:line`, what it cost, what it does now - biggest first.
**To test in game:** the behaviors that could have changed.
**Measure:** before and after values if available, otherwise how to get them.
