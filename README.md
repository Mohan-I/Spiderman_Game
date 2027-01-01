<h1>
  <img src="./sp.gif" alt="Animated Spider-Man" width="120" align="left">
  Spider-Man: Rooftop Recon
</h1>

**A rain-soaked, side-scrolling action-platformer about web-swinging, tactical combat, and keeping New York safe.**

Explore five handcrafted sectors, uncover hidden supplies and artifacts, outmaneuver patrols, and take on a sector boss. Your mission ends at the bell tower, where Venom is waiting.

<br clear="left">

## At a glance

- **Genre:** 2D action-platformer
- **Built with:** React, TypeScript, HTML Canvas, and Vite
- **Play:** In a modern desktop browser
- **Campaign:** Five sectors, each with its own objectives, enemies, and boss encounter
- **Backend:** None required

## Screenshots

| Title screen | Story introduction |
|:---:|:---:|
| ![Rooftop Recon title screen](docs/screenshots/title-screen.png) | ![Story introduction panel](docs/screenshots/story-panel.png) |

### In-game

![Gameplay in Sector 01: Queens Park Overpass](docs/screenshots/gameplay.png)

## Gameplay

Each sector is a connected rooftop platforming level with multiple routes, enemies, optional rewards, and a boss arena. Navigate the terrain on foot or in the air, use web anchors to swing across gaps, and decide when to fight, flank, or move past a patrol.

### The mission loop

1. **Traverse the rooftops.** Run, jump, wall-climb, and swing from nearby anchors. Web-swinging and web shots use web cartridges, which replenish over time.
2. **Scout and engage.** Use Spider-Sense to reveal nearby threats and points of interest. Chain melee attacks, bind enemies with web shots, or approach from behind for stealth takedowns.
3. **Complete sector objectives.** Recover the required data cores and handle the sector's additional challenges, such as hacking terminals, disabling laser gates, or ringing sonic bells. Search chests and break crates for useful rewards.
4. **Defeat the sector boss.** The exit stays locked until the sector's data cores are collected and its boss is defeated.
5. **Adapt for the next sector.** After clearing a sector, choose a tactical upgrade. Upgrade choices improve health, web capacity, web recharge, or stealth damage, and carry into later sectors.

The campaign spans **Queens Park Overpass**, **Midtown Rooftop District**, **Oscorp Citadel Spire**, **Oscorp Laser Foundry**, and **St. Patrick's Bell Tower**. Each ends in a boss fight, with Venom as the final opponent.

## Controls

| Action | Keyboard | Mouse |
|:--|:--|:--|
| Move | `A` / `D` or `←` / `→` | — |
| Jump / wall-climb | `Space`, `W`, or `↑` | — |
| Web-swing (while airborne, near an anchor) | Hold `E` or `Shift` | — |
| Melee attack | `Z` or `J` | Left-click |
| Shoot a web | `X` or `K` | Right-click |
| Interact with nearby objects | `S`, `F`, or `↓` | — |
| Spider-Sense | `Q` or `C` | — |
| Pause / resume | `Esc` or `P` | — |
| Toggle music | `M` | Use the audio button |

On-screen prompts provide reminders for nearby interactions and sector objectives.

## Run locally

### Requirements

- [Node.js](https://nodejs.org/) **20.19+** or **22.12+**
- npm

### Install and start

```bash
npm install --legacy-peer-deps
npm run dev
```

Open the local URL printed by Vite (by default, [http://localhost:3000](http://localhost:3000)).

> **Why `--legacy-peer-deps`?** The current dependency manifest has an `esbuild` / Vite peer-version mismatch. This install option resolves it without changing the project's dependency declarations.

### Type-check and build

```bash
npm run lint    # TypeScript check
npm run build   # Production build in dist/
npm run preview # Serve the production build locally
```

No API key, server, or external game service is needed to play.

## How it works

The game is a client-side React and TypeScript application. React manages the title and story screens, HUD, pause and results screens, and between-sector upgrade selection. The playable world is rendered to an HTML canvas by `SpiderGameEngine`.

The engine runs the animation loop and coordinates input, player physics, tile collisions, camera movement, enemy and boss behavior, projectiles, pickups, objectives, and sector transitions. It publishes HUD snapshots to React, keeping the interface synchronized with the live game state. Sector layouts are assembled from data-driven configurations, while sprite sheets, animations, dialogue artwork, and sound are loaded by dedicated game modules.

### Game logic at a glance

- **Movement and traversal:** acceleration-based movement, jumping, wall-climbing, collision-aware platforms, and rope-like swinging around configured web anchors.
- **Combat and stealth:** timed melee combos, limited-ammo web projectiles, enemy alert states, damage and invulnerability handling, and bonus damage for ambushes.
- **Resources and exploration:** health and web cartridges, collectible data cores, chests, artifact cards, breakable crates, and interactable mission objects.
- **Objectives and progression:** each sector defines its own map, collectibles, hazards, interactions, and boss. The engine unlocks the exit when the required cores and boss are cleared, then advances the campaign after the player reaches it.
- **Run state:** pause, sector restart, game over, and campaign victory are handled as explicit game states.

## Project structure

```text
src/
  App.tsx          React screens, HUD, and upgrade selection
  main.tsx         Application entry point
  index.css        Global styles
  game/
    engine.ts      Canvas loop and gameplay systems
    levels.ts      Five sector maps and objectives
    assets.ts      Sprite, animation, and story asset definitions
    audio.ts       Sound effects and music
    types.ts       Game entity and state types
public/
  assets/          Game artwork, sprites, and audio
docs/
  screenshots/     README screenshots
sp.gif             Animated README title artwork
```

## Credits and disclaimer

This is an unofficial fan-made project. Spider-Man and related characters and marks belong to their respective rights holders. This project is not affiliated with or endorsed by Marvel or Sony.
