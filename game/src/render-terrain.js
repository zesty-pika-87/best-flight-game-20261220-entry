// Sunset archipelago renderer: gradient sky and sun, glittering sea,
// faceted volcanic islands with smoke, harbour lights, a lighthouse beam,
// boats, birds, the golden mail rings and the lit runway. Everything is
// projected from world space behind the aircraft (chase view).
import { VIEW, SKY, clamp, hash01, lerp } from './config.js';
import { ISLANDS, RUNWAY, BOATS, MISSIONS } from './world.js';

// Camera sits behind and above the aircraft, looking along its heading.
// project() turns a world point into screen space plus a depth for sorting.
export function makeCamera(state) {
  const headingRad = state.headingDeg * Math.PI / 180;
  const fx = Math.sin(headingRad), fz = Math.cos(headingRad);
  const rx = Math.cos(headingRad), rz = -Math.sin(headingRad);
  const camX = state.x - fx * 58, camZ = state.z - fz * 58;
  const camAlt = state.altM + 21;
  const horizonY = VIEW.height * 0.44 + state.pitchDeg * 5.2;
  return {
    horizonY,
    project(x, altM, z) {
      const dx = x - camX, dz = z - camZ;
      const forward = dx * fx + dz * fz;
      const right = dx * rx + dz * rz;
      if (forward < 14) return null;
      const scale = VIEW.focal / forward;
      return {
        x: VIEW.width / 2 + right * scale,
        y: horizonY - (altM - camAlt) * scale,
        scale, forward,
      };
    },
  };
}

function paintSky(ctx, state, camera) {
  const grad = ctx.createLinearGradient(0, 0, 0, camera.horizonY + 90);
  grad.addColorStop(0, SKY.zenith);
  grad.addColorStop(0.42, SKY.violet);
  grad.addColorStop(0.72, SKY.magenta);
  grad.addColorStop(0.92, SKY.ember);
  grad.addColorStop(1, SKY.gold);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, camera.horizonY + 2);

  // Low sun, offset toward the route so its glitter path crosses the strait.
  const sunX = VIEW.width * 0.815 - (state.headingDeg - 32) * 4.2;
  const sunY = camera.horizonY - 46;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 330);
  glow.addColorStop(0, 'rgba(255,243,196,0.95)');
  glow.addColorStop(0.18, 'rgba(255,179,71,0.55)');
  glow.addColorStop(1, 'rgba(255,120,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 340, sunY - 340, 680, 680);
  ctx.fillStyle = SKY.sunCore;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,106,74,0.35)';
  ctx.fillRect(sunX - 36, sunY + 12, 72, 4);
  ctx.fillRect(sunX - 36, sunY + 24, 72, 6);
  return { sunX, sunY };
}

function paintCloudLayers(ctx, state, camera) {
  const drift = (state.timeSec * 4 + state.headingDeg * 2.2) % 420;
  for (let layer = 0; layer < 3; layer++) {
    const baseY = 62 + layer * 74;
    const alpha = 0.10 + layer * 0.07;
    for (let i = 0; i < 5; i++) {
      const seed = layer * 31 + i * 17;
      const cx = ((hash01(seed) * 1500 - drift * (0.4 + layer * 0.35)) % 1500 + 1500) % 1500 - 110;
      const cy = baseY + hash01(seed + 2) * 34;
      const w = 150 + hash01(seed + 4) * 230;
      ctx.fillStyle = 'rgba(43,27,77,' + alpha + ')';
      for (let puff = 0; puff < 5; puff++) {
        const px = cx + (puff - 2) * w * 0.22;
        const pr = w * (0.16 + hash01(seed + puff) * 0.1);
        ctx.beginPath(); ctx.ellipse(px, cy, pr, pr * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,150,90,' + (alpha * 0.55) + ')';
      ctx.beginPath(); ctx.ellipse(cx, cy + 11, w * 0.36, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Early stars in the zenith.
  ctx.fillStyle = 'rgba(255,246,224,0.75)';
  for (let i = 0; i < 46; i++) {
    const sx = hash01(i * 3 + 1) * VIEW.width;
    const sy = hash01(i * 7 + 2) * camera.horizonY * 0.34;
    ctx.fillRect(sx, sy, hash01(i) > 0.8 ? 2 : 1.2, 1.2);
  }
}

function paintSea(ctx, state, camera, sun) {
  const grad = ctx.createLinearGradient(0, camera.horizonY, 0, VIEW.height);
  grad.addColorStop(0, '#c96a52');
  grad.addColorStop(0.14, SKY.seaGlow);
  grad.addColorStop(0.34, SKY.seaMid);
  grad.addColorStop(1, SKY.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, camera.horizonY, VIEW.width, VIEW.height - camera.horizonY);

  // Sun glitter path: shimmering dashes narrowing toward the horizon.
  for (let i = 0; i < 150; i++) {
    const t = hash01(i * 13 + 5);
    const y = camera.horizonY + 8 + Math.pow(t, 1.7) * (VIEW.height - camera.horizonY - 30);
    const spread = 26 + (y - camera.horizonY) * 0.55;
    const x = sun.sunX + (hash01(i * 29 + Math.floor(state.timeSec * 2)) - 0.5) * spread * 2;
    const w = 8 + (y - camera.horizonY) * 0.09 * hash01(i * 7);
    ctx.fillStyle = 'rgba(255,' + (170 + Math.floor(hash01(i) * 60)) + ',90,' + (0.25 + hash01(i * 3) * 0.5) + ')';
    ctx.fillRect(x - w / 2, y, w, 2.2);
  }
  // Dark wave strokes for water texture away from the glitter.
  ctx.strokeStyle = 'rgba(10,35,60,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const t = hash01(i * 41 + 9);
    const y = camera.horizonY + 26 + t * (VIEW.height - camera.horizonY - 50);
    const x = hash01(i * 17 + 3) * VIEW.width;
    const w = 22 + t * 90;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
}

function islandFacetColor(island, segment, ringT) {
  const lit = hash01(island.seed + segment * 3) > 0.45;
  if (ringT > 0.82) return island.volcano ? SKY.rock : SKY.islandDark;
  if (ringT > 0.55) return lit ? SKY.islandMid : SKY.islandDark;
  return lit ? SKY.islandLit : SKY.islandMid;
}

// One island as stacked faceted rings: beach rim, green slopes, and for a
// volcano a rocky crater with a lava glow and a drifting smoke plume.
function paintIsland(ctx, state, camera, island) {
  const center = camera.project(island.x, 0, island.z);
  if (!center || center.forward > 5200) return;
  const rx = island.radius * center.scale;
  if (rx < 7 || center.x + rx < -80 || center.x - rx > VIEW.width + 80) return;
  const ry = rx * 0.30;
  const peakY = center.y - island.height * center.scale;
  const segments = 26;

  // Foam and beach rim.
  ctx.fillStyle = 'rgba(255,240,210,0.28)';
  ctx.beginPath(); ctx.ellipse(center.x, center.y + 3, rx * 1.03, ry * 1.06, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = SKY.beach;
  ctx.beginPath(); ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();

  // Terraced contour slopes: stacked wobbled ellipses rising to the peak,
  // each band shaded greener toward the shore and rockier near the top,
  // with facet wedges only inside a band so the island reads as land.
  const bands = 7;
  for (let band = 0; band < bands; band++) {
    const t = band / bands;
    const bandRx = rx * (0.985 - t * 0.80);
    const bandRy = ry * (0.985 - t * 0.72);
    const bandY = lerp(center.y, peakY + ry * 0.22, Math.pow(t, 1.25));
    for (let s = 0; s < segments; s++) {
      const a0 = (s / segments) * Math.PI * 2;
      const a1 = ((s + 1) / segments) * Math.PI * 2;
      const wobble0 = 0.93 + hash01(island.seed + s * 3 + band) * 0.12;
      const wobble1 = 0.93 + hash01(island.seed + (s + 1) * 3 + band) * 0.12;
      ctx.fillStyle = islandFacetColor(island, s + band * 7, t);
      ctx.beginPath();
      ctx.moveTo(center.x, bandY);
      ctx.lineTo(center.x + Math.cos(a0) * bandRx * wobble0, bandY + Math.sin(a0) * bandRy * wobble0);
      ctx.lineTo(center.x + Math.cos(a1) * bandRx * wobble1, bandY + Math.sin(a1) * bandRy * wobble1);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,60,40,0.18)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(center.x, bandY, bandRx, bandRy, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Sunlit shoulder highlight.
  ctx.fillStyle = 'rgba(255,190,110,0.20)';
  ctx.beginPath();
  ctx.ellipse(center.x + rx * 0.22, (center.y + peakY) / 2, rx * 0.42, Math.max(6, (center.y - peakY) * 0.4), -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Tree speckle on the slopes.
  if (rx > 60) {
    for (let i = 0; i < 42; i++) {
      const a = hash01(island.seed * 3 + i) * Math.PI * 2;
      const t = 0.25 + hash01(island.seed * 5 + i) * 0.62;
      const tx = center.x + Math.cos(a) * rx * t;
      const ty = lerp(peakY + ry * 0.2, center.y + Math.sin(a) * ry * 0.9, t);
      ctx.fillStyle = hash01(i + island.seed) > 0.5 ? 'rgba(18,64,38,0.8)' : 'rgba(64,140,70,0.8)';
      ctx.beginPath(); ctx.arc(tx, ty, Math.max(1.4, rx * 0.012), 0, Math.PI * 2); ctx.fill();
    }
  }

  if (island.volcano) {
    const craterW = rx * 0.10;
    ctx.fillStyle = SKY.rock;
    ctx.beginPath(); ctx.ellipse(center.x, peakY + ry * 0.16, craterW, craterW * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.ellipse(center.x, peakY + ry * 0.16, craterW * 0.52, craterW * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    // Lava thread down the sunlit flank.
    ctx.strokeStyle = 'rgba(255,122,60,0.75)';
    ctx.lineWidth = Math.max(1.5, rx * 0.012);
    ctx.beginPath();
    ctx.moveTo(center.x + craterW * 0.3, peakY + ry * 0.2);
    ctx.quadraticCurveTo(center.x + rx * 0.2, (peakY + center.y) / 2, center.x + rx * 0.34, center.y - ry * 0.2);
    ctx.stroke();
    // Smoke plume drifting with the strait wind.
    for (let i = 0; i < 9; i++) {
      const rise = (i / 9 + (state.timeSec * 0.03) % 0.12);
      const px = center.x + rise * rx * 0.55;
      const py = peakY - rise * rx * 0.5;
      const pr = craterW * (0.5 + rise * 1.5);
      ctx.fillStyle = 'rgba(70,52,84,' + (0.34 - rise * 0.22) + ')';
      ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (island.town && rx > 70) paintHarbourTown(ctx, state, island, center, rx, ry);
  if (island.lighthouse && rx > 26) paintLighthouse(ctx, state, center, rx, ry);
}

function paintHarbourTown(ctx, state, island, center, rx, ry) {
  for (let i = 0; i < 34; i++) {
    const a = 0.25 + hash01(island.seed * 7 + i) * 1.15;
    const t = 0.72 + hash01(island.seed * 9 + i) * 0.22;
    const hx = center.x + Math.cos(a) * rx * t;
    const hy = center.y + Math.sin(a) * ry * t - rx * 0.035;
    const hw = Math.max(2.5, rx * 0.028);
    ctx.fillStyle = hash01(i * 3 + island.seed) > 0.5 ? '#3a2b4d' : '#54384f';
    ctx.fillRect(hx - hw / 2, hy - hw * 0.8, hw, hw * 0.8);
    ctx.fillStyle = '#8a4a3a';
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.62, hy - hw * 0.8); ctx.lineTo(hx, hy - hw * 1.25); ctx.lineTo(hx + hw * 0.62, hy - hw * 0.8);
    ctx.closePath(); ctx.fill();
    const flicker = 0.65 + 0.35 * Math.sin(state.timeSec * 3 + i * 1.7);
    ctx.fillStyle = 'rgba(255,205,110,' + flicker + ')';
    ctx.fillRect(hx - 1, hy - hw * 0.5, 2.2, 2.2);
  }
}

function paintLighthouse(ctx, state, center, rx, ry) {
  const baseX = center.x, baseY = center.y - ry * 0.35;
  const h = rx * 0.62;
  for (let band = 0; band < 4; band++) {
    ctx.fillStyle = band % 2 ? '#f2e6d0' : '#c94f4f';
    const w = rx * (0.13 - band * 0.014);
    ctx.fillRect(baseX - w / 2, baseY - h * (band + 1) / 4, w, h / 4);
  }
  ctx.fillStyle = '#2b1b4d';
  ctx.fillRect(baseX - rx * 0.07, baseY - h - rx * 0.07, rx * 0.14, rx * 0.08);
  const beamAngle = state.timeSec * 0.55;
  const beamX = baseX + Math.cos(beamAngle) * rx * 2.4;
  const beamY = baseY - h + Math.sin(beamAngle) * rx * 0.35;
  const beam = ctx.createLinearGradient(baseX, baseY - h, beamX, beamY);
  beam.addColorStop(0, 'rgba(255,240,180,0.5)');
  beam.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY - h);
  ctx.lineTo(beamX, beamY - rx * 0.16);
  ctx.lineTo(beamX, beamY + rx * 0.16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(baseX, baseY - h - rx * 0.03, Math.max(2, rx * 0.035), 0, Math.PI * 2); ctx.fill();
}

function paintBoatsAndBirds(ctx, state, camera) {
  for (const boat of BOATS) {
    const p = camera.project(boat.x, 0, boat.z);
    if (!p || p.forward > 2600) continue;
    const w = clamp(34 * p.scale, 4, 64);
    const bob = Math.sin(state.timeSec * 1.4 + boat.seed) * w * 0.03;
    ctx.fillStyle = '#2e2140';
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y + bob); ctx.lineTo(p.x + w / 2, p.y + bob);
    ctx.lineTo(p.x + w * 0.34, p.y + w * 0.18 + bob); ctx.lineTo(p.x - w * 0.34, p.y + w * 0.18 + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,0.8)';
    ctx.lineWidth = Math.max(1, w * 0.03);
    ctx.beginPath(); ctx.moveTo(p.x, p.y + bob); ctx.lineTo(p.x, p.y - w * 0.72 + bob); ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,224,0.92)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - w * 0.72 + bob); ctx.lineTo(p.x + w * 0.42, p.y - w * 0.08 + bob); ctx.lineTo(p.x, p.y - w * 0.08 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,110,0.9)';
    ctx.beginPath(); ctx.arc(p.x - w * 0.2, p.y - w * 0.12 + bob, Math.max(1.2, w * 0.045), 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,18,48,0.85)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 9; i++) {
    const bx = ((hash01(i * 19) * 1400 + state.timeSec * (14 + i)) % 1400) - 60;
    const by = 150 + hash01(i * 23) * 190 + Math.sin(state.timeSec * 2 + i) * 6;
    const flap = Math.sin(state.timeSec * 7 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
}

// The runway: dark strip in perspective with threshold bars, centreline,
// edge lights and a four-light PAPI beside the touchdown zone.
function paintRunway(ctx, state, camera) {
  const headingRad = RUNWAY.headingDeg * Math.PI / 180;
  const fx = Math.sin(headingRad), fz = Math.cos(headingRad);
  const rxv = Math.cos(headingRad), rzv = -Math.sin(headingRad);
  const corner = (along, side) => camera.project(
    RUNWAY.x + fx * along + rxv * side,
    RUNWAY.thresholdAltM,
    RUNWAY.z + fz * along + rzv * side,
  );
  const nearL = corner(0, -RUNWAY.widthM / 2), nearR = corner(0, RUNWAY.widthM / 2);
  const farL = corner(RUNWAY.lengthM, -RUNWAY.widthM / 2), farR = corner(RUNWAY.lengthM, RUNWAY.widthM / 2);
  if (!nearL || !nearR || !farL || !farR) return;
  const quad = (a, b, c, d, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.fill();
  };
  quad(nearL, nearR, farR, farL, '#2b2138');
  ctx.strokeStyle = 'rgba(255,220,150,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(nearL.x, nearL.y); ctx.lineTo(farL.x, farL.y);
  ctx.moveTo(nearR.x, nearR.y); ctx.lineTo(farR.x, farR.y);
  ctx.stroke();
  // Threshold piano keys.
  for (let i = 0; i < 6; i++) {
    const side = -RUNWAY.widthM / 2 + 4 + i * (RUNWAY.widthM - 8) / 5;
    const a = corner(6, side - 2), b = corner(6, side + 2), c = corner(52, side + 2), d = corner(52, side - 2);
    if (a && b && c && d) quad(a, b, c, d, '#f5ecd8');
  }
  // Centreline dashes.
  for (let along = 80; along < RUNWAY.lengthM - 30; along += 64) {
    const a = corner(along, -1.6), b = corner(along, 1.6), c = corner(along + 34, 1.6), d = corner(along + 34, -1.6);
    if (a && b && c && d) quad(a, b, c, d, 'rgba(245,236,216,0.9)');
  }
  // Edge lights.
  for (let along = 0; along <= RUNWAY.lengthM; along += 52) {
    for (const side of [-RUNWAY.widthM / 2 - 3, RUNWAY.widthM / 2 + 3]) {
      const p = corner(along, side);
      if (!p) continue;
      ctx.fillStyle = 'rgba(255,220,140,0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(2.6 * p.scale, 1, 4.5), 0, Math.PI * 2); ctx.fill();
    }
  }
  // PAPI: two white, two red when on glidepath.
  for (let i = 0; i < 4; i++) {
    const p = corner(120, -RUNWAY.widthM / 2 - 14 - i * 7);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? '#ffffff' : '#ff4d4d';
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(3.4 * p.scale, 1.4, 6), 0, Math.PI * 2); ctx.fill();
  }
  // Approach light gantry before the threshold.
  for (let i = 1; i <= 4; i++) {
    const p = corner(-i * 42, 0);
    if (!p) continue;
    const pulse = 0.55 + 0.45 * Math.sin(state.timeSec * 5 - i * 0.9);
    ctx.fillStyle = 'rgba(255,240,190,' + pulse + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(3 * p.scale, 1.2, 5), 0, Math.PI * 2); ctx.fill();
  }
}

// Golden mail rings: thick glowing torus with rotating dash marks, a light
// pillar so the next ring reads from far away, and dimmer future rings.
function paintRings(ctx, state, camera) {
  const mission = MISSIONS[state.missionIndex];
  const ordered = mission.rings.map((ring, index) => ({ ring, index }))
    .sort((a, b) => {
      const da = Math.hypot(state.x - a.ring.x, state.z - a.ring.z);
      const db = Math.hypot(state.x - b.ring.x, state.z - b.ring.z);
      return db - da;
    });
  for (const { ring, index } of ordered) {
    if (index < state.ringIndex || index > state.ringIndex + 1) continue;
    const p = camera.project(ring.x, ring.altM, ring.z);
    if (!p || p.forward > 3400) continue;
    const active = index === state.ringIndex;
    const radiusPx = ring.radiusM * p.scale;
    if (radiusPx < 5) continue;
    if (active) {
      const pillar = ctx.createLinearGradient(0, p.y - radiusPx * 2.6, 0, p.y + radiusPx * 2.2);
      pillar.addColorStop(0, 'rgba(255,211,77,0)');
      pillar.addColorStop(0.5, 'rgba(255,211,77,0.20)');
      pillar.addColorStop(1, 'rgba(255,211,77,0)');
      ctx.fillStyle = pillar;
      ctx.fillRect(p.x - radiusPx * 0.16, p.y - radiusPx * 2.6, radiusPx * 0.32, radiusPx * 4.8);
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.94);
    ctx.shadowColor = active ? 'rgba(255,190,60,0.95)' : 'rgba(255,190,60,0.4)';
    ctx.shadowBlur = active ? 26 : 8;
    ctx.strokeStyle = active ? SKY.ringGold : 'rgba(255,205,110,0.55)';
    ctx.lineWidth = clamp(radiusPx * 0.11, 2.5, 17);
    ctx.beginPath(); ctx.arc(0, 0, radiusPx, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = active ? SKY.ringHot : 'rgba(255,240,200,0.5)';
    ctx.lineWidth = clamp(radiusPx * 0.035, 1, 5);
    ctx.beginPath(); ctx.arc(0, 0, radiusPx, 0, Math.PI * 2); ctx.stroke();
    // Rotating chevron dashes around the active ring.
    if (active) {
      ctx.strokeStyle = '#fff8dc';
      ctx.lineWidth = clamp(radiusPx * 0.05, 1.5, 7);
      for (let i = 0; i < 8; i++) {
        const a = state.timeSec * 0.7 + i * Math.PI / 4;
        ctx.beginPath();
        ctx.arc(0, 0, radiusPx * 1.14, a, a + 0.34);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff3c4';
      ctx.font = '700 ' + clamp(radiusPx * 0.34, 11, 30) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✉', 0, radiusPx * 0.12);
    }
    ctx.restore();
  }
}

export function paintWorld(ctx, state) {
  const camera = makeCamera(state);
  const sun = paintSky(ctx, state, camera);
  paintCloudLayers(ctx, state, camera);
  paintSea(ctx, state, camera, sun);
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(state.x - b.x, state.z - b.z) - Math.hypot(state.x - a.x, state.z - a.z));
  for (const island of sorted) paintIsland(ctx, state, camera, island);
  paintBoatsAndBirds(ctx, state, camera);
  paintRunway(ctx, state, camera);
  paintRings(ctx, state, camera);
  return camera;
}
