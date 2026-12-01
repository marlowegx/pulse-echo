// Pulse Echo — Sonar Run: the numbers that tune the game.
// One place for every constant so a balance change never means hunting
// through the world, the renderer and the shot stager separately.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const SUB_RADIUS = 16;
export const SUB_START_X = 640;
export const SUB_START_Y = 360;

export const PULSE_SPEED = 560;
export const CHARGE_TIME = 1.2;
export const REVEAL_SECONDS = 1.4;
export const WAVE_SECONDS = 20;
export const START_HULL = 3;
export const INVULN_SECONDS = 1.6;

export const SCORE_PER_REVEAL = 10;
export const SCORE_PER_SECOND = 2;
export const COMBO_MIN = 4;
export const COMBO_BONUS = 25;

export const SHARK_BASE_SPEED = 60;
export const SHARK_WAVE_SPEED = 34;
export const SHARK_LUNGE_RANGE = 150;
export const SHARK_LUNGE_SPEED = 260;

// Canvas palette. The DOM chrome in index.html carries the same values as
// CSS tokens; keep the two in step when a colour changes.
export const COLORS = {
  abyssTop: '#07182a',
  abyssBottom: '#02070d',
  midWater: '#0a2436',
  sonar: '#3df5e3',
  sonarDeep: '#17b8c9',
  danger: '#ff5252',
  ember: '#ff7a3c',
  amber: '#ffc247',
  foam: '#d8f7f1',
  reef: '#2c4a5e',
  reefRim: '#4d7d99',
  shark: '#35586e',
  bubble: '#9fe8de',
};

export const TUNE = {
  accel: 920,
  maxSpeed: 265,
  chargeMaxSpeed: 135,
  drag: 3.1,
  currentBase: 9,
  currentPerWave: 5,
  mineDrift: 12,
  mineStart: 6,
  minePerWave: 2,
  mineMax: 22,
  reefStart: 5,
  reefPerWave: 1,
};
