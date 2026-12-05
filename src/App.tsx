import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Pause, Play, RotateCcw } from 'lucide-react';
import { ARTIFACT_CATALOG, GUI_PATHS, loadAllGameAssets, SPIDERMAN_FRAMES } from './game/assets';
import { SpiderGameEngine, VIEW_H, VIEW_W } from './game/engine';
import { HudSnapshot, UpgradeId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  sectorIndex: 0,
  sectorCount: 5,
  sectorName: 'Sector 01 · Queens Park Overpass',
  sectorSubtitle: 'Loot Chests, collect 3 Data Cores, and defeat Kurogane',
  hp: 5,
  maxHp: 5,
  aegisShield: false,
  webAmmo: 5,
  maxWebAmmo: 5,
  webRechargeProgress: 1,
  coresCollected: 0,
  coresTotal: 3,
  emblemsCollected: 0,
  emblemsTotal: 3,
  artifacts: [],
  chestsOpened: 0,
  chestsTotal: 3,
  bossesDefeated: 0,
  activeBoss: null,
  sectorBossDefeated: false,
  score: 0,
  combo: 0,
  stealthTakedowns: 0,
  sectorTime: 0,
  totalTime: 0,
  spiderSenseCooldown: 0,
  spiderSenseActive: false,
  exitUnlocked: false,
  activePrompt: null,
  muted: false,
  assetsReady: false,
  failReason: '',
  appliedUpgrades: [],
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudAvatarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpiderGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setSplashVisible(false), 2400);
    return () => window.clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SpiderGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    let cancelled = false;
    loadAllGameAssets()
      .then((assets) => {
        if (cancelled) return;
        engine.setAssets(assets);
        if (portraitCanvasRef.current) {
          const pCtx = portraitCanvasRef.current.getContext('2d');
          if (pCtx) {
            const f = SPIDERMAN_FRAMES.heroEmblem;
            pCtx.clearRect(0, 0, f.w, f.h);
            pCtx.drawImage(assets.spidermanSheet, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
          }
        }
        if (hudAvatarCanvasRef.current) {
          const aCtx = hudAvatarCanvasRef.current.getContext('2d');
          if (aCtx) {
            const f = SPIDERMAN_FRAMES.portrait;
            aCtx.clearRect(0, 0, f.w, f.h);
            aCtx.drawImage(assets.spidermanSheet, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
          }
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load game sprites.');
        }
      });

    return () => {
      cancelled = true;
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const upgradeChoices: {
    id: UpgradeId;
    title: string;
    detail: string;
    effect: string;
  }[] = [
    {
      id: 'MAX_HP',
      title: 'Reinforced Kevlar Weave',
      detail: 'Increases maximum durability and restores full health immediately.',
      effect: '+1 Max HP & Full Heal',
    },
    {
      id: 'MAX_WEB',
      title: 'Expanded Web-Belt',
      detail: 'Adds two extra cartridges for extended swings and boss web-binds.',
      effect: '+2 Max Web Cartridges',
    },
    {
      id: 'FAST_RECHARGE',
      title: 'Pressurized Web-Shooters',
      detail: 'Speeds up passive silk synthesis during protracted boss duels.',
      effect: '-32% Web Recharge Time',
    },
    {
      id: 'STEALTH_DMG',
      title: 'Predator Ambush Optics',
      detail: 'Rewards rear flanks, aerial drops, and webbed takedowns with massive damage.',
      effect: '+1x Ambush Crit Multiplier',
    },
  ];

  const availableUpgrades = upgradeChoices
    .filter((u) => !hud.appliedUpgrades.includes(u.id))
    .slice(0, 3);

  return (
    <div
      className={`relative h-screen w-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between overflow-hidden ${
        hud.gameState === 'TITLE_MENU' ? 'p-0' : 'px-4 py-3'
      }`}
    >
      {/* Slim Top HUD Bar */}
      {hud.gameState !== 'TITLE_MENU' && (
      <header className="w-full max-w-[1060px] flex items-center justify-between gap-4 px-3.5 py-2 bg-slate-900/95 border border-slate-800 rounded-lg shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-slate-950 border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center">
            <canvas
              ref={hudAvatarCanvasRef}
              width={SPIDERMAN_FRAMES.portrait.w}
              height={SPIDERMAN_FRAMES.portrait.h}
              className="pixel-canvas w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-wide text-white leading-tight whitespace-nowrap">
              ROOFTOP RECON
            </div>
            <div className="hidden lg:block text-[11px] text-slate-400 truncate font-mono-num">
              {hud.sectorName} · {formatTime(hud.sectorTime)}
            </div>
          </div>
        </div>

        {/* Vital Meters (Non-hue-only: explicit numerical counts + bars) */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-300">HP</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: hud.maxHp }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 w-3.5 rounded-xs transition-colors ${
                    idx < hud.hp ? 'bg-red-500' : 'bg-slate-800 border border-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono-num text-xs text-slate-200 whitespace-nowrap">
              {hud.hp}/{hud.maxHp}
            </span>
            {hud.aegisShield && (
              <span className="font-mono-num text-xs font-semibold text-sky-300 whitespace-nowrap">
                +WARD
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-300">WEB</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: hud.maxWebAmmo }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 w-2.5 rounded-xs transition-colors ${
                    idx < hud.webAmmo ? 'bg-sky-400' : 'bg-slate-800 border border-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono-num text-xs text-slate-200 whitespace-nowrap">
              {hud.webAmmo}/{hud.maxWebAmmo}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2.5 text-xs text-slate-300 font-mono-num border-l border-slate-800 pl-3">
            <span className={hud.exitUnlocked ? 'text-emerald-400 font-semibold' : 'text-sky-300'}>
              CORES {hud.coresCollected}/{hud.coresTotal}
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-cyan-300">
              CARDS {hud.artifacts.length}
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-amber-300">
              CHESTS {hud.chestsOpened}/{hud.chestsTotal}
            </span>
            <span className="text-slate-600">/</span>
            <span className="text-white font-bold">
              {hud.score.toLocaleString()} PTS
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED' ? (
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={hud.gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
            >
              {hud.gameState === 'PAUSED' ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              <span>{hud.gameState === 'PAUSED' ? 'Resume' : 'Pause'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {hud.muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span>{hud.muted ? 'Muted' : 'Audio'}</span>
          </button>
        </div>
      </header>
      )}

      {/* Main 16:9 Canvas Stage */}
      <main
        className={`relative flex-1 w-full flex items-center justify-center min-h-0 ${
          hud.gameState === 'TITLE_MENU' ? 'max-w-none m-0' : 'max-w-[1060px] my-2'
        }`}
      >
        <div
          className={`relative w-full h-full max-h-full bg-slate-900 overflow-hidden flex items-center justify-center ${
            hud.gameState === 'TITLE_MENU'
              ? ''
              : 'aspect-video border border-slate-800 rounded-lg shadow-2xl'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={VIEW_W}
            height={VIEW_H}
            className="pixel-canvas w-full h-full object-contain block"
          />

          {/* Active Boss Encounter Health Bar */}
          {hud.gameState === 'PLAYING' && hud.activeBoss && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-full max-w-md px-4 py-2 bg-slate-950/90 border border-rose-900/80 rounded-md">
              <div className="flex items-baseline justify-between gap-3 mb-1">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-display text-sm font-bold tracking-wide text-rose-400">
                    {hud.activeBoss.name}
                  </span>
                  <span className="text-xs text-slate-400 truncate">
                    {hud.activeBoss.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono-num text-xs shrink-0">
                  {hud.activeBoss.transforming ? (
                    <span className="text-purple-300 font-semibold">TRANSFORMING</span>
                  ) : (
                    hud.activeBoss.phase === 2 && (
                      <span className="text-amber-400 font-semibold">PHASE 2</span>
                    )
                  )}
                  <span className="text-slate-200">
                    {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
                  </span>
                </div>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-xs overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.activeBoss.transforming
                      ? 'bg-purple-500'
                      : hud.activeBoss.webbed
                      ? 'bg-slate-200'
                      : hud.activeBoss.phase === 2
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Bottom-Left Combo Image Display (appears once Spider-Man reaches combo x3+) */}
          {hud.gameState === 'PLAYING' && hud.combo >= 3 && (
            <div className="pointer-events-none absolute bottom-3 left-3 flex items-end gap-2 select-none">
              <div className="relative flex flex-col items-center">
                <img
                  src={GUI_PATHS.comboBadge}
                  alt="Spider-Man Combo x3+"
                  referrerPolicy="no-referrer"
                  className="pixel-canvas w-20 h-20 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
                />
                <div className="mt-0.5 px-2 py-0.5 bg-slate-950/90 border border-amber-400/80 rounded-sm font-mono-num text-xs font-bold text-amber-300 tracking-wide shadow-md">
                  x{hud.combo} COMBO
                </div>
              </div>
            </div>
          )}

          {/* Dynamic Contextual Prompt Strip (bottom center of stage, non-blocking) */}
          {hud.gameState === 'PLAYING' && hud.activePrompt && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-slate-950/90 border border-slate-700 rounded-md text-xs font-medium text-sky-200 whitespace-nowrap">
              {hud.activePrompt}
            </div>
          )}

          {/* Spider-Sense & Combo Status Readout */}
          {hud.gameState === 'PLAYING' && (hud.combo > 1 || hud.spiderSenseCooldown > 0) && (
            <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-3 px-3 py-1.5 bg-slate-950/85 border border-slate-800 rounded-md text-xs font-mono-num">
              {hud.combo > 1 && <span className="text-amber-300 font-bold">{hud.combo}x COMBO</span>}
              {hud.spiderSenseActive ? (
                <span className="text-sky-300 font-semibold">SENSE ACTIVE</span>
              ) : hud.spiderSenseCooldown > 0 ? (
                <span className="text-slate-400">SENSE {Math.ceil(hud.spiderSenseCooldown)}s</span>
              ) : null}
            </div>
          )}

          {/* TITLE MENU OVERLAY */}
          {hud.gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/70 to-slate-950/10 flex items-center p-5 sm:p-10">
              <div className="w-full max-w-[1100px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(280px,420px)_1fr] items-center gap-8 md:gap-16">
                <section className="w-full max-w-md rounded-xl border border-white/15 bg-slate-950/75 p-5 sm:p-7 shadow-2xl backdrop-blur-md">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="h-14 w-14 shrink-0 rounded-lg border border-slate-700 bg-slate-900/90 flex items-center justify-center overflow-hidden">
                      <canvas
                        ref={portraitCanvasRef}
                        width={SPIDERMAN_FRAMES.heroEmblem.w}
                        height={SPIDERMAN_FRAMES.heroEmblem.h}
                        className="pixel-canvas max-w-full max-h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      {!logoFailed ? (
                        <img
                          src={GUI_PATHS.titleLogo}
                          alt="Spider-Man"
                          onError={() => setLogoFailed(true)}
                          className="h-12 sm:h-14 max-w-full object-contain object-left drop-shadow-lg"
                        />
                      ) : (
                        <h1 className="font-display text-3xl font-bold tracking-tight text-amber-400">
                          SPIDER-MAN
                        </h1>
                      )}
                      <p className="font-display text-xs tracking-[0.24em] text-slate-300">
                        ROOFTOP RECON
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-300 mb-5">
                    The city is under siege. Swing through five sectors, recover the data cores, and take down the bosses.
                  </p>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.startNewGame()}
                      disabled={!hud.assetsReady}
                      className="w-full flex items-center justify-between rounded-md bg-red-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:bg-slate-700"
                    >
                      <span>{hud.assetsReady ? 'Start Mission' : 'Loading Game Assets...'}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowControls((visible) => !visible)}
                      aria-expanded={showControls}
                      className="w-full rounded-md border border-slate-600 bg-slate-900/80 px-4 py-2.5 text-left text-sm font-semibold text-slate-100 transition-colors hover:border-slate-400 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {showControls ? 'Hide field guide' : 'Field guide & controls'}
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleMute()}
                      aria-pressed={!hud.muted}
                      className="w-full flex items-center gap-2 rounded-md px-4 py-2 text-left text-sm text-slate-300 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {hud.muted ? (
                        <VolumeX className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-sky-300" />
                      )}
                      {hud.muted ? 'Sound off' : 'Sound on'}
                    </button>
                  </div>

                  {showControls && (
                    <div className="mt-4 border-t border-slate-700 pt-4 text-xs text-slate-300">
                      <h2 className="mb-2 font-semibold text-white">Field guide</h2>
                      <p className="leading-relaxed">
                        Move with A/D or arrows · Jump with Space · Swing with E/Shift · Attack with Z/click · Web-bind with X/right-click · Interact with S/F · Spider-Sense with Q.
                      </p>
                      <p className="mt-2 text-slate-400">
                        Open chests for suit perks, and flank enemies or strike from above for bonus damage.
                      </p>
                    </div>
                  )}

                  <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                    <span>{hud.assetsReady ? 'READY TO DEPLOY' : 'PREPARING YOUR LOADOUT'}</span>
                    <span className="font-mono-num">5 SECTORS · 5 BOSSES</span>
                  </div>
                  {loadError && (
                    <p role="alert" className="mt-3 text-xs text-rose-400">
                      {loadError}
                    </p>
                  )}
                </section>

                <div className="hidden md:block self-end pb-5 text-right">
                  <p className="font-display text-sm font-semibold tracking-[0.32em] text-sky-200">
                    NEW YORK CITY
                  </p>
                  <h2 className="mt-2 font-display text-4xl lg:text-5xl font-bold uppercase leading-tight text-white drop-shadow-lg">
                    Your city.<br />Your responsibility.
                  </h2>
                  <p className="mt-3 text-sm text-slate-300">
                    Queens Park Overpass · Sector 01
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PAUSE OVERLAY */}
          {hud.gameState === 'PAUSED' && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-6">
              <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-lg p-6 text-center space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Game Paused</h2>
                  <p className="text-xs text-slate-400 mt-1">{hud.sectorName}</p>
                </div>
                {hud.artifacts.length > 0 && (
                  <div className="text-left bg-slate-950 border border-slate-800 rounded-md p-3 space-y-1.5">
                    <div className="text-xs font-mono-num text-cyan-300 font-semibold">
                      COLLECTED ARTIFACT CARDS ({hud.artifacts.length})
                    </div>
                    {hud.artifacts.map((aid) => (
                      <div key={aid} className="text-xs text-slate-300">
                        <span className="font-semibold text-white">
                          {ARTIFACT_CATALOG[aid].name}
                        </span>
                        <span className="text-slate-400"> — {ARTIFACT_CATALOG[aid].bonusText}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="px-5 py-2 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startNewGame()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SECTOR CLEAR / STRATEGIC UPGRADE OVERLAY */}
          {hud.gameState === 'SECTOR_CLEAR' && (
            <div className="absolute inset-0 bg-slate-950/88 backdrop-blur-xs flex items-center justify-center p-6">
              <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-medium text-emerald-400">Sector &amp; Boss Cleared</p>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {hud.sectorName} Cleared
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono-num text-slate-300">
                    <span>TIME {formatTime(hud.sectorTime)}</span>
                    <span>·</span>
                    <span>
                      CHESTS {hud.chestsOpened}/{hud.chestsTotal}
                    </span>
                    <span>·</span>
                    <span>CARDS {hud.artifacts.length}</span>
                    <span>·</span>
                    <span className="text-white font-bold">
                      SCORE {hud.score.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-200 mb-3">
                    Select one tactical suit upgrade before infiltrating the next sector:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {availableUpgrades.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => engineRef.current?.applyUpgradeAndAdvance(u.id)}
                        className="text-left p-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-red-500 rounded-md transition-colors flex flex-col justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">{u.title}</div>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">{u.detail}</p>
                        </div>
                        <div className="text-xs font-mono-num font-semibold text-sky-400">
                          {u.effect}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VICTORY OR GAME OVER OVERLAY */}
          {(hud.gameState === 'GAME_OVER' || hud.gameState === 'VICTORY') && (
            <div className="absolute inset-0 bg-slate-950/88 backdrop-blur-xs flex items-center justify-center p-6">
              <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-lg p-6 text-center space-y-5">
                <div>
                  <p
                    className={`text-xs font-semibold ${
                      hud.gameState === 'VICTORY' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {hud.gameState === 'VICTORY' ? 'All Bosses & Sectors Cleared' : 'Mission Failed'}
                  </p>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    {hud.gameState === 'VICTORY' ? 'Citadel Secured' : 'Spider-Man Down'}
                  </h2>
                  {hud.gameState === 'GAME_OVER' && hud.failReason && (
                    <p className="text-xs text-slate-400 mt-1">{hud.failReason}</p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-3 py-3 border-y border-slate-800 font-mono-num">
                  <div>
                    <div className="text-xs text-slate-400">SCORE</div>
                    <div className="text-lg font-bold text-white">{hud.score.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">BOSSES</div>
                    <div className="text-lg font-bold text-rose-400">
                      {hud.bossesDefeated}/{hud.sectorCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">ARTIFACTS</div>
                    <div className="text-lg font-bold text-cyan-300">{hud.artifacts.length}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">TIME</div>
                    <div className="text-lg font-bold text-amber-300">
                      {formatTime(hud.totalTime)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Compact Control Legend Strip */}
      {hud.gameState !== 'TITLE_MENU' && (
      <footer className="w-full max-w-[1060px] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 text-xs text-slate-400 border border-slate-800/80 bg-slate-900/60 rounded-lg">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="text-slate-200">A/D · Arrows</strong> Move
          </span>
          <span className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">Space / W</strong> Jump &amp; Wall-Climb
          </span>
          <span className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">Hold E / Shift</strong> Web-Swing
          </span>
          <span className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">Z / Click</strong> Attack
          </span>
          <span className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">X / Right-Click</strong> Web-Bind
          </span>
          <span className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">S / F</strong> Open Chest · Bench · Fountain
          </span>
          <span className="text-slate-700">·</span>
          <span>
            <strong className="text-slate-200">Q</strong> Spider-Sense
          </span>
        </div>
        <span className="font-mono-num text-slate-500">
          SECTOR {hud.sectorIndex + 1}/{hud.sectorCount}
        </span>
      </footer>
      )}

      {splashVisible && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08090d] px-8"
          role="status"
          aria-live="polite"
        >
          <div className="flex w-full max-w-[720px] flex-col items-center">
            <img
              src="/assets/aistudio/MadBrained.png"
              alt="Mad Brained"
              className="max-h-[45vh] w-full object-contain"
            />
            <p className="mt-2 font-mono-num text-[10px] tracking-[0.28em] text-slate-500">
              Developed By Mohan Yadav
            </p>
            <div className="mt-8 h-px w-32 overflow-hidden bg-slate-700">
              <div className="h-full w-1/2 animate-[splash-progress_1.2s_ease-in-out_infinite] bg-red-500" />
            </div>
            <p className="mt-3 font-mono-num text-[10px] tracking-[0.28em] text-slate-500">
              PRESENTS
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
