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
  .title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; font-weight: 600; padding: .04em 0 .08em; }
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
  .head b { font: 700 1.15em/1.2 var(--font-display); color: var(--ink); overflow: hidden; text-overflow: ellipsis; }
  .head.cheer b { color: var(--accent); }
  .head span { font-size: .85em; }
  .rows { flex: 1; min-height: 0; display: grid; grid-auto-rows: minmax(min-content, 1fr); align-content: start; column-gap: 1.6em; }
  .rows .row { max-height: 4.4em; }
  .more { flex: none; min-height: 2em; width: 100%; color: var(--dim); font-size: .85em; }
  .say { height: 100%; display: grid; place-content: center; justify-items: center; text-align: center; gap: .5em; }
  .say b { font: 700 1.5em/1.15 var(--font-display); text-wrap: balance; }
  .say .number { font-size: 2.6em; line-height: 1; color: var(--accent); }
  .say .check { font-size: 2.2em; color: var(--accent); }
  .say p { margin: 0; text-wrap: balance; color: var(--dim); display: flex; flex-wrap: wrap; gap: .1em .4em; align-items: center; justify-content: center; overflow-wrap: anywhere; }
  .say.small b:not(.number) { font-size: 1.05em; }
  .main { background: var(--accent); color: var(--on-accent); font-weight: 600; }
  .say .main { min-height: 2.6em; padding: 0 1.1em; border-radius: .7em; }

  /* The page */
  .page { height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr); }
  .top { display: flex; align-items: center; gap: .8em; padding: .4em .9em; min-height: 3.33em; }
  .top h1 { margin: 0; font: 700 1.5em/1.1 var(--font-display); white-space: nowrap; }
  .top .problem { flex: 1; min-width: 0; line-height: 1.15; color: var(--danger); }
  .top button { white-space: nowrap; }
  .top button, .chip, .step button, .wide { min-height: 2.4em; padding: .3em 1em; border-radius: .7em; background: var(--field); }
  .top .main { background: var(--accent); }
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
    .step button { min-width: 44px; }
  }
`;

const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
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
function check() {
  const e = document.createElement("template");
  e.innerHTML = CHECK;
  return e.content.firstChild;
}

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

/** The chore someone is making or changing. Outside mount, because a view is drawn again when its size changes. */
let draft = null;
/** What the tile asked for when it opened the page, so it's only done once. */
let answered = null;

export function mount(el, frame) {
  const full = frame.view === "page";
  const root = make("div", full ? "page" : "tile");
  el.innerHTML = `<style>${css}</style>`;
  el.append(root);

  let state = null;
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
    const note = wrong ?? (done && Date.now() > stillUntil ? "" : noteOf(row));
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
  const small = frame.cols < 3 || frame.rows < 3, narrow = frame.cols < 6;
  let fitted = null;

  function say(...inside) { root.replaceChildren(make("div", `say${narrow ? " small" : ""}`, ...inside)); }
  function paintTile() {
    root.style.fontSize = "";
    if (!state.chores) {
      if (small) return say(make("b", "", "Add a chore"));
      return say(make("b", "", "No chores yet"), !narrow && make("p", "", "Who does what, and when? Start with one."), button("main", (e) => { e.stopPropagation(); frame.openFull({ add: true }); }, "Add a chore"));
    }
    if (small) {
      const n = left(), late = must().some((r) => r.late && !isDone(r));
      return say(n ? make("b", "number", String(n)) : make("span", "check", check()), make("p", "", n ? (late ? "to do, some late" : "to do") : must().length ? "All done" : "Nothing today"));
    }
    if (!state.rows.length) return say(make("b", "", "Nothing to do today"), drawNext());
    if (frame.rows < 4 && state.rows.every(isDone) && Date.now() > stillUntil) return say(make("span", "check", check()), make("b", "", "All done!"));

    const head = make("button", "head");
    head.type = "button"; // the tile itself listens, so this is for keyboards
    const line = headline();
    head.classList.toggle("cheer", !!must().length && !left());
    head.append(make("b", "", line ?? "Chores"), ...(line ? [] : [make("span", "", `${left()} to do`)]));
    if (frame.rows < 4) head.hidden = !line;
    const list = make("div", "rows"), more = make("button", "more");
    more.type = "button";
    root.replaceChildren(head, list, more);

    // While people are ticking, everything stays where it is.
    const keys = state.rows.map(keyOf);
    if (!(fitted && Date.now() < stillUntil && fitted.all.join() === keys.join())) fitted = fit(head, list, more, keys);
    arrange(head, list, more, fitted);
  }
  function arrange(head, list, more, { scale, across, show }) {
    root.style.fontSize = `${scale}em`;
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
    const low = frame.rows < 5 && !head.hidden && count;
    more.textContent = low ? "" : said;
    more.hidden = !more.textContent;
    if (count) count.textContent = low && open ? (narrow ? `+${open}` : said) : `${left()} to do`;
  }
  /** As big as it goes, for reading across a room: large letters for a few chores, smaller for many. */
  function fit(head, list, more, all) {
    const em = frame.cell * 0.3;
    // On a phone a cell is tiny, and so is an em.
    const least = matchMedia("(pointer: coarse)").matches ? Math.max(1, 13 / em) : 1;
    const sizes = [2, 1.8, 1.6, 1.45, 1.3, 1.15, 1].filter((s) => s > least).concat(least);
    const fits = (tidy) => list.scrollHeight <= list.clientHeight + 1 && (!tidy || [...list.querySelectorAll(".title")].every((t) => !cut(t) && !broken(t)));
    const oneLine = () => [...list.querySelectorAll(".title")].every((t) => t.clientHeight < parseFloat(getComputedStyle(t).fontSize) * 2);
    const columns = frame.cols >= 10 && all.length > 2 ? [1, 2] : [1];
    const largest = (scales, good) => {
      for (const scale of scales) for (const across of columns) {
        const layout = { all, scale, across, show: all };
        arrange(head, list, more, layout);
        if (fits(good !== "cut") && (good !== "one line" || oneLine())) return layout;
      }
    };
    // Every title whole, on one line unless two lines make the letters a good deal larger. Then with long ones cut.
    const big = largest(sizes, "whole"), flat = big && largest(sizes.filter((s) => s >= big.scale * 0.8), "one line");
    const whole = flat ?? big ?? largest([least], "cut");
    if (whole) return whole;
    // Too many. What's done makes room first, then what can wait.
    const order = [...state.rows].sort((a, b) => isDone(a) - isDone(b)).map(keyOf);
    const across = columns.at(-1);
    for (let n = all.length - 1; n > 1; n--) {
      const layout = { all, scale: least, across, show: order.slice(0, n) };
      arrange(head, list, more, layout);
      if (fits(false)) return layout;
    }
    return { all, scale: least, across, show: order.slice(0, 1) };
  }
  /** Whether there's a third line, which isn't shown. Less than that is only a tall font. */
  const cut = (e) => e.scrollHeight - e.clientHeight > parseFloat(getComputedStyle(e).fontSize) / 2;
  /** Whether a word had to be cut in two. */
  const ruler = document.createElement("canvas").getContext("2d");
  function broken(e) {
    const s = getComputedStyle(e);
    ruler.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    return e.textContent.split(/\s+/).some((word) => ruler.measureText(word).width > e.clientWidth);
  }

  // ---- The page
  let fixing = null, wrongs = "";
  const top = make("div", "top"), body = make("div", "body");
  if (full) root.append(top, body);
  // On the finest grid a page has far more cells than it needs, so its letters can be larger.
  if (full && Math.min(frame.cols, frame.rows) >= 18) root.style.fontSize = "1.4em";

  function paintPage() { if (draft) { if (!body.querySelector(".edit")) paintEdit(); } else paintHome(); }

  function paintHome() {
    const add = button("main", () => open(), frame.cols < 8 ? "Add" : "Add a chore");
    top.replaceChildren(button("", () => frame.close(), "Back"), make("h1", "", "Chores"), make("span", "problem"), add);
    const at = body.scrollTop;
    const panels = make("div", "panels home");

    const today = make("section", "today", make("h2", "", "Today", make("small", "", says(state.today, { weekday: "long", day: "numeric", month: "long" }))));
    if (!state.chores) {
      today.append(make("p", "", "No chores yet. Pick one to start with, or press Add a chore for one of your own."),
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
  const refit = () => { fitted = null; if (!draft || !full) paint(); };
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
