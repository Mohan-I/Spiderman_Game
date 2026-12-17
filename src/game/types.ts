export type GameState =
  | 'TITLE_MENU'
  | 'STORY_INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'SECTOR_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type PlayerActionState =
  | 'IDLE'
  | 'RUN'
  | 'JUMP'
  | 'FALL'
  | 'WALL_CLING'
  | 'WALL_CLIMB'
  | 'SWING'
  | 'ATTACK_1'
  | 'ATTACK_2'
  | 'ATTACK_3'
  | 'WEB_SHOOT'
  | 'CROUCH_REST'
  | 'HURT';

export type EnemyAnimState =
  | 'IDLE'
  | 'WALK'
  | 'RUN'
  | 'SHIELD'
  | 'ATTACK_1'
  | 'ATTACK_2'
  | 'ATTACK_3'
  | 'HURT'
  | 'DEAD';

export type BossAnimState =
  | 'TRANSFORM'
  | 'IDLE'
  | 'IDLE_2'
  | 'WALK'
  | 'RUN'
  | 'JUMP'
  | 'SHIELD'
  | 'ATTACK_1'
  | 'ATTACK_2'
  | 'ATTACK_3'
  | 'SPECIAL'
  | 'HURT'
  | 'DEAD';

export type EnemyAlertState = 'PATROL' | 'SUSPICIOUS' | 'ALERT' | 'WEBBED';

export type ArtifactId =
  | 'TITAN_WEAVE'
  | 'KINETIC_COIL'
  | 'SHADOW_CLOAK'
  | 'VITAL_SERUM'
  | 'AEGIS_PLATE'
  | 'ARC_THRUSTER';

export interface ArtifactMeta {
  id: ArtifactId;
  name: string;
  bonusText: string;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TileDef {
  col: number;
  row: number;
  tileKey: string;
  solid: boolean;
  oneWay?: boolean;
  hazard?: boolean;
}

export interface WebAnchor {
  id: string;
  x: number;
  y: number;
  label?: string;
}

export type CollectibleKind =
  | 'DATA_CORE'
  | 'SPIDER_EMBLEM'
  | 'WEB_CANISTER'
  | 'MED_KIT'
  | 'ARTIFACT_CARD'
  | 'MONEY'
  | 'EMERALD_CRYSTAL';

export interface Collectible {
  id: string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  kind: CollectibleKind;
  collected: boolean;
  bobOffset: number;
  secret?: boolean;
  artifactId?: ArtifactId;
  grounded?: boolean;
}

export interface ChestEntity {
  id: string;
  x: number;
  y: number;
  state: 'CLOSED' | 'OPENING' | 'OPENED';
  animTime: number;
  reward: 'ARTIFACT_CARD' | 'MONEY_STASH' | 'SUPPLY_PACK';
  artifactId?: ArtifactId;
  secret?: boolean;
}

export interface BenchSpot {
  id: string;
  x: number;
  y: number;
  variant: 'park' | 'low';
  used: boolean;
}

export interface FountainSpot {
  id: string;
  x: number;
  y: number;
  used: boolean;
}

export interface LaunchVent {
  id: string;
  x: number;
  y: number;
  w: number;
  powerY: number;
  powerX?: number;
  cooldown: number;
}

export interface BreakableCrate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  broken: boolean;
  reward: 'MONEY' | 'MED_KIT' | 'WEB_CANISTER';
}

export interface SecurityTerminal {
  id: string;
  x: number;
  y: number;
  gateId: string;
  activated: boolean;
  label: string;
}

export interface LaserGate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
}

export interface SonicSpeaker {
  id: string;
  x: number;
  y: number;
  cooldown: number;
  pulseTimer: number;
}

export type EnemyFaction = 'SAMURAI' | 'BIKER' | 'PUNK';

export interface EnemyEntity {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  patrolMinX: number;
  patrolMaxX: number;
  anim: EnemyAnimState;
  animTime: number;
  alertState: EnemyAlertState;
  alertTimer: number;
  webTimer: number;
  attackCooldown: number;
  attackPhase: number;
  hitFlashTimer: number;
  deadTimer: number;
  shielding: boolean;
  sightRange: number;
  archetype: 'SENTRY' | 'GUARD' | 'CAPTAIN';
  faction?: EnemyFaction;
}

export type BossKind = 'SHINOBI_BOSS' | 'GORGON_BOSS' | 'VENOM_BOSS';

export interface BossConfig {
  id: string;
  name: string;
  title: string;
  kind: BossKind;
  x: number;
  y: number;
  w: number;
  h: number;
  arenaMinX: number;
  arenaMaxX: number;
  triggerX: number;
  hp: number;
  rewardArtifact: ArtifactId;
}

export interface BossEntity extends BossConfig {
  vx: number;
  vy: number;
  facing: 1 | -1;
  maxHp: number;
  grounded: boolean;
  groundY: number;
  active: boolean;
  defeated: boolean;
  phase: 1 | 2;
  anim: BossAnimState;
  animTime: number;
  stateTimer: number;
  actionCooldown: number;
  specialCooldown: number;
  attackHitDone: boolean;
  webTimer: number;
  hitFlashTimer: number;
  deadTimer: number;
  shielding: boolean;
  gazeWarningTimer: number;
  lootDropped: boolean;
  transformed?: boolean;
  sonicStunTimer?: number;
}

export interface DroneEntity {
  id: string;
  anchorId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  homeX: number;
  homeY: number;
  vx: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  animTime: number;
  bombCooldown: number;
  telegraphTimer: number;
  webTimer: number;
  hitFlashTimer: number;
  destroyed: boolean;
}

export interface WebProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface EnemyProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: 'KUNAI' | 'VENOM_ORB' | 'EMERALD_ORB' | 'SYMBIOTE_GLOB' | 'DRONE_BOMB';
  damage: number;
  radius: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SectorConfig {
  id: number;
  name: string;
  subtitle: string;
  cols: number;
  rows: number;
  tileSize: number;
  spawn: { x: number; y: number };
  exit: { x: number; y: number; w: number; h: number };
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  tiles: TileDef[];
  anchors: WebAnchor[];
  collectibles: Collectible[];
  chests: ChestEntity[];
  benches: BenchSpot[];
  fountains: FountainSpot[];
  vents?: LaunchVent[];
  crates?: BreakableCrate[];
  terminals?: SecurityTerminal[];
  laserGates?: LaserGate[];
  sonicSpeakers?: SonicSpeaker[];
  enemies: Omit<
    EnemyEntity,
    | 'anim'
    | 'animTime'
    | 'alertState'
    | 'alertTimer'
    | 'webTimer'
    | 'attackCooldown'
    | 'attackPhase'
    | 'hitFlashTimer'
    | 'deadTimer'
    | 'shielding'
    | 'vx'
    | 'vy'
  >[];
  boss: BossConfig;
  hints: { x: number; y: number; text: string }[];
}

export type UpgradeId = 'MAX_HP' | 'MAX_WEB' | 'FAST_RECHARGE' | 'STEALTH_DMG';

export type DialogueSpeaker = 'SPIDER-MAN' | 'VENOM' | 'NARRATOR';

export interface DialogueLine {
  speaker: DialogueSpeaker;
  text: string;
  tone?: 'normal' | 'sharp' | 'internal';
}

export interface DialogueSnapshot {
  id: string;
  title: string;
  subtitle: string;
  lines: DialogueLine[];
  index: number;
}

export interface HudSnapshot {
  gameState: GameState;
  sectorIndex: number;
  sectorCount: number;
  sectorName: string;
  sectorSubtitle: string;
  hp: number;
  maxHp: number;
  aegisShield: boolean;
  webAmmo: number;
  maxWebAmmo: number;
  webRechargeProgress: number;
  coresCollected: number;
  coresTotal: number;
  emblemsCollected: number;
  emblemsTotal: number;
  artifacts: ArtifactId[];
  chestsOpened: number;
  chestsTotal: number;
  bossesDefeated: number;
  activeBoss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2;
    kind: BossKind;
    webbed: boolean;
    transforming?: boolean;
  } | null;
  dialogue: DialogueSnapshot | null;
  sectorBossDefeated: boolean;
  score: number;
  combo: number;
  stealthTakedowns: number;
  sectorTime: number;
  totalTime: number;
  spiderSenseCooldown: number;
  spiderSenseActive: boolean;
  exitUnlocked: boolean;
  activePrompt: string | null;
  muted: boolean;
  assetsReady: boolean;
  failReason: string;
  appliedUpgrades: UpgradeId[];
}
