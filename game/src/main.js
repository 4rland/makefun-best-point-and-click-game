// main.js — boot and the one loop. It reads the pointer, hands each click to story.js, and paints
// the state with render.js. Everything that decides anything lives in story.js: this file only
// wires the page to it.
//
// ?shot=cover|talk|lamp|lit stages that moment of the game instead of playing, paints it and sets
// window.__shotReady, so the screenshots are the game's own render at a fixed moment.

import { SLOTS } from './config.js';
import { click, claimFlint, cursorVerb, hasanTopics, newGame, speak } from './story.js';
import { createRenderer, fieldPoint, hitTest, menuHit } from './render.js';
import { createBrush } from './random.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261207;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas, seed);

let state = newGame();
const ui = {
  hover: null,
  hoverPt: null,
  held: null,
  menu: null,
  menuHover: -1,
  time: 0,
};

function announce(message) {
  status.textContent = message;
}

/** Where a pointer event lands, in the field's own 1280x720 coordinates. */
function pointAt(event) {
  return fieldPoint(event, canvas);
}

/** Open the keeper's menu, or close it if it is already open. */
function toggleMenu() {
  ui.menu = ui.menu && ui.menu.length > 0 ? null : hasanTopics(state);
  ui.menuHover = -1;
}

/**
 * One click, in the order the game wants it handled: the ending card first, then the menu,
 * then the inventory strip, then the scene.
 */
function handlePointer(event) {
  const pt = pointAt(event);

  if (state.ended) {
    state = newGame();
    ui.held = null;
    ui.menu = null;
    announce('The lamp is out again. Click what you see.');
    return;
  }

  if (ui.menu && ui.menu.length > 0) {
    const row = menuHit(ui.menu, pt.x, pt.y);
    if (row >= 0) {
      speak(state, ui.menu[row].id);
      // his trust is what buys the striker: once the grandson has been spoken of, he hands it over
      claimFlint(state);
      announce(`${state.speaker}: ${state.line}`);
      ui.menu = hasanTopics(state);
      ui.menuHover = -1;
    } else {
      ui.menu = null;
    }
    return;
  }

  // the inventory strip: clicking a slot picks that object up, or puts the held one down
  for (const slot of SLOTS) {
    if (pt.x >= slot.x && pt.x <= slot.x + slot.w && pt.y >= slot.y && pt.y <= slot.y + slot.h) {
      const index = SLOTS.indexOf(slot);
      const heldId = state.bag[index] ?? null;
      if (!heldId) return;
      ui.held = ui.held === heldId ? null : heldId;
      state.heldItem = ui.held;
      announce(ui.held ? `${state.bag[index]} in hand.` : 'Hand empty.');
      return;
    }
  }

  const hs = hitTest(pt.x, pt.y);
  if (!hs) {
    if (ui.held) {
      ui.held = null;
      state.heldItem = null;
      announce('Hand empty.');
    }
    return;
  }

  if (hs.id === 'hasan') {
    click(state, 'hasan', ui.held);
    ui.menu = hasanTopics(state);
    ui.menuHover = -1;
    announce(`${state.speaker}: ${state.line}`);
    return;
  }

  const result = click(state, hs.id, ui.held);
  if (ui.held) {
    ui.held = null;
    state.heldItem = null;
  }
  ui.menu = null;
  announce(`${state.speaker ?? 'You'}: ${state.line}`);
  if (result.kind === 'lit') announce('The harbour lamp is lit. The ferry is turning in.');
}

function handleMove(event) {
  const pt = pointAt(event);
  ui.hoverPt = pt;
  if (ui.menu && ui.menu.length > 0) {
    ui.menuHover = menuHit(ui.menu, pt.x, pt.y);
    ui.hover = null;
    return;
  }
  ui.hover = hitTest(pt.x, pt.y)?.id ?? null;
  canvas.style.cursor = ui.hover ? 'pointer' : 'default';
}

canvas.addEventListener('pointerdown', handlePointer);
canvas.addEventListener('pointermove', handleMove);
canvas.addEventListener('pointerleave', () => {
  ui.hover = null;
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape') {
    ui.menu = null;
    ui.held = null;
    state.heldItem = null;
    announce('Menu closed.');
  }
});

/** Run the game: paint every frame, and let the hover verb follow the pointer. */
function runGame() {
  ui.time = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    ui.time += dt;
    renderer.draw(state, { ...ui, hoverPt: ui.hoverPt, held: ui.held });
  }
  announce('The harbour lamp of Pulau Sarang is out, and the night ferry is due.');
  requestAnimationFrame(frame);
}

/** The four staged moments the screenshots show, each built the way a real run reaches it. */
function stageShot(name) {
  const s = newGame();
  let local = { ...ui };

  if (name === 'cover' || name === 'start') {
    // a run partway: the chest opened, oil and wick in hand, the lamp still dark
    click(s, 'bucket', null);
    click(s, 'chest', 'spike');
    s.line = 'The lamp is laid: oil in the font, cotton through the burner. It wants a flame, and the keeper keeps his.';
    s.speaker = 'You';
    local.hover = 'lamp';
  } else if (name === 'talk') {
    speak(s, 'greet');
    click(s, 'hasan', null);
    local.menu = hasanTopics(s);
    local.menuHover = 1;
  } else if (name === 'lamp') {
    click(s, 'bucket', null);
    click(s, 'chest', 'spike');
    s.memory = { ...s.memory, greeted: true, askedOil: true, askedWick: true, askedFlint: true, toldGrandson: true };
    s.bag = ['oil', 'wick', 'flint'];
    s.oiled = true;
    s.wicked = true;
    s.heldItem = 'flint';
    local.held = 'flint';
    local.hover = 'lamp';
    s.line = cursorVerb('lamp', 'flint');
    s.speaker = 'You';
  } else if (name === 'lit') {
    click(s, 'bucket', null);
    click(s, 'chest', 'spike');
    s.memory = { ...s.memory, greeted: true, askedOil: true, askedWick: true, askedFlint: true, toldGrandson: true };
    s.bag = ['oil', 'wick', 'flint'];
    s.oiled = true;
    s.wicked = true;
    click(s, 'lamp', 'oil');
    click(s, 'lamp', 'flint');
    s.line = 'Lit. Fifty-one years I have set that wick, and tonight someone set it for me.';
    s.speaker = 'Pak Hasan';
    local.hover = null;
  }
  return { state: s, ui: local };
}

function runShot(name) {
  const staged = name === 'lit' || name === 'lamp' || name === 'talk' || name === 'cover' || name === 'start';
  const { state: s, ui: local } = staged ? stageShot(name) : { state: newGame(), ui: { ...ui } };
  let painted = 0;
  function paint() {
    renderer.draw(s, local);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else runGame();
