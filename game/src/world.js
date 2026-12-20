// The archipelago: volcanic islands, a harbour town, a lighthouse rock,
// golden mail rings over the strait and one lit island runway. Pure data
// plus small queries the flight model and renderer share.
import { hash01 } from './config.js';

export const ISLANDS = [
  { name: 'Pulau Api', x: 1220, z: 1980, radius: 580, height: 240, volcano: true, town: true, seed: 11 },
  { name: 'Pulau Pinang', x: -1380, z: 1580, radius: 460, height: 145, volcano: false, town: false, seed: 23 },
  { name: 'Pulau Karang', x: 2140, z: 920, radius: 380, height: 120, volcano: false, town: true, seed: 37 },
  { name: 'Batu Mercu', x: -540, z: 580, radius: 175, height: 82, volcano: false, town: false, lighthouse: true, seed: 41 },
  { name: 'Pulau Senja', x: 240, z: 2380, radius: 820, height: 360, volcano: true, town: true, seed: 53 },
  { name: 'Pulau Kecil', x: -1380, z: 1900, radius: 560, height: 210, volcano: false, town: false, seed: 67 },
  { name: 'Pulau Timur', x: 2050, z: 1750, radius: 700, height: 260, volcano: true, town: false, seed: 71 },
  { name: 'Pulau Awal', x: -260, z: -620, radius: 620, height: 170, volcano: false, town: true, seed: 83 },
];

// Runway sits on Pulau Api's near shore, aligned with the mail route so the
// final ring hands the pilot straight onto final approach.
export const RUNWAY = {
  x: 760, z: 1480, headingDeg: 32, lengthM: 520, widthM: 46,
  thresholdAltM: 26, name: 'RWY 03 · Pulau Api',
};

export const BOATS = [
  { x: -180, z: 760, headingDeg: 80, seed: 3 },
  { x: 620, z: 620, headingDeg: 300, seed: 5 },
  { x: 1180, z: 1560, headingDeg: 20, seed: 7 },
  { x: -900, z: 1500, headingDeg: 140, seed: 9 },
];

export const MISSIONS = [
  {
    id: 'mail', title: '1 · VOLCANO MAIL RUN',
    brief: 'Antar 5 paket lewat ring emas, lalu mendarat di Pulau Api.',
    cargo: '5 paket pos', windKt: 6, windFromDeg: 290, fuel: 100,
    parSeconds: 150, start: { x: 0, z: 0, altM: 195, headingDeg: 32, speedKt: 112 },
    rings: [
      { x: 225, z: 360, altM: 205, radiusM: 48 },
      { x: 425, z: 695, altM: 235, radiusM: 46 },
      { x: 565, z: 1005, altM: 185, radiusM: 46 },
      { x: 660, z: 1245, altM: 140, radiusM: 48 },
      { x: 715, z: 1395, altM: 105, radiusM: 50 },
    ],
  },
  {
    id: 'medevac', title: '2 · MEDEVAC SENJA',
    brief: 'Obat untuk klinik pulau: ring rendah, bahan bakar pas, waktu ketat.',
    cargo: 'kotak obat', windKt: 11, windFromDeg: 250, fuel: 72,
    parSeconds: 115, start: { x: -520, z: -160, altM: 150, headingDeg: 48, speedKt: 122 },
    rings: [
      { x: -120, z: 300, altM: 130, radiusM: 44 },
      { x: 260, z: 640, altM: 105, radiusM: 44 },
      { x: 545, z: 980, altM: 140, radiusM: 46 },
      { x: 685, z: 1300, altM: 105, radiusM: 48 },
    ],
  },
  {
    id: 'strait', title: '3 · ANGIN SELAT',
    brief: 'Angin silang kuat di selat. Jaga bank, hemat fuel, flare yang lembut.',
    cargo: 'surat & peta laut', windKt: 19, windFromDeg: 310, fuel: 86,
    parSeconds: 170, start: { x: 420, z: -420, altM: 260, headingDeg: 18, speedKt: 108 },
    rings: [
      { x: 520, z: 60, altM: 250, radiusM: 48 },
      { x: 430, z: 520, altM: 200, radiusM: 46 },
      { x: 585, z: 930, altM: 165, radiusM: 46 },
      { x: 665, z: 1210, altM: 135, radiusM: 48 },
      { x: 715, z: 1395, altM: 105, radiusM: 50 },
    ],
  },
];

// Terrain height under a world point: smooth cones for islands, sea at 0.
// The flight model uses it for ground collision; the renderer for shading.
export function terrainHeightAt(x, z) {
  // The runway bench is flattened into Pulau Api's shore.
  const headingRad = RUNWAY.headingDeg * Math.PI / 180;
  const dxr = x - RUNWAY.x, dzr = z - RUNWAY.z;
  const along = dxr * Math.sin(headingRad) + dzr * Math.cos(headingRad);
  const side = dxr * Math.cos(headingRad) - dzr * Math.sin(headingRad);
  if (along > -90 && along < RUNWAY.lengthM + 60 && Math.abs(side) < 95) {
    return RUNWAY.thresholdAltM;
  }
  let best = 0;
  for (const island of ISLANDS) {
    const dx = x - island.x, dz = z - island.z;
    const dist = Math.hypot(dx, dz);
    if (dist < island.radius) {
      const t = 1 - dist / island.radius;
      const h = island.height * Math.pow(t, 1.35);
      if (h > best) best = h;
    }
  }
  return best;
}

export function distanceToRunwayThreshold(x, z) {
  return Math.hypot(x - RUNWAY.x, z - RUNWAY.z);
}

// Where the pilot should look next: the active ring, then the runway.
export function activeObjective(state) {
  const mission = MISSIONS[state.missionIndex];
  if (state.ringIndex < mission.rings.length) {
    const ring = mission.rings[state.ringIndex];
    return { kind: 'ring', x: ring.x, z: ring.z, altM: ring.altM, label: 'RING ' + (state.ringIndex + 1) + '/' + mission.rings.length };
  }
  return { kind: 'runway', x: RUNWAY.x, z: RUNWAY.z, altM: RUNWAY.thresholdAltM, label: 'LAND · ' + RUNWAY.name };
}

export function townLightSeed(island, i) {
  return island.seed * 100 + i * 7 + hash01(island.seed + i) * 13;
}
