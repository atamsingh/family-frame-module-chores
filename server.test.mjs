// Checks the server half without a frame, with a clock that stands still until it's told. Run it with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import start, { AHEAD, KEEP, SOON, checkRepeat, current, dayIn, inWords, rounds, toDay, toText, turnOf, untilTomorrow, weekday } from "./server.js";

const ZONE = "America/New_York";
const SAM = { id: "sam", name: "Sam", color: "#b4552d" }, KIM = { id: "kim", name: "Kim", color: "#2d6ab4" }, ANA = { id: "ana", name: "Ana", color: "#3f7d3a" };

/** A copy with its fields in another order, which is what comes back from the frame's database after a restart. */
const stored = (v) => (Array.isArray(v) ? v.map(stored) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map((k) => [k, stored(v[k])])) : v);

/** A frame with a family, a time zone and a clock. `at("2027-01-12T09:00")` is New York's winter time. */
async function open({ kept = new Map(), family = [SAM, KIM, ANA], zone = ZONE, slow = false } = {}) {
  const f = { kept, family, zone, now: 0, refreshed: 0, writes: 0, broken: false };
  f.at = (text, offset = "-05:00") => { f.now = Date.parse(`${text}:00${offset}`); return f; };
  f.at("2027-01-12T09:00"); // a Tuesday
  const wait = () => (slow ? new Promise((r) => setTimeout(r, Math.random() * 3)) : null);
  const write = async (change) => { await wait(); if (f.broken) throw new Error("no database"); f.writes++; change(); };
  const server = await start({
    store: {
      get: async (key) => structuredClone(kept.get(key)),
      put: (key, value) => write(() => kept.set(key, stored(value))),
      list: async () => { await wait(); return [...kept].map(([key, value]) => ({ key, value: structuredClone(value) })); },
      delete: (key) => write(() => kept.delete(key)),
    },
    people: async () => f.family,
    timezone: async () => f.zone,
    refresh: () => f.refreshed++,
  }, () => f.now);
  f.call = async (path, body) => {
    const r = await server.fetch(new Request(`http://frame/${path}`, body && { method: "POST", body: JSON.stringify(body) }));
    return { status: r.status, ...(await r.json()) };
  };
  let made = 0;
  f.add = async (title, repeat, more = {}) => {
    const id = `chore${String(++made + kept.size).padStart(5, "0")}`;
    const r = await f.call("save", { id, isNew: true, title, repeat, people: [], start: "2027-01-12", ...more });
    assert.equal(r.error, undefined);
    return id;
  };
  f.edit = async (id, change) => f.call("save", { ...(await f.page()).week.find((c) => c.id === id), ...change, id });
  f.state = () => f.call("state");
  f.page = () => f.call("state?page=1");
  f.rows = async () => (await f.state()).rows;
  f.row = async (id) => (await f.rows()).find((r) => r.chore === id);
  /** What a tap does, with the answer to "Who's this?". */
  f.tick = async (id, by, due) => {
    const r = await f.call("tick", { chore: id, due: due ?? (await f.row(id)).due, done: true });
    if (by && r.fresh) await f.call("by", { tick: r.tick, by });
    return r;
  };
  return f;
}
const daily = { kind: "days", every: 1 }, tuesdays = { kind: "weekdays", days: [1], every: 1 };
const dues = (repeat, from, count) => { const r = rounds(repeat, toDay(from)); return Array.from({ length: count }, (_, n) => toText(r.at(n).from)); };

// ---- Days

test("days go to text and back, and dates that don't exist are refused", () => {
  for (const d of ["2027-01-12", "2028-02-29", "1999-12-31", "2100-03-01"]) assert.equal(toText(toDay(d)), d);
  for (const d of ["2027-02-29", "2027-13-01", "2027-1-1", "", null, "tomorrow", "2027-00-10"]) assert.equal(toDay(d), null);
  assert.equal(weekday(toDay("2027-01-11")), 0);
  assert.equal(weekday(toDay("2027-01-17")), 6);
  assert.equal(weekday(toDay("1969-12-31")), 2);
});

test("it's the family's day, wherever the server is", () => {
  const moment = Date.parse("2027-01-12T03:30:00Z");
  assert.equal(toText(dayIn("America/New_York", moment)), "2027-01-11");
  assert.equal(toText(dayIn("UTC", moment)), "2027-01-12");
  assert.equal(toText(dayIn("Pacific/Kiritimati", moment)), "2027-01-12");
  assert.equal(toText(dayIn("Pacific/Kiritimati", moment + 7 * 3_600_000)), "2027-01-13");
});

test("midnight is found on days of 23, 24 and 25 hours, and where midnight itself is skipped", () => {
  const hours = (zone, text) => untilTomorrow(zone, Date.parse(text)) / 3_600_000;
  assert.equal(hours(ZONE, "2027-01-12T00:00:00-05:00"), 24);
  assert.equal(hours(ZONE, "2027-03-14T00:00:00-05:00"), 23);
  assert.equal(hours(ZONE, "2027-11-07T00:00:00-04:00"), 25);
  assert.equal(hours("Asia/Kolkata", "2027-01-12T23:59:00+05:30") * 60, 1);
  // In Santiago the clocks go from 23:59 to 01:00.
  const zone = "America/Santiago", eve = Date.parse("2027-09-04T12:00:00-04:00"), next = eve + untilTomorrow(zone, eve);
  assert.equal(toText(dayIn(zone, next)), "2027-09-05");
  assert.equal(toText(dayIn(zone, next - 1)), "2027-09-04");
});

// ---- Coming round

test("every day, and every few days, straight through a clock change", () => {
  assert.deepEqual(dues(daily, "2027-03-13", 3), ["2027-03-13", "2027-03-14", "2027-03-15"]);
  assert.deepEqual(dues({ kind: "days", every: 3 }, "2027-02-26", 3), ["2027-02-26", "2027-03-01", "2027-03-04"]);
});

test("on weekdays, every week and every few weeks from the first one", () => {
  assert.deepEqual(dues({ kind: "weekdays", days: [0, 3], every: 1 }, "2027-01-13", 4), ["2027-01-14", "2027-01-18", "2027-01-21", "2027-01-25"]);
  assert.deepEqual(dues({ kind: "weekdays", days: [0, 3], every: 2 }, "2027-01-13", 4), ["2027-01-14", "2027-01-25", "2027-01-28", "2027-02-08"]);
  // Starting on a Wednesday, "every 2 weeks on Monday" begins the very next Monday.
  assert.deepEqual(dues({ kind: "weekdays", days: [0], every: 2 }, "2027-01-13", 3), ["2027-01-18", "2027-02-01", "2027-02-15"]);
  // Over a new year, in a year of 53 weeks.
  assert.deepEqual(dues({ kind: "weekdays", days: [4], every: 2 }, "2026-12-18", 3), ["2026-12-18", "2027-01-01", "2027-01-15"]);
});

test("once a week or every few weeks, on any day", () => {
  const week = rounds({ kind: "week", every: 1 }, toDay("2027-01-13")), two = rounds({ kind: "week", every: 2 }, toDay("2027-01-13"));
  const span = (r) => [toText(r.from), toText(r.last)];
  assert.deepEqual([0, 1].map((n) => span(week.at(n))), [["2027-01-13", "2027-01-17"], ["2027-01-18", "2027-01-24"]]);
  assert.deepEqual([0, 1].map((n) => span(two.at(n))), [["2027-01-13", "2027-01-24"], ["2027-01-25", "2027-02-07"]]);
});

test("monthly, on the last day in shorter months", () => {
  assert.deepEqual(dues({ kind: "month", day: 31 }, "2027-01-12", 5), ["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31"]);
  assert.deepEqual(dues({ kind: "month", day: 30 }, "2028-01-31", 3), ["2028-02-29", "2028-03-30", "2028-04-30"]);
  assert.deepEqual(dues({ kind: "month", day: 5 }, "2027-11-06", 3), ["2027-12-05", "2028-01-05", "2028-02-05"]);
});

test("every kind: rounds are in order, don't overlap, and are found again from any day in them", () => {
  const kinds = [daily, { kind: "days", every: 5 }, { kind: "week", every: 1 }, { kind: "week", every: 3 }, { kind: "month", day: 1 }, { kind: "month", day: 29 }, { kind: "month", day: 31 },
    ...[[0], [6], [1, 4], [0, 1, 2, 3, 4, 5, 6]].flatMap((days) => [1, 2, 5].map((every) => ({ kind: "weekdays", days, every })))];
  for (const repeat of kinds) for (let start = toDay("2027-12-20"); start < toDay("2028-03-05"); start++) {
    const { at, on } = rounds(repeat, start);
    assert.equal(on(start - 1), -1);
    assert.ok(at(0).from >= start);
    for (let n = 0, day = start; n < 30; n++) {
      const r = at(n);
      assert.ok(r.from <= r.last && r.last < r.next, JSON.stringify([repeat, toText(start), n]));
      for (; day < r.next; day++) assert.equal(on(day), day < r.from ? n - 1 : n, JSON.stringify([repeat, toText(start), toText(day)]));
    }
  }
});

test("repeats in words", () => {
  const words = [[daily, "Every day"], [{ kind: "days", every: 3 }, "Every 3 days"], [tuesdays, "Every Tuesday"], [{ kind: "weekdays", days: [0, 1, 2, 3, 4], every: 1 }, "Monday to Friday"],
    [{ kind: "weekdays", days: [0, 2, 4], every: 2 }, "Every 2 weeks on Monday, Wednesday and Friday"], [{ kind: "week", every: 1 }, "Once a week, any day"], [{ kind: "month", day: 22 }, "On the 22nd of the month"],
    [{ kind: "month", day: 11 }, "On the 11th of the month"], [{ kind: "month", day: 30 }, "On the 30th of the month, or its last day"], [{ kind: "once" }, "Just once"]];
  for (const [repeat, text] of words) assert.equal(inWords(repeat), text);
});

test("repeats that make no sense are refused", () => {
  for (const r of [null, {}, { kind: "hourly" }, { kind: "days", every: 0 }, { kind: "days", every: 1.5 }, { kind: "weekdays", days: [], every: 1 }, { kind: "weekdays", days: [9], every: 1 }, { kind: "week", every: 99 }, { kind: "month", day: 32 }]) assert.throws(() => checkRepeat(r));
  assert.deepEqual(checkRepeat({ kind: "weekdays", days: [4, 0, 4], every: 1, extra: 1 }), { kind: "weekdays", days: [0, 4], every: 1 });
});

// ---- Late

// ---- A day with nothing to do

const once = { kind: "once" }, weekly = { kind: "week", every: 1 };
const names = (coming) => coming.map((d) => [d.day, d.chores.map((c) => c.title)]);

test("says what's coming, day by day, and whose turn it is", async () => {
  const f = await open();
  await f.add("Bins", once, { start: "2027-01-14", people: ["sam"] });
  await f.add("Dishes", once, { start: "2027-01-13", people: ["kim"] });
  await f.add("Laundry", once, { start: "2027-01-13" });
  await f.add("Windows", once, { start: "2027-01-15" });
  const { rows, coming, next } = await f.state();
  assert.deepEqual(rows, []);
  assert.deepEqual(names(coming), [["2027-01-13", ["Dishes", "Laundry"]], ["2027-01-14", ["Bins"]], ["2027-01-15", ["Windows"]]]);
  assert.equal(coming[0].chores[0].turn, "kim");
  assert.ok(!("turn" in coming[0].chores[1]), "anyone's");
  assert.equal(next.title, "Dishes"); // what 1.1 of the views shows
});

test("the first day is there however far away it is, the rest only within a week", async () => {
  const f = await open();
  await f.add("Filters", once, { start: "2027-04-01" });
  assert.deepEqual(names((await f.state()).coming), [["2027-04-01", ["Filters"]]]);
  await f.add("Bins", once, { start: toText(toDay("2027-01-12") + AHEAD + 1) });
  await f.add("Dishes", once, { start: "2027-01-16" });
  assert.deepEqual(names((await f.state()).coming), [["2027-01-16", ["Dishes"]]]);
  await f.add("Laundry", once, { start: toText(toDay("2027-01-12") + AHEAD) });
  assert.deepEqual(names((await f.state()).coming), [["2027-01-16", ["Dishes"]], ["2027-01-19", ["Laundry"]]]);
});

test("a chore that takes any day of the week is there once, last, with its last day", async () => {
  const f = await open();
  await f.add("Vacuum", weekly, { start: "2027-01-18" });
  await f.add("Dishes", daily, { start: "2027-01-18", people: ["sam", "kim"] });
  const { coming } = await f.state();
  assert.deepEqual(names(coming), [["2027-01-18", ["Dishes", "Vacuum"]], ["2027-01-19", ["Dishes"]]]);
  assert.equal(coming[0].chores[1].last, "2027-01-24");
  assert.ok(!("last" in coming[0].chores[0]));
  assert.notDeepEqual(coming[0].chores[0].turn, coming[1].chores[0].turn);
});

test("what's done early isn't coming any more", async () => {
  const f = await open();
  const bins = await f.add("Bins", once, { start: "2027-01-14" });
  await f.add("Dishes", once, { start: "2027-01-15" });
  await f.tick(bins, "sam", "2027-01-14");
  assert.deepEqual(names((await f.state()).coming), [["2027-01-15", ["Dishes"]]]);
});

test("what comes nearly every day says so on its first day, and after two days it isn't repeated", async () => {
  const f = await open();
  await f.add("Dishes", daily, { people: ["sam", "kim"] });
  await f.add("Bag", { kind: "weekdays", days: [0, 1, 2, 3, 4], every: 1 }, { people: ["kim"] });
  await f.add("Plants", { kind: "days", every: 2 }, { start: "2027-01-13" });
  const { rows, coming } = await f.state();
  assert.deepEqual(rows.map((r) => r.title), ["Dishes", "Bag"]);
  // The first two days have everything, for views from before 1.4.
  assert.deepEqual(names(coming), [["2027-01-13", ["Dishes", "Bag", "Plants"]], ["2027-01-14", ["Dishes", "Bag"]], ["2027-01-15", ["Plants"]], ["2027-01-17", ["Plants"]], ["2027-01-19", ["Plants"]]]);
  const [dishes, bag, plants] = coming[0].chores;
  assert.deepEqual(dishes.often, { how: "Every day", turns: [dishes.turn, rows[0].turn] });
  assert.deepEqual(bag.often, { how: "Monday to Friday" });
  assert.ok(!plants.often);
  assert.ok(coming[1].chores.every((c) => c.again && !c.often));
});

test("one that comes nearly every day but starts later is there on the day it starts", async () => {
  const f = await open();
  for (const [title, start] of [["Bins", "2027-01-13"], ["Lawn", "2027-01-14"]]) await f.add(title, once, { start });
  await f.add("Dishes", daily, { start: "2027-01-16" });
  const { coming } = await f.state();
  assert.deepEqual(names(coming).slice(2), [["2027-01-16", ["Dishes"]]]);
  assert.equal(coming[2].chores[0].often.how, "Every day");
});

test("what's coming is for the tile, also on a day with chores, and stays small", async () => {
  const f = await open();
  assert.deepEqual((await f.state()).coming, []);
  for (let i = 0; i < SOON + 5; i++) await f.add(`Chore ${i}`, once, { start: "2027-01-13" });
  await f.add("Later", once, { start: "2027-01-14" });
  await f.add("Later still", once, { start: "2027-01-15" });
  const { coming } = await f.state();
  assert.deepEqual(coming.map((d) => d.chores.length), [SOON, 1]);
  assert.equal(coming[0].more, 5);
  assert.ok(!("coming" in (await f.page())));
  await f.add("Dishes", daily);
  const busy = await f.state();
  assert.equal(busy.rows.length, 1);
  assert.equal(busy.coming[0].chores.length, SOON);
});

test("a late chore says how late it is, and gives way when the next one is due", async () => {
  const f = await open();
  const bins = await f.add("Bins", tuesdays, { people: ["sam", "kim"] });
  assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [0, "sam"]);
  f.at("2027-01-14T09:00");
  assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [2, "sam"]);
  f.at("2027-01-18T09:00");
  assert.equal((await f.row(bins)).late, 6);
  f.at("2027-01-19T09:00");
  assert.equal((await f.rows()).length, 1);
  assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [0, "kim"]);
});

test("doing it late or early leaves the turns as they were", async () => {
  const f = await open();
  const bins = await f.add("Bins", tuesdays, { people: ["sam", "kim", "ana"] });
  f.at("2027-01-16T09:00");
  await f.tick(bins, "sam"); // 4 days late
  assert.equal((await f.row(bins)).done, true);
  f.at("2027-01-17T09:00");
  assert.equal(await f.row(bins), undefined);
  await f.tick(bins, "ana", "2027-01-19"); // Kim's turn, two days early, done by Ana
  f.at("2027-01-19T09:00");
  assert.deepEqual([(await f.row(bins)).done, (await f.row(bins)).by, (await f.row(bins)).turn], [true, "ana", "kim"]);
  f.at("2027-01-26T09:00");
  assert.equal((await f.row(bins)).turn, "ana");
  f.at("2027-02-02T09:00");
  assert.equal((await f.row(bins)).turn, "sam");
});

test("a frame that was off for days knows the same as one that wasn't", async () => {
  const f = await open();
  await f.add("Dishes", daily, { people: ["sam", "kim", "ana"] });
  await f.add("Bins", tuesdays, { people: ["sam", "kim"] });
  const off = await open({ kept: structuredClone(f.kept) });
  for (let d = 12; d <= 31; d++) { f.at(`2027-01-${d}T12:00`); await f.state(); }
  off.at("2027-01-31T12:00");
  assert.deepEqual(await off.page(), await f.page());
  assert.equal(f.writes, 2, "looking doesn't write");
});

test("a chore for once waits as long as it takes, and is gone the day after", async () => {
  const f = await open();
  const shelf = await f.add("Fix the shelf", { kind: "once" }, { start: "2027-01-10" });
  assert.equal((await f.row(shelf)).late, 2);
  f.at("2027-03-10T09:00");
  assert.equal((await f.row(shelf)).late, 59);
  await f.tick(shelf, "kim");
  assert.equal((await f.row(shelf)).done, true);
  f.at("2027-03-11T09:00");
  assert.deepEqual([(await f.rows()).length, (await f.page()).week.length, (await f.page()).log.length], [0, 0, 1]);
});

test("any day of the week: waits without being late, then the next week takes over", async () => {
  const f = await open();
  const vacuum = await f.add("Vacuum", { kind: "week", every: 1 }, { people: ["sam", "kim"] });
  assert.deepEqual((({ late, waits, last }) => ({ late, waits, last }))(await f.row(vacuum)), { late: 0, waits: true, last: "2027-01-17" });
  f.at("2027-01-17T09:00");
  assert.equal((await f.row(vacuum)).waits, false);
  f.at("2027-01-18T09:00");
  assert.deepEqual([(await f.row(vacuum)).turn, (await f.row(vacuum)).late], ["kim", 0]);
  await f.tick(vacuum, "kim");
  for (const day of ["19", "24"]) { f.at(`2027-01-${day}T09:00`); assert.equal(await f.row(vacuum), undefined); }
  f.at("2027-01-25T09:00");
  assert.equal((await f.row(vacuum)).turn, "sam");
});

test("days before a chore was added were never asked of anyone", async () => {
  const f = await open();
  const bins = await f.add("Bins", { kind: "weekdays", days: [0], every: 2 }, { start: "2027-01-04" }); // the last one was 8 days ago
  assert.equal(await f.row(bins), undefined);
  f.at("2027-01-18T09:00");
  assert.equal((await f.row(bins)).late, 0);
});

test("late first, then today's, then what can wait; ticking doesn't move anything", async () => {
  const f = await open();
  await f.add("Any day", { kind: "week", every: 1 });
  await f.add("Late", { kind: "once" }, { start: "2027-01-11" });
  const today = await f.add("Today", daily);
  await f.add("Later", { kind: "once" }, { start: "2027-01-10" });
  const titles = async () => (await f.rows()).map((r) => r.title);
  assert.deepEqual(await titles(), ["Later", "Late", "Today", "Any day"]);
  await f.tick(today);
  assert.deepEqual(await titles(), ["Later", "Late", "Today", "Any day"]);
});

// ---- Ticking

test("ticks, says who, and undoes", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"] });
  const before = f.refreshed;
  const { tick, fresh } = await f.tick(dishes);
  assert.equal(fresh, true);
  assert.deepEqual([(await f.row(dishes)).done, (await f.row(dishes)).by], [true, null], "saved before anyone says who");
  await f.call("by", { tick, by: "kim" });
  assert.equal((await f.row(dishes)).by, "kim");
  await f.call("by", { tick, by: "ana" });
  assert.equal((await f.row(dishes)).by, "ana", "a wrong face can be corrected");
  await f.call("by", { tick, by: "a stranger" });
  assert.equal((await f.row(dishes)).by, null);
  await f.call("tick", { chore: dishes, due: "2027-01-12", done: false });
  assert.equal((await f.row(dishes)).done, false);
  assert.equal(f.refreshed - before, 5);
});

test("two screens at once: one tick, and only the first is asked who", async () => {
  const f = await open({ slow: true });
  const dishes = await f.add("Dishes", daily);
  const body = { chore: dishes, due: "2027-01-12", done: true };
  const answers = await Promise.all([1, 2, 3, 4].map(() => f.call("tick", body)));
  assert.deepEqual(answers.map((a) => a.fresh), [true, false, false, false]);
  assert.equal(new Set(answers.map((a) => a.tick)).size, 1);
  assert.equal((await f.page()).log.length, 1);
});

test("an answer that comes too late doesn't land on a newer tick", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily);
  const { tick } = await f.tick(dishes);
  await f.call("tick", { chore: dishes, due: "2027-01-12", done: false });
  assert.equal((await f.call("by", { tick, by: "sam" })).saved, false);
  await f.tick(dishes, "kim");
  await f.call("by", { tick, by: "sam" });
  assert.equal((await f.row(dishes)).by, "kim");
});

test("ticking just as the day changes counts for what was on the screen", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"] });
  f.at("2027-01-12T23:59");
  assert.equal((await f.state()).reload, 60_000);
  const { due } = await f.row(dishes);
  f.at("2027-01-13T00:00");
  assert.equal((await f.tick(dishes, "sam", due)).fresh, true);
  const row = await f.row(dishes);
  assert.deepEqual([row.due, row.done, row.turn], ["2027-01-13", false, "kim"]);
  const [log] = (await f.page()).log;
  assert.deepEqual([log.due, log.on, log.by], ["2027-01-12", "2027-01-13", "sam"]);
});

test("days that aren't the chore's, or are far away, are refused", async () => {
  const f = await open();
  const bins = await f.add("Bins", tuesdays);
  for (const due of ["2027-01-13", "2027-06-01", "2026-01-13", "nonsense", null]) assert.equal((await f.call("tick", { chore: bins, due, done: true })).status, 409);
  assert.equal((await f.call("tick", { chore: "nothing", due: "2027-01-12", done: true })).status, 404);
});

test("a tick that couldn't be saved says so, and the next one works", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily);
  f.broken = true;
  const quiet = console.error; console.error = () => {};
  const { status, error } = await f.call("tick", { chore: dishes, due: "2027-01-12", done: true });
  console.error = quiet;
  assert.deepEqual([status, error], [500, "Couldn't save that. Try again in a moment."]);
  f.broken = false;
  assert.equal((await f.tick(dishes)).fresh, true);
});

test("the family's midnight, not UTC's, and it follows a new time zone", async () => {
  const f = await open();
  await f.add("Dishes", daily, { people: ["sam", "kim"] });
  f.at("2027-01-12T20:00"); // already the 13th in London
  assert.deepEqual([(await f.state()).today, (await f.rows())[0].turn], ["2027-01-12", "sam"]);
  f.zone = "Europe/London";
  assert.deepEqual([(await f.state()).today, (await f.rows())[0].turn], ["2027-01-13", "kim"]);
});

test("nothing moves when the clocks change", async () => {
  const f = await open();
  f.at("2027-03-13T12:00");
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"], start: "2027-03-13" });
  const turns = [];
  for (const [time, offset] of [["2027-03-13T23:59", "-05:00"], ["2027-03-14T00:01", "-05:00"], ["2027-03-14T23:59", "-04:00"], ["2027-03-15T00:01", "-04:00"]]) {
    f.at(time, offset);
    turns.push((await f.row(dishes)).turn);
  }
  assert.deepEqual(turns, ["sam", "kim", "kim", "sam"]);
});

// ---- The family

test("someone leaves: the others keep their order, and nobody gets double turns", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim", "ana"] });
  f.at("2027-01-13T09:00"); // Kim's
  f.family = [SAM, ANA];
  const turns = [];
  for (let d = 13; d < 18; d++) { f.at(`2027-01-${d}T09:00`); turns.push((await f.row(dishes)).turn); }
  assert.deepEqual(turns, ["ana", "sam", "ana", "sam", "ana"]);
  f.family = [ANA];
  assert.equal((await f.row(dishes)).turn, "ana");
  f.family = [{ ...SAM, id: "new" }];
  assert.equal((await f.row(dishes)).turn, null, "a rotation with nobody left is anyone's");
});

test("someone who left keeps no face in the log, and a new name changes nothing", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"] });
  await f.tick(dishes, "sam");
  f.family = [{ ...SAM, name: "Samantha" }, KIM];
  const writes = f.writes;
  assert.equal((await f.row(dishes)).by, "sam");
  assert.equal(f.writes, writes);
});

test("a family that looks empty for a moment doesn't lose its turns", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"] });
  f.family = [];
  assert.equal((await f.row(dishes)).turn, null);
  f.family = [SAM, KIM];
  assert.equal((await f.row(dishes)).turn, "sam");
});

// ---- Changing chores

test("a new name doesn't rewrite what was done", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily);
  await f.tick(dishes, "sam");
  await f.edit(dishes, { title: "  Wash   up " });
  assert.equal((await f.row(dishes)).title, "Wash up");
  assert.equal((await f.row(dishes)).done, true);
  assert.equal((await f.page()).log[0].title, "Dishes");
  await f.call("remove", { id: dishes });
  assert.deepEqual([(await f.rows()).length, (await f.page()).log[0].title], [0, "Dishes"]);
});

test("the first in line has the next turn, and joining doesn't reshuffle", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"] });
  const turns = async (from, n) => { const out = []; for (let d = from; d < from + n; d++) { f.at(`2027-01-${d}T09:00`); out.push((await f.row(dishes)).turn); } return out; };
  f.at("2027-01-13T09:00");
  assert.deepEqual((await f.page()).week[0].people, ["kim", "sam"]);
  await f.edit(dishes, { people: ["kim", "sam", "ana"] });
  assert.deepEqual(await turns(13, 4), ["kim", "sam", "ana", "kim"]);
  await f.edit(dishes, { people: ["ana", "kim"] });
  assert.deepEqual(await turns(16, 3), ["ana", "kim", "ana"]);
  await f.tick(dishes, "ana"); // the 18th is done, so the next turn is on the 19th
  assert.deepEqual((await f.page()).week[0].people, ["kim", "ana"]);
  await f.edit(dishes, { people: ["ana", "kim"] });
  assert.deepEqual(await turns(19, 2), ["ana", "kim"]);
});

test("other days: nothing is suddenly late, what's done stays done, and the turn stays with whoever had it", async () => {
  const f = await open();
  const bins = await f.add("Bins", tuesdays, { people: ["sam", "kim"] });
  f.at("2027-01-20T09:00"); // Wednesday, and Kim's from Tuesday is late
  assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [1, "kim"]);
  await f.edit(bins, { repeat: { kind: "weekdays", days: [3], every: 1 } });
  assert.equal(await f.row(bins), undefined);
  f.at("2027-01-21T09:00");
  assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [0, "kim"]);
  await f.tick(bins, "kim");
  await f.edit(bins, { repeat: { kind: "week", every: 1 } });
  assert.equal((await f.row(bins)).done, true);
});

test("a new name leaves a late chore and its turns alone", async () => {
  const f = await open();
  const bins = await f.add("Bins", { kind: "weekdays", days: [1], every: 2 }, { people: ["sam", "kim"] });
  f.at("2027-01-15T09:00");
  await f.edit(bins, { title: "Bins and recycling" });
  assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [3, "sam"]);
});

test("saving without a change writes nothing; saving a new one twice makes one", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily, { people: ["sam", "kim"] });
  const writes = f.writes;
  await f.edit(dishes, {});
  assert.equal(f.writes, writes);
  const body = { id: "abcdefgh1", isNew: true, title: "Bins", repeat: tuesdays, people: [], start: "2027-01-12" };
  await Promise.all([f.call("save", body), f.call("save", body)]);
  assert.equal((await f.state()).chores, 2);
});

test("changing a chore that another screen removed says so, and doesn't bring it back", async () => {
  const f = await open();
  const dishes = await f.add("Dishes", daily);
  const [chore] = (await f.page()).week;
  await f.call("remove", { id: dishes });
  assert.equal((await f.call("save", chore)).status, 404);
  assert.equal((await f.state()).chores, 0);
});

test("says what's wrong", async () => {
  const f = await open(), good = { id: "abcdefgh1", isNew: true, title: "Bins", repeat: daily, people: [], start: "2027-01-12" };
  for (const [change, message] of [[{ title: "  " }, "Give the chore a name."], [{ title: "x".repeat(81) }, "That name is too long. Use at most 80 characters."], [{ start: "2027-02-30" }, "Choose a day it starts from."], [{ repeat: { kind: "weekdays", days: [], every: 1 } }, "Choose at least one day."]]) {
    const { status, error } = await f.call("save", { ...good, ...change });
    assert.deepEqual([status, error], [400, message]);
  }
  await f.call("save", { ...good, people: ["sam", "sam", "gone"] });
  assert.deepEqual((await f.page()).week[0].people, ["sam"]);
  assert.equal((await f.call("nowhere")).status, 404);
});

test("the preview is what then happens", async () => {
  const f = await open();
  const draft = { repeat: { kind: "weekdays", days: [1, 4], every: 2 }, people: ["kim", "sam"], start: "2027-01-13" };
  const { words, next } = await f.call("preview", draft);
  assert.equal(words, "Every 2 weeks on Tuesday and Friday");
  assert.deepEqual(next.map((n) => [n.from, n.turn]), [["2027-01-15", "kim"], ["2027-01-26", "sam"], ["2027-01-29", "kim"], ["2027-02-09", "sam"]]);
  const bins = await f.add("Bins", draft.repeat, draft);
  for (const { from, turn } of next) { f.at(`${from}T09:00`); assert.deepEqual([(await f.row(bins)).late, (await f.row(bins)).turn], [0, turn]); }
});

test("the week ahead, and a chore that comes round later than that", async () => {
  const f = await open();
  await f.add("Dishes", daily, { people: ["sam", "kim"] });
  await f.add("Filter", { kind: "month", day: 31 });
  const { week } = await f.page();
  assert.deepEqual(week[0].ahead.map((a) => a.turn), ["kim", "sam", "kim", "sam", "kim", "sam", "kim"]);
  assert.deepEqual([week[1].ahead.length, week[1].later.from], [0, "2027-01-31"]);
});

// ---- How long things are kept

test("history is kept for a while and then forgotten, but nothing that's done comes back", async () => {
  const f = await open();
  const at = (n) => { const day = toText(toDay("2027-01-12") + n); f.now = Date.parse(`${day}T12:00:00-05:00`); };
  const dishes = await f.add("Dishes", daily);
  const windows = await f.add("Windows", { kind: "week", every: 12 });
  const shelf = await f.add("Shelf", { kind: "once" });
  await f.tick(windows, "sam");
  await f.tick(shelf, "kim");
  let most = 0;
  for (let n = 0; n < 80; n++) {
    at(n);
    await f.tick(dishes, "sam");
    most = Math.max(most, f.kept.size);
    const rows = (await f.rows()).map((r) => r.title);
    assert.ok(n === 0 || !rows.includes("Windows"), `windows are back after ${n} days`);
    assert.ok(n === 0 || !rows.includes("Shelf"), `the shelf is back after ${n} days`);
  }
  assert.ok(most <= KEEP + 7, `${most} things kept`);
  assert.equal(f.kept.has(`chore:${shelf}`), false);
  assert.equal((await f.call("state?page=all")).log.length, KEEP + 1);
  assert.equal((await f.page()).log.length, 7);
  assert.equal((await f.page()).older, true);
});

test("turns stay fair over a year", () => {
  const chore = { people: ["a", "b", "c"], repeat: { kind: "weekdays", days: [0, 2, 5], every: 1 }, start: "2027-01-01", since: "2027-01-01" };
  const count = { a: 0, b: 0, c: 0 };
  for (let day = toDay("2027-01-01"); day < toDay("2028-01-01"); day++) { const r = current(chore, day); if (r?.from === day) count[turnOf(chore, r.n)]++; }
  assert.ok(Math.max(...Object.values(count)) - Math.min(...Object.values(count)) <= 1);
});
