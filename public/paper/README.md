# public/paper

The paper look: the engine (`paper.js`, `doll.js`, `shapes.js`, `parts.js`,
`motion.js`), its tokens and sheets (`tokens.css`, `paper.css`, `legacy.css`), the
round kit (`round-kit.js`, `round-kit.css`), the sounds (`sound.js`, `sounds/`) and
what the TV and the phones agree on. This file holds the agreements, and how to use
the round kit.

## Lobby messages

The lobby game is seven questions with three answers each, in `Doll.QUESTIONS`
(`doll.js`). The answers cut each player's tonttu. Nobody scores in the lobby game.
When two players cut the same tonttu, the TV stamps HASH COLLISION, and that's all.

An answer is a number: `0`, `1` or `2` is the place of the answer in
`Doll.QUESTIONS[i].a`, and `null` is a question not answered yet. Answers always
travel as an array of seven, in the order of `Doll.QUESTIONS`.

### Phone to TV

```js
{ t: 'orn', answers: [a0, a1, a2, a3, a4, a5, a6] }
```

| field     | type                         | what                                                    |
|-----------|------------------------------|---------------------------------------------------------|
| `t`       | `'orn'`                      | the lobby game's message                                |
| `answers` | array of 7, each `0`, `1`, `2` or `null` | everything this player has answered so far  |

- The phone sends the whole array after every tap, and again after a reconnect.
  To start over ("Change my answers"), it sends seven `null`s.
- The TV reads it in the lobby only. At any other time it does nothing with it.
- The TV reads the array with `Doll.read`: a value that isn't 0, 1 or 2 counts as
  `null`, a short array is filled up with `null`s, and anything past seven is left out.
- Old phones still work: `{ t: 'orn', bits: [b0..b5] }`, six of `0`, `1` or `null`
  from the old six questions. The TV turns them into answers with `Doll.fromBits`,
  and an answer whose bit is still `null` stays `null`. When a message has both,
  `answers` counts and `bits` is left out.

### TV to phone

The lobby view comes in the usual view message, `{ t: 'view', view, me }`, and
`me` stays as it is (`me.color` is still the hex of the player's colour).

```js
view = {
  kind: 'deck',
  id: DECK_ID,
  answers: [a0, a1, a2, a3, a4, a5, a6] | null,
  radar: null | { alone: true } | { twins: [name, ...] } | { near: name, d },
  colour: 0..15,
}
```

| field     | type                                   | what                                                                 |
|-----------|----------------------------------------|----------------------------------------------------------------------|
| `kind`    | `'deck'`                               | the lobby game's view                                                |
| `id`      | string                                 | the same for the whole lobby. A view with the id a phone already shows is news for that screen, not a new screen (phone.js calls `onUpdate(view)`) |
| `answers` | array of 7, each `0`, `1`, `2` or `null`, or `null` | what the TV has for this player. `null` before the first answer |
| `radar`   | `null` or one of the three objects     | this player's twin, or the nearest tonttu (below)                    |
| `colour`  | integer 0 to 15                        | the player's seat: the join order, so no two players in a room share one. The hat is `Paper.hatFor(colour)`, the colour in CSS `var(--hat-N)` with N = colour + 1 |

For the old phone page (`rounds/lobby-phone.js`, until it is replaced) the view also
carries `bits`: the answers turned back into the old six cards, six of `0`, `1` or
`null` (the other way round from `Doll.fromBits`). An answer the old cards have no
place for, an answer `2`, stays `null`. New phones leave `bits` alone, and it goes
when the old page goes.

`radar`:

- `null`: this player hasn't answered all seven yet.
- `{ alone: true }`: this player has, and nobody else has yet.
- `{ twins: ['Aino', 'Pekka'] }`: the other players with the same answers to all
  seven (`Doll.same`), by name.
- `{ near: 'Aino', d: 2 }`: nobody has the same tonttu. `near` is the nearest one,
  by name, and `d` (an integer 1 to 7) how many of the seven questions the two
  answered differently (`Doll.distance`).

The TV sends every phone in the lobby a new view whenever someone's answers, or
who is in the room, change. A name is up to 16 characters.

## Round kit

`round-kit.js` and `round-kit.css` hold what more than one round needs, so no round
cuts its own. They come from Santa's Census, and `rounds/census.js` uses every piece:
read it next to this. The TV loads both files after the other paper files. The phone
loads `round-kit.js` only. Nothing in the kit runs by itself or plays a sound: a round
calls each piece by name (`Kit.ruler`, `Kit.pile` and so on), and keeps its
`api.sound` calls where they were.

### Time and cutting

| call | what it does |
|------|--------------|
| `Kit.beats()` | A timeline: `{ later(ms, fn), flush() }`. `later` runs `fn` after `ms`, `flush` drops what hasn't run. Flush when a question ends, so a reveal the host skips can't play into the next question or cover a phone's view. |
| `Kit.ahead(root, jobs)` | Runs `jobs` (functions) one a frame once `root.arrived`, such as cutting a reveal's pieces while the room answers. Returns `{ finish() }`: call it when the reveal comes, to do what's left at once. It stops by itself when the scene leaves. |
| `Kit.bring(el, lead, move, o)` | Brings in a piece that was cut out of sight: put it in the scene with `style="opacity:0.001"` (a hidden piece isn't cut), and at its moment `Kit.bring` drops it (`move` `'drop'`, the default) or sticks it (`'stick'`) after `lead` steps. `o` goes to `Motion.drop`. Returns the move's promise. |

So a reveal is: `Kit.ahead` cuts its pieces out of sight while the phones answer,
`finish()` when the answers are in, then `Kit.beats().later(...)` brings each piece in
with `Kit.bring`, at the moments the round's sounds play.

### Words

| call | what it does |
|------|--------------|
| `Kit.keep(text)` | A short quote, such as `"quick question"`, stays on one line. Call it before escaping. |
| `Kit.fitStrip(strip, text, o)` | A line on a strip takes `o.lines` lines at most (2): a longer one is set smaller on the strip, 2 px at a time, down to `o.least` (40 px). `text` is the element holding the words, or a selector inside the strip. `o.leading` is the strip's line-height (1.2). Call it in `api.show`'s `after`. |
| `Kit.corner(units, done, line)` | The corner, top right, for a round of several parts: a himmeli with a straw unit for each part, `done` of them built, beside one painted line (`'Question 2 of 5'`). Markup to put in each scene. A round that doesn't put it in keeps the frame's corner. |

### Scenes and pieces

`Kit.rulesCard(o)` returns the markup of a whole rules card (plan 3.2). It has:
- the round's name and the `corner`;
- one painted `lead` line;
- the `rules`, one short sentence each, on birch tags on one twine, a straw numeral
  beside each;
- the `stamp` (one word) on the first tag;
- the `points` as straw stickers stuck on the last tag;
- the shape `prop` (by name, `propSize` 360) on the right.

`cls` adds the round's own classes to the scene. `seed` (0) is added to every piece's
seed, so two rounds' cards aren't cut alike. Show it with `api.show`.

`Kit.ruler(o)` returns the markup of a ruler and where its numbers lie:
`{ html, x(v), left, width, step }`.
- It is a birch strip with a mark for every whole number from `o.from` (0) to `o.to`,
  with numbers printed under the marks: every one, every other or every fifth, as the
  room allows.
- It takes the room from `o.left` to `o.right`. A number gets at most `o.most`
  (`--kit-step-max`), and the ruler stands centred in the room it doesn't need. `o.top`
  is its upper edge.
- It is cut out of sight, for `Kit.bring`, unless `o.hidden` is `false`.

`Kit.pile(items, o)` piles pieces, such as players' tokens, over a ruler, each on its
number. Each item is `{ v, ... }`, and you pass `o.x` (the ruler's `x`), `o.w` (the
token plus `--kit-token-gap`), `o.lo`, `o.hi` and `o.room(v)`.
- A pile stands as one column on its number, `o.pitch` (`--kit-pitch`) apart, or closer
  down to `o.least` (`--kit-pitch-least`) when `o.room(v)` is short.
- Only when that isn't enough does it stand as columns side by side. Touching piles move
  apart as little as they can, between column centres `o.lo` and `o.hi`.
- Each item gets `x`, `row` and `lift` (how far over the lowest row it stands).
- It returns the piles, `{ v, list, cols, rows, pitch, mid, top }`: `mid` is where a
  pile's middle stands, and `top` is the lift of its highest row.
- Give each token the class `kit-piled`, and `kit-off` when it counts for nothing: the
  disc goes dim and the letters stay full ink.

`Kit.spot(w, o)` finds where a piece `w` px wide, such as the head tonttu's note, can
lie over the piles.
- It tries left edges from `o.hi - w` down to `o.lo`, `o.step` (12) apart.
- `o.floor(a, b)` says how low its lower edge can go over `a..b`, or `null` where it
  can't lie at all.
- It returns `{ left, bottom }` where the piece lies lowest, and among equals the one
  furthest right, or `null`.
- To keep the piles under it on their numbers, lay them out again inside `floor` with
  the piece's height taken from their room, and return `null` if that costs a column.
  `rounds/census.js` does this.

### Sizes

The `--kit-` tokens are in `round-kit.css`:
- `--kit-ruler-h`, `--kit-ruler-pad` and `--kit-step-max` for the ruler;
- `--kit-token-gap`, `--kit-pitch`, `--kit-pitch-least` and `--kit-hat` (the smaller
  hat of a piled token) for the piles.

Like every token they are read once from `:root`. A round that wants another size
passes it as an option, and a round that restyles a kit piece names its own scene in
the rule (`.cn-rules .kit-lead`).
The classes are `kit-rules`, `kit-lead`, `kit-steps`, `kit-nums`, `kit-col`,
`kit-rule`, `kit-points`, `kit-prop`, `kit-ruler`, `kit-tick`, `kit-piled` and
`kit-off`.
