import {
  BenchSpot,
  BreakableCrate,
  ChestEntity,
  Collectible,
  FountainSpot,
  LaserGate,
  LaunchVent,
  SectorConfig,
  SecurityTerminal,
  SonicSpeaker,
  TileDef,
  WebAnchor,
} from './types';

const TS = 32;

class MapBuilder {
  private map = new Map<string, TileDef>();
  public readonly cols: number;
  public readonly rows: number;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
  }

  public setTile(col: number, row: number, tileKey: string, solid = true, oneWay = false) {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return;
    this.map.set(`${col},${row}`, { col, row, tileKey, solid, oneWay });
  }

  public addGrassBlock(colStart: number, colEnd: number, rowTop: number, rowBottom: number) {
    for (let r = rowTop; r <= rowBottom; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        let key = 'brickFill';
        if (r === rowTop) {
          if (colStart === colEnd) key = 'grassSolo';
          else if (c === colStart) key = 'grassTopL';
          else if (c === colEnd) key = 'grassTopR';
          else key = 'grassTopM';
        } else {
          if (c === colStart) key = 'brickWallL';
          else if (c === colEnd) key = 'brickWallR';
          else key = 'brickFill';
        }
        this.setTile(c, r, key, true, false);
      }
    }
  }

  public addBrickBlock(colStart: number, colEnd: number, rowTop: number, rowBottom: number) {
    for (let r = rowTop; r <= rowBottom; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        let key = 'brickGridFill';
        if (r === rowTop) {
          if (colStart === colEnd) key = 'brickSolo';
          else if (c === colStart) key = 'brickTopL';
          else if (c === colEnd) key = 'brickTopR';
          else key = 'brickTopM';
        } else if (r === rowBottom) {
          if (c === colStart) key = 'brickBotL';
          else if (c === colEnd) key = 'brickBotR';
          else key = 'brickBotM';
        } else {
          if (c === colStart) key = 'brickWallL';
          else if (c === colEnd) key = 'brickWallR';
          else key = 'brickGridFill';
        }
        this.setTile(c, r, key, true, false);
      }
    }
  }

  public addSteelBlock(colStart: number, colEnd: number, rowTop: number, rowBottom: number) {
    for (let r = rowTop; r <= rowBottom; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        let key = 'indFill';
        if (r === rowTop) {
          if (colStart === colEnd) key = 'indSolo';
          else if (c === colStart) key = 'indTopL';
          else if (c === colEnd) key = 'indTopR';
          else if ((c - colStart) % 4 === 2) key = 'indBrace';
          else key = 'indTopM';
        } else {
          if (c === colStart) key = 'indWallL';
          else if (c === colEnd) key = 'indWallR';
          else if (r === rowTop + 1 && (c - colStart) % 5 === 0) key = 'indHazard';
          else key = 'indFill';
        }
        this.setTile(c, r, key, true, false);
      }
    }
  }

  public addPlatform(
    colStart: number,
    colEnd: number,
    row: number,
    style: 'grass' | 'brick' | 'industrial' = 'brick',
    oneWay = true
  ) {
    for (let c = colStart; c <= colEnd; c++) {
      let key: string;
      if (style === 'industrial') {
        key = 'indPlat';
      } else if (colStart === colEnd) {
        key = style === 'grass' ? 'grassSoloFloat' : 'brickSolo';
      } else if (c === colStart) {
        key = style === 'grass' ? 'grassPlatL' : 'brickPlatL';
      } else if (c === colEnd) {
        key = style === 'grass' ? 'grassPlatR' : 'brickPlatR';
      } else {
        key = style === 'grass' ? 'grassPlatM' : 'brickPlatM';
      }
      this.setTile(c, row, key, true, oneWay);
    }
  }

  public addWallPillar(col: number, rowTop: number, rowBottom: number) {
    for (let r = rowTop; r <= rowBottom; r++) {
      const key = r === rowTop ? 'brickSolo' : 'brickCol';
      this.setTile(col, r, key, true, false);
    }
  }

  public build(): TileDef[] {
    return Array.from(this.map.values());
  }
}

function buildSector1(): SectorConfig {
  const cols = 100;
  const rows = 22;
  const b = new MapBuilder(cols, rows);

  // Left boundary wall (climbable)
  b.addWallPillar(0, 2, 21);

  // Starting Park Terrace
  b.addGrassBlock(1, 16, 17, 21);
  b.addPlatform(2, 6, 7, 'grass', true);
  b.addBrickBlock(11, 13, 12, 16);
  b.addPlatform(15, 29, 9, 'brick', true);

  // Mid courtyard (Low route)
  b.addGrassBlock(18, 34, 18, 21);
  b.addBrickBlock(23, 27, 14, 17);
  b.addPlatform(18, 21, 12, 'brick', true); // extra step-up route to mid rooftops

  // Street Canyon Gap (cols 35..43)
  b.addPlatform(36, 41, 19, 'brick', true);
  b.addPlatform(37, 40, 12, 'grass', true);

  // Neon Gang Rooftop District (cols 44..60)
  b.addGrassBlock(44, 60, 17, 21);
  b.addPlatform(46, 56, 10, 'brick', true);
  b.addBrickBlock(57, 60, 13, 16);
  b.addPlatform(61, 63, 14, 'brick', true); // bridge into promenade for smoother flow

  // Expanded Overpass Promenade (cols 62..74)
  b.addGrassBlock(62, 74, 17, 21);
  b.addPlatform(64, 71, 10, 'brick', true);

  // East Viaduct & Kurogane Boss Arena (cols 76..98)
  b.addGrassBlock(76, 98, 17, 21);
  b.addBrickBlock(77, 79, 10, 16); // Arena west watchtower
  b.addPlatform(82, 90, 10, 'brick', true); // Arena overhead rafters
  b.addGrassBlock(93, 98, 14, 16); // Extraction terrace
  b.addWallPillar(99, 2, 21);

  const anchors: WebAnchor[] = [
    { id: 's1-a1', x: 14 * TS, y: 5.5 * TS, label: 'Streetlight Crane' },
    { id: 's1-a2', x: 24 * TS, y: 4.5 * TS, label: 'Viaduct Beam' },
    { id: 's1-a3', x: 35 * TS, y: 6.5 * TS, label: 'Overpass Gantry' },
    { id: 's1-a4', x: 42 * TS, y: 6.5 * TS, label: 'East Signpost' },
    { id: 's1-a5', x: 52 * TS, y: 5 * TS, label: 'Billboard Truss' },
    { id: 's1-a6', x: 61 * TS, y: 7.5 * TS, label: 'Midway Cable' },
    { id: 's1-a7', x: 67.5 * TS, y: 5 * TS, label: 'Promenade Truss' },
    { id: 's1-a8', x: 86 * TS, y: 4.5 * TS, label: 'Arena Overhead Beam' },
  ];

  // Every bench verified cleanly grounded on solid ground with no wall overlap
  const benches: BenchSpot[] = [
    { id: 's1-b1', x: 5.5 * TS, y: 17 * TS, variant: 'park', used: false },
    { id: 's1-b2', x: 47 * TS, y: 17 * TS, variant: 'low', used: false },
    { id: 's1-b3', x: 65.5 * TS, y: 17 * TS, variant: 'park', used: false },
  ];

  const fountains: FountainSpot[] = [
    { id: 's1-f1', x: 30.5 * TS, y: 18 * TS, used: false },
  ];

  const chests: ChestEntity[] = [
    {
      id: 's1-ch1',
      x: 4.2 * TS,
      y: 7 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'ARTIFACT_CARD',
      artifactId: 'TITAN_WEAVE',
      secret: true,
    },
    {
      id: 's1-ch2',
      x: 38.5 * TS,
      y: 19 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'MONEY_STASH',
      secret: true,
    },
    {
      id: 's1-ch3',
      x: 78 * TS,
      y: 10 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'SUPPLY_PACK',
    },
  ];

  const collectibles: Collectible[] = [
    // 3 Required Data Cores
    { id: 's1-c1', x: 25 * TS, y: 12.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 0 },
    { id: 's1-c2', x: 51 * TS, y: 8.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 1.5 },
    { id: 's1-c3', x: 86 * TS, y: 8.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 3.1 },
    // Secret Emblems & Crystal
    { id: 's1-e1', x: 12 * TS, y: 10.8 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 0.7, secret: true },
    { id: 's1-e2', x: 38.5 * TS, y: 10.8 * TS, kind: 'EMERALD_CRYSTAL', collected: false, bobOffset: 2.2, secret: true },
    { id: 's1-e3', x: 67.5 * TS, y: 8.8 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 4.0, secret: true },
    // Money
    { id: 's1-mn1', x: 19 * TS, y: 7.8 * TS, kind: 'MONEY', collected: false, bobOffset: 0.4 },
    { id: 's1-mn2', x: 22.5 * TS, y: 7.8 * TS, kind: 'MONEY', collected: false, bobOffset: 1.1 },
    { id: 's1-mn3', x: 69 * TS, y: 15.8 * TS, kind: 'MONEY', collected: false, bobOffset: 2.3 },
    { id: 's1-mn4', x: 62 * TS, y: 12.8 * TS, kind: 'MONEY', collected: false, bobOffset: 1.7 },
    // Tactical Pickups
    { id: 's1-w1', x: 27 * TS, y: 7.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 0.5 },
    { id: 's1-w2', x: 73 * TS, y: 15.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 1.9 },
    { id: 's1-m1', x: 20 * TS, y: 10.8 * TS, kind: 'MED_KIT', collected: false, bobOffset: 2.6 },
  ];

  const enemies: SectorConfig['enemies'] = [
    {
      id: 's1-g1',
      x: 20 * TS,
      y: 18 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 3,
      maxHp: 3,
      patrolMinX: 18.5 * TS,
      patrolMaxX: 22.5 * TS,
      sightRange: 230,
      archetype: 'SENTRY',
      faction: 'BIKER',
    },
    {
      id: 's1-g2',
      x: 22 * TS,
      y: 9 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 3,
      maxHp: 3,
      patrolMinX: 16 * TS,
      patrolMaxX: 28 * TS,
      sightRange: 220,
      archetype: 'SENTRY',
      faction: 'PUNK',
    },
    {
      id: 's1-g3',
      x: 31.5 * TS,
      y: 18 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 28 * TS,
      patrolMaxX: 33.5 * TS,
      sightRange: 240,
      archetype: 'GUARD',
      faction: 'SAMURAI',
    },
    {
      id: 's1-g4',
      x: 52 * TS,
      y: 17 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 49 * TS,
      patrolMaxX: 56 * TS,
      sightRange: 245,
      archetype: 'SENTRY',
      faction: 'BIKER',
    },
    {
      id: 's1-g5',
      x: 50 * TS,
      y: 10 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 3,
      maxHp: 3,
      patrolMinX: 46.5 * TS,
      patrolMaxX: 55 * TS,
      sightRange: 230,
      archetype: 'SENTRY',
      faction: 'PUNK',
    },
    {
      id: 's1-g6',
      x: 70 * TS,
      y: 17 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 67.5 * TS,
      patrolMaxX: 73.5 * TS,
      sightRange: 245,
      archetype: 'GUARD',
      faction: 'SAMURAI',
    },
  ];

  const boss: SectorConfig['boss'] = {
    id: 's1-boss',
    name: 'KUROGANE',
    title: 'Chain-Shinobi Vanguard',
    kind: 'SHINOBI_BOSS',
    x: 88 * TS,
    y: 17 * TS - 76,
    w: 44,
    h: 76,
    arenaMinX: 80 * TS,
    arenaMaxX: 92.5 * TS,
    triggerX: 79.5 * TS,
    hp: 32,
    rewardArtifact: 'KINETIC_COIL',
  };

  const vents: LaunchVent[] = [
    { id: 's1-v1', x: 14.5 * TS, y: 17 * TS, w: 32, powerY: -690, cooldown: 0 },
    { id: 's1-v2', x: 44.5 * TS, y: 17 * TS, w: 32, powerY: -660, cooldown: 0 },
    { id: 's1-v3', x: 72 * TS, y: 17 * TS, w: 32, powerY: -690, cooldown: 0 },
  ];

  const crates: BreakableCrate[] = [
    { id: 's1-cr1', x: 9 * TS, y: 17 * TS - 26, w: 26, h: 26, broken: false, reward: 'MONEY' },
    { id: 's1-cr2', x: 24 * TS, y: 14 * TS - 26, w: 26, h: 26, broken: false, reward: 'WEB_CANISTER' },
    { id: 's1-cr3', x: 58.5 * TS, y: 13 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
    { id: 's1-cr4', x: 68.5 * TS, y: 10 * TS - 26, w: 26, h: 26, broken: false, reward: 'MONEY' },
  ];

  return {
    id: 1,
    name: 'Sector 01 · Queens Park Overpass',
    subtitle: 'Loot Chests, collect 3 Data Cores, and defeat Kurogane',
    cols,
    rows,
    tileSize: TS,
    spawn: { x: 3 * TS, y: 15 * TS },
    exit: { x: 95.2 * TS, y: 14 * TS - 68, w: 46, h: 68 },
    skyTop: '#071024',
    skyBottom: '#162747',
    accentColor: '#38bdf8',
    tiles: b.build(),
    anchors,
    collectibles,
    chests,
    benches,
    fountains,
    vents,
    crates,
    enemies,
    boss,
    hints: [
      { x: 5 * TS, y: 14.5 * TS, text: 'Rest on Benches / Fountains (S) & smash Crates (Z) for loot' },
      { x: 14.5 * TS, y: 16 * TS, text: 'Step on Steam Vents to launch up to high rooftops!' },
      { x: 30.5 * TS, y: 15.5 * TS, text: 'Press S near Fountain to restore full Web Fluid & +1 HP' },
      { x: 35 * TS, y: 14.2 * TS, text: 'Hold E / Shift near Overhead Anchors to Web-Swing!' },
      { x: 78.5 * TS, y: 14.5 * TS, text: 'BOSS AHEAD: Use Web-Bind (X) & upper rafters to flank!' },
    ],
  };
}

function buildSector2(): SectorConfig {
  const cols = 106;
  const rows = 24;
  const b = new MapBuilder(cols, rows);

  b.addWallPillar(0, 2, 23);

  // Entry Rooftop
  b.addBrickBlock(1, 14, 18, 23);
  b.addPlatform(4, 9, 12, 'brick', true);

  // Twin Skyscraper Towers (vertical exploration)
  b.addBrickBlock(18, 24, 12, 23);
  b.addPlatform(13, 17, 15, 'brick', true);
  b.addPlatform(19, 23, 6, 'brick', true);

  // Low Alleyway vs High Crane Catwalk (cols 25..49)
  b.addBrickBlock(25, 49, 21, 23);
  b.addBrickBlock(34, 37, 15, 20);
  b.addPlatform(27, 33, 11, 'industrial', true);
  b.addPlatform(39, 46, 10, 'industrial', true);

  // Neon Abyss Gap & Elevated Gang Plaza (cols 50..69)
  b.addPlatform(51, 55, 17, 'industrial', true);
  b.addPlatform(52, 55, 9, 'brick', true);
  b.addPlatform(56, 58, 15, 'industrial', true); // recovery ledge before plaza
  b.addBrickBlock(57, 69, 19, 23);
  b.addPlatform(59, 67, 12, 'industrial', true);

  // Expanded Midtown Substation Rooftop (cols 71..82)
  b.addBrickBlock(71, 82, 19, 23);
  b.addPlatform(73, 80, 12, 'industrial', true);

  // East Oscorp Relay Boss Arena (cols 84..104)
  b.addBrickBlock(84, 104, 18, 23);
  b.addBrickBlock(85, 87, 11, 17); // West arena tower
  b.addPlatform(90, 97, 11, 'industrial', true); // Arena upper catwalk
  b.addBrickBlock(100, 104, 14, 17); // Extraction Roof
  b.addWallPillar(105, 2, 23);

  const anchors: WebAnchor[] = [
    { id: 's2-a1', x: 16 * TS, y: 6.5 * TS, label: 'Neon Sign Truss' },
    { id: 's2-a2', x: 26 * TS, y: 5.5 * TS, label: 'Crane Hook West' },
    { id: 's2-a3', x: 36 * TS, y: 5 * TS, label: 'Gargoyle Beam' },
    { id: 's2-a4', x: 51 * TS, y: 6.5 * TS, label: 'Skyline Cable' },
    { id: 's2-a5', x: 63 * TS, y: 5.5 * TS, label: 'Neon Plaza Gantry' },
    { id: 's2-a6', x: 76.5 * TS, y: 5.5 * TS, label: 'Substation Crane' },
    { id: 's2-a7', x: 93.5 * TS, y: 5.5 * TS, label: 'Relay Boss Truss' },
  ];

  // All benches grounded away from ledges & walls
  const benches: BenchSpot[] = [
    { id: 's2-b1', x: 29 * TS, y: 21 * TS, variant: 'low', used: false },
    { id: 's2-b2', x: 59 * TS, y: 19 * TS, variant: 'low', used: false },
    { id: 's2-b3', x: 76.5 * TS, y: 19 * TS, variant: 'park', used: false },
  ];

  const fountains: FountainSpot[] = [
    { id: 's2-f1', x: 43 * TS, y: 21 * TS, used: false },
  ];

  const chests: ChestEntity[] = [
    {
      id: 's2-ch1',
      x: 21 * TS,
      y: 6 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'ARTIFACT_CARD',
      artifactId: 'AEGIS_PLATE',
      secret: true,
    },
    {
      id: 's2-ch2',
      x: 53 * TS,
      y: 17 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'MONEY_STASH',
      secret: true,
    },
    {
      id: 's2-ch3',
      x: 86 * TS,
      y: 11 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'SUPPLY_PACK',
    },
  ];

  const collectibles: Collectible[] = [
    { id: 's2-c1', x: 21 * TS, y: 10.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 0.2 },
    { id: 's2-c2', x: 42.5 * TS, y: 8.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 1.8 },
    { id: 's2-c3', x: 93.5 * TS, y: 9.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 3.0 },
    { id: 's2-e1', x: 6.5 * TS, y: 10.8 * TS, kind: 'ARTIFACT_CARD', artifactId: 'SHADOW_CLOAK', collected: false, bobOffset: 0.6, secret: true },
    { id: 's2-e2', x: 35.5 * TS, y: 13.8 * TS, kind: 'EMERALD_CRYSTAL', collected: false, bobOffset: 2.4, secret: true },
    { id: 's2-e3', x: 53.5 * TS, y: 7.8 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 3.8, secret: true },
    { id: 's2-mn1', x: 30 * TS, y: 9.8 * TS, kind: 'MONEY', collected: false, bobOffset: 0.9 },
    { id: 's2-mn2', x: 63 * TS, y: 10.8 * TS, kind: 'MONEY', collected: false, bobOffset: 1.6 },
    { id: 's2-mn3', x: 76.5 * TS, y: 10.8 * TS, kind: 'MONEY', collected: false, bobOffset: 2.3 },
    { id: 's2-w1', x: 31.5 * TS, y: 9.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 1.0 },
    { id: 's2-m1', x: 40 * TS, y: 19.8 * TS, kind: 'MED_KIT', collected: false, bobOffset: 2.1 },
    { id: 's2-w2', x: 80.5 * TS, y: 17.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 2.9 },
  ];

  const enemies: SectorConfig['enemies'] = [
    {
      id: 's2-g1',
      x: 20 * TS,
      y: 12 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 18.5 * TS,
      patrolMaxX: 23.5 * TS,
      sightRange: 230,
      archetype: 'SENTRY',
      faction: 'BIKER',
    },
    {
      id: 's2-g2',
      x: 31 * TS,
      y: 21 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 25.5 * TS,
      patrolMaxX: 33 * TS,
      sightRange: 250,
      archetype: 'GUARD',
      faction: 'SAMURAI',
    },
    {
      id: 's2-g3',
      x: 41.5 * TS,
      y: 21 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 38 * TS,
      patrolMaxX: 48 * TS,
      sightRange: 245,
      archetype: 'SENTRY',
      faction: 'PUNK',
    },
    {
      id: 's2-g4',
      x: 42 * TS,
      y: 10 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 39.5 * TS,
      patrolMaxX: 45.5 * TS,
      sightRange: 230,
      archetype: 'CAPTAIN',
      faction: 'SAMURAI',
    },
    {
      id: 's2-g5',
      x: 64 * TS,
      y: 19 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 60 * TS,
      patrolMaxX: 68 * TS,
      sightRange: 255,
      archetype: 'CAPTAIN',
      faction: 'BIKER',
    },
    {
      id: 's2-g6',
      x: 62 * TS,
      y: 12 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 59.5 * TS,
      patrolMaxX: 66 * TS,
      sightRange: 240,
      archetype: 'SENTRY',
      faction: 'PUNK',
    },
    {
      id: 's2-g7',
      x: 75 * TS,
      y: 19 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 72 * TS,
      patrolMaxX: 81 * TS,
      sightRange: 255,
      archetype: 'GUARD',
      faction: 'SAMURAI',
    },
  ];

  const boss: SectorConfig['boss'] = {
    id: 's2-boss',
    name: 'KAGE',
    title: 'Shadow Kusarigama Master',
    kind: 'SHINOBI_BOSS',
    x: 95 * TS,
    y: 18 * TS - 76,
    w: 44,
    h: 76,
    arenaMinX: 87.5 * TS,
    arenaMaxX: 99 * TS,
    triggerX: 86.5 * TS,
    hp: 42,
    rewardArtifact: 'VITAL_SERUM',
  };

  const vents: LaunchVent[] = [
    { id: 's2-v1', x: 11 * TS, y: 18 * TS, w: 32, powerY: -660, cooldown: 0 },
    { id: 's2-v2', x: 47 * TS, y: 21 * TS, w: 32, powerY: -720, cooldown: 0 },
    { id: 's2-v3', x: 80.5 * TS, y: 19 * TS, w: 32, powerY: -680, cooldown: 0 },
  ];

  const crates: BreakableCrate[] = [
    { id: 's2-cr1', x: 7.5 * TS, y: 18 * TS - 26, w: 26, h: 26, broken: false, reward: 'MONEY' },
    { id: 's2-cr2', x: 35 * TS, y: 15 * TS - 26, w: 26, h: 26, broken: false, reward: 'WEB_CANISTER' },
    { id: 's2-cr3', x: 61 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
    { id: 's2-cr4', x: 74 * TS, y: 12 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
  ];

  const sonicSpeakers: SonicSpeaker[] = [
    { id: 's2-sp1', x: 65 * TS, y: 19 * TS, cooldown: 0, pulseTimer: 0 },
  ];

  return {
    id: 2,
    name: 'Sector 02 · Midtown Rooftop District',
    subtitle: 'Discover Artifact Chests, recover 3 Cores, and defeat Kage',
    cols,
    rows,
    tileSize: TS,
    spawn: { x: 3 * TS, y: 16 * TS },
    exit: { x: 101.5 * TS, y: 14 * TS - 68, w: 46, h: 68 },
    skyTop: '#0a081e',
    skyBottom: '#231946',
    accentColor: '#f43f5e',
    tiles: b.build(),
    anchors,
    collectibles,
    chests,
    benches,
    fountains,
    vents,
    crates,
    sonicSpeakers,
    enemies,
    boss,
    hints: [
      { x: 15 * TS, y: 13.5 * TS, text: 'Shielded Samurai block frontal hits — Web-Bind (X) or flank!' },
      { x: 30 * TS, y: 19 * TS, text: 'Press Q for Spider-Sense to scan hidden Chests & Artifacts' },
      { x: 65 * TS, y: 17 * TS, text: 'Strike or press S on Sonic Speakers to stun nearby foes!' },
      { x: 84.5 * TS, y: 15.5 * TS, text: 'BOSS ARENA: Kage leaps & throws kunai — stay mobile!' },
    ],
  };
}

function buildSector3(): SectorConfig {
  const cols = 112;
  const rows = 26;
  const b = new MapBuilder(cols, rows);

  b.addWallPillar(0, 2, 25);

  // Entry Steel Girder Platform
  b.addSteelBlock(1, 15, 19, 25);
  b.addPlatform(7, 12, 13, 'industrial', true);

  // Twin Infiltration Paths (cols 17..48)
  b.addSteelBlock(17, 48, 22, 25);
  b.addSteelBlock(27, 30, 17, 21);
  b.addPlatform(19, 23, 11, 'industrial', true);
  b.addPlatform(32, 38, 9, 'industrial', true);
  b.addPlatform(41, 46, 12, 'industrial', true);

  // Central Vertical Shaft (cols 49..62)
  b.addSteelBlock(49, 62, 22, 25);
  b.addSteelBlock(50, 52, 8, 17);
  b.addSteelBlock(58, 60, 5, 16);
  b.addPlatform(53, 57, 15, 'industrial', true);
  b.addPlatform(53, 57, 9, 'industrial', true);

  // Reactor Gang Substation & Sky Bridge (cols 63..87)
  b.addSteelBlock(63, 74, 19, 25);
  b.addPlatform(65, 72, 12, 'industrial', true);
  b.addSteelBlock(76, 87, 18, 25);
  b.addPlatform(78, 84, 11, 'industrial', true);

  // Final Citadel Gorgon Arena (cols 89..110)
  b.addSteelBlock(89, 110, 19, 25);
  b.addPlatform(91, 95, 13, 'industrial', true);
  b.addPlatform(98, 102, 13, 'industrial', true);
  b.addSteelBlock(105, 110, 15, 18); // Exit Spire
  b.addWallPillar(111, 2, 25);

  const anchors: WebAnchor[] = [
    { id: 's3-a1', x: 16 * TS, y: 6.5 * TS, label: 'Conduit Crane' },
    { id: 's3-a2', x: 27 * TS, y: 5 * TS, label: 'Skylight Truss 1' },
    { id: 's3-a3', x: 39 * TS, y: 5 * TS, label: 'Skylight Truss 2' },
    { id: 's3-a4', x: 55 * TS, y: 4 * TS, label: 'Shaft Hoist' },
    { id: 's3-a5', x: 68 * TS, y: 5.5 * TS, label: 'Substation Crane' },
    { id: 's3-a6', x: 81 * TS, y: 5.5 * TS, label: 'Citadel Bridge Hoist' },
    { id: 's3-a7', x: 93 * TS, y: 6.5 * TS, label: 'Citadel Chandelier W' },
    { id: 's3-a8', x: 100 * TS, y: 6.5 * TS, label: 'Citadel Chandelier E' },
  ];

  const benches: BenchSpot[] = [
    { id: 's3-b1', x: 4 * TS, y: 19 * TS, variant: 'low', used: false },
    { id: 's3-b2', x: 55.5 * TS, y: 22 * TS, variant: 'park', used: false },
  ];

  const fountains: FountainSpot[] = [
    { id: 's3-f1', x: 84.5 * TS, y: 18 * TS, used: false },
  ];

  const chests: ChestEntity[] = [
    {
      id: 's3-ch1',
      x: 9.5 * TS,
      y: 13 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'ARTIFACT_CARD',
      artifactId: 'ARC_THRUSTER',
      secret: true,
    },
    {
      id: 's3-ch2',
      x: 55 * TS,
      y: 9 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'SUPPLY_PACK',
      secret: true,
    },
    {
      id: 's3-ch3',
      x: 43.5 * TS,
      y: 12 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'MONEY_STASH',
    },
  ];

  const collectibles: Collectible[] = [
    { id: 's3-c1', x: 35 * TS, y: 7.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 0 },
    { id: 's3-c2', x: 68.5 * TS, y: 10.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 1.4 },
    { id: 's3-c3', x: 96.5 * TS, y: 11.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 2.7 },
    { id: 's3-e1', x: 21 * TS, y: 9.8 * TS, kind: 'EMERALD_CRYSTAL', collected: false, bobOffset: 0.4, secret: true },
    { id: 's3-e2', x: 55 * TS, y: 7.8 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 2.0, secret: true },
    { id: 's3-e3', x: 100 * TS, y: 11.8 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 3.5, secret: true },
    { id: 's3-mn1', x: 22 * TS, y: 20.8 * TS, kind: 'MONEY', collected: false, bobOffset: 0.7 },
    { id: 's3-mn2', x: 40 * TS, y: 20.8 * TS, kind: 'MONEY', collected: false, bobOffset: 1.9 },
    { id: 's3-mn3', x: 66.5 * TS, y: 17.8 * TS, kind: 'MONEY', collected: false, bobOffset: 2.8 },
    { id: 's3-w1', x: 19.5 * TS, y: 9.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 0.8 },
    { id: 's3-m1', x: 24.5 * TS, y: 20.8 * TS, kind: 'MED_KIT', collected: false, bobOffset: 1.9 },
    { id: 's3-w2', x: 55 * TS, y: 13.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 2.6 },
  ];

  const enemies: SectorConfig['enemies'] = [
    {
      id: 's3-g1',
      x: 21 * TS,
      y: 22 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 17.5 * TS,
      patrolMaxX: 26 * TS,
      sightRange: 250,
      archetype: 'GUARD',
      faction: 'SAMURAI',
    },
    {
      id: 's3-g2',
      x: 37 * TS,
      y: 22 * TS - 60,
      w: 36,
      h: 62,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 31 * TS,
      patrolMaxX: 46.5 * TS,
      sightRange: 260,
      archetype: 'CAPTAIN',
      faction: 'SAMURAI',
    },
    {
      id: 's3-g3',
      x: 34 * TS,
      y: 9 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 32.5 * TS,
      patrolMaxX: 37 * TS,
      sightRange: 215,
      archetype: 'SENTRY',
      faction: 'PUNK',
    },
    {
      id: 's3-g4',
      x: 55 * TS,
      y: 15 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 53.2 * TS,
      patrolMaxX: 56.5 * TS,
      sightRange: 210,
      archetype: 'SENTRY',
      faction: 'BIKER',
    },
    {
      id: 's3-g5',
      x: 68 * TS,
      y: 19 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 63.5 * TS,
      patrolMaxX: 71.5 * TS,
      sightRange: 255,
      archetype: 'CAPTAIN',
      faction: 'BIKER',
    },
    {
      id: 's3-g6',
      x: 68 * TS,
      y: 12 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 65.5 * TS,
      patrolMaxX: 71 * TS,
      sightRange: 235,
      archetype: 'CAPTAIN',
      faction: 'PUNK',
    },
    {
      id: 's3-g7',
      x: 80 * TS,
      y: 18 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 77 * TS,
      patrolMaxX: 83 * TS,
      sightRange: 255,
      archetype: 'CAPTAIN',
      faction: 'SAMURAI',
    },
  ];

  const boss: SectorConfig['boss'] = {
    id: 's3-boss',
    name: 'MEDUSA',
    title: 'The Gorgon Sovereign',
    kind: 'GORGON_BOSS',
    x: 98 * TS,
    y: 19 * TS - 84,
    w: 52,
    h: 84,
    arenaMinX: 89.5 * TS,
    arenaMaxX: 104 * TS,
    triggerX: 88.5 * TS,
    hp: 52,
    rewardArtifact: 'SHADOW_CLOAK',
  };

  const vents: LaunchVent[] = [
    { id: 's3-v1', x: 13 * TS, y: 19 * TS, w: 32, powerY: -700, cooldown: 0 },
    { id: 's3-v2', x: 55 * TS, y: 22 * TS, w: 32, powerY: -740, cooldown: 0 },
    { id: 's3-v3', x: 72.5 * TS, y: 19 * TS, w: 32, powerY: -700, cooldown: 0 },
  ];

  const crates: BreakableCrate[] = [
    { id: 's3-cr1', x: 10 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MONEY' },
    { id: 's3-cr2', x: 28.5 * TS, y: 17 * TS - 26, w: 26, h: 26, broken: false, reward: 'WEB_CANISTER' },
    { id: 's3-cr3', x: 64.5 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
    { id: 's3-cr4', x: 80.5 * TS, y: 11 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
  ];

  const laserGates: LaserGate[] = [
    { id: 's3-gate1', x: 62.2 * TS, y: 13 * TS, w: 18, h: 6 * TS, active: true },
  ];

  const terminals: SecurityTerminal[] = [
    { id: 's3-term1', x: 55 * TS, y: 15 * TS, gateId: 's3-gate1', activated: false, label: 'Substation Grid' },
  ];

  return {
    id: 3,
    name: 'Sector 03 · Oscorp Citadel Spire',
    subtitle: 'Hack Security Terminals, loot Vault Chests, and defeat Medusa',
    cols,
    rows,
    tileSize: TS,
    spawn: { x: 3 * TS, y: 17 * TS },
    exit: { x: 107 * TS, y: 15 * TS - 68, w: 46, h: 68 },
    skyTop: '#060c1a',
    skyBottom: '#1c1a38',
    accentColor: '#f59e0b',
    tiles: b.build(),
    anchors,
    collectibles,
    chests,
    benches,
    fountains,
    vents,
    crates,
    terminals,
    laserGates,
    enemies,
    boss,
    hints: [
      { x: 14 * TS, y: 16 * TS, text: 'Choose: Stealth Rafters above or Reactor Conduit below' },
      { x: 55 * TS, y: 15 * TS, text: 'Press S / Attack Terminal to disable East Laser Barrier!' },
      { x: 87 * TS, y: 16 * TS, text: 'BOSS ARENA: Swing above Medusa to dodge Petrifying Gaze!' },
    ],
  };
}

function buildSector4(): SectorConfig {
  const cols = 108;
  const rows = 26;
  const b = new MapBuilder(cols, rows);

  b.addWallPillar(0, 2, 25);

  // Entry Reactor Deck
  b.addSteelBlock(1, 15, 19, 25);
  b.addPlatform(4, 10, 12, 'industrial', true);

  // Laser Vault & Suspended Foundry Catwalks (cols 18..49)
  b.addSteelBlock(18, 33, 21, 25);
  b.addSteelBlock(23, 27, 15, 20);
  b.addPlatform(20, 25, 9, 'industrial', true);
  b.addPlatform(30, 36, 13, 'industrial', true);
  b.addSteelBlock(37, 49, 20, 25);
  b.addPlatform(40, 47, 10, 'industrial', true);

  // Forge Abyss Gap with Mid-Air Crane Islands (cols 50..64)
  b.addPlatform(51, 56, 17, 'industrial', true);
  b.addPlatform(58, 63, 13, 'industrial', true);
  b.addPlatform(53, 58, 8, 'brick', true);

  // Expanded Upper Smelter Deck (cols 65..78)
  b.addSteelBlock(65, 78, 19, 25);
  b.addPlatform(67, 74, 11, 'industrial', true);

  // Shiro-Oni Cyber-Foundry Boss Arena (cols 80..106)
  b.addSteelBlock(80, 106, 19, 25);
  b.addBrickBlock(81, 83, 12, 18); // West arena tower
  b.addPlatform(87, 95, 12, 'industrial', true); // Arena upper catwalk
  b.addSteelBlock(101, 106, 15, 18); // Extraction Lift
  b.addWallPillar(107, 2, 25);

  const anchors: WebAnchor[] = [
    { id: 's4-a1', x: 16.5 * TS, y: 6 * TS, label: 'Foundry Hoist' },
    { id: 's4-a2', x: 28 * TS, y: 5 * TS, label: 'Smelter Truss' },
    { id: 's4-a3', x: 43 * TS, y: 5.5 * TS, label: 'Cooling Tower Hook' },
    { id: 's4-a4', x: 54 * TS, y: 5 * TS, label: 'Molten Abyss Crane' },
    { id: 's4-a5', x: 64 * TS, y: 6 * TS, label: 'Smelter Conduit Wire' },
    { id: 's4-a6', x: 75 * TS, y: 5.5 * TS, label: 'Pre-Arena Hoist' },
    { id: 's4-a7', x: 91 * TS, y: 5.5 * TS, label: 'Foundry Overhead Beam' },
  ];

  const benches: BenchSpot[] = [
    { id: 's4-b1', x: 6 * TS, y: 19 * TS, variant: 'low', used: false },
    { id: 's4-b2', x: 40.5 * TS, y: 20 * TS, variant: 'low', used: false },
  ];

  // Grounded cleanly in the middle of the Smelter Deck (cols 65..78) away from edges/walls
  const fountains: FountainSpot[] = [
    { id: 's4-f1', x: 75.5 * TS, y: 19 * TS, used: false },
  ];

  const vents: LaunchVent[] = [
    { id: 's4-v1', x: 13.5 * TS, y: 19 * TS, w: 32, powerY: -720, cooldown: 0 },
    { id: 's4-v2', x: 47 * TS, y: 20 * TS, w: 32, powerY: -720, cooldown: 0 },
    { id: 's4-v3', x: 53.5 * TS, y: 17 * TS, w: 32, powerY: -690, cooldown: 0 },
    { id: 's4-v4', x: 66.5 * TS, y: 19 * TS, w: 32, powerY: -700, cooldown: 0 },
  ];

  const crates: BreakableCrate[] = [
    { id: 's4-cr1', x: 9 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MONEY' },
    { id: 's4-cr2', x: 25 * TS, y: 15 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
    { id: 's4-cr3', x: 55 * TS, y: 8 * TS - 26, w: 26, h: 26, broken: false, reward: 'WEB_CANISTER' },
    { id: 's4-cr4', x: 72 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
  ];

  const laserGates: LaserGate[] = [
    { id: 's4-gate1', x: 39.2 * TS, y: 14 * TS, w: 18, h: 6 * TS, active: true },
  ];

  const terminals: SecurityTerminal[] = [
    { id: 's4-term1', x: 33 * TS, y: 13 * TS, gateId: 's4-gate1', activated: false, label: 'Foundry Lockdown' },
  ];

  const sonicSpeakers: SonicSpeaker[] = [
    { id: 's4-sp1', x: 88 * TS, y: 19 * TS, cooldown: 0, pulseTimer: 0 },
  ];

  const chests: ChestEntity[] = [
    {
      id: 's4-ch1',
      x: 43.5 * TS,
      y: 10 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'ARTIFACT_CARD',
      artifactId: 'AEGIS_PLATE',
      secret: true,
    },
    {
      id: 's4-ch2',
      x: 55.5 * TS,
      y: 8 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'MONEY_STASH',
      secret: true,
    },
    {
      id: 's4-ch3',
      x: 82 * TS,
      y: 12 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'SUPPLY_PACK',
    },
  ];

  const collectibles: Collectible[] = [
    { id: 's4-c1', x: 22.5 * TS, y: 7.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 0 },
    { id: 's4-c2', x: 70.5 * TS, y: 9.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 1.4 },
    { id: 's4-c3', x: 91 * TS, y: 10.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 2.8 },
    { id: 's4-e1', x: 7 * TS, y: 10.8 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 0.6, secret: true },
    { id: 's4-e2', x: 60.5 * TS, y: 11.8 * TS, kind: 'EMERALD_CRYSTAL', collected: false, bobOffset: 2.0, secret: true },
    { id: 's4-mn1', x: 29 * TS, y: 19.8 * TS, kind: 'MONEY', collected: false, bobOffset: 1.0 },
    { id: 's4-mn2', x: 53 * TS, y: 15.8 * TS, kind: 'MONEY', collected: false, bobOffset: 2.1 },
    { id: 's4-w1', x: 35 * TS, y: 11.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 1.5 },
  ];

  const enemies: SectorConfig['enemies'] = [
    {
      id: 's4-g1',
      x: 20 * TS,
      y: 21 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 18.5 * TS,
      patrolMaxX: 22.5 * TS,
      sightRange: 240,
      archetype: 'SENTRY',
      faction: 'BIKER',
    },
    {
      id: 's4-g2',
      x: 23 * TS,
      y: 9 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 20.5 * TS,
      patrolMaxX: 24.5 * TS,
      sightRange: 230,
      archetype: 'SENTRY',
      faction: 'PUNK',
    },
    {
      id: 's4-g3',
      x: 42 * TS,
      y: 20 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 40 * TS,
      patrolMaxX: 48 * TS,
      sightRange: 260,
      archetype: 'CAPTAIN',
      faction: 'SAMURAI',
    },
    {
      id: 's4-g4',
      x: 43 * TS,
      y: 10 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 40.5 * TS,
      patrolMaxX: 46.5 * TS,
      sightRange: 235,
      archetype: 'CAPTAIN',
      faction: 'PUNK',
    },
    {
      id: 's4-g5',
      x: 54 * TS,
      y: 17 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 51.5 * TS,
      patrolMaxX: 55.5 * TS,
      sightRange: 245,
      archetype: 'CAPTAIN',
      faction: 'BIKER',
    },
    {
      id: 's4-g6',
      x: 70 * TS,
      y: 19 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 67.5 * TS,
      patrolMaxX: 74 * TS,
      sightRange: 260,
      archetype: 'CAPTAIN',
      faction: 'SAMURAI',
    },
  ];

  const boss: SectorConfig['boss'] = {
    id: 's4-boss',
    name: 'SHIRO-ONI',
    title: 'Cyber-Foundry Blade Master',
    kind: 'SHINOBI_BOSS',
    x: 94 * TS,
    y: 19 * TS - 76,
    w: 44,
    h: 76,
    arenaMinX: 84.5 * TS,
    arenaMaxX: 99.5 * TS,
    triggerX: 83.5 * TS,
    hp: 60,
    rewardArtifact: 'ARC_THRUSTER',
  };

  return {
    id: 4,
    name: 'Sector 04 · Oscorp Laser Foundry',
    subtitle: 'Disable Security Lasers, smash Crates, and defeat Shiro-Oni',
    cols,
    rows,
    tileSize: TS,
    spawn: { x: 3 * TS, y: 17 * TS },
    exit: { x: 102.5 * TS, y: 15 * TS - 68, w: 46, h: 68 },
    skyTop: '#0b071c',
    skyBottom: '#2b123f',
    accentColor: '#fb7185',
    tiles: b.build(),
    anchors,
    collectibles,
    chests,
    benches,
    fountains,
    vents,
    crates,
    terminals,
    laserGates,
    sonicSpeakers,
    enemies,
    boss,
    hints: [
      { x: 33 * TS, y: 11.5 * TS, text: 'Terminal Ahead: Press S / Attack to drop the Foundry Laser Gate!' },
      { x: 54 * TS, y: 15 * TS, text: 'Use Steam Vents & Web Anchors to cross the Foundry Abyss!' },
      { x: 87 * TS, y: 16.5 * TS, text: 'Activate Sonic Speaker (S / Attack) to stagger Shiro-Oni!' },
    ],
  };
}

function buildSector5(): SectorConfig {
  const cols = 112;
  const rows = 26;
  const b = new MapBuilder(cols, rows);

  b.addWallPillar(0, 2, 25);

  // Cathedral Rooftop Approach (cols 1..16)
  b.addBrickBlock(1, 16, 19, 25);
  b.addPlatform(6, 12, 13, 'brick', true);

  // Gothic Buttresses & Symbiote Outpost (cols 19..46)
  b.addBrickBlock(19, 32, 21, 25);
  b.addPlatform(21, 27, 13, 'brick', true);
  b.addBrickBlock(34, 46, 19, 25);
  b.addPlatform(36, 44, 11, 'brick', true);
  b.addBrickBlock(29, 31, 15, 20);

  // Belfry Ascent & Laser Vault (cols 48..63)
  b.addBrickBlock(48, 63, 21, 25);
  b.addPlatform(50, 56, 14, 'brick', true);
  b.addPlatform(57, 62, 9, 'brick', true);

  // Expanded Gothic Nave Sanctum (cols 65..79)
  b.addBrickBlock(65, 79, 19, 25);
  b.addPlatform(67, 74, 12, 'brick', true);

  // St. Patrick's Bell Tower Final Arena (cols 81..110)
  b.addBrickBlock(81, 110, 19, 25);
  b.addPlatform(85, 90, 12, 'brick', true); // West Bell Balcony
  b.addPlatform(98, 103, 12, 'brick', true); // East Bell Balcony
  b.addBrickBlock(105, 110, 14, 18); // Final Extraction Spire
  b.addWallPillar(111, 2, 25);

  const anchors: WebAnchor[] = [
    { id: 's5-a1', x: 17.5 * TS, y: 6.5 * TS, label: 'Cathedral Gargoyle W' },
    { id: 's5-a2', x: 33 * TS, y: 5.5 * TS, label: 'Rose Window Truss' },
    { id: 's5-a3', x: 47 * TS, y: 6 * TS, label: 'Spire Buttress' },
    { id: 's5-a4', x: 58 * TS, y: 4.5 * TS, label: 'Belfry Hoist' },
    { id: 's5-a5', x: 71 * TS, y: 5.5 * TS, label: 'Gothic Nave Beam' },
    { id: 's5-a6', x: 88 * TS, y: 5.5 * TS, label: 'Bell Tower Beam W' },
    { id: 's5-a7', x: 100 * TS, y: 5.5 * TS, label: 'Bell Tower Beam E' },
  ];

  const benches: BenchSpot[] = [
    { id: 's5-b1', x: 5 * TS, y: 19 * TS, variant: 'park', used: false },
    { id: 's5-b2', x: 52 * TS, y: 21 * TS, variant: 'park', used: false },
  ];

  // Grounded squarely inside the Gothic Nave landing (cols 65..79) before Venom's Arena
  const fountains: FountainSpot[] = [
    { id: 's5-f1', x: 77 * TS, y: 19 * TS, used: false },
  ];

  const vents: LaunchVent[] = [
    { id: 's5-v1', x: 14.5 * TS, y: 19 * TS, w: 32, powerY: -720, cooldown: 0 },
    { id: 's5-v2', x: 49.5 * TS, y: 21 * TS, w: 32, powerY: -740, cooldown: 0 },
    { id: 's5-v3', x: 83.5 * TS, y: 19 * TS, w: 32, powerY: -710, cooldown: 0 },
  ];

  const crates: BreakableCrate[] = [
    { id: 's5-cr1', x: 10 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'WEB_CANISTER' },
    { id: 's5-cr2', x: 37 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
    { id: 's5-cr3', x: 60 * TS, y: 21 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
    { id: 's5-cr4', x: 73 * TS, y: 19 * TS - 26, w: 26, h: 26, broken: false, reward: 'MED_KIT' },
  ];

  const laserGates: LaserGate[] = [
    { id: 's5-gate1', x: 62.2 * TS, y: 13 * TS, w: 18, h: 6 * TS, active: true },
  ];

  const terminals: SecurityTerminal[] = [
    { id: 's5-term1', x: 59 * TS, y: 9 * TS, gateId: 's5-gate1', activated: false, label: 'Belfry Sanctum Lock' },
  ];

  // Two Cathedral Bell Sonic Speakers inside the Venom Arena
  const sonicSpeakers: SonicSpeaker[] = [
    { id: 's5-bell-w', x: 87.5 * TS, y: 12 * TS, cooldown: 0, pulseTimer: 0 },
    { id: 's5-bell-e', x: 100.5 * TS, y: 12 * TS, cooldown: 0, pulseTimer: 0 },
  ];

  const chests: ChestEntity[] = [
    {
      id: 's5-ch1',
      x: 9 * TS,
      y: 13 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'ARTIFACT_CARD',
      artifactId: 'TITAN_WEAVE',
      secret: true,
    },
    {
      id: 's5-ch2',
      x: 40 * TS,
      y: 11 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'SUPPLY_PACK',
    },
    {
      id: 's5-ch3',
      x: 70.5 * TS,
      y: 12 * TS,
      state: 'CLOSED',
      animTime: 0,
      reward: 'MONEY_STASH',
      secret: true,
    },
  ];

  const collectibles: Collectible[] = [
    { id: 's5-c1', x: 24 * TS, y: 11.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 0.2 },
    { id: 's5-c2', x: 59.5 * TS, y: 7.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 1.6 },
    { id: 's5-c3', x: 94 * TS, y: 17.8 * TS, kind: 'DATA_CORE', collected: false, bobOffset: 3.1 },
    { id: 's5-e1', x: 30 * TS, y: 13.8 * TS, kind: 'EMERALD_CRYSTAL', collected: false, bobOffset: 0.8, secret: true },
    { id: 's5-e2', x: 87.5 * TS, y: 10.2 * TS, kind: 'SPIDER_EMBLEM', collected: false, bobOffset: 2.3, secret: true },
    { id: 's5-mn1', x: 22 * TS, y: 19.8 * TS, kind: 'MONEY', collected: false, bobOffset: 0.5 },
    { id: 's5-mn2', x: 42 * TS, y: 17.8 * TS, kind: 'MONEY', collected: false, bobOffset: 1.7 },
    { id: 's5-w1', x: 43 * TS, y: 9.8 * TS, kind: 'WEB_CANISTER', collected: false, bobOffset: 1.1 },
    { id: 's5-m1', x: 82 * TS, y: 17.8 * TS, kind: 'MED_KIT', collected: false, bobOffset: 2.5 },
  ];

  const enemies: SectorConfig['enemies'] = [
    {
      id: 's5-g1',
      x: 24 * TS,
      y: 21 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 19.5 * TS,
      patrolMaxX: 28 * TS,
      sightRange: 250,
      archetype: 'CAPTAIN',
      faction: 'BIKER',
    },
    {
      id: 's5-g2',
      x: 39 * TS,
      y: 19 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 34.5 * TS,
      patrolMaxX: 45 * TS,
      sightRange: 260,
      archetype: 'GUARD',
      faction: 'SAMURAI',
    },
    {
      id: 's5-g3',
      x: 40 * TS,
      y: 11 * TS - 54,
      w: 32,
      h: 54,
      facing: 1,
      hp: 4,
      maxHp: 4,
      patrolMinX: 36.5 * TS,
      patrolMaxX: 43.5 * TS,
      sightRange: 245,
      archetype: 'CAPTAIN',
      faction: 'PUNK',
    },
    {
      id: 's5-g4',
      x: 54 * TS,
      y: 21 * TS - 60,
      w: 34,
      h: 60,
      facing: -1,
      hp: 6,
      maxHp: 6,
      patrolMinX: 49 * TS,
      patrolMaxX: 61 * TS,
      sightRange: 265,
      archetype: 'CAPTAIN',
      faction: 'SAMURAI',
    },
    {
      id: 's5-g5',
      x: 69 * TS,
      y: 19 * TS - 54,
      w: 32,
      h: 54,
      facing: -1,
      hp: 5,
      maxHp: 5,
      patrolMinX: 65.5 * TS,
      patrolMaxX: 74 * TS,
      sightRange: 255,
      archetype: 'CAPTAIN',
      faction: 'BIKER',
    },
  ];

  const boss: SectorConfig['boss'] = {
    id: 's5-boss',
    name: 'VENOM',
    title: 'Lethal Symbiote Protector',
    kind: 'VENOM_BOSS',
    x: 98 * TS,
    y: 19 * TS - 84,
    w: 56,
    h: 84,
    arenaMinX: 82 * TS,
    arenaMaxX: 104.5 * TS,
    triggerX: 83.5 * TS,
    hp: 74,
    rewardArtifact: 'VITAL_SERUM',
  };

  return {
    id: 5,
    name: "Sector 05 · St. Patrick's Bell Tower",
    subtitle: 'Unlock the Belfry, ring Sonic Bells, and defeat Venom',
    cols,
    rows,
    tileSize: TS,
    spawn: { x: 3 * TS, y: 17 * TS },
    exit: { x: 106.5 * TS, y: 14 * TS - 68, w: 46, h: 68 },
    skyTop: '#030712',
    skyBottom: '#17102f',
    accentColor: '#38bdf8',
    tiles: b.build(),
    anchors,
    collectibles,
    chests,
    benches,
    fountains,
    vents,
    crates,
    terminals,
    laserGates,
    sonicSpeakers,
    enemies,
    boss,
    hints: [
      { x: 59 * TS, y: 7.5 * TS, text: 'Terminal: Hack the Belfry Lock (S / Attack) to open the Arena!' },
      { x: 82 * TS, y: 16 * TS, text: 'FINAL SHOWDOWN: Ring Cathedral Sonic Bells (S / Attack) to stun Venom!' },
    ],
  };
}

export function createSectors(): SectorConfig[] {
  return [
    buildSector1(),
    buildSector2(),
    buildSector3(),
    buildSector4(),
    buildSector5(),
  ];
}
