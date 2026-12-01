// Pulse Echo — Sonar Run: boot, the frame loop, and the staged screenshot
// mode. In a browser the game runs live; with ?shot=cover|play|risk|end it
// renders one frozen, deterministic frame for the screenshots.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createWorld, stepWorld, resetWorld } from './world.js';
import { drawScene, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotMode = shotName !== null;

const world = createWorld(11);
const input = createInput(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  resetWorld(world, (Math.random() * 1e9) | 0);
  world.started = true;
  screen = SCREEN_PLAY;
  announce('Diving. Hold Space to charge the sonar, release to ping.');
}

function restart() {
  startGame();
}

function playEvents() {
  for (const event of world.events) {
    if (event === 'ping') audio.ping(world.lastPing ? world.lastPing.mult / 6 : 0.4);
    if (event === 'reveal') audio.reveal();
    if (event === 'hit') audio.hit();
    if (event === 'wave') audio.wave();
    if (event === 'over') audio.over();
  }
}

function frame(now) {
  const dt = Math.min(1 / 30, (now - frame.last) / 1000 || 0);
  frame.last = now;
  const snapshot = input.snapshot();

  if (snapshot.pause && world.started && !world.over) {
    world.paused = !world.paused;
    announce(world.paused ? 'Paused.' : 'Resumed.');
  }
  if (!world.started && snapshot.anyKey) {
    audio.unlock();
    startGame();
  } else if (world.over && (snapshot.restart || snapshot.anyKey)) {
    audio.unlock();
    restart();
  } else if (world.started && !world.over) {
    stepWorld(world, snapshot, dt);
    playEvents();
  } else if (!world.started) {
    stepWorld(world, snapshot, dt);
  }
  input.consumeEdges();

  if (world.over) screen = SCREEN_OVER;
  else if (world.started) screen = SCREEN_PLAY;
  else screen = SCREEN_TITLE;

  drawScene(ctx, world, screen);
  requestAnimationFrame(frame);
}
frame.last = 0;

// The staged frame: one deterministic render, no loop, no sound.
if (shotMode) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  drawScene(ctx, world, screen);
  window.__pulseShot = { name: shotName, screen, best: staged.best, score: Math.floor(world.score) };
} else {
  window.__pulse = { world, get screen() { return screen; } };
  requestAnimationFrame(frame);
}
