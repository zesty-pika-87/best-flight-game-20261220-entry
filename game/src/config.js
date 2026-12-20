// Senja Nusantara tuning: one place for the sunset palette, the flight
// envelope and the scoring weights, so every other module reads the same sky.
export const VIEW = { width: 1280, height: 720, focal: 920 };

export const SKY = {
  zenith: '#2b1b4d', violet: '#5b2a6e', magenta: '#a83a6b',
  ember: '#e86a4a', gold: '#ffb347', sunCore: '#fff3c4',
  seaDeep: '#173a5e', seaMid: '#1d5a74', seaGlow: '#e88a4f',
  islandDark: '#245c3a', islandMid: '#2e7345', islandLit: '#3d8a4f',
  beach: '#d9b878', rock: '#5a4258', rockLit: '#8a5f6b',
  ink: '#140d22', glass: 'rgba(16,10,30,0.62)', glassEdge: 'rgba(255,196,110,0.55)',
  hudText: '#fff6e0', hudDim: '#ffc98a', ringGold: '#ffd34d', ringHot: '#fff0a8',
  danger: '#ff5a4d', good: '#7be495',
};

export const FLIGHT = {
  stallSpeedKt: 46, cruiseKt: 118, maxKt: 172, rotateKt: 58,
  maxBankDeg: 62, maxPitchDeg: 26, turnRateDegPerSec: 26,
  climbPerPitch: 2.35, gravitySink: 9.5, dragPerSec: 0.055,
  fuelBurnPerSec: 0.62, seaLevelM: 0, ceilingM: 1400,
};

export const SCORE = {
  ringBase: 600, ringCenterBonus: 500, landingBase: 1500,
  smoothLanding: 900, fuelLeftPerUnit: 6, hullLeftPerUnit: 8,
  timeBonusPerSec: 4, cargoIntact: 700,
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) { return a + (b - a) * t; }

export function wrapDegrees(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function angleDeltaDeg(from, to) {
  let d = wrapDegrees(to - from);
  if (d > 180) d -= 360;
  return d;
}

// Deterministic hash so sparkles, trees and town lights never flicker
// between frames and screenshot staging is byte-stable.
export function hash01(seed) {
  let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
