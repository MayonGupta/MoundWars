# Mound Wars - COMP3751 Report Context

## 1. System Architecture and File Dependency Map

The browser entry point is `src/main.js`. It constructs `GameEngine`, `SceneManager`,
`EntityRenderer`, `AudioManager`, `HudController`, `ContextualHintSystem`, and
`RuntimePlotter`. `main.js` advances the headless engine and passes read-only engine
state snapshots to presentation modules. It also consumes domain events for rendering,
audio, hints, and chart markers.

Core modules:
- `src/core/GameEngine.js`: headless state machine and simulation rules.
- `src/core/Director.js`: wave tables, dynamic archetype probability, and ammo-drop probability.
- `src/core/MoundMap.js`: The Mound at Josephine Butler College, Durham radial heightfield and spiral graph.
- `src/core/Pathfinding.js`: slope-weighted A* routing.
- `src/core/SpatialGrid.js`: 1D-flattened spatial hash and crowd separation.
- `src/core/Telemetry.js`: 0.5-second CSV telemetry snapshots.

UI/view/audio modules:
- `src/ui/LocaleTheme.js`: bilingual dictionaries and cultural visual/audio tokens.
- `src/ui/HudController.js`: intro carousel, compact HUD, pause/guide/end overlays.
- `src/ui/ContextualHintSystem.js`: 200 ms hint evaluation with hysteresis and cooldown.
- `src/ui/RuntimePlotter.js`: 1400 x 540 canvas split charts (`mound_wars_positive_loop.png` and `mound_wars_negative_loop.png`) and staggered PNG auto-download.
- `src/view/SceneManager.js` / `EntityRenderer.js`: Three.js scene and procedural meshes.
- `src/view/AudioManager.js`: Web Audio procedural menu/effect synthesis.

Engine states are `TITLE`, `PLAYING`, `PAUSED`, `WAVE_BREAK`, `VICTORY`, and `DEFEAT`.
The engine emits `WAVE_START`, `FIRE`, `HIT`, `BEACON_DAMAGED`, `ORB_COLLECTED`,
`PULSE`, `UPGRADE`, `WAVE_BREAK`, `VICTORY`, and `DEFEAT`. Presentation modules consume
these events without changing core state.

`src/core/` imports only sibling core modules. It contains no `document`, `window`,
DOM APIs, Three.js imports, CSS, or Web Audio APIs. The core can run through
`test-headless.js` with Node.

## 2. Exact Core Balance Data

### Starting player and weapon resources
- Beacon HP: 100 / 100.
- Blaster energy: 45 / 45.
- Shot cost: 3 energy.
- Starting shots: 15 without recharging.
- Shot interval: 0.22 seconds.
- Shot damage: 35.
- Summit Orb yield: +18 energy.
- Orb maximum active count: 4.
- Orb lifetime: 25 seconds.
- Orb spawn interval: 1.5 seconds before wave adjustments, 3.2 seconds / dynamic drop-rate
  scale during summit-orb updates.
- Shockwave cooldown: 9.0 seconds.
- Shockwave radius: 24 world units.
- Shockwave cone: 60-degree forward cone.
- Shockwave knockback force: slope-dependent, plus 0.6 + 1.2*slope times inverse range factor.
- Shockwave stun: 0.6 seconds.
- Blaster hit knockback: 0.46 world units and 0.15-second stun.
- Points: 0.

### Wave counts and pacing
| Wave | Total | Walkers | Sprinters | Brutes | Spawn interval |
|---|---:|---:|---:|---:|---:|
| 1 | 10 | 7 | 3 | 0 | 1.7 s |
| 2 | 15 | 8 | 5 | 2 | 1.45 s |
| 3 | 20 | 9 | 7 | 4 | 1.2 s |

The counts are enforced at spawn time rather than left entirely to probability. Dynamic
Director weights remain present for balancing and select from archetypes still remaining.

### Zombie archetype table
| Archetype | HP | Base climb speed | Radius | Beacon damage / hit | Points |
|---|---:|---:|---:|---:|---:|
| Walker | 70 | 2.773 | 0.62 | 9.6 | 25 |
| Sprinter | 45 | 4.071 | 0.52 | 7.2 | 30 |
| Brute | 165 | 1.829 | 0.82 | 19.2 | 55 |

Beacon attacks occur once per 1.25-second zombie attack timer.

### Inter-wave economy
- Fire Rate: 60 points at level 1, multiplied by the current Fire Rate level.
- Damage: 60 points at level 1, multiplied by the current Damage level.
- Max Energy: 60 points at level 1, multiplied by the current Max Energy level.
- Beacon Repair: 50 points.
- Fire Rate upgrade: 22% shorter fire interval, minimum 0.09 seconds.
- Damage upgrade: +20 damage per level.
- Max Energy upgrade: +15 maximum and current energy.
- Beacon Repair: +30 Beacon HP, capped at 100.
- Beacon HP does not regenerate at the start of a new wave. It can only be restored by
  purchasing the 50-point Beacon Repair upgrade for +30 HP, capped at 100.
  Pulse cooldown resets and 18 energy is added/capped.

### Dynamic probability model
The Director computes a Player Strength index:

`S = clamp(0.45*(Beacon HP / 100) + 0.25*(Ammo / Max Ammo) + 0.30*Upgrade Ratio, 0, 1)`

Upgrade Ratio is the sum of purchased Fire Rate/Damage/Max Energy/Pulse levels above 1,
divided by 6. The spawn weighting shift is `S - 0.5`.

`WalkerWeight = max(0.10, baseWalkerWeight - shift*0.35)`
`RunnerWeight = max(0.10, baseRunnerWeight + shift*0.15)`
`BruteWeight = wave 1 ? max(0, shift*0.25) : max(0.05, baseBruteWeight + shift*0.30)`

Weights are normalised by their sum. A random value in the combined `[0,1]` interval
selects the archetype.

The Summit Orb dynamic spawn probability is:

`P(Orb) = clamp(0.78 - 0.50*(Ammo / Max Ammo), 0.25, 0.80)`

## 3. Feedback Loops

Reinforcing positive loops:
- Zombie kills grant 25/30/55 points.
- Points buy Fire Rate, Damage, Max Energy, or Beacon Repair.
- Damage and Fire Rate improvements raise clear efficiency.
- Max Energy upgrades permit more consecutive shots.
- Fewer active zombies reduce future damage pressure.

Balancing negative loops:
- Low energy increases Orb drop probability.
- Summit Orbs restore +18 energy only when the player walks over them.
- Shockwave adds crowd-control relief and a 0.6-second Brute/Walker/Sprinter stun.
- Low Beacon HP contributes to a lower player-strength index and may ease dynamic weights.
- Knockback moves zombies away from the summit.
- Beacon HP does not recover automatically during wave transitions, so repeated
  swarm pressure remains an actual cost unless the player pays for Beacon Repair.

## 4. Mathematical and Logical Algorithms

### Algorithm 1: Slope-Aware Steering and Crowd Separation
The mound heightfield is:

`h(r) = 10 * ((26-r)/(26-6.5))^1.15` for `6.5 < r < 26`, with `h=10` inside the summit
and `h=0` at or beyond the base radius.

The finite-difference gradient is:

`dh/dx ~= (h(x+0.25,z)-h(x,z))/0.25`
`dh/dz ~= (h(x,z+0.25)-h(x,z))/0.25`
`slope = sqrt((dh/dx)^2+(dh/dz)^2)`

Zombie movement uses slope-weighted A* over a 3-spiral graph. Edge cost is:

`g(u,v) = horizontalDistance(u,v) + 2.4*max(0, h(v)-h(u))`

The heuristic is straight-line horizontal distance to the summit goal. A* reconstructs
ordered waypoints. At runtime, a seeker vector points to the next waypoint.

Crowd separation uses a 1D-flattened spatial hash with 3-by-3 neighbouring-cell queries.
For neighbours closer than 1.55 units:

`sx += (dx/d)*((1.55-d)/1.55)`
`sz += (dz/d)*((1.55-d)/1.55)`

The final direction is normalized `seek + separation`.

Movement speed is `baseSpeed / (1 + 0.45*slope)`.

### Algorithm 2: Summit-Threat and Knockback Resolution
Shockwave cooldown is checked before activation. Zombies in a radius of 24 units and in
the forward 60-degree cone receive:

`slope = MoundMap.getSlope(z.x,z.z)`
`knockback = pulseForce*(0.6+1.2*slope)*(1-d/(24*1.3))`
`(x,z) += unitRadial(z, player)*knockback`

Each affected zombie is stunned for 0.6 seconds. Blaster hits use a 0.46 unit radial
push and a 0.15-second stun. Projectile/target collision uses horizontal radius and
vertical bounds. The collision loop removes killed zombies, adds points, increments
`waveKills`, or pushes surviving zombies back down the mound.

## 5. Internationalisation and Cognitive Accessibility

`LocaleTheme.js` defines `en-GB` and `hi-IN` dictionaries. `HudController.setLocale`
updates `document.lang`, language class, CSS accents, energy/points colours, and pause
and intro labels. `EntityRenderer.setTheme` swaps 3D palette/material tokens and cultural
headwear. `SceneManager.setThemeColors` swaps 3D colour accents. `main.applyLocale`
updates hint locale and restarts or switches procedural menu music for supported states.
The core engine and state objects do not receive locale data.

Contextual hints evaluate at 200 ms:
- Low energy: ammo <= 12 and active Orbs > 0.
- Summit swarm: Shockwave ready and 2 nearby zombies or Beacon <= 65%.
- Brute: at least one live Brute.

Hints display for 4 seconds. After a rule finishes, it receives a 6-second cooldown.
The rule clears and re-arms when ammo >= 24 or Orbs are gone, the swarm condition clears
or Shockwave is used, or the Brute leaves. Hints can be disabled in the pause menu.
The central Foveal reticle and peripheral threat chevron are also toggleable.

## 6. Split Runtime Resource Plots & End Screen

`RuntimePlotter` is a presentation-only canvas module. It samples every 0.5 seconds of
active gameplay and records immediate state samples on wave starts, wave breaks,
Summit Orb pickups, and pre/post-purchase upgrade transactions. Captured fields are
elapsed combat time, wave, Beacon HP percentage, Blaster energy percentage, points,
active zombies, and event-marker counts.

On `VICTORY` or `DEFEAT`, `RuntimePlotter` automatically downloads two separate
`1400 x 540 px` white-background (`#ffffff`) PNG charts staggered by `250 ms` (with
no manual download button shown on the end screen):
- `mound_wars_positive_loop.png`: Plots **Points Balance (PTS)** as a solid stepped
  amber/gold line (`#d97706`) on the left Y-axis (`0` to `maxPoints` PTS), **Active Zombies**
  as a solid crimson line (`#dc2626`) on the unscaled right Y-axis (`0` to `maxZombies + 2`),
  and purple diamond **`Upgrade Purchase (U)`** markers (`#7c3aed`) directly on the Points curve.
- `mound_wars_negative_loop.png`: Plots **`Beacon Health (%)`** (`#16a34a`) and
  **`Blaster Energy (%)`** (`#0284c7`) on a unified `0%`–`100%` left Y-axis, with blue
  circle **`Summit Orb (+18 Energy)`** markers on the Blaster Energy curve and violet
  triangle **`Shockwave (S)`** markers (`#9333ea`).

Both charts enforce a `115 px` top margin (title at `y = 32 px`, legend pill at `y = 64 px`,
`WAVE 1–3` headers cleanly separated above the `y = 115 px` plot box) and explicit X-axis
second intervals every `10s` (or `5s` for runs under `60s`).

The Victory and Defeat overlays display a bilingual congratulatory or defeat message,
`Waves Survived` (`3 / 3` on Victory, `max(0, wave - 1) / 3` on Defeat) and
`Zombies Eliminated` (`totalKills`), and a single centred `RESTART` (`पुनः आरंभ करें`)
button returning to the intro carousel. In `hi-IN` mode, Blaster Energy uses bright
gold (`#fbbf24`) against deep crimson (`#ef4444`) for Shockwave to ensure high visual contrast.

## 7. Generative AI Usage Table

Every `.js` source file in `src/` and `test-headless.js` carries a standardized top JSDoc
attribution header separating student-authored logic from flat, non-nested `AI GENERATED`
blocks. Student-authored Criterion 1–4 logic — including all of `src/core/*`, Foveal Reticle
Cues math (`_renderFoveal` ratios and directional threat chevron angle), `ContextualHintSystem`
hysteresis rules, `LocaleTheme` cultural design tokens & safety-colour invariants, and
`AudioManager` country/state routing — remains completely untagged for assessment.

| Tool and version | Task / prompt goal | Exact output used | Critical evaluation, modification and testing |
|---|---|---|---|
| GitHub Copilot (current model reported as GPT-4o / Claude-class) | Intro carousel/pause/guide HTML templates, static SVG icons, foveal SVG DOM updates, Web Audio synth oscillators, procedural 3D zombie rigs, and extended test assertions | Flat tagged blocks in `src/ui/HudController.js`, `src/ui/LocaleTheme.js` (drafted UI copy), `src/view/AudioManager.js` (oscillator/tabla synth scheduling), `src/view/EntityRenderer.js` (`_createZombieRig` & badge symbols), `src/main.js`, and `test-headless.js` | Blanket outer wrappers were removed and nested tags flattened; student-authored Foveal Reticle Cues, cognitive hint hysteresis rules, cultural palette tokens, and audio state routing were separated and verified via headless tests and build |
| Google Gemini 3 Flash | Earlier Three.js scene setup, particle/shockwave mesh routines, and Hindi/English audio tone synthesis | Flat tagged blocks in `src/view/SceneManager.js`, `src/view/EntityRenderer.js` (`spawnImpactSparks`, `spawnShockwaveEffect`), `src/view/AudioManager.js` (`_playTone`), and `src/ui/LocaleTheme.js` (`hi-IN` Devanagari strings) | Decoupled `src/core/` simulation logic remained untouched; Three.js scene sync, cultural theme application, and audio lifecycle routing were retained as student-authored code |
| Google Gemini (Antigravity) | Split positive/negative telemetry PNG plots, end-screen HTML overlay, `hi-IN` HUD contrast polish, and file-top attribution audit | `src/ui/RuntimePlotter.js`, end-screen HTML markup in `src/ui/HudController.js`, and `RuntimePlotter`/`totalKills` loop hooks in `src/main.js`, enclosed in flat `Google Gemini (Antigravity)` audit blocks | Verified zero `AI GENERATED` tags in `src/core/` and zero nested tags across the repository; validated anti-overlap canvas geometry and bilingual end screens via `node test-headless.js` and `npm run build` |

## 8. Submission Verification

- The intro uses 4 slides with a 140 x 1fr x 140 balanced navigation bar.
- The archetype name is Walker, its Hindi label is वॉकर.
- Max Energy replaces the old Energy Capacity card name.
- Upgrade card flex alignment keeps purchase buttons level.
- Wave counts are 10/15/20 and spawn intervals are 1.7/1.45/1.2 seconds.
- Core state and gameplay math remain free of DOM, Three.js, Web Audio and CSS imports.
- Two split runtime plots (`mound_wars_positive_loop.png` and `mound_wars_negative_loop.png`) auto-download on game end with no manual end-screen download button.
- README.txt and REPORT_CONTEXT.md document the final implementation.
