// Senja Nusantara game loop: fixed-step flight, sunset world, aircraft,
// slim HUD and screens. Title scene flies itself gently behind the menu.
import { VIEW, clamp } from './config.js';
import { createSortie, startSortie, stepFlight } from './flight.js';
import { paintWorld } from './render-terrain.js';
import { paintAircraft } from './render-plane.js';
import { paintHud } from './hud.js';
import { paintTitleScreen, paintDebriefScreen, paintPauseScreen } from './screens.js';
import { createInput, missionCardAt } from './input.js';
import { createAudio } from './audio.js';
import { stagedShotFromQuery, applyStagedShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = createSortie(0);
const input = createInput(canvas);
const audio = createAudio();
const stagedShot = stagedShotFromQuery();
if (stagedShot) applyStagedShot(state, stagedShot);

let paused = false;
let lastRingIndex = state.ringIndex;
let lastMode = state.mode;
let stallBuzzAt = 0;

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = Math.floor(VIEW.width * scale) + 'px';
  canvas.style.height = Math.floor(VIEW.height * scale) + 'px';
  canvas.style.left = Math.floor((window.innerWidth - VIEW.width * scale) / 2) + 'px';
  canvas.style.top = Math.floor((window.innerHeight - VIEW.height * scale) / 2) + 'px';
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (state.mode === 'title') {
    const card = missionCardAt(input.mouse);
    if (card >= 0) {
      if (card === state.missionIndex) startSortie(state, card);
      else state.missionIndex = card;
    }
  }
});
window.addEventListener('keydown', () => audio.unlock());

function handleMenuKeys() {
  for (let i = 0; i < 3; i++) {
    if (input.wasPressed(String(i + 1))) {
      if (state.mode === 'title' || state.mode === 'end') state.missionIndex = i;
    }
  }
  if (input.wasPressed('enter')) {
    if (state.mode === 'title' || state.mode === 'end') startSortie(state, state.missionIndex);
  }
  if (input.wasPressed('t') && state.mode !== 'title') {
    const keepMission = state.missionIndex;
    Object.assign(state, createSortie(keepMission));
  }
  if (input.wasPressed('r') && state.mode !== 'title') startSortie(state, state.missionIndex);
  if (input.wasPressed('p') && state.mode === 'fly') paused = !paused;
  input.clearPressed();
}

// Behind the title menu the plane holds a gentle sunset circuit so the
// first thing a player sees is the archipelago alive, not a static card.
function driftTitleScene(dt) {
  state.timeSec += dt;
  state.headingDeg = 32 + Math.sin(state.timeSec * 0.11) * 9;
  state.bankDeg = Math.cos(state.timeSec * 0.11) * -8;
  state.altM = 205 + Math.sin(state.timeSec * 0.23) * 9;
  state.propPhase += dt * 38;
}

function announceStateChanges() {
  if (state.ringIndex > lastRingIndex) audio.ringChime();
  lastRingIndex = state.ringIndex;
  if (state.mode === 'end' && lastMode !== 'end') {
    if (state.landed) audio.touchdown(); else audio.crash();
  }
  lastMode = state.mode;
  if (state.stalled && state.timeSec - stallBuzzAt > 0.9) {
    audio.stallBuzz();
    stallBuzzAt = state.timeSec;
  }
  const status = document.getElementById('status');
  if (status) {
    status.textContent = state.mode === 'fly'
      ? 'Altitude ' + Math.round(state.altM * 3.281) + ' feet, speed ' + Math.round(state.speedKt) + ' knots, heading ' + Math.round(state.headingDeg) + ' degrees.'
      : state.verdict || 'Senja Nusantara title screen.';
  }
}

function renderFrame() {
  paintWorld(ctx, state);
  paintAircraft(ctx, state);
  if (state.mode === 'title') {
    paintTitleScreen(ctx, state);
  } else if (state.mode === 'end') {
    paintHud(ctx, state);
    paintDebriefScreen(ctx, state);
  } else {
    paintHud(ctx, state);
    if (paused) paintPauseScreen(ctx);
  }
}

let previousMs = performance.now();
let accumulator = 0;
function frame(nowMs) {
  const dt = clamp((nowMs - previousMs) / 1000, 0, 0.1);
  previousMs = nowMs;
  if (!stagedShot) {
    handleMenuKeys();
    if (state.mode === 'title') driftTitleScene(dt);
    else if (state.mode === 'fly' && !paused) {
      accumulator += dt;
      const step = 1 / 120;
      while (accumulator >= step) {
        state.timeSec += step;
        stepFlight(state, input.read(state), step);
        accumulator -= step;
      }
    } else {
      state.timeSec += dt;
      state.propPhase += dt * 12;
    }
    announceStateChanges();
    audio.update(state);
  }
  renderFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
