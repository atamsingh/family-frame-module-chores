// Checks what the tile shows, with just enough of a browser to draw in. Nothing here has a size, so everything fits: how it
// looks at every size is for `npm run sizes` in the Family Frame repo. Run it with: node --test
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

class Node {
  constructor(tag = "") { this.tag = tag; this.kids = []; this.className = ""; this.dataset = {}; this.attributes = {}; this.style = { setProperty() {} }; this.hidden = false; this.on = {}; }
  get classList() {
    const has = (c) => this.className.split(" ").includes(c);
    return { contains: has, toggle: (c, on = !has(c)) => { this.className = this.className.split(" ").filter((x) => x && x !== c).concat(on ? c : []).join(" "); } };
  }
  append(...inside) { for (const x of inside.flat()) { const kid = typeof x === "string" ? Object.assign(new Node("#text"), { words: x }) : x; kid.parent = this; this.kids.push(kid); } }
  replaceChildren(...inside) { this.kids = []; this.append(...inside); }
  remove() { this.parent.kids = this.parent.kids.filter((k) => k !== this); }
  get firstChild() { return this.kids[0] ?? null; }
  get children() { return this.kids.filter((k) => k.tag !== "#text"); }
  get textContent() { return this.words ?? this.kids.map((k) => k.textContent).join(""); }
  set textContent(text) { this.replaceChildren(...(text ? [text] : [])); }
  get content() { return Object.assign(new Node(), { kids: [new Node("svg")] }); }
  get all() { return this.children.flatMap((k) => [k, ...k.all]); }
  /** Only the kinds of selector the views use: a tag, a class, or the two after each other. */
  querySelectorAll(selector) {
    const is = (e, one) => one.match(/^[a-z0-9]+|\.[a-z-]+/g).every((p) => (p[0] === "." ? e.classList.contains(p.slice(1)) : e.tag === p));
    return this.all.filter((e) => selector.split(",").some((s) => is(e, s.trim().split(" ").at(-1).replace(/:.*/, ""))));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  closest(selector) { return this.matches?.(selector) ? this : null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener() {}
  getRootNode() { return {}; }
  getContext() { return { measureText: () => ({ width: 0 }) }; }
  scrollHeight = 0; clientHeight = 0; scrollWidth = 0; clientWidth = 0;
}
globalThis.document = { createElement: (tag) => new Node(tag), fonts: { addEventListener() {}, removeEventListener() {} } };
globalThis.matchMedia = () => ({ matches: false });
globalThis.getComputedStyle = () => ({ fontSize: "10px", fontWeight: "400", fontFamily: "x" });
globalThis.addEventListener = globalThis.removeEventListener = () => {};

const { byPerson, comingUp, fairly, heading, mount, shorten, sized, until } = await import("./views.js");
const manifest = JSON.parse(await readFile(new URL("module.json", import.meta.url), "utf8"));

const TODAY = "2027-01-12"; // a Tuesday
const SAM = { id: "sam", name: "Sam" }, MAYA = { id: "maya", name: "Maya" }, ALEX = { id: "alex", name: "Alex" };
const empty = (more) => ({ today: TODAY, reload: 60_000, chores: 3, rows: [], next: null, coming: [], ...more });
const row = (chore, title, turn, more) => ({ chore, title, turn, due: TODAY, last: TODAY, late: 0, waits: false, done: false, by: null, tick: null, ...more });
const ELEVEN = ["Dishes", "Laundry", "Bins", "Plants", "Cat", "Table", "Desk", "Sink", "Stairs", "Towels", "Windows"].map((title, i) => ({ title, turn: ["sam", "maya", "alex"][i % 3] }));

/** The tile at a size, with what the server says. */
async function tile(size, state, { family = [SAM, MAYA, ALEX], touched = false, text } = {}) {
  const [cols, rows] = size.split("x").map(Number), el = new Node("div"), t = { calls: [], opened: [], asked: 0 };
  const done = await mount(el, {
    view: "today", cols, rows, cell: 90, text, people: () => family, onRefresh() {},
    face: (id) => (family.some((p) => p.id === id) ? Object.assign(new Node("i"), { className: "face", who: id }) : null),
    who: async () => { t.asked++; return SAM; }, pick: async () => null,
    openFull: (what) => t.opened.push(what),
    call: async (path, body) => {
      if (path === "state") return structuredClone(state);
      t.calls.push([path, body]);
      if (path === "tick") Object.assign(state.rows.find((r) => r.chore === body.chore), { done: body.done, tick: "t1" });
      return { tick: "t1", fresh: body.done };
    },
  });
  t.done = done;
  t.root = el.children.at(-1);
  t.text = t.root.textContent;
  t.find = (selector) => t.root.querySelectorAll(selector);
  t.words = (selector) => t.find(selector).map((e) => e.textContent);
  if (!touched) done(); // or its clock keeps this running
  return t;
}
const settle = () => new Promise((r) => setTimeout(r, 5));

// ---- What's coming, in words

test("days are named the way people say them", () => {
  assert.equal(heading("2027-01-13", TODAY), "Tomorrow");
  assert.equal(heading("2027-01-15", TODAY), "Friday");
  assert.match(heading("2027-01-30", TODAY), /Sat/);
  assert.equal(until("2027-01-17", TODAY), "any day until Sunday");
  assert.match(until("2027-01-24", TODAY), /24/); // there's a Sunday before it, so it says the date
  assert.equal(until(undefined, TODAY), "");
});

test("chores go to the people whose turn it is, in the family's order, and anyone's go last", () => {
  const chores = [{ title: "Bins" }, { title: "Laundry", turn: "maya" }, { title: "Dishes", turn: "sam" }, { title: "Cat", turn: "left" }];
  assert.deepEqual(byPerson(chores, [SAM, MAYA, ALEX]).map((g) => [g.who, g.chores.map((c) => c.title)]), [["sam", ["Dishes"]], ["maya", ["Laundry"]], [null, ["Bins", "Cat"]]]);
});

test("a list that's too long says how many more there are, and never hides just one", () => {
  assert.deepEqual(shorten([1, 2, 3], 3), { shown: [1, 2, 3], more: 0 });
  assert.deepEqual(shorten([1, 2, 3, 4], 3), { shown: [1, 2], more: 2 });
  assert.deepEqual(fairly([{ chores: [1, 2, 3] }, { chores: [4] }]), [1, 4, 2, 3]);
});

test("a server half from before 1.2 still gives the next chore", () => {
  assert.deepEqual(comingUp({ next: { title: "Bins", day: "2027-01-14", turn: "sam" } }), [{ day: "2027-01-14", chores: [{ title: "Bins", turn: "sam" }] }]);
  assert.deepEqual(comingUp({ next: null }), []);
  assert.deepEqual(comingUp({ next: { title: "Bins" }, coming: [] }), []);
});

// ---- The tile

const sizes = manifest.views[0].sizes;
/** Every size people can drag it to. */
const every = (() => {
  const [[w0, h0], [w1, h1]] = [manifest.views[0].min, manifest.views[0].max].map((s) => s.split("x").map(Number)), all = [];
  for (let w = w0; w <= w1; w++) for (let h = h0; h <= h1; h++) all.push(`${w}x${h}`);
  return all;
})();

test("the sizes people are offered are all between the smallest and the largest", () => {
  for (const s of sizes) assert.ok(every.includes(s), s);
  assert.ok(sizes.includes("12x2"));
});

test("a day without chores shows tomorrow's, and nothing that looks like it can be ticked", async () => {
  const t = await tile("12x4", empty({ coming: [{ day: "2027-01-13", chores: ELEVEN }] }));
  assert.match(t.text, /^Nothing to do todayTomorrow11 chores/);
  assert.deepEqual(t.words(".title").sort(), ELEVEN.map((c) => c.title).sort());
  assert.deepEqual(t.words(".who"), ["Sam", "Maya", "Alex"]);
  assert.equal(t.find(".box").length + t.find(".tick").length, 0);
  t.root.onclick({ target: new Node("div") });
  assert.equal(t.opened.length, 1);
});

test("at every size, a day without chores says so and never offers a tick", async () => {
  for (const coming of [[], [{ day: "2027-01-16", chores: [{ title: "Bins", turn: "maya" }] }], [{ day: "2027-01-13", chores: ELEVEN }, { day: "2027-01-14", chores: ELEVEN.slice(0, 2) }]]) for (const size of every) {
    const t = await tile(size, empty({ coming }));
    assert.match(t.text, /Nothing (to do )?today|All clear/, size);
    assert.equal(t.find(".tick").length, 0, size);
    if (coming.length) assert.match(t.text, /tomorrow|Saturday/i, size);
  }
});

test("one chore coming has its day, its name and who does it", async () => {
  const one = (chore) => tile("12x4", empty({ coming: [{ day: "2027-01-16", chores: [chore] }] }));
  let t = await one({ title: "Bins", turn: "maya" });
  assert.deepEqual([...t.words(".what"), ...t.words(".title")], ["Saturday", "Maya", "Bins"]);
  t = await one({ title: "Vacuum", last: "2027-01-17" });
  assert.deepEqual(t.words(".what"), ["Saturday", "Anyone's, any day until Sunday"]);
  assert.equal(t.find(".any").length, 1);
});

test("the day after is there too when there's room", async () => {
  const t = await tile("12x8", empty({ coming: [{ day: "2027-01-13", chores: ELEVEN.slice(0, 2) }, { day: "2027-01-15", chores: ELEVEN.slice(2, 4) }] }));
  assert.match(t.text, /Tomorrow/);
  assert.match(t.text, /Friday/);
});

test("a family of one doesn't see faces or names", async () => {
  const t = await tile("12x8", empty({ coming: [{ day: "2027-01-13", chores: [{ title: "Dishes", turn: "sam" }, { title: "Bins" }, { title: "Laundry", turn: "sam" }] }] }), { family: [SAM] });
  assert.deepEqual([t.find(".face").length, t.find(".any").length, t.find(".who").length], [0, 0, 0]);
  assert.deepEqual(t.words(".title"), ["Dishes", "Bins", "Laundry"]);
});

test("new views with an old server half show the next chore", async () => {
  const { coming, ...old } = empty({ next: { title: "Bins", day: "2027-01-14", turn: "sam" } });
  const t = await tile("6x4", old);
  assert.match(t.text, /Nothing to do today/);
  assert.match(t.text, /Thursday/);
  assert.match(t.text, /Bins/);
});

test("nothing coming, and no chores at all, say so", async () => {
  assert.match((await tile("6x4", empty())).text, /Nothing to do todayAnd nothing coming up/);
  const t = await tile("12x2", empty({ chores: 0 }));
  assert.match(t.text, /No chores yetAdd a chore/);
  t.find(".main")[0].onclick({ stopPropagation() {} });
  assert.deepEqual(t.opened, [{ add: true }]);
});

test("12x2 has every chore next to each other, and a tap ticks it and asks who", async () => {
  const state = { ...empty(), rows: [row("a", "Dishes", "sam", { late: 2 }), row("b", "Laundry", "maya"), row("c", "Bins", null), row("d", "Table", "alex", { done: true, by: "alex", tick: "t0" })] };
  delete state.coming;
  const t = await tile("12x2", state, { touched: true });
  assert.deepEqual(t.words(".title"), ["Dishes", "Laundry", "Bins", "Table"]);
  assert.match(t.text, /2 days late/);
  t.find(".tick")[1].onclick();
  await settle();
  assert.deepEqual(t.calls, [["tick", { chore: "b", due: TODAY, done: true }], ["by", { tick: "t1", by: "sam" }]]);
  assert.equal(t.asked, 1);
  assert.equal(t.find(".done").length, 2);
  t.done();
});

test("a late chore stays where it is when it's ticked, though the server puts it elsewhere", async () => {
  const state = { ...empty(), rows: [row("a", "Dishes", "sam", { late: 2 }), row("b", "Laundry", "maya"), row("c", "Bins", null)] };
  delete state.coming;
  const t = await tile("12x2", state, { touched: true });
  state.rows.push(state.rows.shift()); // what the server does with it once it's done
  state.rows[2].late = 0;
  t.find(".tick")[0].onclick();
  await settle();
  assert.deepEqual(t.words(".title"), ["Dishes", "Laundry", "Bins"]);
  assert.deepEqual(t.words(".note"), ["2 days late"]);
  t.done();
});

test("at every size, chores to do are shown or counted", async () => {
  const rows = ELEVEN.map((c, i) => row(`c${i}`, c.title, c.turn));
  for (const size of every) {
    const t = await tile(size, { ...empty(), rows });
    assert.ok(t.find(".tick").length === 11 || /^11to do/.test(t.text), `${size}: ${t.text}`);
  }
});

// ---- The size of the letters

test("smaller letters show more chores, and larger ones fewer, but never smaller letters", () => {
  // A tile with room for eight chores in letters of 1, half as many when they're twice as large. There are nine.
  const find = (by, scale, usual) => {
    if (usual) assert.equal(scale, usual.scale);
    return { scale: 1, letters: by, shown: Math.min(9, Math.floor(8 / by)) };
  };
  const enough = (found, usual) => found.shown >= usual.shown / 1.5;
  const at = (text) => sized(text, find, enough);
  assert.deepEqual([0.6, 0.8, 1, 1.2, 1.6].map((t) => at(t).shown), [9, 9, 8, 6, 6]);
  assert.deepEqual([0.6, 0.8, 1, 1.2, 1.6].map((t) => at(t).letters), [0.6, 0.8, 1, 1.2, 1.3]);
  const no = () => false, usual = { scale: 2, letters: 1 };
  assert.equal(sized(1.6, () => usual, no), usual, "when nothing larger will do, it's as it was");
  assert.deepEqual(sized(0.7, () => usual, no), { scale: 2, letters: 0.7 }, "and smaller can always be the same");
  assert.equal(sized(1.3, () => null, no), null);
  assert.equal(sized(0.6, () => usual, no, () => 0.8).letters, 0.8, "still readable on a phone");
});

test("a tile goes by the text size, and does without on an older frame", async () => {
  const rows = [row("a", "Dishes", "sam")], size = async (more) => (await tile("6x4", { ...empty(), rows }, more)).root.style.fontSize;
  assert.equal(await size(), "4em");
  assert.equal(await size({ text: 1 }), "4em");
  assert.equal(parseFloat(await size({ text: 0.5 })), 4 * 0.5 * 27);
});
