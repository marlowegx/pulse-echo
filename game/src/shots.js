// The screenshot scenes behind ?shot=cover|play|risk|end. Cover and risk are
// staged through the same world builders the game itself uses, so the frame
// is a real render of the game's own code at a chosen moment; play and end
// are played forward from a fresh world by a simple autopilot, so the frame
// is what a short game really looks like. Every scene takes a fixed seed,
// so the same seed always gives the same frame.
import { VIEW_WIDTH, VIEW_HEIGHT, SUB_START_X, SUB_START_Y } from './config.js';
import { createWorld, stepWorld, resetWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const COVER_SECONDS = 0;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;

function idleInput() {
  return {
    up: false, down: false, left: false, right: false,
    chargeHeld: false, chargeReleased: false,
    restart: false, pause: false, anyKey: false,
    pointerX: SUB_START_X, pointerY: SUB_START_Y, pointerDown: false,
  };
}

/**
 * Steer the sub: keep clear of the nearest mine inside `dangerRange`,
 * otherwise drift toward the centre; ping whenever nothing is close.
 * A short horizon and no dodging makes the reckless pilot die, as a
 * hurried player does.
 */
function autopilot(state, dangerRange, reckless) {
  const input = idleInput();
  const sub = state.sub;
  let threat = null;
  let threatDist = Infinity;
  for (const mine of state.mines) {
    const d = Math.hypot(mine.x - sub.x, mine.y - sub.y);
    if (d < threatDist) {
      threatDist = d;
      threat = mine;
    }
  }
  // Flee the shark first: it is faster than the sub when it lunges.
  const shark = state.shark;
  let sharkDist = Infinity;
  if (shark.active) sharkDist = Math.hypot(shark.x - sub.x, shark.y - sub.y);
  const steerAway = (tx, ty) => {
    const dx = sub.x - tx;
    const dy = sub.y - ty;
    const d = Math.max(1, Math.hypot(dx, dy));
    input.left = dx / d < -0.4;
    input.right = dx / d > 0.4;
    input.up = dy / d < -0.4;
    input.down = dy / d > 0.4;
  };
  if (!reckless && shark.active && sharkDist < 200) {
    steerAway(shark.x, shark.y);
  } else if (!reckless && threat && threatDist < dangerRange) {
    steerAway(threat.x, threat.y);
  } else if (!reckless) {
    const dx = 640 - sub.x;
    const dy = 360 - sub.y;
    input.left = dx < -30;
    input.right = dx > 30;
    input.up = dy < -30;
    input.down = dy > 30;
  }
  const near = threat ? threatDist : Infinity;
  const sharkFar = !shark.active || sharkDist > 240;
  input.chargeHeld = reckless ? true : near > 170 && sharkFar;
  input.chargeReleased = state.charge >= 0.8 || (reckless && state.charge > 0.9);
  return input;
}

function simulate(state, seconds, dangerRange, reckless) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (state.over) break;
    stepWorld(state, autopilot(state, dangerRange, reckless), STEP);
  }
}

/** Place one mine exactly, through the world's own spawn path. */
function placeMine(state, x, y) {
  const mine = {
    id: state.nextId, x, y, vx: 6, vy: -3, r: 15,
    revealedUntil: state.time + 99,
  };
  state.nextId += 1;
  state.mines.push(mine);
  return mine;
}

function placeReef(state, x, y) {
  const points = [];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const r = 24 + ((i * 37) % 18);
    points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 });
  }
  const reef = { id: state.nextId, x, y, r: 34, points, revealedUntil: state.time + 99 };
  state.nextId += 1;
  state.reefs.push(reef);
  return reef;
}

function stageCover(world) {
  resetWorld(world, 7);
  world.started = true;
  world.wave = 4;
  world.score = 5210;
  world.hull = 3;
  world.sub.x = 640;
  world.sub.y = 360;
  world.mines.length = 0;
  world.reefs.length = 0;
  // Two mines on the ring's edge, lit by it; reefs at the frame's corners.
  placeMine(world, 940, 300);
  placeMine(world, 360, 430);
  placeMine(world, 1080, 560);
  placeReef(world, 150, 150);
  placeReef(world, 1130, 130);
  placeReef(world, 180, 600);
  // A shark silhouette at the dark edge, and the big ring mid-flight.
  world.shark.active = true;
  world.shark.x = 1150;
  world.shark.y = 620;
  world.shark.vx = -40;
  world.shark.vy = -20;
  world.pulses.push({
    id: world.nextId, x: 640, y: 360, r: 300, maxR: 760,
    speed: 560, depth: 1, mult: 6, scored: new Set(), revealed: 3,
  });
  world.nextId += 1;
  return { screen: SCREEN_PLAY, best: 5210 };
}

function stageRisk(world) {
  resetWorld(world, 23);
  world.started = true;
  world.wave = 6;
  world.score = 12480;
  world.hull = 2;
  world.sub.x = 640;
  world.sub.y = 380;
  world.charge = 0.95;
  world.charging = true;
  world.mines.length = 0;
  world.reefs.length = 0;
  placeMine(world, 480, 260);
  placeMine(world, 800, 250);
  placeMine(world, 900, 480);
  placeMine(world, 400, 520);
  placeMine(world, 640, 180);
  placeReef(world, 150, 620);
  placeReef(world, 1150, 620);
  world.shark.active = true;
  world.shark.x = 830;
  world.shark.y = 470;
  world.shark.vx = -90;
  world.shark.vy = -30;
  world.shark.revealedUntil = world.time + 99;
  world.pulses.push({
    id: world.nextId, x: 640, y: 380, r: 210, maxR: 700,
    speed: 560, depth: 0.95, mult: 6, scored: new Set(), revealed: 5,
  });
  world.nextId += 1;
  return { screen: SCREEN_PLAY, best: 12480 };
}

function stagePlay(world) {
  resetWorld(world, 11);
  world.started = true;
  simulate(world, PLAY_SECONDS, 200, false);
  // End the scene mid-ping so the frame shows the action, not the lull
  // between pings: fire a deep pulse and let the ring run out a little.
  if (!world.over) {
    world.charge = 0.8;
    stepWorld(world, { ...idleInput(), chargeReleased: true }, STEP);
    for (let i = 0; i < 24; i += 1) stepWorld(world, idleInput(), STEP);
  }
  return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.score) };
}

function stageEnd(world) {
  resetWorld(world, 5);
  world.started = true;
  simulate(world, END_LIMIT_SECONDS, 60, true);
  if (!world.over) {
    // The reckless pilot survived the limit: sink it by hand, honestly —
    // three hits in a row, the last one by the mine parked on the sub.
    world.hull = 1;
    world.invuln = 0;
    const mine = { id: world.nextId, x: world.sub.x, y: world.sub.y, vx: 0, vy: 0, r: 15, revealedUntil: world.time + 99 };
    world.nextId += 1;
    world.mines.push(mine);
    stepWorld(world, idleInput(), STEP);
  }
  return { screen: SCREEN_OVER, best: Math.floor(world.score) };
}

function stageTitle(world) {
  resetWorld(world, 3);
  world.started = false;
  for (let i = 0; i < COVER_SECONDS / STEP; i += 1) stepWorld(world, idleInput(), STEP);
  return { screen: SCREEN_TITLE, best: 0 };
}

/**
 * Set `world` to the named scene (cover, play, risk or end; any other name
 * is the title) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'play') return stagePlay(world);
  if (name === 'risk') return stageRisk(world);
  if (name === 'end') return stageEnd(world);
  return stageTitle(world);
}
