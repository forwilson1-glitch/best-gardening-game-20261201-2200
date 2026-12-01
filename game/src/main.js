// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, day summary, paused and game over.
//
// ?seed=N fixes the weather and the garden. ?shot=garden|title|sprouts|harvest (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

// A handle for play-tests and screenshots: the live state, the screen, and the world.
window.__sunny = { state: world.state, world, screen: SCREEN_TITLE };

function runShot(name) {
  const scene = stageShot(name, world);
  window.__sunny.screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 3.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    window.__sunny.screen = screen;
    announce('Playing. Plant seeds, water them, and earn 500 coins in 30 days.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    window.__sunny.screen = screen;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    elapsed += dt;
    accumulator += dt;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    const actions = input.read();
    if (screen === SCREEN_TITLE) {
      if (actions.has(ACTION_CONFIRM)) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions.has(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        window.__sunny.screen = screen;
      } else if (actions.has(ACTION_END_DAY)) {
        const events = world.endDay();
        if (events & EVENT_OVER) endGame();
        else {
          screen = SCREEN_SUMMARY;
          window.__sunny.screen = screen;
          announce(`Day ${world.state.daySummary.day} done. ${world.state.daySummary.grown} plots grew.`);
        }
      } else if (actions.has(ACTION_CONFIRM)) {
        world.useTool();
      }
    } else if (screen === SCREEN_SUMMARY) {
      if (actions.has(ACTION_CONFIRM) || actions.has(ACTION_END_DAY)) {
        screen = SCREEN_PLAY;
        window.__sunny.screen = screen;
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions.has(ACTION_PAUSE) || actions.has(ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        window.__sunny.screen = screen;
      }
    } else if (screen === SCREEN_OVER) {
      if (actions.has(ACTION_CONFIRM)) startGame();
    }
    renderer.draw(world.state, screen, best, elapsed);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
