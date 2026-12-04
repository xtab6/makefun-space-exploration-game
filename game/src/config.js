// ASTRAEUS SURVEY — sector configuration.
// Every number, name and flavour line below is original to this game.

export const WORLD = {
  width: 3400,
  height: 2200,
  viewWidth: 1280,
  viewHeight: 720,
  seed: 1337,
};

// The survey skiff Kestrel.
export const SHIP = {
  radius: 14,
  accel: 340, // px/s^2 of thrust
  maxSpeed: 320,
  drag: 0.55, // exponential damping per second
  turnRate: 4.6,
  fuelMax: 100,
  fuelDrain: 2.4, // per second at full thrust
  fuelReserve: 15, // emergency cell recharges to this when empty
  hullMax: 100,
  scanRange: 170,
  refuelRange: 210,
  refuelRate: 26, // fuel per second docked at a station
};

export const PLANETS = [
  {
    id: 'vesska', name: 'Vesska', kind: 'Desert world',
    x: 560, y: 480, radius: 64,
    base: '#c98a3d', dark: '#7a4d1c', light: '#f2c078', accent: '#e8b04b',
    he3: 42, flavour: 'Dune seas of glass sand. Old riverbeds, no water — but the regolith hums with helium-3.',
    bands: true,
  },
  {
    id: 'ilya', name: 'Ilya-2', kind: 'Ocean world',
    x: 1250, y: 330, radius: 72,
    base: '#2e8f8a', dark: '#14524e', light: '#7fe0d4', accent: '#4fc3b8',
    he3: 55, flavour: 'One unbroken ocean under teal cloud. The scan found vent fields glowing on the sea floor.',
    bands: false,
  },
  {
    id: 'korvath', name: 'Korvath', kind: 'Volcanic world',
    x: 2050, y: 520, radius: 58,
    base: '#b03a2a', dark: '#5e150c', light: '#ff8a5c', accent: '#ff5a2a',
    he3: 38, flavour: 'Lava rivers braid the night side. Helium-3 vents where the crust is thinnest.',
    bands: false,
  },
  {
    id: 'pellin', name: 'Pellin', kind: 'Ice world',
    x: 2850, y: 420, radius: 66,
    base: '#bcd8e8', dark: '#5f8296', light: '#ffffff', accent: '#9fd4ff',
    he3: 47, flavour: 'Glacier plains over a black sea. The ice traps gas pockets — rich, cold, easy to lift.',
    bands: true,
  },
  {
    id: 'ostara', name: 'Ostara', kind: 'Ringed giant',
    x: 900, y: 1250, radius: 96,
    base: '#8a6fd0', dark: '#4a2f86', light: '#c9b3f2', accent: '#b48ce8',
    he3: 70, flavour: 'A violet giant wearing a thin bright ring. Its shepherd moons herd helium-3 ice.',
    bands: true, ring: true,
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'Jungle world',
    x: 1750, y: 1420, radius: 70,
    base: '#4e9e4a', dark: '#1f5424', light: '#a5e08a', accent: '#7ed06a',
    he3: 51, flavour: 'Canopy from pole to pole, and a chlorophyll haze that reads like a single living thing.',
    bands: false,
  },
  {
    id: 'tarsis', name: 'Tarsis', kind: 'Cratered world',
    x: 2550, y: 1330, radius: 54,
    base: '#9a938a', dark: '#55504a', light: '#d8d2c8', accent: '#c9c2b4',
    he3: 33, flavour: 'A face full of old impacts. The craters shelter gas seeps from the solar wind.',
    bands: false,
  },
  {
    id: 'nhal', name: 'Nhal', kind: 'Storm world',
    x: 3050, y: 1750, radius: 78,
    base: '#d8a03c', dark: '#7a5410', light: '#ffe08a', accent: '#f2b13c',
    he3: 63, flavour: 'One storm that never ends, wider than a moon. Its eye is calm — and full of helium-3.',
    bands: true,
  },
];

export const STATIONS = [
  { id: 'kestrel', name: 'Relay Kestrel', x: 320, y: 1080, flavour: 'Home relay. Fuel, repairs, and a warm bunk.' },
  { id: 'meridian', name: 'Outpost Meridian', x: 2950, y: 950, flavour: 'A far-side listening post. Fuel here tastes of rust and patience.' },
];

export const ANOMALIES = [
  { id: 'choir', name: 'The Choir', x: 1520, y: 880, bonus: 18, flavour: 'A signal that sings in prime numbers. Nobody knows who is humming.' },
  { id: 'ark', name: 'Derelict Ark', x: 2350, y: 1750, bonus: 24, flavour: 'A hollow generation ship, cold for a century. Its tanks still hold salvage.' },
  { id: 'shard', name: 'Shard Field', x: 620, y: 1780, bonus: 15, flavour: 'Crystalline debris, sharp as broken vows. Worth a careful pass.' },
];

// Two drifting rock belts the pilot must thread.
export const ASTEROID_BELTS = [
  { x: 1450, y: 700, radius: 260, count: 16 },
  { x: 2250, y: 1050, radius: 300, count: 18 },
];

export const STAR = { x: 1700, y: 1100, radius: 130, name: 'Helios Prime' };

// Solar flare cycle: warning, then the flare itself.
export const FLARE = {
  firstAt: 40, // seconds into the mission
  period: 55,
  warnSecs: 5,
  flareSecs: 7,
  push: 130, // px/s^2 shove away from the star
  drainMul: 2,
};

export const SCAN_TIME = 1.4; // seconds holding a scan to survey a body
export const SCORE_PER_SURVEY = 100;
export const SCORE_PER_ANOMALY = 60;

export const KEYS = {
  thrust: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  scan: ['KeyE'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
