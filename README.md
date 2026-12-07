# Spider-Man: Rooftop Recon

A browser-based, 2D action-platformer set across five New York sectors. Explore rooftops, swing between web anchors, fight enemy patrols, collect upgrades, and take on a boss in each sector—with Venom waiting at the finale.

## Screenshots

| Title screen | Story intro |
| --- | --- |
| ![Rooftop Recon title screen](docs/screenshots/title-screen.png) | ![Story introduction panel](docs/screenshots/story-panel.png) |

### In-game

![Rooftop Recon gameplay in Sector 01](docs/screenshots/gameplay.png)

## Features

- **Five handcrafted sectors:** Queens Park Overpass, Midtown Rooftop District, Oscorp Citadel Spire, Oscorp Laser Foundry, and St. Patrick's Bell Tower.
- **Traversal and combat:** Run, jump, wall-climb, web-swing, fire web shots, and chain melee attacks.
- **Sector objectives:** Recover data cores, open chests, hack terminals, disable laser gates, break crates, and ring sonic bells.
- **Boss encounters:** Face Kurogane, Kage, Medusa, Shiro-Oni, and Venom.
- **Progression:** Find artifact cards and choose upgrades between sectors.
- **Story panels, HUD, pause menu, and audio controls.**

## How to play

Choose **Start Mission** to view the six-panel story introduction, or **Skip Story** to begin Sector 01 immediately. Follow the objective shown for each sector, explore for supplies and artifacts, and defeat its boss to advance. The final sector ends with the Venom encounter.

| Action | Controls |
| --- | --- |
| Move | `A` / `D` or `←` / `→` |
| Jump / wall-climb | `Space` or `W` / `↑` |
| Web-swing (while airborne) | Hold `E` or `Shift` near a web anchor |
| Melee attack | `Z`, `J`, or left-click |
| Shoot a web | `X`, `K`, or right-click |
| Interact with nearby objects | `S`, `F`, or `↓` |
| Spider-Sense | `Q` or `C` |
| Pause / resume | `Esc` or `P` |
| Toggle music | `M` or the audio button |

Web-swinging and web shots consume web fluid. Use melee combos to fight up close; web shots can bind enemies and help create an opening. Nearby chests, terminals, bells, benches, and fountains can be activated with the interaction key. On-screen prompts provide additional sector-specific guidance.

## Run locally

### Requirements

- Node.js **20.19+** or **22.12+**
- npm

### Start the development server

```bash
npm install --legacy-peer-deps
npm run dev
```

Open the URL printed by Vite (normally [http://localhost:3000](http://localhost:3000)).

> The current dependency manifest has an `esbuild`/Vite peer-version mismatch, so npm's legacy peer resolution is needed for installation. No Gemini API key or backend service is required to run the game.

### Build and check

```bash
npm run lint   # TypeScript check
npm run build  # Production build in dist/
npm run preview
```

## How the application works

The app is a client-side React and TypeScript game. React renders the title, story, HUD, pause, and progression screens. The game world itself is drawn to an HTML canvas by `SpiderGameEngine`, which updates player movement, collisions, enemies, projectiles, objectives, and sector state in its animation loop. The engine sends HUD snapshots to React so the interface stays in sync with gameplay.

Sector layouts and objectives are assembled in `src/game/levels.ts`. Sprite and tile paths and frame definitions live in `src/game/assets.ts`, while `src/game/audio.ts` handles sound and music. The game art and audio are served from `public/assets/`.

## Project structure

```text
src/
  App.tsx          React screens and HUD
  main.tsx         Application entry point
  index.css        Global styles
  game/
    engine.ts      Canvas game loop and gameplay systems
    levels.ts      Five sector maps and objectives
    assets.ts      Sprite, tile, and artifact definitions
    audio.ts       Sound effects and background music
    types.ts       Game entities and state types
public/
  assets/          Game artwork, sprites, and audio
docs/
  screenshots/     README screenshots
```

## Credits and disclaimer

This is an unofficial fan-made project. Spider-Man and related characters and marks belong to their respective rights holders. This project is not affiliated with or endorsed by Marvel or Sony.
