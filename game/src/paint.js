// paint.js — the harbour of Pulau Sarang, drawn once into an offscreen canvas and then reused.
// Every stroke comes from the seeded brush in random.js, so the bay is identical on every run and
// the screenshots are the game's own render, not a picture somebody took.

import { FIELD, PALETTE } from './config.js';

/** A soft radial glow, used for the moon, the lit lamp and the lantern under the hut. */
function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A jagged ridge line, drawn between two x values, from a y baseline with a given roughness. */
function ridge(ctx, brush, x0, x1, yBase, height, steps, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x0, yBase + height);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = yBase - height * (0.35 + 0.65 * brush.next()) * Math.sin(Math.PI * t) ** 0.6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(x1, yBase + height);
  ctx.closePath();
  ctx.fill();
}

/**
 * Paint the whole scene: night sky, sea, the island's far shore, the jetty, the lamp post, the
 * keeper's hut and the three things you can use. Returns nothing: the caller keeps the canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} brush seeded brush
 * @param {number} w
 * @param {number} h
 */
export function paintScene(ctx, brush, w, h) {
  const horizon = Math.round(h * 0.46);

  // ---- sky: a graded night, darker at the top, with a haze of moon light on the right ----
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, PALETTE.nightHigh);
  sky.addColorStop(0.62, PALETTE.nightLow);
  sky.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);

  // stars: a scatter that thins toward the horizon, each a single soft dot
  for (let i = 0; i < 260; i += 1) {
    const x = brush.between(0, w);
    const y = brush.between(0, horizon * 0.92);
    const fade = 1 - y / (horizon * 0.92);
    const r = brush.between(0.4, 1.5) * (0.4 + fade);
    ctx.fillStyle = `rgba(226, 236, 250, ${(0.14 + 0.6 * fade * brush.next()).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // the moon, low and veiled, with a wide halo
  const moonX = Math.round(w * 0.79);
  const moonY = Math.round(horizon * 0.30);
  glow(ctx, moonX, moonY, 220, 'rgba(214, 228, 248, 0.10)');
  glow(ctx, moonX, moonY, 96, 'rgba(226, 238, 252, 0.20)');
  ctx.fillStyle = '#e8eef8';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  // thin cloud bands across the moon
  ctx.fillStyle = 'rgba(26, 36, 54, 0.55)';
  for (let i = 0; i < 3; i += 1) {
    const y = moonY - 20 + i * 22;
    ctx.beginPath();
    ctx.ellipse(moonX - 40 + i * 26, y, 130 - i * 18, 7 + i * 2, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- far shore: the island's ridge, two layers so it reads as depth ----
  ridge(ctx, brush, -40, w + 40, horizon - 6, 96, 46, '#1a2637');
  ridge(ctx, brush, w * 0.35, w + 60, horizon + 2, 54, 26, '#141d2b');

  // ---- sea ----
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, PALETTE.seaFar);
  sea.addColorStop(0.35, PALETTE.seaNear);
  sea.addColorStop(1, '#0b1119');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);

  // the moon's road on the water: broken horizontal strokes, wider near the viewer
  for (let i = 0; i < 150; i += 1) {
    const t = i / 150;
    const y = horizon + 4 + t * (h - horizon) * 0.9;
    const spread = 26 + t * 180;
    const x = moonX + brush.between(-spread, spread);
    const len = brush.between(8, 42) * (0.4 + t);
    ctx.fillStyle = `rgba(206, 224, 246, ${(0.05 + 0.3 * (1 - t) * brush.next()).toFixed(3)})`;
    ctx.fillRect(x - len / 2, y, len, Math.max(1, 1 + t * 2.4));
  }

  // swell lines elsewhere: short, faint, the texture of a calm sea
  for (let i = 0; i < 260; i += 1) {
    const t = brush.next();
    const y = horizon + 6 + t * (h - horizon) * 0.95;
    const x = brush.between(0, w);
    const len = brush.between(14, 70) * (0.35 + t);
    ctx.fillStyle = `rgba(126, 150, 176, ${(0.03 + 0.09 * brush.next()).toFixed(3)})`;
    ctx.fillRect(x, y, len, 1);
  }

  // the reef: a dark broken line of rocks off to the left, the thing the lamp exists for
  ctx.fillStyle = '#0a1017';
  for (let i = 0; i < 12; i += 1) {
    const x = 96 + i * 46 + brush.between(-12, 12);
    const y = horizon + 58 + brush.between(-8, 10);
    ctx.beginPath();
    ctx.moveTo(x, y + 26);
    ctx.lineTo(x + brush.between(14, 34), y - brush.between(6, 20));
    ctx.lineTo(x + brush.between(40, 66), y + 26);
    ctx.closePath();
    ctx.fill();
  }

  // ---- the jetty, running in from the left to the lamp ----
  paintJetty(ctx, brush, horizon, h);

  // ---- the keeper's hut on the left of the jetty ----
  paintHut(ctx, brush, horizon);

  // ---- the lamp post: the tallest thing in the picture, the focal point ----
  paintLampPost(ctx, brush, horizon);

  // ---- the three working things on the deck: chest, bucket, pump ----
  paintChest(ctx, brush);
  paintBucket(ctx, brush);
  paintPump(ctx, brush);

  // a warm lantern hanging from the hut's eave, so the left of the frame is not dead
  glow(ctx, 214, 404, 90, 'rgba(255, 200, 110, 0.16)');
}

/** The jetty deck: planks in perspective, posts going into the water, rope and a bollard. */
function paintJetty(ctx, brush, horizon, h) {
  const left = -20;
  const right = 1180;
  const top = 520;
  const bottom = 596;

  // posts first, so the deck covers their tops
  for (let i = 0; i < 9; i += 1) {
    const x = left + 40 + i * 148;
    if (x > right) break;
    ctx.fillStyle = '#12100d';
    ctx.fillRect(x, top + 12, 18, 130);
    ctx.fillStyle = 'rgba(90, 71, 50, 0.35)';
    ctx.fillRect(x + 2, top + 12, 4, 130);
    // a little foam where the post meets the water
    ctx.fillStyle = 'rgba(150, 176, 200, 0.13)';
    ctx.beginPath();
    ctx.ellipse(x + 9, top + 142, 20, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // the deck itself, a graded slab
  const deck = ctx.createLinearGradient(0, top, 0, bottom);
  deck.addColorStop(0, PALETTE.jettyLit);
  deck.addColorStop(1, PALETTE.jetty);
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(left, top + 14);
  ctx.lineTo(right, top);
  ctx.lineTo(right, bottom);
  ctx.lineTo(left, bottom + 8);
  ctx.closePath();
  ctx.fill();

  // plank lines, converging toward the right so the deck has a vanishing point
  ctx.strokeStyle = 'rgba(12, 10, 8, 0.55)';
  for (let i = 0; i < 26; i += 1) {
    const t = i / 26;
    const x = left + (right - left) * t * 1.02;
    const w = 2 + t * 3;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, top + 14 - t * 12);
    ctx.lineTo(x + 10, bottom + 8 - t * 8);
    ctx.stroke();
  }

  // grain: short lighter scratches along the boards
  for (let i = 0; i < 380; i += 1) {
    const t = brush.next();
    const x = left + (right - left) * t;
    const y = top + 16 + brush.between(0, bottom - top - 12);
    ctx.fillStyle = `rgba(${brush.int(150, 196)}, ${brush.int(122, 160)}, ${brush.int(88, 120)}, 0.10)`;
    ctx.fillRect(x, y, brush.between(6, 40), 1);
  }

  // rope coiled round a bollard at the near left
  ctx.strokeStyle = '#6b5a3f';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(left + 78, top + 58 - i * 7, 30 - i * 3, 12 - i * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2b2318';
  ctx.fillRect(left + 68, top + 30, 20, 34);
}

/** The keeper's hut: a stilt house, its roof dark against the sky, a doorway full of lantern light. */
function paintHut(ctx, brush, horizon) {
  const x = 40;
  const y = 372;
  const w = 300;
  const h = 170;

  // stilts under it
  ctx.fillStyle = '#15110c';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(x + 24 + i * 62, y + h - 8, 14, 78);

  // wall, plank by plank
  for (let i = 0; i < 12; i += 1) {
    const px = x + i * (w / 12);
    const shade = brush.int(38, 56);
    ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 16})`;
    ctx.fillRect(px, y + 40, w / 12 + 1, h - 40);
  }

  // a doorway, warm from a lantern inside
  ctx.fillStyle = '#0b0a08';
  ctx.fillRect(x + 118, y + 88, 66, h - 88);
  glow(ctx, x + 151, y + 166, 74, 'rgba(255, 196, 104, 0.28)');
  ctx.fillStyle = 'rgba(255, 206, 128, 0.75)';
  ctx.fillRect(x + 126, y + 104, 50, h - 110);

  // the roof: two dark planes with a ridge, wider than the walls
  ctx.fillStyle = PALETTE.hutRoof;
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 46);
  ctx.lineTo(x + w / 2, y - 44);
  ctx.lineTo(x + w + 30, y + 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(10, 8, 6, 0.6)';
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 46);
  ctx.lineTo(x + w / 2, y - 44);
  ctx.lineTo(x + w / 2, y + 46);
  ctx.closePath();
  ctx.fill();
  // thatch strokes along the roof
  for (let i = 0; i < 160; i += 1) {
    const t = brush.next();
    const sx = x - 28 + t * (w + 56);
    const peak = 1 - Math.abs(t - 0.5) * 2;
    const sy = y + 44 - peak * 86;
    ctx.strokeStyle = `rgba(${brush.int(70, 110)}, ${brush.int(56, 88)}, ${brush.int(34, 58)}, 0.5)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + brush.between(-4, 4), sy + brush.between(8, 22));
    ctx.stroke();
  }

  // an eave lantern on a short arm
  ctx.strokeStyle = '#241c12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w + 4, y + 56);
  ctx.lineTo(x + w + 34, y + 52);
  ctx.stroke();
  ctx.fillStyle = '#ffcf82';
  ctx.fillRect(x + w + 24, y + 52, 20, 24);
  ctx.fillStyle = 'rgba(60, 42, 20, 0.8)';
  ctx.fillRect(x + w + 22, y + 48, 24, 5);
  ctx.fillRect(x + w + 22, y + 76, 24, 5);
}

/** The harbour lamp: an iron post, a bracket, and a glass lantern head with a black wick. */
function paintLampPost(ctx, brush, horizon) {
  const x = 652;
  const base = 560;
  const headY = 186;

  // post, tapering
  const post = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
  post.addColorStop(0, '#0e0c0a');
  post.addColorStop(0.45, '#2a241d');
  post.addColorStop(1, '#0a0908');
  ctx.fillStyle = post;
  ctx.beginPath();
  ctx.moveTo(x - 9, base);
  ctx.lineTo(x - 6, headY + 60);
  ctx.lineTo(x + 6, headY + 60);
  ctx.lineTo(x + 9, base);
  ctx.closePath();
  ctx.fill();

  // bolt collars up the post
  ctx.fillStyle = '#3a3229';
  for (const cy of [base - 40, base - 170, headY + 74]) {
    ctx.fillRect(x - 12, cy, 24, 7);
  }

  // the bracket arm at the top, and the lantern hanging from it
  ctx.strokeStyle = '#2c251d';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, headY + 62);
  ctx.quadraticCurveTo(x, headY + 26, x + 34, headY + 22);
  ctx.stroke();

  // lantern head: a caged glass box
  const lx = x + 18;
  ctx.fillStyle = '#1a1611';
  ctx.fillRect(lx + 4, headY + 12, 34, 6);
  ctx.fillStyle = 'rgba(70, 82, 100, 0.55)';
  ctx.fillRect(lx + 8, headY + 18, 26, 46);
  // glass highlights
  ctx.fillStyle = 'rgba(190, 214, 236, 0.22)';
  ctx.fillRect(lx + 11, headY + 20, 5, 42);
  // the cage bars
  ctx.strokeStyle = '#161310';
  ctx.lineWidth = 2.5;
  for (const bx of [lx + 8, lx + 21, lx + 34]) {
    ctx.beginPath();
    ctx.moveTo(bx, headY + 18);
    ctx.lineTo(bx, headY + 64);
    ctx.stroke();
  }
  ctx.strokeStyle = '#161310';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx + 4, headY + 64);
  ctx.lineTo(lx + 38, headY + 64);
  ctx.stroke();
  // the burner and its dry wick
  ctx.fillStyle = '#241d15';
  ctx.fillRect(lx + 14, headY + 56, 14, 8);
  ctx.strokeStyle = '#6c6152';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx + 21, headY + 56);
  ctx.lineTo(lx + 21, headY + 48);
  ctx.stroke();

  // the roof cap over the lantern
  ctx.fillStyle = '#120f0c';
  ctx.beginPath();
  ctx.moveTo(lx - 2, headY + 12);
  ctx.lineTo(lx + 21, headY - 6);
  ctx.lineTo(lx + 44, headY + 12);
  ctx.closePath();
  ctx.fill();

  // rust freckles on the iron, so the post is not a flat silhouette
  for (let i = 0; i < 90; i += 1) {
    const t = brush.next();
    ctx.fillStyle = `rgba(${brush.int(120, 168)}, ${brush.int(72, 104)}, ${brush.int(38, 62)}, 0.16)`;
    ctx.fillRect(x - 8 + brush.between(0, 16), headY + 70 + t * 300, brush.between(1, 3), brush.between(1, 4));
  }
}

/** The brass chest: banded, salt-green, its lid warped a little out of true. */
function paintChest(ctx, brush) {
  const x = 908;
  const y = 516;
  const w = 132;
  const h = 76;

  // body
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#6d5a33');
  body.addColorStop(1, '#3b3120');
  ctx.fillStyle = body;
  ctx.fillRect(x, y + 22, w, h - 22);

  // the warped lid, tilted a couple of degrees
  ctx.save();
  ctx.translate(x + w / 2, y + 16);
  ctx.rotate(-0.035);
  ctx.fillStyle = '#7d6739';
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 4, 6);
  ctx.quadraticCurveTo(0, -16, w / 2 + 4, 4);
  ctx.lineTo(w / 2 + 2, 18);
  ctx.lineTo(-w / 2 - 2, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // brass bands and a hasp
  ctx.fillStyle = '#c9a24a';
  for (const bx of [x + 14, x + w - 24]) ctx.fillRect(bx, y + 14, 10, h - 12);
  ctx.fillRect(x + w / 2 - 9, y + 20, 18, 26);
  ctx.fillStyle = '#8b6c2c';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 44, 6, 0, Math.PI * 2);
  ctx.fill();

  // verdigris freckles
  for (let i = 0; i < 120; i += 1) {
    ctx.fillStyle = `rgba(${brush.int(96, 150)}, ${brush.int(140, 190)}, ${brush.int(120, 160)}, ${(0.05 + 0.12 * brush.next()).toFixed(2)})`;
    ctx.fillRect(x + brush.between(0, w), y + brush.between(2, h), brush.between(1, 4), brush.between(1, 3));
  }

  // its shadow on the deck
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 4, w * 0.56, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** An upturned bucket beside the chest: a ribbed cylinder, handle flopped over. */
function paintBucket(ctx, brush) {
  const cx = 1116;
  const cy = 572;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 22, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
  body.addColorStop(0, '#2c3a44');
  body.addColorStop(0.4, '#4c6070');
  body.addColorStop(1, '#232d36');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy);
  ctx.lineTo(cx - 34, cy - 40);
  ctx.lineTo(cx + 34, cy - 40);
  ctx.lineTo(cx + 40, cy);
  ctx.closePath();
  ctx.fill();

  // the base it stands on, and its rim
  ctx.fillStyle = '#38474f';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150, 176, 194, 0.30)';
  ctx.lineWidth = 2;
  for (const ry of [cy - 14, cy - 28]) {
    ctx.beginPath();
    ctx.ellipse(cx, ry, 36, 8, 0, 0, Math.PI);
    ctx.stroke();
  }

  // the handle, flopped to one side
  ctx.strokeStyle = '#5d6c78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx + 22, cy - 34, 26, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();

  // rust
  for (let i = 0; i < 60; i += 1) {
    ctx.fillStyle = `rgba(${brush.int(140, 180)}, ${brush.int(88, 116)}, ${brush.int(52, 76)}, 0.22)`;
    ctx.fillRect(cx - 36 + brush.between(0, 72), cy - 38 + brush.between(0, 36), brush.between(1, 3), brush.between(1, 3));
  }
}

/** The oil pump: an iron standard with a long handle, a spout over a bucket-sized drip tray. */
function paintPump(ctx, brush) {
  const x = 752;
  const y = 460;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x + 26, y + 108, 40, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // base plate
  ctx.fillStyle = '#232b32';
  ctx.fillRect(x - 4, y + 96, 62, 12);

  // the standard
  const column = ctx.createLinearGradient(x, 0, x + 34, 0);
  column.addColorStop(0, '#1b2229');
  column.addColorStop(0.5, '#43525e');
  column.addColorStop(1, '#171d23');
  ctx.fillStyle = column;
  ctx.fillRect(x + 8, y + 26, 26, 74);

  // the pump head and its curved spout
  ctx.fillStyle = '#3d4a55';
  ctx.beginPath();
  ctx.ellipse(x + 21, y + 26, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d4a55';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 36, y + 22);
  ctx.quadraticCurveTo(x + 62, y + 20, x + 58, y + 46);
  ctx.stroke();

  // the long handle, angled up to the left
  ctx.strokeStyle = '#4e5c68';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 34);
  ctx.lineTo(x - 40, y - 2);
  ctx.stroke();
  ctx.fillStyle = '#6b4f2c';
  ctx.beginPath();
  ctx.ellipse(x - 44, y - 5, 10, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // a drip of old oil down the spout
  ctx.fillStyle = 'rgba(30, 24, 14, 0.7)';
  ctx.beginPath();
  ctx.ellipse(x + 58, y + 48, 3, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 70; i += 1) {
    ctx.fillStyle = `rgba(${brush.int(120, 164)}, ${brush.int(74, 100)}, ${brush.int(40, 62)}, 0.18)`;
    ctx.fillRect(x + brush.between(0, 40), y + brush.between(20, 104), brush.between(1, 3), brush.between(1, 3));
  }
}

/**
 * Pak Hasan, the keeper: a stooped old man in a sarong and a short jacket, seen side-on, his
 * silhouette readable at a glance and his face lit by the hut's lantern.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state the game state, so his posture answers the ending
 */
export function paintKeeper(ctx, state) {
  const x = 250;
  const groundY = 560;
  const lean = state.lit ? 0.06 : 0.16;

  // his shadow on the planks
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(x + 6, groundY + 4, 52, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs and sarong: a dark trapezoid, hem to knees
  ctx.fillStyle = '#2a2a3a';
  ctx.beginPath();
  ctx.moveTo(x - 30, groundY);
  ctx.lineTo(x - 22, groundY - 96);
  ctx.lineTo(x + 24, groundY - 96);
  ctx.lineTo(x + 34, groundY);
  ctx.closePath();
  ctx.fill();
  // a fold of the sarong, and its stripe
  ctx.strokeStyle = 'rgba(140, 150, 174, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 18, groundY - 14);
  ctx.lineTo(x + 22, groundY - 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(178, 122, 76, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 24, groundY - 52);
  ctx.lineTo(x + 27, groundY - 58);
  ctx.stroke();

  // torso, leaning slightly toward the lamp
  ctx.save();
  ctx.translate(x, groundY - 96);
  ctx.rotate(-lean);
  ctx.fillStyle = PALETTE.clothAlt;
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.lineTo(-30, -54);
  ctx.quadraticCurveTo(0, -70, 28, -56);
  ctx.lineTo(26, 4);
  ctx.closePath();
  ctx.fill();
  // jacket edge and a button line
  ctx.strokeStyle = 'rgba(12, 18, 26, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, -56);
  ctx.lineTo(4, 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(226, 200, 150, 0.5)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(4, -44 + i * 15, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // his arm, held out toward the lamp when unlit, folded when it is lit
  ctx.strokeStyle = PALETTE.clothAlt;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (state.lit) {
    ctx.moveTo(24, -46);
    ctx.quadraticCurveTo(38, -22, 20, -8);
  } else {
    ctx.moveTo(22, -46);
    ctx.quadraticCurveTo(52, -40, 62, -60);
  }
  ctx.stroke();
  // his hand
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(state.lit ? 20 : 62, state.lit ? -8 : -60, 6, 0, Math.PI * 2);
  ctx.fill();

  // the head: a profile, facing right, with a white cap and a beard
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.ellipse(8, -78, 15, 17, 0.06, 0, Math.PI * 2);
  ctx.fill();
  // the beard
  ctx.fillStyle = '#d8d2c4';
  ctx.beginPath();
  ctx.moveTo(-2, -74);
  ctx.quadraticCurveTo(4, -56, 20, -70);
  ctx.quadraticCurveTo(12, -80, -2, -74);
  ctx.fill();
  // the cap
  ctx.fillStyle = '#e6e0d0';
  ctx.beginPath();
  ctx.ellipse(4, -92, 17, 9, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfc7b4';
  ctx.beginPath();
  ctx.ellipse(18, -89, 9, 4, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // a nose and a dark eye, so the profile faces the lamp
  ctx.fillStyle = '#b98d60';
  ctx.beginPath();
  ctx.moveTo(22, -80);
  ctx.lineTo(28, -76);
  ctx.lineTo(21, -73);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#12161c';
  ctx.beginPath();
  ctx.arc(16, -82, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // a rim of lantern light down his right side
  ctx.strokeStyle = 'rgba(255, 196, 120, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(8, -78, 17, 19, 0.06, -1.2, 1.0);
  ctx.stroke();
  ctx.restore();

  // a walking stick planted in front when he is waiting
  if (!state.lit) {
    ctx.strokeStyle = '#4a3a26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 58, groundY - 74);
    ctx.lineTo(x + 66, groundY + 2);
    ctx.stroke();
  }
}

/**
 * The lit lamp's light: a cone thrown down onto the deck and out over the water. Drawn after the
 * scene so it lies over the planks and the swell, never under them.
 */
export function paintLampLight(ctx, w, h, horizon) {
  const lx = 688;
  const ly = 226;

  // the lantern flame itself
  glow(ctx, lx, ly, 300, 'rgba(255, 196, 104, 0.30)');
  glow(ctx, lx, ly, 130, 'rgba(255, 224, 168, 0.55)');
  ctx.fillStyle = '#fff4d6';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 4, 7, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // the cone on the water and the deck
  const cone = ctx.createLinearGradient(lx, ly, lx, h);
  cone.addColorStop(0, 'rgba(255, 214, 140, 0.30)');
  cone.addColorStop(0.55, 'rgba(255, 200, 110, 0.12)');
  cone.addColorStop(1, 'rgba(255, 190, 96, 0.02)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly);
  ctx.lineTo(lx + 14, ly);
  ctx.lineTo(w * 0.94, h);
  ctx.lineTo(w * 0.18, h);
  ctx.closePath();
  ctx.fill();

  // a bright pool on the deck where the cone lands
  glow(ctx, lx - 20, 540, 240, 'rgba(255, 206, 130, 0.16)');

  // the beam out to sea, so the reef is answered
  const beam = ctx.createLinearGradient(lx, ly, lx - 420, horizon + 40);
  beam.addColorStop(0, 'rgba(255, 214, 140, 0.22)');
  beam.addColorStop(1, 'rgba(255, 206, 128, 0.0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx - 10, ly + 6);
  ctx.lineTo(lx + 10, ly + 10);
  ctx.lineTo(lx - 300, horizon + 70);
  ctx.lineTo(lx - 470, horizon + 30);
  ctx.closePath();
  ctx.fill();
}

/**
 * The ferry: a small lit shape coming in over the horizon, drawn only once the lamp is lit, so
 * the ending is visible in the last screenshot.
 */
export function paintFerry(ctx, horizon) {
  const x = 990;
  const y = horizon + 26;
  // the hull, low and dark against the moon's road
  ctx.fillStyle = '#080c12';
  ctx.beginPath();
  ctx.moveTo(x - 62, y);
  ctx.lineTo(x + 62, y);
  ctx.lineTo(x + 44, y + 20);
  ctx.lineTo(x - 44, y + 20);
  ctx.closePath();
  ctx.fill();
  // the wheelhouse and its rail
  ctx.fillStyle = '#080c12';
  ctx.fillRect(x - 30, y - 30, 60, 30);
  ctx.fillStyle = '#101722';
  ctx.fillRect(x - 34, y - 36, 68, 8);
  // her lit windows, the thing the harbour lamp is answering
  ctx.fillStyle = '#ffdca0';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(x - 24 + i * 11, y - 24, 7, 7);
  // her masthead lamp and the glow round the whole boat
  glow(ctx, x, y - 10, 130, 'rgba(255, 210, 138, 0.34)');
  ctx.fillStyle = '#fff0cc';
  ctx.beginPath();
  ctx.arc(x, y - 40, 4, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y - 40, 40, 'rgba(255, 240, 204, 0.55)');
  // her wake, and the light she lays on the water ahead of her
  ctx.fillStyle = 'rgba(190, 212, 232, 0.20)';
  ctx.fillRect(x - 96, y + 21, 192, 2);
  ctx.fillStyle = 'rgba(190, 212, 232, 0.10)';
  ctx.fillRect(x - 128, y + 27, 256, 2);
}
