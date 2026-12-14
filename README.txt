MOUND WARS
COMP3751 MGD Coursework Prototype

PROJECT OVERVIEW
Mound Wars is a browser-based 3D defence game set on The Mound at Josephine Butler College, Durham.
The player defends the Mound Beacon across three waves of zombies, collecting
Summit Orbs, using a Pulse Blaster and Shockwave, and purchasing inter-wave upgrades.
The interface provides English (UK) and Hindi (India) themes, cultural 3D accessories,
procedural menu music, cognitive cue settings, and auto-downloaded runtime feedback plots.

RUNNING THE GAME
This project uses ES modules and should be served over HTTP rather than opened via file://.

Option 1 - Node:
  npx serve .
  Open http://localhost:3000

Option 2 - Python:
  python3 -m http.server 8000
  Open http://localhost:8000

CONTROLS
W / A / S / D      Move around the summit
Mouse              Aim the camera
Left Click         Fire the Pulse Blaster
Space              Unleash the Shockwave
P                  Pause and open settings/guide
V                  Toggle FPS/overhead camera
T                  Download the existing CSV telemetry file
R                  Restart to the intro from an end or break state
1 / 2 / 3 / 4      Buy Fire Rate, Damage, Beacon Repair, or Max Energy

FOLDER STRUCTURE
src/core/
  Headless state machine, wave configuration, zombie mechanics, terrain height/slope,
  spatial grid, pathfinding, resource economy, projectiles, and telemetry.

src/view/
  Three.js scene setup, 3D procedural zombies and cultural accessories,
  particles, camera behaviour, and scene synchronisation.

src/ui/
  Localised HUD and intro carousel, pause guide, cognitive hints, and RuntimePlotter.
  RuntimePlotter draws and auto-downloads two 1400 x 540 PNG feedback-loop plots
  (mound_wars_positive_loop.png and mound_wars_negative_loop.png).

src/audio/
  The current procedural audio implementation is in src/view/AudioManager.js.
  It uses the Web Audio API and contains separate UK and India menu synth routines.

EXTERNAL RESOURCES AND ATTRIBUTION
Three.js is used under the MIT License for WebGL 3D rendering.
Google Fonts links Space Grotesk, JetBrains Mono and Noto Sans Devanagari for
English/Devanagari interface typography. System font fallbacks are also included.
All 3D geometry, materials, textures, accessories and procedural audio are generated
in code. No external copyrighted 3D model, texture or music assets are used.

Generative AI assistance was used to draft UI/rendering/audio/chart scaffolding and
to inspect and refine implementation choices. GitHub Copilot and Google Gemini drafts
are identified in source with explicit AI GENERATED audit comments where applicable.
Final student-authored core state, wave rules and mechanics remain in src/core/.

MARKING CRITERIA CODE MAP
1. Game Mechanics & Flow Control (25%)
   - src/core/GameEngine.js      (Wave state machine, resource loops, win/loss rules, upgrade economy)
   - src/core/Director.js        (Wave schedules, dynamic archetype weights, Summit Orb probability)
   - src/core/Telemetry.js       (0.5s runtime state sampling)
   - src/ui/RuntimePlotter.js    (Positive & Negative feedback loop PNG plot generation)

2. Decoupled System Architecture (30%)
   - src/core/*                  (Headless simulation core with zero DOM, Three.js, or Audio imports)
   - src/main.js                 (Read-only snapshot & domain event bridge to presentation layers)
   - test-headless.js            (Node.js headless verification test suite)

3. Dynamic Object Behaviours (25%)
   - src/core/MoundMap.js        (The Mound at Josephine Butler College heightfield & slope gradient)
   - src/core/Pathfinding.js     (Slope-weighted A* routing over a 3-spiral terrain graph)
   - src/core/SpatialGrid.js     (1D-flattened spatial hash grid for O(1) crowd separation)
   - src/core/GameEngine.js      (Slope-scaled movement & Shockwave/Blaster knockback physics)

4. Multimedia & UI/UX Integration (20%)
   - src/ui/LocaleTheme.js       (en-GB / hi-IN localisation & cultural visual/audio tokens)
   - src/ui/HudController.js     (4-slide intro carousel, 3-column dock HUD, pause guide & settings)
   - src/ui/ContextualHintSystem.js (Cognitive accessibility: hysteresis-governed hints & foveal cues)
   - src/view/EntityRenderer.js  (Cultural 3D zombie headwear/accessories & visual feedback)
   - src/view/AudioManager.js    (Procedural Web Audio UK & Indian Raga Yaman / Tabla menu music)

VERIFICATION
  node test-headless.js
  npm run build
