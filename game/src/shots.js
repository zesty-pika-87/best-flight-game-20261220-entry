// Deterministic screenshot staging: ?shot=cover|title|flare|end freezes a
// composed moment of real gameplay — same renderers, same HUD, fixed time
// and state — so the cover shows exactly what a pilot sees at golden hour.
import { createSortie } from './flight.js';
import { MISSIONS } from './world.js';

export function stagedShotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  return ['cover', 'title', 'flare', 'end'].includes(shot) ? shot : null;
}

export function applyStagedShot(state, shot) {
  const fresh = createSortie(0);
  Object.assign(state, fresh);
  state.timeSec = 14.35;
  state.elapsedSec = 38;
  state.score = 1240;
  state.fuel = 78;
  state.hull = 96;

  if (shot === 'title') {
    state.mode = 'title';
    state.missionIndex = 0;
    state.x = -40; state.z = -90; state.altM = 205;
    state.headingDeg = 32; state.speedKt = 112; state.bankDeg = -7; state.pitchDeg = 2;
    return;
  }
  if (shot === 'flare') {
    // Short final over the approach lights: runway filling the view, PAPI
    // beside the threshold, volcano shoulder behind the strip.
    state.mode = 'fly';
    state.ringIndex = MISSIONS[0].rings.length;
    state.x = 430; state.z = 1010; state.altM = 118;
    state.headingDeg = 38; state.speedKt = 74; state.bankDeg = 3;
    state.pitchDeg = 5; state.throttle = 0.34; state.verticalSpeedMps = -2.4;
    state.score = 4680; state.fuel = 41; state.elapsedSec = 96;
    state.message = 'FINAL — FLARE PELAN, JAGA GARIS TENGAH';
    state.messageUntil = 999;
    return;
  }
  if (shot === 'end') {
    state.mode = 'end';
    state.landed = true;
    state.ringIndex = MISSIONS[0].rings.length;
    state.x = 655; state.z = 1310; state.altM = 132;
    state.headingDeg = 32; state.speedKt = 88; state.bankDeg = -5; state.pitchDeg = 3;
    state.score = 7920; state.fuel = 38; state.elapsedSec = 121;
    state.verdict = 'PENDARATAN SEMPURNA';
    state.verdictDetail = 'Alignment lurus di garis tengah · flare lembut, roda menyentuh seperti kapas. Bonus pendaratan +3240.';
    return;
  }
  // Cover: the money moment — big aircraft three-quarter rear, golden ring
  // dead ahead over the strait, volcano island and lit runway beyond,
  // harbour lights and lighthouse to the sides, HUD reading clearly.
  state.mode = 'fly';
  state.x = -6; state.z = -14; state.altM = 202;
  state.headingDeg = 32; state.speedKt = 116; state.bankDeg = -11;
  state.pitchDeg = 3; state.throttle = 0.74; state.verticalSpeedMps = 2.1;
  state.ringIndex = 0;
  state.message = 'RING 1 DI DEPAN — JAGA ALT 650 FT';
  state.messageUntil = 999;
}
