// Golden Hour Island Run — shared tuning and world constants.
// One place for every number the game balances on, so a tweak never
// hides inside the flight model or the renderer.
export const GAME_TITLE = 'GOLDEN HOUR ISLAND RUN';
export const GAME_SUBTITLE = 'Sunset courier over Kalawana Island';
export const SEED = 20261126;

// World: one island in the middle of the sea, golden hour light.
export const WORLD = {
  islandRadius: 1900,
  seaLevel: 0,
  peakHeight: 430,
  terrainSegments: 160,
  fogNear: 900,
  fogFar: 5200,
  skyTop: 0x2e2a6e,
  skyHorizon: 0xff9a52,
  fogColor: 0xe8906a,
  sunElevation: 0.16,
  sunAzimuth: -0.9,
};

// The aircraft: a bright red-orange bush plane, built from primitives.
export const PLANE = {
  colorBody: 0xe8481f,
  colorWing: 0xf2a007,
  colorTrim: 0xfff3d6,
  colorGlass: 0x1b2a4a,
  minSpeed: 38,
  maxSpeed: 132,
  cruiseSpeed: 78,
  stallSpeed: 52,
  turnRate: 0.85,
  pitchRate: 0.9,
  rollRate: 2.4,
  maxRoll: 1.05,
  maxPitch: 0.62,
  fuelDrain: 0.22,
  startFuel: 100,
};

// Runway: a beach strip on the east shore, heading north (towards
// -Z). Aircraft approach from the south (+Z) and cross the
// threshold at the strip's south end.
export const RUNWAY = {
  centerX: 1420,
  centerZ: 0,
  length: 620,
  width: 64,
  heading: 0,
  thresholdZ: 310,
};

// The three sorties. Each has its own goal, scoring and end condition.
export const MISSIONS = {
  rings: {
    id: 'rings',
    name: 'RING RUN',
    tagline: 'Thread all eight golden gates before the sun sets',
    ringCount: 8,
    timeLimit: 300,
    ringScore: 250,
    finishBonus: 1000,
  },
  courier: {
    id: 'courier',
    name: 'ISLAND COURIER',
    tagline: 'Drop cargo on three marked beaches, low and slow',
    dropCount: 3,
    timeLimit: 360,
    dropScore: 400,
    finishBonus: 800,
  },
  landing: {
    id: 'landing',
    name: 'SUNSET LANDING',
    tagline: 'Bring her home onto the beach runway, gently',
    timeLimit: 240,
    landingBase: 600,
  },
};

// The eight golden gates of the Ring Run, in flying order. Positions
// are hand-placed along a valley loop so the course reads on the map.
export const RING_NAMES = [
  'Sunset Gate',
  'Cliff Arch',
  'Palm Bend',
  'Twin Peaks',
  'Coral Pass',
  'Ember Gap',
  'Harbour Light',
  'Homecoming Ring',
];

// Cargo beaches for the Island Courier sortie.
export const DROP_NAMES = ['Turtle Beach', 'Palm Cove', 'Lantern Bay'];

// Colours for the HUD and the screens, one warm palette throughout.
export const PALETTE = {
  hudBright: '#ffe9a8',
  hudDim: '#ffb36b',
  hudPanel: 'rgba(20, 12, 40, 0.55)',
  hudLine: 'rgba(255, 233, 168, 0.9)',
  good: '#7dff9e',
  warn: '#ffb02e',
  bad: '#ff5a4e',
  title: '#ffe9a8',
};
