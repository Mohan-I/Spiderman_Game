import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  RefreshCw,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  Home,
} from 'lucide-react';
import {
  ARTIFACT_CATALOG,
  DIALOGUE_PATHS,
  GUI_PATHS,
  loadAllGameAssets,
  SPIDERMAN_FRAMES,
  STORY_SCENES,
} from './game/assets';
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
  dialogue: null,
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
  const hudAvatarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpiderGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [storyIndex, setStoryIndex] = useState(0);

  useEffect(() => {
    const preloadUrls = [
      GUI_PATHS.menuBg,
      GUI_PATHS.gameOverBg,
      GUI_PATHS.victoryBg,
      DIALOGUE_PATHS.spiderMan,
      DIALOGUE_PATHS.venom,
      DIALOGUE_PATHS.reference,
      ...STORY_SCENES.map((s) => s.image),
    ];
    for (const url of preloadUrls) {
      const img = new Image();
      img.src = url;
    }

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

  useEffect(() => {
    if (hud.gameState !== 'STORY_INTRO') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (storyIndex + 1 < STORY_SCENES.length) {
          setStoryIndex((prev) => prev + 1);
        } else {
          engineRef.current?.startNewGame();
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setStoryIndex((prev) => Math.max(0, prev - 1));
      } else if (e.code === 'Escape') {
        e.preventDefault();
        engineRef.current?.startNewGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.gameState, storyIndex]);

  const handleOpenStory = () => {
    setStoryIndex(0);
    engineRef.current?.openStoryIntro();
  };

  const activeScene = STORY_SCENES[storyIndex] ?? STORY_SCENES[0];
  const activeDialogue = hud.dialogue;
  const activeDialogueLine = activeDialogue?.lines[activeDialogue.index] ?? null;
  const dialogueSpeakerAccent =
    activeDialogueLine?.speaker === 'VENOM'
      ? 'bg-purple-600'
      : activeDialogueLine?.speaker === 'SPIDER-MAN'
      ? 'bg-rose-600'
      : 'bg-amber-500 text-slate-950';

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
    <div className="game-shell w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-start gap-2 sm:gap-3 overflow-x-hidden">
      {/* Slim Top HUD Bar */}
      <header className="w-full max-w-[1100px] flex items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-3.5 py-2 bg-slate-900/95 border border-slate-800 rounded-lg shadow-lg">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-slate-950 border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center">
            <canvas
              ref={hudAvatarCanvasRef}
              width={SPIDERMAN_FRAMES.portrait.w}
              height={SPIDERMAN_FRAMES.portrait.h}
              className="pixel-canvas w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-bold tracking-wide text-white leading-tight whitespace-nowrap">
              SPIDERMAN : ROOFTOP RECON
            </div>
            <div className="hidden md:block text-[10px] text-slate-400 truncate font-mono-num">
              {hud.sectorName} • {formatTime(hud.sectorTime)}
            </div>
          </div>
        </div>

        {/* Mission Counters (HP & Web are displayed in the comic stage HUD) */}
        <div className="hidden md:flex items-center gap-3 text-xs text-slate-300 font-mono-num">
          <span className={hud.exitUnlocked ? 'text-emerald-400 font-semibold' : 'text-sky-300'}>
            CORES {hud.coresCollected}/{hud.coresTotal}
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-cyan-300">CARDS {hud.artifacts.length}</span>
          <span className="text-slate-600">/</span>
          <span className="text-amber-300">
            CHESTS {hud.chestsOpened}/{hud.chestsTotal}
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-white font-bold">{hud.score.toLocaleString()} PTS</span>
        </div>

        {/* Compact mobile status */}
        <div className="flex md:hidden items-center gap-2 text-[10px] font-mono-num text-slate-300 min-w-0">
          <span className={hud.exitUnlocked ? 'text-emerald-400' : 'text-sky-300'}>
            C {hud.coresCollected}/{hud.coresTotal}
          </span>
          <span className="text-amber-300">CH {hud.chestsOpened}/{hud.chestsTotal}</span>
          <span className="text-white font-bold truncate">{hud.score.toLocaleString()}</span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {hud.muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span className="hidden sm:inline">{hud.muted ? 'Muted' : 'Audio'}</span>
          </button>
        </div>
      </header>

      {/* Main 16:9 Canvas Stage */}
      <main className="relative flex-1 w-full max-w-[1100px] flex items-center justify-center min-h-0">
        <div className="relative w-full max-w-full aspect-video max-h-[calc(100dvh-8.5rem)] sm:max-h-[calc(100dvh-9.5rem)] bg-slate-900 border border-slate-700/80 rounded-lg overflow-hidden shadow-2xl flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={VIEW_W}
            height={VIEW_H}
            className="pixel-canvas w-full h-full object-contain block"
          />

          {/* Comic-Style Top-Left HP, Web Strand & Speech-Bubble Pause HUD */}
          {(hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') && (
            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-20 flex items-start select-none origin-top-left scale-[0.72] xs:scale-[0.82] sm:scale-90 md:scale-100">
              {/* Comic Speech-Bubble Pause Button */}
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label={hud.gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                title="Pause (Esc / P)"
                className="relative z-30 -mr-2 mt-0.5 w-11 h-12 shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95 focus:outline-none"
              >
                <svg viewBox="0 0 44 48" className="w-full h-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.8)]">
                  <path
                    d="M4 5 L34 3 L35 19 L43 22 L35 26 L34 42 L6 43 Z"
                    fill="#ffffff"
                    stroke="#020617"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  {hud.gameState === 'PAUSED' ? (
                    <polygon points="15,15 15,31 28,23" fill="#020617" />
                  ) : (
                    <>
                      <rect x="14" y="15" width="4.5" height="16" rx="1" fill="#020617" />
                      <rect x="22" y="15" width="4.5" height="16" rx="1" fill="#020617" />
                    </>
                  )}
                </svg>
              </button>

              {/* Spider-Man Pixel Mask Medallion */}
              <div className="relative z-20 w-12 h-14 -mr-3 rounded-[48%] bg-white border-[2.5px] border-slate-950 shadow-[0_4px_8px_rgba(0,0,0,0.75)] flex items-center justify-center p-1 shrink-0">
                <img
                  src={GUI_PATHS.maskIcon}
                  alt="Spider-Man Mask"
                  referrerPolicy="no-referrer"
                  className="pixel-canvas w-full h-full object-contain"
                />
              </div>

              {/* Angled Green Halftone HP Bar + Braided White Web Strand Bar */}
              <div className="flex flex-col pt-1">
                {/* HP Bar */}
                <div className="flex items-center gap-1.5">
                  <div
                    className="relative h-5 w-36 sm:w-44 bg-white border-[2.5px] border-slate-950 shadow-[0_3px_6px_rgba(0,0,0,0.7)] overflow-hidden"
                    style={{ transform: 'skewX(-12deg)' }}
                  >
                    <div className="absolute inset-[2px] bg-slate-950 overflow-hidden">
                      <div
                        className="h-full transition-all duration-150 relative"
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%`,
                          background: 'linear-gradient(90deg, #16a34a 0%, #22e500 55%, #4ade80 100%)',
                        }}
                      >
                        <div
                          className="absolute inset-0 opacity-55"
                          style={{
                            backgroundImage: 'radial-gradient(#064e3b 1.35px, transparent 1.35px)',
                            backgroundSize: '5px 5px',
                            maskImage: 'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.08) 85%)',
                            WebkitMaskImage:
                              'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.08) 85%)',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 px-1.5 py-0.5 bg-slate-950/85 border border-slate-800 rounded-xs font-mono-num text-[11px] font-bold text-emerald-300 shadow-sm whitespace-nowrap">
                    <span>
                      HP {hud.hp}/{hud.maxHp}
                    </span>
                    {hud.aegisShield && <span className="text-sky-300">+WARD</span>}
                  </div>
                </div>

                {/* Braided White Spider-Web Strand Bar */}
                <div className="flex items-center gap-1.5 mt-1 pl-2">
                  <div className="relative w-32 sm:w-40 h-4">
                    <svg viewBox="0 0 180 16" className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]">
                      {/* Dark web strand backing */}
                      <path
                        d="M2,8 Q16,2 30,8 T58,8 T86,8 T114,8 T142,8 T176,8"
                        fill="none"
                        stroke="#020617"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M2,8 Q16,14 30,8 T58,8 T86,8 T114,8 T142,8 T176,8"
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <defs>
                        <clipPath id="web-ammo-clip">
                          <rect
                            x="0"
                            y="0"
                            width={(hud.webAmmo / Math.max(1, hud.maxWebAmmo)) * 180}
                            height="16"
                          />
                        </clipPath>
                      </defs>
                      {/* Active white braided web fill */}
                      <g clipPath="url(#web-ammo-clip)">
                        <path
                          d="M2,8 Q16,2 30,8 T58,8 T86,8 T114,8 T142,8 T176,8"
                          fill="none"
                          stroke="#f8fafc"
                          strokeWidth="4.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M2,8 Q16,14 30,8 T58,8 T86,8 T114,8 T142,8 T176,8"
                          fill="none"
                          stroke="#cbd5e1"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M2,8 L176,8"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </g>
                    </svg>
                  </div>
                  <span className="px-1.5 py-0.5 bg-slate-950/85 border border-slate-800 rounded-xs font-mono-num text-[11px] font-bold text-slate-100 shadow-sm whitespace-nowrap">
                    WEB {hud.webAmmo}/{hud.maxWebAmmo}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Active Boss Encounter Health Bar */}
          {hud.gameState === 'PLAYING' && hud.activeBoss && (
            <div className="pointer-events-none absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[min(18rem,calc(100%-1.5rem))] sm:w-72 px-2.5 sm:px-3 py-1.5 bg-slate-950/90 border border-rose-900/80 rounded-md">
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

          {/* VENOM FACE-OFF DIALOGUE - centered caption with corner bust portraits */}
          {activeDialogue && activeDialogueLine && (
            <div className="absolute inset-0 z-50 overflow-hidden select-none">
              <img
                src={DIALOGUE_PATHS.reference}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-[0.14] grayscale contrast-125"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-slate-950/70 to-slate-950/90" />

              {/* Spider-Man bust - bottom-left corner */}
              <div
                className={`pointer-events-none absolute bottom-0 left-0 z-10 h-[34%] sm:h-[44%] md:h-[52%] w-[30%] sm:w-[25%] md:w-[23%] max-w-[280px] transition-all duration-200 ${
                  activeDialogueLine.speaker === 'SPIDER-MAN'
                    ? 'brightness-100 drop-shadow-[0_0_18px_rgba(244,63,94,0.55)]'
                    : 'brightness-[0.65]'
                }`}
              >
                <div className="relative h-full w-full overflow-hidden rounded-tr-2xl border-2 border-b-0 border-l-0 border-rose-500 bg-slate-900 shadow-[6px_-6px_0_#020617]">
                  <img
                    src={DIALOGUE_PATHS.spiderMan}
                    alt="Spider-Man"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 border-t-2 border-slate-950 bg-slate-950/92 px-1 py-1 text-center">
                    <span className="font-display text-[10px] sm:text-sm md:text-base font-bold tracking-widest text-rose-300">
                      SPIDER-MAN
                    </span>
                  </div>
                </div>
              </div>

              {/* Venom bust - bottom-right corner */}
              <div
                className={`pointer-events-none absolute bottom-0 right-0 z-10 h-[34%] sm:h-[44%] md:h-[52%] w-[30%] sm:w-[25%] md:w-[23%] max-w-[280px] transition-all duration-200 ${
                  activeDialogueLine.speaker === 'VENOM'
                    ? 'brightness-100 drop-shadow-[0_0_18px_rgba(168,85,247,0.55)]'
                    : 'brightness-[0.65]'
                }`}
              >
                <div className="relative h-full w-full overflow-hidden rounded-tl-2xl border-2 border-b-0 border-r-0 border-purple-500 bg-slate-900 shadow-[-6px_-6px_0_#020617]">
                  <img
                    src={DIALOGUE_PATHS.venom}
                    alt="Venom"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 border-t-2 border-slate-950 bg-slate-950/92 px-1 py-1 text-center">
                    <span className="font-display text-[10px] sm:text-sm md:text-base font-bold tracking-widest text-purple-300">
                      VENOM
                    </span>
                  </div>
                </div>
              </div>

              {/* Centered dialogue caption */}
              <div className="absolute left-1/2 top-[46%] z-30 w-[min(32rem,calc(100%_-_1rem))] -translate-x-1/2 -translate-y-1/2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 bg-rose-600 text-white font-display text-[10px] sm:text-xs font-bold tracking-wider uppercase border border-slate-950 shadow-[2px_2px_0_#020617]">
                    {activeDialogue.title}
                  </span>
                  <span className="font-mono-num text-[10px] sm:text-xs text-slate-300">
                    {activeDialogue.index + 1} / {activeDialogue.lines.length}
                  </span>
                </div>

                <div className="relative bg-amber-300 text-slate-950 border-[3px] border-slate-950 shadow-[6px_6px_0_#020617] rounded-sm px-4 pb-3 pt-5 sm:px-6 sm:pb-4 sm:pt-6">
                  <div className={`absolute -top-4 left-4 px-3 py-1 border-2 border-slate-950 font-display text-[11px] sm:text-sm font-bold tracking-wider uppercase text-white shadow-[2px_2px_0_#020617] ${dialogueSpeakerAccent}`}>
                    {activeDialogueLine.speaker}
                  </div>
                  <p
                    className={`text-sm sm:text-base md:text-lg font-semibold leading-snug ${
                      activeDialogueLine.tone === 'internal' ? 'italic' : ''
                    }`}
                  >
                    {activeDialogueLine.text}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {activeDialogue.lines.map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 w-5 sm:w-7 rounded-full border border-slate-950 transition-colors ${
                          idx === activeDialogue.index
                            ? 'bg-rose-500'
                            : idx < activeDialogue.index
                            ? 'bg-amber-300'
                            : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.advanceDialogue()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wide bg-rose-600 hover:bg-rose-500 text-white border-2 border-white shadow-[3px_3px_0_#020617] rounded-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {activeDialogue.index === activeDialogue.lines.length - 1
                        ? 'Finish Standoff'
                        : 'Continue'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-center text-[10px] sm:text-[11px] font-mono-num text-slate-400 mt-2">
                  Space / Enter / E / Z / Click to continue • Esc to skip
                </p>
              </div>
            </div>
          )}

          {/* Bottom-Left Combo Image Display (appears once Spider-Man reaches combo x3+) */}
          {hud.gameState === 'PLAYING' && hud.combo >= 3 && (
            <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3 flex items-end gap-2 select-none origin-bottom-left scale-90 sm:scale-100">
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
            <div className="pointer-events-none absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-1rem)] px-3 sm:px-4 py-1.5 bg-slate-950/90 border border-slate-700 rounded-md text-[10px] sm:text-xs font-medium text-sky-200 text-center">
              {hud.activePrompt}
            </div>
          )}

          {/* Spider-Sense & Combo Status Readout */}
          {hud.gameState === 'PLAYING' && (hud.combo > 1 || hud.spiderSenseCooldown > 0) && (
            <div className="pointer-events-none absolute top-2 right-2 sm:top-3 sm:right-3 flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 bg-slate-950/85 border border-slate-800 rounded-md text-[10px] sm:text-xs font-mono-num">
              {hud.combo > 1 && <span className="text-amber-300 font-bold">{hud.combo}x COMBO</span>}
              {hud.spiderSenseActive ? (
                <span className="text-sky-300 font-semibold">SENSE ACTIVE</span>
              ) : hud.spiderSenseCooldown > 0 ? (
                <span className="text-slate-400">SENSE {Math.ceil(hud.spiderSenseCooldown)}s</span>
              ) : null}
            </div>
          )}

          {/* STYLISH COMIC TITLE MENU (uses background.png) */}
          {hud.gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 z-30 overflow-y-auto overflow-x-hidden select-none">
              <img
                src={GUI_PATHS.menuBg}
                alt="Spider-Man vs Venom"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              {/* Bottom-heavy dark comic gradient so Venom, Spider-Man & yellow logo stay vivid */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(2,6,23,0.12) 0%, rgba(2,6,23,0.45) 48%, rgba(2,6,23,0.94) 84%, rgba(2,6,23,0.98) 100%)',
                }}
              />

              {/* Top-right compact Audio button */}
              <div className="absolute top-3 right-3 z-20">
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMute()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-950/90 hover:bg-slate-800 text-slate-100 border-2 border-slate-700 rounded-md shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {hud.muted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                  )}
                  <span>{hud.muted ? 'Music Muted' : 'Music On'}</span>
                </button>
              </div>

              {/* Lower-Centered Comic Action Dock */}
              <div className="relative z-10 min-h-full flex flex-col items-center justify-end p-3 sm:pb-5 sm:px-6">
                <div className="w-full max-w-xl bg-slate-950/92 border-[2.5px] border-white shadow-[4px_4px_0_#dc2626] sm:shadow-[6px_6px_0_#dc2626] rounded-md px-4 sm:px-5 py-3 sm:py-4 text-center space-y-2.5 sm:space-y-3">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                    <span className="px-2 py-0.5 bg-amber-300 text-slate-950 font-display font-bold tracking-wider uppercase border border-slate-950">
                      ISSUE #01 · ROOFTOP RECON
                    </span>
                    <span className="font-mono-num text-slate-300">
                      5 Sectors · Artifact Chests · Venom Boss Finale
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-200 leading-snug max-w-lg mx-auto">
                    Swing across stormy New York rooftops, crack chests for Artifact Cards, ambush guards, and battle Venom atop St. Patrick&apos;s Bell Tower.
                  </p>

                  {loadError && <p className="text-xs text-rose-400">{loadError}</p>}

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-0.5">
                    <button
                      type="button"
                      onClick={handleOpenStory}
                      disabled={!hud.assetsReady}
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-display font-bold tracking-wide uppercase bg-red-600 hover:bg-red-500 disabled:bg-slate-700 text-white border-2 border-white shadow-[3px_3px_0_#020617] rounded-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{hud.assetsReady ? 'Start Mission' : 'Loading Sprites...'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => engineRef.current?.startNewGame()}
                      disabled={!hud.assetsReady}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-slate-100 border-2 border-slate-600 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 text-amber-300" />
                      <span>Skip Story</span>
                    </button>
                  </div>

                  <div className="text-[11px] font-mono-num text-slate-400">
                    WASD / Arrows Move · Space Jump · E Swing · Z Attack · X Web · S Open/Rest
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* COMIC-STYLE STORY INTRO PREVIEW */}
          {hud.gameState === 'STORY_INTRO' && (
            <div
              className="absolute inset-0 z-30 bg-slate-950 flex items-center justify-center p-2 sm:p-6 select-none overflow-y-auto"
              style={{
                backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
                backgroundSize: '12px 12px',
              }}
            >
              <div className="w-full h-full max-w-4xl flex flex-col sm:flex-row items-center gap-3 sm:gap-5 min-h-0 my-auto">
                {/* Left: Uncropped Comic Panel Frame */}
                <div className="h-[48%] sm:h-full w-full sm:w-[54%] flex items-center justify-center min-h-0">
                  <div className="relative max-h-full max-w-full bg-white p-1.5 border-[3px] border-slate-950 shadow-[7px_7px_0_#dc2626] flex items-center justify-center overflow-hidden">
                    <img
                      src={activeScene.image}
                      alt={activeScene.headline}
                      referrerPolicy="no-referrer"
                      className="max-h-[260px] sm:max-h-[455px] w-auto object-contain block"
                    />
                  </div>
                </div>

                {/* Right: Comic Narration & Stepper Controls */}
                <div className="flex-1 flex flex-col justify-between gap-3 h-auto sm:h-full sm:py-4 min-w-0">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-bold text-red-400 tracking-wider">
                        {activeScene.tag}
                      </span>
                      <span className="font-mono-num text-xs text-slate-400">
                        {storyIndex + 1} / {STORY_SCENES.length}
                      </span>
                    </div>

                    {/* Classic Yellow Comic Caption Box */}
                    <div className="bg-amber-300 text-slate-950 border-[2.5px] border-slate-950 shadow-[5px_5px_0_#020617] p-4 space-y-2">
                      <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide leading-tight">
                        {activeScene.headline}
                      </h2>
                      <p className="text-xs sm:text-sm font-medium leading-relaxed text-slate-900">
                        {activeScene.caption}
                      </p>
                    </div>

                    {/* Panel Progress Dots */}
                    <div className="flex items-center gap-2 pt-1">
                      {STORY_SCENES.map((sc, idx) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => setStoryIndex(idx)}
                          aria-label={`View story panel ${idx + 1}`}
                          className={`h-2.5 flex-1 border border-slate-950 transition-colors cursor-pointer ${
                            idx === storyIndex
                              ? 'bg-red-500'
                              : idx < storyIndex
                              ? 'bg-amber-300/80'
                              : 'bg-slate-800 hover:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Navigation Buttons */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setStoryIndex((prev) => Math.max(0, prev - 1))}
                        disabled={storyIndex === 0}
                        className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 border border-slate-700 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Prev</span>
                      </button>

                      {storyIndex + 1 < STORY_SCENES.length ? (
                        <button
                          type="button"
                          onClick={() => setStoryIndex((prev) => prev + 1)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-display font-bold tracking-wide uppercase bg-red-600 hover:bg-red-500 text-white border-2 border-white shadow-[3px_3px_0_#020617] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>Next Panel</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.startNewGame()}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-display font-bold tracking-wide uppercase bg-emerald-600 hover:bg-emerald-500 text-white border-2 border-white shadow-[3px_3px_0_#020617] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-4 h-4" />
                          <span>Begin Sector 01</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => engineRef.current?.startNewGame()}
                        className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>Skip</span>
                      </button>
                    </div>

                    <div className="text-[11px] font-mono-num text-slate-400">
                      Press Space / Enter / Right Arrow for next panel · Esc to start immediately
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAUSE MENU OVERLAY */}
          {hud.gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-40 bg-slate-950/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <div className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-lg p-4 sm:p-5 shadow-2xl space-y-4 my-auto">
                <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={GUI_PATHS.spiderLogo}
                      alt="Spider Emblem"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-2xl font-bold text-white leading-tight">
                        GAME PAUSED
                      </h2>
                      <p className="text-xs text-slate-400 truncate">{hud.sectorName}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono-num text-xs shrink-0">
                    <div className="text-white font-bold">{hud.score.toLocaleString()} PTS</div>
                    <div className="text-slate-400">TIME {formatTime(hud.sectorTime)}</div>
                  </div>
                </div>

                {/* Sector Progress Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950/90 border border-slate-800 rounded-md p-2.5 text-center font-mono-num text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">HP</div>
                    <div className="font-bold text-emerald-400">
                      {hud.hp}/{hud.maxHp}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">CORES</div>
                    <div className="font-bold text-sky-300">
                      {hud.coresCollected}/{hud.coresTotal}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">CHESTS</div>
                    <div className="font-bold text-amber-300">
                      {hud.chestsOpened}/{hud.chestsTotal}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">BOSS</div>
                    <div className="font-bold text-rose-400">
                      {hud.sectorBossDefeated ? 'CLEARED' : 'ACTIVE'}
                    </div>
                  </div>
                </div>

                {hud.artifacts.length > 0 && (
                  <div className="text-left bg-slate-950 border border-slate-800 rounded-md p-3 space-y-1.5 max-h-28 overflow-y-auto">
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

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.restartSector()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Restart Sector</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startNewGame()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>New Game</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleMute()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {hud.muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                    )}
                    <span>{hud.muted ? 'Unmute' : 'Mute'}</span>
                  </button>
                </div>

                <div className="border-t border-slate-800 pt-2.5 text-[11px] text-slate-400 text-center">
                  Press <strong className="text-slate-200">Esc</strong> or{' '}
                  <strong className="text-slate-200">P</strong> to resume ·{' '}
                  <strong className="text-slate-200">M</strong> to toggle music
                </div>
              </div>
            </div>
          )}

          {/* SECTOR CLEAR / STRATEGIC UPGRADE OVERLAY */}
          {hud.gameState === 'SECTOR_CLEAR' && (
            <div className="absolute inset-0 bg-slate-950/88 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
              <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-5 my-auto">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-medium text-emerald-400">Sector &amp; Boss Cleared</p>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {hud.sectorName} Cleared
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num text-slate-300">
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

          {/* VICTORY OR GAME OVER OVERLAY (uses end.jpg & GameOver.jpg with centered content) */}
          {(hud.gameState === 'GAME_OVER' || hud.gameState === 'VICTORY') && (
            <div className="absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-6 overflow-y-auto select-none">
              <img
                src={hud.gameState === 'VICTORY' ? GUI_PATHS.victoryBg : GUI_PATHS.gameOverBg}
                alt={hud.gameState === 'VICTORY' ? 'Victory Ending' : 'Game Over'}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    hud.gameState === 'VICTORY'
                      ? 'radial-gradient(circle at center, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.88) 100%)'
                      : 'radial-gradient(circle at center, rgba(2,6,23,0.68) 0%, rgba(2,6,23,0.9) 100%)',
                }}
              />

              {/* Strictly Centered Content Card */}
              <div className="relative z-10 w-full max-w-md mx-auto bg-slate-950/92 border-[2.5px] border-white shadow-[4px_4px_0_#dc2626] sm:shadow-[6px_6px_0_#020617] rounded-md p-4 sm:p-6 text-center space-y-4 sm:space-y-5 my-auto">
                <div className="space-y-1">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-[11px] font-mono-num font-bold uppercase tracking-wider border border-slate-950 ${
                      hud.gameState === 'VICTORY'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    {hud.gameState === 'VICTORY' ? 'All 5 Sectors Secured' : 'Mission Failed'}
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white pt-1">
                    {hud.gameState === 'VICTORY' ? 'Victory • Venom Defeated' : 'Spider-Man Down'}
                  </h2>
                  {hud.gameState === 'GAME_OVER' && hud.failReason && (
                    <p className="text-xs text-slate-300">{hud.failReason}</p>
                  )}
                  {hud.gameState === 'VICTORY' && (
                    <p className="text-xs text-slate-300">
                      St. Patrick&apos;s Bell Tower cleared. New York rests easy tonight.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-3 py-3 border-y border-slate-800 font-mono-num">
                  <div>
                    <div className="text-[10px] text-slate-400">SCORE</div>
                    <div className="text-base sm:text-lg font-bold text-white">
                      {hud.score.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">BOSSES</div>
                    <div className="text-base sm:text-lg font-bold text-rose-400">
                      {hud.bossesDefeated}/{hud.sectorCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">CARDS</div>
                    <div className="text-base sm:text-lg font-bold text-cyan-300">
                      {hud.artifacts.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">TIME</div>
                    <div className="text-base sm:text-lg font-bold text-amber-300">
                      {formatTime(hud.totalTime)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {hud.gameState === 'GAME_OVER' && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.restartSector()}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-display font-bold uppercase tracking-wide bg-red-600 hover:bg-red-500 text-white border-2 border-white shadow-[3px_3px_0_#020617] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Retry Sector</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startNewGame()}
                    className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-display font-bold uppercase tracking-wide rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                      hud.gameState === 'VICTORY'
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-2 border-white shadow-[3px_3px_0_#020617]'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-2 border-slate-600'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.returnToTitleMenu()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>Menu</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Compact Control Legend Strip */}
      <footer className="w-full max-w-[1100px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2.5 sm:px-4 py-1.5 text-[10px] sm:text-xs text-slate-400 border border-slate-800/80 bg-slate-900/60 rounded-lg">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span><strong className="text-slate-200">A/D / Arrows</strong> Move</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span><strong className="text-slate-200">Space/W</strong> Jump</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span><strong className="text-slate-200">E/Shift</strong> Swing</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span><strong className="text-slate-200">Z</strong> Attack</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span><strong className="text-slate-200">X</strong> Web</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span><strong className="text-slate-200">S/F</strong> Interact</span>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <span><strong className="text-slate-200">Q</strong> Sense</span>
        </div>
        <span className="font-mono-num text-slate-500 whitespace-nowrap">
          SECTOR {hud.sectorIndex + 1}/{hud.sectorCount} • {hud.sectorName}
        </span>
      </footer>
    </div>
  );
}
