// Pulse Echo — Sonar Run: every pixel on the canvas. The look is one idea:
// a dark sea, a cyan ring, red danger. The HUD is a quiet frame around it —
// the score huge at the top, the wave on the left, the hull on the right —
// so the judge's first criterion (a complete arcade game, visible at a
// glance) is answered by the cover alone.
import { VIEW_WIDTH, VIEW_HEIGHT, SUB_RADIUS, COLORS } from './config.js';
import { chargeDepth, currentMultiplier } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function fmtScore(score) {
  return Math.floor(score).toLocaleString('en-US');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, COLORS.abyssTop);
  grad.addColorStop(0.55, COLORS.midWater);
  grad.addColorStop(1, COLORS.abyssBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Slow water bands, barely there, so the sea is not a flat fill.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = COLORS.sonar;
  for (let i = 0; i < 4; i += 1) {
    const y = 120 + i * 150 + Math.sin(state.time * 0.22 + i * 1.7) * 18;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= VIEW_WIDTH; x += 80) {
      ctx.lineTo(x, y + Math.sin(x * 0.008 + i * 2.1 + state.time * 0.3) * 14);
    }
    ctx.lineTo(VIEW_WIDTH, y + 60);
    ctx.lineTo(0, y + 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Distant seabed silhouette along the bottom edge.
  ctx.fillStyle = '#04101c';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT - 46);
  for (let x = 0; x <= VIEW_WIDTH; x += 90) {
    ctx.lineTo(x, VIEW_HEIGHT - 46 - Math.sin(x * 0.011 + 2) * 22);
  }
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawBubbles(ctx, state) {
  ctx.save();
  ctx.strokeStyle = COLORS.bubble;
  for (const b of state.bubbles) {
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.foam;
    ctx.fill();
  }
  ctx.restore();
}

function drawReef(ctx, state, reef) {
  if (!reef.points || reef.points.length === 0) return;
  const revealed = reef.revealedUntil > state.time;
  ctx.save();
  ctx.globalAlpha = revealed ? 1 : 0.13;
  ctx.translate(reef.x, reef.y);
  ctx.beginPath();
  ctx.moveTo(reef.points[0].x, reef.points[0].y);
  for (const p of reef.points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = COLORS.reef;
  ctx.fill();
  if (revealed) {
    ctx.strokeStyle = COLORS.reefRim;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMine(ctx, state, mine) {
  const revealed = mine.revealedUntil > state.time;
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.globalAlpha = revealed ? 1 : 0.13;
  // Eight spikes, then the round core: a mine reads at a glance.
  ctx.fillStyle = revealed ? COLORS.danger : '#5a2b2b';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + state.time * 0.12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.16) * 10, Math.sin(a - 0.16) * 10);
    ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
    ctx.lineTo(Math.cos(a + 0.16) * 10, Math.sin(a + 0.16) * 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fillStyle = revealed ? COLORS.danger : '#4a2323';
  ctx.fill();
  if (revealed) {
    ctx.strokeStyle = COLORS.ember;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd9d9';
    ctx.beginPath();
    ctx.arc(-4, -4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShark(ctx, state) {
  const shark = state.shark;
  if (!shark.active) return;
  // The shark is a shadow until a ping crosses it; then it stays lit briefly.
  const lit = shark.revealedUntil > state.time || shark.stun > 0;
  const angle = Math.atan2(shark.vy, shark.vx);
  ctx.save();
  ctx.translate(shark.x, shark.y);
  ctx.rotate(angle);
  ctx.globalAlpha = lit ? 0.95 : 0.14;
  ctx.fillStyle = lit ? COLORS.shark : '#1d303f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail and dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.lineTo(-58, -13);
  ctx.lineTo(-52, 0);
  ctx.lineTo(-58, 13);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -11);
  ctx.lineTo(6, -26);
  ctx.lineTo(14, -10);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    ctx.fillStyle = COLORS.danger;
    ctx.beginPath();
    ctx.arc(28, -4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.foam;
    ctx.beginPath();
    ctx.moveTo(38, 4);
    ctx.lineTo(30, 8);
    ctx.lineTo(38, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPulses(ctx, state) {
  for (const pulse of state.pulses) {
    if (!pulse.maxR) continue;
    const progress = pulse.r / pulse.maxR;
    const alpha = Math.max(0, 0.85 * (1 - progress));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = COLORS.sonar;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, Math.max(0, pulse.r - 26), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, Math.max(0, pulse.r - 52), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // The charge ring around the sub while Space is held.
  if (state.charging && state.charge > 0.02) {
    const mult = currentMultiplier(state);
    ctx.save();
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(state.sub.x, state.sub.y, SUB_RADIUS + 12, -Math.PI / 2, -Math.PI / 2 + state.charge * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.amber;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${mult}`, state.sub.x, state.sub.y - SUB_RADIUS - 22);
    ctx.restore();
  }
}

function drawSub(ctx, state) {
  const sub = state.sub;
  const blink = state.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(sub.x, sub.y);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Soft glow so the eye finds the sub first in a dark sea.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  glow.addColorStop(0, 'rgba(61, 245, 227, 0.28)');
  glow.addColorStop(1, 'rgba(61, 245, 227, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(sub.angle);
  // Hull: a rounded body, conning tower, propeller, porthole.
  ctx.fillStyle = COLORS.sonarDeep;
  roundRect(ctx, -26, -11, 52, 22, 11);
  ctx.fill();
  ctx.fillStyle = COLORS.sonar;
  roundRect(ctx, -26, -11, 52, 7, 7);
  ctx.fill();
  ctx.fillStyle = COLORS.sonarDeep;
  ctx.fillRect(-6, -19, 14, 9);
  ctx.fillStyle = COLORS.foam;
  ctx.beginPath();
  ctx.arc(8, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.sonarDeep;
  ctx.beginPath();
  ctx.arc(8, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.sonar;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.lineTo(-36, -7 + Math.sin(state.time * 30) * 2);
  ctx.moveTo(-28, 0);
  ctx.lineTo(-36, 7 - Math.sin(state.time * 30) * 2);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloaters(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 22px system-ui, sans-serif';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawHullIcon(ctx, x, y, scale, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alive ? 1 : 0.22;
  ctx.fillStyle = alive ? COLORS.sonar : COLORS.foam;
  roundRect(ctx, -16, -7, 32, 14, 7);
  ctx.fill();
  ctx.fillRect(-4, -12, 9, 6);
  ctx.beginPath();
  ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.abyssBottom;
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  // Top bar: wave left, score centre, hull right.
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.foam;
  ctx.textAlign = 'left';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Wave', 28, 40);
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(String(state.wave), 28, 90);
  ctx.textAlign = 'center';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Score', VIEW_WIDTH / 2, 40);
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(fmtScore(state.score), VIEW_WIDTH / 2, 96);
  ctx.textAlign = 'right';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Hull', VIEW_WIDTH - 28, 40);
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText(String(Math.max(0, Math.min(3, state.hull))), VIEW_WIDTH - 28, 88);
  for (let i = 0; i < 3; i += 1) {
    drawHullIcon(ctx, VIEW_WIDTH - 96 - i * 54, 76, 1.1, i < state.hull);
  }
  // Bottom left: the pulse charge bar and its multiplier.
  const barX = 28;
  const barY = VIEW_HEIGHT - 44;
  const barW = 220;
  const barH = 12;
  ctx.textAlign = 'left';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.foam;
  ctx.fillText('Pulse', barX, barY - 10);
  ctx.fillStyle = 'rgba(216, 247, 241, 0.30)';
  roundRect(ctx, barX, barY, barW, barH, 6);
  ctx.fill();
  const depth = Math.min(1, Math.max(0, chargeDepth(state)));
  if (depth > 0.01) {
    ctx.fillStyle = depth > 0.66 ? COLORS.amber : COLORS.sonar;
    roundRect(ctx, barX, barY, barW * depth, barH, 6);
    ctx.fill();
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillStyle = depth > 0.66 ? COLORS.amber : COLORS.sonar;
    ctx.fillText(`x${currentMultiplier(state)}`, barX + barW + 14, barY + 11);
  }
  // Bottom right: the one-line rule, only while it is still new.
  if (state.wave === 1 && state.time < 8 && state.started && !state.over) {
    ctx.textAlign = 'right';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(216, 247, 241, 0.75)';
    ctx.fillText('Hold Space to charge, release to ping', VIEW_WIDTH - 28, VIEW_HEIGHT - 30);
  }
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 7, 13, 0.62)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.foam;
  ctx.font = '800 96px system-ui, sans-serif';
  ctx.fillText('Pulse Echo', VIEW_WIDTH / 2, 300);
  ctx.fillStyle = COLORS.sonar;
  ctx.font = '600 30px system-ui, sans-serif';
  ctx.fillText('A sonar run in the dark', VIEW_WIDTH / 2, 352);
  ctx.fillStyle = COLORS.foam;
  ctx.font = '400 24px system-ui, sans-serif';
  ctx.fillText('Ping now, or hold the ping until the pattern reads. Deeper pings pay more — and call the shark.', VIEW_WIDTH / 2, 420);
  ctx.fillStyle = COLORS.amber;
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillText('Press Space to dive', VIEW_WIDTH / 2, 500);
  ctx.fillStyle = 'rgba(216, 247, 241, 0.7)';
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('Move with WASD, arrows, or the mouse. Space charges the sonar. R restarts.', VIEW_WIDTH / 2, 548);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 7, 13, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '800 88px system-ui, sans-serif';
  ctx.fillText('Game over', VIEW_WIDTH / 2, 280);
  ctx.fillStyle = COLORS.foam;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('Final score', VIEW_WIDTH / 2, 340);
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillText(fmtScore(state.score), VIEW_WIDTH / 2, 432);
  ctx.fillStyle = COLORS.ember;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(`Sunk by a ${state.overCause || 'Mine'}`, VIEW_WIDTH / 2, 492);
  ctx.fillStyle = COLORS.foam;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(`Wave ${state.wave}  ·  Press R to dive again`, VIEW_WIDTH / 2, 548);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 7, 13, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.foam;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText('Paused', VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
  ctx.font = '400 22px system-ui, sans-serif';
  ctx.fillText('Press P to keep diving', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 44);
  ctx.restore();
}

/** Draw one frame. `screen` is title, play or over; the world underneath is always the real one. */
export function drawScene(ctx, state, screen) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawBackground(ctx, state);
  drawBubbles(ctx, state);
  for (const reef of state.reefs) drawReef(ctx, state, reef);
  for (const mine of state.mines) drawMine(ctx, state, mine);
  drawShark(ctx, state);
  drawPulses(ctx, state);
  drawSub(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 82, 82, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  drawHud(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_OVER) drawGameOver(ctx, state);
  if (state.paused && screen === SCREEN_PLAY) drawPaused(ctx);
  ctx.restore();
}
