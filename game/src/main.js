// The Last Light — the entry point: size the canvas, wire the world, the
// painter, the input and the sound together, and run the frame loop. One job:
// boot and tick. A ?shot= name stages a screenshot scene and freezes the
// ambient clock, so the frame is the same every time it is taken.

import { VIEW } from './config.js';
import { Game } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

const game = new Game(1);
const renderer = new Renderer();
const sound = new SoundFX();

function restart() {
  game.reset(game.seed + 1);
  announce('A new night begins. Light the lamp before dawn.');
}

function announce(text) {
  if (status) status.textContent = text;
}

const input = new Input(canvas, game, sound, restart);
void input;
fitCanvas();
window.addEventListener('resize', fitCanvas);

// Screenshot mode: ?shot=cover|door|room|win stages a real game state, then
// the clock is frozen so the frame never drifts between takes.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const shotMode = shot !== null;
if (shotMode) {
  stageShot(shot, game);
  // stageShot owns the frozen clock: cover/door/room sit at dusk (t=6),
  // win sits where its "play again" pulse burns brightest (t=6.8).
}

// The frame loop: advance the world (unless frozen for a shot), drain the
// sound events, paint, and announce the scene for screen readers.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    game.update(dt);
  } else {
    // A frozen frame still types the dialogue out once, for the shot.
    game.dialogue.update(dt);
  }
  for (const event of game.events.splice(0)) {
    sound.play(event);
    if (event === 'light') announce('The lamp is lit. Dawn is coming.');
    if (event === 'unlock') announce('The lighthouse door swings open.');
    if (event === 'pickup') announce('Taken: ' + game.itemName(game.inventory[game.inventory.length - 1]) + '.');
  }
  renderer.draw(game, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
