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

  /* The tile */
  .tile { height: 100%; padding: .5em .75em; display: flex; flex-direction: column; overflow: hidden; cursor: pointer; }
  .head { flex: none; width: 100%; min-height: 2em; display: flex; align-items: center; justify-content: space-between; gap: .6em; color: var(--dim); white-space: nowrap; }
  .head b { font: 700 calc(1.15em * var(--calm, 1))/1.2 var(--font-display); color: var(--ink); overflow: hidden; text-overflow: ellipsis; }
  .head.cheer b { color: var(--accent); }
  .head span { font-size: calc(.85em * var(--calm, 1)); }
  .rows { flex: 1; min-height: 0; display: grid; grid-auto-rows: minmax(min-content, 1fr); align-content: start; column-gap: 1.6em; }
  .rows .row { max-height: 4.4em; }
  .tile .note { white-space: normal; }
  .more { flex: none; min-height: 2em; width: 100%; color: var(--dim); font-size: .85em; }
  .say { height: 100%; display: grid; place-content: center; justify-items: center; text-align: center; gap: .5em; }
  .say b { font: 700 1.5em/1.15 var(--font-display); text-wrap: balance; }
  .say .number { font-size: 2.6em; line-height: 1; color: var(--accent); }
  .say .check { font-size: 2.2em; color: var(--accent); }
  .say p { margin: 0; text-wrap: balance; color: var(--dim); display: flex; flex-wrap: wrap; gap: .1em .4em; align-items: center; justify-content: center; overflow-wrap: anywhere; }
  .say.small b:not(.number) { font-size: 1.05em; }
  .say.across b, .say.across .main { white-space: nowrap; }
  .say.across { grid-auto-flow: column; align-items: center; gap: .9em; }
  .say.tight { gap: .2em; margin: -.3em -.4em; height: calc(100% + .6em); }
  .say.tight p { line-height: 1.2; }
  .say.long { align-content: space-evenly; }
  .say.long .tally { font-size: 1.6em; }
  .tally { display: grid; gap: .5em; }
  .tally > * { display: flex; align-items: center; gap: .5em; font-weight: 600; }

  /* One chore for today: as large as the tile, with its face next to it, or below each other in a tall one */
  .solo { align-content: center; }
  .solo .row, .wordy .row { max-height: none; }
  .solo .title { -webkit-line-clamp: 3; }
  .solo.tall .title { -webkit-line-clamp: 6; }
  .solo.tall .row, .solo.tall .tick { flex-direction: column; align-items: start; justify-content: center; gap: .35em; }
  .solo.tall .row > *, .solo.tall .text { flex: none; width: 100%; }
  .solo.tall .box, .solo.tall .turn, .solo.tall .by > *, .solo.tall .tick > :last-child:not(.text) { font-size: 1.4em; }
  .solo.tall .by { padding: 0; place-items: start; }
  .main { background: var(--accent); color: var(--on-accent); font-weight: 600; }
  .say .main { min-height: 2.6em; padding: 0 1.1em; border-radius: .7em; }

  /* A wide tile of two or three rows: chores next to each other, and no heading unless there's something to say */
  .low { flex-direction: row; gap: 1.4em; padding: .28em .75em; }
  .low .head { width: auto; max-width: 34%; min-height: 0; white-space: normal; }
  .low .rows { align-content: stretch; column-gap: 1.1em; }
  .low .rows .row, .low .more { min-height: 1.85em; max-height: none; }
  .low .tick { gap: .4em; }
  .low .flow { display: flex; flex-wrap: wrap; align-content: space-evenly; gap: 0 1.1em; }
  .low .flow .row { max-width: 100%; }
  .low .flat .text { display: flex; align-items: baseline; gap: .4em; }
  .low .flat .title { min-width: 0; }
  .low .flat .note { flex: none; white-space: nowrap; }
  .low .more { width: auto; font-size: 1em; }
  .low .say { width: 100%; }
  /* Smaller letters don't make chores harder to press with a finger: --less is how much smaller they are. */
  @media (pointer: coarse) {
    .tile .row { min-height: max(2.5em, min(32px, 2.5em / var(--less, 1))); }
    .tile .more { min-height: max(2em, min(32px, 2em / var(--less, 1))); }
    .low .rows .row, .low .more { min-height: max(1.85em, min(32px, 1.85em / var(--less, 1))); }
    .tile .by { min-width: min(32px, 2em / var(--less, 1)); justify-items: end; }
    .say .main { min-height: max(2.6em, min(32px, 2.6em / var(--less, 1))); }
  }

  /* The tile on a day without chores: what's coming, with no circles to tick */
  .soon { flex: 1; min-width: 0; min-height: 0; overflow: clip; overflow-clip-margin: .15em; display: grid; align-content: start; gap: .5em 1.8em; }
  .due { min-width: 0; }
  h3, .head .aim { margin: 0; padding: .1em 0 .25em; font: 700 1.15em/1.2 var(--font-display); color: var(--accent); display: flex; align-items: baseline; gap: .5em; white-space: nowrap; overflow: hidden; }
  .due small, .aim small { flex: none; font: 400 .74em var(--font); color: var(--dim); }
  .cols { display: grid; gap: 0 1.4em; align-items: start; }
  .cols > * { min-width: 0; }
  .item, .who { min-height: 1.6em; margin-block: calc(var(--air, 0em) / 2); display: flex; align-items: center; gap: .55em; line-height: 1.15; }
  .item .title { font-weight: 500; }
  .item .note { white-space: normal; }
  .who { min-height: 1.9em; font-weight: 700; }
  .who span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .snug .head { min-height: 1.6em; }
  .part { display: inline-block; max-width: 100%; margin-right: .15em; }
  .rest { color: var(--dim); }
  .any { flex: none; width: 1.5em; height: 1.5em; color: var(--dim); display: grid; place-items: center; }
  .any svg { font-size: 1.3em; stroke-width: 2; }
  .single { display: flex; align-items: center; gap: .7em; min-width: 0; }
  .single.tall { flex-direction: column; align-items: start; gap: .35em; }
  .single > :first-child:not(.text) { font-size: 1.6em; }
  .single.tall > :first-child:not(.text) { font-size: 1.3em; }
  .single.tall .text { width: 100%; flex: none; }
  .single .what { font-size: max(.5em, var(--note)); color: var(--dim); display: block; line-height: 1.25; }
  .single b.what { font: 700 max(.62em, var(--note) * 1.15)/1.3 var(--font-display); color: var(--accent); }
  .soon:has(.single) { align-content: center; }
  /* In a wide and low tile the headings go next to the chores, which leaves them the whole height. */
  .side { flex-direction: row; gap: 1.6em; }
  .side .head { width: 8.6em; max-width: none; align-self: stretch; flex-direction: column; align-items: start; justify-content: start; gap: .5em; padding: .3em 0; white-space: normal; }
  .side .head .aim { font-size: 1.7em; flex-direction: column; gap: 0; padding: 0; }
  .side .head .aim small { font-size: .55em; }
  .low.side .head { width: 7em; justify-content: center; }
  /* Or all on one line. */
  .low.inline { flex-direction: column; gap: 0; }
  .low.inline .head { width: 100%; max-width: none; min-height: 1.4em; justify-content: start; align-items: baseline; gap: 1em; white-space: nowrap; }
  .low.inline .head > * { flex: none; }
  .low.inline .head .aim { padding: 0; }
  .low.inline .head .rest { margin-left: auto; }
  .low.inline .soon { align-content: space-evenly; }
  .low.inline .item { min-height: 1.3em; gap: .45em; }
  .low.inline .item > :first-child:not(.text) { font-size: .85em; }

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
    .tile .row, .tile .more, .tile .head { min-height: max(2.5em, 32px); }
    .low .rows .row, .low .more { min-height: max(1.85em, 32px); }
    .low .head { min-height: 0; }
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

// ---- What's coming, for a day without chores

/** The next days with chores. A server half from before 1.2 only says what the very next chore is. */
export const comingUp = (state) => state.coming ?? (state.next ? [{ day: state.next.day, chores: [{ title: state.next.title, turn: state.next.turn }] }] : []);
/** A day as a heading: "Tomorrow", "Thursday" or "Sat 30 Jan". */
export const heading = (day, today) => when(day, today).replace(/^./, (c) => c.toUpperCase());
/** "any day until Sunday", with the date when that's more than a week after the day it's under. */
export const until = (last, day) => (last ? `any day until ${between(day, last) < 7 ? says(last, LONG) : says(last, SHORT)}` : "");
/** Chores by whose turn it is, in the family's order, with anyone's last. */
export function byPerson(chores, people) {
  const known = people.map((p) => p.id);
  return [...known, null].map((who) => ({ who, chores: chores.filter((c) => (known.includes(c.turn) ? c.turn : null) === who) })).filter((g) => g.chores.length);
}
/** What fits in so many rows. The last row says how many more there are, so it's never "and 1 more" where that one would fit. */
export const shorten = (list, room) => (list.length <= room ? { shown: list, more: 0 } : { shown: list.slice(0, room - 1), more: list.length - room + 1 });
/** One of each person's in turn, so nobody is missing when there's only room for a few. */
export const fairly = (groups) => {
  const all = [];
  for (let i = 0; groups.some((g) => i < g.chores.length); i++) all.push(...groups.flatMap((g) => g.chores[i] ?? []));
  return all;
};

/** The chore someone is making or changing. Outside mount, because a view is drawn again when its size changes. */
let draft = null;
/** What the tile asked for when it opened the page, so it's only done once. */
let answered = null;

/**
 * What to show for someone who wants the letters at `text`, 1 being the usual size: this is where that's decided.
 * `find(by, scale, usual)` gives a layout in letters that much larger, or null: with the largest `scale` that fits when it gets none,
 * and else with that one and like the `usual` layout. Smaller letters are as much smaller as someone asks, and what comes free is for
 * more chores. Larger ones show fewer first, as long as that's still `enough`, and are otherwise as large as they can be.
 * `readable(scale)` is how much smaller letters of that scale can get.
 */
export function sized(text, find, enough, readable = () => 0) {
  const usual = find(1), good = (found) => found && !found.poor && enough(found, usual);
  if (text < 1) {
    const by = Math.max(text, Math.min(1, readable(usual?.scale))), found = find(by, usual?.scale ?? 1, usual);
    return good(found) ? found : usual && { ...usual, letters: by };
  }
  for (let tenths = Math.round(text * 10); usual && tenths > 10; tenths--) {
    const found = find(tenths / 10, usual.scale, usual);
    if (good(found)) return found;
  }
  return usual;
}

export function mount(el, frame) {
  const full = frame.view === "page";
  const root = make("div", full ? "page" : "tile");
  el.innerHTML = `<style>${css}</style>`;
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
  /** One of today's chores. With little room there's one circle: a face to do, and a tick when it's done. */
  function drawRow(row, narrow) {
    const done = isDone(row), wrong = problems.get(row.chore);
    // Once it's done, how late it was doesn't matter. It stays for a moment, so nothing jumps under a finger.
    const note = wrong ?? (!done ? noteOf(row) : Date.now() < stillUntil ? noted.get(keyOf(row)) : "");
    const turn = !done && faces() && face(row.turn);
    const circle = make("span", "box", check());
    const e = make("div", `row${done ? " done" : ""}${row.late ? " late" : ""}`);
    const tick = button("tick", () => tap(row),
      narrow && turn ? make("span", "turn", turn) : circle,
      make("span", "text", make("span", "title", row.title), note && make("span", wrong ? "note bad" : "note", note)),
      !narrow && turn);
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
  const low = frame.rows <= 3 && frame.cols >= 4 && frame.cols >= frame.rows * 1.6;
  const small = !low && (frame.cols < 3 || frame.rows < 3), narrow = frame.cols < 6;
  let fitted = null;

  // How large someone wants the letters, and how large they are in what's being tried or shown. All scales below are without it.
  const text = frame.text ?? 1;
  let letters = 1, from = 0, to = Infinity;
  const size = (scale, by = letters) => {
    root.style.fontSize = text === 1 ? `${scale}em` : `${scale * by * 0.3 * frame.cell}px`; // `text` is in the em outside
    root.style.setProperty("--less", Math.min(by, 1));
  };
  /** The layout `find` gives for the size of letters someone wants. */
  const forText = (find, enough) => sized(text, (by, scale, usual) => {
    [letters, from, to] = scale ? [by, scale, scale] : [by, 0, Infinity];
    const found = find(usual);
    return found && { ...found, letters: by };
  }, enough, (scale) => (touch() ? 13 / (frame.cell * 0.3 * (scale ?? leastScale())) : 0));
  /** Enough of the chores that are usually there: more than one, and a third of them. */
  const enoughOf = (n, usual) => n >= Math.max(Math.min(usual, 2), usual / 3);

  const SCALES = [4, 3.6, 3.2, 2.8, 2.4, 2, 1.8, 1.6, 1.45, 1.3, 1.15, 1];
  const scales = (most) => { const least = leastScale(); return SCALES.filter((s) => s > least && s <= Math.min(most, to)).concat(least); };
  /** A few words, as large as the tile has room for, next to each other or below each other. */
  function say(...inside) {
    const box = make("div", "say", ...inside), wide = frame.rows <= 3 && frame.cols > frame.rows, long = frame.rows > frame.cols * 2.6;
    root.replaceChildren(box);
    const p = box.querySelector("p"), tally = box.querySelector(".tally"), all = inside.flat().filter(Boolean);
    const brief = p?.textContent.includes(",") ? make("p", "", p.textContent.split(",")[0]) : p;
    /** On a phone the letters can't get as small as the tile: then the first words matter most, so with each `less` there are fewer. */
    const show = ({ scale, across, less, letters: by }) => {
      box.replaceChildren(...all.filter((e) => !(less > 0 && e === tally) && !(less > 3 && e === p)).map((e) => (less > 2 && e === p ? brief : e)));
      box.className = `say${narrow ? " small" : ""}${across ? " across" : ""}${long ? " long" : ""}${less > 1 ? " tight" : ""}`;
      size(scale, by);
    };
    const words = () => [...box.querySelectorAll("b, p, button")].every((e) => !broken(e));
    const find = () => {
      for (let less = 0; less < 5; less++) for (const scale of scales(4)) for (const across of wide ? [true, false] : [false]) {
        show({ scale, across, less });
        if (box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1 && words()) return { scale, across, less };
      }
      return { scale: leastScale(), across: false, less: 4, poor: true };
    };
    // Larger letters can do without the faces, and without a hint above a button.
    show(forText(find, (found, usual) => found.less <= Math.max(usual.less, box.querySelector("button") ? 4 : 1)));
  }
  /** How many chores each person has, for a tile that's too narrow for their names. */
  const tally = (groups) => frame.rows > 3 && groups.length > 1 && make("div", "tally", ...groups.map((g) => make("div", "", faceOf(g.who), String(g.chores.length))));
  function paintTile() {
    root.className = low ? "tile low" : "tile";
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
  /** Today's chores, to tick. Gives back whether they could be shown well. */
  function paintList() {
    const head = make("button", "head");
    head.type = "button"; // the tile itself listens, so this is for keyboards
    const line = headline();
    head.classList.toggle("cheer", !!must().length && !left());
    head.append(make("b", "", line ?? "Chores"), ...(line ? [] : [make("span", "", `${left()} to do`)]));
    // In a low tile the heading takes room from the chores, so not while people are still ticking.
    if (frame.rows < 4) head.hidden = !line || (low && (frame.cols < 8 || Date.now() < stillUntil));
    const list = make("div", "rows"), more = make("button", "more");
    more.type = "button";
    root.replaceChildren(head, list, more);

    // While people are ticking, everything stays where it is.
    const keys = sent.map(keyOf), still = fitted && Date.now() < stillUntil && fitted.all.length === keys.length && keys.every((k) => fitted.all.includes(k));
    state.rows = still ? [...sent].sort((a, b) => fitted.all.indexOf(keyOf(a)) - fitted.all.indexOf(keyOf(b))) : sent;
    const draw = low ? arrangeLow : arrange, whole = (layout) => { draw(head, list, more, layout); return good([...list.querySelectorAll(".title")], "uncut"); };
    if (!still) fitted = forText((usual) => (low ? fitLow : fit)(head, list, more, keys, usual), (found, usual) => found.solo === usual.solo && enoughOf(found.show.length, usual.show.length) && (whole(found) || !whole(usual)));
    draw(head, list, more, fitted);
    return !fitted.poor;
  }
  /** Side by side: as a grid, or one after the other like words when a grid has no room for them all. */
  function arrangeLow(head, list, more, { scale, across, even, show, letters: by }) {
    size(scale, by);
    const rows = state.rows.filter((r) => show.includes(keyOf(r))), rest = state.rows.filter((r) => !show.includes(keyOf(r))), open = rest.filter((r) => !isDone(r)).length;
    more.textContent = `and ${open} more`; // what's done isn't worth the room here
    const all = [...rows.map((r) => drawRow(r, true)), ...(open ? [more] : [])], tall = Math.ceil(all.length / across);
    list.className = `rows${across ? "" : " flow"}${!across || tall > frame.rows ? " flat" : ""}`;
    list.style.gridTemplateColumns = `repeat(${across}, ${even ? "minmax(0, 1fr)" : "auto"})`;
    list.style.gridTemplateRows = `repeat(${tall}, minmax(min-content, 1fr))`;
    list.style.gridAutoFlow = "column";
    list.replaceChildren(...all);
    if (!open) more.remove();
  }
  function fitLow(head, list, more, all) {
    const least = leastScale(), titles = () => [...list.querySelectorAll(".title")];
    const fits = (layout, titled = "whole") => {
      arrangeLow(head, list, more, layout);
      return list.scrollHeight <= list.clientHeight + 1 && list.scrollWidth <= list.clientWidth + 1 && good(titles(), titled);
    };
    const oneLine = () => titles().every((t) => t.clientHeight < parseFloat(getComputedStyle(t).fontSize) * 2);
    /** 0 across is one after the other. */
    const ways = (n) => [1, 2, 3, 4, 5].filter((across) => across <= n && across <= frame.cols / 2.4).flatMap((across) => [{ across, even: true }, { across, even: false }]).concat({ across: 0 });
    let big = null;
    for (const scale of scales(4)) {
      if (big && scale < big.scale * 0.8) break;
      for (const way of ways(all.length)) {
        const layout = { all, scale, show: all, ...way };
        if (!fits(layout)) continue;
        if (oneLine()) return layout;
        big ??= layout;
      }
    }
    if (big) return big;
    // Too many. What's done makes room first, then what can wait. Better a few whole ones than all of them cut, but not only one or two.
    const order = [...state.rows].sort((a, b) => isDone(a) - isDone(b)).map(keyOf);
    for (const titled of ["whole", "any"]) for (let n = all.length - (titled === "whole" ? 1 : 0); n >= (titled === "whole" ? Math.min(frame.cols < 8 ? 2 : 4, all.length / 2) : 1); n--) for (const way of ways(n + 1).reverse()) {
      const layout = { all, scale: least, show: order.slice(0, n), ...way };
      if (fits(layout, titled)) return layout;
    }
    return { all, scale: least, show: order.slice(0, 1), across: 1, even: true, poor: true };
  }
  function arrange(head, list, more, { scale, across, show, solo = "", lines = 2, letters: by }) {
    size(scale, by);
    root.style.setProperty("--calm", Math.min(1, 2 / scale)); // very large letters are for the chores, not for the heading
    list.style.setProperty("--lines", lines);
    list.className = `rows ${solo}${lines > 2 ? " wordy" : ""}`;
    if (solo && frame.rows > 3) head.hidden = false;
    const words = head.querySelector("b"), long = headline();
    if (long) words.textContent = long;
    if (long && words.scrollWidth > words.clientWidth + 1) words.textContent = must().length ? "All done!" : "All clear";
    const rows = state.rows.filter((r) => show.includes(keyOf(r)));
    const tall = Math.ceil(rows.length / across);
    list.style.gridTemplateColumns = `repeat(${across}, minmax(0, 1fr))`;
    list.style.gridTemplateRows = across > 1 ? `repeat(${tall}, minmax(min-content, 1fr))` : "";
    list.style.gridAutoFlow = across > 1 ? "column" : "";
    list.replaceChildren(...rows.map((r) => drawRow(r, narrow)));
    const rest = state.rows.filter((r) => !show.includes(keyOf(r))), open = rest.filter((r) => !isDone(r)).length;
    // In a low tile it goes in the heading, which leaves room for another chore. What's done isn't worth saying there.
    const said = !rest.length ? "" : open ? `and ${open} more` : `and ${rest.length} done`, count = head.querySelector("span");
    const above = frame.rows < 5 && !head.hidden && count;
    more.textContent = above ? "" : said;
    more.hidden = !more.textContent;
    if (count) count.textContent = above && open ? (narrow ? `+${open}` : said) : `${left()} to do`;
    // With large letters in a narrow tile there's no room for both, or for either.
    if (count && !(above && open) && words.scrollWidth > words.clientWidth + 1) count.textContent = "";
    if (solo && frame.rows > 3) head.hidden = words.scrollWidth > words.clientWidth + 1;
  }
  /** The smallest letters. On a phone a cell is tiny, and so is an em. */
  const leastScale = () => Math.max(from, touch() ? Math.max(1, 13 / (frame.cell * 0.3)) : 1);
  const touch = () => matchMedia("(pointer: coarse)").matches;
  /** As big as it goes, for reading across a room: large letters for a few chores, smaller for many. */
  function fit(head, list, more, all, usual) {
    const least = leastScale(), titles = () => [...list.querySelectorAll(".title")];
    const fits = (layout, titled = "whole") => {
      arrange(head, list, more, layout);
      return list.scrollHeight <= list.clientHeight + 1 && good(titles(), titled);
    };
    const oneLine = () => titles().every((t) => t.clientHeight < parseFloat(getComputedStyle(t).fontSize) * 2);
    // Every title whole, on one line unless two lines make the letters a good deal larger.
    const largest = (ways, most) => {
      let big = null;
      for (const scale of scales(most)) {
        if (big && scale < big.scale * 0.8) break;
        for (const way of ways) {
          const layout = { all, scale, show: all, ...way };
          if (!fits(layout)) continue;
          if (oneLine()) return layout;
          big ??= layout;
        }
      }
      return big;
    };
    if (all.length === 1) {
      const solo = largest(["solo", "solo tall"].filter((way) => !usual?.solo || way === usual.solo).map((solo) => ({ across: 1, solo })), 4);
      if (solo) return solo;
    }
    const found = largest(frame.cols >= 10 && all.length > 2 ? [{ across: 1 }, { across: 2 }] : [{ across: 1 }], all.length < 5 ? 2.8 : 2)
      // Then next to each other in as many columns as there's room for, with more lines for long titles, or with those cut.
      ?? largest([2, 3].filter((n) => frame.cols >= n * 4).map((across) => ({ across, lines: 4 })), 1.45);
    if (found) return found;
    for (const [lines, titled] of [[5, "whole"], [6, "uncut"], [2, "any"]]) {
      const layout = { all, scale: least, across: 1, show: all, lines };
      if (fits(layout, titled)) return layout;
    }
    // Too many. What's done makes room first, then what can wait.
    const order = [...state.rows].sort((a, b) => isDone(a) - isDone(b)).map(keyOf);
    for (let n = all.length; n > 0; n--) for (const across of [1, 2, 3]) if (across === 1 || frame.cols >= across * 4) for (const lines of [4, 3, 2]) {
      const layout = { all, scale: least, across, show: order.slice(0, n), lines };
      if (fits(layout, "any")) return layout;
    }
    return { all, scale: least, across: 1, show: order.slice(0, 1), poor: true };
  }
  /** Whether titles can be read: "whole", or "uncut" when a very long word may go on on the next line, or "any". */
  const good = (titles, how) => titles.every((t) => (how === "any" ? t.clientWidth > parseFloat(getComputedStyle(t).fontSize) * 4 || !broken(t) : !cut(t) && (how === "uncut" || !broken(t))));
  /** Whether there's a third line, which isn't shown. Less than that is only a tall font. */
  const cut = (e) => e.scrollHeight - e.clientHeight > parseFloat(getComputedStyle(e).fontSize) / 2;
  /** Whether a word had to be cut in two. */
  const ruler = document.createElement("canvas").getContext("2d");
  function broken(e) {
    const s = getComputedStyle(e);
    ruler.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    return e.textContent.split(/\s+/).some((word) => ruler.measureText(word).width > e.clientWidth + 1);
  }

  // ---- The tile on a day without chores
  const anyone = () => make("span", "any", drawing(ANYONE));
  const faceOf = (id) => face(id) ?? anyone();
  const total = (day) => day.chores.length + (day.more ?? 0);
  const chores = (n) => `${n} ${n === 1 ? "chore" : "chores"}`;
  /** Whether there's only room for a line or a few, but wide enough for them. */
  const strip = low && frame.cols >= 6;
  function paintSoon() {
    const soon = comingUp(state), first = soon[0];
    const days = soon.map((d) => ({ ...d, groups: byPerson(d.chores, faces() ? frame.people() : []) }));
    const inShort = () => say(make("b", "", "Nothing today"), first && make("p", "", `${chores(total(first))} ${between(state.today, first.day) === 1 ? "tomorrow" : `on ${when(first.day, state.today)}`}`), first && !strip && tally(days[0].groups));
    if (!first && (small || low && !strip)) return say(make("span", "check", check()), make("p", "", "Nothing today"));
    if (frame.rows < 3 && !strip || small && !(first && total(first) === 1 && frame.rows > 3)) return inShort();
    if (!first) return say(make("span", "check", check()), make("b", "", "Nothing to do today"), !strip && make("p", "", "And nothing coming up"));
    const head = make("button", "head"), body = make("div", "soon");
    head.type = "button";
    root.replaceChildren(head, body);
    const long = (line) => line.scrollWidth > line.clientWidth + 1, trim = () => { for (const line of body.querySelectorAll("h3")) if (long(line)) line.querySelector("small")?.remove(); };
    const whole = (layout) => { drawSoon(head, body, days, layout); trim(); return good([...body.querySelectorAll(".title")], "uncut") && ![...body.querySelectorAll("h3")].some(long); };
    const seen = ({ room = Infinity }) => Math.min(room, total(first));
    const layout = forText((usual) => fitSoon(head, body, days, usual), (found, usual) => (usual ? (found.kind === usual.kind || !["count", "single"].some((k) => k === found.kind || k === usual.kind)) && enoughOf(seen(found), seen(usual)) && (whole(found) || !whole(usual)) : whole(found)));
    if (!layout) { root.className = strip ? "tile low" : "tile"; return inShort(); }
    drawSoon(head, body, days, layout);
    trim();
  }
  function drawItem(chore, day, withFace) {
    const note = until(chore.last, day.day);
    return make("div", "item", withFace && faceOf(chore.turn), make("span", "text", make("span", "title", chore.title), note && make("span", "note", note)));
  }
  const rest = (n) => n > 0 && make("div", "item rest", `and ${n} more`);
  /** What's in one day. `room` is how many rows there are for each person, or how many chores there are in all. */
  const inside = {
    /** A column for each person, the same ones for every day. */
    people(day, { room }, everyone) {
      return everyone.map((who) => {
        const { shown, more } = shorten(day.groups.find((g) => g.who === who)?.chores ?? [], room);
        return make("div", "", shown.length > 0 && make("div", "who", faceOf(who), make("span", "", nameOf(who) ?? "Anyone")), ...shown.map((c) => drawItem(c, day)), rest(more));
      });
    },
    /** A row for each chore, in one or more columns. */
    list(day, { room, across, aside }) {
      const some = new Set(fairly(day.groups).slice(0, room));
      const items = day.groups.flatMap((g) => g.chores).filter((c) => some.has(c)).map((c) => drawItem(c, day, faces()));
      if (total(day) > items.length && aside !== "inline") items.push(rest(total(day) - items.length));
      const tall = Math.ceil(items.length / across);
      return Array.from({ length: across }, (_, i) => make("div", "", ...items.slice(i * tall, (i + 1) * tall)));
    },
    /** A row for each person, with everything they do in it. */
    joined: (day, { loose }) => [make("div", "", ...day.groups.map((g) => make("div", "item", faces() && faceOf(g.who), make("span", "text", make("span", "title", ...g.chores.map((c) => c.title + (c.last ? ` (${until(c.last, day.day)})` : "")).flatMap((text, i, all) => [make("span", loose ? "" : "part", text + (i < all.length - 1 ? "," : "")), " "]))))))],
    /** Only how much there is for each person. */
    count: (day, { across }) => {
      const items = day.groups.map((g) => make("div", "item", faceOf(g.who), make("span", "text", make("span", "title", chores(g.chores.length)))));
      return across > 1 ? items : [make("div", "", ...items)];
    },
  };
  /** `aside` is where the headings go: above the chores, or next to them ("side"), or on one line above them ("inline"). */
  function drawSoon(head, body, days, { kind, scale, count = 1, across = 1, aside = "", room = Infinity, lines = 2, air = 0, loose = false, beside = false, letters: by = letters }) {
    const [first] = days, shown = days.slice(0, count);
    const name = (day) => [heading(day.day, state.today), total(day) > 1 && make("small", "", chores(total(day)))];
    const aim = aside && count === 1 && kind !== "single";
    root.className = ["tile", strip && "low", frame.rows < 4 && "snug", aside].filter(Boolean).join(" ");
    head.replaceChildren(make("b", "", "Nothing to do today"), ...(aim ? [make("span", "aim", ...name(first))] : []));
    // On one line with the headings it takes no room from the chores.
    if (kind === "list" && aside === "inline" && total(first) > room) head.append(make("span", "rest", `and ${total(first) - room} more`));
    const words = head.firstChild;
    // On a phone the heading is as small as it can be.
    const heads = by < 1 && touch() ? Math.max(by, Math.min(1, 13 / (frame.cell * 0.3))) : by;
    size(1, heads);
    if (small) words.style.whiteSpace = "normal"; // a narrow and tall one has room for two lines
    const tight = () => words.scrollWidth > words.clientWidth + 1 || head.scrollWidth > head.clientWidth + 1;
    for (const text of ["Nothing today", "All clear"]) if (tight()) words.textContent = text;
    if (aim && tight()) head.querySelector("small")?.remove();
    body.style.fontSize = `${(scale * by) / heads}em`;
    body.style.gridTemplateColumns = beside ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)";
    body.style.setProperty("--lines", lines);
    body.style.setProperty("--note", `${0.72 / scale}em`); // small text next to large letters, but never smaller than elsewhere
    body.style.setProperty("--air", `${air}em`);
    if (kind === "single") {
      const [chore] = first.chores, by = faces() && (nameOf(chore.turn) ?? "Anyone's"), note = until(chore.last, first.day);
      body.replaceChildren(make("div", across ? "single" : "single tall", faces() && faceOf(chore.turn),
        make("div", "text", make("b", "what", heading(first.day, state.today)), make("span", "title", chore.title), (by || note) && make("span", "what", [by, note].filter(Boolean).join(", ")))));
      return;
    }
    const everyone = byPerson(shown.flatMap((d) => d.chores), faces() ? frame.people() : []).map((g) => g.who);
    body.replaceChildren(...shown.map((day) => {
      const parts = inside[kind](day, { room, across, loose, aside }, everyone), cols = make("div", "cols", ...parts);
      cols.style.gridTemplateColumns = `repeat(${parts.length}, minmax(0, 1fr))`;
      return make("section", "due", !aim && make("h3", "", ...name(day)), cols);
    }));
  }
  /** The way to show it that reads best from across a room: the largest letters, and both days when that hardly makes them smaller. */
  function fitSoon(head, body, days, usual) {
    const least = leastScale(), [first, second] = days, n = total(first);
    const titles = () => [...body.querySelectorAll(".title")];
    const fits = (layout, titled = "whole") => {
      drawSoon(head, body, days, layout);
      return body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1 && head.scrollHeight <= head.clientHeight + 1 && head.scrollWidth <= head.clientWidth + 1
        && [...body.querySelectorAll(".who span:last-child")].every((e) => e.scrollWidth <= e.clientWidth + 1)
        && good(titles(), titled);
    };
    const oneLine = () => titles().every((t) => t.clientHeight < parseFloat(getComputedStyle(t).fontSize) * 2);
    /** Every title whole, on one line unless two lines make the letters a good deal larger. */
    const largest = (layout, most) => {
      let big = null;
      for (const scale of scales(most)) {
        if (big && scale < big.scale * 0.8) break;
        if (!fits({ ...layout, scale })) continue;
        if (oneLine()) return { ...layout, scale };
        big ??= { ...layout, scale };
      }
      return big;
    };
    const wide = frame.cols >= 8, flat = strip || (frame.cols >= 10 && frame.rows <= 5), grouped = wide && first.groups.length > 1 && !first.more;
    const asides = usual ? [usual.aside ?? ""] : strip ? ["side", "inline"] : flat ? ["", "side"] : [""];
    const best = (count) => {
      const layouts = [];
      if (count === 1 && n === 1) for (const aside of strip ? ["side"] : [""]) layouts.push({ kind: "single", across: 1, aside }, { kind: "single", across: 0, aside });
      else if (count === 2) layouts.push(!strip && { kind: "list" }, wide && { kind: "list", beside: true, aside: strip ? "side" : "" }, grouped && n > 2 && !strip && { kind: "people" });
      else for (const aside of asides) {
        if (grouped && n > 2) layouts.push({ kind: "people", aside });
        for (const across of [1, 2, 3, 4]) if (across === 1 || (n >= across && frame.cols >= across * 3)) layouts.push({ kind: "list", across, aside });
      }
      const worth = (l) => l.scale * (l.kind === "people" && frame.cols > frame.rows && !strip ? 1.3 : 1);
      // A single chore stays one, and with the larger headings next to the chores it stays the same number of days.
      const like = (l) => !usual || ((l.aside ?? "") === asides[0] && (usual.kind === "single" ? l.kind === "single" && l.across === usual.across : !asides[0] || count === (usual.count ?? 1)));
      return layouts.filter((l) => l && like(l)).map((l) => largest({ ...l, count }, l.kind === "single" ? 4 : 2.4)).filter(Boolean).sort((a, b) => worth(b) - worth(a) || (strip ? b.across - a.across : 0))[0];
    };
    /** When it's too much for that: longer titles, then what each person does one after the other, then only some of it. */
    const some = () => {
      const ways = asides.flatMap((aside) => [{ kind: "list", aside, scale: least, lines: 5 }, ...(first.more ? [] : [false, true].map((loose) => largest({ kind: "joined", aside, lines: 6, loose }, 1.3)))]).filter(Boolean);
      for (const titled of ["whole", "uncut"]) for (const way of ways) if (fits(way, titled)) return way;
      if (grouped) for (let room = 12; room > 2; room--) for (const aside of asides) if (fits({ kind: "people", aside, scale: least, room }, "any")) return { kind: "people", aside, scale: least, room };
      const counts = !first.more && first.groups.length > 1;
      const enough = Math.max(1, counts ? n / 2 : 1); // showing fewer than half says less than how many each person has
      for (const titled of ["uncut", "any"]) for (let room = Math.min(first.chores.length, 40); room >= enough; room--) for (const aside of asides) for (const across of strip ? [3, 2, 1] : [1]) for (const lines of [4, 3, 2]) {
        const way = { kind: "list", aside, across, scale: least, room, lines };
        if (fits(way, titled)) return way;
      }
      const only = counts && asides.map((aside) => largest({ kind: "count", aside, across: strip ? 2 : 1 }, 1.8)).filter(Boolean).sort((a, b) => b.scale - a.scale)[0];
      return only || null;
    };
    const one = best(1), two = second && best(2);
    const layout = two && (!one || two.scale >= Math.min(one.scale * 0.8, strip ? 1.15 : 1.3)) ? two : one ?? some();
    if (!layout) return null;
    // What's left over goes between the rows, the same everywhere so people's chores stay next to each other.
    const air = layout.kind === "single" ? 0 : [0.8, 0.6, 0.45, 0.3, 0.15].find((air) => fits({ ...layout, air }, "any")) ?? 0;
    return { ...layout, air };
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
  const refit = () => { if (!draft || !full) paint(); };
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
    week: [
      line("a", "Water the plants", "Every 5 days", [day(3, sam)]), line("b", "Dishes", "Every day", every(kim, sam)), line("c", "Feed the cat", "Every day", every(ana, ana)),
      line("d", "Take out the bins", `Every ${says(today, LONG)}`, [day(7, ana)]), line("e", "Vacuum the stairs", "Once a week, any day", [day(7 - weekdayOf(today), null, 13 - weekdayOf(today))]),
      line("f", "Clean the fridge", "On the last day of the month", [], day(17, kim)),
    ],
    log: [["c", "Feed the cat", 0, ana], ["d", "Take out the bins", 0, sam], ["b", "Dishes", 1, kim], ["c", "Feed the cat", 1, ana], ["b", "Dishes", 2, sam], ["g", "Fix the shelf", 2, kim], ["c", "Feed the cat", 2, sam]]
      .map(([chore, title, ago, by], i) => ({ tick: `t${i}`, chore, title, on: plus(today, -ago), due: plus(today, -ago), by })),
  };
}
