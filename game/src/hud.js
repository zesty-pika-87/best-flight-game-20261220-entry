// Slim glass HUD: a thin top strip with ALT / SPD / HDG in large type, a
// mission banner, small fuel/hull/throttle gauges and an archipelago
// minimap. Nothing here covers the flying — the scene stays the star.
import { VIEW, SKY, clamp, formatClock, angleDeltaDeg } from './config.js';
import { MISSIONS, ISLANDS, RUNWAY, activeObjective } from './world.js';

function glassPanel(ctx, x, y, w, h, radius) {
  ctx.fillStyle = SKY.glass;
  ctx.strokeStyle = SKY.glassEdge;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill(); ctx.stroke();
}

function instrument(ctx, label, value, unit, x, warn) {
  ctx.textAlign = 'left';
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(label, x, 24);
  ctx.fillStyle = warn ? SKY.danger : SKY.hudText;
  ctx.font = '800 31px system-ui, sans-serif';
  ctx.fillText(value, x, 54);
  const valueWidth = ctx.measureText(value).width;
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(unit, x + valueWidth + 5, 54);
}

function paintTopStrip(ctx, state) {
  glassPanel(ctx, 14, 12, 560, 58, 14);
  const altFt = Math.round(state.altM * 3.281 / 10) * 10;
  instrument(ctx, 'ALT', String(altFt), 'FT', 30, state.altM < 45);
  instrument(ctx, 'SPD', String(Math.round(state.speedKt)), 'KT', 196, state.stalled);
  instrument(ctx, 'HDG', String(Math.round(state.headingDeg)).padStart(3, '0') + '°', '', 340, false);
  // Vertical speed needle beside altitude.
  const vs = clamp(state.verticalSpeedMps, -12, 12);
  ctx.fillStyle = vs >= 0 ? SKY.good : SKY.danger;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText((vs >= 0 ? '▲' : '▼') + Math.abs(vs).toFixed(1), 468, 38);
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('V/S M/S', 468, 56);

  // Mission banner, right of the instruments.
  const mission = MISSIONS[state.missionIndex];
  const objective = activeObjective(state);
  const distM = Math.round(Math.hypot(state.x - objective.x, state.z - objective.z));
  glassPanel(ctx, 588, 12, 678, 58, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = SKY.hudText;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(mission.title + '  ·  ' + objective.label, 606, 38);
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '600 14px system-ui, sans-serif';
  const wind = 'ANGIN ' + mission.windKt + 'KT DARI ' + mission.windFromDeg + '°';
  ctx.fillText(objective.kind === 'ring' ? 'JARAK ' + distM + ' M · ' + wind : 'THRESHOLD ' + distM + ' M · ' + wind, 606, 59);
  ctx.textAlign = 'right';
  ctx.fillStyle = SKY.ringGold;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(String(state.score), 1250, 40);
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('SKOR · ' + formatClock(state.elapsedSec), 1250, 59);
}

function gaugeBar(ctx, label, value, x, y, color) {
  ctx.textAlign = 'left';
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,246,224,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, 132, 10, 5); ctx.fill();
  ctx.fillStyle = value < 24 ? SKY.danger : color;
  ctx.beginPath(); ctx.roundRect(x, y, 132 * clamp(value, 0, 100) / 100, 10, 5); ctx.fill();
  ctx.fillStyle = SKY.hudText;
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText(Math.round(value) + '', x + 138, y + 10);
}

function paintGauges(ctx, state) {
  glassPanel(ctx, 14, 586, 196, 120, 14);
  gaugeBar(ctx, 'FUEL', state.fuel, 28, 618, SKY.ringGold);
  gaugeBar(ctx, 'HULL', state.hull, 28, 652, SKY.good);
  gaugeBar(ctx, 'THROTTLE', state.throttle * 100, 28, 686, '#7fb6c9');
}

function paintMinimap(ctx, state) {
  const x = 1072, y = 512, w = 194, h = 194;
  glassPanel(ctx, x, y, w, h, 14);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 11); ctx.clip();
  ctx.fillStyle = '#173a5e';
  ctx.fillRect(x, y, w, h);
  const toMap = (wx, wz) => ({
    x: x + w / 2 + (wx - state.x) * 0.04,
    y: y + h / 2 - (wz - state.z) * 0.04,
  });
  for (const island of ISLANDS) {
    const p = toMap(island.x, island.z);
    ctx.fillStyle = island.volcano ? '#4a7d4a' : '#2e7d46';
    ctx.beginPath(); ctx.arc(p.x, p.y, island.radius * 0.04, 0, Math.PI * 2); ctx.fill();
    if (island.volcano) {
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  const mission = MISSIONS[state.missionIndex];
  mission.rings.forEach((ring, index) => {
    if (index < state.ringIndex) return;
    const p = toMap(ring.x, ring.z);
    ctx.strokeStyle = index === state.ringIndex ? SKY.ringGold : 'rgba(255,205,110,0.5)';
    ctx.lineWidth = index === state.ringIndex ? 2.6 : 1.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, index === state.ringIndex ? 6 : 4, 0, Math.PI * 2); ctx.stroke();
  });
  const rwy = toMap(RUNWAY.x, RUNWAY.z);
  ctx.fillStyle = '#f5ecd8';
  ctx.fillRect(rwy.x - 2, rwy.y - 9, 4, 18);
  // Aircraft arrow.
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(state.headingDeg * Math.PI / 180);
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('PETA KEPULAUAN', x + 12, y + 20);
  ctx.fillText('N ↑', x + w - 34, y + 20);
}

// Objective arrow pinned to the screen edge when the target is off-axis.
function paintObjectiveArrow(ctx, state) {
  const objective = activeObjective(state);
  const bearing = Math.atan2(objective.x - state.x, objective.z - state.z) * 180 / Math.PI;
  const delta = angleDeltaDeg(state.headingDeg, bearing);
  const cx = 640, cy = 162;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(delta * Math.PI / 180);
  ctx.fillStyle = 'rgba(255,211,77,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(10, 9); ctx.lineTo(0, 3); ctx.lineTo(-10, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = SKY.hudText;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(objective.kind === 'ring' ? 'RING' : 'RUNWAY', cx, cy + 34);
}

function paintMessage(ctx, state) {
  if (state.elapsedSec > state.messageUntil || !state.message) return;
  ctx.font = '800 19px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 44;
  glassPanel(ctx, (VIEW.width - w) / 2, 84, w, 40, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.stalled ? SKY.danger : SKY.ringHot;
  ctx.fillText(state.message, VIEW.width / 2, 111);
}

function paintControlsHint(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,246,224,0.78)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('A/D bank · ↑/↓ pitch · W/S throttle · mouse steer · P pause · R restart', 640, 706);
}

export function paintHud(ctx, state) {
  paintTopStrip(ctx, state);
  paintGauges(ctx, state);
  paintMinimap(ctx, state);
  if (state.mode === 'fly') paintObjectiveArrow(ctx, state);
  paintMessage(ctx, state);
  paintControlsHint(ctx);
  if (state.ringFlash > 0) {
    ctx.fillStyle = 'rgba(255,211,77,' + state.ringFlash * 0.13 + ')';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
