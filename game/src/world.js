// Pulse Echo — Sonar Run: the world. One decision, learned in ten seconds:
// ping now, or hold the ping until the pattern reads — the deeper the ping,
// the bigger the payout, and the closer the shark comes.
//
// Without a ping the water is nearly blind: mines, reefs and the shark sit
// at a whisper of alpha until a sonar ring passes them. A ping reveals what
// it crosses, scores every hazard it uncovers, and calls the shark toward
// the ping's origin. A deep ping (hold Space) pays a multiplier of up to
// six, but the shark it summons is faster.
import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  SUB_RADIUS,
  SUB_START_X,
  SUB_START_Y,
  PULSE_SPEED,
  CHARGE_TIME,
  REVEAL_SECONDS,
  WAVE_SECONDS,
  START_HULL,
  INVULN_SECONDS,
  SCORE_PER_REVEAL,
  SCORE_PER_SECOND,
  COMBO_MIN,
  COMBO_BONUS,
  SHARK_BASE_SPEED,
  SHARK_WAVE_SPEED,
  SHARK_LUNGE_RANGE,
  SHARK_LUNGE_SPEED,
  TUNE,
} from './config.js';
import { makeRng } from './random.js';

export const CAUSE_MINE = 'Mine';
export const CAUSE_REEF = 'Reef';
export const CAUSE_SHARK = 'Shark';

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** How deep the charge is right now, 0 to 1; the multiplier follows it. */
export function chargeDepth(state) {
  return state.charge;
}

export function currentMultiplier(state) {
  return 1 + Math.round(state.charge * 5);
}

export function createWorld(seed) {
  const state = {
    seed,
    rng: makeRng(seed),
    nextId: 1,
    time: 0,
    wave: 1,
    waveTime: 0,
    score: 0,
    hull: START_HULL,
    invuln: 0,
    sub: { x: SUB_START_X, y: SUB_START_Y, vx: 0, vy: 0, angle: 0 },
    charge: 0,
    charging: false,
    pulses: [],
    mines: [],
    reefs: [],
    shark: { active: false, x: 0, y: 0, vx: 0, vy: 0, stun: 0, lunge: 0, revealedUntil: 0, stunCooldown: 0 },
    lastPing: null,
    bubbles: [],
    particles: [],
    floaters: [],
    flash: 0,
    shake: 0,
    started: false,
    paused: false,
    over: false,
    overCause: null,
    overTime: 0,
    events: [],
  };
  seedField(state);
  seedBubbles(state);
  return state;
}

function farFromSub(state, x, y, margin) {
  return distance(x, y, state.sub.x, state.sub.y) > margin;
}

function spawnMine(state, x, y) {
  const mine = {
    id: state.nextId,
    x: x !== undefined ? x : state.rng.range(60, VIEW_WIDTH - 60),
    y: y !== undefined ? y : state.rng.range(90, VIEW_HEIGHT - 80),
    vx: state.rng.range(-TUNE.mineDrift, TUNE.mineDrift),
    vy: state.rng.range(-6, 6),
    r: 15,
    revealedUntil: 0,
    scoredAt: -99,
  };
  state.nextId += 1;
  state.mines.push(mine);
  return mine;
}

function spawnReef(state, x, y) {
  const points = [];
  const count = 7;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const r = state.rng.range(22, 44);
    points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 });
  }
  const reef = {
    id: state.nextId,
    x: x !== undefined ? x : state.rng.range(80, VIEW_WIDTH - 80),
    y: y !== undefined ? y : state.rng.range(110, VIEW_HEIGHT - 60),
    r: 34,
    points,
    revealedUntil: 0,
    scoredAt: -99,
  };
  state.nextId += 1;
  state.reefs.push(reef);
  return reef;
}

function seedField(state) {
  let guard = 0;
  while (state.mines.length < TUNE.mineStart && guard < 200) {
    guard += 1;
    const x = state.rng.range(60, VIEW_WIDTH - 60);
    const y = state.rng.range(90, VIEW_HEIGHT - 80);
    if (farFromSub(state, x, y, 220)) spawnMine(state, x, y);
  }
  guard = 0;
  while (state.reefs.length < TUNE.reefStart && guard < 200) {
    guard += 1;
    const x = state.rng.range(80, VIEW_WIDTH - 80);
    const y = state.rng.range(110, VIEW_HEIGHT - 60);
    if (farFromSub(state, x, y, 260)) spawnReef(state, x, y);
  }
}

function seedBubbles(state) {
  for (let i = 0; i < 26; i += 1) {
    state.bubbles.push({
      x: state.rng.range(0, VIEW_WIDTH),
      y: state.rng.range(0, VIEW_HEIGHT),
      r: state.rng.range(2, 6),
      speed: state.rng.range(14, 42),
      wobble: state.rng.range(0, Math.PI * 2),
    });
  }
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = state.rng.range(0, Math.PI * 2);
    const speed = state.rng.range(40, 220);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: state.rng.range(0.4, 0.9),
      maxLife: 0.9,
      color,
      size: state.rng.range(2, 5),
    });
  }
}

function firePulse(state) {
  const depth = state.charge;
  const mult = 1 + Math.round(depth * 5);
  const pulse = {
    id: state.nextId,
    x: state.sub.x,
    y: state.sub.y,
    r: 26,
    maxR: 200 + 560 * depth,
    speed: PULSE_SPEED,
    depth,
    mult,
    scored: new Set(),
    revealed: 0,
  };
  state.nextId += 1;
  state.pulses.push(pulse);
  state.lastPing = { x: state.sub.x, y: state.sub.y, mult };
  state.events.push('ping');
  // A deep ping is a dinner bell: wake the shark, or hurry the one hunting.
  if (depth > 0.45 && !state.shark.active) {
    wakeShark(state);
  } else if (state.shark.active) {
    state.shark.lunge = 0.6;
  }
  state.charge = 0;
  state.charging = false;
}

function wakeShark(state) {
  const edge = state.rng.pick(['left', 'right', 'top']);
  const shark = state.shark;
  shark.active = true;
  shark.stun = 0;
  shark.lunge = 0;
  shark.revealedUntil = 0;
  shark.stunCooldown = 0;
  if (edge === 'left') {
    shark.x = -40;
    shark.y = state.rng.range(120, VIEW_HEIGHT - 120);
  } else if (edge === 'right') {
    shark.x = VIEW_WIDTH + 40;
    shark.y = state.rng.range(120, VIEW_HEIGHT - 120);
  } else {
    shark.x = state.rng.range(120, VIEW_WIDTH - 120);
    shark.y = -40;
  }
  shark.vx = 0;
  shark.vy = 0;
}

function revealHazard(state, hazard, pulse) {
  hazard.revealedUntil = state.time + REVEAL_SECONDS;
  if (pulse.scored.has(hazard.id)) return;
  pulse.scored.add(hazard.id);
  pulse.revealed += 1;
  // A hazard pays only once per quiet spell: pinging the same mine over
  // and over without moving is farming, not play.
  if (state.time - hazard.scoredAt < 6) return;
  hazard.scoredAt = state.time;
  const points = SCORE_PER_REVEAL * pulse.mult;
  state.score += points;
  addFloater(state, hazard.x, hazard.y - 24, `+${points}`, '#3df5e3');
  state.events.push('reveal');
}

function damage(state, cause, hazard) {
  if (state.invuln > 0 || state.over) return;
  state.hull -= 1;
  state.invuln = INVULN_SECONDS;
  state.flash = 1;
  state.shake = 16;
  state.overCause = cause;
  state.events.push('hit');
  burst(state, state.sub.x, state.sub.y, '#ff5252', 26);
  addFloater(state, state.sub.x, state.sub.y - 40, cause, '#ff5252');
  if (hazard && hazard.kind === 'mine') hazard.gone = true;
  if (hazard && hazard.kind === 'shark') {
    state.shark.stun = 2;
    state.shark.lunge = 0;
    const dx = state.shark.x - state.sub.x;
    const dy = state.shark.y - state.sub.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    state.shark.vx = (dx / d) * 320;
    state.shark.vy = (dy / d) * 320;
  }
  if (state.hull <= 0) {
    state.over = true;
    state.overTime = state.time;
    state.events.push('over');
    burst(state, state.sub.x, state.sub.y, '#ffc247', 40);
  }
}

function raiseWave(state) {
  state.wave += 1;
  state.waveTime = 0;
  state.events.push('wave');
  addFloater(state, VIEW_WIDTH / 2, 130, `Wave ${state.wave}`, '#ffc247');
  let placed = 0;
  let guard = 0;
  while (placed < 2 && guard < 60 && state.mines.length < TUNE.mineMax) {
    guard += 1;
    const x = state.rng.range(60, VIEW_WIDTH - 60);
    const y = state.rng.range(90, VIEW_HEIGHT - 80);
    if (farFromSub(state, x, y, 240)) {
      spawnMine(state, x, y);
      placed += 1;
    }
  }
  spawnReef(state);
}

function stepAmbient(state, dt) {
  for (const bubble of state.bubbles) {
    bubble.y -= bubble.speed * dt;
    bubble.x += Math.sin(state.time * 1.4 + bubble.wobble) * 8 * dt;
    if (bubble.y < -10) {
      bubble.y = VIEW_HEIGHT + 8;
      bubble.x = state.rng.range(0, VIEW_WIDTH);
    }
  }
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
    const f = state.floaters[i];
    f.life -= dt;
    f.y -= 26 * dt;
    if (f.life <= 0) state.floaters.splice(i, 1);
  }
}

/** Advance the world one step. `input` is the plain snapshot from input.js. */
export function stepWorld(state, input, dt) {
  state.events.length = 0;
  state.time += dt;
  stepAmbient(state, dt);
  state.flash = Math.max(0, state.flash - dt * 2.2);
  state.shake = Math.max(0, state.shake - dt * 30);
  state.invuln = Math.max(0, state.invuln - dt);

  if (!state.started || state.paused) return;
  if (state.over) return;

  // Survival trickles points; the wave multiplies the trickle.
  state.score += SCORE_PER_SECOND * state.wave * dt;

  state.waveTime += dt;
  if (state.waveTime >= WAVE_SECONDS) raiseWave(state);

  // --- steering: keys, or hold the pointer to swim toward it ---
  const sub = state.sub;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.pointerDown) {
    const dx = input.pointerX - sub.x;
    const dy = input.pointerY - sub.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      ax += dx / d;
      ay += dy / d;
    }
  }
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
  }
  const charging = input.chargeHeld && state.charge < 1;
  state.charging = charging;
  const maxSpeed = charging ? TUNE.chargeMaxSpeed : TUNE.maxSpeed;
  sub.vx += ax * TUNE.accel * dt;
  sub.vy += ay * TUNE.accel * dt;
  // The current never lets a position sit still for free.
  const current = TUNE.currentBase + TUNE.currentPerWave * state.wave;
  sub.vx += Math.sin(state.time * 0.45) * current * dt;
  sub.vy += Math.cos(state.time * 0.31) * current * 0.5 * dt;
  const damp = Math.exp(-TUNE.drag * dt);
  sub.vx *= damp;
  sub.vy *= damp;
  const speed = Math.hypot(sub.vx, sub.vy);
  if (speed > maxSpeed) {
    sub.vx = (sub.vx / speed) * maxSpeed;
    sub.vy = (sub.vy / speed) * maxSpeed;
  }
  sub.x += sub.vx * dt;
  sub.y += sub.vy * dt;
  if (sub.x < SUB_RADIUS) { sub.x = SUB_RADIUS; sub.vx = Math.abs(sub.vx) * 0.4; }
  if (sub.x > VIEW_WIDTH - SUB_RADIUS) { sub.x = VIEW_WIDTH - SUB_RADIUS; sub.vx = -Math.abs(sub.vx) * 0.4; }
  if (sub.y < 64) { sub.y = 64; sub.vy = Math.abs(sub.vy) * 0.4; }
  if (sub.y > VIEW_HEIGHT - SUB_RADIUS) { sub.y = VIEW_HEIGHT - SUB_RADIUS; sub.vy = -Math.abs(sub.vy) * 0.4; }
  if (speed > 12) sub.angle = Math.atan2(sub.vy, sub.vx);

  // --- charging and firing the sonar ---
  if (charging) {
    state.charge = Math.min(1, state.charge + dt / CHARGE_TIME);
  }
  if (input.chargeReleased && state.charge > 0.05) {
    firePulse(state);
  } else if (input.chargeReleased) {
    state.charge = 0;
    state.charging = false;
  }

  // --- pulses expand, reveal what they cross, then fade ---
  for (let i = state.pulses.length - 1; i >= 0; i -= 1) {
    const pulse = state.pulses[i];
    const before = pulse.r;
    pulse.r += pulse.speed * dt;
    const check = (hazard) => {
      const d = distance(pulse.x, pulse.y, hazard.x, hazard.y);
      if (d >= before - 8 && d <= pulse.r + 8) revealHazard(state, hazard, pulse);
    };
    for (const mine of state.mines) if (!mine.gone) check(mine);
    for (const reef of state.reefs) check(reef);
    if (state.shark.active) {
      const d = distance(pulse.x, pulse.y, state.shark.x, state.shark.y);
      if (d >= before - 8 && d <= pulse.r + 8) {
        // A ping always lights the shark, but it only staggers it once per
        // quiet spell: ping spam must never be a permanent shark shield.
        state.shark.revealedUntil = state.time + REVEAL_SECONDS;
        if (state.shark.stunCooldown <= 0) {
          state.shark.stun = Math.max(state.shark.stun, 1.2);
          state.shark.stunCooldown = 4;
        }
        state.shark.lunge = 0;
      }
    }
    if (pulse.r >= pulse.maxR) {
      if (pulse.revealed >= COMBO_MIN) {
        const bonus = COMBO_BONUS * pulse.mult;
        state.score += bonus;
        addFloater(state, pulse.x, pulse.y - 60, `Combo x${pulse.revealed} +${bonus}`, '#ffc247');
      }
      state.pulses.splice(i, 1);
    }
  }

  // --- mines drift ---
  for (const mine of state.mines) {
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    if (mine.x < 30 || mine.x > VIEW_WIDTH - 30) mine.vx *= -1;
    if (mine.y < 80 || mine.y > VIEW_HEIGHT - 30) mine.vy *= -1;
  }
  state.mines = state.mines.filter((m) => !m.gone);

  // --- the shark hunts the last ping ---
  const shark = state.shark;
  if (shark.active) {
    shark.stunCooldown = Math.max(0, shark.stunCooldown - dt);
    if (shark.stun > 0) {
      shark.stun -= dt;
      shark.vx *= Math.exp(-2 * dt);
      shark.vy *= Math.exp(-2 * dt);
    } else {
      const target = state.lastPing || { x: sub.x, y: sub.y };
      const dx = target.x - shark.x;
      const dy = target.y - shark.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const speed = SHARK_BASE_SPEED + SHARK_WAVE_SPEED * state.wave + (state.lastPing?.mult ?? 0) * 12;
      shark.vx += (dx / d) * speed * 2.4 * dt;
      shark.vy += (dy / d) * speed * 2.4 * dt;
      const sSpeed = Math.hypot(shark.vx, shark.vy);
      const cap = shark.lunge > 0 ? SHARK_LUNGE_SPEED : speed;
      if (sSpeed > cap) {
        shark.vx = (shark.vx / sSpeed) * cap;
        shark.vy = (shark.vy / sSpeed) * cap;
      }
      shark.lunge = Math.max(0, shark.lunge - dt);
      const toSub = distance(shark.x, shark.y, sub.x, sub.y);
      if (toSub < SHARK_LUNGE_RANGE && shark.lunge <= 0) shark.lunge = 0.7;
    }
    shark.x += shark.vx * dt;
    shark.y += shark.vy * dt;
    if (shark.x < -80 || shark.x > VIEW_WIDTH + 80 || shark.y < -80 || shark.y > VIEW_HEIGHT + 80) {
      shark.active = false;
    }
  } else if (state.wave >= 2 && state.time > 24 && state.rng.next() < dt * 0.05) {
    wakeShark(state);
  }

  // --- collisions: every death names its cause ---
  if (state.invuln <= 0) {
    for (const mine of state.mines) {
      if (distance(sub.x, sub.y, mine.x, mine.y) < SUB_RADIUS + mine.r - 2) {
        mine.kind = 'mine';
        damage(state, CAUSE_MINE, mine);
        break;
      }
    }
    if (!state.over) {
      for (const reef of state.reefs) {
        if (distance(sub.x, sub.y, reef.x, reef.y) < SUB_RADIUS + reef.r - 16) {
          reef.kind = 'reef';
          damage(state, CAUSE_REEF, reef);
          break;
        }
      }
    }
    if (!state.over && shark.active && shark.stun <= 0) {
      if (distance(sub.x, sub.y, shark.x, shark.y) < SUB_RADIUS + 24) {
        damage(state, CAUSE_SHARK, { kind: 'shark' });
      }
    }
  }
}

export function resetWorld(state, seed) {
  const fresh = createWorld(seed === undefined ? state.seed : seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}
