import { ArtifactId, ArtifactMeta } from './types';

export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ARTIFACT_CATALOG: Record<ArtifactId, ArtifactMeta> = {
  TITAN_WEAVE: {
    id: 'TITAN_WEAVE',
    name: 'Titan Weave Card',
    bonusText: 'Web-Binds last +40% longer & deal 1 impact dmg',
  },
  KINETIC_COIL: {
    id: 'KINETIC_COIL',
    name: 'Kinetic Coil Card',
    bonusText: '+1 combo finisher damage & faster web synth',
  },
  SHADOW_CLOAK: {
    id: 'SHADOW_CLOAK',
    name: 'Shadow Recon Card',
    bonusText: '+1x Ambush & Flank Crit Multiplier',
  },
  VITAL_SERUM: {
    id: 'VITAL_SERUM',
    name: 'Bio-Vital Card',
    bonusText: '+1 Max HP & immediate +2 HP recovery',
  },
  AEGIS_PLATE: {
    id: 'AEGIS_PLATE',
    name: 'Aegis Ward Card',
    bonusText: 'Grants an Energy Ward absorbing the next hit',
  },
  ARC_THRUSTER: {
    id: 'ARC_THRUSTER',
    name: 'Arc Thruster Card',
    bonusText: 'Boosts swing momentum & refills Web Fluid',
  },
};

// Verified exact bounding boxes on /assets/aistudio/download__47__d37da8df.png (666x468)
export const SPIDERMAN_FRAMES = {
  portrait: { x: 0, y: 1, w: 88, h: 88 },
  heroEmblem: { x: 5, y: 76, w: 102, h: 116 },
  idle: [
    { x: 92, y: 27, w: 50, h: 54 },
    { x: 144, y: 27, w: 45, h: 56 },
    { x: 193, y: 29, w: 41, h: 54 },
  ],
  run: [
    { x: 7, y: 197, w: 44, h: 65 },
    { x: 56, y: 193, w: 41, h: 65 },
    { x: 100, y: 192, w: 41, h: 63 },
    { x: 142, y: 191, w: 39, h: 65 },
    { x: 180, y: 194, w: 40, h: 63 },
    { x: 215, y: 192, w: 51, h: 63 },
  ],
  jump: [
    { x: 109, y: 89, w: 43, h: 96 },
    { x: 207, y: 89, w: 44, h: 73 },
    { x: 158, y: 101, w: 42, h: 51 },
  ],
  fall: [
    { x: 259, y: 106, w: 48, h: 41 },
    { x: 316, y: 103, w: 73, h: 44 },
  ],
  crouch: { x: 358, y: 40, w: 36, h: 41 },
  attack1: [
    { x: 238, y: 33, w: 53, h: 47 },
    { x: 288, y: 31, w: 66, h: 47 },
  ],
  attack2: [
    { x: 408, y: 42, w: 59, h: 38 },
    { x: 477, y: 32, w: 64, h: 55 },
  ],
  attack3: [
    { x: 59, y: 271, w: 63, h: 52 },
    { x: 276, y: 267, w: 79, h: 54 },
  ],
  webShoot: [
    { x: 384, y: 333, w: 48, h: 55 },
    { x: 445, y: 333, w: 62, h: 56 },
  ],
  swing: [
    { x: 13, y: 368, w: 62, h: 95 },
    { x: 80, y: 358, w: 76, h: 97 },
    { x: 134, y: 373, w: 55, h: 75 },
    { x: 188, y: 371, w: 40, h: 80 },
    { x: 237, y: 370, w: 40, h: 79 },
    { x: 272, y: 373, w: 52, h: 72 },
    { x: 313, y: 377, w: 60, h: 57 },
  ],
  wallCling: { x: 554, y: 3, w: 28, h: 87 },
  wallClimb: [
    { x: 625, y: 3, w: 26, h: 67 },
    { x: 629, y: 75, w: 26, h: 64 },
    { x: 623, y: 140, w: 26, h: 74 },
    { x: 623, y: 216, w: 26, h: 66 },
    { x: 630, y: 289, w: 29, h: 62 },
    { x: 625, y: 351, w: 26, h: 74 },
  ],
  hurt: [
    { x: 279, y: 196, w: 60, h: 54 },
    { x: 341, y: 216, w: 65, h: 37 },
  ],
} as const;

export const TILE_PATHS: Record<string, string> = {
  grassTopL: '/assets/aistudio/Tile_05_ad4dc885.png',
  grassTopM: '/assets/aistudio/Tile_01_61bd5eb1.png',
  grassTopR: '/assets/aistudio/Tile_02_3172029b.png',
  grassSolo: '/assets/aistudio/Tile_15_91dde23f.png',
  grassPlatL: '/assets/aistudio/Tile_38_a94c9790.png',
  grassPlatM: '/assets/aistudio/Tile_37_736e35c1.png',
  grassPlatR: '/assets/aistudio/Tile_39_8cae9efa.png',
  grassSoloFloat: '/assets/aistudio/Tile_46_2d4e54af.png',
  brickTopL: '/assets/aistudio/Tile_09_9a6bb729.png',
  brickTopM: '/assets/aistudio/Tile_10_d625a2c0.png',
  brickTopR: '/assets/aistudio/Tile_14_d841ceb7.png',
  brickFill: '/assets/aistudio/Tile_03_1a5b2799.png',
  brickWallL: '/assets/aistudio/Tile_13_308060db.png',
  brickWallR: '/assets/aistudio/Tile_17_d65ca015.png',
  brickCol: '/assets/aistudio/Tile_19_38df8fd4.png',
  brickGridTop: '/assets/aistudio/Tile_16_76695950.png',
  brickGridFill: '/assets/aistudio/Tile_18_5ce85738.png',
  brickGridL: '/assets/aistudio/Tile_12_e6be23c4.png',
  brickGridR: '/assets/aistudio/Tile_20_803becd0.png',
  brickPlatL: '/assets/aistudio/Tile_28_990d3d96.png',
  brickPlatM: '/assets/aistudio/Tile_30_82ec003d.png',
  brickPlatR: '/assets/aistudio/Tile_29_cc1a153d.png',
  brickSolo: '/assets/aistudio/Tile_24_25811efe.png',
  brickPillar: '/assets/aistudio/Tile_42_a063c0bb.png',
  brickBotL: '/assets/aistudio/Tile_21_dc70e904.png',
  brickBotM: '/assets/aistudio/Tile_22_4adce858.png',
  brickBotR: '/assets/aistudio/Tile_23_b475025c.png',
  // Steel / industrial girder variants (dark grid & IndustrialTile pack)
  steelTopL: '/assets/aistudio/Tile_52_68cf83c5.png',
  steelTopM: '/assets/aistudio/Tile_44_0a9e4000.png',
  steelTopR: '/assets/aistudio/Tile_53_0a74c130.png',
  steelFill: '/assets/aistudio/Tile_33_4c66f863.png',
  indTopL: '/assets/aistudio/IndustrialTile_04_490c1f21.png',
  indTopM: '/assets/aistudio/IndustrialTile_05_42ab5cf1.png',
  indTopR: '/assets/aistudio/IndustrialTile_06_312cac14.png',
  indSolo: '/assets/aistudio/IndustrialTile_29_88f33be4.png',
  indWallL: '/assets/aistudio/IndustrialTile_13_25c22b40.png',
  indFill: '/assets/aistudio/IndustrialTile_14_37f421b3.png',
  indWallR: '/assets/aistudio/IndustrialTile_15_4ffc5816.png',
  indBrace: '/assets/aistudio/IndustrialTile_36_e42c8b09.png',
  indHazard: '/assets/aistudio/IndustrialTile_35_50d857de.png',
  indPlat: '/assets/aistudio/IndustrialTile_27_0a7862c6.png',
};

export const GUI_PATHS = {
  titleLogo: '/assets/aistudio/spiderman_bbf4a7ca.png',
  menuBg: '/assets/aistudio/background_84e91b69.png',
  gameOverBg: '/assets/aistudio/GameOver_b9373a24.jpg',
  victoryBg: '/assets/aistudio/end_4a8dbabb.jpg',
  moon: '/assets/aistudio/moon_b3a80bc6.png',
  comboBadge: '/assets/aistudio/combo_f87455bc.png',
  maskIcon: '/assets/aistudio/Pixel_Art_Spider-Man_26b0d903.png',
  spiderLogo: '/assets/aistudio/spider-svgrepo-com_44932ab3.png',
  webOverlay: '/assets/aistudio/spiderman-web-svgrepo-com_5aa4ef27.png',
} as const;

// Supplied face-off art: red/blue hero portrait, purple symbiote portrait,
// and the third image kept as the layout/composition reference.
export const DIALOGUE_PATHS = {
  spiderMan: '/assets/dialogue/spiderman-faceoff.webp',
  venom: '/assets/dialogue/venom-faceoff.webp',
  reference: '/assets/dialogue/faceoff-reference.png',
} as const;

export const COMPUTER_PATHS = {
  deskPc: '/assets/aistudio/original-769f481c53b711fdcc153b7a8fce595b_fa3403ca.png',
  crt1: '/assets/aistudio/1_362f8558.png',
  crt2: '/assets/aistudio/2_8ed1f831.png',
  crt3: '/assets/aistudio/3_c4bd932d.png',
  crt4: '/assets/aistudio/4_93b7c48f.png',
  crt5: '/assets/aistudio/5_18c1cadd.png',
  display: '/assets/aistudio/Display_3a04f790.png',
  oscTiles: '/assets/aistudio/Oscilloscope_tiles_297ed11d.png',
  oscSine: '/assets/aistudio/Oscilloscope_sine_fa8472d2.png',
  oscSine2: '/assets/aistudio/Oscilloscope_sine2_9f50707d.png',
  loadingPart: '/assets/aistudio/Loading_part_72cb821d.png',
  folder: '/assets/aistudio/Folder_256b95db.png',
  folder2: '/assets/aistudio/Folder2_2b3f7d84.png',
  arrows: '/assets/aistudio/Arrows_fa5b3293.png',
  accessDenied: '/assets/aistudio/Access_denied_0641e8d3.png',
  accessGranted: '/assets/aistudio/Access_granted_a42af178.png',
} as const;

export interface StoryScene {
  id: number;
  image: string;
  tag: string;
  headline: string;
  caption: string;
}

export const STORY_SCENES: StoryScene[] = [
  {
    id: 1,
    image: '/assets/aistudio/scene1_c4104db4.jpg',
    tag: 'PANEL 01 · MIDTOWN WATCH',
    headline: 'A Shadow in the Rain',
    caption:
      'Peter scans the stormy skyline—Venom is loose across New York, stalking every rooftop.',
  },
  {
    id: 2,
    image: '/assets/aistudio/scene2_107721de.jpg',
    tag: 'PANEL 02 · BROKEN TRUCE',
    headline: 'An Unwelcome Reunion',
    caption:
      'Eddie Brock intercepts Spider-Man mid-patrol. Oscorp mercenaries and street gangs have locked down five sectors.',
  },
  {
    id: 3,
    image: '/assets/aistudio/scene3_ae81a18d.jpg',
    tag: 'PANEL 03 · SYMBIOTE RISING',
    headline: 'Dark Homecoming',
    caption:
      'The symbiote surges back to full strength atop St. Patrick’s Bell Tower, daring Spider-Man to climb.',
  },
  {
    id: 4,
    image: '/assets/aistudio/scene4_f46edc93.jpg',
    tag: 'PANEL 04 · THE GAUNTLET',
    headline: 'Five Sectors to Cross',
    caption:
      'Shinobi captains, Gorgon Medusa, and armed syndicate crews stand between Spider-Man and the Bell Tower.',
  },
  {
    id: 5,
    image: '/assets/aistudio/scene5_496bb9b7.jpg',
    tag: 'PANEL 05 · SPIDER-SENSE BLIND',
    headline: 'No Early Warning',
    caption:
      'Venom slips past Spider-Sense—only sharp web-binds, aerial flanks, and sonic bells can stun the symbiote.',
  },
  {
    id: 6,
    image: '/assets/aistudio/scene6_2a05bb40.jpg',
    tag: 'PANEL 06 · ROOFTOP RECON',
    headline: 'Into the Storm',
    caption:
      'Collect Oscorp Data Cores, crack chests for Artifact Cards, and stop Venom before midnight.',
  },
];

export const BG_LAYER_PATHS = {
  sky: '/assets/aistudio/1_de05fe40.png',
  far: '/assets/aistudio/2_1ccecb0c.png',
  midFar: '/assets/aistudio/3_59760e65.png',
  midNear: '/assets/aistudio/4_b5624024.png',
  near: '/assets/aistudio/5_47fb858f.png',
} as const;

export const BENCH_PATHS = {
  parkL: '/assets/aistudio/1_3667b400.png',
  parkR: '/assets/aistudio/2_53afcf79.png',
  lowL: '/assets/aistudio/3_893c9ab2.png',
  lowR: '/assets/aistudio/4_62f3281f.png',
};

export const ENEMY_SHEETS = {
  IDLE: { url: '/assets/aistudio/Idle_96824360.png', frames: 6 },
  WALK: { url: '/assets/aistudio/Walk_151c2acf.png', frames: 8 },
  RUN: { url: '/assets/aistudio/Run_2f8d4362.png', frames: 8 },
  JUMP: { url: '/assets/aistudio/Jump_ce1aa625.png', frames: 12 },
  ATTACK_1: { url: '/assets/aistudio/Attack_1_350f259c.png', frames: 6 },
  ATTACK_2: { url: '/assets/aistudio/Attack_2_e4c1d34d.png', frames: 4 },
  ATTACK_3: { url: '/assets/aistudio/Attack_3_af74503c.png', frames: 3 },
  HURT: { url: '/assets/aistudio/Hurt_6035b9be.png', frames: 2 },
  DEAD: { url: '/assets/aistudio/Dead_85cc2d38.png', frames: 3 },
  SHIELD: { url: '/assets/aistudio/Shield_374817b8.png', frames: 2 },
} as const;

export const BIKER_SHEETS = {
  IDLE: { url: '/assets/aistudio/Biker_idle_2e324514.png', frames: 4 },
  RUN: { url: '/assets/aistudio/Biker_run_740c4bd3.png', frames: 6 },
  ATTACK_1: { url: '/assets/aistudio/Biker_punch_a2be3c72.png', frames: 6 },
  ATTACK_2: { url: '/assets/aistudio/Biker_attack2_e81905a4.png', frames: 8 },
  ATTACK_3: { url: '/assets/aistudio/Biker_attack3_f773fce9.png', frames: 8 },
  HURT: { url: '/assets/aistudio/Biker_hurt_e9eb068c.png', frames: 2 },
  DEAD: { url: '/assets/aistudio/Biker_death_12ab0265.png', frames: 6 },
} as const;

export const PUNK_SHEETS = {
  IDLE: { url: '/assets/aistudio/Punk_idle_da00ad87.png', frames: 4 },
  RUN: { url: '/assets/aistudio/Punk_run_51cfcf9d.png', frames: 6 },
  ATTACK_1: { url: '/assets/aistudio/Punk_punch_c46cb6c6.png', frames: 6 },
  ATTACK_2: { url: '/assets/aistudio/Punk_attack2_c2168fd1.png', frames: 8 },
  ATTACK_3: { url: '/assets/aistudio/Punk_attack3_9eac529c.png', frames: 8 },
  HURT: { url: '/assets/aistudio/Punk_hurt_bc7b25ca.png', frames: 2 },
  DEAD: { url: '/assets/aistudio/Punk_death_40c5cb64.png', frames: 6 },
} as const;

export const SHINOBI_BOSS_SHEETS = {
  IDLE: { url: '/assets/aistudio/Idle_122bbd95.png', frames: 6 },
  WALK: { url: '/assets/aistudio/Walk_4d9c7eeb.png', frames: 8 },
  RUN: { url: '/assets/aistudio/Run_5a0b4b48.png', frames: 8 },
  JUMP: { url: '/assets/aistudio/Jump_71f99659.png', frames: 12 },
  SHIELD: { url: '/assets/aistudio/Shield_e68f73fc.png', frames: 4 },
  ATTACK_1: { url: '/assets/aistudio/Attack_1_f69071eb.png', frames: 5 },
  ATTACK_2: { url: '/assets/aistudio/Attack_2_e8c308c7.png', frames: 3 },
  ATTACK_3: { url: '/assets/aistudio/Attack_3_8d953d58.png', frames: 4 },
  HURT: { url: '/assets/aistudio/Hurt_e5cd1e7d.png', frames: 2 },
  DEAD: { url: '/assets/aistudio/Dead_80f235f6.png', frames: 4 },
} as const;

export const GORGON_BOSS_SHEETS = {
  IDLE: { url: '/assets/aistudio/Idle_931fdedf.png', frames: 7 },
  IDLE_2: { url: '/assets/aistudio/Idle_2_a88305dd.png', frames: 5 },
  WALK: { url: '/assets/aistudio/Walk_e110fbc0.png', frames: 13 },
  RUN: { url: '/assets/aistudio/Run_d676d5d1.png', frames: 7 },
  ATTACK_1: { url: '/assets/aistudio/Attack_1_2d3f257f.png', frames: 16 },
  ATTACK_2: { url: '/assets/aistudio/Attack_2_d633cfb3.png', frames: 7 },
  ATTACK_3: { url: '/assets/aistudio/Attack_3_5695d934.png', frames: 10 },
  SPECIAL: { url: '/assets/aistudio/Special_8289061d.png', frames: 5 },
  HURT: { url: '/assets/aistudio/Hurt_590ca585.png', frames: 3 },
  DEAD: { url: '/assets/aistudio/Dead_451c0a4f.png', frames: 3 },
} as const;

export const DRONE_SHEETS = {
  WALK_SCAN: { url: '/assets/aistudio/Walk_scan_61764113.png', frames: 8 },
  BOMB: { url: '/assets/aistudio/Bomb_df3d009e.png', frames: 6 },
} as const;

export const VENOM_SHEET_URL = '/assets/aistudio/Venom_d81956cc.png';

// Exact verified bounding boxes on /assets/aistudio/Venom_d81956cc.png (736x4668, transparent RGBA)
export const VENOM_FRAMES: Record<string, readonly SpriteRect[]> = {
  transform: [
    // Band 00 (Eddie Brock -> Symbiote creeping)
    { x: 5, y: 8, w: 68, h: 91 },
    { x: 90, y: 8, w: 68, h: 91 },
    { x: 177, y: 8, w: 68, h: 91 },
    { x: 263, y: 4, w: 69, h: 95 },
    { x: 349, y: 8, w: 69, h: 91 },
    { x: 431, y: 8, w: 72, h: 91 },
    { x: 517, y: 8, w: 71, h: 91 },
    { x: 605, y: 8, w: 74, h: 91 },
    // Band 01 (Full Symbiote engulfing -> Venom roar)
    { x: 4, y: 105, w: 72, h: 90 },
    { x: 89, y: 105, w: 70, h: 90 },
    { x: 169, y: 105, w: 70, h: 90 },
    { x: 252, y: 105, w: 69, h: 90 },
    { x: 334, y: 105, w: 70, h: 90 },
    { x: 416, y: 105, w: 69, h: 90 },
    { x: 494, y: 105, w: 69, h: 90 },
    { x: 577, y: 105, w: 70, h: 90 },
    { x: 659, y: 106, w: 67, h: 89 },
    // Band 02 (Settling into lethal crouch)
    { x: 2, y: 202, w: 80, h: 76 },
    { x: 102, y: 212, w: 85, h: 65 },
    { x: 201, y: 218, w: 88, h: 57 },
  ],
  idle: [
    { x: 2, y: 318, w: 82, h: 74 },
    { x: 91, y: 324, w: 89, h: 68 },
    { x: 191, y: 326, w: 94, h: 66 },
    { x: 300, y: 333, w: 95, h: 59 },
    { x: 413, y: 334, w: 95, h: 58 },
    { x: 526, y: 335, w: 95, h: 57 },
    { x: 638, y: 336, w: 88, h: 56 },
  ],
  idle2: [
    { x: 3, y: 418, w: 85, h: 55 },
    { x: 105, y: 417, w: 81, h: 56 },
    { x: 208, y: 414, w: 76, h: 59 },
    { x: 320, y: 411, w: 73, h: 62 },
    { x: 428, y: 407, w: 77, h: 66 },
    { x: 543, y: 403, w: 77, h: 65 },
  ],
  walk: [
    { x: 2, y: 1788, w: 94, h: 71 },
    { x: 113, y: 1788, w: 84, h: 71 },
    { x: 212, y: 1787, w: 76, h: 70 },
    { x: 303, y: 1786, w: 61, h: 70 },
    { x: 375, y: 1786, w: 80, h: 70 },
    { x: 471, y: 1786, w: 94, h: 71 },
    { x: 577, y: 1785, w: 82, h: 72 },
    { x: 672, y: 1786, w: 62, h: 71 },
  ],
  run: [
    { x: 2, y: 1993, w: 79, h: 76 },
    { x: 100, y: 1992, w: 68, h: 77 },
    { x: 186, y: 1991, w: 64, h: 78 },
    { x: 269, y: 1993, w: 77, h: 76 },
    { x: 364, y: 1993, w: 87, h: 76 },
    { x: 466, y: 1993, w: 74, h: 74 },
    { x: 559, y: 1993, w: 57, h: 73 },
    { x: 632, y: 1993, w: 74, h: 74 },
  ],
  jump: [
    { x: 1, y: 3361, w: 70, h: 55 },
    { x: 126, y: 3320, w: 83, h: 96 },
    { x: 216, y: 3314, w: 80, h: 100 },
    { x: 342, y: 3325, w: 95, h: 68 },
    { x: 444, y: 3323, w: 83, h: 65 },
    { x: 537, y: 3323, w: 72, h: 54 },
  ],
  attack1: [
    { x: 1, y: 516, w: 83, h: 59 },
    { x: 102, y: 516, w: 134, h: 59 },
    { x: 250, y: 512, w: 91, h: 63 },
  ],
  attack2: [
    { x: 2, y: 656, w: 97, h: 63 },
    { x: 112, y: 646, w: 78, h: 73 },
    { x: 205, y: 607, w: 101, h: 112 },
    { x: 321, y: 614, w: 101, h: 103 },
    { x: 439, y: 610, w: 72, h: 108 },
    { x: 532, y: 615, w: 69, h: 104 },
    { x: 619, y: 646, w: 76, h: 73 },
  ],
  attack3: [
    { x: 2, y: 786, w: 82, h: 77 },
    { x: 95, y: 782, w: 89, h: 81 },
    { x: 207, y: 778, w: 161, h: 85 },
    { x: 398, y: 802, w: 195, h: 61 },
    { x: 2, y: 890, w: 178, h: 66 },
    { x: 205, y: 878, w: 127, h: 78 },
    { x: 351, y: 882, w: 78, h: 74 },
  ],
  special: [
    { x: 3, y: 1335, w: 86, h: 72 },
    { x: 107, y: 1321, w: 96, h: 86 },
    { x: 215, y: 1319, w: 95, h: 88 },
    { x: 317, y: 1320, w: 127, h: 87 },
    { x: 459, y: 1320, w: 132, h: 87 },
    { x: 606, y: 1296, w: 128, h: 111 },
    { x: 2, y: 1426, w: 129, h: 106 },
    { x: 148, y: 1428, w: 138, h: 104 },
    { x: 312, y: 1425, w: 152, h: 107 },
    { x: 481, y: 1425, w: 154, h: 107 },
    { x: 1, y: 1540, w: 154, h: 101 },
    { x: 162, y: 1543, w: 152, h: 98 },
    { x: 322, y: 1552, w: 124, h: 89 },
  ],
  hurt: [
    { x: 4, y: 2197, w: 79, h: 71 },
    { x: 103, y: 2218, w: 71, h: 52 },
  ],
  dead: [
    { x: 2, y: 4554, w: 74, h: 65 },
    { x: 127, y: 4580, w: 95, h: 39 },
    { x: 229, y: 4580, w: 108, h: 39 },
    { x: 347, y: 4582, w: 124, h: 37 },
    { x: 479, y: 4580, w: 109, h: 40 },
    { x: 600, y: 4579, w: 96, h: 40 },
    { x: 2, y: 4627, w: 114, h: 39 },
  ],
};

export const PROP_PATHS = {
  card: '/assets/aistudio/Card_72339bfc.png', // 192x24 -> 8 frames (24x24)
  chestOpen: '/assets/aistudio/Chest_open_8d1834aa.png', // 222x22 -> 7 frames (30x22, stride 32)
  money: '/assets/aistudio/Money_cd295133.png', // 144x24 -> 6 frames (24x24)
  fountain: '/assets/aistudio/Fountain_cf7a794e.png', // 288x72 -> 4 frames (72x72)
} as const;

export const CRYSTAL_FRAME_PATHS = [
  '/assets/aistudio/1_a0a43b4f.png',
  '/assets/aistudio/2_166119b8.png',
  '/assets/aistudio/3_9cd31dca.png',
  '/assets/aistudio/4_f70a74e7.png',
  '/assets/aistudio/5_40d67dd1.png',
  '/assets/aistudio/6_40f10215.png',
] as const;

export const ENERGY_VFX_PATHS = [
  '/assets/aistudio/1_6797ebe7.png',
  '/assets/aistudio/2_43f40de7.png',
  '/assets/aistudio/3_2fad11c0.png',
  '/assets/aistudio/4_766fd5af.png',
  '/assets/aistudio/5_5b7036f9.png',
  '/assets/aistudio/6_c15850a6.png',
  '/assets/aistudio/7_fb1efe60.png',
  '/assets/aistudio/8_f49ea571.png',
  '/assets/aistudio/9_5a47b0af.png',
  '/assets/aistudio/10_732e0f3c.png',
  '/assets/aistudio/11_ee40bd92.png',
  '/assets/aistudio/12_12e5a085.png',
  '/assets/aistudio/13_a96815d9.png',
  '/assets/aistudio/14_17eb24ad.png',
  '/assets/aistudio/15_73e3f77c.png',
] as const;

export interface StripAsset {
  img: HTMLImageElement;
  frames: number;
}

export interface OptionalStripAsset {
  img: HTMLImageElement | null;
  frames: number;
}

export interface LoadedAssets {
  spidermanSheet: HTMLCanvasElement;
  titleLogo: HTMLImageElement;
  moon: HTMLImageElement;
  comboBadge: HTMLImageElement;
  maskIcon: HTMLImageElement;
  spiderLogo: HTMLImageElement;
  webOverlay: HTMLImageElement;
  venomSheet: HTMLImageElement;
  bgLayers: Record<keyof typeof BG_LAYER_PATHS, HTMLImageElement>;
  tiles: Record<string, HTMLImageElement>;
  benches: Record<keyof typeof BENCH_PATHS, HTMLImageElement>;
  enemies: Record<keyof typeof ENEMY_SHEETS, StripAsset>;
  biker: Record<keyof typeof BIKER_SHEETS, StripAsset>;
  punk: Record<keyof typeof PUNK_SHEETS, StripAsset>;
  shinobiBoss: Record<keyof typeof SHINOBI_BOSS_SHEETS, StripAsset>;
  gorgonBoss: Record<keyof typeof GORGON_BOSS_SHEETS, StripAsset>;
  drone: Record<keyof typeof DRONE_SHEETS, OptionalStripAsset>;
  props: Record<keyof typeof PROP_PATHS, HTMLImageElement>;
  computer: Record<keyof typeof COMPUTER_PATHS, HTMLImageElement>;
  crystalFrames: HTMLImageElement[];
  energyVfxFrames: HTMLImageElement[];
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function loadOptionalImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadStripRecord<T extends Record<string, { url: string; frames: number }>>(
  record: T
): Promise<Record<keyof T, StripAsset>> {
  const entries = await Promise.all(
    Object.entries(record).map(async ([k, cfg]) => [
      k,
      { img: await loadImage(cfg.url), frames: cfg.frames },
    ] as const)
  );
  return Object.fromEntries(entries) as Record<keyof T, StripAsset>;
}

async function loadOptionalStripRecord<T extends Record<string, { url: string; frames: number }>>(
  record: T
): Promise<Record<keyof T, OptionalStripAsset>> {
  const entries = await Promise.all(
    Object.entries(record).map(async ([k, cfg]) => [
      k,
      { img: await loadOptionalImage(cfg.url), frames: cfg.frames },
    ] as const)
  );
  return Object.fromEntries(entries) as Record<keyof T, OptionalStripAsset>;
}

/**
 * Removes the white sheet background using border flood-fill so Spider-Man's white eyes
 * (enclosed inside black mask borders) remain crisp and intact.
 */
function keyOutSpidermanBackground(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const w = canvas.width;
  const h = canvas.height;
  const visited = new Uint8Array(w * h);

  const isBg = (idx: number) => {
    const r = data[idx * 4];
    const g = data[idx * 4 + 1];
    const b = data[idx * 4 + 2];
    const a = data[idx * 4 + 3];
    return a === 0 || (r > 236 && g > 236 && b > 236);
  };

  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && isBg(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }
  for (const [sx, sy] of [
    [120, 10],
    [300, 150],
    [500, 280],
    [500, 420],
  ]) {
    if (sx < w && sy < h) pushIfBg(sx, sy);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx / w) | 0;

    if (x > 0) pushIfBg(x - 1, y);
    if (x + 1 < w) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y + 1 < h) pushIfBg(x, y + 1);
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (!visited[idx]) {
        const r = data[idx * 4];
        const g = data[idx * 4 + 1];
        const b = data[idx * 4 + 2];
        if (r > 220 && g > 220 && b > 220) {
          const touchesBg =
            visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
          if (touchesBg) {
            data[idx * 4 + 3] = 0;
          }
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export async function loadAllGameAssets(): Promise<LoadedAssets> {
  const spideyRaw = await loadImage('/assets/aistudio/download__47__d37da8df.png');
  const spidermanSheet = keyOutSpidermanBackground(spideyRaw);

  const [
    titleLogo,
    moon,
    comboBadge,
    maskIcon,
    spiderLogo,
    webOverlay,
    venomSheet,
    bgLayerEntries,
    tileEntries,
    benchEntries,
    enemies,
    biker,
    punk,
    shinobiBoss,
    gorgonBoss,
    drone,
    propEntries,
    computerEntries,
    crystalFrames,
    energyVfxFrames,
  ] = await Promise.all([
    loadImage(GUI_PATHS.titleLogo),
    loadImage(GUI_PATHS.moon),
    loadImage(GUI_PATHS.comboBadge),
    loadImage(GUI_PATHS.maskIcon),
    loadImage(GUI_PATHS.spiderLogo),
    loadImage(GUI_PATHS.webOverlay),
    loadImage(VENOM_SHEET_URL),
    Promise.all(
      Object.entries(BG_LAYER_PATHS).map(async ([k, url]) => [k, await loadImage(url)] as const)
    ),
    Promise.all(
      Object.entries(TILE_PATHS).map(async ([k, url]) => [k, await loadImage(url)] as const)
    ),
    Promise.all(
      Object.entries(BENCH_PATHS).map(async ([k, url]) => [k, await loadImage(url)] as const)
    ),
    loadStripRecord(ENEMY_SHEETS),
    loadStripRecord(BIKER_SHEETS),
    loadStripRecord(PUNK_SHEETS),
    loadStripRecord(SHINOBI_BOSS_SHEETS),
    loadStripRecord(GORGON_BOSS_SHEETS),
    loadOptionalStripRecord(DRONE_SHEETS),
    Promise.all(
      Object.entries(PROP_PATHS).map(async ([k, url]) => [k, await loadImage(url)] as const)
    ),
    Promise.all(
      Object.entries(COMPUTER_PATHS).map(async ([k, url]) => [k, await loadImage(url)] as const)
    ),
    Promise.all(CRYSTAL_FRAME_PATHS.map((url) => loadImage(url))),
    Promise.all(ENERGY_VFX_PATHS.map((url) => loadImage(url))),
  ]);

  const bgLayers = Object.fromEntries(bgLayerEntries) as Record<
    keyof typeof BG_LAYER_PATHS,
    HTMLImageElement
  >;
  const tiles = Object.fromEntries(tileEntries);
  const benches = Object.fromEntries(benchEntries) as Record<
    keyof typeof BENCH_PATHS,
    HTMLImageElement
  >;
  const props = Object.fromEntries(propEntries) as Record<
    keyof typeof PROP_PATHS,
    HTMLImageElement
  >;
  const computer = Object.fromEntries(computerEntries) as Record<
    keyof typeof COMPUTER_PATHS,
    HTMLImageElement
  >;

  return {
    spidermanSheet,
    titleLogo,
    moon,
    comboBadge,
    maskIcon,
    spiderLogo,
    webOverlay,
    venomSheet,
    bgLayers,
    tiles,
    benches,
    enemies,
    biker,
    punk,
    shinobiBoss,
    gorgonBoss,
    drone,
    props,
    computer,
    crystalFrames,
    energyVfxFrames,
  };
}
