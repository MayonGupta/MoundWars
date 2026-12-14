MOUND WARS
COMP3751 MGD Coursework Prototype

PROJECT OVERVIEW
Mound Wars is a browser-based 3D defence game set on The Mound at Josephine Butler College, Durham.
The player defends the Mound Beacon across three waves of zombies, collecting
Summit Orbs, using a Pulse Blaster and Shockwave, and purchasing inter-wave upgrades.
The interface provides English (UK) and Hindi (India) themes, cultural 3D accessories,
procedural menu music, cognitive cue settings, and a downloadable runtime plot.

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
  RuntimePlotter draws and downloads a 1400 x 650 PNG resource plot.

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

VERIFICATION
  node test-headless.js
  npm run build
