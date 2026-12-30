// What assistants can do, with a clock that stands still until it's told. Run it with: node --test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import start from "./server.js";

const MANIFEST = JSON.parse(readFileSync(new URL("./module.json", import.meta.url)));
const SAM = { id: "s", name: "Sam", color: "#b4552d" }, MAYA = { id: "m", name: "Maya", color: "#2d6ab4" };
const HELPS_SAM = { person: "s", name: "Claude" };

async function open({ kept = new Map(), family = [SAM, MAYA] } = {}) {
  const f = { kept, family, now: 0, refreshed: 0, broken: false };
  f.at = (text) => { f.now = Date.parse(`${text}:00-05:00`); return f; };
  f.at("2027-01-12T09:00"); // a Tuesday
  const write = async (change) => { await new Promise((r) => setImmediate(r)); if (f.broken) throw new Error("password=secret"); change(); };
  f.server = await start({
    store: {
      get: async (key) => structuredClone(kept.get(key)),
      put: (key, value) => write(() => kept.set(key, structuredClone(value))),
      list: async () => [...kept].map(([key, value]) => ({ key, value: structuredClone(value) })),
      delete: (key) => write(() => kept.delete(key)),
    },
    people: async () => f.family,
    timezone: async () => "America/New_York",
    refresh: () => f.refreshed++,
  }, () => f.now);
  f.view = async (path, body) => (await f.server.fetch(new Request(`http://frame/${path}`, body && { method: "POST", body: JSON.stringify(body) }))).json();
  f.act = (id, input = {}, by = HELPS_SAM) => f.server.actions[id](input, by);
  f.add = async (title, when, more) => (f.now++, await f.act("add", { title, ...when, ...more })).chore.id;
  f.due = async (from, to) => (await f.act("due", { from, to })).chores.map((c) => [c.title, c.due, c.turn, c.done]);
  f.wall = async () => (await f.view("state")).rows.map((r) => [r.title, r.due, r.done, r.by]);
  return f;
}
const daily = { repeat: "days" }, fridays = { repeat: "weekdays", weekdays: ["Friday"] };

test("there's a function for every action, and nothing else", async () => {
  assert.deepEqual(Object.keys((await open()).server.actions).sort(), MANIFEST.actions.map((a) => a.id).sort());
});

test("a new chore says how it comes round and who's next, and the wall shows it", async () => {
  const f = await open();
  const { chore, already_there } = await f.act("add", { title: " Take out  the bins ", ...fridays, every: 2, people: ["m", "s"] });
  assert.deepEqual([chore, already_there], [{
    id: chore.id, title: "Take out the bins", how_often: "Every 2 weeks on Friday", start: "2027-01-12", people: ["Maya", "Sam"], next: { due: "2027-01-15", turn: "Maya" },
  }, false]);
  await f.add("Dishes", daily);
  assert.deepEqual(await f.wall(), [["Dishes", "2027-01-12", false, null]]);
  assert.deepEqual((await f.view("state?page=1")).week.map((c) => [c.id, c.words]).at(0), [chore.id, "Every 2 weeks on Friday"]);
  assert.equal(f.refreshed, 2);
});

test("every way to come round", async () => {
  const f = await open();
  const say = async (when) => (await f.act("add", { title: JSON.stringify(when).slice(0, 80), ...when })).chore;
  assert.equal((await say(daily)).how_often, "Every day");
  assert.equal((await say({ repeat: "days", every: 3 })).how_often, "Every 3 days");
  assert.equal((await say({ repeat: "weekdays", weekdays: ["Friday", "Monday"] })).how_often, "Every Monday and Friday");
  assert.deepEqual((await say({ repeat: "week" })).next, { due: "2027-01-12", until: "2027-01-17", turn: "anyone" });
  assert.equal((await say({ repeat: "month", day_of_month: 31 })).next.due, "2027-01-31");
  assert.equal((await say({ repeat: "once", start: "2027-01-20" })).next.due, "2027-01-20");
});

test("what doesn't go together is said, not guessed", async () => {
  const f = await open();
  for (const [when, words] of [
    [{ repeat: "weekdays" }, /at least one day/], [{ repeat: "week", weekdays: ["Monday"] }, /repeat has to be "weekdays"/], [{ repeat: "days", day_of_month: 1 }, /repeat has to be "month"/],
    [{ repeat: "month" }, /from 1 to 31/], [{ repeat: "month", day_of_month: 1, every: 2 }, /every doesn't work/], [{ repeat: "week", every: 13 }, /1 to 12 weeks/],
  ]) await assert.rejects(f.act("add", { title: "X", ...when }), words);
  await assert.rejects(f.act("add", { title: " ", ...daily }), /a name/);
  assert.equal(f.kept.size, 0);
});

test("adding the same chore again is harmless", async () => {
  const f = await open();
  const id = await f.add("Dishes", daily, { people: ["s", "m"] });
  const again = await f.act("add", { title: "dishes", ...daily, people: ["s", "m"] });
  assert.deepEqual([again.chore.id, again.already_there, f.kept.size], [id, true, 1]);
  await f.add("Dishes", fridays); // the same name for something else is fine
  assert.equal(f.kept.size, 2);
  const lamp = await f.add("Fix the lamp", { repeat: "once" });
  await f.act("tick", { chores: [lamp], done: true });
  assert.notEqual(await f.add("Fix the lamp", { repeat: "once" }), lamp); // it broke again
});

test("what's to do today, with what's late, and on days to come", async () => {
  const f = await open();
  await f.add("Dishes", daily, { people: ["s", "m"] });
  await f.add("Bins", { repeat: "weekdays", weekdays: ["Monday"] }, { start: "2027-01-01" });
  await f.add("Plants", { repeat: "week" });
  await f.add("Filter", fridays, { people: ["m"], start: "2027-01-20" });
  f.at("2027-01-19T09:00"); // Monday's bins are a day late
  const { today, chores } = await f.act("due");
  assert.deepEqual([today, chores.map((c) => [c.title, c.due, c.until, c.days_late, c.turn])], ["2027-01-19", [
    ["Bins", "2027-01-18", undefined, 1, "anyone"], ["Dishes", "2027-01-19", undefined, undefined, "Maya"], ["Plants", "2027-01-18", "2027-01-24", undefined, "anyone"],
  ]]);
  assert.deepEqual((await f.act("due")).chores.map((c) => c.chore), (await f.view("state")).rows.map((r) => r.chore));
  assert.deepEqual(await f.due("2027-01-22"), [["Plants", "2027-01-18", "anyone", false], ["Dishes", "2027-01-22", "Sam", false], ["Filter", "2027-01-22", "Maya", false]]);
  // One for any day of the week is in it once, and the next week's too.
  assert.deepEqual((await f.due(undefined, "2027-01-26")).filter(([t]) => t === "Plants").map((c) => c[1]), ["2027-01-18", "2027-01-25"]);
  await assert.rejects(f.act("due", { from: "2027-01-22", to: "2027-01-20" }), /before the first/);
  for (const days of [{ from: "2026-01-01" }, { to: "2027-03-01" }]) await assert.rejects(f.act("due", days), /from 2026-12-15 to 2027-02-02/);
});

test("who did what on days before", async () => {
  const f = await open();
  const id = await f.add("Dishes", daily);
  await f.act("tick", { chores: [id], done: true, who: "m" });
  f.at("2027-01-13T09:00");
  assert.deepEqual(await f.act("due", { from: "2027-01-12", to: "2027-01-12" }), { today: "2027-01-13", chores: [], was_done: [{ title: "Dishes", on: "2027-01-12", by: "Maya" }] });
  assert.equal((await f.act("due")).was_done, undefined);
});

test("a long list is cut, and says so", async () => {
  const f = await open();
  for (let i = 0; i < 30; i++) await f.add(`Chore ${i}`, daily);
  const r = await f.act("due", { to: "2027-01-26" });
  assert.deepEqual([r.chores.length, r.note], [300, "There's more than this. Ask for fewer days."]);
});

test("done, by the person it helps or by who it says, and not done after all", async () => {
  const f = await open();
  const [dishes, plants] = [await f.add("Dishes", daily, { people: ["m"] }), await f.add("Plants", { repeat: "week" })];
  assert.deepEqual((await f.act("tick", { chores: [dishes, plants], done: true })).chores[0], { chore: dishes, title: "Dishes", due: "2027-01-12", done: true, done_on: "2027-01-12", done_by: "Sam" });
  assert.deepEqual((await f.wall()).map((r) => r.slice(2)), [[true, "s"], [true, "s"]]);
  // Again, for someone else's assistant: whoever did it keeps it, unless it's put right.
  assert.equal((await f.act("tick", { chores: [dishes], done: true }, { person: "m" })).chores[0].done_by, "Sam");
  assert.equal((await f.act("tick", { chores: [dishes], done: true, who: "m" })).chores[0].done_by, "Maya");
  assert.deepEqual((await f.wall())[0], ["Dishes", "2027-01-12", true, "m"]);
  for (let i = 0; i < 2; i++) assert.deepEqual((await f.act("tick", { chores: [dishes, plants], done: false })).chores.map((c) => [c.done, c.done_by]), [[false, undefined], [false, undefined]]);
  assert.deepEqual((await f.wall()).map((r) => r[2]), [false, false]);
});

test("one that was done earlier this week is still the one that's meant", async () => {
  const f = await open();
  const id = await f.add("Plants", { repeat: "week" });
  await f.act("tick", { chores: [id], done: true });
  f.at("2027-01-14T09:00");
  assert.equal((await f.act("tick", { chores: [id], done: true })).chores[0].done_on, "2027-01-12");
  await f.act("tick", { chores: [id], done: false });
  assert.deepEqual(await f.wall(), [["Plants", "2027-01-12", false, null]]);
});

test("another time than the one that's waiting needs its day, and it's all or none", async () => {
  const f = await open();
  const [dishes, bins] = [await f.add("Dishes", daily), await f.add("Bins", fridays)];
  await assert.rejects(f.act("tick", { chores: [dishes, bins], done: true }), /"Bins" isn't due yet, so nothing was changed.*2027-01-15/);
  assert.equal((await f.wall())[0][2], false);
  await assert.rejects(f.act("tick", { chores: [bins], done: true, due: "2027-01-14" }), /isn't due on 2027-01-14/);
  await assert.rejects(f.act("tick", { chores: [dishes], done: true, due: "2027-02-01" }), /14 days early/);
  await assert.rejects(f.act("tick", { chores: ["nope"], done: true }), /"nope".*chores_list/);
  await f.act("tick", { chores: [bins], done: true, due: "2027-01-15" });
  assert.deepEqual(await f.due("2027-01-15"), [["Dishes", "2027-01-15", "anyone", false], ["Bins", "2027-01-15", "anyone", true]]);
  // Yesterday's, that nobody ticked.
  f.at("2027-01-13T09:00");
  assert.equal((await f.act("tick", { chores: [dishes], done: true, due: "2027-01-12" })).chores[0].due, "2027-01-12");
  f.at("2027-04-01T09:00");
  await assert.rejects(f.act("tick", { chores: [dishes], done: true, due: "2027-01-14" }), /too long ago/);
});

test("changes only what it's given", async () => {
  const f = await open();
  const id = await f.add("Bins", { ...fridays, every: 2 }, { people: ["s", "m"] });
  await f.act("tick", { chores: [id], done: true, due: "2027-01-15" }); // so Maya is next
  assert.deepEqual((await f.act("change", { id, title: "Bins out" })).chore, { id, title: "Bins out", how_often: "Every 2 weeks on Friday", start: "2027-01-12", people: ["Maya", "Sam"], next: { due: "2027-01-29", turn: "Maya" } });
  assert.equal((await f.act("change", { id, weekdays: ["Thursday", "Friday"] })).chore.how_often, "Every 2 weeks on Thursday and Friday");
  assert.equal((await f.act("change", { id, every: 1 })).chore.how_often, "Every Thursday and Friday");
  assert.equal((await f.act("change", { id, repeat: "days" })).chore.how_often, "Every day");
  assert.deepEqual((await f.act("change", { id, people: ["s"] })).chore.people, ["Sam"]);
  assert.equal((await f.act("change", { id, people: [] })).chore.people, "anyone");
  assert.equal((await f.act("change", { id, start: "2027-01-14" })).chore.next.due, "2027-01-14");
  await assert.rejects(f.act("change", { id, weekdays: ["Monday"] }), /repeat has to be "weekdays"/);
  await assert.rejects(f.act("change", { id, repeat: "once" }), /with start/);
  await assert.rejects(f.act("change", { id }), /what to change/);
  await assert.rejects(f.act("change", { id: "nope", title: "x" }), /"nope".*chores_list/);
});

test("lists every chore but the ones that are over", async () => {
  const f = await open();
  await f.add("Dishes", daily, { people: ["s"] });
  const lamp = await f.add("Fix the lamp", { repeat: "once" });
  assert.deepEqual((await f.act("list")).chores.map((c) => c.title), ["Dishes", "Fix the lamp"]);
  await f.act("tick", { chores: [lamp], done: true });
  assert.deepEqual((await f.act("list")).chores.map((c) => [c.title, c.next.due]), [["Dishes", "2027-01-12"]]);
});

test("removes several, what's gone already is fine, and what was done stays", async () => {
  const f = await open();
  const [a, b] = [await f.add("A", daily), await f.add("B", daily)];
  await f.act("tick", { chores: [a], done: true });
  assert.deepEqual(await f.act("remove", { ids: [a, "nope"] }), { removed: ["A"], not_there: ["nope"] });
  assert.deepEqual(await f.act("remove", { ids: [a] }), { removed: [], not_there: [a] });
  assert.deepEqual([(await f.wall()).map((r) => r[0]), (await f.view("state?page=1")).log.length], [["B"], 1]);
  assert.ok(b);
});

test("an assistant and a screen at the same time don't undo each other", async () => {
  const f = await open();
  const id = await f.add("Dishes", daily, { people: ["s", "m"] });
  await Promise.all([
    f.act("change", { id, title: "Wash up" }), f.act("change", { id, people: ["m"] }), f.view("tick", { chore: id, due: "2027-01-12", done: true }), f.act("tick", { chores: [id], done: true }),
    f.add("Bins", fridays), f.act("add", { title: "Bins", ...fridays }),
  ]);
  const { chores } = await f.act("list");
  assert.deepEqual(chores.map((c) => [c.title, c.people]), [["Wash up", ["Maya"]], ["Bins", "anyone"]]);
  assert.equal([...f.kept.keys()].filter((k) => k.startsWith("done:")).length, 1);
});

test("someone who left has no name, and everything is there after a restart", async () => {
  const f = await open();
  const id = await f.add("Dishes", daily, { people: ["m", "s"] });
  await f.act("tick", { chores: [id], done: true, who: "m" });
  const g = await open({ kept: f.kept, family: [SAM] });
  assert.deepEqual((await g.act("due")).chores, [{ chore: id, title: "Dishes", due: "2027-01-12", turn: "Sam", done: true, done_by: undefined }]);
});

test("when saving fails it says so, without what went wrong inside", async (t) => {
  t.mock.method(console, "error", () => {});
  const f = await open();
  f.broken = true;
  await assert.rejects(f.act("add", { title: "Dishes", ...daily }), { message: "That didn't work. Try again in a moment." });
  f.broken = false;
  assert.ok(await f.add("Dishes", daily));
});
