// Checks what the tile shows, with just enough of a browser to draw in. Every letter is half as wide as it's high, and a cell is 90
// pixels. How it looks at every size is for `npm run sizes` in the Family Frame repo. Run it with: node --test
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
  getContext() { return { measureText: (text) => ({ width: text.length * 50 }) }; }
  scrollHeight = 0; clientHeight = 0; scrollWidth = 0; clientWidth = 0;
}
globalThis.document = { createElement: (tag) => new Node(tag), fonts: { addEventListener() {}, removeEventListener() {} } };
globalThis.matchMedia = () => ({ matches: false });
globalThis.getComputedStyle = () => ({ fontSize: "10px", fontWeight: "400", fontFamily: "x" });
globalThis.addEventListener = globalThis.removeEventListener = () => {};

const { byPerson, comingUp, firstOf, groupsOf, heading, mount, until, arrange, grow, largest, linesOf, measure, STEPS, zoomed } = await import("./views.js");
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

test("what comes nearly every day is there once, after the days, under how often that is", () => {
  const daily = (title, turn, more) => ({ title, turn, often: { how: "Every day" }, ...more });
  const soon = [
    { day: "2027-01-13", chores: [daily("Dishes", "maya", { often: { how: "Every day", turns: ["maya", "sam"] } }), { title: "Bins", turn: "sam" }, daily("Cat", "sam")] },
    { day: "2027-01-14", chores: [{ title: "Dishes", turn: "sam", again: true }] },
    { day: "2027-01-15", chores: [{ title: "Windows" }], more: 2 },
  ];
  assert.deepEqual(groupsOf(soon, TODAY, [SAM, MAYA]).map((g) => [g.name, g.chores.map((c) => c.title), g.more]), [["Tomorrow", ["Bins"], 0], ["Friday", ["Windows"], 2], ["Every day", ["Cat", "Dishes"], 0]]);
});

test("a day that's coming is there whole or not at all, except the first, which says how many more there are", () => {
  const day = (name, titles, more = 0) => ({ name, chores: titles.map((title) => ({ title })), more }), groups = [day("Tomorrow", ["a", "b", "c", "d"]), day("Friday", ["e", "f"])];
  const at = (n, of = groups) => firstOf(of, n)?.map((g) => [g.name, g.chores.length, g.more]) ?? null;
  assert.deepEqual(at(6), [["Tomorrow", 4, 0], ["Friday", 2, 0]]);
  assert.equal(at(5), null);
  assert.deepEqual(at(4), [["Tomorrow", 4, 0]]);
  assert.equal(at(3), null, "never \"and 1 more\" where that one would fit");
  assert.deepEqual(at(2), [["Tomorrow", 2, 2]]);
  assert.deepEqual(at(1, [day("Tomorrow", ["a", "b"], 5)]), [["Tomorrow", 1, 6]]);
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
  assert.match(t.text, /^Nothing to do todayTomorrow/);
  assert.deepEqual(t.words(".words").sort(), ELEVEN.map((c) => c.title).sort());
  assert.deepEqual(t.find(".face").map((f) => f.who), ["sam", "sam", "sam", "sam", "maya", "maya", "maya", "maya", "alex", "alex", "alex"], "by whose turn it is");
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
  assert.deepEqual([...t.words(".group"), ...t.words(".words"), t.find(".face")[0].who], ["Saturday", "Bins", "maya"]);
  t = await one({ title: "Vacuum", last: "2027-01-17" });
  assert.deepEqual([...t.words(".group"), ...t.words(".small")], ["Saturday", "any day until Sunday"]);
  assert.equal(t.find(".any").length, 1);
});

test("the day after is there too when there's room", async () => {
  const t = await tile("12x8", empty({ coming: [{ day: "2027-01-13", chores: ELEVEN.slice(0, 2) }, { day: "2027-01-15", chores: ELEVEN.slice(2, 4) }] }));
  assert.match(t.text, /Tomorrow/);
  assert.match(t.text, /Friday/);
});

test("a family of one doesn't see faces or names", async () => {
  const t = await tile("12x8", empty({ coming: [{ day: "2027-01-13", chores: [{ title: "Dishes", turn: "sam" }, { title: "Bins" }, { title: "Laundry", turn: "sam" }] }] }), { family: [SAM] });
  assert.deepEqual([t.find(".face").length, t.find(".any").length], [0, 0]);
  assert.deepEqual(t.words(".words"), ["Dishes", "Bins", "Laundry"]);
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
  assert.deepEqual(t.words(".words"), ["Dishes", "Laundry", "Bins", "Table"]);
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
  assert.deepEqual(t.words(".words"), ["Dishes", "Laundry", "Bins"]);
  assert.deepEqual(t.words(".note"), ["2 days late"]);
  t.done();
});

test("at every size, chores to do are shown or counted", async () => {
  const rows = ELEVEN.map((c, i) => row(`c${i}`, c.title, c.turn));
  for (const size of every) {
    const t = await tile(size, { ...empty(), rows }), shown = t.find(".tick").length, more = /and (\d+) more|(\d+) more|\+(\d+)/.exec(t.text)?.slice(1).find(Boolean) ?? 0;
    assert.ok(shown + +more === 11 || /^11to do/.test(t.text), `${size}: ${t.text}`);
    // Any tile with room for a heading and a few rows has more than that.
    const [w, h] = size.split("x").map(Number);
    if (w > 5 && h > 3) assert.equal(shown, 11, size);
    if (w > 2 && h > 2) assert.ok(shown > 3, size);
  }
});

// ---- Today and what's coming

const WEEK = [{ day: "2027-01-13", chores: [{ title: "Sheets", turn: "maya" }] }, { day: "2027-01-15", chores: [{ title: "Lawn", turn: "sam" }, { title: "Plants" }] }];
const today = (n, more) => ({ ...empty(), rows: ELEVEN.slice(0, n).map((c, i) => row(`c${i}`, c.title, c.turn)), coming: WEEK, ...more });

test("with room for both, what's coming is next to today's, or under them in a tall tile, and can't be ticked", async () => {
  for (const [size, place] of [["12x6", "beside"], ["12x12", "beside"], ["8x6", "beside"], ["6x12", "below"], ["6x8", "below"]]) {
    const t = await tile(size, today(6));
    assert.ok(t.root.classList.contains(place), size);
    assert.match(t.text, /^Today6 to do.*Coming upTomorrow.*Sheets.*Friday.*Lawn.*Plants$/, size);
    assert.equal(t.find(".tick").length, 6, size);
  }
});

test("today goes first: it has the whole tile when nothing is coming, or only what comes every day, or when it needs it all", async () => {
  const daily = [{ day: "2027-01-13", chores: [{ title: "Dishes", turn: "sam", often: { how: "Every day" } }] }];
  for (const state of [today(4, { coming: [] }), today(4, { coming: daily })]) {
    const t = await tile("12x8", state);
    assert.match(t.text, /^Chores4 to do/);
    assert.equal(t.find(".extra").length, 0);
  }
  const many = Array.from({ length: 60 }, (_, i) => row(`m${i}`, `Errand ${i}`, "sam"));
  assert.equal((await tile("12x8", { ...today(0), rows: many })).find(".extra").length, 0);
  for (const size of every) {
    const t = await tile(size, today(9)), extra = t.find(".extra").length;
    if (extra) assert.equal(t.find(".tick").length, 9, size);
  }
});

test("a chore that several people do every day has who's next in front, and the others after it", async () => {
  const coming = [{ day: "2027-01-13", chores: [{ title: "Dishes", turn: "maya", often: { how: "Every day", turns: ["maya", "alex", "gone", "sam"] } }, { title: "Bins" }] }];
  const t = await tile("12x8", today(1, { coming })), line = t.find(".extra")[0].querySelectorAll(".item").at(-1);
  assert.deepEqual(line.querySelectorAll(".face").map((f) => f.who), ["maya", "alex", "sam"]);
});

test("a server half from before 1.4 doesn't say what's coming on a day with chores, and that's fine", async () => {
  const { coming, ...old } = today(3, { next: { title: "Bins", day: "2027-01-14", turn: "sam" } });
  assert.match((await tile("12x8", old)).text, /^Chores3 to do/);
});

// ---- How a list fits its tile. The same in Chores, Groceries and Notes, like the code it checks.

/** Blocks with words of so many letters, each half an em wide. */
const block = (text, more) => ({ space: 0.25, words: text.split(" ").map((w) => ({ wide: w.length / 2, long: w.length > 17 })), side: 2, text, ...more });
const rowsOf = (...texts) => (n) => texts.slice(0, n).map((t) => block(t));
const space = (width, height, letters = 20) => ({ width, height, letters, least: 44 });
const textOf = (layout) => layout.cols.map((col) => col.map((b) => b.text));

test("words go on on the next line where they don't fit, and only one that's too wide is broken in two", () => {
  const words = block("take out the bins");
  assert.deepEqual(linesOf(words, 20), { lines: 1, broken: false });
  assert.deepEqual(linesOf(words, 4), { lines: 2, broken: false });
  assert.deepEqual(linesOf(words, 1), { lines: 8, broken: true });
  assert.equal(linesOf(block("supercalifragilistic"), 5).broken, false, "a very long one may be broken anywhere");
});

test("a list takes as few columns as it needs to be there whole", () => {
  const list = { total: 6, variants: [rowsOf("One", "Two", "Three", "Four", "Five", "Six")] };
  assert.deepEqual(textOf(arrange(list, space(400, 280))), [["One", "Two", "Three", "Four", "Five", "Six"]]);
  assert.deepEqual(textOf(arrange(list, space(400, 140))), [["One", "Two", "Three"], ["Four", "Five", "Six"]]);
  assert.equal(arrange({ ...list, columns: 2 }, space(900, 280)).cols.length, 2, "or more, when one would be too wide");
});

test("columns are as wide as what's in them where equal ones are too narrow", () => {
  const list = { total: 4, variants: [rowsOf("Cat", "Dog", "Empty the dishwasher", "Vacuum the staircase")] };
  const { widths, cols, lines } = arrange(list, space(360, 100));
  assert.equal(cols.length, 2);
  assert.ok(widths[1] > widths[0] * 1.5);
  assert.deepEqual(lines, [1, 1, 1, 1]);
});

test("a heading is never left at the end of a column, and a short group stays together", () => {
  const head = (text) => block(text, { head: true, side: 0 });
  const all = [head("Dairy"), block("Milk"), block("Eggs"), block("Cream"), head("Bakery"), block("Bread"), block("Rolls")];
  for (let height = 90; height < 400; height += 5) {
    const layout = arrange({ total: 5, variants: [(n) => (n === 5 ? all : null)] }, space(600, height));
    for (const col of layout?.cols ?? []) assert.ok(!col.at(-1).head, `${height}`);
  }
  assert.deepEqual(textOf(arrange({ total: 5, variants: [() => all] }, space(600, 190))), [["Dairy", "Milk", "Eggs", "Cream"], ["Bakery", "Bread", "Rolls"]]);
});

test("whatever is in a list and however large its tile is, nothing sticks out and no heading is by itself", () => {
  let seed = 7;
  const any = (n) => (seed = (seed * 16807) % 2147483647) % n, word = () => "x".repeat(1 + any(any(6) ? 9 : 30));
  for (let round = 0; round < 1500; round++) {
    const all = Array.from({ length: 1 + any(30) }, (_, i) => ({ head: !(i % (2 + any(4))), text: Array.from({ length: 1 + any(any(4) ? 3 : 12) }, word).join(" ") }));
    const blocks = (heads) => (n) => { let left = n; const out = all.flatMap((b) => [...(heads && b.head && left ? [block("Heading", { head: true, side: 0 })] : []), ...(left-- > 0 ? [block(b.text)] : [])]); return out; };
    const room = space(100 + any(1200), 50 + any(1000), 14 + any(40)), layout = arrange({ total: all.length, variants: [blocks(true), blocks(false)] }, room);
    if (!layout) continue;
    assert.ok(layout.high <= room.height + 0.01 && layout.air >= 0, `${round}`);
    assert.ok(layout.widths.reduce((a, b) => a + b, 0) <= room.width + 0.01, `${round}`);
    assert.ok(layout.cols.every((col) => col.length && !col.at(-1).head), `${round}`);
    assert.equal(layout.cols.flat().filter((b) => !b.head).length, layout.shown);
  }
});

test("when not everything fits it's as much as there's room for, each on one line", () => {
  const texts = Array.from({ length: 30 }, (_, i) => `Thing ${i}`), layout = arrange({ total: 30, variants: [rowsOf(...texts)] }, space(300, 220));
  assert.deepEqual([layout.shown, layout.whole, layout.cols.length], [10, false, 2]);
  const long = arrange({ total: 3, variants: [rowsOf("Take the old newspapers and the empty bottles to the big green container", "Dishes", "Laundry")] }, space(200, 150));
  assert.deepEqual([long.shown, long.cut, long.stop], [3, true, 2], "a long one is cut before the others are left out");
});

test("what a row has goes before the row does", () => {
  const plain = rowsOf("One", "Two", "Three"), full = (n) => plain(n).map((b) => ({ ...b, small: 1, side: 6 }));
  const list = { total: 3, variants: [full, plain] };
  assert.equal(arrange({ ...list }, space(400, 400)).variant, 0);
  const tight = arrange({ total: 3, variants: [(n) => full(n).map((b) => ({ ...b, side: 18 })), plain] }, space(300, 140));
  assert.deepEqual([tight.variant, tight.shown], [1, 3]);
});

test("letters grow only when everything is still there, on as many lines", () => {
  const list = (texts) => (step) => arrange({ total: texts.length, variants: [rowsOf(...texts)] }, { ...space(400, 300), letters: step * 27 });
  assert.equal(grow(list(["Cat"]), largest(1)).step, 3.2);
  const four = grow(list(["Dishes", "Laundry", "Bins", "Cat"]), largest(4));
  assert.ok(four.step > 1 && four.shown === 4);
  assert.equal(grow(list(Array.from({ length: 20 }, (_, i) => `Thing ${i}`)), largest(20)).step, STEPS.at(-1), "no room to grow");
  assert.ok(grow(list(["Empty the dishwasher", "Cat"]), largest(2)).lines.every((n) => n === 1));
  for (let n = 1; n < 40; n++) assert.ok(largest(n) >= largest(n + 1));
});

test("smaller letters are as small as someone asks, and larger ones go as far as a third of the rows still fits", () => {
  const texts = Array.from({ length: 12 }, (_, i) => `Thing ${i}`), look = (zoom) => arrange({ total: 12, variants: [rowsOf(...texts)] }, { width: 200, height: 300, letters: 20 * zoom, least: 44 * Math.min(1, zoom) });
  const at = (text) => zoomed(text, look(1), look), all = [60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160].map((p) => at(p / 100));
  assert.equal(at(0.6).letters, 12);
  assert.ok(at(0.6).shown > look(1).shown);
  for (const [i, x] of all.entries()) if (i) assert.ok(x.letters >= all[i - 1].letters && x.shown <= all[i - 1].shown, `${i}`);
  assert.ok(all.at(-1).shown >= look(1).shown / 3);
  assert.equal(zoomed(1.6, look(1), (zoom) => (zoom > 1.2 ? null : look(zoom))).letters, 24);
  assert.equal(zoomed(1.3, null, () => null), null);
});

test("rows can be pressed: 44 pixels on a wall, and never under 32 for a finger", () => {
  const box = {}, at = (cell, zoom, finger) => measure({ cols: 6, rows: 4, cell }, box, zoom, finger);
  assert.ok(at(90, 1, false).row >= 44 && at(90, 1, true).row >= 44);
  assert.ok(at(90, 0.6, true).row >= 32 && at(40, 1, true).row >= 32);
  assert.ok(at(60, 1, true).letters(STEPS.at(-1)) >= 15, "readable on a phone");
  assert.ok(at(90, 1, false).letters(STEPS.at(-1)) >= 20);
});
// ---- Until here it's the same in all three

// ---- The size of the letters in a tile

test("a tile goes by the text size, and does without on an older frame", async () => {
  const rows = [row("a", "Dishes", "sam")], size = async (more) => parseFloat((await tile("6x4", { ...empty(), rows }, more)).find(".columns")[0].style.fontSize);
  const usual = await size();
  assert.ok(usual > 40, "one chore is large");
  assert.equal(await size({ text: 1 }), usual);
  assert.equal(await size({ text: 0.5 }), usual / 2);
});
