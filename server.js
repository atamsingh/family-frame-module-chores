// The server half: keeps the chores and who did them, and works out what's due.
//
// Nothing about a chore's progress is saved except its ticks. What's due, how late it is and whose turn it is all follow
// from the date, so a frame that was off for a week knows exactly as much as one that wasn't.

// ---- Days -------------------------------------------------------------------------------------------------------------
// A day is a whole number, counted from 1 January 1970, so adding days never meets a time zone or a clock change.

const DAY = 86_400_000;
const pad = (n, to = 2) => String(n).padStart(to, "0");

/** "2027-01-12" as a day, or null when there's no such date. */
export function toDay(text) {
  const [, y, m, d] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text ?? "") ?? [];
  if (!y) return null;
  const day = Date.UTC(+y, m - 1, +d) / DAY;
  return toText(day) === text ? day : null;
}
export function toText(day) {
  const d = new Date(day * DAY);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** 0 is Monday, 6 is Sunday. */
export const weekday = (day) => (((day + 3) % 7) + 7) % 7;
const monday = (day) => day - weekday(day);

const clocks = new Map();
/** What day it is in a time zone, at a moment in milliseconds. */
export function dayIn(timezone, moment) {
  if (!clocks.has(timezone)) {
    clocks.set(timezone, new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }));
  }
  const part = Object.fromEntries(clocks.get(timezone).formatToParts(moment).map((p) => [p.type, p.value]));
  return Date.UTC(+part.year, part.month - 1, +part.day) / DAY;
}
/** How many milliseconds until the date changes there. Searched for, because days can be 23 or 25 hours long. */
export function untilTomorrow(timezone, moment) {
  const today = dayIn(timezone, moment);
  let before = moment, after = moment + 27 * 3_600_000;
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    if (dayIn(timezone, middle) > today) after = middle;
    else before = middle;
  }
  return after - moment;
}

// ---- When a chore comes round -------------------------------------------------------------------------------------------
// Every time a chore comes round is a "round": 0, 1, 2 and so on from the day it starts. A round is due on one day, or on
// any day from `from` to `last`. Whose turn it is depends only on the round's number.

const byKind = {
  /** Every day, or every few days. */
  days: ({ every }, start) => ({
    at: (n) => ({ from: start + n * every, last: start + n * every }),
    on: (day) => Math.floor((day - start) / every),
  }),
  /** On these weekdays, every week or every few weeks. The first week is the one with the first of those days in it. */
  weekdays: ({ days, every }, start) => {
    let first = start;
    while (!days.includes(weekday(first))) first++;
    const week = monday(first), skipped = days.indexOf(weekday(first));
    return {
      at: (n) => {
        const i = n + skipped, from = week + Math.floor(i / days.length) * 7 * every + days[i % days.length];
        return { from, last: from };
      },
      on: (day) => {
        const weeks = Math.floor((day - week) / (7 * every)), into = day - week - weeks * 7 * every;
        return weeks * days.length + days.filter((d) => d <= into).length - 1 - skipped;
      },
    };
  },
  /** Any day of the week, or of a few weeks together. Weeks start on Monday; the first is cut short by a later start. */
  week: ({ every }, start) => {
    const week = monday(start), long = 7 * every;
    return {
      at: (n) => ({ from: Math.max(start, week + n * long), last: week + (n + 1) * long - 1 }),
      on: (day) => (day < start ? -1 : Math.floor((day - week) / long)),
    };
  },
  /** On a day of the month, or its last day when it's shorter. */
  month: ({ day: wanted }, start) => {
    const s = new Date(start * DAY), months = s.getUTCFullYear() * 12 + s.getUTCMonth();
    const due = (month) => {
      const y = Math.floor(month / 12), m = month % 12;
      return Date.UTC(y, m, Math.min(wanted, new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) / DAY;
    };
    const first = due(months) < start ? months + 1 : months;
    return {
      at: (n) => ({ from: due(first + n), last: due(first + n) }),
      on: (day) => {
        const d = new Date(day * DAY), n = d.getUTCFullYear() * 12 + d.getUTCMonth() - first;
        return due(first + n) <= day ? n : n - 1;
      },
    };
  },
  once: (_, start) => ({ at: (n) => (n === 0 ? { from: start, last: start } : null), on: (day) => (day < start ? -1 : 0) }),
};

/** `at(n)` is round n, with `next`, the day the one after it takes its place. `on(day)` is the latest round by then, or -1. */
export function rounds(repeat, start) {
  const { at, on } = byKind[repeat.kind](repeat, start);
  return { at: (n) => (n < 0 || !at(n) ? null : { n, ...at(n), next: at(n + 1)?.from ?? Infinity }), on: (day) => Math.max(-1, on(day)) };
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const list = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
/** A repeat in words, like "Every 2 weeks on Tuesday". */
export function inWords({ kind, every, days, day }) {
  if (kind === "days") return every === 1 ? "Every day" : every === 2 ? "Every other day" : `Every ${every} days`;
  if (kind === "weekdays") {
    if (every > 1) return `Every ${every} weeks on ${list(days.map((d) => DAYS[d]))}`;
    if (days.length === 7) return "Every day";
    if (days.join() === "0,1,2,3,4") return "Monday to Friday";
    if (days.join() === "5,6") return "Every weekend, both days";
    return `Every ${list(days.map((d) => DAYS[d]))}`;
  }
  if (kind === "week") return every === 1 ? "Once a week, any day" : `Once every ${every} weeks, any day`;
  if (kind === "month") return day === 31 ? "On the last day of the month" : `On the ${nth(day)} of the month${day > 28 ? ", or its last day" : ""}`;
  return "Just once";
}

// ---- Turns and ticks ----------------------------------------------------------------------------------------------------

const wrap = (n, by) => ((n % by) + by) % by;
/** Whose turn a round is: null when it's anyone's. */
export const turnOf = ({ people, shift = 0 }, n) => (people.length ? people[wrap(n + shift, people.length)] : null);

/** The tick that belongs to a round. Usually on the very day it was due; another one in its time also counts, so a chore
 *  that's done stays done when its days are changed. */
export function tickOf(round, ticks) {
  let found = null;
  for (const t of ticks) {
    const due = toDay(t.due);
    if (due === round.from) return t;
    if (due > round.from && due < round.next && (!found || t.due > found.due)) found = t;
  }
  return found;
}
/** The round that's waiting to be done on a day, which may be late, or null. A late one gives way when the next is due. */
export function current(chore, today) {
  const { at, on } = rounds(chore.repeat, toDay(chore.start));
  const round = at(on(today));
  // Days from before the chore was added, or before its days were changed, were never asked of anyone.
  return round && (chore.repeat.kind === "once" || round.last >= toDay(chore.since)) ? round : null;
}
/** The next round that still has to be done, from today on. */
export function nextUp(chore, ticks, today) {
  const { at, on } = rounds(chore.repeat, toDay(chore.start));
  let round = current(chore, today) ?? at(on(today) + 1);
  while (round && tickOf(round, ticks)) round = at(round.n + 1);
  return round;
}

/** The chore with this order of turns, where the first in line has the next turn. */
export function lineUp(chore, people, ticks, today) {
  const round = nextUp({ ...chore, people }, ticks, today);
  return { ...chore, people, shift: people.length ? wrap(-(round?.n ?? 0), people.length) : 0 };
}
/** The order of turns, starting with whoever has the next one. */
export function inLine(chore, ticks, today) {
  const n = nextUp(chore, ticks, today)?.n ?? 0;
  return chore.people.map((_, i) => turnOf(chore, n + i));
}

/** What the wall shows today: late first, then what's for today, then what can wait a few days. Doing one doesn't move it. */
export function todays(chores, ticksOf, today) {
  const rows = [];
  for (const chore of chores) {
    const round = current(chore, today);
    if (!round) continue;
    const tick = tickOf(round, ticksOf(chore.id));
    // Once done, it stays for the rest of the day, and on the day it was due if someone was early.
    if (tick && tick.on !== toText(today) && round.from !== today) continue;
    const late = Math.max(0, today - round.last);
    rows.push({
      chore: chore.id, title: chore.title, due: tick?.due ?? toText(round.from), turn: turnOf(chore, round.n), late,
      last: toText(round.last), waits: round.last > today, done: !!tick, by: tick?.by ?? null, tick: tick?.id ?? null,
    });
  }
  const group = (r) => (r.late ? 0 : r.waits ? 2 : 1);
  return rows.sort((a, b) => group(a) - group(b) || b.late - a.late);
}

/** A chore that comes nearly every day, which would fill every day of what's coming. */
const often = ({ kind, every, days }) => every === 1 && (kind === "days" || (kind === "weekdays" && days.length > 3));

/** The coming days with something to do: the first one however far away it is, and after that the rest of the week. What takes
 *  several days is there on its first. No more chores than fit a tile.
 *
 *  The first two days have everything, because that's what views from before 1.4 show. A chore that comes nearly every day is
 *  on the first of its days with `often`: how often, and who takes turns. After those two days it's left out. */
export function comingUp(chores, ticksOf, today) {
  const byDay = new Map();
  for (const chore of chores) {
    const ticks = ticksOf(chore.id), { at } = rounds(chore.repeat, toDay(chore.start)), daily = often(chore.repeat), turns = [];
    let first = null;
    for (let round = nextUp(chore, ticks, today), n = 0; round && (!n || round.from <= today + AHEAD); round = at(round.n + 1)) {
      if (round.from <= today || tickOf(round, ticks)) continue;
      n++;
      const turn = turnOf(chore, round.n), waits = round.last > round.from;
      if (daily && turn && !turns.includes(turn)) turns.push(turn);
      const entry = { title: chore.title, ...(turn && { turn }), ...(waits && { last: toText(round.last) }) };
      if (daily) first ? (entry.again = true) : (first = entry);
      if (!byDay.has(round.from)) byDay.set(round.from, []);
      byDay.get(round.from).push(entry);
    }
    if (daily && first) first.often = { how: inWords(chore.repeat), ...(turns.length > 1 && { turns }) };
  }
  const days = [...byDay].sort(([a], [b]) => a - b).filter(([day], i) => !i || day <= today + AHEAD);
  let room = SOON;
  return days.flatMap(([day, there], i) => {
    if (i === 2) room = SOON;
    const all = i < 2 ? there : there.filter((c) => !c.again);
    const list = all.sort((a, b) => !!a.last - !!b.last).slice(0, room);
    room -= list.length;
    return list.length ? [{ day: toText(day), chores: list, ...(all.length > list.length && { more: all.length - list.length }) }] : [];
  });
}

// ---- Saving -------------------------------------------------------------------------------------------------------------

export const KEEP = 35; // days a tick is kept
export const AHEAD = 7; // days shown on the page after today
export const SOON = 40; // chores to come that a tile has room for
export const EARLY = 2 * AHEAD; // how many days early a chore can be done
const MOST = 100; // chores
const MISSING = "That chore was removed on another screen.";

class Problem extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const whole = (n, min, max, message) => {
  if (!Number.isInteger(n) || n < min || n > max) throw new Problem(message);
  return n;
};

/** What a screen sent, as a repeat with nothing else in it. */
export function checkRepeat(r) {
  switch (r?.kind) {
    case "days": return { kind: "days", every: whole(r.every, 1, 60, "Choose from 1 to 60 days.") };
    case "week": return { kind: "week", every: whole(r.every, 1, 12, "Choose from 1 to 12 weeks.") };
    case "month": return { kind: "month", day: whole(r.day, 1, 31, "Choose a day from 1 to 31.") };
    case "once": return { kind: "once" };
    case "weekdays": {
      const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => Array.isArray(r.days) && r.days.includes(d));
      if (!days.length) throw new Problem("Choose at least one day.");
      return { kind: "weekdays", days, every: whole(r.every, 1, 12, "Choose from 1 to 12 weeks.") };
    }
    default: throw new Problem("Choose how often.");
  }
}

export default async function start(rails, now = () => Date.now()) {
  // One change at a time: each reads what's there first, and two screens can tap at the same moment.
  let last = Promise.resolve();
  const oneAtATime = (change) => (last = last.catch(() => {}).then(change));

  async function read() {
    const [rows, family, timezone] = await Promise.all([rails.store.list(), rails.people(), rails.timezone()]);
    const chores = rows.filter((r) => r.key.startsWith("chore:")).map((r) => r.value).sort((a, b) => a.added - b.added || (a.id < b.id ? -1 : 1));
    const ticks = rows.filter((r) => r.key.startsWith("done:")).map((r) => ({ key: r.key, ...r.value }));
    const by = Map.groupBy(ticks, (t) => t.chore);
    const moment = now();
    return { chores, ticks, ticksOf: (id) => by.get(id) ?? [], family: new Set(family.map((p) => p.id)), today: dayIn(timezone, moment), reload: untilTomorrow(timezone, moment) };
  }

  /** Someone has left the family: the rest keep their order, and the turn that was next goes to whoever is next in line. */
  const settled = (chore, { family, ticksOf, today }) => {
    if (chore.people.every((p) => family.has(p))) return chore;
    const ticks = ticksOf(chore.id);
    return lineUp(chore, inLine(chore, ticks, today).filter((p) => family.has(p)), ticks, today);
  };
  /** Everything, with people who left taken out of the turns. It's saved, or the turns would shift again another day. */
  const load = async () => {
    const all = await read();
    // An empty family is more likely one that isn't set up than one where everybody left.
    if (all.family.size) {
      for (const [i, chore] of all.chores.entries()) {
        const kept = settled(chore, all);
        if (kept !== chore) await rails.store.put(`chore:${chore.id}`, (all.chores[i] = kept));
      }
    } else all.chores = all.chores.map((c) => ({ ...c, people: [] }));
    return all;
  };

  /** Forgets old ticks, but never one that still says a chore is done. Only runs when something is saved anyway. */
  async function tidy({ chores, ticks, ticksOf, today }) {
    const needed = new Set();
    const finished = new Map();
    for (const c of chores) {
      const { at, on } = rounds(c.repeat, toDay(c.start)), round = at(on(today));
      const tick = round && tickOf(round, ticksOf(c.id));
      if (tick && c.repeat.kind === "once") finished.set(tick.key, c.id);
      else if (tick) needed.add(tick.key);
    }
    for (const t of ticks) {
      if (toDay(t.on) >= today - KEEP || needed.has(t.key)) continue;
      // A chore for just once goes together with its tick, or it would be back on the wall.
      if (finished.has(t.key)) await rails.store.delete(`chore:${finished.get(t.key)}`);
      await rails.store.delete(t.key);
    }
  }

  const fromScreen = (body, { family, today }) => {
    const title = String(body.title ?? "").replace(/\s+/g, " ").trim();
    if (!title) throw new Problem("Give the chore a name.");
    if (title.length > 80) throw new Problem("That name is too long. Use at most 80 characters.");
    const start = toDay(body.start);
    if (start === null || Math.abs(start - today) > 3660) throw new Problem("Choose a day it starts from.");
    const people = [...new Set(Array.isArray(body.people) ? body.people : [])].filter((p) => family.has(p));
    return { title, people, repeat: checkRepeat(body.repeat), start: toText(start) };
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /** The chore as it would be saved. */
  const build = (body, all) => {
    const before = all.chores.find((c) => c.id === body.id);
    const next = fromScreen(body, all);
    const ticks = before ? all.ticksOf(before.id) : [];
    // The database gives an object's fields back in another order, so the saved one is put in order first.
    const moved = !before || !same(checkRepeat(before.repeat), next.repeat) || before.start !== next.start;
    const chore = { ...before, ...next, since: moved ? toText(all.today) : before.since };
    // The first in line has the next turn, also after its days changed, which gives every round another number.
    if (before && !moved && same(next.people, inLine(before, ticks, all.today))) return before.title === next.title ? before : { ...before, title: next.title };
    return lineUp(chore, next.people, ticks, all.today);
  };

  // The changes. Each runs inside `oneAtATime`.

  /** Says how it should be, not "the other way", so two screens and two quick taps can't undo each other. */
  const tick = async (body, by = null) => {
    const all = await load();
    const chore = all.chores.find((c) => c.id === body.chore);
    const key = `done:${body.chore}:${body.due}`;
    const there = all.ticks.find((t) => t.key === key);
    if (body.done === false) {
      if (there) { await rails.store.delete(key); rails.refresh(); }
      return { tick: null, fresh: false };
    }
    if (there) return { tick: there.id, fresh: false };
    if (!chore) { rails.refresh(); throw new Problem(MISSING, 404); }
    const due = toDay(body.due), { at, on } = rounds(chore.repeat, toDay(chore.start));
    const round = due === null ? null : at(on(due));
    if (round?.from !== due || due > all.today + EARLY || due < all.today - KEEP && due !== current(chore, all.today)?.from) {
      rails.refresh();
      throw new Problem("That chore was just changed. Try again.", 409);
    }
    const value = { id: crypto.randomUUID(), chore: chore.id, title: chore.title, due: body.due, on: toText(all.today), at: new Date(now()).toISOString(), by };
    await rails.store.put(key, value);
    rails.refresh();
    await read().then(tidy).catch((e) => console.error("chores:", e)); // the tick is safe, whatever happens here
    return { tick: value.id, fresh: true };
  };

  /** Who did it. The tick's own id is needed, so an answer that comes late can't land on a newer tick. */
  const credit = async (body) => {
    const { ticks, family } = await read();
    const found = ticks.find((t) => t.id === body.tick);
    const by = family.has(body.by) ? body.by : null;
    if (found && found.by !== by) {
      const { key, ...tick } = found;
      await rails.store.put(key, { ...tick, by });
      rails.refresh();
    }
    return { saved: !!found };
  };

  const save = async (body) => {
    const all = await load();
    if (!/^[a-z0-9]{8,40}$/.test(body.id ?? "")) throw new Problem("Something went wrong. Close this and try again.");
    const before = all.chores.find((c) => c.id === body.id);
    if (!before && !body.isNew) throw new Problem(MISSING, 404);
    if (!before && all.chores.length >= MOST) throw new Problem(`There's room for ${MOST} chores. Remove one first.`);
    const chore = build(body, all);
    if (chore !== before) {
      await rails.store.put(`chore:${body.id}`, { added: now(), ...chore, id: body.id });
      rails.refresh();
    }
    return { id: body.id };
  };

  const remove = async (body) => {
    if (await rails.store.get(`chore:${body.id}`)) {
      await rails.store.delete(`chore:${body.id}`); // what was done stays in the log, under the name it had then
      rails.refresh();
    }
    return { id: body.id };
  };

  const routes = {
    // For the tile, and with ?page for the full page.
    "GET /state": async (_, url) => {
      const all = await oneAtATime(load);
      const { chores, ticksOf, ticks, today, reload } = all;
      const rows = todays(chores, ticksOf, today);
      // What's next, for the page on a day with nothing on it.
      const coming = chores.map((c) => ({ c, round: nextUp(c, ticksOf(c.id), today) })).filter((x) => x.round?.from > today).sort((a, b) => a.round.from - b.round.from)[0];
      const state = {
        today: toText(today), reload, chores: chores.length, rows,
        next: coming ? { title: coming.c.title, day: toText(coming.round.from), turn: turnOf(coming.c, coming.round.n) } : null,
      };
      // Only the tile shows these. Views from before 1.4 do on a day with nothing on it, and version 1.1 uses `next` instead.
      if (!url.searchParams.has("page")) return { ...state, coming: comingUp(chores, ticksOf, today) };

      const all35 = url.searchParams.get("page") === "all";
      const log = ticks.filter((t) => toDay(t.on) >= today - (all35 ? KEEP : 6)).sort((a, b) => (a.at < b.at ? 1 : -1));
      return {
        ...state,
        log: log.map(({ id, chore, title, due, on, by }) => ({ tick: id, chore, title, due, on, by })),
        older: !all35 && ticks.some((t) => toDay(t.on) < today - 6 && toDay(t.on) >= today - KEEP),
        week: chores.flatMap((c) => {
          const mine = ticksOf(c.id), { at, on } = rounds(c.repeat, toDay(c.start));
          const show = (r) => {
            const tick = tickOf(r, mine);
            return { from: toText(r.from), last: toText(r.last), due: tick?.due ?? toText(r.from), turn: turnOf(c, r.n), done: !!tick, by: tick?.by ?? null };
          };
          const ahead = [];
          for (let r = at(on(today) + 1); r && r.from <= today + AHEAD; r = at(r.n + 1)) ahead.push(show(r));
          // A chore for just once that's done has nothing left to say here. It's in the log.
          const now = current(c, today);
          const over = c.repeat.kind === "once" && now && tickOf(now, mine);
          const later = !ahead.length && at(on(today) + 1);
          return over ? [] : [{
            id: c.id, title: c.title, repeat: c.repeat, start: c.start, words: inWords(c.repeat), people: inLine(c, mine, today),
            ahead, later: later ? show(later) : null,
          }];
        }),
      };
    },

    "POST /tick": async (_, __, body) => oneAtATime(() => tick(body)),
    "POST /by": async (_, __, body) => oneAtATime(() => credit(body)),
    "POST /save": async (_, __, body) => oneAtATime(() => save(body)),
    "POST /remove": async (_, __, body) => oneAtATime(() => remove(body)),

    // What a chore would do, while someone is still deciding.
    "POST /preview": async (_, __, body) => {
      const all = await oneAtATime(load);
      const chore = build({ ...body, title: "-" }, all), ticks = all.ticksOf(chore.id ?? body.id);
      const next = [];
      for (let r = nextUp(chore, ticks, all.today); r && next.length < 4; r = rounds(chore.repeat, toDay(chore.start)).at(r.n + 1)) {
        if (!tickOf(r, ticks)) next.push({ from: toText(r.from), last: toText(r.last), turn: turnOf(chore, r.n), late: Math.max(0, all.today - r.last) });
      }
      return { words: inWords(chore.repeat), next };
    },
  };

  // ---- What assistants can do ---------------------------------------------------------------------------------------------
  // The same changes, with names in place of ids for people.

  const MOST_ROWS = 300;
  const names = async () => {
    const people = await rails.people();
    return (id) => people.find((p) => p.id === id)?.name;
  };
  const find = (all, id) => {
    const chore = all.chores.find((c) => c.id === id);
    if (!chore) throw new Problem(`There's no chore with the id "${id}". Call chores_list for the ones there are.`);
    return chore;
  };
  /** A repeat from what an assistant sent. What it leaves out stays as it was, for a chore that comes round the same way. */
  const repeatFrom = ({ repeat, every, weekdays, day_of_month }, before) => {
    const kind = repeat ?? before?.kind;
    if (weekdays && kind !== "weekdays") throw new Problem('For certain weekdays, repeat has to be "weekdays".');
    if (day_of_month !== undefined && kind !== "month") throw new Problem('For a day of the month, repeat has to be "month".');
    if (every !== undefined && (kind === "month" || kind === "once")) throw new Problem(`every doesn't work with "${kind}". It's for days, weekdays and week.`);
    const was = before?.kind === kind ? before : {};
    return checkRepeat({ kind, every: every ?? was.every ?? 1, days: weekdays?.map((d) => DAYS.indexOf(d)) ?? was.days, day: day_of_month ?? was.day });
  };
  /** A chore, how often it comes round, and who's next. */
  const about = (chore, { ticksOf, today }, name) => {
    const ticks = ticksOf(chore.id), next = nextUp(chore, ticks, today);
    return {
      id: chore.id, title: chore.title, how_often: inWords(chore.repeat), start: chore.start,
      people: chore.people.length ? inLine(chore, ticks, today).map(name) : "anyone",
      next: next ? { due: toText(next.from), ...(next.last > next.from && { until: toText(next.last) }), turn: name(turnOf(chore, next.n)) ?? "anyone" } : null,
    };
  };
  /** The round someone means: the one that's waiting, or the one on a day. */
  const roundFor = (chore, due, { ticksOf, today }) => {
    const { at, on } = rounds(chore.repeat, toDay(chore.start)), ticks = ticksOf(chore.id), day = toDay(due);
    const round = due === undefined ? current(chore, today) : at(on(day));
    const there = round && tickOf(round, ticks);
    if (round && (due === undefined || day <= round.last || there?.due === due)) {
      if (round.from > today + EARLY) throw new Problem(`"${chore.title}" can be done at most ${EARLY} days early.`);
      if (round.from < today - KEEP && round.from !== current(chore, today)?.from) throw new Problem(`That's too long ago. What was done is kept for ${KEEP} days.`);
      return { chore, round, there };
    }
    const next = nextUp(chore, ticks, today);
    throw new Problem(`"${chore.title}" isn't due ${due === undefined ? "yet" : `on ${due}`}, so nothing was changed.${next ? ` The next time is ${toText(next.from)}: give that as due if it's the one you mean.` : ""}`);
  };
  /** What went wrong, in words an assistant can do something with. */
  const act = (work) => async (input, by) => {
    try {
      return await oneAtATime(() => work(input, by));
    } catch (e) {
      if (e instanceof Problem) throw e;
      console.error("chores:", e);
      throw new Error("That didn't work. Try again in a moment.");
    }
  };

  const actions = {
    due: act(async ({ from, to }) => {
      const all = await load(), name = await names(), { today, chores, ticks, ticksOf } = all;
      const first = from === undefined ? today : toDay(from), last = to === undefined ? first : toDay(to);
      if (first < today - KEEP || last > today + EARLY) throw new Problem(`Choose days from ${toText(today - KEEP)} to ${toText(today + EARLY)}.`);
      if (last < first) throw new Problem("The last day is before the first.");
      const row = ({ chore, title, due, last, turn, done, by, late }) => ({
        chore, title, due, ...(last > due && { until: last }), ...(late && { days_late: late }), turn: name(turn) ?? "anyone", done, ...(done && { done_by: name(by) }),
      });
      const now = first <= today && today <= last;
      const rows = now ? todays(chores, ticksOf, today) : [];
      const coming = [];
      for (const c of chores) {
        const { at, on } = rounds(c.repeat, toDay(c.start)), begin = Math.max(first, today + 1);
        for (let r = at(Math.max(0, on(begin))); r && r.from <= last; r = at(r.n + 1)) {
          // One for any day of the week can have begun before today. Then it's here once.
          if (r.last < begin || (now && r.from <= today)) continue;
          const tick = tickOf(r, ticksOf(c.id));
          coming.push({ chore: c.id, title: c.title, due: tick?.due ?? toText(r.from), last: toText(r.last), turn: turnOf(c, r.n), done: !!tick, by: tick?.by });
        }
      }
      rows.push(...coming.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0)));
      const log = ticks.filter((t) => toDay(t.on) >= first && toDay(t.on) <= last).sort((a, b) => (a.at < b.at ? 1 : -1));
      return {
        today: toText(today), chores: rows.slice(0, MOST_ROWS).map(row),
        ...(first < today && { was_done: log.slice(0, MOST_ROWS).map((t) => ({ title: t.title, on: t.on, by: name(t.by) })) }),
        ...((rows.length > MOST_ROWS || (first < today && log.length > MOST_ROWS)) && { note: "There's more than this. Ask for fewer days." }),
      };
    }),

    list: act(async () => {
      const all = await load(), name = await names();
      // One for just once that's done has nothing left to say.
      return { chores: all.chores.map((c) => about(c, all, name)).filter((c) => c.next) };
    }),

    tick: act(async ({ chores, done, due, who }, by) => {
      const all = await load(), name = await names();
      const wanted = chores.map((id) => roundFor(find(all, id), due, all)); // all of them or none
      const me = all.family.has(by?.person) ? by.person : null;
      const rows = [];
      for (const { chore, round, there } of wanted) {
        const day = there?.due ?? toText(round.from);
        const { tick: id, fresh } = await tick({ chore: chore.id, due: day, done }, who ?? me);
        // Done already: whoever did it keeps the credit, unless someone says who it was.
        if (id && !fresh && who) await credit({ tick: id, by: who });
        const now = done && (await read()).ticks.find((t) => t.id === id);
        rows.push({ chore: chore.id, title: chore.title, due: day, done, ...(now && { done_on: now.on, done_by: name(now.by) }) });
      }
      return { chores: rows };
    }),

    add: act(async ({ title, people = [], start: from, ...when }) => {
      const all = await load(), name = await names();
      const chore = fromScreen({ title, people, repeat: repeatFrom(when), start: from ?? toText(all.today) }, all);
      const same = (c) => [c.title.toLowerCase(), c.start, inWords(c.repeat), ...c.people.toSorted()].join("\n");
      const twin = all.chores.find((c) => same(c) === same(chore) && nextUp(c, all.ticksOf(c.id), all.today)); // one that's over can be asked for again
      const id = twin?.id ?? crypto.randomUUID().replaceAll("-", "");
      if (!twin) await save({ ...chore, id, isNew: true });
      const after = await read();
      return { chore: about(find(after, id), after, name), already_there: !!twin };
    }),

    change: act(async ({ id, title, people, start: from, ...when }) => {
      const all = await load(), name = await names(), before = find(all, id);
      if ([title, people, from, ...Object.values(when)].every((v) => v === undefined)) throw new Problem("Say what to change, like title, people or repeat.");
      if (when.repeat === "once" && before.repeat.kind !== "once" && from === undefined) throw new Problem("Say which day it's for, with start.");
      await save({
        id, title: title ?? before.title, people: people ?? inLine(before, all.ticksOf(id), all.today),
        repeat: repeatFrom(when, before.repeat), start: from ?? before.start,
      });
      const after = await read();
      return { chore: about(find(after, id), after, name) };
    }),

    /** What's gone already is fine: asking twice does no harm. */
    remove: act(async ({ ids }) => {
      const { chores } = await load();
      const gone = chores.filter((c) => ids.includes(c.id));
      for (const c of gone) await remove(c);
      return { removed: gone.map((c) => c.title), not_there: ids.filter((id) => !gone.some((c) => c.id === id)) };
    }),
  };

  return {
    actions,
    async fetch(request) {
      const url = new URL(request.url);
      const answer = routes[`${request.method} ${url.pathname}`];
      if (!answer) return Response.json({ error: "Not found" }, { status: 404 });
      try {
        const body = request.method === "POST" ? await request.json().catch(() => null) : null;
        if (request.method === "POST" && (!body || typeof body !== "object")) throw new Problem("Something went wrong. Try again.");
        return Response.json(await answer(request, url, body));
      } catch (e) {
        if (!(e instanceof Problem)) console.error("chores:", e);
        return Response.json({ error: e instanceof Problem ? e.message : request.method === "GET" ? "Trying again in a moment." : "Couldn't save that. Try again in a moment." }, { status: e.status ?? 500 });
      }
    },
  };
}
