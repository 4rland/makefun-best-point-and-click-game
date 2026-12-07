// render.js — what the player sees. The scene is painted once into an offscreen canvas by
// paint.js; every frame this redraws that canvas, the keeper, the hotspot markers, the panel with
// its dialogue line, the inventory strip and (when asked) the little menu of things to say.
// The renderer never decides anything: it paints the state the story hands it.

import { FONT, FIELD, HOTSPOTS, PALETTE, PANEL, SLOTS, UI_FONT } from './config.js';
import { ITEMS, hasanTopics, inventory } from './story.js';
import { paintFerry, paintKeeper, paintLampLight, paintScene } from './paint.js';
import { createBrush } from './random.js';

/** The scene's own canvas: painted once, then blitted under everything else each frame. */
function makeScene(w, h, seed) {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  paintScene(ctx, createBrush(seed), w, h);
  return off;
}

/**
 * Create the renderer for one canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {number} seed the scene's seed, so the bay is the same every run
 */
export function createRenderer(canvas, seed) {
  const W = FIELD.width;
  const H = FIELD.height;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const scene = makeScene(W, H, seed);
  const horizon = Math.round(H * 0.46);

  /** Fit the fixed 1280x720 field into whatever window the player has, keeping the aspect. */
  function fit() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.style.width = `${Math.round(W * scale)}px`;
    canvas.style.height = `${Math.round(H * scale)}px`;
  }
  fit();
  window.addEventListener('resize', fit);

  /**
   * Paint one frame.
   * @param {object} state
   * @param {object} ui {hover, hoverPt, held, menu, time}
   */
  function draw(state, ui) {
    const t = ui.time ?? 0;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(scene, 0, 0);
    paintKeeper(ctx, state);
    if (state.lit) {
      paintLampLight(ctx, W, H, horizon);
      paintFerry(ctx, horizon);
    }

    drawMarkers(state, ui, t);
    drawPanel(state);

    if (ui.hover && !state.ended) drawVerbTag(ui.hover, state.line);
    if (ui.menu && ui.menu.length > 0) drawMenu(ui.menu, ui.menuHover);
    if (state.ended) drawEndCard(state);
  }

  /** The three (and two more) usable things, each marked with a small diamond and its name. */
  function drawMarkers(state, ui, t) {
    for (const hs of HOTSPOTS) {
      const cx = hs.x + hs.w / 2;
      const cy = hs.y + hs.h / 2;
      const active = ui.hover === hs.id;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2 + cx * 0.01);
      const alpha = active ? 0.95 : 0.40 + 0.18 * pulse;

      // a soft ring round the thing, so it reads as usable without a caption shouting it
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = active ? PALETTE.accent : 'rgba(242, 234, 217, 0.75)';
      ctx.lineWidth = active ? 2.4 : 1.3;
      const r = Math.max(hs.w, hs.h) * 0.36 + pulse * 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * (hs.w / Math.max(hs.w, hs.h)) + 8, r * (hs.h / Math.max(hs.w, hs.h)) + 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // a diamond at the top of the box
      const dy = hs.y - 14;
      ctx.fillStyle = active ? PALETTE.accent : 'rgba(242, 234, 217, 0.9)';
      ctx.beginPath();
      ctx.moveTo(cx, dy - 6);
      ctx.lineTo(cx + 6, dy);
      ctx.lineTo(cx, dy + 6);
      ctx.lineTo(cx - 6, dy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // its name, small and quiet, above the diamond
      ctx.save();
      ctx.globalAlpha = active ? 1 : 0.72;
      ctx.font = `600 13px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? PALETTE.accent : PALETTE.muted;
      ctx.fillText(hs.label, cx, dy - 12);
      ctx.restore();
    }
  }

  /** The bottom panel: the dialogue line on the left, the inventory strip beneath it. */
  function drawPanel(state) {
    // a dark slab, so the words read over the sea
    const g = ctx.createLinearGradient(0, PANEL.y, 0, H);
    g.addColorStop(0, 'rgba(9, 13, 19, 0.86)');
    g.addColorStop(1, 'rgba(5, 8, 12, 0.97)');
    ctx.fillStyle = g;
    ctx.fillRect(0, PANEL.y, W, PANEL.height);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, PANEL.y + 0.5);
    ctx.lineTo(W, PANEL.y + 0.5);
    ctx.stroke();

    // the speaker's name, then the line, wrapped to the dialogue's own column
    ctx.save();
    ctx.font = `italic 600 15px ${UI_FONT}`;
    ctx.fillStyle = PALETTE.accent;
    const name = state.speaker ?? (state.ended ? 'Pulau Sarang' : 'You');
    ctx.fillText(name.toUpperCase(), 36, PANEL.y + 24);

    ctx.font = `400 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    wrapText(state.line, 36, PANEL.y + 52, 520, 26);

    // the click count, quietly, at the right of the dialogue column
    ctx.font = `400 13px ${UI_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`${state.clicks} clicks`, 556, PANEL.y + 24);
    ctx.restore();

    // the inventory strip: four slots, each holding an object or staying empty
    const items = inventory(state);
    for (let i = 0; i < SLOTS.length; i += 1) {
      const s = SLOTS[i];
      ctx.save();
      ctx.fillStyle = 'rgba(20, 27, 36, 0.92)';
      roundRect(ctx, s.x, s.y, s.w, s.h, 8);
      ctx.fill();
      ctx.strokeStyle = items[i] ? 'rgba(255, 199, 95, 0.55)' : 'rgba(74, 90, 108, 0.55)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, s.x, s.y, s.w, s.h, 8);
      ctx.stroke();
      if (items[i]) drawItem(ctx, items[i], s, ui_held(state, items[i].id));
      ctx.restore();
    }

    // the strip's label, above the first slot
    ctx.save();
    ctx.font = `600 10px ${UI_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('CARRYING', SLOTS[0].x, SLOTS[0].y - 8);
    ctx.restore();
  }

  function ui_held(state, id) {
    return state.heldItem === id;
  }

  /** One object drawn inside an inventory slot: a small, readable icon and its short name. */
  function drawItem(c, item, slot, selected) {
    const cx = slot.x + slot.w / 2;
    const cy = slot.y + 22;
    c.save();
    if (selected) {
      c.shadowColor = PALETTE.accent;
      c.shadowBlur = 12;
    }
    if (item.id === 'spike') {
      c.strokeStyle = item.colour;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(cx - 14, cy + 12);
      c.lineTo(cx + 10, cy - 12);
      c.lineTo(cx + 16, cy - 6);
      c.stroke();
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx + 10, cy - 12);
      c.lineTo(cx + 16, cy - 4);
      c.stroke();
    } else if (item.id === 'oil') {
      c.fillStyle = '#2b2a24';
      roundRect(c, cx - 12, cy - 12, 24, 28, 4);
      c.fill();
      c.fillStyle = item.colour;
      roundRect(c, cx - 9, cy - 2, 18, 16, 3);
      c.fill();
      c.fillStyle = '#4a4232';
      c.fillRect(cx - 5, cy - 17, 10, 6);
    } else if (item.id === 'wick') {
      c.strokeStyle = item.colour;
      c.lineWidth = 5;
      c.beginPath();
      c.arc(cx, cy, 11, 0, Math.PI * 1.75);
      c.stroke();
      c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(cx, cy, 11, 0.2, 1.4);
      c.stroke();
    } else if (item.id === 'flint') {
      c.fillStyle = item.colour;
      roundRect(c, cx - 13, cy - 6, 26, 12, 3);
      c.fill();
      c.fillStyle = '#6a7b8c';
      c.beginPath();
      c.moveTo(cx + 12, cy - 8);
      c.lineTo(cx + 22, cy - 2);
      c.lineTo(cx + 12, cy + 4);
      c.closePath();
      c.fill();
    }
    c.shadowBlur = 0;
    c.font = `600 11px ${UI_FONT}`;
    c.fillStyle = selected ? PALETTE.accent : PALETTE.muted;
    c.textAlign = 'center';
    c.fillText(item.short, cx, slot.y + slot.h - 8);
    c.restore();
  }

  /** The verb tag that follows the pointer: "Talk to Pak Hasan", "Use the oil on the lamp". */
  function drawVerbTag(hs, line) {
    const cx = hs.x + hs.w / 2;
    const ty = Math.max(28, hs.y - 34);
    const verb = line;
    ctx.save();
    ctx.font = `600 14px ${UI_FONT}`;
    const w = ctx.measureText(verb).width + 22;
    ctx.fillStyle = 'rgba(8, 12, 18, 0.92)';
    roundRect(ctx, cx - w / 2, ty - 16, w, 24, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 199, 95, 0.6)';
    ctx.lineWidth = 1;
    roundRect(ctx, cx - w / 2, ty - 16, w, 24, 6);
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.fillText(verb, cx, ty);
    ctx.restore();
  }

  /** The little menu of things to say, a column of buttons above the panel. */
  function drawMenu(topics, hoverIndex) {
    const x = 620;
    const baseY = PANEL.y - 18 - topics.length * 40;
    ctx.save();
    for (let i = 0; i < topics.length; i += 1) {
      const y = baseY + i * 40;
      const active = hoverIndex === i;
      ctx.fillStyle = active ? 'rgba(255, 199, 95, 0.94)' : 'rgba(12, 17, 24, 0.94)';
      roundRect(ctx, x, y, 470, 32, 7);
      ctx.fill();
      ctx.strokeStyle = active ? '#ffe4a8' : 'rgba(255, 199, 95, 0.42)';
      ctx.lineWidth = 1;
      roundRect(ctx, x, y, 470, 32, 7);
      ctx.stroke();
      ctx.font = `600 15px ${UI_FONT}`;
      ctx.fillStyle = active ? '#1a1408' : PALETTE.text;
      ctx.fillText(topics[i].label, x + 16, y + 22);
      // a little chevron, so the row reads as a thing to press
      ctx.fillStyle = active ? '#1a1408' : PALETTE.accent;
      ctx.beginPath();
      ctx.moveTo(x + 452, y + 12);
      ctx.lineTo(x + 460, y + 16);
      ctx.lineTo(x + 452, y + 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /** The ending: a card over the scene, the harbour lit and the ferry in. */
  function drawEndCard(state) {
    ctx.save();
    // a soft band behind the words, so the lit scene and the ferry stay visible beneath it
    const bandY = 156;
    const band = ctx.createLinearGradient(0, bandY - 40, 0, bandY + 150);
    band.addColorStop(0, 'rgba(5, 8, 12, 0)');
    band.addColorStop(0.4, 'rgba(5, 8, 12, 0.74)');
    band.addColorStop(1, 'rgba(5, 8, 12, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, bandY - 40, W, 190);
    ctx.textAlign = 'center';
    ctx.font = `italic 700 54px ${FONT}`;
    ctx.fillStyle = '#ffe4ae';
    ctx.fillText('The lamp is lit.', W / 2, 210);
    ctx.font = `400 22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('The ferry sees the reef in time.', W / 2, 252);
    ctx.font = `400 17px ${UI_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`You reached it in ${state.clicks} clicks. Click anywhere to walk the jetty again.`, W / 2, 288);
    ctx.restore();
  }

  /** Greedy word wrap, so a long line never runs off the panel. */
  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    let ty = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, ty);
        line = word;
        ty += lineHeight;
        if (ty > PANEL.y + PANEL.height - 18) {
          // the panel holds two lines; a third is cut with an ellipsis rather than overflowing
          ctx.fillText(`${line.slice(0, Math.max(0, line.length - 1))}…`, x, ty);
          return;
        }
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, ty);
  }

  /** A rounded rectangle path, since Safari's older canvas had no roundRect. */
  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  return { draw, fit };
}

/** The hotspot under a point in the fixed 1280x720 field, or null. */
export function hitTest(px, py) {
  for (const hs of HOTSPOTS) {
    if (px >= hs.x && px <= hs.x + hs.w && py >= hs.y && py <= hs.y + hs.h) return hs;
  }
  return null;
}

/** Where the pointer is inside the fixed field, given a browser event and the canvas' box. */
export function fieldPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

/** The menu rows' boxes, so a click can be matched to a topic. */
export function menuHit(topics, px, py) {
  const x = 620;
  const baseY = PANEL.y - 18 - topics.length * 40;
  for (let i = 0; i < topics.length; i += 1) {
    const y = baseY + i * 40;
    if (px >= x && px <= x + 470 && py >= y && py <= y + 32) return i;
  }
  return -1;
}
