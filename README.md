# Chores for Family Frame

Today's chores on the wall, with a face for whose turn it is. Tap one when it's done.

![The tile in the sizes to choose from](docs/views.png)

## Add it to your frame

In Settings, open Modules, press Add a module and paste this repo's name. Then put the tile on your wall, press it, and
add your first chore. Add your family first, in Settings under Family, so chores can have faces.

## How it works

**On the wall.** Tap a chore to tick it off, and tap it again to undo. The first time, the frame asks who's there, and
remembers it for a while. Skip it if you like: the tick is already saved. Is it the wrong face? Press the face and choose
another. It can be any size from 2x2 to 12x12, and 12x2 puts the chores next to each other in a strip. A long list goes in
columns, and the letters only grow when everything is there. A smaller Text size shows more, and a larger one less.

**What's coming** is next to today's chores when a tile has room for both, and under them in a tall one. It goes up to a week
ahead, by day. What comes every day, or every weekday, is there once, under the days, with the faces of who's next. There's
nothing to tick there yet. Today goes first, so a busy day can take the whole tile.

**A day with nothing to do** has what's coming in the whole tile, as many days as there's room for.

![A day without chores, in a few sizes](docs/empty.png)

**The full page** opens when you press the tile anywhere else, or its icon on the bar. It has today's chores, the next
seven days with whose turn it'll be, and who did what lately. Press a chore under Coming up to change it. Doing one early?
Press its day.

![The full page, by day and at night](docs/page.png)

The same on a phone:

![The full page on a phone, by day and at night](docs/phone.png)

**A new chore** takes a name, whose job it is and how often. Press nobody and it's anyone's, press one person and it's
always theirs, and press several to take turns in that order. Under "So that's" you see what you'll get.

![Adding a chore that three people take turns with](docs/change.png)

It can come round:

- every day, or every few days
- on certain days, every week or every few weeks
- on any day of the week, once a week or once every few weeks
- every month on a day, or the last day in shorter months
- just once

## The rules

**When a chore is late.** It stays on the wall and says how late it is, until someone does it or the next one is due.
Then the next one takes its place, with the next person's face. There's never more than one of the same chore.

| | |
|---|---|
| Bins every Tuesday, not done | On Thursday it says "2 days late". Next Tuesday it's a new one, and the next person's turn |
| Dishes every day, not done | Tomorrow it's tomorrow's dishes, so it's never late |
| Any day of the week, not done | It can wait until Sunday, and on Monday a new week starts. Once every 2 weeks, it can wait until the second Sunday |
| Just once, not done | It stays until it's done, however long that takes |

**Whose turn it is** follows from the date and nothing else. Late, early, or done by someone else: the next turn is
still whose it was going to be. Whoever does it gets the credit.

- When you change a chore, the first person in line has the next turn, and it goes on from there.
- When someone leaves the family, the others keep their order, and a turn that was theirs goes to the next in line. When
  nobody is left, it's anyone's.
- Someone new joins a rotation when you add them to it.

**Counting.** Everything is counted from the day a chore starts. "Every 2 weeks on Monday" begins with the first Monday
from that day on. Weeks run from Monday to Sunday, so an "any day" chore that starts on a Friday has a short first week.
A new day starts at midnight in your family's time zone, whatever time the screen thinks it is.

**Changing a chore** leaves what was already done alone, also its old name. New days count from today, so nothing is
suddenly late.

**What's kept.** Who did what is kept for 35 days and then forgotten. The full page shows the last 7, and the rest when
you press Show older. A chore for just once leaves the wall the day after it's done.

There are no points, streaks or prizes.

## Ask an assistant

You can also just ask Claude, or another assistant. Connect it first, in Settings, under Assistants. Then say things like:

- "Whose turn is it to do the dishes this weekend?"
- "Maya did the bins."
- "Add watering the plants, every Saturday. Sam and Maya take turns."

It can see what's to do and what was done, mark chores done or not done, and add, change and remove them. When you don't
say who did it, you get the credit. It looks at most 14 days ahead and 35 back.

## In every theme

![The tile in every theme](docs/themes.png)

## For developers

Plain JavaScript with nothing to build. [server.js](server.js) keeps the chores and works out what's due,
[views.js](views.js) draws the tile and the page. It uses no keys, no AI and nothing outside your frame.

```bash
node --test
```

[server.test.mjs](server.test.mjs) checks the chores, [views.test.mjs](views.test.mjs) what the tile shows, and
[actions.test.mjs](actions.test.mjs) what assistants can do.

- Days are whole numbers, so time zones and clock changes only matter in two small functions, `dayIn` and
  `untilTomorrow`.
- Each time a chore comes round is a numbered round, worked out by `rounds(repeat, start)`. Late chores and turns follow
  from the number and today's date. Nothing runs at midnight, and a frame that was off has nothing to catch up on.
- Only chores (`chore:<id>`) and ticks (`done:<chore>:<day it was due>`) are saved. A tick is saved first, and who did it
  after that. Old ticks are cleared when a new one is saved, except one that still says a chore is done.
- A screen says which day's chore it means and how it should be, `{ "done": true }`. So two screens, two quick taps or a
  tap at midnight can't undo each other or land on the wrong day.
- To try a change, follow `contributions/modules.md` in the Family Frame repo.

## Licence

[MIT](LICENSE).
