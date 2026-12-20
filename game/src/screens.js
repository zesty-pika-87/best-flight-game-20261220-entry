// Title and debrief screens, drawn over the living sunset scene so the
// archipelago, the aircraft and the first ring stay visible behind them.
import { VIEW, SKY, formatClock } from './config.js';
import { MISSIONS } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(18,11,34,0.72)';
  ctx.strokeStyle = SKY.glassEdge;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();
}

export function paintTitleScreen(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(20,13,34,0.45)';
  ctx.fillRect(0, 0, VIEW.width, 168);
  ctx.fillStyle = SKY.ringHot;
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('SENJA NUSANTARA', 44, 84);
  ctx.fillStyle = SKY.hudText;
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText('VOLCANO MAIL RUN — antar paket senja, mendarat sebelum gelap', 47, 124);
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Pesawat pos amfibi · ring emas di atas selat · fuel, hull & angin silang menentukan nasib sortie', 47, 150);

  MISSIONS.forEach((mission, index) => {
    const x = 44 + index * 404, y = 548, w = 384, h = 128;
    const selected = index === state.missionIndex;
    panel(ctx, x, y, w, h);
    if (selected) {
      ctx.strokeStyle = SKY.ringGold;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.stroke();
    }
    ctx.fillStyle = selected ? SKY.ringGold : SKY.hudText;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(mission.title, x + 20, y + 36);
    ctx.fillStyle = SKY.hudText;
    ctx.font = '600 15px system-ui, sans-serif';
    wrapText(ctx, mission.brief, x + 20, y + 62, w - 40, 20);
    ctx.fillStyle = SKY.hudDim;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(mission.rings.length + ' RING · FUEL ' + mission.fuel + ' · ANGIN ' + mission.windKt + 'KT · PAR ' + formatClock(mission.parSeconds), x + 20, y + 112);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = SKY.hudText;
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('Tekan 1 / 2 / 3 atau klik misi · ENTER untuk terbang', 640, 712);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}

export function paintDebriefScreen(ctx, state) {
  const mission = MISSIONS[state.missionIndex];
  panel(ctx, 352, 128, 576, 392);
  ctx.textAlign = 'center';
  ctx.fillStyle = SKY.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('DEBRIEF · ' + mission.title, 640, 172);
  ctx.fillStyle = state.landed ? SKY.good : SKY.danger;
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText(state.verdict || 'SORTIE SELESAI', 640, 220);
  ctx.fillStyle = SKY.hudText;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  wrapText(ctx, state.verdictDetail, 404, 258, 472, 23);

  const rows = [
    ['Ring bersih', state.ringIndex + ' / ' + mission.rings.length],
    ['Waktu sortie', formatClock(state.elapsedSec) + '  (par ' + formatClock(mission.parSeconds) + ')'],
    ['Fuel tersisa', Math.round(state.fuel) + ''],
    ['Hull', Math.round(state.hull) + '%'],
    ['Kargo', mission.cargo + (state.hull > 55 ? ' — utuh' : ' — terguncang')],
  ];
  ctx.font = '600 16px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 330 + i * 30;
    ctx.fillStyle = SKY.hudDim;
    ctx.textAlign = 'left';
    ctx.fillText(row[0], 404, y);
    ctx.fillStyle = SKY.hudText;
    ctx.textAlign = 'right';
    ctx.fillText(row[1], 876, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = SKY.ringGold;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('SKOR ' + state.score, 640, 496);
  ctx.fillStyle = SKY.hudText;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('ENTER terbang lagi · 1/2/3 ganti misi · T menu', 640, 566);
}

export function paintPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(16,10,30,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = SKY.hudText;
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('JEDA — SENJA MENUNGGU', 640, 348);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('P lanjut · R restart misi · T menu', 640, 388);
}
