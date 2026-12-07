// story.js — the whole of Pulau Sarang as data and three pure functions: what a click does, what
// the lamp keeper says next, and what the panel shows. No canvas, no DOM: the story can be read,
// tested and screenshotted without a browser, and the renderer only paints what this returns.

import { SLOTS } from './config.js';

/** Every thing you can be carrying, in the order the panel shows it. */
export const ITEMS = {
  spike: { name: 'bent iron spike', short: 'spike', colour: '#9aa4b2' },
  oil: { name: 'jar of whale oil', short: 'oil', colour: '#e0b356' },
  wick: { name: 'cotton wick', short: 'wick', colour: '#efe6d2' },
  flint: { name: 'brass flint striker', short: 'flint', colour: '#c98d4b' },
};

export const START = {
  /** What you carry, by item id. */
  bag: [],
  /** What the chest has given up, and whether the lamp is lit: the two facts the ending reads. */
  chestOpen: false,
  lit: false,
  oiled: false,
  wicked: false,
  /** What Pak Hasan remembers of you, by topic. Growth here is what unlocks his help. */
  memory: { greeted: false, askedOil: false, askedWick: false, askedFlint: false, toldGrandson: false, askedLight: false, askedFerry: false },
  /** The line in the panel, and how many lines have been said (the renderer fades an old line out). */
  line: 'The harbour lamp of Pulau Sarang is out, and the night ferry is due. Click what you see.',
  speaker: null,
  /** Set once the ending has been reached, so the last click does not restart it. */
  ended: false,
  /** How many clicks the run took: shown at the end, so a player can try to beat it. */
  clicks: 0,
};

/** A deep copy of the start state: each run begins from the same place. */
export function newGame() {
  return {
    bag: [],
    chestOpen: false,
    lit: false,
    oiled: false,
    wicked: false,
    memory: { ...START.memory },
    line: START.line,
    speaker: null,
    ended: false,
    clicks: 0,
  };
}

const has = (state, id) => state.bag.includes(id);

function take(state, id) {
  if (!has(state, id)) state.bag.push(id);
}

function give(state, id) {
  const i = state.bag.indexOf(id);
  if (i >= 0) state.bag.splice(i, 1);
}

function say(state, line, speaker = null) {
  state.line = line;
  state.speaker = speaker;
}

/**
 * What the lamp keeper says. His answers change with what he remembers, which is the whole
 * puzzle: he will not hand over his flint until he believes you know why the lamp matters.
 * @param {object} state
 * @returns {string}
 */
export function hasanLine(state) {
  const m = state.memory;
  if (state.lit) return 'You lit it. Fifty-one years I have set that wick, and tonight someone set it for me.';
  if (has(state, 'flint')) return 'Go on, then. Strike it before the tide turns the ferry back.';
  if (m.toldGrandson) return 'You remembered Amir. Then take my striker; my hands are too cold for it now.';
  if (m.askedFlint) return 'Not yet. Tell me first what this lamp is for, and who it is for.';
  if (has(state, 'oil') && has(state, 'wick')) return 'Oil and wick. Now you need a flame, and mine are all in the brass box.';
  if (has(state, 'oil')) return 'Whale oil, good. But a dry wick burns the glass black. Find cotton.';
  if (has(state, 'wick')) return 'A wick without oil is a candle that argues. The oil is in the chest.';
  if (m.askedOil) return 'The chest by the pump. The lid is warped; you will need iron to lift it.';
  return 'The lamp is dry, the glass is clean, and the ferry will not see the reef without it. Ask me what you need.';
}

/** The menu of things to say to him: the dialogue tree, offered as buttons. */
export function hasanTopics(state) {
  const m = state.memory;
  const topics = [];
  if (!m.greeted) topics.push({ id: 'greet', label: 'Who lights the lamp?' });
  if (!m.askedOil) topics.push({ id: 'oil', label: 'Where is the lamp oil kept?' });
  if (m.askedOil && !m.askedWick) topics.push({ id: 'wick', label: 'What burns in it?' });
  if (m.askedOil && !m.askedFlint) topics.push({ id: 'flint', label: 'Have you a flame?' });
  if (m.askedFlint && !m.toldGrandson) topics.push({ id: 'grandson', label: 'Who is Amir?' });
  if (m.greeted && !m.askedLight) topics.push({ id: 'light', label: 'Why is the lamp out tonight?' });
  if (m.greeted && !m.askedFerry) topics.push({ id: 'ferry', label: 'When is the ferry due?' });
  if (topics.length === 0) topics.push({ id: 'wait', label: 'I will finish it.' });
  return topics;
}

/**
 * Say one topic to the lamp keeper and return the lines he answers with.
 * @param {object} state
 * @param {string} topicId
 */
export function speak(state, topicId) {
  const m = state.memory;
  switch (topicId) {
    case 'greet':
      m.greeted = true;
      say(state, 'I do. Fifty-one years I have lit it, and tonight my hands shake too much to climb.', 'Pak Hasan');
      return;
    case 'oil':
      m.askedOil = true;
      say(state, 'In the brass chest by the pump. The lid has warped with the salt: you will need iron to lift it.', 'Pak Hasan');
      return;
    case 'wick':
      m.askedWick = true;
      say(state, 'Cotton, soaked in whale oil. There is a spare coil somewhere in that chest too.', 'Pak Hasan');
      return;
    case 'flint':
      m.askedFlint = true;
      say(state, 'I have my brass striker. But I do not hand it to a stranger for nothing.', 'Pak Hasan');
      return;
    case 'grandson':
      m.toldGrandson = true;
      say(state, 'Amir. He took the morning ferry to Makassar and has not written. That is why I still light this lamp.', 'Pak Hasan');
      return;
    case 'light':
      m.askedLight = true;
      say(state, 'The glass is sound. The wick is spent, the oil is gone, and my hands shake on the ladder. So tonight it is you.', 'Pak Hasan');
      return;
    case 'ferry':
      m.askedFerry = true;
      say(state, 'The night ferry is due before the tide turns, and the reef lies right across her channel. Light it, and she comes in.', 'Pak Hasan');
      return;
    default:
      say(state, 'Then climb, and mind the third rung; it is loose.', 'Pak Hasan');
  }
}

/**
 * One click on a hotspot, with whatever is held in hand. Returns a short event the renderer
 * uses for its flash, plus mutates the state the way the story says.
 * @param {object} state
 * @param {string} hotspotId
 * @param {string|null} held item id carried by the cursor, or null
 */
export function click(state, hotspotId, held) {
  state.clicks += 1;
  const m = state.memory;

  if (hotspotId === 'hasan') {
    if (!m.greeted) {
      return { kind: 'talk', open: true };
    }
    say(state, hasanLine(state), 'Pak Hasan');
    return { kind: 'talk', open: true };
  }

  if (hotspotId === 'bucket') {
    if (has(state, 'spike') || state.chestOpen) {
      say(state, 'Nothing left under the bucket but sand and a dead crab.');
      return { kind: 'nothing' };
    }
    take(state, 'spike');
    say(state, 'You tip the bucket. A bent iron spike, rusted into a hook. It would lift a warped lid.', 'Found');
    return { kind: 'found', item: 'spike' };
  }

  if (hotspotId === 'chest') {
    if (state.chestOpen) {
      say(state, 'The chest is open and empty: two jars gone, one wick, one striker short of a flame.');
      return { kind: 'nothing' };
    }
    if (held !== 'spike') {
      say(state, m.askedOil
        ? 'The lid is warped hard. Fingers will not do; you need something of iron to lever it.'
        : 'A brass chest, green with salt, its lid warped shut. Best ask the keeper what is inside before you force it.');
      return { kind: 'blocked' };
    }
    state.chestOpen = true;
    take(state, 'oil');
    take(state, 'wick');
    give(state, 'spike');
    say(state, 'The spike bites under the lid and it comes up with a groan: a jar of whale oil, and a coil of cotton.', 'Found');
    return { kind: 'found', item: 'oil' };
  }

  if (hotspotId === 'pump') {
    if (has(state, 'oil')) {
      say(state, 'The pump handle swings loose. No oil left in it; the jar from the chest is all there is.');
    } else {
      say(state, 'An iron pump, dry as a bone. The keeper keeps the oil in the chest, not in the pump.');
    }
    return { kind: 'nothing' };
  }

  if (hotspotId === 'lamp') {
    if (state.lit) {
      say(state, 'Lit, and the reef is marked. The ferry is already turning in.');
      return { kind: 'nothing' };
    }
    if (held === 'oil') {
      if (state.oiled) {
        say(state, 'The font is already full of whale oil. The wick is what it wants next.');
        return { kind: 'blocked' };
      }
      state.oiled = true;
      give(state, 'oil');
      say(state, 'You pour the whale oil into the font. The wick is what it wants next.');
      return { kind: 'poured' };
    }
    if (held === 'wick') {
      if (state.wicked) {
        say(state, 'The cotton is already threaded through the burner. It wants oil, then a flame.');
        return { kind: 'blocked' };
      }
      state.wicked = true;
      give(state, 'wick');
      say(state, 'You thread the cotton wick through the burner, soaked and ready.');
      return { kind: 'poured' };
    }
    if (held === 'flint') {
      if (!state.oiled && !state.wicked) {
        say(state, 'The striker throws a spark into an empty font. Oil first, then a wick, then the fire.');
        return { kind: 'blocked' };
      }
      if (!state.oiled) {
        say(state, 'The wick is dry, the font empty. Pour the oil before you strike the spark.');
        return { kind: 'blocked' };
      }
      if (!state.wicked) {
        say(state, 'The oil is in, but there is no wick to carry it. Thread the cotton first.');
        return { kind: 'blocked' };
      }
      state.lit = true;
      state.ended = true;
      give(state, 'flint');
      say(state, 'The spark catches the cotton, the cotton takes the oil, and the harbour lamp of Pulau Sarang throws its light across the reef.', 'Lit');
      return { kind: 'lit' };
    }
    const statusBits = [];
    if (state.oiled) statusBits.push('the font is full');
    if (state.wicked) statusBits.push('the wick is laid');
    const litState = statusBits.length ? `${statusBits.join(' and ')}, but it wants a flame` : 'dry and unlit';
    say(state, `A lamp on an iron post, taller than a man, its glass black. It is ${litState}.`);
    return { kind: 'nothing' };
  }

  return { kind: 'nothing' };
}

/** Hand the flint over once he trusts you: called when the grandson has been spoken of. */
export function claimFlint(state) {
  if (state.memory.toldGrandson && !has(state, 'flint') && !state.lit) {
    take(state, 'flint');
    say(state, 'He presses the brass striker into your palm and closes your fingers over it.', 'Pak Hasan');
    return true;
  }
  return false;
}

/** What the panel's inventory strip holds: at most the four slots it has room for. */
export function inventory(state) {
  return state.bag.slice(0, SLOTS.length).map((id) => ({ id, ...ITEMS[id] }));
}

/** The cursor line: what the thing under the pointer would answer if you clicked it. */
export function cursorVerb(hotspotId, held) {
  if (!hotspotId) return null;
  if (held) return `Use the ${ITEMS[held].short} on ${labelOf(hotspotId)}`;
  switch (hotspotId) {
    case 'hasan': return 'Talk to Pak Hasan';
    case 'lamp': return 'Look at the harbour lamp';
    case 'chest': return 'Try the brass chest';
    case 'bucket': return 'Look under the bucket';
    case 'pump': return 'Try the oil pump';
    default: return 'Look';
  }
}

function labelOf(id) {
  switch (id) {
    case 'hasan': return 'Pak Hasan';
    case 'lamp': return 'the harbour lamp';
    case 'chest': return 'the brass chest';
    case 'bucket': return 'the bucket';
    case 'pump': return 'the pump';
    default: return 'it';
  }
}
