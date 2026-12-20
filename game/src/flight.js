// Flight model: throttle, bank and pitch discipline, stall, crosswind
// drift, fuel and hull, ring capture and the landing verdict. The model
// is deliberately readable — every force the pilot feels is named here.
import { FLIGHT, SCORE, clamp, wrapDegrees, angleDeltaDeg } from './config.js';
import { MISSIONS, RUNWAY, terrainHeightAt } from './world.js';

export function createSortie(missionIndex) {
  const mission = MISSIONS[missionIndex];
  return {
    mode: 'title', missionIndex,
    x: mission.start.x, z: mission.start.z, altM: mission.start.altM,
    headingDeg: mission.start.headingDeg, speedKt: mission.start.speedKt,
    pitchDeg: 2, bankDeg: 0, throttle: 0.72, verticalSpeedMps: 0,
    fuel: mission.fuel, hull: 100, ringIndex: 0, score: 0,
    elapsedSec: 0, message: '', messageUntil: 0, stalled: false,
    landed: false, crashed: false, verdict: '', verdictDetail: '',
    ringFlash: 0, shake: 0, propPhase: 0, timeSec: 0,
  };
}

export function startSortie(state, missionIndex) {
  const fresh = createSortie(missionIndex);
  Object.assign(state, fresh);
  state.mode = 'fly';
  state.message = MISSIONS[missionIndex].cargo.toUpperCase() + ' DI KABIN — IKUTI RING EMAS';
  state.messageUntil = 4;
}

function applyControls(state, input, dt) {
  const bankTarget = input.bank * FLIGHT.maxBankDeg;
  const pitchTarget = input.pitch * FLIGHT.maxPitchDeg;
  state.bankDeg += clamp(bankTarget - state.bankDeg, -95 * dt, 95 * dt);
  state.pitchDeg += clamp(pitchTarget - state.pitchDeg, -55 * dt, 55 * dt);
  if (input.throttleUp) state.throttle = clamp(state.throttle + 0.55 * dt, 0, 1);
  if (input.throttleDown) state.throttle = clamp(state.throttle - 0.55 * dt, 0, 1);
  if (input.throttleSet !== null) state.throttle = clamp(input.throttleSet, 0, 1);
}

function applyAerodynamics(state, dt) {
  const mission = MISSIONS[state.missionIndex];
  const thrustKt = state.throttle * 128;
  const pitchDragKt = Math.max(0, state.pitchDeg) * 1.15;
  const bankDragKt = Math.abs(state.bankDeg) * 0.22;
  const targetKt = clamp(34 + thrustKt - pitchDragKt - bankDragKt, 0, FLIGHT.maxKt);
  state.speedKt += (targetKt - state.speedKt) * Math.min(1, dt * 0.55);
  state.stalled = state.speedKt < FLIGHT.stallSpeedKt && state.altM > terrainHeightAt(state.x, state.z) + 4;

  const turnDeg = (state.bankDeg / FLIGHT.maxBankDeg) * FLIGHT.turnRateDegPerSec
    * clamp(state.speedKt / FLIGHT.cruiseKt, 0.35, 1.25);
  state.headingDeg = wrapDegrees(state.headingDeg + turnDeg * dt);

  let climb = state.pitchDeg * FLIGHT.climbPerPitch * clamp(state.speedKt / 95, 0.2, 1.3);
  if (state.stalled) climb -= FLIGHT.gravitySink + (FLIGHT.stallSpeedKt - state.speedKt) * 0.35;
  if (state.throttle < 0.18) climb -= 2.2;
  state.verticalSpeedMps += (climb - state.verticalSpeedMps) * Math.min(1, dt * 2.4);
  state.altM = clamp(state.altM + state.verticalSpeedMps * dt, 0, FLIGHT.ceilingM);

  const speedMps = state.speedKt * 0.514;
  const headingRad = state.headingDeg * Math.PI / 180;
  const windRad = (mission.windFromDeg + 180) * Math.PI / 180;
  const windMps = mission.windKt * 0.514;
  state.x += (Math.sin(headingRad) * speedMps + Math.sin(windRad) * windMps) * dt;
  state.z += (Math.cos(headingRad) * speedMps + Math.cos(windRad) * windMps) * dt;

  if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - FLIGHT.fuelBurnPerSec * (0.35 + state.throttle) * dt);
  if (state.fuel <= 0) state.throttle = Math.max(0, state.throttle - dt * 0.4);
  state.propPhase += dt * (6 + state.throttle * 46);
}

function checkRingCapture(state) {
  const mission = MISSIONS[state.missionIndex];
  if (state.ringIndex >= mission.rings.length) return;
  const ring = mission.rings[state.ringIndex];
  const horizontal = Math.hypot(state.x - ring.x, state.z - ring.z);
  const vertical = Math.abs(state.altM - ring.altM);
  if (horizontal < ring.radiusM && vertical < ring.radiusM * 0.92) {
    const centered = 1 - Math.hypot(horizontal, vertical) / (ring.radiusM * 1.25);
    const gained = Math.round(SCORE.ringBase + SCORE.ringCenterBonus * clamp(centered, 0, 1));
    state.score += gained;
    state.ringIndex += 1;
    state.ringFlash = 1;
    state.message = state.ringIndex >= mission.rings.length
      ? 'SEMUA PAKET TERANTAR — FINAL APPROACH, FLARE PELAN'
      : 'RING ' + state.ringIndex + ' BERSIH +' + gained + ' — LANJUT KE RING BERIKUTNYA';
    state.messageUntil = state.elapsedSec + 3.2;
  }
}

// The landing verdict reads like a debrief, not a binary: alignment,
// sink rate, bank and speed each earn or cost points.
export function judgeLanding(state) {
  const alignErr = Math.abs(angleDeltaDeg(state.headingDeg, RUNWAY.headingDeg));
  const sink = -state.verticalSpeedMps;
  const notes = [];
  let quality = 1;
  if (alignErr > 14) { quality -= 0.35; notes.push('hidung pesawat miring dari garis runway'); }
  else if (alignErr > 6) { quality -= 0.14; notes.push('alignment agak meleset'); }
  else notes.push('alignment lurus di garis tengah');
  if (sink > 6.5) { quality -= 0.4; notes.push('sentuhan keras, ponton menghantam'); }
  else if (sink > 3.4) { quality -= 0.18; notes.push('flare terlambat sedikit'); }
  else notes.push('flare lembut, roda menyentuh seperti kapas');
  if (Math.abs(state.bankDeg) > 16) { quality -= 0.22; notes.push('sayap belum rata saat menyentuh'); }
  if (state.speedKt > 96) { quality -= 0.2; notes.push('terlalu cepat di threshold'); }
  else if (state.speedKt < 52) { quality -= 0.12; notes.push('nyaris stall di atas runway'); }
  quality = clamp(quality, 0.05, 1);
  const mission = MISSIONS[state.missionIndex];
  const timeBonus = Math.max(0, mission.parSeconds - state.elapsedSec) * SCORE.timeBonusPerSec;
  const total = Math.round(SCORE.landingBase + SCORE.smoothLanding * quality
    + state.fuel * SCORE.fuelLeftPerUnit + state.hull * SCORE.hullLeftPerUnit
    + timeBonus + (state.hull > 55 ? SCORE.cargoIntact : 0));
  state.score += total;
  state.verdict = quality > 0.82 ? 'PENDARATAN SEMPURNA' : quality > 0.55 ? 'MENDARAT DENGAN SELAMAT' : 'MENDARAT — KERAS, TAPI UTUH';
  state.verdictDetail = notes.join(' · ') + '. Bonus pendaratan +' + total + '.';
}

function checkGroundContact(state) {
  const groundM = terrainHeightAt(state.x, state.z);
  const overSea = groundM < 3;
  const nearRunway = Math.hypot(state.x - RUNWAY.x, state.z - RUNWAY.z) < RUNWAY.lengthM * 0.72;
  if (state.altM > groundM + 2.5) return;
  const gentle = state.verticalSpeedMps > -7 && Math.abs(state.bankDeg) < 24 && state.speedKt < 118;
  if (nearRunway && state.ringIndex >= MISSIONS[state.missionIndex].rings.length && gentle) {
    state.altM = groundM + 2;
    state.landed = true;
    state.mode = 'end';
    judgeLanding(state);
    return;
  }
  if (overSea && gentle && state.speedKt < 82) {
    state.crashed = true; state.mode = 'end';
    state.verdict = 'MENDARAT DI LAUT';
    state.verdictDetail = 'Pontoon amfibi menyelamatkan paket, tapi misi belum sampai runway. Hull tersisa ' + Math.round(state.hull) + '%.';
    state.hull = Math.max(8, state.hull - 34);
    return;
  }
  state.crashed = true; state.mode = 'end'; state.shake = 1;
  state.hull = Math.max(0, state.hull - 62);
  state.verdict = overSea ? 'MENGHANTAM LAUT' : 'MENGHANTAM LERENG';
  state.verdictDetail = 'Kecepatan ' + Math.round(state.speedKt) + ' kt, sink ' + Math.abs(state.verticalSpeedMps).toFixed(1) + ' m/s. Kurangi throttle lebih awal dan flare di atas threshold.';
}

export function stepFlight(state, input, dt) {
  if (state.mode !== 'fly') return;
  state.elapsedSec += dt;
  applyControls(state, input, dt);
  applyAerodynamics(state, dt);
  checkRingCapture(state);
  checkGroundContact(state);
  if (state.ringFlash > 0) state.ringFlash = Math.max(0, state.ringFlash - dt * 1.4);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.8);
  if (state.fuel <= 0 && state.messageUntil < state.elapsedSec) {
    state.message = 'FUEL HABIS — MELUNCUR KE RUNWAY, JAGA KECEPATAN DI ATAS STALL';
    state.messageUntil = state.elapsedSec + 3;
  }
  if (state.stalled && state.messageUntil < state.elapsedSec) {
    state.message = 'STALL! TURUNKAN HIDUNG, TAMBAH THROTTLE';
    state.messageUntil = state.elapsedSec + 1.6;
  }
}
