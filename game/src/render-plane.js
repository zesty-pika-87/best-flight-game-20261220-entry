// The aircraft: a little amphibian mail plane seen from chase view, three
// quarters behind — shaded fuselage, high wing, twin pontoons, spinning
// prop blur, blinking nav lights and a mail satchel in the open hatch.
import { clamp } from './config.js';

function wingShape(ctx, side, bankLift) {
  ctx.beginPath();
  ctx.moveTo(side * 18, -34);
  ctx.lineTo(side * 196, -58 + bankLift * side);
  ctx.quadraticCurveTo(side * 224, -54 + bankLift * side, side * 218, -38 + bankLift * side);
  ctx.lineTo(side * 34, -6);
  ctx.closePath();
}

function paintWing(ctx, side, bankLift) {
  wingShape(ctx, side, bankLift);
  const grad = ctx.createLinearGradient(0, -70, 0, 0);
  grad.addColorStop(0, '#f6e3c2');
  grad.addColorStop(0.55, '#e8b06a');
  grad.addColorStop(1, '#b96a44');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,40,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Rib lines and a sunset-red tip band.
  ctx.strokeStyle = 'rgba(120,70,45,0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(side * (30 + t * 168), -30 - t * 24 + bankLift * side * t);
    ctx.lineTo(side * (40 + t * 168), -8 - t * 26 + bankLift * side * t);
    ctx.stroke();
  }
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(side * 178, -55 + bankLift * side);
  ctx.lineTo(side * 218, -52 + bankLift * side);
  ctx.lineTo(side * 214, -36 + bankLift * side);
  ctx.lineTo(side * 176, -38 + bankLift * side);
  ctx.closePath(); ctx.fill();
}

function paintPontoon(ctx, side) {
  const x = side * 52;
  ctx.strokeStyle = '#6b4a3f';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(side * 26, 34); ctx.lineTo(x, 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(side * 30, 8); ctx.lineTo(x + side * 4, 62); ctx.stroke();
  const grad = ctx.createLinearGradient(x - 14, 60, x + 14, 92);
  grad.addColorStop(0, '#f2e6d0');
  grad.addColorStop(0.6, '#d9a05f');
  grad.addColorStop(1, '#9c5a3c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 15, 72);
  ctx.quadraticCurveTo(x - 16, 60, x - 4, 58);
  ctx.lineTo(x + 10, 60);
  ctx.quadraticCurveTo(x + 20, 66, x + 15, 76);
  ctx.quadraticCurveTo(x + 4, 88, x - 8, 84);
  ctx.quadraticCurveTo(x - 15, 80, x - 15, 72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,40,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function paintTail(ctx) {
  // Horizontal stabiliser.
  ctx.fillStyle = '#e0a35e';
  ctx.beginPath();
  ctx.moveTo(-92, 44); ctx.lineTo(-30, 30); ctx.lineTo(30, 30); ctx.lineTo(92, 44);
  ctx.lineTo(86, 58); ctx.lineTo(-86, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(-92, 44, 20, 13);
  ctx.fillRect(72, 44, 20, 13);
  // Vertical fin with the Senja sun roundel.
  const fin = ctx.createLinearGradient(0, -66, 0, 44);
  fin.addColorStop(0, '#e86a4a');
  fin.addColorStop(1, '#a83a4a');
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-7, 42);
  ctx.quadraticCurveTo(-10, -28, 4, -62);
  ctx.quadraticCurveTo(16, -66, 18, -40);
  ctx.lineTo(14, 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(5, -34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e86a4a';
  ctx.beginPath(); ctx.arc(5, -34, 6, 0, Math.PI * 2); ctx.fill();
}

function paintFuselage(ctx, state) {
  const grad = ctx.createLinearGradient(-46, -40, 46, 60);
  grad.addColorStop(0, '#f8ecd2');
  grad.addColorStop(0.45, '#eec27e');
  grad.addColorStop(0.8, '#c97e4a');
  grad.addColorStop(1, '#9c5a3c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.quadraticCurveTo(38, -52, 44, -14);
  ctx.quadraticCurveTo(46, 26, 26, 52);
  ctx.quadraticCurveTo(12, 66, 0, 66);
  ctx.quadraticCurveTo(-12, 66, -26, 52);
  ctx.quadraticCurveTo(-46, 26, -44, -14);
  ctx.quadraticCurveTo(-38, -52, 0, -58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,40,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Sunset cheatline.
  ctx.strokeStyle = '#c94f4f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-42, 12); ctx.quadraticCurveTo(0, 26, 42, 12);
  ctx.stroke();
  ctx.strokeStyle = '#2e7d74';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-42, 22); ctx.quadraticCurveTo(0, 36, 42, 22);
  ctx.stroke();
  // Cockpit glass with a warm instrument glow inside.
  const glass = ctx.createLinearGradient(0, -58, 0, -16);
  glass.addColorStop(0, '#ffe9b8');
  glass.addColorStop(0.5, '#7fb6c9');
  glass.addColorStop(1, '#2b4a6e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-26, -22);
  ctx.quadraticCurveTo(-24, -52, 0, -56);
  ctx.quadraticCurveTo(24, -52, 26, -22);
  ctx.quadraticCurveTo(0, -13, -26, -22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,90,0.9)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(-13 + i * 9, -24, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Pilot silhouette.
  ctx.fillStyle = '#3a2b4d';
  ctx.beginPath(); ctx.arc(0, -38, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b06a';
  ctx.fillRect(-9, -47, 18, 4.5);
  // Registration and mail marking.
  ctx.fillStyle = '#5a3325';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POS·SENJA', 0, 48);
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.fillText('PK-SNJ', 0, 60);
  if (state.ringFlash > 0.4) {
    ctx.fillStyle = 'rgba(255,240,180,' + (state.ringFlash - 0.4) + ')';
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
  }
}

function paintPropeller(ctx, state) {
  // Prop disc seen edge-on from behind the wing, offset above the nose.
  ctx.save();
  ctx.translate(0, -66);
  ctx.fillStyle = 'rgba(40,26,40,0.14)';
  ctx.beginPath(); ctx.ellipse(0, 0, 64, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 64, 12, 0, 0, Math.PI * 2); ctx.stroke();
  const blur = clamp(state.throttle, 0.08, 1);
  ctx.strokeStyle = 'rgba(60,36,36,' + (0.35 + blur * 0.4) + ')';
  ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    const a = state.propPhase + i * Math.PI * 2 / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 2.4);
    ctx.lineTo(Math.cos(a) * 61, Math.sin(a) * 10.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function paintNavLights(ctx, state, bankLift) {
  const blink = (state.timeSec % 1.1) < 0.14;
  const lights = [
    { x: -216, y: -46 - bankLift, color: '#ff4d4d' },
    { x: 216, y: -46 + bankLift, color: '#4dff88' },
    { x: 0, y: 62, color: '#ffffff' },
  ];
  for (const light of lights) {
    const glow = ctx.createRadialGradient(light.x, light.y, 1, light.x, light.y, blink ? 22 : 11);
    glow.addColorStop(0, light.color);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(light.x, light.y, blink ? 22 : 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = light.color;
    ctx.beginPath(); ctx.arc(light.x, light.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, -64, 4, 0, Math.PI * 2); ctx.fill();
  }
}

// Exhaust puffs and wingtip vapour trails sell the speed.
function paintTrails(ctx, state, bankLift) {
  for (const side of [-1, 1]) {
    ctx.strokeStyle = 'rgba(255,240,220,0.30)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const tipX = side * 212, tipY = -44 + bankLift * side;
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(tipX + side * 26, tipY + 52, tipX + side * 8, tipY + 118);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const t = ((state.timeSec * 1.6 + i / 7) % 1);
    ctx.fillStyle = 'rgba(90,70,90,' + (0.20 * (1 - t)) + ')';
    ctx.beginPath();
    ctx.arc(24 + t * 30, 30 + t * 66, 4 + t * 13, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function paintAircraft(ctx, state) {
  const shakeX = state.shake > 0 ? Math.sin(state.timeSec * 61) * state.shake * 7 : 0;
  const bobY = Math.sin(state.timeSec * 1.9) * 3 - state.pitchDeg * 1.1;
  ctx.save();
  ctx.translate(640 + shakeX, 522 + bobY);
  ctx.scale(1.22, 1.22);
  ctx.rotate(state.bankDeg * Math.PI / 180 * 0.82);
  const bankLift = clamp(state.bankDeg, -62, 62) * 0.55;
  // Soft shadow blob far below sells altitude over the sea.
  ctx.fillStyle = 'rgba(10,20,40,0.18)';
  ctx.beginPath(); ctx.ellipse(26, 168, 150, 20, 0, 0, Math.PI * 2); ctx.fill();
  paintTrails(ctx, state, bankLift);
  paintWing(ctx, -1, bankLift);
  paintWing(ctx, 1, bankLift);
  paintPontoon(ctx, -1);
  paintPontoon(ctx, 1);
  paintTail(ctx);
  paintFuselage(ctx, state);
  paintPropeller(ctx, state);
  paintNavLights(ctx, state, bankLift);
  ctx.restore();
}
