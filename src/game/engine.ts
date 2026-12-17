import {
  ARTIFACT_CATALOG,
  LoadedAssets,
  SPIDERMAN_FRAMES,
  SpriteRect,
  VENOM_FRAMES,
} from './assets';
import { sound } from './audio';
import { createSectors } from './levels';
import {
  ArtifactId,
  BenchSpot,
  BossEntity,
  BreakableCrate,
  ChestEntity,
  Collectible,
  DialogueLine,
  DialogueSnapshot,
  DroneEntity,
  EnemyEntity,
  EnemyProjectile,
  FloatingText,
  FountainSpot,
  GameState,
  HudSnapshot,
  LaserGate,
  LaunchVent,
  Particle,
  PlayerActionState,
  Rect,
  SectorConfig,
  SecurityTerminal,
  SonicSpeaker,
  TileDef,
  UpgradeId,
  WebAnchor,
  WebProjectile,
} from './types';

export const VIEW_W = 960;
export const VIEW_H = 540;

const GRAVITY = 1320;
const MAX_FALL = 760;
const MOVE_ACCEL = 2200;
const MOVE_DECEL = 2000;
const MAX_RUN_SPEED = 270;
const JUMP_SPEED = 515;
const WALL_SLIDE_SPEED = 85;
const WALL_CLIMB_SPEED = 145;
const SWING_RANGE = 275;

const VENOM_FACEOFF_LINES: DialogueLine[] = [
  {
    speaker: 'VENOM',
    text: 'Peter... still wearing the little red pajamas? I expected more from Queens.',
    tone: 'sharp',
  },
  {
    speaker: 'SPIDER-MAN',
    text: 'And I expected you to find a hobby that doesn\u2019t involve ruining rooftops, Eddie.',
  },
  {
    speaker: 'VENOM',
    text: 'We are not Eddie. We are the shadow this city earned when you looked away.',
    tone: 'internal',
  },
  {
    speaker: 'SPIDER-MAN',
    text: 'Funny. I was about to say the same thing about you, except with worse manners.',
    tone: 'sharp',
  },
  {
    speaker: 'VENOM',
    text: 'The bells won\u2019t save you. The symbiote remembers every frequency.',
  },
  {
    speaker: 'SPIDER-MAN',
    text: 'Then let\u2019s give it one to remember: webs, bells, and a very personal beatdown.',
    tone: 'sharp',
  },
];

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class SpiderGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: LoadedAssets | null = null;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudSyncAccum = 0;

  // Input state
  private keys = new Set<string>();
  private justPressed = new Set<string>();

  // Progression & State
  private gameState: GameState = 'TITLE_MENU';
  private sectors: SectorConfig[] = [];
  private sectorIndex = 0;
  private sector!: SectorConfig;
  private tileGrid = new Map<string, TileDef>();

  // Persistent Player Upgrades & Artifacts across sectors
  private maxHp = 5;
  private maxWebAmmo = 5;
  private webRechargeTime = 3.2;
  private stealthBonusMultiplier = 2;
  private appliedUpgrades: UpgradeId[] = [];
  private artifacts: ArtifactId[] = [];
  private aegisShield = false;
  private bossesDefeated = 0;

  // Score & Stats
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private stealthTakedowns = 0;
  private sectorTime = 0;
  private totalTime = 0;
  private failReason = '';
  private sectorEntrySnapshot: {
    score: number;
    stealthTakedowns: number;
    bossesDefeated: number;
    maxHp: number;
    maxWebAmmo: number;
    webRechargeTime: number;
    stealthBonusMultiplier: number;
    aegisShield: boolean;
    artifacts: ArtifactId[];
    hp: number;
  } | null = null;

  // Player Physics & Combat
  private player = {
    x: 96,
    y: 400,
    w: 28,
    h: 50,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    grounded: false,
    onWall: 0 as -1 | 0 | 1,
    wallStickReleaseTimer: 0,
    wallCoyoteTimer: 0,
    wallCoyoteDir: 0 as -1 | 0 | 1,
    wallKickIgnoreTimer: 0,
    wallKickIgnoreDir: 0 as -1 | 0 | 1,
    coyoteTimer: 0,
    jumpBuffer: 0,
    dropThroughTimer: 0,
    hp: 5,
    webAmmo: 5,
    webRechargeTimer: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    slowTimer: 0,
    action: 'IDLE' as PlayerActionState,
    actionTimer: 0,
    animTime: 0,
    attackStep: 0,
    attackHitIds: new Set<string>(),
    comboWindowTimer: 0,
    swingAnchor: null as WebAnchor | null,
    swingRopeLen: 0,
    swingAngle: 0,
    swingAngVel: 0,
    restTimer: 0,
    stuckStateTimer: 0,
  };

  private spiderSenseTimer = 0;
  private spiderSenseCooldown = 0;

  // Entities
  private enemies: EnemyEntity[] = [];
  private drones: DroneEntity[] = [];
  private boss!: BossEntity;
  private faceoffDialogue: DialogueSnapshot | null = null;
  private faceoffSeen = false;
  private collectibles: Collectible[] = [];
  private chests: ChestEntity[] = [];
  private benches: BenchSpot[] = [];
  private fountains: FountainSpot[] = [];
  private vents: LaunchVent[] = [];
  private crates: BreakableCrate[] = [];
  private terminals: SecurityTerminal[] = [];
  private laserGates: LaserGate[] = [];
  private sonicSpeakers: SonicSpeaker[] = [];
  private projectiles: WebProjectile[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  // Camera, CRT Terminal Overlay & Atmosphere
  private camX = 0;
  private camY = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private worldTime = 0;
  private crtOverlay: {
    label: string;
    elapsed: number;
    duration: number;
    granted: boolean;
  } | null = null;
  private rainDrops: { x: number; y: number; len: number; speed: number; alpha: number }[] = [];
  private lightningTimer = 4.2;
  private flashAlpha = 0;
  private secondaryFlashPending = false;
  private secondaryFlashDelay = 0;
  private lightningBolt: { x: number; y: number }[] = [];

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d')!;
    this.onHudUpdate = onHudUpdate;

    this.initRain();
    this.sectors = createSectors();
    this.loadSector(0, true);
    this.bindEvents();
  }

  private initRain() {
    this.rainDrops = [];
    for (let i = 0; i < 135; i++) {
      this.rainDrops.push({
        x: Math.random() * (VIEW_W + 160),
        y: Math.random() * VIEW_H,
        len: 10 + Math.random() * 14,
        speed: 520 + Math.random() * 260,
        alpha: 0.16 + Math.random() * 0.24,
      });
    }
  }

  public setAssets(assets: LoadedAssets) {
    this.assets = assets;
    this.emitHud();
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.stopBgm();
    this.unbindEvents();
  }

  public startNewGame() {
    sound.unlock();
    sound.startBgm(true);
    this.maxHp = 5;
    this.maxWebAmmo = 5;
    this.webRechargeTime = 3.2;
    this.stealthBonusMultiplier = 2;
    this.appliedUpgrades = [];
    this.artifacts = [];
    this.aegisShield = false;
    this.bossesDefeated = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.stealthTakedowns = 0;
    this.totalTime = 0;
    this.failReason = '';
    this.sectors = createSectors();
    this.loadSector(0, true);
    this.gameState = 'PLAYING';
    sound.setBgmState('PLAYING');
    this.emitHud();
  }

  public openStoryIntro() {
    sound.unlock();
    sound.startBgm(true);
    sound.setBgmState('PAUSED');
    this.gameState = 'STORY_INTRO';
    this.emitHud();
  }

  public returnToTitleMenu() {
    sound.setBgmState('PAUSED');
    this.gameState = 'TITLE_MENU';
    this.emitHud();
  }

  public restartSector() {
    if (!this.sector) return;
    sound.unlock();
    if (this.sectorEntrySnapshot) {
      const snap = this.sectorEntrySnapshot;
      this.score = snap.score;
      this.stealthTakedowns = snap.stealthTakedowns;
      this.bossesDefeated = snap.bossesDefeated;
      this.maxHp = snap.maxHp;
      this.maxWebAmmo = snap.maxWebAmmo;
      this.webRechargeTime = snap.webRechargeTime;
      this.stealthBonusMultiplier = snap.stealthBonusMultiplier;
      this.aegisShield = snap.aegisShield;
      this.artifacts = [...snap.artifacts];
      this.player.hp = snap.hp;
    }
    this.combo = 0;
    this.comboTimer = 0;
    this.failReason = '';
    this.loadSector(this.sectorIndex, this.sectorEntrySnapshot === null, true);
    this.gameState = 'PLAYING';
    sound.setBgmState('PLAYING');
    this.emitHud();
  }

  public togglePause() {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      sound.setBgmState('PAUSED');
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      sound.setBgmState('PLAYING');
    }
    this.emitHud();
  }

  public toggleMute() {
    sound.setMuted(!sound.muted);
    this.emitHud();
  }

  public applyUpgradeAndAdvance(upgrade: UpgradeId) {
    if (this.gameState !== 'SECTOR_CLEAR') return;
    this.appliedUpgrades.push(upgrade);
    if (upgrade === 'MAX_HP') {
      this.maxHp += 1;
      this.player.hp = this.maxHp;
    } else if (upgrade === 'MAX_WEB') {
      this.maxWebAmmo += 2;
      this.player.webAmmo = this.maxWebAmmo;
    } else if (upgrade === 'FAST_RECHARGE') {
      this.webRechargeTime = Math.max(1.3, this.webRechargeTime * 0.68);
    } else if (upgrade === 'STEALTH_DMG') {
      this.stealthBonusMultiplier += 1;
    }

    const next = this.sectorIndex + 1;
    if (next < this.sectors.length) {
      this.loadSector(next, false);
      this.gameState = 'PLAYING';
      sound.setBgmState('PLAYING');
    } else {
      this.gameState = 'VICTORY';
      sound.setBgmState('ENDED');
    }
    this.emitHud();
  }

  private hasArtifact(id: ArtifactId): boolean {
    return this.artifacts.includes(id);
  }

  private grantArtifact(id: ArtifactId, x: number, y: number) {
    const meta = ARTIFACT_CATALOG[id];
    const alreadyHad = this.hasArtifact(id);
    if (!alreadyHad) {
      this.artifacts.push(id);
    }

    if (id === 'SHADOW_CLOAK' && !alreadyHad) {
      this.stealthBonusMultiplier += 1;
    } else if (id === 'VITAL_SERUM') {
      if (!alreadyHad) this.maxHp += 1;
      this.player.hp = Math.min(this.maxHp, this.player.hp + 2);
    } else if (id === 'KINETIC_COIL' && !alreadyHad) {
      this.webRechargeTime = Math.max(1.2, this.webRechargeTime * 0.8);
    } else if (id === 'AEGIS_PLATE') {
      this.aegisShield = true;
    } else if (id === 'ARC_THRUSTER') {
      this.player.webAmmo = this.maxWebAmmo;
    }

    sound.collectArtifact();
    this.score += alreadyHad ? 350 : 500;
    this.spawnBurst(x, y, '#38bdf8', 22);
    this.addFloatingText(x, y - 22, `${meta.name.toUpperCase()}!`, '#38bdf8');
    this.addFloatingText(x, y - 6, meta.bonusText, '#bae6fd');
  }

  private loadSector(index: number, resetStats: boolean, preserveSnapshotHp = false) {
    this.sectorIndex = index;
    const template = this.sectors[index];
    this.sector = template;

    this.tileGrid.clear();
    for (const t of template.tiles) {
      this.tileGrid.set(`${t.col},${t.row}`, t);
    }

    this.collectibles = template.collectibles.map((c) => ({ ...c, collected: false }));
    this.chests = template.chests.map((ch) => ({ ...ch, state: 'CLOSED', animTime: 0 }));
    this.benches = template.benches.map((b) => ({ ...b, used: false }));
    this.fountains = template.fountains.map((f) => ({ ...f, used: false }));
    this.vents = (template.vents ?? []).map((v) => ({ ...v, cooldown: 0 }));
    this.crates = (template.crates ?? []).map((cr) => ({ ...cr, broken: false }));
    this.terminals = (template.terminals ?? []).map((tm) => ({ ...tm, activated: false }));
    this.laserGates = (template.laserGates ?? []).map((lg) => ({ ...lg, active: true }));
    this.sonicSpeakers = (template.sonicSpeakers ?? []).map((sp) => ({
      ...sp,
      cooldown: 0,
      pulseTimer: 0,
    }));
    this.enemies = template.enemies.map((e) => ({
      ...e,
      faction: e.faction ?? 'SAMURAI',
      vx: 0,
      vy: 0,
      anim: 'WALK',
      animTime: Math.random() * 2,
      alertState: 'PATROL',
      alertTimer: 0,
      webTimer: 0,
      attackCooldown: 0.4,
      attackPhase: 0,
      hitFlashTimer: 0,
      deadTimer: 0,
      shielding: false,
    }));

    this.drones = template.anchors.map((a, idx) => ({
      id: `drone-${a.id}`,
      anchorId: a.id,
      x: a.x - 20,
      y: a.y - 24,
      w: 40,
      h: 32,
      homeX: a.x,
      homeY: a.y - 8,
      vx: idx % 2 === 0 ? 42 : -42,
      facing: idx % 2 === 0 ? 1 : -1,
      hp: 2,
      maxHp: 2,
      animTime: idx * 0.45,
      bombCooldown: 0.9 + (idx % 3) * 0.45,
      telegraphTimer: 0,
      webTimer: 0,
      hitFlashTimer: 0,
      destroyed: false,
    }));

    const bc = template.boss;
    this.boss = {
      ...bc,
      vx: 0,
      vy: 0,
      facing: -1,
      maxHp: bc.hp,
      grounded: true,
      groundY: bc.y,
      active: false,
      defeated: false,
      phase: 1,
      anim: 'IDLE',
      animTime: 0,
      stateTimer: 0,
      actionCooldown: 0.9,
      specialCooldown: 4.5,
      attackHitDone: false,
      webTimer: 0,
      hitFlashTimer: 0,
      deadTimer: 0,
      shielding: false,
      gazeWarningTimer: 0,
      lootDropped: false,
      transformed: bc.kind !== 'VENOM_BOSS',
      sonicStunTimer: 0,
    };

    this.projectiles = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.faceoffDialogue = null;
    this.faceoffSeen = false;
    this.sectorTime = 0;
    this.spiderSenseTimer = 0;
    this.spiderSenseCooldown = 0;

    this.player.x = template.spawn.x;
    this.player.y = template.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.grounded = false;
    this.player.onWall = 0;
    this.player.wallStickReleaseTimer = 0;
    this.player.wallCoyoteTimer = 0;
    this.player.wallCoyoteDir = 0;
    this.player.wallKickIgnoreTimer = 0;
    this.player.wallKickIgnoreDir = 0;
    this.player.coyoteTimer = 0;
    this.player.jumpBuffer = 0;
    this.player.dropThroughTimer = 0;
    this.player.hp = preserveSnapshotHp
      ? this.player.hp
      : resetStats
      ? this.maxHp
      : Math.min(this.maxHp, this.player.hp + 1);
    this.player.webAmmo = this.maxWebAmmo;
    this.player.webRechargeTimer = 0;
    this.player.invulnTimer = 0.5;
    this.player.hurtTimer = 0;
    this.player.slowTimer = 0;
    this.player.action = 'IDLE';
    this.player.actionTimer = 0;
    this.player.attackStep = 0;
    this.player.attackHitIds.clear();
    this.player.comboWindowTimer = 0;
    this.player.swingAnchor = null;
    this.player.restTimer = 0;
    this.player.stuckStateTimer = 0;
    this.crtOverlay = null;

    if (!preserveSnapshotHp) {
      this.sectorEntrySnapshot = {
        score: this.score,
        stealthTakedowns: this.stealthTakedowns,
        bossesDefeated: this.bossesDefeated,
        maxHp: this.maxHp,
        maxWebAmmo: this.maxWebAmmo,
        webRechargeTime: this.webRechargeTime,
        stealthBonusMultiplier: this.stealthBonusMultiplier,
        aegisShield: this.aegisShield,
        artifacts: [...this.artifacts],
        hp: this.player.hp,
      };
    }

    this.camX = Math.max(0, this.player.x - VIEW_W * 0.35);
    this.camY = Math.max(0, this.player.y - VIEW_H * 0.55);
  }

  // --- Input Handling ---
  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);

    if (code === 'Escape') {
      if (this.faceoffDialogue) {
        this.advanceDialogue();
      } else if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED') {
        this.togglePause();
      }
    } else if (code === 'KeyP') {
      if (!this.faceoffDialogue && (this.gameState === 'PLAYING' || this.gameState === 'PAUSED')) {
        this.togglePause();
      }
    } else if (code === 'KeyM') {
      this.toggleMute();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.justPressed.clear();
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.gameState !== 'PLAYING') return;
    sound.unlock();
    if (e.button === 0) {
      this.justPressed.add('MouseLeft');
    } else if (e.button === 2) {
      this.justPressed.add('MouseRight');
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private isDown(...codes: string[]): boolean {
    return codes.some((c) => this.keys.has(c));
  }

  private isJustPressed(...codes: string[]): boolean {
    return codes.some((c) => this.justPressed.has(c));
  }

  // --- Main Update ---
  private update(dt: number) {
    this.worldTime += dt;

    if (this.gameState !== 'PAUSED') {
      this.updateWeather(dt);
    }

    if (this.gameState !== 'PLAYING') {
      this.justPressed.clear();
      return;
    }

    if (this.faceoffDialogue) {
      if (
        this.isJustPressed(
          'Space',
          'Enter',
          'KeyE',
          'KeyZ',
          'MouseLeft'
        )
      ) {
        this.advanceDialogue();
      }
      this.justPressed.clear();
      return;
    }

    this.sectorTime += dt;
    this.totalTime += dt;

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.spiderSenseTimer > 0) this.spiderSenseTimer = Math.max(0, this.spiderSenseTimer - dt);
    if (this.spiderSenseCooldown > 0) {
      this.spiderSenseCooldown = Math.max(0, this.spiderSenseCooldown - dt);
    }

    if (this.isJustPressed('KeyQ', 'KeyC') && this.spiderSenseCooldown <= 0) {
      this.spiderSenseTimer = 4.5;
      this.spiderSenseCooldown = 7.0;
      sound.spiderSense();
      this.addFloatingText(this.player.x + 14, this.player.y - 16, 'SPIDER-SENSE PULSE', '#38bdf8');
    }

    this.updatePlayer(dt);
    this.updateProjectiles(dt);
    this.updateEnemyProjectiles(dt);
    this.updateEnemies(dt);
    this.updateDrones(dt);
    this.updateBoss(dt);
    this.updateChests(dt);
    this.updateInteractiveObjects(dt);
    this.updateCollectiblesAndBenches(dt);
    this.updateParticlesAndText(dt);
    this.updateCamera(dt);
    this.checkWinLoss();

    if (this.crtOverlay) {
      this.crtOverlay.elapsed += dt;
      if (!this.crtOverlay.granted && this.crtOverlay.elapsed >= 1.25) {
        this.crtOverlay.granted = true;
        sound.collectCore();
      }
      if (this.crtOverlay.elapsed >= this.crtOverlay.duration) {
        this.crtOverlay = null;
      }
    }

    this.justPressed.clear();

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.animTime += dt;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
    if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    if (p.comboWindowTimer > 0) p.comboWindowTimer = Math.max(0, p.comboWindowTimer - dt);
    if (p.restTimer > 0) p.restTimer = Math.max(0, p.restTimer - dt);
    if (p.actionTimer > 0) p.actionTimer = Math.max(0, p.actionTimer - dt);
    if (p.wallCoyoteTimer > 0) p.wallCoyoteTimer = Math.max(0, p.wallCoyoteTimer - dt);
    if (p.wallKickIgnoreTimer > 0) p.wallKickIgnoreTimer = Math.max(0, p.wallKickIgnoreTimer - dt);

    // Passive web regeneration
    if (p.webAmmo < this.maxWebAmmo) {
      p.webRechargeTimer += dt;
      if (p.webRechargeTimer >= this.webRechargeTime) {
        p.webRechargeTimer = 0;
        p.webAmmo += 1;
      }
    } else {
      p.webRechargeTimer = 0;
    }

    const moveLeft = this.isDown('KeyA', 'ArrowLeft');
    const moveRight = this.isDown('KeyD', 'ArrowRight');
    const moveUp = this.isDown('KeyW', 'ArrowUp');
    const moveDown = this.isDown('KeyS', 'ArrowDown');
    const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    // While clinging to a wall, W/Up climbs smoothly upward instead of triggering an accidental wall-kick
    const spacePressed = this.isJustPressed('Space');
    const upPressed = this.isJustPressed('KeyW', 'ArrowUp');
    const wallKickFromUp = p.onWall !== 0 && !p.grounded && upPressed && moveDir === -p.onWall;
    const jumpPressed =
      spacePressed || (p.onWall === 0 && upPressed) || wallKickFromUp;
    if (jumpPressed) {
      p.jumpBuffer = 0.14;
    } else if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    // Interact (S / Down / F): Chests -> Terminals -> Sonic Bells -> Fountains -> Benches -> Drop-through
    if (this.isJustPressed('KeyS', 'ArrowDown', 'KeyF')) {
      const chest = this.findNearbyChest();
      if (chest && chest.state === 'CLOSED') {
        this.openChest(chest);
        return;
      }

      const term = this.findNearbyTerminal();
      if (term && !term.activated) {
        this.activateTerminal(term);
        return;
      }

      const sp = this.findNearbySonicSpeaker();
      if (sp && sp.cooldown <= 0) {
        this.triggerSonicSpeaker(sp);
        return;
      }

      const fountain = this.findNearbyFountain();
      if (fountain && !fountain.used) {
        fountain.used = true;
        p.hp = Math.min(this.maxHp, p.hp + 1);
        p.webAmmo = this.maxWebAmmo;
        p.restTimer = 0.4;
        p.action = 'CROUCH_REST';
        sound.heal();
        this.score += 100;
        this.addFloatingText(p.x + 14, p.y - 18, 'FOUNTAIN: +1 HP & FULL WEB!', '#38bdf8');
        this.spawnBurst(fountain.x, fountain.y - 24, '#38bdf8', 18);
        this.emitHud();
        return;
      }

      const bench = this.findNearbyBench();
      if (bench && !bench.used && p.hp < this.maxHp) {
        bench.used = true;
        p.hp = Math.min(this.maxHp, p.hp + 1);
        p.restTimer = 0.45;
        p.action = 'CROUCH_REST';
        sound.heal();
        this.score += 75;
        this.addFloatingText(p.x + 14, p.y - 18, '+1 HP BENCH REST', '#34d399');
        this.spawnBurst(p.x + 14, p.y + 25, '#34d399', 14);
        this.emitHud();
        return;
      }

      if (p.grounded && this.isJustPressed('KeyS', 'ArrowDown')) {
        p.dropThroughTimer = 0.22;
        p.grounded = false;
      }
    }

    // Web-Swing Trigger (Hold E or Shift)
    const swingHeld = this.isDown('KeyE', 'ShiftLeft', 'ShiftRight');
    if (p.swingAnchor) {
      if (!swingHeld || p.grounded) {
        this.releaseSwing();
      } else {
        this.updateSwingPhysics(dt, moveDir);
        return;
      }
    } else if (swingHeld && !p.grounded && p.hurtTimer <= 0 && p.webAmmo > 0) {
      const anchor = this.findBestSwingAnchor();
      if (anchor) {
        this.attachSwing(anchor);
        return;
      }
    }

    // Web-Shot Trigger (X, K, Right-Click)
    if (this.isJustPressed('KeyX', 'KeyK', 'MouseRight') && p.hurtTimer <= 0) {
      if (p.webAmmo > 0) {
        p.webAmmo -= 1;
        p.action = 'WEB_SHOOT';
        p.actionTimer = 0.22;
        if (moveDir !== 0) p.facing = moveDir as 1 | -1;
        this.projectiles.push({
          id: `web-${this.worldTime}-${Math.random()}`,
          x: p.x + p.w / 2 + p.facing * 16,
          y: p.y + 18,
          vx: p.facing * 680,
          vy: -15,
          life: 0.78,
        });
        sound.webThwip();
        this.spawnBurst(p.x + p.w / 2 + p.facing * 14, p.y + 18, '#e2e8f0', 6);
        this.emitHud();
      } else {
        this.addFloatingText(p.x + 14, p.y - 12, 'NO WEB FLUID!', '#f87171');
      }
    }

    // Melee Combo Trigger (Z, J, Left-Click)
    if (
      this.isJustPressed('KeyZ', 'KeyJ', 'MouseLeft') &&
      p.hurtTimer <= 0 &&
      p.actionTimer <= 0.05
    ) {
      p.attackStep = p.comboWindowTimer > 0 ? (p.attackStep % 3) + 1 : 1;
      p.action = p.attackStep === 1 ? 'ATTACK_1' : p.attackStep === 2 ? 'ATTACK_2' : 'ATTACK_3';
      p.actionTimer = p.attackStep === 3 ? 0.28 : 0.2;
      p.comboWindowTimer = 0.55;
      p.attackHitIds.clear();
      if (moveDir !== 0) p.facing = moveDir as 1 | -1;
      if (p.grounded) p.vx = p.facing * 120;
      sound.punch(p.attackStep);
    }

    // Active attack hitbox check
    if (p.action === 'ATTACK_1' || p.action === 'ATTACK_2' || p.action === 'ATTACK_3') {
      if (p.actionTimer > 0 && p.hurtTimer <= 0) {
        this.checkMeleeHits();
      } else {
        p.action = p.grounded ? 'IDLE' : 'FALL';
      }
    } else if (p.action === 'WEB_SHOOT' && p.actionTimer <= 0) {
      p.action = p.grounded ? 'IDLE' : 'FALL';
    }

    // Horizontal movement (affected by Gorgon slow if active)
    const speedScale = p.slowTimer > 0 ? 0.55 : 1;
    const maxRun = MAX_RUN_SPEED * speedScale;

    if (p.hurtTimer > 0) {
      p.vx *= Math.pow(0.08, dt);
    } else if (p.restTimer > 0) {
      p.vx = 0;
    } else if (p.onWall !== 0 && !p.grounded) {
      // Keep Spider-Man hugged to the wall until peel-off completes
      if (moveDir === -p.onWall && p.wallStickReleaseTimer >= 0.06) {
        p.vx = moveDir * maxRun * 0.65;
      } else {
        p.vx = 0;
      }
      if (p.actionTimer <= 0) p.facing = p.onWall;
    } else {
      if (moveDir !== 0) {
        p.vx += moveDir * MOVE_ACCEL * speedScale * dt;
        if (Math.abs(p.vx) > maxRun) {
          p.vx = moveDir * maxRun;
        }
        if (p.actionTimer <= 0) p.facing = moveDir as 1 | -1;
      } else {
        const decel = MOVE_DECEL * dt;
        if (Math.abs(p.vx) <= decel) p.vx = 0;
        else p.vx -= Math.sign(p.vx) * decel;
      }
    }

    // Gravity & Sticky Wall-Cling / Climb
    if (p.onWall !== 0 && !p.grounded && p.hurtTimer <= 0) {
      if (moveUp) {
        p.vy = -WALL_CLIMB_SPEED * 1.14;
      } else if (moveDown) {
        p.vy = WALL_SLIDE_SPEED * 2.2;
      } else {
        // Spider-Man adheres smoothly to vertical walls!
        p.vy = 0;
      }
    } else {
      p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
    }

    // Jump & Wall-Kick
    if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    if (p.jumpBuffer > 0 && p.hurtTimer <= 0) {
      if (p.grounded || p.coyoteTimer > 0) {
        p.vy = -JUMP_SPEED;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        sound.jump();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#94a3b8', 5);
      } else if (p.onWall !== 0 || p.wallCoyoteTimer > 0) {
        const kickWall = (p.onWall !== 0 ? p.onWall : p.wallCoyoteDir) as -1 | 1;
        p.vy = -JUMP_SPEED * 0.96;
        p.vx = -kickWall * 315;
        p.facing = (-kickWall) as 1 | -1;
        p.onWall = 0;
        p.wallCoyoteTimer = 0;
        p.wallStickReleaseTimer = 0;
        p.wallKickIgnoreDir = kickWall;
        p.wallKickIgnoreTimer = 0.14;
        p.jumpBuffer = 0;
        sound.wallKick();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#cbd5e1', 7);
      }
    }

    // Variable jump cut (skip while wall-climbing)
    if (
      p.onWall === 0 &&
      !this.isDown('Space', 'KeyW', 'ArrowUp') &&
      p.vy < -180 &&
      p.actionTimer <= 0
    ) {
      p.vy *= 0.92;
    }

    const prevOnWall = p.onWall;

    // Integrate & collide X then Y
    p.x += p.vx * dt;
    this.resolveHorizontalCollisions(dt, moveDir, prevOnWall);

    const wasGrounded = p.grounded;
    p.y += p.vy * dt;
    this.resolveVerticalCollisions();

    // Smooth rooftop corner mantle when climbing up to a wall's top edge
    this.tryWallCornerMantle(prevOnWall, moveDir, moveUp);

    if (wasGrounded && !p.grounded && p.vy >= 0) {
      p.coyoteTimer = 0.11;
    }

    // Determine visual action state
    if (p.hurtTimer > 0) {
      p.action = 'HURT';
    } else if (p.restTimer > 0) {
      p.action = 'CROUCH_REST';
    } else if (
      p.actionTimer <= 0 ||
      p.action === 'HURT' ||
      p.action === 'CROUCH_REST' ||
      (p.action === 'SWING' && !p.swingAnchor)
    ) {
      p.actionTimer = 0;
      if (p.onWall !== 0 && !p.grounded) {
        p.facing = p.onWall;
        p.action = moveUp || moveDown ? 'WALL_CLIMB' : 'WALL_CLING';
      } else if (!p.grounded) {
        p.action = p.vy < 40 ? 'JUMP' : 'FALL';
      } else if (Math.abs(p.vx) > 22) {
        p.action = 'RUN';
      } else {
        p.action = 'IDLE';
      }
    }

    // 2-second stuck-state failsafe: smoothly recover back to idle/normal if trapped in any transient state
    if (
      p.action === 'HURT' ||
      p.action === 'ATTACK_1' ||
      p.action === 'ATTACK_2' ||
      p.action === 'ATTACK_3' ||
      p.action === 'WEB_SHOOT' ||
      p.action === 'CROUCH_REST'
    ) {
      p.stuckStateTimer += dt;
      if (p.stuckStateTimer >= 2.0) {
        p.hurtTimer = 0;
        p.actionTimer = 0;
        p.restTimer = 0;
        p.swingAnchor = null;
        p.onWall = 0;
        p.attackHitIds.clear();
        p.stuckStateTimer = 0;
        p.action = p.grounded ? 'IDLE' : 'FALL';
      }
    } else {
      p.stuckStateTimer = 0;
    }
  }

  private findBestSwingAnchor(): WebAnchor | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + 12;
    let best: WebAnchor | null = null;
    let bestScore = Infinity;

    for (const a of this.sector.anchors) {
      const dx = a.x - px;
      const dy = a.y - py;
      const dist = Math.hypot(dx, dy);
      if (dist <= SWING_RANGE && a.y < py + 15) {
        const dirPenalty = Math.sign(dx) === this.player.facing ? 0 : 75;
        const sc = dist + dirPenalty;
        if (sc < bestScore) {
          bestScore = sc;
          best = a;
        }
      }
    }
    return best;
  }

  private attachSwing(anchor: WebAnchor) {
    const p = this.player;
    p.webAmmo = Math.max(0, p.webAmmo - 1);
    p.swingAnchor = anchor;
    p.onWall = 0;
    p.action = 'SWING';

    const px = p.x + p.w / 2;
    const py = p.y + 16;
    const dx = px - anchor.x;
    const dy = py - anchor.y;
    p.swingRopeLen = Math.max(76, Math.min(220, Math.hypot(dx, dy)));
    p.swingAngle = Math.atan2(dx, dy);

    const tx = Math.cos(p.swingAngle);
    const ty = -Math.sin(p.swingAngle);
    const boost = this.hasArtifact('ARC_THRUSTER') ? 130 : 95;
    const tangVel = p.vx * tx + p.vy * ty + p.facing * boost;
    p.swingAngVel = tangVel / p.swingRopeLen;

    sound.swingAttach();
    this.emitHud();
  }

  private updateSwingPhysics(dt: number, moveDir: number) {
    const p = this.player;
    const anchor = p.swingAnchor!;
    const g = 1480;

    const pump = this.hasArtifact('ARC_THRUSTER') ? 4.8 : 3.8;
    const angAccel = -(g / p.swingRopeLen) * Math.sin(p.swingAngle) + moveDir * pump;
    p.swingAngVel = (p.swingAngVel + angAccel * dt) * Math.pow(0.92, dt);
    p.swingAngle += p.swingAngVel * dt;
    p.swingAngle = Math.max(-1.35, Math.min(1.35, p.swingAngle));

    if (Math.abs(p.swingAngVel) > 0.25) {
      p.facing = p.swingAngVel > 0 ? 1 : -1;
    }

    const targetCx = anchor.x + Math.sin(p.swingAngle) * p.swingRopeLen;
    const targetCy = anchor.y + Math.cos(p.swingAngle) * p.swingRopeLen;

    const prevX = p.x;
    const prevY = p.y;
    p.x = targetCx - p.w / 2;
    p.y = targetCy - 16;
    p.vx = (p.x - prevX) / dt;
    p.vy = (p.y - prevY) / dt;
    p.action = 'SWING';

    const hitTile = this.getOverlappingSolidTiles(p);
    if (hitTile.length > 0) {
      this.releaseSwing();
      p.x = prevX;
      p.y = prevY;
      p.vx *= 0.3;
      p.vy = -120;
    }
  }

  private releaseSwing() {
    const p = this.player;
    if (!p.swingAnchor) return;
    p.swingAnchor = null;
    const mult = this.hasArtifact('ARC_THRUSTER') ? 1.24 : 1.12;
    p.vy = Math.min(p.vy, -240) - (this.hasArtifact('ARC_THRUSTER') ? 135 : 110);
    p.vx = Math.max(-440, Math.min(440, p.vx * mult));
    sound.swingWhoosh();
  }

  private getOverlappingSolidTiles(rect: Rect): TileDef[] {
    const ts = this.sector.tileSize;
    const c0 = Math.floor(rect.x / ts);
    const c1 = Math.floor((rect.x + rect.w - 0.01) / ts);
    const r0 = Math.floor(rect.y / ts);
    const r1 = Math.floor((rect.y + rect.h - 0.01) / ts);
    const hits: TileDef[] = [];

    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.tileGrid.get(`${c},${r}`);
        if (t && t.solid && !t.oneWay) {
          hits.push(t);
        }
      }
    }
    return hits;
  }

  private probeWallAdjacent(dir: -1 | 1): boolean {
    const p = this.player;
    const ts = this.sector.tileSize;
    const maxW = (this.sector.cols - 1) * ts - p.w;
    if (dir === -1 && p.x <= ts + 2.5) return true;
    if (dir === 1 && p.x >= maxW - 2.5) return true;

    const probe: Rect = {
      x: dir === -1 ? p.x - 3 : p.x + p.w,
      y: p.y + 8,
      w: 3,
      h: Math.max(12, p.h - 18),
    };
    return this.getOverlappingSolidTiles(probe).length > 0;
  }

  private resolveHorizontalCollisions(
    dt: number,
    moveDir: number,
    prevOnWall: -1 | 0 | 1
  ) {
    const p = this.player;
    const ts = this.sector.tileSize;
    let touchedWall: -1 | 0 | 1 = 0;

    if (p.x < ts) {
      p.x = ts;
      p.vx = 0;
      if (!p.grounded) touchedWall = -1;
    }
    const maxW = (this.sector.cols - 1) * ts - p.w;
    if (p.x > maxW) {
      p.x = maxW;
      p.vx = 0;
      if (!p.grounded) touchedWall = 1;
    }

    const hits = this.getOverlappingSolidTiles(p);
    for (const t of hits) {
      const tx = t.col * ts;
      const ty = t.row * ts;
      const feetClip = p.y + p.h - ty;

      // Corner step-up forgiveness: grazing top <= 11px of a ledge corner steps smoothly up onto it
      if (feetClip > 0 && feetClip <= 11 && p.vy >= -95) {
        const testRect: Rect = { x: p.x, y: ty - p.h, w: p.w, h: p.h };
        if (this.getOverlappingSolidTiles(testRect).length === 0) {
          p.y = ty - p.h;
          if (p.vy > 0) p.vy = 0;
          p.grounded = true;
          continue;
        }
      }

      if (p.vx > 0) {
        p.x = tx - p.w;
        p.vx = 0;
        if (!p.grounded) touchedWall = 1;
      } else if (p.vx < 0) {
        p.x = tx + ts;
        p.vx = 0;
        if (!p.grounded) touchedWall = -1;
      }
    }

    // Active Laser Barriers block passage and zap on contact
    for (const lg of this.laserGates) {
      if (!lg.active) continue;
      if (rectsOverlap(p, lg)) {
        const fromLeft = p.x + p.w / 2 < lg.x + lg.w / 2;
        p.x = fromLeft ? lg.x - p.w - 2 : lg.x + lg.w + 2;
        p.vx = 0;
        if (p.invulnTimer <= 0) {
          this.damagePlayer(1, fromLeft ? -1 : 1);
          this.addFloatingText(lg.x + lg.w / 2, lg.y + 18, 'LASER BARRIER! HACK TERMINAL', '#fb7185');
        }
      }
    }

    // Sticky wall-cling state with peel grace & kick suppression
    p.onWall = 0;
    if (!p.grounded && p.hurtTimer <= 0 && !p.swingAnchor) {
      const canStick = (dir: -1 | 1) =>
        !(p.wallKickIgnoreTimer > 0 && p.wallKickIgnoreDir === dir);

      if (touchedWall !== 0 && canStick(touchedWall) && (moveDir === touchedWall || prevOnWall === touchedWall)) {
        p.onWall = touchedWall;
        p.wallStickReleaseTimer = 0;
      } else if (moveDir !== 0 && canStick(moveDir as -1 | 1) && this.probeWallAdjacent(moveDir as -1 | 1)) {
        p.onWall = moveDir as -1 | 1;
        p.wallStickReleaseTimer = 0;
      } else if (prevOnWall !== 0 && canStick(prevOnWall) && this.probeWallAdjacent(prevOnWall)) {
        if (moveDir === -prevOnWall) {
          p.wallStickReleaseTimer += dt;
          if (p.wallStickReleaseTimer < 0.085) {
            p.onWall = prevOnWall;
          }
        } else {
          p.onWall = prevOnWall;
          p.wallStickReleaseTimer = 0;
        }
      } else {
        p.wallStickReleaseTimer = 0;
      }
    } else {
      p.wallStickReleaseTimer = 0;
    }

    if (p.onWall !== 0) {
      p.wallCoyoteTimer = 0.13;
      p.wallCoyoteDir = p.onWall;
      if (p.actionTimer <= 0) p.facing = p.onWall;
    }
  }

  private resolveVerticalCollisions() {
    const p = this.player;
    const ts = this.sector.tileSize;
    const prevBottom = p.y + p.h - p.vy * 0.016;
    p.grounded = false;

    const c0 = Math.floor(p.x / ts);
    const c1 = Math.floor((p.x + p.w - 0.01) / ts);
    const r0 = Math.floor(p.y / ts);
    const r1 = Math.floor((p.y + p.h - 0.01) / ts);

    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.tileGrid.get(`${c},${r}`);
        if (!t || !t.solid) continue;
        const ty = r * ts;
        const tx = c * ts;

        if (t.oneWay) {
          if (p.vy >= 0 && p.dropThroughTimer <= 0 && prevBottom <= ty + 10) {
            p.y = ty - p.h;
            p.vy = 0;
            p.grounded = true;
          }
        } else {
          if (p.vy >= 0) {
            p.y = ty - p.h;
            p.vy = 0;
            p.grounded = true;
          } else if (p.vy < 0) {
            // Ceiling corner-slip forgiveness: nudge past <= 9px corner grazing instead of stopping jump
            const leftOverlap = tx + ts - p.x;
            const rightOverlap = p.x + p.w - tx;
            let cornerSlipped = false;
            if (leftOverlap > 0 && leftOverlap <= 9) {
              const nudgedX = tx + ts + 0.5;
              if (this.getOverlappingSolidTiles({ x: nudgedX, y: p.y, w: p.w, h: p.h }).length === 0) {
                p.x = nudgedX;
                cornerSlipped = true;
              }
            } else if (rightOverlap > 0 && rightOverlap <= 9) {
              const nudgedX = tx - p.w - 0.5;
              if (this.getOverlappingSolidTiles({ x: nudgedX, y: p.y, w: p.w, h: p.h }).length === 0) {
                p.x = nudgedX;
                cornerSlipped = true;
              }
            }
            if (!cornerSlipped) {
              p.y = ty + ts;
              p.vy = 0;
            }
          }
        }
      }
    }
  }

  private tryWallCornerMantle(prevOnWall: -1 | 0 | 1, moveDir: number, moveUp: boolean) {
    const p = this.player;
    const ts = this.sector.tileSize;
    const wallDir = p.onWall !== 0 ? p.onWall : prevOnWall;
    if (p.grounded || p.hurtTimer > 0 || p.swingAnchor || wallDir === 0) return;
    if (!moveUp && moveDir !== wallDir) return;
    if (p.vy > 45) return;

    const col =
      wallDir === 1
        ? Math.floor((p.x + p.w + 4) / ts)
        : Math.floor((p.x - 4) / ts);
    if (col <= 0 || col >= this.sector.cols - 1) return;

    const rStart = Math.max(0, Math.floor((p.y + 4) / ts));
    const rEnd = Math.min(this.sector.rows - 1, Math.floor((p.y + p.h + 12) / ts));

    for (let r = rStart; r <= rEnd; r++) {
      const topTile = this.tileGrid.get(`${col},${r}`);
      if (!topTile || !topTile.solid || topTile.oneWay) continue;
      const above = this.tileGrid.get(`${col},${r - 1}`);
      if (above && above.solid) continue;

      const ledgeY = r * ts;
      const feet = p.y + p.h;
      if (feet >= ledgeY - 2 && feet <= ledgeY + 24) {
        const targetX =
          wallDir === 1
            ? col * ts + 6
            : (col + 1) * ts - p.w - 6;
        const targetY = ledgeY - p.h;
        const clampedX = Math.max(ts, Math.min((this.sector.cols - 1) * ts - p.w, targetX));

        if (this.getOverlappingSolidTiles({ x: clampedX, y: targetY, w: p.w, h: p.h }).length === 0) {
          p.x = clampedX;
          p.y = targetY;
          p.vy = 0;
          p.vx = wallDir * 110;
          p.grounded = true;
          p.onWall = 0;
          p.wallCoyoteTimer = 0;
          p.wallStickReleaseTimer = 0;
          p.facing = wallDir;
          this.spawnBurst(p.x + p.w / 2, ledgeY, '#94a3b8', 5);
          break;
        }
      }
    }
  }

  private checkMeleeHits() {
    const p = this.player;
    const reach = p.action === 'ATTACK_3' ? 54 : 42;
    const hitBox: Rect = {
      x: p.facing === 1 ? p.x + p.w * 0.5 : p.x + p.w * 0.5 - reach,
      y: p.y - 4,
      w: reach,
      h: p.h + 8,
    };

    // Allow punching a closed chest to pop it open!
    for (const ch of this.chests) {
      if (ch.state !== 'CLOSED' || p.attackHitIds.has(ch.id)) continue;
      const chBox: Rect = { x: ch.x - 20, y: ch.y - 28, w: 40, h: 28 };
      if (rectsOverlap(hitBox, chBox)) {
        p.attackHitIds.add(ch.id);
        this.openChest(ch);
      }
    }

    // Breakable Crates
    for (const cr of this.crates) {
      if (cr.broken || p.attackHitIds.has(cr.id)) continue;
      if (rectsOverlap(hitBox, cr)) {
        p.attackHitIds.add(cr.id);
        this.breakCrate(cr);
      }
    }

    // Security Terminals
    for (const term of this.terminals) {
      if (term.activated || p.attackHitIds.has(term.id)) continue;
      const tBox: Rect = { x: term.x - 28, y: term.y - 46, w: 56, h: 46 };
      if (rectsOverlap(hitBox, tBox)) {
        p.attackHitIds.add(term.id);
        this.activateTerminal(term);
      }
    }

    // Sonic Speakers / Cathedral Bells
    for (const sp of this.sonicSpeakers) {
      if (sp.cooldown > 0 || p.attackHitIds.has(sp.id)) continue;
      const sBox: Rect = { x: sp.x - 20, y: sp.y - 42, w: 40, h: 42 };
      if (rectsOverlap(hitBox, sBox)) {
        p.attackHitIds.add(sp.id);
        this.triggerSonicSpeaker(sp);
      }
    }

    const coilBonus = this.hasArtifact('KINETIC_COIL') && p.action === 'ATTACK_3' ? 1 : 0;

    // Regular Enemies
    for (const e of this.enemies) {
      if (e.anim === 'DEAD' || p.attackHitIds.has(e.id)) continue;
      if (!rectsOverlap(hitBox, e)) continue;
      p.attackHitIds.add(e.id);

      const isBehind = (p.x + p.w / 2 - (e.x + e.w / 2)) * e.facing < 0;
      const isFromAbove = !p.grounded && p.y + p.h * 0.6 < e.y + e.h * 0.45;
      const isWebbed = e.alertState === 'WEBBED';
      const canStealth = isBehind || isFromAbove || isWebbed;

      const faction = e.faction ?? 'SAMURAI';
      if (
        !canStealth &&
        faction === 'SAMURAI' &&
        (e.archetype === 'GUARD' || e.archetype === 'CAPTAIN') &&
        e.alertState === 'ALERT'
      ) {
        e.shielding = true;
        e.anim = 'SHIELD';
        e.animTime = 0;
        p.vx = -p.facing * 180;
        sound.shieldClang();
        this.spawnBurst(e.x + e.w / 2 + e.facing * 10, e.y + 24, '#facc15', 8);
        this.addFloatingText(e.x + e.w / 2, e.y - 10, 'BLOCKED! USE WEB (X) OR FLANK', '#fbbf24');
        continue;
      }

      const baseDmg = (p.action === 'ATTACK_3' ? 2 : 1) + coilBonus;
      const dmg = canStealth ? baseDmg * this.stealthBonusMultiplier : baseDmg;
      e.hp -= dmg;
      e.hitFlashTimer = 0.16;
      e.vx = p.facing * (canStealth ? 210 : 130);
      if (!isWebbed) {
        e.alertState = 'ALERT';
        e.alertTimer = 5.0;
      }

      this.combo += 1;
      this.comboTimer = 3.0;
      const pts = (canStealth ? 150 : 60) * Math.min(4, this.combo);
      this.score += pts;

      sound.hitEnemy(canStealth);
      this.triggerShake(canStealth ? 5 : 2.5, 0.12);
      this.spawnBurst(e.x + e.w / 2, e.y + e.h * 0.4, canStealth ? '#38bdf8' : '#f87171', 12);

      if (canStealth) {
        this.stealthTakedowns += 1;
        p.webAmmo = Math.min(this.maxWebAmmo, p.webAmmo + 1);
        this.addFloatingText(
          e.x + e.w / 2,
          e.y - 16,
          `AMBUSH x${this.stealthBonusMultiplier}! +${pts}`,
          '#38bdf8'
        );
      } else {
        this.addFloatingText(e.x + e.w / 2, e.y - 14, `+${pts}`, '#f8fafc');
      }

      if (e.hp <= 0) {
        if (isWebbed || e.webTimer > 0) {
          this.spawnWebShatter(e.x + e.w / 2, e.y + e.h / 2, 28);
        }
        e.webTimer = 0;
        e.alertState = 'ALERT';
        e.anim = 'DEAD';
        e.animTime = 0;
        e.deadTimer = 2.0;
        this.score += 120;
        this.addFloatingText(e.x + e.w / 2, e.y - 32, 'DEFEATED +120', '#4ade80');
      } else if (e.alertState !== 'WEBBED') {
        e.anim = 'HURT';
        e.animTime = 0;
      }
      this.emitHud();
    }

    // Security Drones hovering behind swing nodes
    for (const d of this.drones) {
      if (d.destroyed || p.attackHitIds.has(d.id)) continue;
      if (!rectsOverlap(hitBox, d)) continue;
      p.attackHitIds.add(d.id);

      const dmg = (p.action === 'ATTACK_3' ? 2 : 1) + coilBonus + (d.webTimer > 0 ? 1 : 0);
      d.hp -= dmg;
      d.hitFlashTimer = 0.16;
      d.telegraphTimer = 0;
      this.combo += 1;
      this.comboTimer = 3.0;
      sound.hitEnemy(d.webTimer > 0);
      this.triggerShake(3.5, 0.12);
      this.spawnBurst(d.x + d.w / 2, d.y + d.h / 2, '#fb923c', 12);

      if (d.hp <= 0) {
        d.destroyed = true;
        if (d.webTimer > 0) {
          this.spawnWebShatter(d.x + d.w / 2, d.y + d.h / 2, 22);
          d.webTimer = 0;
        }
        p.webAmmo = Math.min(this.maxWebAmmo, p.webAmmo + 1);
        this.score += 180;
        this.spawnBurst(d.x + d.w / 2, d.y + d.h / 2, '#facc15', 18);
        this.addFloatingText(d.x + d.w / 2, d.y - 12, 'DRONE DESTROYED +180', '#fb923c');
      } else {
        this.score += 60;
        this.addFloatingText(d.x + d.w / 2, d.y - 10, `+60`, '#f8fafc');
      }
      this.emitHud();
    }

    // Boss Melee Hit Check
    const b = this.boss;
    if (b && !b.defeated && !p.attackHitIds.has(b.id) && rectsOverlap(hitBox, b)) {
      p.attackHitIds.add(b.id);
      if (!b.active) {
        this.wakeBoss();
      }
      if (b.anim === 'TRANSFORM') {
        this.spawnBurst(b.x + b.w / 2, b.y + b.h * 0.4, '#a855f7', 10);
        return;
      }

      const isBehind = (p.x + p.w / 2 - (b.x + b.w / 2)) * b.facing < 0;
      const isFromAbove = !p.grounded && p.y + p.h * 0.65 < b.y + b.h * 0.45;
      const isWebbed = b.webTimer > 0;
      const isSonicStunned = (b.sonicStunTimer ?? 0) > 0;
      const canCrit = isBehind || isFromAbove || isWebbed || isSonicStunned;

      if (b.shielding && !canCrit) {
        p.vx = -p.facing * 220;
        sound.shieldClang();
        this.spawnBurst(b.x + b.w / 2 + b.facing * 14, b.y + 30, '#facc15', 10);
        this.addFloatingText(b.x + b.w / 2, b.y - 14, 'PARRIED! WEB (X) OR FLANK', '#fbbf24');
        return;
      }

      const baseDmg = (p.action === 'ATTACK_3' ? 2 : 1) + coilBonus + (isSonicStunned ? 1 : 0);
      const dmg = canCrit ? Math.min(5, baseDmg * 2) : baseDmg;
      this.damageBoss(dmg, canCrit);
    }
  }

  private damageBoss(dmg: number, isCrit: boolean) {
    const b = this.boss;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlashTimer = 0.16;
    b.shielding = false;

    this.combo += 1;
    this.comboTimer = 3.2;
    const pts = (isCrit ? 180 : 85) * Math.min(4, this.combo);
    this.score += pts;

    sound.hitEnemy(isCrit);
    this.triggerShake(isCrit ? 6 : 3, 0.14);
    this.spawnBurst(b.x + b.w / 2, b.y + b.h * 0.4, isCrit ? '#38bdf8' : '#f87171', 14);
    this.addFloatingText(
      b.x + b.w / 2,
      b.y - 18,
      isCrit ? `CRIT -${dmg}! +${pts}` : `-${dmg} +${pts}`,
      isCrit ? '#38bdf8' : '#f8fafc'
    );

    // Phase 2 transition at <= 50% HP
    if (b.hp > 0 && b.phase === 1 && b.hp <= Math.ceil(b.maxHp * 0.5)) {
      b.phase = 2;
      sound.bossSpecial();
      this.triggerShake(8, 0.25);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#f43f5e', 26);
      this.addFloatingText(b.x + b.w / 2, b.y - 38, `${b.name} PHASE 2 FURY!`, '#f43f5e');
    }

    if (b.hp <= 0) {
      if (b.webTimer > 0) {
        this.spawnWebShatter(b.x + b.w / 2, b.y + b.h / 2, 34);
        b.webTimer = 0;
      }
      b.defeated = true;
      b.anim = 'DEAD';
      b.animTime = 0;
      b.deadTimer = 3.0;
      b.gazeWarningTimer = 0;
      this.bossesDefeated += 1;
      this.score += 1200;
      sound.bossDefeat();
      this.triggerShake(10, 0.35);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#facc15', 34);
      this.addFloatingText(b.x + b.w / 2, b.y - 34, `${b.name} DEFEATED +1200`, '#4ade80');

      if (!b.lootDropped) {
        b.lootDropped = true;
        this.spawnBossLoot(b);
      }
    } else if (b.anim === 'IDLE' || b.anim === 'IDLE_2' || b.anim === 'WALK') {
      b.anim = 'HURT';
      b.animTime = 0;
    }

    this.emitHud();
  }

  private spawnBossLoot(b: BossEntity) {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h - 20;
    this.collectibles.push({
      id: `${b.id}-artifact-${this.worldTime}`,
      x: cx,
      y: cy - 10,
      vx: 0,
      vy: -280,
      kind: 'ARTIFACT_CARD',
      artifactId: b.rewardArtifact,
      collected: false,
      bobOffset: 0,
      secret: true,
    });
    for (let i = -1; i <= 1; i++) {
      this.collectibles.push({
        id: `${b.id}-money-${i}-${this.worldTime}`,
        x: cx + i * 16,
        y: cy - 8,
        vx: i * 95,
        vy: -220 - Math.abs(i) * 35,
        kind: 'MONEY',
        collected: false,
        bobOffset: i + 1.5,
      });
    }
  }

  private updateProjectiles(dt: number) {
    const ts = this.sector.tileSize;
    const webBonusTime = this.hasArtifact('TITAN_WEAVE') ? 1.4 : 1.0;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      const col = Math.floor(pr.x / ts);
      const row = Math.floor(pr.y / ts);
      const t = this.tileGrid.get(`${col},${row}`);
      if (t && t.solid && !t.oneWay) {
        this.spawnBurst(pr.x, pr.y, '#f8fafc', 7);
        this.projectiles.splice(i, 1);
        continue;
      }

      let hitTarget = false;

      // Active laser barriers intercept web shots
      for (const lg of this.laserGates) {
        if (lg.active && pr.x >= lg.x && pr.x <= lg.x + lg.w && pr.y >= lg.y && pr.y <= lg.y + lg.h) {
          this.spawnBurst(pr.x, pr.y, '#fb7185', 8);
          hitTarget = true;
          break;
        }
      }

      // Breakable crates
      if (!hitTarget) {
        for (const cr of this.crates) {
          if (!cr.broken && pr.x >= cr.x && pr.x <= cr.x + cr.w && pr.y >= cr.y && pr.y <= cr.y + cr.h) {
            this.breakCrate(cr);
            hitTarget = true;
            break;
          }
        }
      }

      // Web-shot can remotely flip Security Terminals & ring Sonic Bells!
      if (!hitTarget) {
        for (const term of this.terminals) {
          if (
            !term.activated &&
            Math.abs(pr.x - term.x) < 28 &&
            pr.y >= term.y - 47 &&
            pr.y <= term.y
          ) {
            this.activateTerminal(term);
            hitTarget = true;
            break;
          }
        }
      }

      if (!hitTarget) {
        for (const sp of this.sonicSpeakers) {
          if (
            sp.cooldown <= 0 &&
            Math.abs(pr.x - sp.x) < 20 &&
            pr.y >= sp.y - 44 &&
            pr.y <= sp.y
          ) {
            this.triggerSonicSpeaker(sp);
            hitTarget = true;
            break;
          }
        }
      }

      if (!hitTarget) {
        for (const e of this.enemies) {
          if (e.anim === 'DEAD') continue;
          if (pr.x >= e.x && pr.x <= e.x + e.w && pr.y >= e.y && pr.y <= e.y + e.h) {
            e.alertState = 'WEBBED';
            e.webTimer = 2.8 * webBonusTime;
            e.shielding = false;
            e.vx = Math.sign(pr.vx) * 60;
            e.anim = 'HURT';
            e.animTime = 0;
            if (this.hasArtifact('TITAN_WEAVE')) {
              e.hp -= 1;
              if (e.hp <= 0) {
                this.spawnWebShatter(e.x + e.w / 2, e.y + e.h / 2, 26);
                e.webTimer = 0;
                e.alertState = 'ALERT';
                e.anim = 'DEAD';
                e.deadTimer = 2.0;
                this.score += 120;
              }
            }
            sound.webBind();
            this.score += 40;
            this.spawnBurst(pr.x, pr.y, '#ffffff', 12);
            this.addFloatingText(e.x + e.w / 2, e.y - 16, 'WEBBED!', '#e2e8f0');
            hitTarget = true;
            this.emitHud();
            break;
          }
        }
      }

      // Web-Bind Security Drones hovering behind swing nodes
      if (!hitTarget) {
        for (const d of this.drones) {
          if (d.destroyed) continue;
          if (pr.x >= d.x && pr.x <= d.x + d.w && pr.y >= d.y && pr.y <= d.y + d.h) {
            d.telegraphTimer = 0;
            d.hitFlashTimer = 0.14;
            if (d.webTimer > 0 || this.hasArtifact('TITAN_WEAVE')) {
              d.hp -= 1;
            }
            d.webTimer = 3.5 * webBonusTime;
            sound.webBind();
            this.spawnBurst(pr.x, pr.y, '#ffffff', 12);
            if (d.hp <= 0) {
              d.destroyed = true;
              this.spawnWebShatter(d.x + d.w / 2, d.y + d.h / 2, 22);
              this.score += 180;
              this.addFloatingText(d.x + d.w / 2, d.y - 12, 'DRONE DISABLED +180', '#38bdf8');
            } else {
              this.score += 60;
              this.addFloatingText(d.x + d.w / 2, d.y - 12, 'DRONE WEBBED!', '#e2e8f0');
            }
            hitTarget = true;
            this.emitHud();
            break;
          }
        }
      }

      // Boss Web-Bind!
      if (!hitTarget && this.boss && !this.boss.defeated) {
        const b = this.boss;
        if (pr.x >= b.x && pr.x <= b.x + b.w && pr.y >= b.y && pr.y <= b.y + b.h) {
          if (!b.active) {
            this.wakeBoss();
          }
          if (b.anim === 'TRANSFORM') {
            this.spawnBurst(pr.x, pr.y, '#a855f7', 10);
            hitTarget = true;
          } else {
            b.webTimer = 1.35 * webBonusTime;
            b.shielding = false;
            b.gazeWarningTimer = 0;
            if (this.hasArtifact('TITAN_WEAVE')) {
              this.damageBoss(1, false);
            }
            sound.webBind();
            this.score += 65;
            this.spawnBurst(pr.x, pr.y, '#ffffff', 14);
            this.addFloatingText(b.x + b.w / 2, b.y - 16, 'BOSS SNARED!', '#e2e8f0');
            hitTarget = true;
            this.emitHud();
          }
        }
      }

      if (hitTarget || pr.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private explodeDroneBomb(ep: EnemyProjectile) {
    sound.bombExplode();
    this.triggerShake(4, 0.16);
    this.spawnBurst(ep.x, ep.y, '#fb923c', 16);
    this.spawnBurst(ep.x, ep.y, '#ef4444', 10);
    this.spawnBurst(ep.x, ep.y, '#facc15', 8);

    const p = this.player;
    if (p.invulnTimer <= 0) {
      const dist = Math.hypot(p.x + p.w / 2 - ep.x, p.y + p.h / 2 - ep.y);
      if (dist <= 32) {
        const knock = p.x + p.w / 2 >= ep.x ? 1 : -1;
        this.damagePlayer(ep.damage, knock);
      }
    }
  }

  private updateEnemyProjectiles(dt: number) {
    const ts = this.sector.tileSize;
    const p = this.player;

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      if (ep.kind === 'DRONE_BOMB') {
        ep.vy += 580 * dt;
      }
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.life -= dt;

      const col = Math.floor(ep.x / ts);
      const row = Math.floor(ep.y / ts);
      const t = this.tileGrid.get(`${col},${row}`);
      if (t && t.solid && !t.oneWay) {
        if (ep.kind === 'DRONE_BOMB') {
          this.explodeDroneBomb(ep);
        } else {
          this.spawnBurst(ep.x, ep.y, ep.kind === 'KUNAI' ? '#cbd5e1' : '#4ade80', 8);
        }
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      const hitBox: Rect = {
        x: ep.x - ep.radius,
        y: ep.y - ep.radius,
        w: ep.radius * 2,
        h: ep.radius * 2,
      };
      if (rectsOverlap(hitBox, p) && p.invulnTimer <= 0) {
        if (ep.kind === 'DRONE_BOMB') {
          this.explodeDroneBomb(ep);
        } else {
          this.damagePlayer(ep.damage, Math.sign(ep.vx) || -p.facing);
          if (ep.kind === 'VENOM_ORB' || ep.kind === 'EMERALD_ORB' || ep.kind === 'SYMBIOTE_GLOB') {
            p.slowTimer = 1.4;
            this.addFloatingText(
              p.x + 14,
              p.y - 30,
              ep.kind === 'SYMBIOTE_GLOB' ? 'SYMBIOTE SNARED!' : 'VENOM SLOWED!',
              ep.kind === 'SYMBIOTE_GLOB' ? '#c084fc' : '#4ade80'
            );
          }
        }
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (ep.life <= 0) {
        if (ep.kind === 'DRONE_BOMB') {
          this.explodeDroneBomb(ep);
        }
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private updateDrones(dt: number) {
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;

    for (const d of this.drones) {
      if (d.destroyed) continue;
      d.animTime += dt;
      if (d.hitFlashTimer > 0) d.hitFlashTimer = Math.max(0, d.hitFlashTimer - dt);
      if (d.bombCooldown > 0) d.bombCooldown = Math.max(0, d.bombCooldown - dt);

      if (d.webTimer > 0) {
        d.webTimer -= dt;
        d.telegraphTimer = 0;
        if (d.webTimer <= 0) {
          d.webTimer = 0;
          this.spawnWebShatter(d.x + d.w / 2, d.y + d.h / 2, 12);
        }
        continue;
      }

      // Hover patrol around the swing anchor node
      let cx = d.x + d.w / 2 + d.vx * dt;
      if (cx > d.homeX + 38) {
        cx = d.homeX + 38;
        d.vx = -Math.abs(d.vx);
      } else if (cx < d.homeX - 38) {
        cx = d.homeX - 38;
        d.vx = Math.abs(d.vx);
      }
      d.facing = d.vx >= 0 ? 1 : -1;
      d.x = cx - d.w / 2;
      d.y = d.homeY - d.h / 2 + Math.sin(d.animTime * 3.2) * 4;

      const dcx = d.x + d.w / 2;
      const dcy = d.y + d.h / 2;
      const inLaneBelow = Math.abs(px - dcx) < 76 && py > dcy + 16 && py < dcy + 440;

      if (d.telegraphTimer > 0) {
        d.telegraphTimer -= dt;
        if (d.telegraphTimer <= 0) {
          d.telegraphTimer = 0;
          d.bombCooldown = this.sector.id >= 4 ? 2.1 : 2.6;
          const leadVx = Math.max(-45, Math.min(45, (px - dcx) * 0.35));
          this.enemyProjectiles.push({
            id: `dbomb-${this.worldTime}-${Math.random()}`,
            x: dcx,
            y: d.y + d.h + 2,
            vx: leadVx,
            vy: 35,
            life: 2.8,
            kind: 'DRONE_BOMB',
            damage: 1,
            radius: 8,
          });
          sound.bombDrop();
          this.spawnBurst(dcx, d.y + d.h + 2, '#fb923c', 6);
        }
      } else if (inLaneBelow && d.bombCooldown <= 0) {
        d.telegraphTimer = 0.42;
      }
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;

    for (const e of this.enemies) {
      e.animTime += dt;
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      if (e.anim === 'DEAD') {
        e.vx = 0;
        if (e.deadTimer > 0) e.deadTimer -= dt;
        continue;
      }

      if (e.alertState === 'WEBBED') {
        e.webTimer -= dt;
        e.vx *= Math.pow(0.05, dt);
        e.x += e.vx * dt;
        if (e.webTimer <= 0) {
          e.webTimer = 0;
          e.alertState = 'ALERT';
          e.alertTimer = 4.0;
          e.anim = 'IDLE';
          this.spawnWebShatter(e.x + e.w / 2, e.y + e.h / 2, 12);
        }
        continue;
      }

      if (e.anim === 'HURT' && e.animTime < 0.25) {
        e.x += e.vx * dt;
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
        continue;
      }

      if (e.anim === 'SHIELD' && e.animTime < 0.35) {
        continue;
      } else {
        e.shielding = false;
      }

      const ex = e.x + e.w / 2;
      const ey = e.y + e.h / 2;
      const dx = px - ex;
      const dy = py - ey;
      const dist = Math.hypot(dx, dy);

      const inFront = Math.sign(dx) === e.facing || dist < 60;
      const seesPlayer = inFront && dist < e.sightRange && Math.abs(dy) < 95;

      if (seesPlayer) {
        e.alertState = 'ALERT';
        e.alertTimer = 4.2;
      } else if (e.alertState === 'ALERT') {
        e.alertTimer -= dt;
        if (e.alertTimer <= 0) e.alertState = 'PATROL';
      }

      if (e.anim === 'ATTACK_1' || e.anim === 'ATTACK_2' || e.anim === 'ATTACK_3') {
        if (e.animTime > 0.16 && e.animTime < 0.28 && e.attackPhase === 0) {
          e.attackPhase = 1;
          const strikeBox: Rect = {
            x: e.facing === 1 ? e.x + e.w * 0.4 : e.x + e.w * 0.6 - 46,
            y: e.y + 4,
            w: 46,
            h: e.h - 6,
          };
          if (rectsOverlap(strikeBox, p) && p.invulnTimer <= 0) {
            this.damagePlayer(1, e.facing);
          }
        }
        if (e.animTime >= 0.44) {
          e.anim = 'IDLE';
          e.animTime = 0;
          e.attackPhase = 0;
        }
        continue;
      }

      if (e.alertState === 'ALERT') {
        e.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) <= 44 && Math.abs(dy) < 62 && e.attackCooldown <= 0) {
          const faction = e.faction ?? 'SAMURAI';
          const atkPick =
            faction === 'PUNK'
              ? Math.random() < 0.45
                ? 'ATTACK_3'
                : 'ATTACK_1'
              : faction === 'BIKER'
              ? Math.random() < 0.5
                ? 'ATTACK_3'
                : 'ATTACK_2'
              : e.archetype === 'CAPTAIN'
              ? 'ATTACK_3'
              : e.archetype === 'GUARD'
              ? 'ATTACK_2'
              : 'ATTACK_1';
          e.anim = atkPick;
          e.animTime = 0;
          e.attackPhase = 0;
          e.attackCooldown =
            faction === 'PUNK' ? 0.85 : e.archetype === 'CAPTAIN' ? 0.85 : 1.15;
          e.vx = 0;
        } else if (Math.abs(dx) > 36) {
          const faction = e.faction ?? 'SAMURAI';
          const chaseSpeed =
            faction === 'PUNK'
              ? e.archetype === 'CAPTAIN'
                ? 166
                : 146
              : faction === 'BIKER'
              ? e.archetype === 'CAPTAIN'
                ? 142
                : 124
              : e.archetype === 'CAPTAIN'
              ? 148
              : 118;
          e.vx = e.facing * chaseSpeed;
          e.x += e.vx * dt;
          if (e.x < e.patrolMinX) {
            e.x = e.patrolMinX;
            e.vx = 0;
            e.anim = 'IDLE';
          } else if (e.x > e.patrolMaxX) {
            e.x = e.patrolMaxX;
            e.vx = 0;
            e.anim = 'IDLE';
          } else {
            e.anim = 'RUN';
          }
        } else {
          e.vx = 0;
          e.anim = 'IDLE';
        }
      } else {
        const patrolSpeed = 58;
        e.vx = e.facing * patrolSpeed;
        e.x += e.vx * dt;
        e.anim = 'WALK';
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.facing = -1;
        }
      }
    }
  }

  private wakeBoss() {
    const b = this.boss;
    if (!b || b.active) return;
    b.active = true;
    const dx = this.player.x + this.player.w / 2 - (b.x + b.w / 2);
    b.facing = dx >= 0 ? 1 : -1;

    if (b.kind === 'VENOM_BOSS' && !b.transformed) {
      b.anim = 'TRANSFORM';
      b.animTime = 0;
      b.stateTimer = 2.1;
      sound.venomTransform();
      this.triggerShake(7, 0.55);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#a855f7', 22);
      if (!this.faceoffSeen) this.startFaceoffDialogue();
    } else {
      sound.bossWake();
      this.triggerShake(5, 0.22);
      this.addFloatingText(
        b.x + b.w / 2,
        b.y - 24,
        `${b.name}: ${b.title.toUpperCase()}`,
        '#f43f5e'
      );
    }
    this.emitHud();
  }

  private startFaceoffDialogue() {
    if (this.faceoffDialogue || this.faceoffSeen) return;
    this.faceoffDialogue = {
      id: 'venom-faceoff',
      title: 'BELL TOWER STANDOFF',
      subtitle: 'Spider-Man and Venom come face to face',
      lines: VENOM_FACEOFF_LINES,
      index: 0,
    };
    this.justPressed.clear();
    this.emitHud();
  }

  public advanceDialogue() {
    if (!this.faceoffDialogue || this.gameState !== 'PLAYING') return;
    const lastIndex = this.faceoffDialogue.lines.length - 1;
    if (this.faceoffDialogue.index < lastIndex) {
      this.faceoffDialogue = {
        ...this.faceoffDialogue,
        index: this.faceoffDialogue.index + 1,
      };
    } else {
      this.faceoffDialogue = null;
      this.faceoffSeen = true;
      sound.bossWake();
      this.triggerShake(4, 0.2);
      this.addFloatingText(
        this.boss.x + this.boss.w / 2,
        this.boss.y - 26,
        'VENOM: WE ARE LEGION!',
        '#f43f5e'
      );
    }
    this.justPressed.clear();
    this.emitHud();
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b) return;
    b.animTime += dt;
    if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
    if (b.actionCooldown > 0) b.actionCooldown = Math.max(0, b.actionCooldown - dt);
    if (b.specialCooldown > 0) b.specialCooldown = Math.max(0, b.specialCooldown - dt);
    if (b.sonicStunTimer && b.sonicStunTimer > 0) {
      b.sonicStunTimer = Math.max(0, b.sonicStunTimer - dt);
    }

    if (b.defeated) {
      b.vx = 0;
      if (b.deadTimer > 0) b.deadTimer -= dt;
      return;
    }

    const p = this.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;
    const bx = b.x + b.w / 2;
    const by = b.y + b.h / 2;
    const dx = px - bx;
    const dy = py - by;

    // Wake boss when Spider-Man enters the Arena
    if (!b.active) {
      if (px >= b.triggerX) {
        this.wakeBoss();
      } else {
        b.anim = 'IDLE';
        return;
      }
    }

    // Venom Full Eddie Brock -> Symbiote Transformation Intro
    if (b.anim === 'TRANSFORM') {
      b.vx = 0;
      if (Math.random() < 0.45) {
        this.particles.push({
          x: bx + (Math.random() - 0.5) * 44,
          y: b.y + Math.random() * b.h,
          vx: (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 80,
          life: 0.35,
          maxLife: 0.35,
          color: Math.random() < 0.5 ? '#c084fc' : '#0f172a',
          size: 4,
        });
      }
      if (b.animTime >= 2.1) {
        b.transformed = true;
        b.anim = 'IDLE';
        b.animTime = 0;
        b.actionCooldown = 0.55;
        this.triggerShake(8, 0.25);
        this.spawnBurst(bx, by, '#c084fc', 28);
        this.emitHud();
      }
      return;
    }

    // Sonic Bell / Speaker Resonance Stun
    if (b.sonicStunTimer && b.sonicStunTimer > 0) {
      b.vx = 0;
      b.anim = 'HURT';
      if (b.sonicStunTimer <= 0.05) {
        b.anim = 'IDLE';
      }
      return;
    }

    // Webbed snare slows/staggers boss briefly
    if (b.webTimer > 0) {
      b.webTimer -= dt;
      b.vx = 0;
      b.anim = 'HURT';
      if (b.webTimer <= 0) {
        b.webTimer = 0;
        b.anim = 'IDLE';
        this.spawnWebShatter(bx, by, 14);
      }
      return;
    }

    // Hurt stagger
    if (b.anim === 'HURT' && b.animTime < 0.22) {
      return;
    }

    // Shield stance (Shinobi Boss)
    if (b.anim === 'SHIELD') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.shielding = false;
        b.anim = 'IDLE';
        b.animTime = 0;
      }
      return;
    }

    // Venom Symbiote Tendril Barrage (SPECIAL)
    if (b.kind === 'VENOM_BOSS' && b.anim === 'SPECIAL') {
      b.vx = 0;
      if (b.animTime >= 0.44 && !b.attackHitDone) {
        b.attackHitDone = true;
        sound.bossSpecial();
        this.triggerShake(7, 0.24);

        const whipReach = 108;
        const whipBox: Rect = {
          x: b.facing === 1 ? b.x + b.w * 0.35 : b.x + b.w * 0.65 - whipReach,
          y: b.y - 6,
          w: whipReach,
          h: b.h + 12,
        };
        if (rectsOverlap(whipBox, p) && p.invulnTimer <= 0) {
          this.damagePlayer(1, b.facing);
        }

        const angles = b.phase === 2 ? [-0.32, -0.14, 0.02, 0.16] : [-0.24, -0.06, 0.12];
        for (const ang of angles) {
          const spd = b.phase === 2 ? 345 : 290;
          this.enemyProjectiles.push({
            id: `symbiote-glob-${this.worldTime}-${ang}`,
            x: bx + b.facing * 26,
            y: b.y + 30,
            vx: b.facing * Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 20,
            life: 2.2,
            kind: 'SYMBIOTE_GLOB',
            damage: 1,
            radius: 10,
          });
        }
      }
      if (b.animTime >= 0.95) {
        b.anim = b.phase === 2 ? 'IDLE_2' : 'IDLE';
        b.animTime = 0;
        b.actionCooldown = b.phase === 2 ? 0.55 : 0.85;
      }
      return;
    }

    // Gorgon Gaze Special
    if (b.anim === 'SPECIAL') {
      b.vx = 0;
      if (b.gazeWarningTimer > 0) {
        b.gazeWarningTimer -= dt;
        if (b.gazeWarningTimer <= 0 && !b.attackHitDone) {
          b.attackHitDone = true;
          sound.bossSpecial();
          this.triggerShake(6, 0.22);
          const angles = b.phase === 2 ? [-0.26, -0.1, 0.04, 0.18] : [-0.2, -0.05, 0.12];
          for (const ang of angles) {
            const spd = b.phase === 2 ? 320 : 270;
            this.enemyProjectiles.push({
              id: `gorgon-orb-${this.worldTime}-${ang}`,
              x: bx + b.facing * 24,
              y: b.y + 26,
              vx: b.facing * Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 15,
              life: 2.3,
              kind: b.phase === 2 ? 'EMERALD_ORB' : 'VENOM_ORB',
              damage: 1,
              radius: 10,
            });
          }

          const inGazeRange =
            Math.sign(dx) === b.facing && Math.abs(dx) < 300 && Math.abs(dy) < 75;
          const lookingAtMedusa = p.facing !== b.facing;
          if (inGazeRange && lookingAtMedusa && p.invulnTimer <= 0) {
            p.slowTimer = 2.0;
            this.damagePlayer(1, b.facing);
            this.addFloatingText(px, p.y - 26, 'PETRIFYING GAZE!', '#4ade80');
          }
        }
      }
      if (b.animTime >= 0.95) {
        b.anim = 'IDLE_2';
        b.animTime = 0;
        b.actionCooldown = b.phase === 2 ? 0.65 : 0.95;
      }
      return;
    }

    // Shinobi / Venom Boss Aerial Leap
    if (b.anim === 'JUMP') {
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
      if (b.y >= b.groundY) {
        b.y = b.groundY;
        b.vy = 0;
        b.vx = 0;
        b.grounded = true;
        b.anim = 'ATTACK_3';
        b.animTime = 0;
        b.attackHitDone = false;
        this.spawnBurst(bx, b.groundY + b.h, b.kind === 'VENOM_BOSS' ? '#c084fc' : '#94a3b8', 12);
      }
      return;
    }

    // Active Boss Melee Attack
    if (b.anim === 'ATTACK_1' || b.anim === 'ATTACK_2' || b.anim === 'ATTACK_3') {
      const dur =
        b.kind === 'GORGON_BOSS'
          ? 0.62
          : b.kind === 'VENOM_BOSS'
          ? b.anim === 'ATTACK_1'
            ? 0.36
            : 0.6
          : 0.46;
      const hitStart =
        b.kind === 'GORGON_BOSS'
          ? 0.24
          : b.kind === 'VENOM_BOSS'
          ? b.anim === 'ATTACK_1'
            ? 0.14
            : 0.24
          : 0.16;

      if (b.animTime < hitStart + 0.08) {
        const lungeSpd = b.kind === 'VENOM_BOSS' ? 145 : 120;
        b.x += b.facing * (b.phase === 2 ? lungeSpd : lungeSpd * 0.72) * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
      }

      if (b.animTime >= hitStart && !b.attackHitDone) {
        b.attackHitDone = true;
        const reach =
          b.kind === 'VENOM_BOSS'
            ? b.anim === 'ATTACK_3'
              ? 92
              : b.anim === 'ATTACK_2'
              ? 76
              : 64
            : b.anim === 'ATTACK_2' || b.anim === 'ATTACK_3'
            ? 72
            : 56;
        const strikeBox: Rect = {
          x: b.facing === 1 ? b.x + b.w * 0.4 : b.x + b.w * 0.6 - reach,
          y: b.y + 6,
          w: reach,
          h: b.h - 8,
        };
        if (rectsOverlap(strikeBox, p) && p.invulnTimer <= 0) {
          this.damagePlayer(1, b.facing);
        }
      }

      if (b.animTime >= dur) {
        b.anim =
          (b.kind === 'GORGON_BOSS' || b.kind === 'VENOM_BOSS') && b.phase === 2
            ? 'IDLE_2'
            : 'IDLE';
        b.animTime = 0;
        b.actionCooldown = b.phase === 2 ? 0.5 : 0.82;
      }
      return;
    }

    // Boss Decision Making
    b.facing = dx >= 0 ? 1 : -1;
    const absDx = Math.abs(dx);
    const speed =
      (b.kind === 'VENOM_BOSS' ? 180 : b.kind === 'SHINOBI_BOSS' ? 165 : 132) *
      (b.phase === 2 ? 1.25 : 1.0);

    // Venom Special (Symbiote Leap or Tendril Maw Whip + Symbiote Glob Barrage)
    if (b.kind === 'VENOM_BOSS' && b.specialCooldown <= 0) {
      b.specialCooldown = b.phase === 2 ? 3.8 : 5.2;
      if (dy < -75 || (absDx > 205 && Math.random() < 0.5)) {
        b.anim = 'JUMP';
        b.animTime = 0;
        b.grounded = false;
        b.vy = -590;
        b.vx = Math.max(-320, Math.min(320, dx * 1.5));
        sound.jump();
        this.addFloatingText(bx, b.y - 20, 'VENOM POUNCE!', '#c084fc');
        return;
      } else {
        b.anim = 'SPECIAL';
        b.animTime = 0;
        b.attackHitDone = false;
        this.addFloatingText(bx, b.y - 22, 'SYMBIOTE TENDRILS!', '#c084fc');
        return;
      }
    }

    // Gorgon Special (Petrifying Gaze + Venom Orbs)
    if (b.kind === 'GORGON_BOSS' && b.specialCooldown <= 0 && absDx > 65) {
      b.anim = 'SPECIAL';
      b.animTime = 0;
      b.attackHitDone = false;
      b.gazeWarningTimer = 0.55;
      b.specialCooldown = b.phase === 2 ? 4.2 : 5.6;
      this.addFloatingText(bx, b.y - 22, 'GAZE CHARGING — TURN OR SWING!', '#4ade80');
      return;
    }

    // Shinobi Special (Kunai Volley or Acrobatic Leap)
    if (b.kind === 'SHINOBI_BOSS' && b.specialCooldown <= 0) {
      b.specialCooldown = b.phase === 2 ? 3.5 : 4.8;
      if (dy < -80 || (absDx > 160 && Math.random() < 0.55)) {
        b.anim = 'JUMP';
        b.animTime = 0;
        b.grounded = false;
        b.vy = -540;
        b.vx = Math.max(-280, Math.min(280, dx * 1.45));
        sound.jump();
        return;
      } else {
        sound.bossSpecial();
        const fan = b.phase === 2 ? [-0.22, 0, 0.22] : [-0.14, 0.14];
        for (const a of fan) {
          const spd = 390;
          this.enemyProjectiles.push({
            id: `kunai-${this.worldTime}-${a}`,
            x: bx + b.facing * 20,
            y: b.y + 34,
            vx: b.facing * Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 1.5,
            kind: 'KUNAI',
            damage: 1,
            radius: 7,
          });
        }
        b.anim = 'ATTACK_1';
        b.animTime = 0;
        b.attackHitDone = true;
        return;
      }
    }

    // Close Melee Range
    const meleeReach = b.kind === 'VENOM_BOSS' ? 78 : 64;
    if (absDx <= meleeReach && Math.abs(dy) < 82 && b.actionCooldown <= 0) {
      if (b.kind === 'SHINOBI_BOSS' && Math.random() < 0.22) {
        b.anim = 'SHIELD';
        b.animTime = 0;
        b.stateTimer = 0.85;
        b.shielding = true;
        b.actionCooldown = 0.6;
        return;
      }
      const roll = Math.random();
      b.anim = roll < 0.35 ? 'ATTACK_1' : roll < 0.7 ? 'ATTACK_2' : 'ATTACK_3';
      b.animTime = 0;
      b.attackHitDone = false;
      b.vx = 0;
      return;
    }

    // Pursue player across arena
    if (absDx > 52) {
      b.vx = b.facing * speed;
      b.x += b.vx * dt;
      if (b.x <= b.arenaMinX) {
        b.x = b.arenaMinX;
        b.vx = 0;
        b.anim = 'IDLE';
      } else if (b.x >= b.arenaMaxX - b.w) {
        b.x = b.arenaMaxX - b.w;
        b.vx = 0;
        b.anim = 'IDLE';
      } else {
        b.anim = b.phase === 2 || absDx > 140 ? 'RUN' : 'WALK';
      }
    } else {
      b.vx = 0;
      b.anim =
        (b.kind === 'GORGON_BOSS' || b.kind === 'VENOM_BOSS') && b.phase === 2 ? 'IDLE_2' : 'IDLE';
    }
  }

  private damagePlayer(amount: number, knockDir: number) {
    const p = this.player;
    const awayDir = (knockDir <= 0 ? 1 : -1) as -1 | 1;

    if (this.aegisShield) {
      this.aegisShield = false;
      p.invulnTimer = 1.0;
      p.actionTimer = 0;
      p.restTimer = 0;
      p.swingAnchor = null;
      p.onWall = 0;
      p.wallStickReleaseTimer = 0;
      p.wallCoyoteTimer = 0;
      p.wallKickIgnoreTimer = 0.22;
      p.wallKickIgnoreDir = awayDir;
      p.attackHitIds.clear();
      p.vx = knockDir * 160;
      p.vy = -180;
      p.action = p.grounded ? 'IDLE' : 'FALL';
      sound.shieldClang();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#38bdf8', 18);
      this.addFloatingText(p.x + 14, p.y - 18, 'AEGIS WARD BLOCKED HIT!', '#38bdf8');
      this.emitHud();
      return;
    }

    p.hp = Math.max(0, p.hp - amount);
    p.invulnTimer = 1.15;
    p.hurtTimer = 0.28;
    p.actionTimer = 0;
    p.restTimer = 0;
    p.swingAnchor = null;
    p.onWall = 0;
    p.wallStickReleaseTimer = 0;
    p.wallCoyoteTimer = 0;
    p.wallKickIgnoreTimer = 0.22;
    p.wallKickIgnoreDir = awayDir;
    p.attackHitIds.clear();
    p.stuckStateTimer = 0;
    p.vx = knockDir * 220;
    p.vy = -240;
    if (p.hp > 0) {
      p.action = 'HURT';
    }
    this.combo = 0;

    sound.hurt();
    this.triggerShake(7, 0.22);
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 14);
    this.addFloatingText(p.x + 14, p.y - 16, `-${amount} HP`, '#ef4444');

    if (p.hp <= 0) {
      this.gameState = 'GAME_OVER';
      this.failReason =
        this.boss && this.boss.active && !this.boss.defeated
          ? `Defeated by ${this.boss.name}, ${this.boss.title}`
          : 'Overwhelmed by Oscorp Security';
      sound.setBgmState('ENDED');
      sound.gameOver();
    }
    this.emitHud();
  }

  private openChest(ch: ChestEntity) {
    if (ch.state !== 'CLOSED') return;
    ch.state = 'OPENING';
    ch.animTime = 0;
    sound.openChest();
    this.score += 100;
    this.spawnBurst(ch.x, ch.y - 14, '#facc15', 14);

    if (ch.reward === 'ARTIFACT_CARD' && ch.artifactId) {
      this.collectibles.push({
        id: `${ch.id}-card`,
        x: ch.x,
        y: ch.y - 20,
        vx: 0,
        vy: -240,
        kind: 'ARTIFACT_CARD',
        artifactId: ch.artifactId,
        collected: false,
        bobOffset: 0,
        secret: true,
      });
      this.collectibles.push({
        id: `${ch.id}-cash`,
        x: ch.x + 10,
        y: ch.y - 16,
        vx: 75,
        vy: -195,
        kind: 'MONEY',
        collected: false,
        bobOffset: 1.2,
      });
    } else if (ch.reward === 'MONEY_STASH') {
      for (let i = -1; i <= 1; i++) {
        this.collectibles.push({
          id: `${ch.id}-cash-${i}`,
          x: ch.x + i * 8,
          y: ch.y - 16,
          vx: i * 80,
          vy: -200 - Math.abs(i) * 25,
          kind: 'MONEY',
          collected: false,
          bobOffset: i + 1,
        });
      }
      this.collectibles.push({
        id: `${ch.id}-crystal`,
        x: ch.x,
        y: ch.y - 22,
        vx: 0,
        vy: -255,
        kind: 'EMERALD_CRYSTAL',
        collected: false,
        bobOffset: 0.4,
        secret: true,
      });
    } else {
      this.collectibles.push({
        id: `${ch.id}-med`,
        x: ch.x - 8,
        y: ch.y - 16,
        vx: -70,
        vy: -210,
        kind: 'MED_KIT',
        collected: false,
        bobOffset: 0.3,
      });
      this.collectibles.push({
        id: `${ch.id}-web`,
        x: ch.x + 8,
        y: ch.y - 16,
        vx: 70,
        vy: -210,
        kind: 'WEB_CANISTER',
        collected: false,
        bobOffset: 1.1,
      });
    }
    this.emitHud();
  }

  private updateChests(dt: number) {
    for (const ch of this.chests) {
      if (ch.state === 'OPENING') {
        ch.animTime += dt;
        if (ch.animTime >= 0.45) {
          ch.state = 'OPENED';
        }
      }
    }
  }

  private updateInteractiveObjects(dt: number) {
    const p = this.player;

    // Steam Launch Vents
    for (const v of this.vents) {
      if (v.cooldown > 0) {
        v.cooldown = Math.max(0, v.cooldown - dt);
      } else {
        const ventBox: Rect = { x: v.x - v.w / 2, y: v.y - 16, w: v.w, h: 20 };
        if (rectsOverlap(p, ventBox) && p.vy >= -80) {
          v.cooldown = 0.55;
          p.vy = v.powerY;
          if (v.powerX) p.vx = v.powerX;
          p.grounded = false;
          p.swingAnchor = null;
          p.action = 'JUMP';
          sound.launchVent();
          this.spawnBurst(v.x, v.y - 6, '#e0f2fe', 16);
          this.addFloatingText(v.x, v.y - 26, 'STEAM BOOST!', '#bae6fd');
        }
      }
    }

    // Sonic Speakers / Cathedral Bells cooldowns
    for (const sp of this.sonicSpeakers) {
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
      if (sp.pulseTimer > 0) sp.pulseTimer = Math.max(0, sp.pulseTimer - dt);
    }
  }

  private breakCrate(cr: BreakableCrate) {
    if (cr.broken) return;
    cr.broken = true;
    sound.crateBreak();
    this.score += 50;
    const cx = cr.x + cr.w / 2;
    const cy = cr.y + cr.h / 2;
    this.spawnBurst(cx, cy, '#d97706', 16);
    this.addFloatingText(cx, cr.y - 10, 'CRATE +50', '#fbbf24');
    this.collectibles.push({
      id: `${cr.id}-drop-${this.worldTime}`,
      x: cx,
      y: cy - 4,
      vx: (Math.random() - 0.5) * 70,
      vy: -220,
      kind: cr.reward,
      collected: false,
      bobOffset: Math.random() * 2,
    });
    this.emitHud();
  }

  private activateTerminal(term: SecurityTerminal) {
    if (term.activated) return;
    term.activated = true;
    sound.terminalHack();
    this.score += 150;
    this.crtOverlay = {
      label: term.label,
      elapsed: 0,
      duration: 2.35,
      granted: false,
    };
    this.spawnBurst(term.x, term.y - 22, '#22d3ee', 18);
    this.addFloatingText(term.x, term.y - 52, 'LASER GRID OVERRIDE +150', '#22d3ee');
    for (const lg of this.laserGates) {
      if (lg.id === term.gateId) {
        lg.active = false;
        this.spawnBurst(lg.x + lg.w / 2, lg.y + lg.h / 2, '#22d3ee', 20);
      }
    }
    this.emitHud();
  }

  private triggerSonicSpeaker(sp: SonicSpeaker) {
    if (sp.cooldown > 0) return;
    sp.cooldown = 7.5;
    sp.pulseTimer = 0.65;
    sound.sonicBell();
    this.triggerShake(7, 0.26);
    this.spawnBurst(sp.x, sp.y - 24, '#38bdf8', 24);
    this.addFloatingText(sp.x, sp.y - 46, 'SONIC RESONANCE!', '#38bdf8');

    for (const e of this.enemies) {
      if (e.anim === 'DEAD') continue;
      if (Math.hypot(e.x + e.w / 2 - sp.x, e.y + e.h / 2 - sp.y) < 260) {
        e.alertState = 'WEBBED';
        e.webTimer = 2.6;
        e.shielding = false;
        e.hp -= 1;
        e.hitFlashTimer = 0.2;
        if (e.hp <= 0) {
          this.spawnWebShatter(e.x + e.w / 2, e.y + e.h / 2, 24);
          e.webTimer = 0;
          e.alertState = 'ALERT';
          e.anim = 'DEAD';
          e.deadTimer = 2.0;
          this.score += 120;
        } else {
          e.anim = 'HURT';
        }
      }
    }

    const b = this.boss;
    if (b && b.active && !b.defeated && b.anim !== 'TRANSFORM') {
      const dist = Math.hypot(b.x + b.w / 2 - sp.x, b.y + b.h / 2 - sp.y);
      if (dist < 360) {
        const isVenom = b.kind === 'VENOM_BOSS';
        b.sonicStunTimer = isVenom ? 3.2 : 2.0;
        b.shielding = false;
        b.gazeWarningTimer = 0;
        b.anim = 'HURT';
        b.animTime = 0;
        this.damageBoss(isVenom ? 3 : 1, true);
        if (isVenom) {
          this.addFloatingText(
            b.x + b.w / 2,
            b.y - 38,
            'SONIC WEAKNESS! SYMBIOTE STUNNED!',
            '#38bdf8'
          );
        }
      }
    }
    this.emitHud();
  }

  private updateCollectiblesAndBenches(dt: number) {
    const p = this.player;
    const ts = this.sector.tileSize;

    for (const c of this.collectibles) {
      if (c.collected) continue;

      // Dynamic popped loot from chests / bosses settles onto ground
      if (c.vy !== undefined && !c.grounded) {
        c.vy += 680 * dt;
        c.x += (c.vx ?? 0) * dt;
        c.y += c.vy * dt;

        const col = Math.floor(c.x / ts);
        const row = Math.floor((c.y + 10) / ts);
        const t = this.tileGrid.get(`${col},${row}`);
        if (t && t.solid && c.vy > 0) {
          c.y = row * ts - 14;
          c.vx = 0;
          c.vy = 0;
          c.grounded = true;
        }
      }

      const box: Rect = { x: c.x - 15, y: c.y - 15, w: 30, h: 30 };
      if (rectsOverlap(p, box)) {
        c.collected = true;
        if (c.kind === 'DATA_CORE') {
          sound.collectCore();
          this.score += 300;
          this.addFloatingText(c.x, c.y - 16, 'DATA CORE +300', '#38bdf8');
          this.spawnBurst(c.x, c.y, '#38bdf8', 16);
        } else if (c.kind === 'SPIDER_EMBLEM') {
          sound.collectEmblem();
          this.score += 500;
          this.addFloatingText(c.x, c.y - 16, 'SECRET EMBLEM +500', '#facc15');
          this.spawnBurst(c.x, c.y, '#facc15', 18);
        } else if (c.kind === 'ARTIFACT_CARD' && c.artifactId) {
          this.grantArtifact(c.artifactId, c.x, c.y);
        } else if (c.kind === 'MONEY') {
          sound.collectMoney();
          this.score += 200;
          this.addFloatingText(c.x, c.y - 14, '+$200 STASH', '#4ade80');
          this.spawnBurst(c.x, c.y, '#4ade80', 10);
        } else if (c.kind === 'EMERALD_CRYSTAL') {
          sound.collectEmblem();
          this.score += 400;
          p.webAmmo = Math.min(this.maxWebAmmo, p.webAmmo + 2);
          this.addFloatingText(c.x, c.y - 16, 'EMERALD RELIC +400 & +2 WEB', '#10b981');
          this.spawnBurst(c.x, c.y, '#10b981', 16);
        } else if (c.kind === 'WEB_CANISTER') {
          sound.collectEmblem();
          p.webAmmo = this.maxWebAmmo;
          this.score += 100;
          this.addFloatingText(c.x, c.y - 14, 'WEB FLUID FULL', '#e2e8f0');
          this.spawnBurst(c.x, c.y, '#f8fafc', 12);
        } else if (c.kind === 'MED_KIT') {
          sound.heal();
          p.hp = Math.min(this.maxHp, p.hp + 2);
          this.score += 100;
          this.addFloatingText(c.x, c.y - 14, '+2 HP MED-KIT', '#4ade80');
          this.spawnBurst(c.x, c.y, '#4ade80', 14);
        }
        this.emitHud();
      }
    }
  }

  private findNearbyChest(): ChestEntity | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;
    for (const ch of this.chests) {
      if (ch.state === 'CLOSED' && Math.abs(px - ch.x) < 46 && Math.abs(py - ch.y) < 34) {
        return ch;
      }
    }
    return null;
  }

  private findNearbyBench(): BenchSpot | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;
    for (const b of this.benches) {
      if (Math.abs(px - b.x) < 44 && Math.abs(py - b.y) < 28) {
        return b;
      }
    }
    return null;
  }

  private findNearbyFountain(): FountainSpot | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;
    for (const f of this.fountains) {
      if (Math.abs(px - f.x) < 52 && Math.abs(py - f.y) < 34) {
        return f;
      }
    }
    return null;
  }

  private findNearbyTerminal(): SecurityTerminal | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;
    for (const t of this.terminals) {
      if (!t.activated && Math.abs(px - t.x) < 42 && Math.abs(py - t.y) < 36) {
        return t;
      }
    }
    return null;
  }

  private findNearbySonicSpeaker(): SonicSpeaker | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;
    for (const sp of this.sonicSpeakers) {
      if (Math.abs(px - sp.x) < 46 && Math.abs(py - sp.y) < 40) {
        return sp;
      }
    }
    return null;
  }

  private updateParticlesAndText(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private updateCamera(dt: number) {
    const worldW = this.sector.cols * this.sector.tileSize;
    const worldH = this.sector.rows * this.sector.tileSize;
    const targetX = this.player.x + this.player.w / 2 + this.player.facing * 55 - VIEW_W / 2;
    const targetY = this.player.y + this.player.h / 2 - VIEW_H * 0.56;

    const clampedX = Math.max(0, Math.min(worldW - VIEW_W, targetX));
    const clampedY = Math.max(0, Math.min(worldH - VIEW_H, targetY));

    const smooth = 1 - Math.exp(-8.5 * dt);
    this.camX += (clampedX - this.camX) * smooth;
    this.camY += (clampedY - this.camY) * smooth;
  }

  private checkWinLoss() {
    const worldH = this.sector.rows * this.sector.tileSize;
    if (this.player.y > worldH + 60) {
      this.player.hp = 0;
      this.gameState = 'GAME_OVER';
      this.failReason = 'Fell into the Midtown Abyss';
      sound.setBgmState('ENDED');
      sound.gameOver();
      this.emitHud();
      return;
    }

    const coresTotal = this.collectibles.filter((c) => c.kind === 'DATA_CORE').length;
    const coresCollected = this.collectibles.filter(
      (c) => c.kind === 'DATA_CORE' && c.collected
    ).length;
    const bossDone = !this.boss || this.boss.defeated;

    if (coresCollected >= coresTotal && bossDone && rectsOverlap(this.player, this.sector.exit)) {
      sound.sectorClear();
      const timeBonus = Math.max(0, Math.floor((180 - this.sectorTime) * 5));
      this.score += 500 + timeBonus;
      if (this.sectorIndex + 1 >= this.sectors.length) {
        this.gameState = 'VICTORY';
        sound.setBgmState('ENDED');
      } else {
        this.gameState = 'SECTOR_CLEAR';
        sound.setBgmState('PAUSED');
      }
      this.emitHud();
    }
  }

  private triggerShake(intensity: number, duration: number) {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  private spawnWebShatter(cx: number, cy: number, count = 26) {
    const palette = ['#ffffff', '#f8fafc', '#e2e8f0', '#cbd5e1'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 85 + Math.random() * 185;
      const life = 0.34 + Math.random() * 0.28;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 20,
        y: cy + (Math.random() - 0.5) * 24,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        life,
        maxLife: life,
        color: palette[i % palette.length],
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      x,
      y,
      vy: -38,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  private getActivePrompt(): string | null {
    const chest = this.findNearbyChest();
    if (chest) {
      return 'Press S / Down / F or Attack to Open Chest';
    }
    const term = this.findNearbyTerminal();
    if (term) {
      return `Press S / Attack to Hack ${term.label} & Drop Laser Gate`;
    }
    const sp = this.findNearbySonicSpeaker();
    if (sp) {
      return sp.cooldown <= 0
        ? 'Press S / Attack to Trigger Sonic Blast!'
        : `Sonic Resonator Recharging (${Math.ceil(sp.cooldown)}s)`;
    }
    const fountain = this.findNearbyFountain();
    if (fountain && !fountain.used) {
      return 'Press S / Down to Drink from Fountain (+1 HP & Full Web)';
    }
    const bench = this.findNearbyBench();
    if (bench && !bench.used && this.player.hp < this.maxHp) {
      return 'Press S / Down to rest on Bench (+1 HP)';
    }
    if (rectsOverlap(this.player, this.sector.exit)) {
      const coresTotal = this.collectibles.filter((c) => c.kind === 'DATA_CORE').length;
      const coresCollected = this.collectibles.filter(
        (c) => c.kind === 'DATA_CORE' && c.collected
      ).length;
      if (this.boss && !this.boss.defeated) {
        return `Beacon Locked — Defeat ${this.boss.name} first`;
      }
      if (coresCollected < coresTotal) {
        return `Beacon Locked — Collect ${coresTotal - coresCollected} more Data Core(s)`;
      }
    }
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    for (const h of this.sector.hints) {
      if (Math.hypot(px - h.x, py - h.y) < 120) {
        return h.text;
      }
    }
    return null;
  }

  private emitHud() {
    const coresTotal = this.collectibles.filter((c) => c.kind === 'DATA_CORE').length;
    const coresCollected = this.collectibles.filter(
      (c) => c.kind === 'DATA_CORE' && c.collected
    ).length;
    const emblemsTotal = this.collectibles.filter(
      (c) => c.kind === 'SPIDER_EMBLEM' || c.kind === 'EMERALD_CRYSTAL'
    ).length;
    const emblemsCollected = this.collectibles.filter(
      (c) => (c.kind === 'SPIDER_EMBLEM' || c.kind === 'EMERALD_CRYSTAL') && c.collected
    ).length;
    const chestsOpened = this.chests.filter((ch) => ch.state !== 'CLOSED').length;
    const bossDone = !this.boss || this.boss.defeated;

    this.onHudUpdate({
      gameState: this.gameState,
      sectorIndex: this.sectorIndex,
      sectorCount: this.sectors.length,
      sectorName: this.sector.name,
      sectorSubtitle: this.sector.subtitle,
      hp: this.player.hp,
      maxHp: this.maxHp,
      aegisShield: this.aegisShield,
      webAmmo: this.player.webAmmo,
      maxWebAmmo: this.maxWebAmmo,
      webRechargeProgress:
        this.player.webAmmo >= this.maxWebAmmo
          ? 1
          : this.player.webRechargeTimer / this.webRechargeTime,
      coresCollected,
      coresTotal,
      emblemsCollected,
      emblemsTotal,
      artifacts: [...this.artifacts],
      chestsOpened,
      chestsTotal: this.chests.length,
      bossesDefeated: this.bossesDefeated,
      activeBoss:
        this.boss && this.boss.active && !this.boss.defeated
          ? {
              name: this.boss.name,
              title: this.boss.title,
              hp: this.boss.hp,
              maxHp: this.boss.maxHp,
              phase: this.boss.phase,
              kind: this.boss.kind,
              webbed: this.boss.webTimer > 0,
              transforming: this.boss.anim === 'TRANSFORM',
            }
          : null,
      dialogue: this.faceoffDialogue
        ? { ...this.faceoffDialogue, lines: [...this.faceoffDialogue.lines] }
        : null,
      sectorBossDefeated: bossDone,
      score: this.score,
      combo: this.combo,
      stealthTakedowns: this.stealthTakedowns,
      sectorTime: this.sectorTime,
      totalTime: this.totalTime,
      spiderSenseCooldown: this.spiderSenseCooldown,
      spiderSenseActive: this.spiderSenseTimer > 0,
      exitUnlocked: coresCollected >= coresTotal && bossDone,
      activePrompt: this.getActivePrompt(),
      muted: sound.muted,
      assetsReady: this.assets !== null,
      failReason: this.failReason,
      appliedUpgrades: [...this.appliedUpgrades],
    });
  }

  // --- Rendering ---
  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    this.renderBackdrop(ctx);

    ctx.save();
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
    }
    ctx.translate(Math.round(-this.camX + sx), Math.round(-this.camY + sy));

    this.renderTiles(ctx);
    this.renderVents(ctx);
    this.renderLaserGates(ctx);
    this.renderTerminals(ctx);
    this.renderSonicSpeakers(ctx);
    this.renderCrates(ctx);
    this.renderFountains(ctx);
    this.renderBenches(ctx);
    this.renderChests(ctx);
    this.renderExitBeacon(ctx);
    this.renderDrones(ctx);
    this.renderWebAnchors(ctx);
    this.renderCollectibles(ctx);
    this.renderEnemies(ctx);
    this.renderBoss(ctx);
    this.renderPlayer(ctx);
    this.renderProjectiles(ctx);
    this.renderEnemyProjectiles(ctx);
    this.renderParticlesAndText(ctx);

    ctx.restore();

    this.renderWeather(ctx);

    if (this.gameState === 'PLAYING') {
      this.renderCrtOverlay(ctx);
    }

    if (this.spiderSenseTimer > 0) {
      const pulse = 0.08 + 0.06 * Math.sin(this.worldTime * 10);
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  private updateWeather(dt: number) {
    // Wind-driven diagonal storm rain
    const windX = -175;
    for (const drop of this.rainDrops) {
      drop.x += windX * dt;
      drop.y += drop.speed * dt;
      if (drop.y > VIEW_H + 16) {
        drop.y = -20 - Math.random() * 40;
        drop.x = Math.random() * (VIEW_W + 200);
      }
      if (drop.x < -30) {
        drop.x += VIEW_W + 180;
      }
    }

    // Lightning & storm flashes
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.1);
    }

    if (this.secondaryFlashPending) {
      this.secondaryFlashDelay -= dt;
      if (this.secondaryFlashDelay <= 0) {
        this.secondaryFlashPending = false;
        this.flashAlpha = Math.max(this.flashAlpha, 0.58);
      }
    }

    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 4.8 + Math.random() * 6.5;
      this.flashAlpha = 0.78;
      this.secondaryFlashPending = Math.random() < 0.72;
      this.secondaryFlashDelay = 0.09 + Math.random() * 0.07;

      // Build jagged distant lightning bolt in upper skyline
      const startX = 110 + Math.random() * (VIEW_W - 220);
      const pts: { x: number; y: number }[] = [{ x: startX, y: 0 }];
      let bx = startX;
      let by = 0;
      const segments = 7;
      for (let i = 1; i <= segments; i++) {
        bx += (Math.random() - 0.5) * 44;
        by = (i / segments) * (250 + Math.random() * 80);
        pts.push({ x: bx, y: by });
      }
      this.lightningBolt = pts;

      if (this.gameState === 'PLAYING') {
        sound.thunder();
      }
    }
  }

  private renderWeather(ctx: CanvasRenderingContext2D) {
    ctx.save();
    // Slanted storm rain streaks
    ctx.lineWidth = 1.15;
    for (const d of this.rainDrops) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.34, d.y + d.len);
      ctx.stroke();
    }

    // Subtle foreground storm flash wash during active lightning strikes
    if (this.flashAlpha > 0.02) {
      ctx.fillStyle = `rgba(224, 242, 254, ${this.flashAlpha * 0.19})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  private renderParallaxLayer(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    speed: number,
    alpha: number,
    driftX = 0
  ) {
    const scale = VIEW_H / img.height;
    const drawW = Math.round(img.width * scale);
    const rawShift = -(this.camX * speed + driftX);
    const offset = Math.round(((rawShift % drawW) + drawW) % drawW) - drawW;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let x = offset; x < VIEW_W + drawW; x += drawW) {
      ctx.drawImage(img, x, 0, drawW, VIEW_H);
    }
    ctx.restore();
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, this.sector.skyTop);
    grad.addColorStop(1, this.sector.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    if (this.assets?.bgLayers) {
      const { sky, far, midFar, midNear, near } = this.assets.bgLayers;

      // 1. Starry cloud-swept night sky
      this.renderParallaxLayer(ctx, sky, 0.02, 0.92, this.worldTime * 4);

      // Storm cloud darkening scrim before lightning bolt & skyscrapers
      const skyDim = Math.max(0.08, 0.34 - this.flashAlpha * 0.28);
      ctx.fillStyle = `rgba(5, 10, 26, ${skyDim})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // 2. Distant city blocks
      this.renderParallaxLayer(ctx, far, 0.06, 0.85);

      // Lightning bolt & atmospheric sky glow behind mid/near skyline!
      if (this.flashAlpha > 0.03) {
        ctx.save();
        ctx.fillStyle = `rgba(186, 230, 253, ${this.flashAlpha * 0.42})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H * 0.78);

        if (this.lightningBolt.length > 1) {
          ctx.strokeStyle = `rgba(240, 249, 255, ${Math.min(1, this.flashAlpha * 1.25)})`;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(this.lightningBolt[0].x, this.lightningBolt[0].y);
          for (let i = 1; i < this.lightningBolt.length; i++) {
            ctx.lineTo(this.lightningBolt[i].x, this.lightningBolt[i].y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3-5. Layered New York night skyscrapers & foreground apartments
      this.renderParallaxLayer(ctx, midFar, 0.12, 0.92);
      this.renderParallaxLayer(ctx, midNear, 0.2, 0.95);
      this.renderParallaxLayer(ctx, near, 0.32, 0.98);

      // Subtle atmospheric scrim so foreground tiles & sprites pop cleanly
      const fgScrim = Math.max(0.06, (this.sector.id === 3 ? 0.3 : 0.24) - this.flashAlpha * 0.16);
      ctx.fillStyle = `rgba(6, 11, 24, ${fgScrim})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  private renderTiles(ctx: CanvasRenderingContext2D) {
    const ts = this.sector.tileSize;
    const minC = Math.max(0, Math.floor(this.camX / ts) - 1);
    const maxC = Math.min(this.sector.cols - 1, Math.ceil((this.camX + VIEW_W) / ts) + 1);
    const minR = Math.max(0, Math.floor(this.camY / ts) - 1);
    const maxR = Math.min(this.sector.rows - 1, Math.ceil((this.camY + VIEW_H) / ts) + 1);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const t = this.tileGrid.get(`${c},${r}`);
        if (!t) continue;
        const img = this.assets?.tiles[t.tileKey];
        if (img) {
          ctx.drawImage(img, c * ts, r * ts, ts, ts);
        } else {
          ctx.fillStyle = t.oneWay ? '#475569' : '#1e293b';
          ctx.fillRect(c * ts, r * ts, ts, ts);
        }
      }
    }
  }

  private renderVents(ctx: CanvasRenderingContext2D) {
    for (const v of this.vents) {
      const vx = Math.round(v.x - v.w / 2);
      const vy = Math.round(v.y - 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(vx, vy, v.w, 8);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(vx + 3, vy + 2, v.w - 6, 3);

      // Animated rising steam wisps
      for (let i = 0; i < 3; i++) {
        const phase = (this.worldTime * 2.2 + i * 0.33) % 1;
        const sy = vy - phase * 26;
        const sx = v.x + Math.sin(this.worldTime * 6 + i * 2) * 5;
        ctx.fillStyle = `rgba(224, 242, 254, ${(1 - phase) * 0.45})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + phase * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderLaserGates(ctx: CanvasRenderingContext2D) {
    for (const lg of this.laserGates) {
      if (!lg.active) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fillRect(lg.x, lg.y, lg.w, 8);
        ctx.fillRect(lg.x, lg.y + lg.h - 8, lg.w, 8);
        continue;
      }

      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(this.worldTime * 16);
      ctx.fillStyle = `rgba(244, 63, 94, ${0.24 * pulse})`;
      ctx.fillRect(lg.x, lg.y, lg.w, lg.h);

      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lg.x + lg.w / 2, lg.y);
      ctx.lineTo(lg.x + lg.w / 2, lg.y + lg.h);
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(lg.x - 2, lg.y, lg.w + 4, 8);
      ctx.fillRect(lg.x - 2, lg.y + lg.h - 8, lg.w + 4, 8);
      ctx.restore();
    }
  }

  private renderTerminals(ctx: CanvasRenderingContext2D) {
    const comp = this.assets?.computer;
    for (const term of this.terminals) {
      if (comp?.deskPc) {
        // Desk PC sprite (720x524, cropped bounds x=26,y=7,w=672,h=512 -> feet flush on term.y)
        const dw = 62;
        const dh = 47;
        const dx = Math.round(term.x - dw / 2);
        const dy = Math.round(term.y - dh);
        ctx.drawImage(comp.deskPc, 26, 7, 672, 512, dx, dy, dw, dh);

        // Animated mini CRT screen inside the desk monitor bezel
        const sx = dx + 23;
        const sy = dy + 3;
        const sw = 15;
        const sh = 11;
        ctx.fillStyle = term.activated ? '#052e16' : '#2a0910';
        ctx.fillRect(sx, sy, sw, sh);

        // Mini oscilloscope pulse line
        ctx.fillStyle = term.activated ? '#4ade80' : '#ef4444';
        const phase = Math.floor(this.worldTime * 12) % 4;
        ctx.fillRect(sx + 2, sy + 5, sw - 4, 1);
        ctx.fillRect(sx + 3 + phase * 2, sy + (term.activated ? 4 : 2), 3, term.activated ? 3 : 6);

        // Tiny directional prompt arrow or online indicator above computer
        if (!term.activated) {
          const blink = 0.65 + 0.35 * Math.sin(this.worldTime * 6);
          const bob = Math.sin(this.worldTime * 5) * 2;
          if (comp.arrows) {
            const col = 2; // Down arrow in 4x3 grid (32x32 cells)
            const row = Math.floor(this.worldTime * 4) % 2; // Slate/Green pulse
            ctx.drawImage(
              comp.arrows,
              col * 32,
              row * 32,
              32,
              32,
              Math.round(term.x - 8),
              Math.round(dy - 26 + bob),
              16,
              16
            );
          }
          ctx.fillStyle = `rgba(34, 211, 238, ${blink})`;
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('HACK (S)', term.x, dy - 28 + bob);
        } else {
          ctx.fillStyle = '#4ade80';
          ctx.font = 'bold 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('ONLINE', term.x, dy - 6);
        }
      } else {
        const tx = Math.round(term.x - 12);
        const ty = Math.round(term.y - 34);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(tx, ty, 24, 34);
        ctx.strokeStyle = term.activated ? '#34d399' : '#22d3ee';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tx, ty, 24, 34);
      }
    }
  }

  private renderCrtOverlay(ctx: CanvasRenderingContext2D) {
    const comp = this.assets?.computer;
    if (!comp) return;

    const nearTerm = !this.crtOverlay ? this.findNearbyTerminal() : null;
    if (!this.crtOverlay && !nearTerm) return;

    const isProcessing = this.crtOverlay !== null;
    const crtImg = isProcessing ? comp.crt5 : comp.crt3;
    const scale = isProcessing ? 0.54 : 0.48;
    const frameW = Math.round(crtImg.width * scale);
    const frameH = Math.round(crtImg.height * scale);
    const ox = VIEW_W - frameW - 14;
    const oy = VIEW_H - frameH - 12;

    // Exact CRT glass viewport coordinates inside crt5 (42,68) & crt3 (40,21)
    const rawScrX = isProcessing ? 42 : 40;
    const rawScrY = isProcessing ? 68 : 21;
    const scrX = Math.round(ox + rawScrX * scale);
    const scrY = Math.round(oy + rawScrY * scale);
    const scrW = Math.round(240 * scale);
    const scrH = Math.round(145 * scale);

    ctx.save();
    // Draw Display screen backing & oscilloscope internals clipped to CRT viewport
    ctx.drawImage(crtImg, ox, oy, frameW, frameH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(scrX, scrY, scrW, scrH);
    ctx.clip();

    if (comp.display) {
      ctx.drawImage(comp.display, scrX, scrY, scrW, scrH);
    } else {
      ctx.fillStyle = '#020617';
      ctx.fillRect(scrX, scrY, scrW, scrH);
    }

    const granted = this.crtOverlay?.granted ?? false;
    // Oscilloscope tiled grid reticle (Red 0..19 while locked/breaching, Blue 22..41 when granted)
    if (comp.oscTiles) {
      const tileSrcX = granted ? 22 : 0;
      ctx.globalAlpha = 0.28;
      const cell = 14;
      for (let gx = scrX + 4; gx < scrX + scrW - 4; gx += cell) {
        for (let gy = scrY + 4; gy < scrY + scrH - 4; gy += cell) {
          ctx.drawImage(comp.oscTiles, tileSrcX, 0, 19, 19, gx, gy, cell, cell);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Scrolling Oscilloscope waveforms
    const waveSpeed = granted ? 85 : 155;
    const waveScroll = Math.round(this.worldTime * waveSpeed) % scrW;
    if (comp.oscSine2) {
      const by = scrY + Math.round(scrH * 0.56);
      ctx.globalAlpha = granted ? 0.95 : 0.45;
      ctx.drawImage(comp.oscSine2, scrX - waveScroll, by, scrW, 2);
      ctx.drawImage(comp.oscSine2, scrX + scrW - waveScroll, by, scrW, 2);
    }
    if (comp.oscSine && !granted) {
      const wy = scrY + Math.round(scrH * 0.24);
      const wh = Math.round(scrH * 0.46);
      ctx.globalAlpha = 0.78;
      ctx.drawImage(comp.oscSine, scrX - waveScroll, wy, scrW, wh);
      ctx.drawImage(comp.oscSine, scrX + scrW - waveScroll, wy, scrW, wh);
    }
    ctx.globalAlpha = 1;

    if (isProcessing && this.crtOverlay) {
      const progress = Math.min(1, this.crtOverlay.elapsed / 1.25);

      // Animated Folder swap + Directional bypass arrows
      const folderImg = Math.floor(this.worldTime * 6) % 2 === 0 ? comp.folder : comp.folder2;
      if (folderImg) {
        ctx.drawImage(folderImg, scrX + 8, scrY + 8, 22, 18);
      }
      if (comp.arrows) {
        const col = Math.floor(this.worldTime * 8) % 4;
        const row = granted ? 1 : Math.floor(this.worldTime * 3) % 3;
        ctx.drawImage(comp.arrows, col * 32, row * 32, 32, 32, scrX + scrW - 28, scrY + 7, 18, 18);
      }

      // Access Denied -> Access Granted banner
      const statusImg = granted ? comp.accessGranted : comp.accessDenied;
      if (statusImg) {
        const blinkOk = granted || Math.floor(this.worldTime * 10) % 2 === 0;
        if (blinkOk) {
          const bw = granted ? 96 : 86;
          const bh = 29;
          ctx.drawImage(
            statusImg,
            Math.round(scrX + (scrW - bw) / 2),
            Math.round(scrY + scrH * 0.34),
            bw,
            bh
          );
        }
      }

      // Loading bar segments built from Loading_part.png
      if (comp.loadingPart) {
        const totalBlocks = 14;
        const filled = granted ? totalBlocks : Math.max(1, Math.floor(progress * totalBlocks));
        const startX = scrX + 12;
        const barY = scrY + scrH - 15;
        for (let i = 0; i < filled; i++) {
          ctx.drawImage(comp.loadingPart, startX + i * 7.5, barY, 6, 9);
        }
      }
    } else if (nearTerm) {
      // Proximity lock screen preview
      if (comp.folder) {
        ctx.drawImage(comp.folder, scrX + 7, scrY + 7, 18, 15);
      }
      if (comp.accessDenied) {
        const bw = 78;
        const bh = 27;
        ctx.drawImage(
          comp.accessDenied,
          Math.round(scrX + (scrW - bw) / 2),
          Math.round(scrY + scrH * 0.36),
          bw,
          bh
        );
      }
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PRESS S / ATTACK TO HACK', scrX + scrW / 2, scrY + scrH - 7);
    }

    // Subtle CRT scanline sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = scrY; y < scrY + scrH; y += 3) {
      ctx.fillRect(scrX, y, scrW, 1);
    }
    ctx.restore();
    ctx.restore();
  }

  private renderSonicSpeakers(ctx: CanvasRenderingContext2D) {
    for (const sp of this.sonicSpeakers) {
      const sx = Math.round(sp.x - 16);
      const sy = Math.round(sp.y - 38);
      const ready = sp.cooldown <= 0;

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx, sy, 32, 38);
      ctx.strokeStyle = ready ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, 32, 38);

      // Bell / Speaker Dish
      ctx.fillStyle = ready ? '#0ea5e9' : '#475569';
      ctx.beginPath();
      ctx.arc(sp.x, sy + 18, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sp.x, sy + 18, 4, 0, Math.PI * 2);
      ctx.fill();

      if (sp.pulseTimer > 0) {
        const prog = 1 - sp.pulseTimer / 0.65;
        ctx.strokeStyle = `rgba(56, 189, 248, ${1 - prog})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sp.x, sy + 18, 22 + prog * 180, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = ready ? '#38bdf8' : '#94a3b8';
      ctx.fillText(ready ? 'SONIC (S)' : `${Math.ceil(sp.cooldown)}s`, sp.x, sy - 6);
    }
  }

  private renderCrates(ctx: CanvasRenderingContext2D) {
    for (const cr of this.crates) {
      if (cr.broken) continue;
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cr.x, cr.y, cr.w, cr.h);
      ctx.beginPath();
      ctx.moveTo(cr.x + 2, cr.y + 2);
      ctx.lineTo(cr.x + cr.w - 2, cr.y + cr.h - 2);
      ctx.moveTo(cr.x + cr.w - 2, cr.y + 2);
      ctx.lineTo(cr.x + 2, cr.y + cr.h - 2);
      ctx.stroke();
    }
  }

  private renderFountains(ctx: CanvasRenderingContext2D) {
    const strip = this.assets?.props.fountain;
    for (const f of this.fountains) {
      if (strip) {
        const fw = strip.width / 4; // 72
        const fh = strip.height; // 72
        const frame = Math.floor(this.worldTime * 8) % 4;
        ctx.drawImage(
          strip,
          frame * fw,
          0,
          fw,
          fh,
          Math.round(f.x - 36),
          Math.round(f.y - 72),
          72,
          72
        );
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(f.x - 24, f.y - 40, 48, 40);
      }

      if (!f.used) {
        const pulse = 0.65 + 0.35 * Math.sin(this.worldTime * 4);
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FOUNTAIN (S)', f.x, f.y - 78);
      }
    }
  }

  private renderBenches(ctx: CanvasRenderingContext2D) {
    for (const b of this.benches) {
      if (this.assets) {
        if (b.variant === 'park') {
          const left = this.assets.benches.parkL;
          const right = this.assets.benches.parkR;
          ctx.drawImage(left, Math.round(b.x - 45), Math.round(b.y - 22));
          ctx.drawImage(right, Math.round(b.x), Math.round(b.y - 22));
        } else {
          const left = this.assets.benches.lowL;
          const right = this.assets.benches.lowR;
          ctx.drawImage(left, Math.round(b.x - 45), Math.round(b.y - 10));
          ctx.drawImage(right, Math.round(b.x), Math.round(b.y - 10));
        }
      } else {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(b.x - 30, b.y - 14, 60, 14);
      }

      if (!b.used) {
        const pulse = 0.65 + 0.35 * Math.sin(this.worldTime * 4);
        ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('+HP BENCH', b.x, b.y - 28);
      }
    }
  }

  private renderChests(ctx: CanvasRenderingContext2D) {
    const strip = this.assets?.props.chestOpen;
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;

    for (const ch of this.chests) {
      const near = Math.abs(px - ch.x) < 62 && Math.abs(py - ch.y) < 42;
      if (this.spiderSenseTimer > 0 && ch.state === 'CLOSED') {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ch.x, ch.y - 14, 22 + Math.sin(this.worldTime * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      let frameIdx = 0;
      if (ch.state === 'CLOSED') {
        frameIdx = near ? 1 : 0;
      } else if (ch.state === 'OPENING') {
        frameIdx = Math.min(6, 2 + Math.floor((ch.animTime / 0.45) * 5));
      } else {
        frameIdx = 6;
      }

      if (strip) {
        // Verified exact coordinates on Chest_open_8d1834aa.png: 7 frames, 30x22, stride 32
        const sx = frameIdx * 32;
        const dw = 42;
        const dh = 31;
        ctx.drawImage(strip, sx, 0, 30, 22, Math.round(ch.x - dw / 2), Math.round(ch.y - dh), dw, dh);
      } else {
        ctx.fillStyle = ch.state === 'CLOSED' ? '#b45309' : '#78350f';
        ctx.fillRect(ch.x - 18, ch.y - 24, 36, 24);
      }

      if (ch.state === 'CLOSED' && near) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('OPEN CHEST (S)', ch.x, ch.y - 36);
      }
    }
  }

  private renderExitBeacon(ctx: CanvasRenderingContext2D) {
    const ex = this.sector.exit;
    const coresTotal = this.collectibles.filter((c) => c.kind === 'DATA_CORE').length;
    const coresCollected = this.collectibles.filter(
      (c) => c.kind === 'DATA_CORE' && c.collected
    ).length;
    const bossDone = !this.boss || this.boss.defeated;
    const unlocked = coresCollected >= coresTotal && bossDone;

    const color = unlocked ? '#22c55e' : '#f59e0b';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = unlocked ? 'rgba(34, 197, 94, 0.2)' : 'rgba(245, 158, 11, 0.14)';
    ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
    ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);

    if (unlocked) {
      const grad = ctx.createLinearGradient(0, ex.y - 140, 0, ex.y + ex.h);
      grad.addColorStop(0, 'rgba(34, 197, 94, 0)');
      grad.addColorStop(1, 'rgba(34, 197, 94, 0.35)');
      ctx.fillStyle = grad;
      ctx.fillRect(ex.x + 6, ex.y - 140, ex.w - 12, ex.h + 140);
    }

    ctx.fillStyle = color;
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const label = unlocked
      ? 'EXTRACT'
      : !bossDone
      ? `DEFEAT ${this.boss.name}`
      : `${coresCollected}/${coresTotal} CORES`;
    ctx.fillText(label, ex.x + ex.w / 2, ex.y - 8);
    ctx.restore();
  }

  private renderDrones(ctx: CanvasRenderingContext2D) {
    const strip = this.assets?.drone.WALK_SCAN;

    for (const d of this.drones) {
      if (d.destroyed) continue;
      const cx = Math.round(d.x + d.w / 2);
      const cy = Math.round(d.y + d.h / 2);
      const isTelegraph = d.telegraphTimer > 0;

      // Subtle downward security scanner cone in lane
      if (d.webTimer <= 0) {
        ctx.save();
        const beamH = isTelegraph ? 260 : 120;
        const grad = ctx.createLinearGradient(cx, d.y + d.h, cx, d.y + d.h + beamH);
        grad.addColorStop(
          0,
          isTelegraph ? 'rgba(239, 68, 68, 0.34)' : 'rgba(56, 189, 248, 0.14)'
        );
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - 8, d.y + d.h - 2);
        ctx.lineTo(cx + 8, d.y + d.h - 2);
        ctx.lineTo(cx + (isTelegraph ? 52 : 34), d.y + d.h + beamH);
        ctx.lineTo(cx - (isTelegraph ? 52 : 34), d.y + d.h + beamH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (strip?.img) {
        const fw = strip.img.width / strip.frames;
        const fh = strip.img.height;
        const frameIdx = Math.floor(d.animTime * 11) % strip.frames;
        const dw = 46;
        const dh = 46;

        ctx.save();
        ctx.translate(cx, cy);
        if (d.facing === -1) ctx.scale(-1, 1);
        if (d.hitFlashTimer > 0) {
          ctx.filter = 'brightness(2.2)';
        } else if (isTelegraph) {
          ctx.filter = 'drop-shadow(0 0 6px rgba(239,68,68,0.85))';
        }
        ctx.drawImage(
          strip.img,
          frameIdx * fw,
          0,
          fw,
          fh,
          Math.round(-dw / 2),
          Math.round(-dh / 2),
          dw,
          dh
        );
        ctx.restore();
      } else {
        // Crisp pixel-art drone fallback when optional strip image is unavailable
        ctx.save();
        ctx.translate(cx, cy);
        if (d.facing === -1) ctx.scale(-1, 1);
        const hullColor = d.hitFlashTimer > 0 ? '#ffffff' : '#ea580c';
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-16, -6, 32, 13);
        ctx.fillStyle = hullColor;
        ctx.fillRect(-19, -4, 38, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-8, -11, 16, 6);
        ctx.fillStyle = isTelegraph || Math.floor(this.worldTime * 8) % 2 === 0 ? '#ef4444' : '#f87171';
        ctx.fillRect(-2, -15, 4, 4);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-6, 7, 12, 6);
        ctx.fillStyle = isTelegraph ? '#ef4444' : '#38bdf8';
        ctx.fillRect(-3, 9, 6, 3);
        ctx.restore();
      }

      if (d.webTimer > 0) {
        const webImg = this.assets?.webOverlay;
        if (webImg) {
          ctx.save();
          ctx.globalAlpha = 0.92;
          ctx.drawImage(webImg, cx - 16, cy - 14, 32, 28);
          ctx.restore();
        }
      }

      if (d.hp < d.maxHp) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
        ctx.fillRect(cx - 14, d.y - 8, 28, 4);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(cx - 13, d.y - 7, Math.round((d.hp / d.maxHp) * 26), 2);
      }

      if (isTelegraph) {
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f87171';
        ctx.fillText('! BOMB !', cx, d.y - 11);
      }
    }
  }

  private renderWebAnchors(ctx: CanvasRenderingContext2D) {
    const best =
      this.player.swingAnchor ?? (!this.player.grounded ? this.findBestSwingAnchor() : null);

    for (const a of this.sector.anchors) {
      const isTarget = best?.id === a.id;
      const showRange = this.spiderSenseTimer > 0 || isTarget;

      if (showRange) {
        ctx.strokeStyle = isTarget ? 'rgba(248, 250, 252, 0.35)' : 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(a.x, a.y, SWING_RANGE, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(a.x, a.y, isTarget ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isTarget ? '#f8fafc' : '#64748b';
      ctx.lineWidth = isTarget ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = isTarget ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderCollectibles(ctx: CanvasRenderingContext2D) {
    for (const c of this.collectibles) {
      if (c.collected) continue;
      const bob = c.vy !== undefined && !c.grounded ? 0 : Math.sin(this.worldTime * 3.5 + c.bobOffset) * 4;
      const cx = c.x;
      const cy = c.y + bob;

      if (this.spiderSenseTimer > 0) {
        ctx.strokeStyle = c.secret ? 'rgba(250, 204, 21, 0.8)' : 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + Math.sin(this.worldTime * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (c.kind === 'DATA_CORE') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 10);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (c.kind === 'SPIDER_EMBLEM') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
      } else if (c.kind === 'ARTIFACT_CARD') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        const cardImg = this.assets?.props.card;
        if (cardImg) {
          const fw = cardImg.width / 8; // 24
          const fh = cardImg.height; // 24
          const frame = Math.floor(this.worldTime * 10 + c.bobOffset) % 8;
          ctx.drawImage(cardImg, frame * fw, 0, fw, fh, Math.round(cx - 14), Math.round(cy - 14), 28, 28);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx - 7, cy - 10, 14, 20);
        }
      } else if (c.kind === 'MONEY') {
        const moneyImg = this.assets?.props.money;
        if (moneyImg) {
          const fw = moneyImg.width / 6; // 24
          const fh = moneyImg.height; // 24
          const frame = Math.floor(this.worldTime * 9 + c.bobOffset) % 6;
          ctx.drawImage(moneyImg, frame * fw, 0, fw, fh, Math.round(cx - 12), Math.round(cy - 12), 24, 24);
        } else {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(cx - 8, cy - 5, 16, 10);
        }
      } else if (c.kind === 'EMERALD_CRYSTAL') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
        const frames = this.assets?.crystalFrames;
        if (frames && frames.length > 0) {
          const idx = Math.floor(this.worldTime * 10 + c.bobOffset) % frames.length;
          ctx.drawImage(frames[idx], Math.round(cx - 10), Math.round(cy - 10), 20, 20);
        } else {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(cx - 6, cy - 8, 12, 16);
        }
      } else if (c.kind === 'WEB_CANISTER') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx - 5, cy - 8, 10, 16);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 5, cy - 3, 10, 5);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 5, cy - 8, 10, 16);
      } else if (c.kind === 'MED_KIT') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx - 8, cy - 7, 16, 14);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(cx - 2, cy - 4, 4, 8);
        ctx.fillRect(cx - 4, cy - 2, 8, 4);
      }
    }
  }

  private renderEnemies(ctx: CanvasRenderingContext2D) {
    for (const e of this.enemies) {
      if (e.anim === 'DEAD' && e.deadTimer <= 0) continue;

      const cx = e.x + e.w / 2;
      const cy = e.y + 18;

      if (e.anim !== 'DEAD' && e.alertState !== 'WEBBED') {
        const coneAlpha =
          this.spiderSenseTimer > 0 ? 0.2 : e.alertState === 'ALERT' ? 0.14 : 0.08;
        ctx.fillStyle =
          e.alertState === 'ALERT'
            ? `rgba(239, 68, 68, ${coneAlpha})`
            : `rgba(250, 204, 21, ${coneAlpha})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + e.facing * e.sightRange, cy - 34);
        ctx.lineTo(cx + e.facing * e.sightRange, cy + 38);
        ctx.closePath();
        ctx.fill();
      }

      const faction = e.faction ?? 'SAMURAI';
      const bank =
        faction === 'BIKER'
          ? this.assets?.biker
          : faction === 'PUNK'
          ? this.assets?.punk
          : this.assets?.enemies;

      const desiredKey =
        faction === 'SAMURAI'
          ? e.anim
          : e.anim === 'WALK'
          ? 'RUN'
          : e.anim === 'SHIELD'
          ? 'IDLE'
          : e.anim;
      const strip = bank ? bank[desiredKey as keyof typeof bank] ?? bank.IDLE : undefined;

      if (strip) {
        const frameW = strip.img.width / strip.frames;
        const frameH = strip.img.height;
        const fps =
          e.anim === 'RUN'
            ? 12
            : e.anim === 'WALK'
            ? faction === 'SAMURAI'
              ? 8
              : 7
            : e.anim === 'ATTACK_1' || e.anim === 'ATTACK_2' || e.anim === 'ATTACK_3'
            ? 14
            : 8;
        const frameIdx =
          e.anim === 'DEAD'
            ? Math.min(strip.frames - 1, Math.floor(e.animTime * 6))
            : Math.floor(e.animTime * fps) % strip.frames;

        const isStreetNpc = faction === 'BIKER' || faction === 'PUNK';
        const drawSize = isStreetNpc ? 84 : 104;
        // Biker/Punk 48x48 cells align body around x=13 (leaving room on right for melee weapons)
        const offsetX = isStreetNpc ? -23 : -drawSize / 2;
        const offsetY = isStreetNpc ? -drawSize : -drawSize + 2;

        ctx.save();
        ctx.translate(Math.round(cx), Math.round(e.y + e.h));
        if (e.facing === -1) ctx.scale(-1, 1);
        if (e.hitFlashTimer > 0) {
          ctx.filter = 'brightness(2.2)';
        } else if (e.archetype === 'CAPTAIN' && faction === 'SAMURAI') {
          ctx.filter = 'hue-rotate(-30deg) saturate(1.35)';
        }
        ctx.drawImage(
          strip.img,
          frameIdx * frameW,
          0,
          frameW,
          frameH,
          offsetX,
          offsetY,
          drawSize,
          drawSize
        );
        ctx.restore();
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(e.x, e.y, e.w, e.h);
      }

      if (e.alertState === 'WEBBED' && e.anim !== 'DEAD') {
        const webImg = this.assets?.webOverlay;
        const webW = Math.round(e.w * 0.9);
        const webH = Math.round(e.w * 0.74);
        if (webImg) {
          ctx.save();
          ctx.globalAlpha = 0.94;
          ctx.translate(Math.round(cx), Math.round(e.y + e.h * 0.58));
          ctx.rotate(Math.sin(this.worldTime * 4 + e.x) * 0.04);
          ctx.drawImage(webImg, -webW / 2, -webH / 2, webW, webH);
          ctx.restore();
        }
      }

      if (e.anim !== 'DEAD') {
        const barW = 34;
        const bx = cx - barW / 2;
        const by = e.y - 12;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
        ctx.fillStyle =
          e.alertState === 'WEBBED'
            ? '#e2e8f0'
            : e.archetype === 'CAPTAIN'
            ? '#f59e0b'
            : '#ef4444';
        ctx.fillRect(bx, by, (barW * Math.max(0, e.hp)) / e.maxHp, 4);

        if (e.alertState === 'ALERT' || e.alertState === 'WEBBED') {
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = e.alertState === 'WEBBED' ? '#f8fafc' : '#fca5a5';
          ctx.fillText(e.alertState === 'WEBBED' ? 'WEBBED' : '!', cx, by - 4);
        }
      }
    }
  }

  private renderBoss(ctx: CanvasRenderingContext2D) {
    const b = this.boss;
    if (!b || (b.defeated && b.deadTimer <= 0)) return;

    const cx = b.x + b.w / 2;
    const footY = b.y + b.h;

    // Gorgon Petrifying Gaze Telegraph Cone + Energy VFX
    if (b.kind === 'GORGON_BOSS' && b.anim === 'SPECIAL' && b.gazeWarningTimer > 0) {
      const pulse = 0.25 + 0.15 * Math.sin(this.worldTime * 22);
      ctx.fillStyle = `rgba(74, 222, 128, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(cx, b.y + 26);
      ctx.lineTo(cx + b.facing * 290, b.y - 26);
      ctx.lineTo(cx + b.facing * 290, b.y + b.h + 12);
      ctx.closePath();
      ctx.fill();

      const vfx = this.assets?.energyVfxFrames;
      if (vfx && vfx.length > 0) {
        const f = vfx[Math.floor(this.worldTime * 18) % vfx.length];
        ctx.drawImage(f, Math.round(cx + b.facing * 18 - 14), Math.round(b.y + 12), 28, 24);
      }
    }

    // Venom Transformation Symbiote Aura
    if (b.kind === 'VENOM_BOSS' && b.anim === 'TRANSFORM') {
      const pulse = 0.28 + 0.18 * Math.sin(this.worldTime * 18);
      ctx.fillStyle = `rgba(168, 85, 247, ${pulse})`;
      ctx.beginPath();
      ctx.arc(cx, b.y + b.h / 2, 46 + Math.sin(this.worldTime * 12) * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (b.kind === 'VENOM_BOSS' && this.assets?.venomSheet) {
      const frames = !b.active
        ? [VENOM_FRAMES.transform[0]]
        : b.anim === 'TRANSFORM'
        ? VENOM_FRAMES.transform
        : b.anim === 'IDLE_2'
        ? VENOM_FRAMES.idle2
        : b.anim === 'WALK'
        ? VENOM_FRAMES.walk
        : b.anim === 'RUN'
        ? VENOM_FRAMES.run
        : b.anim === 'JUMP'
        ? VENOM_FRAMES.jump
        : b.anim === 'ATTACK_1'
        ? VENOM_FRAMES.attack1
        : b.anim === 'ATTACK_2'
        ? VENOM_FRAMES.attack2
        : b.anim === 'ATTACK_3'
        ? VENOM_FRAMES.attack3
        : b.anim === 'SPECIAL'
        ? VENOM_FRAMES.special
        : b.anim === 'HURT'
        ? VENOM_FRAMES.hurt
        : b.anim === 'DEAD'
        ? VENOM_FRAMES.dead
        : VENOM_FRAMES.idle;

      let frameIdx = 0;
      if (b.anim === 'TRANSFORM') {
        frameIdx = Math.min(frames.length - 1, Math.floor((b.animTime / 2.1) * frames.length));
      } else if (b.anim === 'DEAD') {
        frameIdx = Math.min(frames.length - 1, Math.floor(b.animTime * 6));
      } else if (
        b.anim === 'ATTACK_1' ||
        b.anim === 'ATTACK_2' ||
        b.anim === 'ATTACK_3' ||
        b.anim === 'SPECIAL'
      ) {
        const animDur = b.anim === 'SPECIAL' ? 0.95 : b.anim === 'ATTACK_1' ? 0.36 : 0.6;
        frameIdx = Math.min(
          frames.length - 1,
          Math.floor((b.animTime / animDur) * frames.length)
        );
      } else {
        const fps = b.anim === 'RUN' ? 12 : 8;
        frameIdx = Math.floor(b.animTime * fps) % frames.length;
      }

      const rect = frames[frameIdx];
      const scale = 1.12;
      const dw = Math.round(rect.w * scale);
      const dh = Math.round(rect.h * scale);
      const anchorX = -Math.round((Math.min(rect.w, 84) * scale) / 2);

      ctx.save();
      ctx.translate(Math.round(cx), Math.round(footY));
      if (b.facing === -1) ctx.scale(-1, 1);
      if (b.hitFlashTimer > 0) {
        ctx.filter = 'brightness(2.2)';
      } else if ((b.sonicStunTimer ?? 0) > 0) {
        ctx.filter = 'hue-rotate(170deg) brightness(1.35)';
      } else if (b.phase === 2 && !b.defeated) {
        ctx.filter = 'saturate(1.3) drop-shadow(0 0 8px rgba(192,132,252,0.65))';
      }
      ctx.drawImage(
        this.assets.venomSheet,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        anchorX,
        -dh + 2,
        dw,
        dh
      );
      ctx.restore();
    } else {
      const drawSize = b.kind === 'GORGON_BOSS' ? 140 : 128;
      const bank =
        b.kind === 'GORGON_BOSS' ? this.assets?.gorgonBoss : this.assets?.shinobiBoss;
      const strip = bank ? bank[b.anim as keyof typeof bank] ?? bank.IDLE : undefined;

      if (strip) {
        const frameW = strip.img.width / strip.frames;
        const frameH = strip.img.height;
        const fps =
          b.anim === 'RUN' || b.anim === 'ATTACK_1' || b.anim === 'ATTACK_2' || b.anim === 'ATTACK_3'
            ? 13
            : 8;
        const frameIdx =
          b.anim === 'DEAD'
            ? Math.min(strip.frames - 1, Math.floor(b.animTime * 5))
            : Math.floor(b.animTime * fps) % strip.frames;

        ctx.save();
        ctx.translate(Math.round(cx), Math.round(footY));
        if (b.facing === -1) ctx.scale(-1, 1);
        if (b.hitFlashTimer > 0) {
          ctx.filter = 'brightness(2.2)';
        } else if ((b.sonicStunTimer ?? 0) > 0) {
          ctx.filter = 'hue-rotate(170deg) brightness(1.3)';
        } else if (b.phase === 2 && !b.defeated) {
          ctx.filter = 'saturate(1.4) drop-shadow(0 0 6px rgba(244,63,94,0.6))';
        }
        ctx.drawImage(
          strip.img,
          frameIdx * frameW,
          0,
          frameW,
          frameH,
          -drawSize / 2,
          -drawSize + 2,
          drawSize,
          drawSize
        );
        ctx.restore();
      } else {
        ctx.fillStyle = '#9333ea';
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }
    }

    // Sonic Resonance Stun Rings on Boss
    if ((b.sonicStunTimer ?? 0) > 0 && !b.defeated) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, b.y + b.h / 2, 34 + Math.sin(this.worldTime * 18) * 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Webbed waist snare overlay on Boss
    if (b.webTimer > 0 && !b.defeated) {
      const webImg = this.assets?.webOverlay;
      const webW = Math.round(b.w * 0.88);
      const webH = Math.round(b.w * 0.72);
      if (webImg) {
        ctx.save();
        ctx.globalAlpha = 0.94;
        ctx.translate(Math.round(cx), Math.round(b.y + b.h * 0.56));
        ctx.rotate(Math.sin(this.worldTime * 3.5) * 0.04);
        ctx.drawImage(webImg, -webW / 2, -webH / 2, webW, webH);
        ctx.restore();
      }
    }

    // Overhead status badge before defeated
    if (!b.defeated) {
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle =
        (b.sonicStunTimer ?? 0) > 0
          ? '#38bdf8'
          : b.webTimer > 0
          ? '#f8fafc'
          : b.shielding
          ? '#fde047'
          : '#fda4af';
      const status =
        b.kind === 'VENOM_BOSS' && !b.active
          ? 'EDDIE BROCK'
          : b.anim === 'TRANSFORM'
          ? 'SYMBIOTE TRANSFORMING...'
          : (b.sonicStunTimer ?? 0) > 0
          ? 'SONIC STUNNED!'
          : b.webTimer > 0
          ? 'SNARED!'
          : b.shielding
          ? 'PARRY STANCE'
          : b.phase === 2
          ? `${b.name} [PHASE 2]`
          : b.name;
      ctx.fillText(status, cx, b.y - 10);
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const cx = p.x + p.w / 2;
    const footY = p.y + p.h;

    if (p.swingAnchor) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, p.y + 12);
      ctx.lineTo(p.swingAnchor.x, p.swingAnchor.y);
      ctx.stroke();
    }

    if (this.aegisShield) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, p.y + p.h / 2, 28 + Math.sin(this.worldTime * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const frame = this.pickPlayerSpriteFrame();

    if (this.assets?.spidermanSheet) {
      ctx.save();
      const wallVisualShift =
        p.onWall !== 0 && !p.grounded ? p.onWall * 3 : 0;
      ctx.translate(Math.round(cx + wallVisualShift), Math.round(footY));
      if (p.facing === -1) ctx.scale(-1, 1);
      // SPIDERMAN_FRAMES.wallClimb column is drawn facing LEFT in the source sheet,
      // opposite to wallCling (and all other sprites) which face RIGHT.
      if (p.action === 'WALL_CLIMB') ctx.scale(-1, 1);

      if (p.action === 'SWING') {
        ctx.rotate(-p.swingAngle * 0.35 * p.facing);
      }

      const scale = 0.94;
      const dw = Math.round(frame.w * scale);
      const dh = Math.round(frame.h * scale);

      ctx.drawImage(
        this.assets.spidermanSheet,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        Math.round(-dw / 2),
        Math.round(-dh),
        dw,
        dh
      );
      ctx.restore();
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }

    ctx.globalAlpha = 1;
  }

  private pickPlayerSpriteFrame(): SpriteRect {
    const p = this.player;
    const pick = (arr: readonly SpriteRect[], fps: number) =>
      arr[Math.floor(p.animTime * fps) % arr.length];

    switch (p.action) {
      case 'IDLE':
        return pick(SPIDERMAN_FRAMES.idle, 4);
      case 'RUN':
        return pick(SPIDERMAN_FRAMES.run, 13);
      case 'JUMP':
        return p.vy < -220 ? SPIDERMAN_FRAMES.jump[0] : SPIDERMAN_FRAMES.jump[1];
      case 'FALL':
        return pick(SPIDERMAN_FRAMES.fall, 7);
      case 'WALL_CLING':
        return SPIDERMAN_FRAMES.wallCling;
      case 'WALL_CLIMB':
        return pick(SPIDERMAN_FRAMES.wallClimb, 10);
      case 'SWING': {
        const norm = (p.swingAngle + 1.35) / 2.7;
        const idx = Math.max(
          0,
          Math.min(SPIDERMAN_FRAMES.swing.length - 1, Math.floor(norm * SPIDERMAN_FRAMES.swing.length))
        );
        return SPIDERMAN_FRAMES.swing[idx];
      }
      case 'ATTACK_1':
        return p.actionTimer > 0.11 ? SPIDERMAN_FRAMES.attack1[0] : SPIDERMAN_FRAMES.attack1[1];
      case 'ATTACK_2':
        return p.actionTimer > 0.1 ? SPIDERMAN_FRAMES.attack2[0] : SPIDERMAN_FRAMES.attack2[1];
      case 'ATTACK_3':
        return p.actionTimer > 0.15 ? SPIDERMAN_FRAMES.attack3[0] : SPIDERMAN_FRAMES.attack3[1];
      case 'WEB_SHOOT':
        return p.actionTimer > 0.12 ? SPIDERMAN_FRAMES.webShoot[0] : SPIDERMAN_FRAMES.webShoot[1];
      case 'CROUCH_REST':
        return SPIDERMAN_FRAMES.crouch;
      case 'HURT':
        return SPIDERMAN_FRAMES.hurt[0];
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    for (const pr of this.projectiles) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pr.x - Math.sign(pr.vx) * 20, pr.y);
      ctx.lineTo(pr.x, pr.y);
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderEnemyProjectiles(ctx: CanvasRenderingContext2D) {
    for (const ep of this.enemyProjectiles) {
      if (ep.kind === 'KUNAI') {
        ctx.save();
        ctx.translate(ep.x, ep.y);
        ctx.rotate(Math.atan2(ep.vy, ep.vx));
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-7, -3.5);
        ctx.lineTo(-7, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      } else if (ep.kind === 'EMERALD_ORB') {
        const frames = this.assets?.crystalFrames;
        if (frames && frames.length > 0) {
          const f = frames[Math.floor(this.worldTime * 14) % frames.length];
          ctx.drawImage(f, Math.round(ep.x - 11), Math.round(ep.y - 11), 22, 22);
        } else {
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (ep.kind === 'SYMBIOTE_GLOB') {
        ctx.save();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.36)';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ep.radius + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (ep.kind === 'DRONE_BOMB') {
        const bombStrip = this.assets?.drone.BOMB;
        if (bombStrip?.img) {
          const fw = bombStrip.img.width / bombStrip.frames;
          const fh = bombStrip.img.height;
          // Bomb strip frames 0..5 rotate smoothly from horizontal to nose-down vertical as it drops
          const norm = Math.max(0, Math.min(1, (ep.vy - 30) / 420));
          const frameIdx = Math.min(bombStrip.frames - 1, Math.floor(norm * bombStrip.frames));
          ctx.drawImage(
            bombStrip.img,
            frameIdx * fw,
            0,
            fw,
            fh,
            Math.round(ep.x - 14),
            Math.round(ep.y - 14),
            28,
            28
          );
        } else {
          ctx.save();
          ctx.translate(Math.round(ep.x), Math.round(ep.y));
          ctx.rotate(Math.atan2(ep.vy, ep.vx));
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.ellipse(0, 0, 9, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }
      } else {
        const vfx = this.assets?.energyVfxFrames;
        if (vfx && vfx.length > 0) {
          const f = vfx[Math.floor(this.worldTime * 20) % vfx.length];
          ctx.drawImage(f, Math.round(ep.x - 13), Math.round(ep.y - 10), 26, 20);
        } else {
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  private renderParticlesAndText(ctx: CanvasRenderingContext2D) {
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#020617';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }
}
