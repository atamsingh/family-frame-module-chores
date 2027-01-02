// The views: a tile with today's chores, and a full page to see what's coming and to change things. Colours and fonts
// come from the frame's theme.

const css = `
  :host { --ring: .15em solid var(--dim); }
  button, input { font: inherit; color: inherit; letter-spacing: inherit; }
  button { cursor: pointer; border: 0; background: none; padding: 0; text-align: inherit; touch-action: manipulation; }
  :focus-visible { outline: .17em solid var(--accent); outline-offset: -.1em; border-radius: .5em; }
  [hidden] { display: none !important; }
  svg { display: block; width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }

  /* One chore: a big button that ticks it, and who did it once it's done. */
  .row { display: flex; align-items: center; min-width: 0; min-height: 2.5em; }
  .tick { flex: 1; min-width: 0; align-self: stretch; display: flex; align-items: center; gap: .6em; }
  .box { flex: none; width: 1.5em; height: 1.5em; border: var(--ring); border-radius: 50%; display: grid; place-items: center; }
  .box svg { font-size: .95em; visibility: hidden; }
  .done .box { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  .done .box svg { visibility: visible; }
  .text { flex: 1; min-width: 0; line-height: 1.15; }
  .title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines, 2); overflow: hidden; overflow-wrap: anywhere; font-weight: 600; padding: .04em 0 .08em; }
  .done .title { color: var(--dim); font-weight: 400; text-decoration: line-through; text-decoration-thickness: .06em; }
  .note { display: block; font-size: .72em; line-height: 1.2; color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .late:not(.done) .note, .note.bad { color: var(--danger); font-weight: 600; }
  .note.bad { white-space: normal; }
  .by { flex: none; align-self: stretch; padding-left: .5em; display: grid; place-items: center; }
  .turn { flex: none; display: grid; }
  .nobody { width: 1.5em; height: 1.5em; border: .1em dashed var(--dim); border-radius: 50%; color: var(--dim); display: grid; place-items: center; line-height: 1; }

  /* The tile. How a list looks is further down, the same as in Groceries and Notes. */
  .head.cheer .title { color: var(--accent); }
  .tile .row { min-height: calc(var(--row) + var(--air)); box-sizing: border-box; }
  .tile .tick { gap: 0; }
  .tile .title { padding: 0; } .tile .row .title { font-weight: 500; }
  .tile .mark .box { width: 1.25em; height: 1.25em; } .tile .mark .box svg { font-size: .8em; }
  .tile .by { min-width: 1.7em; padding: 0; justify-items: end; } .tile .by > * { font-size: .833em; }
  .tile .note { font-size: .83em; white-space: nowrap; }
  .soon .words { font-weight: 400; } .soon .ff-face { font-size: .833em; } .tile .soon .ff-face > * { font-size: 1em; }
  .soon .whose { grid-auto-flow: column; gap: .15em; }
  .any { width: 1.25em; height: 1.25em; color: var(--dim); display: grid; place-items: center; }
  .any svg { font-size: 1.15em; stroke-width: 2; }
  .rest { color: var(--dim); }
  .tile.low .aside { grid-template-columns: 6em minmax(0, 1fr); } .low .aside .title { white-space: normal; }
  .say { height: 100%; display: grid; place-content: center; justify-items: center; text-align: center; gap: .5em; }
  .tile > .say { padding: .4em .6em; }
  .say b { font: 700 1.5em/1.15 var(--font-display); text-wrap: balance; }
  .say .number { font-size: 2.6em; line-height: 1; color: var(--accent); }
  .say .check { font-size: 2.2em; color: var(--accent); }
  .say p { margin: 0; text-wrap: balance; color: var(--dim); overflow-wrap: anywhere; }
  .say.small b:not(.number) { font-size: 1.05em; }
  .say.across b, .say.across .main { white-space: nowrap; }
  .say.across { grid-auto-flow: column; align-items: center; gap: .9em; }
  .say.tight { gap: .2em; padding: .1em .2em; }
  .say.tight p { line-height: 1.2; }
  .say.long { align-content: space-evenly; }
  .say.long .tally { font-size: 1.6em; }
  .tally { display: grid; gap: .5em; }
  .tally > * { display: flex; align-items: center; gap: .5em; font-weight: 600; }
  .main { background: var(--accent); color: var(--on-accent); font-weight: 600; }
  .say .main { min-height: 2.6em; padding: 0 1.1em; border-radius: .7em; }
  @media (pointer: coarse) { .say .main { min-height: max(2.6em, 32px); } }

  /* The page */
  .page { height: 100%; display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); container-type: inline-size; }
  .top { display: flex; align-items: center; gap: .8em; padding: .4em .9em; min-height: 3.33em; }
  .top h1 { margin: 0; font: 700 1.5em/1.1 var(--font-display); white-space: nowrap; }
  .top .problem { flex: 1; min-width: 0; line-height: 1.15; color: var(--danger); }
  .top button { white-space: nowrap; }
  .top button, .chip, .step button, .wide { min-height: 2.4em; padding: .3em 1em; border-radius: .7em; background: var(--field); }
  .top .main { background: var(--accent); }
  /* On a phone what went wrong gets a line of its own, and a long title two. */
  @container (max-width: 24em) {
    .top { flex-wrap: wrap; gap: .2em .6em; }
    .top h1 { flex: 1; min-width: 0; font-size: 1.3em; white-space: normal; }
    .top button { padding: .3em .8em; }
    .top .problem { order: 1; flex: 1 0 100%; } .top .problem:empty { display: none; }
  }
  .body { overflow: auto; overscroll-behavior: contain; container-type: inline-size; }
  .panels { display: grid; gap: 1.6em 2.4em; padding: .4em 1.2em 1.6em; align-content: start; }
  .panels > * { min-width: 0; }
  h2 { margin: 0 0 .3em; font: 700 1.2em/1.2 var(--font-display); }
  h2 small { font: 400 .72em var(--font); color: var(--dim); margin-left: .4em; }
  .page p { margin: .2em 0; color: var(--dim); }
  .today .row { font-size: 1.15em; border-bottom: 1px solid var(--line); padding: .15em 0; }
  .today .row:last-child { border: 0; }
  .today .title { -webkit-line-clamp: none; }

  /* What's coming: a line for each chore, with a face for each day */
  .plan { --day: 2.6em; display: grid; }
  .line { display: grid; grid-template-columns: minmax(0, 1fr) repeat(7, var(--day)); align-items: center; border-bottom: 1px solid var(--line); }
  .line:last-child { border: 0; }
  .line > * { grid-row: 1; }
  .names { border: 0; color: var(--dim); font-size: 1em; line-height: 1.15; text-align: center; }
  .names span { font-size: .8em; }
  .change { grid-column: 1; min-height: 2.9em; padding: .25em .5em .25em 0; line-height: 1.15; display: flex; flex-direction: column; justify-content: center; }
  .change b { overflow-wrap: anywhere; font-weight: 600; }
  .change small { font-size: .8em; color: var(--dim); }
  .cell { min-height: 2.6em; display: grid; place-items: center; position: relative; min-width: 0; }
  .cell .dot { width: .8em; height: .8em; border-radius: 50%; border: .13em solid var(--dim); }
  .cell .ok { width: 1.5em; height: 1.5em; border-radius: 50%; background: var(--accent); color: var(--on-accent); display: grid; place-items: center; }
  .span { display: flex; justify-content: center; align-items: center; gap: .4em; min-height: 2em; margin: 0 .15em; border-radius: 1em; background: var(--field); overflow: hidden; white-space: nowrap; }
  .span small, .later small { font-size: .8em; color: var(--dim); }
  .later { grid-column: 2 / -1; display: flex; justify-content: center; align-items: center; gap: .4em; }
  @container (max-width: 34em) {
    .plan { --day: 1fr; }
    .line { grid-template-columns: repeat(7, minmax(0, 1fr)); padding-bottom: .2em; }
    .line > * { grid-row: 2; }
    .line .change { grid-column: 1 / -1; grid-row: 1; }
    .later { grid-column: 1 / -1; justify-content: start; padding-bottom: .4em; }
  }

  /* Who did what */
  .day { display: grid; grid-template-columns: 6.4em minmax(0, 1fr); gap: .4em; padding: .3em 0; align-items: start; }
  .day > span { color: var(--dim); line-height: 2.2em; font-size: .95em; }
  .did { display: flex; flex-wrap: wrap; gap: .35em; }
  .did .chip { display: flex; align-items: center; gap: .45em; padding: .25em .8em .25em .35em; min-height: 2.2em; max-width: 100%; border-radius: 1.1em; line-height: 1.15; overflow-wrap: anywhere; }
  .did .chip .plain { width: .1em; }
  .did .chip .nobody { font-size: .9em; }
  .fix { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: .35em; align-items: center; }
  .fix .chip { padding: .25em .8em; }
  .on { background: var(--accent) !important; color: var(--on-accent); }

  /* Adding and changing */
  .edit { gap: 1.5em 2.4em; }
  .edit input { width: 100%; border: .12em solid var(--line); border-radius: .5em; background: var(--field); padding: .45em .6em; min-width: 0; }
  .edit input::placeholder { color: var(--dim); opacity: 1; }
  .edit .title-in { font-size: 1.35em; font-weight: 600; }
  .edit input[type=date] { width: auto; min-height: 2.4em; padding: .2em .6em; }
  .chips { display: flex; flex-wrap: wrap; gap: .45em; align-items: center; }
  .chips + .chips, .title-in + .chips { margin-top: .6em; }
  .chip { line-height: 1.15; }
  .person { display: grid; justify-items: center; gap: .25em; padding: .5em .3em; width: 4.4em; position: relative; border: .15em solid transparent; border-radius: .7em; }
  .person .big { font-size: 1.5em; }
  .person span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .9em; line-height: 1.3; }
  .person.picked { border-color: var(--accent); background: var(--field); }
  .person .order { position: absolute; top: .2em; right: .35em; min-width: 1.45em; height: 1.45em; border-radius: 1em; font-size: .85em; font-weight: 700; line-height: 1.45em; text-align: center; background: var(--accent); color: var(--on-accent); }
  .step { display: inline-flex; align-items: center; gap: .7em; }
  .step button { width: 2.4em; padding: 0; text-align: center; font-size: 1.1em; }
  .seven { display: grid; grid-template-columns: repeat(7, minmax(0, 2.7em)); gap: .3em; margin-top: .6em; }
  .seven .chip { padding: 0; text-align: center; }
  .seven + .chips { margin-top: .6em; }
  .next { list-style: none; margin: .4em 0 0; padding: 0; display: grid; gap: .3em; }
  .next li { display: flex; align-items: center; gap: .5em; min-height: 1.6em; }
  .remove { color: var(--danger); }
  @container (max-width: 57.9em) { .day { display: block; } .day > span { line-height: 1.7em; } }
  @container (min-width: 36em) {
    .panels { grid-template-columns: 1fr 1fr; }
    .home .plan-panel { grid-column: 1 / -1; grid-row: 2; }
    .home .log { grid-column: 2; grid-row: 1; }
  }
  @container (min-width: 58em) {
    .home { grid-template-columns: minmax(0, 5fr) minmax(0, 8fr); grid-template-rows: auto 1fr; }
    .home .today { grid-row: 1 / 3; } .home .plan-panel { grid-column: 2; grid-row: 1; } .home .log { grid-column: 2; grid-row: 2; }
  }
  @media (pointer: coarse) {
    .page { font-size: max(1em, 16px); }
    .page button, .page input { min-height: 44px; }
    .page .names span { font-size: 13px; }
    .step button { min-width: 44px; }
  }
`;

const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ANYONE = '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.4"/><path d="M2.8 19.5c.4-4 2.8-6 6.2-6s5.8 2 6.2 6M15.6 4.9a3.4 3.4 0 0 1 0 6.2M17.6 13.9c2.1.8 3.3 2.7 3.6 5.6"/></svg>';
const CHEERS = ["All done. Nice work!", "All done. Thank you!", "That's everything. Well done!", "All done. High five!", "All done. Go and play!"];
const IDEAS = [["Dishes", "daily"], ["Make the bed", "daily"], ["Take out the bins", "weekdays"], ["Feed the pet", "daily"], ["Water the plants", "days"], ["Vacuum", "week"], ["Laundry", "week"], ["Clean the bathroom", "week"]];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TWICE = 800; // a second tap this soon is the same tap, or meant what was there a moment ago
const SETTLE = 5000; // after a tap, nothing moves for this long
const GONE = 10_000; // how long a problem is shown
const FORGET = 600_000; // how long a half-made chore is kept

/** An element with a class, some text and what's in it. Text only ever goes in as text. */
function make(tag, cls, ...inside) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (tag === "button") e.type = "button";
  e.append(...inside.filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
function button(cls, does, ...inside) {
  const e = make("button", cls, ...inside);
  e.onclick = does;
  return e;
}
function drawing(svg) {
  const e = document.createElement("template");
  e.innerHTML = svg;
  return e.content.firstChild;
}
const check = () => drawing(CHECK);

// Days are text like "2027-01-12", and stay clear of the screen's own time zone.
const DAY = 86_400_000;
const utc = (day) => Date.parse(`${day}T00:00:00Z`);
const plus = (day, n) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10);
const between = (a, b) => Math.round((utc(b) - utc(a)) / DAY);
const weekdayOf = (day) => (new Date(utc(day)).getUTCDay() + 6) % 7;
const lang = /^en\b/.test(navigator.language) ? navigator.language : "en";
const says = (day, options) => new Date(utc(day)).toLocaleDateString(lang, { timeZone: "UTC", ...options });
const LONG = { weekday: "long" }, SHORT = { weekday: "short", day: "numeric", month: "short" };
const days = (n) => `${n} ${n === 1 ? "day" : "days"}`;
/** "today", "Friday" or "Sat 30 Jan", whichever is clear. */
const when = (day, today) => {
  const n = between(today, day);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n > 1 && n < 7 ? says(day, LONG) : says(day, SHORT);
};

// ---- What's coming

/** The coming days with chores. A server half from before 1.4 says it only for a day with nothing on it, and before 1.2 only what the very next chore is. */
export const comingUp = (state) => state.coming ?? (state.next && !state.rows?.length ? [{ day: state.next.day, chores: [{ title: state.next.title, turn: state.next.turn }] }] : []);
/** A day as a heading: "Tomorrow", "Thursday" or "Sat 30 Jan". */
export const heading = (day, today) => when(day, today).replace(/^./, (c) => c.toUpperCase());
/** "any day until Sunday", with the date when that's more than a week after the day it's under. */
export const until = (last, day) => (last ? `any day until ${between(day, last) < 7 ? says(last, LONG) : says(last, SHORT)}` : "");
/** Chores by whose turn it is, in the family's order, with anyone's last. */
export function byPerson(chores, people) {
  const known = people.map((p) => p.id);
  return [...known, null].map((who) => ({ who, chores: chores.filter((c) => (known.includes(c.turn) ? c.turn : null) === who) })).filter((g) => g.chores.length);
}
/**
 * What's coming as groups with a heading: the days, and then what comes nearly every day, once, under how often that is. `more` is how
 * many there are that the server half left out.
 */
export function groupsOf(soon, today, people) {
  const inOrder = (chores) => byPerson(chores, people).flatMap((g) => g.chores);
  const days = soon.map(({ day, chores, more = 0 }) => ({ name: heading(day, today), day, chores: inOrder(chores.filter((c) => !c.often && !c.again)), more }));
  const often = Map.groupBy(soon.flatMap((d) => d.chores.filter((c) => c.often)), (c) => c.often.how);
  return [...days.filter((d) => d.chores.length || d.more), ...[...often].map(([name, chores]) => ({ name, often: true, chores: inOrder(chores), more: 0 }))];
}
/**
 * The first `n` chores of those groups, or null when that would stop in the middle of a day that isn't the first: a day is there whole
 * or not at all. In the first one the last row says how many more there are, so it's never "and 1 more" where that one would fit.
 */
export function firstOf(groups, n) {
  const shown = [];
  for (const [i, g] of groups.entries()) {
    if (n >= g.chores.length) shown.push(g);
    else if (!i && n > 0) return n > g.chores.length - 2 + !!g.more ? null : [{ ...g, chores: g.chores.slice(0, n), more: g.more + g.chores.length - n }];
    else return n ? null : shown;
    n -= g.chores.length;
  }
  return shown;
}

// ---- How a list fits its tile ------------------------------------------------------------------------------------------
// The same in Chores, Groceries and Notes, so that they look like a family next to each other: change it in all three.
// The letters are as small as is easy to read from a few metres, and a list takes the columns it needs to be there whole.
// Only when there's nothing more to tell do they grow.

/** The sizes of letters, in em. An em is 0.3 of a cell. */
export const STEPS = [3.2, 2.5, 2, 1.6, 1.3, 1.15, 1, 0.9, 0.75];
/** The largest letters for so many things. Long lists stay calm. */
export const largest = (count) => (count < 2 ? 3.2 : count < 4 ? 2 : count < 7 ? 1.6 : 1.3);
/** What's in the tile, in em: the room around it, the heading, the space between columns, and a group's heading and small words next to the letters. */
const PAD = { x: 0.7, y: 0.36 }, GAP = 1.2, HEAD = 0.86, SMALL = 0.83, LINE = 1.2;

let ruler;
const widths = new Map(); // forgotten when a font arrives
/** How wide each word is, in em, in the letters of `style`. */
function wordsOf(text, { fontFamily, letterSpacing = "0", fontSize = "1" }, weight) {
  const key = [weight, fontFamily, letterSpacing, fontSize, text].join("\n");
  if (widths.has(key)) return widths.get(key);
  ruler ??= document.createElement("canvas").getContext("2d");
  ruler.font = `${weight} 100px ${fontFamily}`;
  const apart = (parseFloat(letterSpacing) || 0) / parseFloat(fontSize);
  const wide = (word) => ruler.measureText(word).width / 100 + word.length * apart;
  const words = { space: wide(" "), words: text.split(/\s+/).map((word) => ({ wide: wide(word), long: word.length > 17 })) };
  if (widths.size > 2000) widths.clear();
  widths.set(key, words);
  return words;
}

/** How wide words are on one line, in em. */
const wideOf = ({ words, space }) => words.reduce((x, w, i) => x + w.wide + (i ? space : 0), 0);

/** How many lines words take in a width, and whether an ordinary one had to be broken in two. */
export function linesOf({ words, space }, width) {
  let lines = 1, x = 0, broken = false;
  for (const { wide, long } of words) {
    if (x && x + space + wide > width) { lines++; x = 0; }
    if (wide > width) {
      const more = Math.ceil(wide / width) - 1;
      lines += more;
      x = wide - more * width;
      broken ||= !long;
    } else x += (x && space) + wide;
  }
  return { lines, broken };
}

/** Puts blocks under each other, in `count` columns at most. A heading stays with what's under it, and with `keep` a short group stays whole. */
function fill(blocks, height, count, keep) {
  const cols = [[]];
  let y = 0;
  for (const [i, b] of blocks.entries()) {
    let ahead = 0;
    if (b.head) {
      const end = blocks.findIndex((x, j) => j > i && x.head), group = blocks.slice(i + 1, end < 0 ? undefined : end).map((x) => x.high);
      const all = group.reduce((x, y) => x + y, 0);
      ahead = keep && group.length < 7 && b.high + all <= height ? all : group[0] ?? 0;
    }
    if (cols.at(-1).length && y + b.lead + b.high + ahead > height) {
      if (cols.length === count) return null;
      cols.push([]);
      y = 0;
    }
    y += b.high + (cols.at(-1).length ? b.lead : 0);
    if (y + (b.head ? ahead : 0) > height) return null;
    cols.at(-1).push(b);
  }
  return cols;
}
const highOf = (col) => col.reduce((y, b, i) => y + b.high + (i ? b.lead : 0), 0);

/**
 * One way to lay blocks out, or null when they don't fit. A block is words with `side`, the room next to them, and `small`, how wide the
 * line of small words under them is, if there is one. Columns are equally wide, or as wide as what's in them. `cut` is after how many lines
 * words stop, and `most` is how many they may have before this isn't the way.
 */
function way(blocks, { width, height, letters, least }, { count, even, keep, most = Infinity, cut = Infinity }) {
  const gap = GAP * letters, each = (width - gap * (count - 1)) / count;
  const rows = [];
  let broken = false, short = false, long = false;
  const sized = blocks.map((b) => {
    const size = letters * (b.head ? HEAD : 1);
    const found = even ? linesOf(b, each / size - b.side - 0.05) : { lines: 1 }, lines = Math.min(found.lines, cut);
    if (!b.head) rows.push(lines);
    broken ||= found.broken;
    short ||= found.lines > cut;
    long ||= found.lines > (b.head ? Math.max(most, 2) : most);
    const high = b.head ? size * (lines * 1.25 + 0.15) : Math.max(b.flat ? 0 : least, size * (lines * LINE + (b.small ? SMALL * LINE : 0) + 0.3));
    return { ...b, high, lead: b.head ? size * 0.5 : 0, size };
  });
  let cols = !long && fill(sized, height, count, keep);
  if (!cols) return null;
  // As high as each other, rather than one full and the next nearly empty.
  for (let [low, high] = [0, height]; high - low > 1;) {
    const half = (low + high) / 2, found = fill(sized, half, count, keep);
    if (found) [cols, high] = [found, half];
    else low = half;
  }
  let wide = cols.map(() => each);
  if (!even) {
    const natural = (b) => b.size * (b.side + 0.1 + Math.max(wideOf(b), (b.small || 0) * SMALL));
    wide = cols.map((col) => Math.max(...col.map(natural)));
    const left = width - gap * (cols.length - 1) - wide.reduce((a, b) => a + b, 0);
    if (left < 0) return null;
    wide = wide.map((w) => w + left / cols.length);
  }
  return { cols, widths: wide, lines: rows, broken, cut: short, stop: short ? cut : 0, letters, high: Math.max(...cols.map(highOf)), air: airOf(cols, height) };
}
/** What's left over goes between the rows, but not so much that they stop being a list. */
const airOf = (cols, height) => Math.max(0, Math.min(...cols.map((col) => { const rows = col.filter((b) => !b.head); return Math.min((height - highOf(col)) / rows.length, rows[0].high * 0.8); })));

/**
 * The best way to lay out a list in a room, which has a `width`, `height`, its `letters` and the `least` height of a row. `variants` are
 * what a row can have, best first: each gives the blocks for its first `n` rows, or null when it can't stop there. It looks for one where
 * everything's there and whole, in `whole` lines at most, then with long words cut short, and then for the one that shows the most.
 */
export function arrange({ total, variants, whole = [1, 2, 3], cut = [3, 2], columns = 1, narrow = 6.2, sparse = variants.slice(-1) }, room) {
  const gap = GAP * room.letters, most = Math.max(1, Math.min(6, total, Math.floor((room.width + gap) / (room.letters * narrow + gap))));
  const counts = Array.from({ length: most }, (_, i) => i + 1).sort((a, b) => (a < columns) - (b < columns) || (a < columns ? b - a : a - b));
  const ways = (one) => counts.flatMap((count) => (one && count > 1 ? [{ count, even: true }, { count, even: false }] : [{ count, even: true }]));
  const found = (blocks, v, how) => {
    for (const keep of blocks.some((b) => b.head) ? [true, false] : [false]) {
      const layout = way(blocks, room, { ...how, keep });
      if (layout && !(layout.broken && how.count > 1)) return { ...layout, way: v, variant: variants.indexOf(v), shown: total, total, whole: !layout.cut };
    }
  };
  for (const strict of [true, false]) for (const lines of whole) for (const v of variants) {
    const blocks = v(total);
    if (blocks) for (const how of ways(lines === 1)) {
      const layout = found(blocks, v, { ...how, most: lines });
      if (layout && !(strict && layout.broken)) return layout;
    }
  }
  for (const lines of cut) for (const v of variants) {
    const blocks = v(total);
    if (blocks) for (const how of ways(false)) { const layout = found(blocks, v, { ...how, cut: lines }); if (layout) return layout; }
  }
  let best = null;
  // Each on one line is easier to read, so more lines only when that shows a good deal more.
  for (const lines of [1, ...cut.slice(-2)]) for (const v of sparse) for (const how of ways(lines === 1)) {
    for (let n = Math.min(total - 1, Math.floor(room.height / (room.letters * 1.4) + 1) * how.count); n > (best?.shown ?? 0) * (lines > 1 && best?.one ? 1.3 : 1); n--) {
      const blocks = v(n), layout = blocks && found(blocks, v, { ...how, ...(lines === 1 ? { most: 1 } : { cut: lines }) });
      if (layout) { best = { ...layout, shown: n, whole: false, one: lines === 1 }; break; }
    }
  }
  return best;
}

/** Whether a layout has all that another has: as many rows, as much about each, and still on one line what was on one. One thing by itself may take three. */
export const asGood = (a, b) => !!a && a.shown >= b.shown && a.variant <= b.variant && a.whole >= b.whole && !(a.broken && !b.broken) && a.lines.every((n, i) => n <= (b.lines[i] > 1 || a.total < 2 ? Math.max(3, b.lines[i] + 1) : 1));
/** The layout with the largest letters that still has everything small ones have. `look` gives the one for a size. */
export function grow(look, most) {
  const small = STEPS.at(-1), least = look(small);
  if (least?.whole) for (const step of STEPS) if (step <= most) { const layout = look(step); if (asGood(layout, least)) return { ...layout, step }; }
  return least && { ...least, step: small };
}
/**
 * The layout for someone who wants letters `text` as large, 1 being the usual size. `look` gives one with everything that much larger. Smaller is
 * exactly as asked, and what comes free is for more rows. Larger shows fewer rows first, down to a third, and then stops growing.
 */
export function zoomed(text, usual, look) {
  let percent = Math.round(text * 100);
  if (percent === 100 || !usual) return usual;
  for (; percent > 100; percent -= 5) {
    const layout = look(percent / 100);
    if (layout && layout.shown >= Math.max(Math.min(usual.shown, 2), usual.shown / 3) && !(layout.broken && !usual.broken) && !(layout.cut && !usual.cut)) return layout;
  }
  return percent === 100 ? usual : look(percent / 100) ?? usual;
}

/** The size of everything in a tile, in pixels, with letters `zoom` as large as usual. */
export function measure({ cols, rows, cell }, box, zoom = 1, finger = matchMedia("(pointer: coarse)").matches) {
  const em = 0.3 * cell * zoom, low = rows < 3, high = Math.min(cols, rows);
  const row = Math.max(0.49 * cell * Math.min(1, zoom), finger ? 32 : 0), small = finger ? Math.max(13, Math.min(cell > 75 ? 13 : 15, 0.25 * cell)) : 0, title = Math.max(em * (high < 6 ? 0.95 : 1.15), small), head = Math.max(row, title * 1.25);
  const pad = { x: em * PAD.x * Math.min(1, cols / 5), y: em * PAD.y };
  const width = (box.clientWidth || (cols - 0.14) * cell) - 2 * pad.x, height = (box.clientHeight || (rows - 0.14) * cell) - 2 * pad.y;
  return {
    em, row, low, head, pad,
    /** For the styles below. */
    vars: { "--em": `${em}px`, "--row": `${row}px`, "--title": `${title}px`, "--least": `${small * 0.85}px`, "--head": `${head}px`, "--x": `${pad.x}px`, "--y": `${pad.y}px` },
    /** On a phone the smallest letters stay readable. */
    letters: (step) => Math.max(step * em, small),
    width, height, /** Under the heading. */ body: height - head - 0.1 * em,
  };
}
/** The columns of a layout, as an element. `draw` gives the one for a block. */
function columnsOf({ cols, widths, letters, air, stop, total }, draw, tag = "div") {
  const list = document.createElement("div");
  list.className = total < 4 ? "columns few" : "columns";
  list.style.fontSize = `${letters}px`;
  list.style.gridTemplateColumns = widths.map((w) => `${Math.floor(w)}px`).join(" ");
  list.style.setProperty("--air", `${air}px`);
  list.style.setProperty("--lines", stop || 99);
  for (const col of cols) {
    const e = document.createElement(tag);
    e.className = "col";
    e.append(...col.map(draw));
    list.append(e);
  }
  return list;
}
const over = (e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1;
/** Whether a heading ends in dots: less than a pixel too wide is enough for that. */
const dotted = (e) => {
  const range = document.createRange();
  range.selectNodeContents(e);
  return range.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.02;
};
/** How that looks. What `way` counts with is what it is here. */
const TILE = `
  .tile { font-size: var(--em); height: 100%; box-sizing: border-box; overflow: hidden; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); cursor: pointer; }
  .tile.beside { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .tile.below { grid-template-rows: auto minmax(0, 1fr); }
  .part { min-width: 0; min-height: 0; box-sizing: border-box; padding: var(--y) var(--x); display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); overflow: hidden; }
  .extra { background: color-mix(in srgb, var(--field) 55%, transparent); } .beside .extra { box-shadow: inset 1px 0 var(--line); } .below .extra { box-shadow: inset 0 1px var(--line); }
  .head { height: var(--head); margin-bottom: .1em; min-width: 0; display: flex; align-items: center; gap: .5em; white-space: nowrap; }
  .head .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; text-align: left; font: 700 var(--title)/1.25 var(--font-display); }
  .head .count, .head .more { flex: none; font-size: max(.72em, var(--title) * .68, var(--least)); color: var(--dim); } .head .more, .head .right { margin-left: auto; }
  .columns { display: grid; column-gap: 1.2em; align-items: start; align-content: start; min-width: 0; min-height: 0; overflow: hidden; }
  .part:only-of-type .few { align-content: center; }
  .col { min-width: 0; }
  .item { display: flex; align-items: center; box-sizing: border-box; width: 100%; min-height: calc(var(--row) + var(--air)); }
  .text { padding: calc(.15em + var(--air) / 2) 0; }
  .item.flat { min-height: 0; }
  .group { margin: .5em 0 0; padding-bottom: .15em; font: 700 .86em/1.25 var(--font); color: var(--accent); overflow-wrap: anywhere; } .col > .group:first-child { margin-top: 0; }
  .text { flex: 1; min-width: 0; }
  .words { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines); overflow: hidden; overflow-wrap: anywhere; line-height: 1.2; font-weight: 500; }
  .small { display: block; font-size: .83em; line-height: 1.2; color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mark { flex: none; width: 1.25em; margin-right: .5em; display: grid; place-items: center; }
  .whose { flex: none; margin-left: .45em; display: grid; } .mark .ff-face, .whose .ff-face { font-size: .833em; } .tile .ff-face > * { font-size: .95em; }
  .tile.low .part { grid-template: minmax(0, 1fr) / minmax(0, 1fr) auto; column-gap: .5em; align-items: center; }
  .low .side { display: grid; justify-items: center; gap: .2em; color: var(--dim); font-size: max(.6em, var(--least)); line-height: 1.15; text-align: center; width: min-content; }
`;
// ---- Until here it's the same in all three -----------------------------------------------------------------------------

/** The chore someone is making or changing. Outside mount, because a view is drawn again when its size changes. */
let draft = null;
/** What the tile asked for when it opened the page, so it's only done once. */
let answered = null;

export function mount(el, frame) {
  const full = frame.view === "page";
  const root = make("div", full ? "page" : "tile");
  el.innerHTML = `<style>${css}${full ? "" : TILE}</style>`;
  el.append(root);

  let state = null, sent = []; // today's chores in the order they were sent
  let gone = false;
  const face = (person) => (person ? frame.face(person) : null);
  // In a family of one, every face would be the same.
  const faces = () => frame.example || frame.people().length > 1;
  const nameOf = (id) => id?.name ?? frame.people().find((p) => p.id === id)?.name;

  // ---- Loading. Answers can come in another order than they were asked for, so an old one never replaces a newer one.
  let asked = 0, shown = 0, reloadAt = Infinity, older = false;
  async function load() {
    if (frame.example) return;
    const mine = ++asked;
    const next = await frame.call(full ? `state?page=${older ? "all" : "week"}` : "state");
    if (mine < shown || gone) return;
    shown = mine;
    reloadAt = Date.now() + next.reload;
    // Ticked on another screen just as someone taps it here: that tap means "done" too, not "undo".
    const before = new Map(state?.rows.map((r) => [keyOf(r), isDone(r)]));
    state = next;
    sent = next.rows;
    for (const r of state.rows) if (before.has(keyOf(r)) && before.get(keyOf(r)) !== isDone(r)) tapped.set(keyOf(r), Date.now());
    paint();
  }
  const reload = () => load().catch((e) => console.error("chores:", e));

  // ---- Drawing. Not while a finger is down, or its tap would land on something that's gone.
  let pressed = false, waiting = false;
  function paint() {
    if (!state || gone) return;
    if (pressed) return void (waiting = true);
    const focused = el.getRootNode().activeElement?.dataset?.key;
    if (full) paintPage();
    else paintTile();
    if (focused) root.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  }
  const release = () => {
    if (!pressed) return;
    pressed = false;
    // After the click that belongs to it.
    if (waiting) setTimeout(() => { waiting = false; paint(); });
  };
  root.addEventListener("pointerdown", () => { pressed = true; });
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);

  // ---- Ticking
  const want = new Map(); // what was tapped here and isn't saved yet
  const tapped = new Map(); // when each was last tapped
  const noted = new Map(); // what each said when it was tapped
  const problems = new Map(); // what went wrong, by chore
  const keyOf = (row) => `${row.chore} ${row.due}`;
  const isDone = (row) => want.get(keyOf(row)) ?? row.done;
  let line = Promise.resolve(), stillUntil = 0, stillTimer;

  function problem(key, text) {
    problems.set(key, text);
    paint();
    setTimeout(() => { if (problems.get(key) === text) { problems.delete(key); paint(); } }, GONE);
  }
  function tap(row) {
    const key = keyOf(row), time = Date.now();
    if (time - (tapped.get(key) ?? 0) < TWICE) return;
    tapped.set(key, time);
    stillUntil = time + SETTLE;
    noted.set(key, noteOf(row));
    clearTimeout(stillTimer);
    stillTimer = setTimeout(paint, SETTLE + 50);
    set(row, !isDone(row));
  }
  function set(row, done) {
    const key = keyOf(row);
    want.set(key, done);
    problems.delete(row.chore);
    paint();
    if (frame.example) return;
    // One after the other, so a tick and its undo arrive in order.
    line = line.then(async () => {
      let answer;
      try {
        answer = await frame.call("tick", { chore: row.chore, due: row.due, done });
        Object.assign(row, { done, by: done ? row.by : null, tick: answer.tick });
        for (const r of [...(state?.rows ?? []), ...(state?.week ?? []).flatMap((c) => c.ahead.map((a) => Object.assign(a, { chore: c.id })))]) if (keyOf(r) === key) r.done = done;
      } catch (e) {
        problem(row.chore, e.message);
      }
      if (want.get(key) === done) want.delete(key);
      shown = ++asked; // anything asked before this knows less
      paint();
      reload();
      // It's saved. Now it's fine to ask who it was, and fine if nobody says. Not when another screen was first.
      if (answer?.fresh) credit(answer.tick, () => frame.who());
    });
  }
  async function credit(tick, ask) {
    try {
      const who = await ask();
      if (who === undefined || (who === null && ask.optional !== true)) return;
      await frame.call("by", { tick, by: who?.id ?? who });
      reload();
    } catch (e) {
      console.error("chores:", e);
    }
  }
  /** A wrong face, or none: choose another. Null is an answer here, "nobody". */
  const correct = (tick) => credit(tick, Object.assign(() => frame.pick("Who did it?"), { optional: true }));

  const noteOf = (row) => (row.late ? `${days(row.late)} late` : row.waits ? `any day until ${says(row.last, LONG)}` : "");
  /** One of today's chores. With little room, `narrow`, there's one circle: a face to do, and a tick when it's done. */
  function drawRow(row, narrow) {
    const done = isDone(row), wrong = problems.get(row.chore);
    // Once it's done, how late it was doesn't matter. It stays for a moment, so nothing jumps under a finger.
    const note = wrong ?? (!done ? noteOf(row) : Date.now() < stillUntil ? noted.get(keyOf(row)) : "");
    const turn = !done && faces() && face(row.turn);
    const circle = make("span", "box", check());
    const e = make("div", `row${done ? " done" : ""}${row.late ? " late" : ""}`);
    const tick = button("tick", () => tap(row),
      full ? circle : make("span", "mark", narrow && turn ? turn : circle),
      make("span", "text", make("span", full ? "title" : "title words", row.title), note && make("span", wrong ? "note bad" : "note", note)),
      !narrow && turn && (full ? turn : make("span", "whose", turn)));
    tick.setAttribute("aria-pressed", done);
    tick.setAttribute("aria-label", [row.title, note, !done && faces() && nameOf(row.turn) && `${nameOf(row.turn)}'s turn`].filter(Boolean).join(", "));
    tick.dataset.key = `tick ${keyOf(row)}`;
    e.append(tick);
    if (done && !narrow && faces()) {
      const by = button("by", () => row.tick && correct(row.tick), face(row.by) ?? make("span", "nobody", "?"));
      by.setAttribute("aria-label", nameOf(row.by) ? `Done by ${nameOf(row.by)}. Change who` : "Who did it?");
      by.dataset.key = `by ${keyOf(row)}`;
      e.append(by);
    }
    return e;
  }

  const must = () => state.rows.filter((r) => !r.waits);
  const left = () => must().filter((r) => !isDone(r)).length;
  const cheer = () => CHEERS[between("2024-01-01", state.today) % CHEERS.length];
  /** What to say about today, in a few words. */
  const headline = () => (!must().length ? "Nothing due today" : left() ? null : cheer());
  function drawNext() {
    const n = state.next;
    return n && make("p", "", `Next: ${n.title}, ${when(n.day, state.today)}`, faces() && face(n.turn));
  }

  // ---- The tile
  const low = frame.rows < 3 && frame.cols > 3, small = !low && (frame.cols < 3 || frame.rows < 3), narrow = frame.cols < 6;
  /** How large someone wants the letters. */
  const text = frame.text ?? 1;
  let fitted = null;

  const faceOf = (id) => face(id) ?? make("span", "any", drawing(ANYONE));
  const chores = (n) => `${n} ${n === 1 ? "chore" : "chores"}`;

  /** A few words, as large as the tile has room for, next to each other or below each other. */
  function say(...inside) {
    const box = make("div", "say", ...inside), wide = frame.rows <= 3 && frame.cols > frame.rows, long = frame.rows > frame.cols * 2.6;
    root.className = "tile";
    root.replaceChildren(box);
    const p = box.querySelector("p"), tally = box.querySelector(".tally"), all = inside.flat().filter(Boolean);
    const brief = p?.textContent.includes(",") ? make("p", "", p.textContent.split(",")[0]) : p;
    /** On a phone the letters can't get as small as the tile: then the first words matter most, so with each `less` there are fewer. */
    const show = ({ size, across, less }) => {
      box.replaceChildren(...all.filter((e) => !(less > 0 && e === tally) && !(less > 3 && e === p)).map((e) => (less > 2 && e === p ? brief : e)));
      box.className = `say${narrow ? " small" : ""}${across ? " across" : ""}${long ? " long" : ""}${less > 1 ? " tight" : ""}`;
      box.style.fontSize = `${size}px`;
    };
    const em = 0.3 * frame.cell, finger = matchMedia("(pointer: coarse)").matches, least = finger ? Math.max(em * 0.8, 13) : em * 0.8;
    const words = () => [...box.querySelectorAll("b, p, button")].every((e) => e.scrollWidth <= e.clientWidth + 1);
    const find = (scales, by) => {
      for (let less = 0; less < 5; less++) for (const scale of scales) for (const across of wide ? [true, false] : [false]) {
        const found = { scale, size: Math.max(scale * em * by, Math.min(least, scale * em)), across, less, shown: 1 };
        show(found);
        if (!over(box) && words()) return found;
      }
      return null;
    };
    const usual = find([3.6, 3.2, 2.8, 2.4, 2, 1.8, 1.6, 1.45, 1.3, 1.15, 1, 0.9, 0.8], 1) ?? { size: least, across: false, less: 4 };
    // Larger letters can do without the faces.
    show(zoomed(text, usual, (by) => { const found = usual.scale && find([usual.scale], by); return found && found.less <= Math.max(usual.less, 1) ? found : null; }));
  }
  /** How many chores each person has, for a tile that's too narrow for their names. */
  const tally = (groups) => frame.rows > 3 && groups.length > 1 && make("div", "tally", ...groups.map((g) => make("div", "", faceOf(g.who), String(g.chores.length))));
  function paintTile() {
    if (!state.chores) {
      if (small && frame.rows < 4) return say(make("b", "", "Add a chore"));
      return say(make("b", "", "No chores yet"), (!narrow || (!small && frame.rows > 5)) && !low && make("p", "", "Who does what, and when? Start with one."), button("main", (e) => { e.stopPropagation(); frame.openFull({ add: true }); }, small ? "Add one" : "Add a chore"));
    }
    if (!state.rows.length) return paintSoon();
    if (small) {
      const n = left(), late = must().some((r) => r.late && !isDone(r));
      // With one chore, a tall tile can say which.
      if (!(state.rows.length === 1 && frame.rows > 3 && paintList())) say(n ? make("b", "number", String(n)) : make("span", "check", check()), make("p", "", n ? (late ? "to do, some late" : "to do") : must().length ? "All done" : "Nothing today"), n > 1 && faces() && tally(byPerson(must().filter((r) => !isDone(r)), frame.people())));
      return;
    }
    if (frame.rows < 4 && state.rows.every(isDone) && Date.now() > stillUntil) return say(make("span", "check", check()), make("b", "", low && frame.cols > 5 ? cheer() : "All done!"));
    paintList();
  }

  /** The words of a block, for `arrange`. */
  const words = (title, weight) => wordsOf(title, getComputedStyle(root), weight);
  /** Today's chores as blocks. With too many, what's done makes room first, and then what can wait. */
  function todayBlocks() {
    const order = [...state.rows].sort((a, b) => isDone(a) - isDone(b)).map(keyOf);
    const of = (compact) => (n) => {
      const some = new Set(order.slice(0, n)), side = 1.75 + (compact || !faces() ? 0 : 1.7);
      return state.rows.filter((r) => some.has(keyOf(r))).map((row) => ({ ...words(row.title, 500), side, lead: 0, small: !isDone(row) && noteOf(row) ? wideOf(words(noteOf(row), 600)) : 0, row, compact }));
    };
    return { total: state.rows.length, variants: faces() ? [of(false), of(true)] : [of(false)] };
  }
  /** What's coming as blocks: a heading for each day, and under it a line for each chore. */
  function soonBlocks() {
    const all = groupsOf(comingUp(state), state.today, faces() ? frame.people() : []), total = all.reduce((n, g) => n + g.chores.length, 0);
    const blocks = (n) => firstOf(all, n)?.flatMap((g) => [
      { ...words(g.name, 700), head: true, side: 0, text: g.name },
      ...g.chores.map((chore) => {
        const others = faces() && g.often ? (chore.often.turns ?? []).filter((id) => id !== chore.turn && nameOf(id)).slice(0, 4) : [];
        return { ...words(chore.title, 400), side: (faces() ? 1.75 : 0) + (others.length && 0.45 + others.length * 1.4), flat: true, small: chore.last ? wideOf(words(until(chore.last, g.day), 400)) : 0, chore, day: g.day, others };
      }),
      ...(g.more ? [{ ...words(`and ${g.more} more`, 400), side: 0, flat: true, text: `and ${g.more} more` }] : []),
    ]) ?? null;
    return { total, variants: [blocks], narrow: 10, days: all.filter((g) => !g.often).length };
  }
  const drawBlock = (b) => {
    if (b.row) return drawRow(b.row, b.compact);
    if (!b.chore) return make(b.head ? "h3" : "div", b.head ? "group" : "item flat rest", b.text);
    const note = until(b.chore.last, b.day);
    return make("div", "item flat", faces() && make("span", "mark", faceOf(b.chore.turn)), make("span", "text", make("span", "title words", b.chore.title), note && make("span", "small", note)),
      b.others.length > 0 && make("span", "whose", ...b.others.map(face)));
  };
  const PANEL = 0.9; // the letters of what's coming, next to today's

  /**
   * Today's chores, and next to them or under them what's coming, where there's room for both. Today goes first: what's coming is only there
   * when all of today's are, in letters that are as large. Gives back whether they could be shown well.
   */
  function paintList() {
    // While people are ticking, everything stays where it is.
    const keys = sent.map(keyOf), still = fitted && Date.now() < stillUntil && fitted.all.length === keys.length && keys.every((k) => fitted.all.includes(k));
    state.rows = still ? [...sent].sort((a, b) => fitted.all.indexOf(keyOf(a)) - fitted.all.indexOf(keyOf(b))) : sent;
    for (let tight = still ? fitted.tight : 0; tight < 6; tight++) {
      if (!still) fitted = { all: keys, tight, ...fitToday(1 - tight * 0.02) };
      drawToday(fitted);
      if (still || ![...root.querySelectorAll(".columns")].some(over)) break;
    }
    return !!fitted.today;
  }
  function fitToday(share) {
    const today = todayBlocks(), soon = soonBlocks(), [wide, tall] = [frame.cols > 7, frame.rows > frame.cols * 1.25];
    const places = !soon.days || small || low ? [""] : wide && !tall ? ["beside", "below", ""] : ["below", ""];
    const columns = (width) => (low ? Math.min(today.total, Math.floor(frame.cols / 4)) : width > frame.cell * 7.5 && today.total > 3 ? 2 : 1);
    /** What fits in letters of `a` for today and `b` for what's coming. */
    const look = (place, a, b, zoom = 1) => {
      const m = measure(frame, root, zoom), letters = m.letters(a), half = place === "beside" ? (m.width + 2 * m.pad.x) / 2 - 2 * m.pad.x : m.width;
      const room = { width: half * share, height: (low ? m.height : m.body) * share, letters, least: m.row };
      let list = arrange({ ...today, columns: columns(half) }, room);
      // Nothing above it to say how many more there are, so that goes next to it.
      if (low && !list?.whole) list = arrange({ ...today, columns: columns(half) }, { ...room, width: room.width - 2.6 * m.em });
      if (!place) return list && { ...list, m, place, today: list, a, b };
      const small = m.letters(b) * PANEL;
      let height, after;
      // Under it there's only room with enough columns above it.
      for (const count of place === "below" ? [columns(half), columns(half) + 1] : [0]) {
        if (count > columns(half)) list = arrange({ ...today, columns: count }, room);
        if (!list?.whole) return null;
        height = place === "beside" ? m.body : m.body - list.high - 0.1 * m.em - m.head - 2 * m.pad.y;
        after = height > small * 3 && arrange(soon, { width: half * share, height: height * share, letters: small, least: 0 });
        if (after) break;
      }
      if (!after) return null;
      if (place === "below") { // what's left over goes to both
        list = { ...list, air: Math.min(list.air, (height - after.high) / 2 / Math.max(...list.cols.map((c) => c.length))) };
        after.air /= 2;
      }
      return { ...list, m, place, today: list, soon: after, a, b };
    };
    const least = STEPS.at(-1), cap = largest(today.total), better = (x, y) => asGood(x, y) && (!y.soon || asGood(x.soon, y.soon));
    let usual = null;
    for (const place of places) {
      usual = look(place, least, least);
      if (!usual) continue;
      if (!usual.whole) break;
      // The same letters for both, and then a little larger for what there is to do, as long as neither loses anything.
      const first = usual, steps = STEPS.toReversed().filter((step) => step <= (place === "beside" ? 2 : 3.2)), both = place ? steps.filter((step) => step <= 1.3) : [];
      for (const step of both) { const larger = look(place, Math.min(step, cap), step); if (better(larger, first)) usual = larger; }
      const from = usual;
      for (const step of steps) if (step > from.a && step <= cap && (!place || step <= from.b * 1.35)) { const larger = look(place, step, from.b); if (better(larger, first)) usual = larger; }
      break;
    }
    return zoomed(text, usual, (zoom) => look(usual.place, usual.a, usual.b, zoom) ?? look("", usual.a, usual.b, zoom)) ?? { m: measure(frame, root), place: "" };
  }
  function drawToday({ m, place, today, soon }) {
    root.className = `tile ${place}${m.low ? " low" : ""}`;
    for (const [name, value] of Object.entries(m.vars)) root.style.setProperty(name, value);
    const main = make("div", "part"), line = headline(), head = make("button", "head"), rows = today?.cols.flat().map((b) => keyOf(b.row)) ?? [];
    const open = state.rows.filter((r) => !rows.includes(keyOf(r)) && !isDone(r)).length, count = make("span", "count right", open ? `and ${open} more` : `${left()} to do`), title = make("b", "title", line ?? (soon ? "Today" : "Chores"));
    head.classList.toggle("cheer", !!must().length && !left());
    head.append(title, ...(line && !open ? [] : [count]));
    // The chores may have been ticked since this was laid out, so each is drawn as it is now.
    const now = new Map(state.rows.map((r) => [keyOf(r), r]));
    main.append(...(m.low ? [] : [head]), ...(today ? [columnsOf(today, (b) => drawRow(now.get(keyOf(b.row)) ?? b.row, b.compact))] : []));
    if (m.low && open) main.append(make("span", "side", `${open} more`));
    root.replaceChildren(main);
    if (soon) root.append(make("div", "part extra soon", make("div", "head", make("b", "title", "Coming up")), columnsOf(soon, drawBlock)));
    // With large letters in a narrow tile there's no room for both, or for either.
    for (const shorter of [() => { if (line) title.textContent = must().length ? "All done!" : "All clear"; }, () => { count.textContent = open ? `+${open}` : ""; }, () => { title.textContent = ""; }]) if (!m.low && (over(head) || over(title))) shorter();
  }

  // ---- The tile on a day without chores: all of it is for what's coming, with nothing to tick
  function paintSoon() {
    const soon = comingUp(state), first = soon[0], total = (day) => day.chores.length + (day.more ?? 0);
    if (!first && (small || (low && frame.cols < 6))) return say(make("span", "check", check()), make("p", "", "Nothing today"));
    if (!first) return say(make("span", "check", check()), make("b", "", "Nothing to do today"), !low && make("p", "", "And nothing coming up"));
    const inShort = () => say(make("b", "", "Nothing today"), make("p", "", `${chores(total(first))} ${between(state.today, first.day) === 1 ? "tomorrow" : `on ${when(first.day, state.today)}`}`), !low && faces() && tally(byPerson(first.chores, frame.people())));
    if (frame.cols < 3 && !(total(first) === 1 && frame.rows > 3) || frame.rows < 3 && frame.cols < 6) return inShort();
    const list = soonBlocks(), few = largest(list.total);
    for (let tight = 0; tight < 6; tight++) {
      const look = (step, zoom = 1) => {
        const m = measure(frame, root, zoom), share = 1 - tight * 0.02, aside = low ? 6.4 * m.em : 0;
        const found = arrange({ ...list, columns: frame.cols > 7 && list.total > 3 ? 2 : 1 }, { width: (m.width - aside) * share, height: (low ? m.height : m.body) * share, letters: m.letters(step), least: 0 });
        return found && { ...found, m };
      };
      const usual = grow(look, few), fit = zoomed(text, usual, (zoom) => look(usual.step, zoom));
      if (!fit) return inShort();
      root.className = `tile soon${low ? " low" : ""}`;
      for (const [name, value] of Object.entries(fit.m.vars)) root.style.setProperty(name, value);
      const title = make("b", "title", "Nothing to do today"), head = make("button", "head", title), body = columnsOf(fit, drawBlock);
      root.replaceChildren(make("div", "part aside", head, body));
      for (const shorter of ["Nothing today", "All clear"]) if (over(title)) title.textContent = shorter;
      if (!over(body)) return;
    }
  }

  // ---- The page
  let fixing = null, wrongs = "";
  const top = make("div", "top"), body = make("div", "body");
  if (full) root.append(top, body);
  // On the finest grid a page has far more cells than it needs, so its letters can be larger.
  if (full && Math.min(frame.cols, frame.rows) >= 18) root.style.fontSize = "1.4em";

  function paintPage() { if (draft) { if (!body.querySelector(".edit")) paintEdit(); } else paintHome(); }

  function paintHome() {
    const adding = frame.cols < 8 ? "Add" : "Add a chore", add = button("main", () => open(), adding);
    top.replaceChildren(button("", () => frame.close(), "Back"), make("h1", "", "Chores"), make("span", "problem"), add);
    const at = body.scrollTop;
    const panels = make("div", "panels home");

    const today = make("section", "today", make("h2", "", "Today", make("small", "", says(state.today, { weekday: "long", day: "numeric", month: "long" }))));
    if (!state.chores) {
      today.append(make("p", "", `No chores yet. Pick one to start with, or press ${adding} for one of your own.`),
        make("div", "chips", ...IDEAS.map((idea) => button("chip", () => open(null, idea), idea[0]))));
      panels.append(today);
      if (state.log.length) panels.append(drawLog());
      body.replaceChildren(panels);
      return;
    }
    const line = headline();
    if (line) today.append(make("p", "", line));
    today.append(...state.rows.map((r) => drawRow(r, false)));
    if (!state.rows.length) today.append(drawNext() ?? "");
    panels.append(today, drawWeek(), drawLog());
    body.replaceChildren(panels);
    body.scrollTop = at;
  }

  function drawWeek() {
    const ahead = Array.from({ length: 7 }, (_, i) => plus(state.today, i + 1));
    const plan = make("div", "plan");
    const names = make("div", "line names", ...ahead.map((d, i) => {
      const e = make("span", "", says(d, { weekday: "short" }), make("br"), says(d, { day: "numeric" }));
      e.style.gridColumn = i - 8;
      return e;
    }));
    plan.append(names, ...state.week.map((c) => {
      const change = button("change", () => open(c), make("b", "", c.title), make("small", "", c.words));
      change.setAttribute("aria-label", `Change ${c.title}`);
      change.dataset.key = `change ${c.id}`;
      const cells = c.ahead.map((a) => {
        const row = Object.assign(a, { chore: c.id, title: c.title }), done = isDone(row), any = a.from !== a.last;
        const first = between(state.today, a.from), last = Math.min(7, between(state.today, a.last));
        const who = done ? make("span", "ok", check()) : (faces() && face(a.turn)) || make("span", "dot");
        const e = button(any ? "span" : "cell", () => tap(row), who, any && last - first > 1 && make("small", "", "any day"));
        e.style.gridColumn = `${first - 9} / ${last - 8}`; // from the end, where both layouts have the days
        e.setAttribute("aria-pressed", done);
        e.setAttribute("aria-label", `${c.title}, ${says(a.from, SHORT)}${nameOf(a.turn) ? `, ${nameOf(a.turn)}'s turn` : ""}: done early`);
        e.title = e.getAttribute("aria-label");
        e.dataset.key = `cell ${keyOf(row)}`;
        return e;
      });
      if (c.later) cells.push(make("div", "later", make("small", "", when(c.later.from, state.today)), faces() && face(c.later.turn)));
      if (!cells.length) cells.push(make("div", "later", make("small", "", "on today's list")));
      return make("div", "line", change, ...cells);
    }));
    return make("section", "plan-panel", make("h2", "", "Coming up", make("small", "", "Press a chore to change it, or a day if it's done early")), plan);
  }

  function drawLog() {
    const e = make("section", "log", make("h2", "", "Done lately"));
    if (!state.log.length) e.append(make("p", "", "Nothing yet. What's done shows up here, with who did it."));
    for (const [on, ticks] of Map.groupBy(state.log, (t) => t.on)) {
      const n = between(on, state.today);
      const did = make("div", "did");
      for (const t of ticks) {
        const chip = button(`chip${fixing === t.tick ? " on" : ""}`, () => { fixing = fixing === t.tick ? null : t.tick; paint(); }, faces() ? face(t.by) ?? make("span", "nobody", "?") : make("span", "plain"), t.title);
        chip.dataset.key = `log ${t.tick}`;
        chip.setAttribute("aria-expanded", fixing === t.tick);
        did.append(chip);
        if (fixing === t.tick) did.append(make("div", "fix",
          faces() && button("chip", () => { fixing = null; paint(); correct(t.tick); }, "Someone else did it"),
          button("chip", () => { fixing = null; set({ ...t, done: true }, false); }, "It wasn't done")));
      }
      e.append(make("div", "day", make("span", "", n <= 0 ? "Today" : n === 1 ? "Yesterday" : says(on, SHORT)), did));
    }
    if (state.older) e.append(button("wide", () => { older = true; reload(); }, "Show older"));
    return e;
  }

  // ---- Adding and changing a chore
  /** Opens the editor for a chore, or for a new one, maybe from an idea. */
  function open(chore, idea) {
    const { today } = state, r = chore?.repeat;
    const kind = r ? (r.kind === "days" && r.every === 1 ? "daily" : r.kind) : idea?.[1] ?? "daily";
    draft = {
      id: chore?.id ?? Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join(""),
      isNew: !chore, title: chore?.title ?? idea?.[0] ?? "", people: [...(chore?.people ?? [])], start: chore?.start ?? today, kind,
      // Every kind keeps its own answers, so trying another one loses nothing.
      every: { weekdays: 1, days: 2, week: 1, ...(r?.every && kind !== "daily" && { [kind]: r.every }) },
      days: r?.days ?? [weekdayOf(today)], day: r?.day ?? Number(today.slice(8)), touched: Date.now(),
    };
    paintEdit();
    body.scrollTop = 0;
    if (!chore && !idea && matchMedia("(pointer: fine)").matches) body.querySelector("input").focus();
  }
  const repeatOf = (d) => (d.kind === "daily" ? { kind: "days", every: 1 } : d.kind === "month" ? { kind: "month", day: d.day } : d.kind === "once" ? { kind: "once" }
    : { kind: d.kind, every: d.every[d.kind], ...(d.kind === "weekdays" && { days: d.days }) });
  const toSend = (d) => ({ id: d.id, isNew: d.isNew, title: d.title, people: d.people, start: d.start, repeat: repeatOf(d) });

  function paintEdit() {
    const d = draft, { today } = state, on = (yes) => (yes ? "chip on" : "chip");
    const change = (what) => { Object.assign(d, what, { touched: Date.now() }); paintEdit(); };
    const chip = (yes, text, what) => { const e = button(on(yes), () => change(typeof what === "function" ? what() : what), text); e.setAttribute("aria-pressed", yes); e.dataset.key = `chip ${text}`; return e; };
    const focused = el.getRootNode().activeElement?.dataset?.key, at = body.scrollTop;

    const problemLine = make("span", "problem", wrongs);
    problemLine.setAttribute("role", "alert");
    const complain = (text) => { wrongs = text; problemLine.textContent = text; setTimeout(() => { if (wrongs === text) { wrongs = ""; root.querySelector(".top .problem").textContent = ""; } }, GONE); };
    const back = () => { draft = null; wrongs = ""; paint(); body.scrollTop = 0; };
    const send = async (path, what, e) => {
      e.disabled = true;
      try {
        await frame.call(path, what);
        if (draft === d) draft = null;
        wrongs = "";
        await load().catch(() => {});
        paint();
      } catch (err) {
        complain(err.message);
        e.disabled = false;
      }
    };
    const save = button("main", (e) => {
      if (!d.title.trim()) { complain("Give the chore a name."); return body.querySelector("input").focus(); }
      send("save", toSend(d), e.currentTarget);
    }, "Save");
    top.replaceChildren(button("", back, "Cancel"), make("h1", "", d.isNew ? "New chore" : "Change chore"), problemLine, save);

    // What
    const title = make("input", "title-in");
    Object.assign(title, { value: d.title, maxLength: 80, placeholder: "Like: Take out the bins", autocomplete: "off", enterKeyHint: "done" });
    title.setAttribute("aria-label", "What needs doing");
    title.dataset.key = "title";
    const ideas = make("div", "chips", ...IDEAS.map((i) => chip(false, i[0], { title: i[0], kind: i[1] })));
    ideas.hidden = !d.isNew || !!d.title;
    title.oninput = () => { d.title = title.value; d.touched = Date.now(); ideas.hidden = !d.isNew || !!d.title; };
    title.onkeydown = (e) => { if (e.key === "Enter") title.blur(); };
    const what = make("section", "", make("h2", "", "What needs doing?"), title, ideas);

    // Who
    const family = frame.people(), picked = d.people.filter((id) => family.some((p) => p.id === id));
    const who = family.length > 1 && make("section", "", make("h2", "", "Whose job is it?"),
      make("div", "chips", ...family.map((p) => {
        const place = picked.indexOf(p.id);
        const e = button(`person${place < 0 ? "" : " picked"}`, () => change({ people: place < 0 ? [...picked, p.id] : picked.filter((id) => id !== p.id) }),
          make("span", "big", face(p.id)), picked.length > 1 && place >= 0 && make("span", "order", String(place + 1)), make("span", "", p.name));
        e.setAttribute("aria-pressed", place >= 0);
        e.dataset.key = `person ${p.id}`;
        return e;
      })),
      make("p", "", !picked.length ? "Anyone's. Press someone if it's their job, or several to take turns."
        : picked.length === 1 ? `Always ${nameOf(picked[0])}. Press others too to take turns.`
        : `They take turns in this order. ${nameOf(picked[0])} has the next one.`));

    // How often
    const step = (n, min, max, text, set) => {
      const by = (k, label) => { const e = button("", () => change(set(Math.min(max, Math.max(min, n + k)))), k < 0 ? "−" : "+"); e.setAttribute("aria-label", label); e.dataset.key = label; e.disabled = n + k < min || n + k > max; return e; };
      return make("div", "chips", make("div", "step", by(-1, "Less often"), make("span", "", text), by(1, "More often")));
    };
    const every = (min, max, one, many) => { const n = d.every[d.kind]; return step(n, min, max, n === 1 ? one : many(n), (v) => ({ every: { ...d.every, [d.kind]: v } })); };
    const details = {
      weekdays: () => [make("div", "seven", ...WEEKDAYS.map((w, i) => chip(d.days.includes(i), w, () => ({ days: d.days.includes(i) ? d.days.filter((x) => x !== i) : [...d.days, i] })))), every(1, 12, "Every week", (n) => `Every ${n} weeks`)],
      days: () => [every(2, 60, "", (n) => (n === 2 ? "Every other day" : `Every ${n} days`))],
      week: () => [every(1, 12, "Once a week", (n) => `Once every ${n} weeks`)],
      month: () => [make("div", "seven", ...Array.from({ length: 31 }, (_, i) => chip(d.day === i + 1, String(i + 1), { day: i + 1 }))), d.day > 28 && make("p", "", "In shorter months, it's the last day.")],
    }[d.kind]?.() ?? [];
    const how = make("section", "", make("h2", "", "How often?"),
      make("div", "chips", ...[["daily", "Every day"], ["weekdays", "On certain days"], ["days", "Every few days"], ["week", "Any day of the week"], ["month", "Every month"], ["once", "Just once"]].map(([k, text]) => chip(d.kind === k, text, { kind: k }))),
      ...details.filter(Boolean));

    // From when
    const date = make("input");
    Object.assign(date, { type: "date", value: d.start });
    date.setAttribute("aria-label", "Another day");
    date.dataset.key = "date";
    date.onchange = () => { if (date.value) change({ start: date.value }); };
    const from = make("section", "", make("h2", "", d.kind === "once" ? "When?" : "Starting"),
      make("div", "chips", chip(d.start === today, "Today", { start: today }), chip(d.start === plus(today, 1), "Tomorrow", { start: plus(today, 1) }), date));

    // What that means
    const next = make("section", "", make("h2", "", "So that's"), make("p", "words"), make("ul", "next"));
    preview(d, next);
    const remove = !d.isNew && make("section", "", button("wide remove", (e) => {
      const b = e.currentTarget;
      if (b.dataset.sure) return send("remove", { id: d.id }, b);
      b.dataset.sure = "yes";
      b.textContent = "Press again to remove it";
      setTimeout(() => { delete b.dataset.sure; b.textContent = "Remove this chore"; }, 5000);
    }, "Remove this chore"));

    body.replaceChildren(make("div", "panels edit", make("div", "", ...[what, who].filter(Boolean).flatMap(gap)), make("div", "", ...[how, from, next, remove].filter(Boolean).flatMap(gap))));
    body.scrollTop = at;
    if (focused) root.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  }
  const gap = (e, i) => { if (i) e.style.marginTop = "1.5em"; return [e]; };

  let previews = 0, lastPreview = null;
  function preview(d, into) {
    const show = ({ words, next, error }) => {
      into.querySelector(".words").textContent = error ?? words;
      into.querySelector(".next").replaceChildren(...(next ?? []).map((n) => make("li", "",
        faces() && face(n.turn),
        make("span", "", n.late ? `${says(n.from, SHORT)}, ${days(n.late)} late` : n.from === n.last ? says(n.from, SHORT) : `${says(n.from, SHORT)} to ${says(n.last, SHORT)}`),
        faces() && n.turn && make("span", "", nameOf(n.turn)))));
    };
    if (lastPreview) show(lastPreview); // so nothing jumps while the new one is on its way
    const mine = ++previews;
    frame.call("preview", toSend(d)).catch((e) => ({ error: e.message })).then((answer) => {
      if (mine !== previews || gone) return;
      lastPreview = answer;
      show(answer);
    });
  }

  // ---- Off we go
  if (!full) root.onclick = (e) => {
    if (!e.target.closest(".row") && !e.target.closest(".main")) frame.openFull(state && !state.chores ? { add: true } : undefined);
  };
  // Asking who it was can bring a new font too, right after a tap: then what was there stays where it is.
  const refit = () => { widths.clear(); if (!draft || !full) paint(); };
  document.fonts.addEventListener("loadingdone", refit);
  // The day changes at the family's midnight. Checked often, because a timer stops while a screen sleeps.
  const clock = setInterval(() => { if (Date.now() >= reloadAt) reload(); }, 5000);
  const tidyUp = () => {
    gone = true;
    clearInterval(clock);
    clearTimeout(stillTimer);
    removeEventListener("pointerup", release);
    removeEventListener("pointercancel", release);
    document.fonts.removeEventListener("loadingdone", refit);
  };

  if (frame.example) {
    state = example();
    sent = state.rows;
    paint();
    return tidyUp;
  }
  frame.onRefresh(reload);
  if (full && draft && Date.now() - draft.touched > FORGET) draft = null;
  return load().then(() => {
    if (full && !draft && frame.opened?.add && answered !== frame.opened) { answered = frame.opened; open(); }
    return tidyUp;
  }, (e) => {
    // Nobody reloads a wall, so keep asking until there's an answer.
    if (gone) return tidyUp;
    reloadAt = 0;
    const what = [make("b", "", small ? "No answer" : "Couldn't get the chores"), !small && make("p", "", e.message)];
    if (full) {
      top.replaceChildren(button("", () => frame.close(), "Back"), make("h1", "", "Chores"));
      body.replaceChildren(make("div", "say", ...what));
    } else say(...what);
    return tidyUp;
  });
}

/** Made-up chores, for where people choose between views. */
function example() {
  const now = new Date(), today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);
  const sam = { name: "Sam", color: "#b4552d" }, kim = { name: "Kim", color: "#2f6db5" }, ana = { name: "Ana", color: "#3f7d3a" };
  const row = (chore, title, turn, more) => ({ chore, title, turn, due: today, last: today, late: 0, waits: false, done: false, by: null, tick: null, ...more });
  const sunday = plus(today, 6 - weekdayOf(today));
  const day = (n, turn, last = n) => ({ from: plus(today, n), last: plus(today, last), due: plus(today, n), turn, done: false, by: null });
  const line = (id, title, words, ahead, later) => ({ id, title, words, people: [], repeat: { kind: "once" }, start: today, ahead, later });
  const every = (a, b) => [1, 2, 3, 4, 5, 6, 7].map((n) => day(n, n % 2 ? a : b));
  return {
    today, chores: 5, next: null, older: false,
    rows: [
      row("a", "Water the plants", kim, { late: 2, last: plus(today, -2) }), row("b", "Dishes", sam),
      row("c", "Feed the cat", ana, { done: true, by: ana }), row("d", "Take out the bins", kim, { done: true, by: sam }),
      row("e", "Vacuum the stairs", null, { waits: true, last: sunday === today ? plus(today, 3) : sunday }),
    ],
    coming: [
      { day: plus(today, 1), chores: [{ title: "Dishes", turn: kim, often: { how: "Every day", turns: [kim, sam] } }, { title: "Feed the cat", turn: ana, often: { how: "Every day" } }, { title: "Change the sheets", turn: ana }] },
      { day: plus(today, 3), chores: [{ title: "Water the plants", turn: sam }, { title: "Mow the lawn", turn: kim }] },
      { day: plus(today, 7), chores: [{ title: "Take out the bins", turn: ana }] },
    ],
    week: [
      line("a", "Water the plants", "Every 5 days", [day(3, sam)]), line("b", "Dishes", "Every day", every(kim, sam)), line("c", "Feed the cat", "Every day", every(ana, ana)),
      line("d", "Take out the bins", `Every ${says(today, LONG)}`, [day(7, ana)]), line("e", "Vacuum the stairs", "Once a week, any day", [day(7 - weekdayOf(today), null, 13 - weekdayOf(today))]),
      line("f", "Clean the fridge", "On the last day of the month", [], day(17, kim)),
    ],
    log: [["c", "Feed the cat", 0, ana], ["d", "Take out the bins", 0, sam], ["b", "Dishes", 1, kim], ["c", "Feed the cat", 1, ana], ["b", "Dishes", 2, sam], ["g", "Fix the shelf", 2, kim], ["c", "Feed the cat", 2, sam]]
      .map(([chore, title, ago, by], i) => ({ tick: `t${i}`, chore, title, on: plus(today, -ago), due: plus(today, -ago), by })),
  };
}
