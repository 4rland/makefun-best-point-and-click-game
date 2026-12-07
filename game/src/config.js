// config.js — the numbers and colours of Pulau Sarang in one place.
// The playfield is a fixed 1280x720 logical area that the renderer scales to the window, so no
// rule below depends on the size of the screen the game is played on.

export const FIELD = { width: 1280, height: 720 };

/** The strip along the bottom that holds the dialogue line and the inventory. */
export const PANEL = { y: 596, height: 124 };

export const STEP = 1 / 60;

export const PALETTE = {
  nightLow: '#1a2436',
  nightHigh: '#0a0f19',
  horizon: '#2c3b52',
  seaNear: '#16202e',
  seaFar: '#243349',
  foam: '#7f97ad',
  sand: '#4a4034',
  jetty: '#3a2f24',
  jettyLit: '#5a4732',
  hutWall: '#2f2419',
  hutRoof: '#1d1710',
  lampOff: '#4b5364',
  lampOn: '#ffd479',
  glow: 'rgba(255, 206, 112, 0.55)',
  char: '#0e1219',
  skin: '#d8a878',
  cloth: '#8c3b2e',
  clothAlt: '#3d5a6c',
  panel: '#0d1219',
  panelEdge: '#2a3646',
  text: '#f2ead9',
  muted: '#8d97a6',
  accent: '#ffc75f',
  good: '#8fd6a0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Every interactive thing in the scene: its hit box, its label and how it reads to a cursor. */
export const HOTSPOTS = [
  { id: 'lamp', x: 604, y: 96, w: 96, h: 214, label: 'the harbour lamp' },
  { id: 'hasan', x: 150, y: 392, w: 236, h: 200, label: 'Pak Hasan' },
  { id: 'chest', x: 894, y: 508, w: 140, h: 88, label: 'the brass chest' },
  { id: 'bucket', x: 1072, y: 528, w: 96, h: 62, label: 'the upturned bucket' },
  { id: 'pump', x: 742, y: 452, w: 74, h: 128, label: 'the oil pump' },
];

/** The inventory strip's slots, on the right of the panel so the dialogue keeps its own column. */
export const SLOTS = [
  { x: 596, y: 646, w: 96, h: 62 },
  { x: 704, y: 646, w: 96, h: 62 },
  { x: 812, y: 646, w: 96, h: 62 },
  { x: 920, y: 646, w: 96, h: 62 },
];
