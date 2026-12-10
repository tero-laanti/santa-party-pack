# public/paper

The paper look: the engine (`paper.js`, `doll.js`, `shapes.js`, `parts.js`,
`motion.js`), its tokens and sheets (`tokens.css`, `paper.css`, `tv-frame.css`, `phone-frame.css`), the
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
| `Kit.ahead(root, jobs, o)` | Runs `jobs` (functions) one a frame once `root.arrived`, such as cutting a reveal's pieces while the room answers. Returns `{ add(job), finish() }`: `add` queues one more job (also after `finish`), `finish` does what's queued at once, when the reveal comes. `o.quiet: true` runs a job only in a frame where nothing on the table moves (the candle's flicker doesn't count), Sweater's rule. It stops by itself when the scene leaves. |
| `Kit.bring(el, lead, move, o)` | Brings in a piece that was cut out of sight: put it in the scene with `style="opacity:0.001"` (a hidden piece isn't cut), and at its moment `Kit.bring` drops it (`move` `'drop'`, the default) or sticks it (`'stick'`) after `lead` steps. `o` goes to `Motion.drop`. Returns the move's promise. |

So a reveal is: `Kit.ahead` cuts its pieces out of sight while the phones answer,
`finish()` when the answers are in, then `Kit.beats().later(...)` brings each piece in
with `Kit.bring`, at the moments the round's sounds play.

The foot during a reveal: once the answers are in, the time and the count go, and the
row of tokens stays where it was, every hat as it ended (a hat beside its token is an
answer that never came). It stays for as long as no piece of the scene lies where the
row does, and goes at the next question, at the end of the round, or as soon as a piece
reaches into it (the frame reads the scene's layout each time it changes). So a reveal
either keeps above the foot, as its question did, and the room stays on the table under
it, or uses the whole height, and the row makes way. Either way, never leave the bottom
quarter empty on purpose.

### Words

| call | what it does |
|------|--------------|
| `Kit.keep(text)` | A short quote, such as `"quick question"`, stays on one line. Call it before escaping. |
| `Kit.hug(sheet)` | A sheet or tag whose words wrap is made as wide as its longest line, not as wide as the room it was given. Only one of two lines or more changes, and only if its lines stay as they were. Call it once the sheet is in the page. |
| `Parts.twoLines(root, sel)` | A name too wide for its place even at its smallest size goes onto two lines (class `two`); one with no space is cut in half with a hyphen. `sel` defaults to the scoreboard's tags and the finale's steps. |
| `Parts.figure(n, sign)` | A number written the one way the game writes numbers (voice guide 15): `4 350` with a narrow no-break space, a real minus `−40`, and with `sign` `+1 200`. Plain text, to escape like any other. `Parts.digits`/`Parts.signed` are the same in cut figures. |
| `Kit.fitStrip(strip, text, o)` | A line on a strip takes `o.lines` lines at most (2): a longer one is set smaller on the strip, 2 px at a time, down to `o.least` (40 px). `text` is the element holding the words, or a selector inside the strip. `o.leading` is the strip's line-height (1.2). Call it in `api.show`'s `after`. |
| `Kit.whoRow(crew, o)`, `Kit.footTop()` | For a round of a live view (`api.channel`), whose foot the frame leaves empty: a token on a cord for each player, where and as the frame's own row lies while phones answer. `o.cls`, `o.seed`, `o.on` (a Set of the pids whose hat is on). Put the hat on later with `tok.setAttribute('on', '')` and `Motion.land(tok._hat)`. `Kit.footTop()` is where the foot begins (the frame's count lies at `footTop() - 8`). |
| `Kit.corner(units, done, line)` | The corner, top right, for a round of several parts: a himmeli with a straw unit for each part, `done` of them built, beside one painted line (`'Question 2 of 5'`). Markup to put in each scene. A round that doesn't put it in keeps the frame's corner. |

### Scenes and pieces

`Kit.rulesCard(o)` returns the markup of a whole rules card (plan 3.2). It has:
- the round's name and the `corner`;
- one painted `lead` line;
- the `rules`, one short sentence each, on birch tags on one twine, a straw numeral
  beside each;
- the `stamp` (one word) on the first tag;
- the `points` as straw stickers stuck on the last tag;
- the shape `prop` (by name, `propSize` 360) on the right, or `propHtml`, markup of
  the round's own in its place (a team of shapes, a demo with tokens);
- `more`: markup put last in the scene, such as pieces that come later.

`cls` adds the round's own classes to the scene. `seed` (0) is added to every piece's
seed, so two rounds' cards aren't cut alike. `stampInk: true` prints the stamp in ink,
for one that isn't a loss or a failure (red is only for those). Show it with `api.show`.

### Shapes

`Shapes` (`shapes.js`) is the library of cut-paper shapes, on the TV and the phone.
`<p-shape name size>` cuts one. A round registers its own with `Shapes.add(name, shape)`
(or `Shapes.add({ name: shape, ... })`) in a file both pages load, such as its
`-phone.js`, and then uses `<p-shape name>` like any other. Name them with the round's
prefix; a library name can't be taken. A shape is `{ w, h, parts }`, each part
`[paper, path, opts]`:
- paper: a paper's name, `'ink'`, or `'@token'` for any colour token (`'@straw-dark'`);
- opts: `s` (a line that width), `cap`, `dash`, `eo` (holes), `lift`, `tone` (0 to 1, a
  shade of the paper), `clip` (a path the part is cut to, for a print on a present).

A shape can also have `ties` and `bow` (twine round a present), `knot`, `tear: 'coarse'`
(a present torn in two, `half="left|right"`), or `cut(W, H)` for one that is as wide and
tall as its box (`w`/`h` attributes, no aspect ratio). `Shapes.print(name, o)` is a shape
printed flat in ink in a line of text, as inline SVG (`o.cls`, `o.label`).
`Shapes.warm([[name, width], ...])` traces shapes ahead, before a scene needs them.

Colours follow plan 2.2: birch things, straw for what scores, spruce for small trims,
snow small, and lingonberry only for a loss, a conflict or Krampus.

`<p-stamp ink>` is a stamp printed in ink, for one that must not read as a loss next to
one that does (SHIPPED beside CONFLICT).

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

## The phone frame

`phone.html` loads the paper files, `paper/draw.js` and the rounds' phone files, then
`phone.js`. `phone.js` draws the frame: the header (your hat, name, points and place,
and the Mission note), the host's strip with the Host tab, the host's sheets, the
veil when something is wrong, and the views every round shares. Its look is
`phone-frame.css`. A round's own view (`VIEWS[kind]`, see `rounds/rounds.js`) is
built with the same helpers, which are globals of `phone.js`.

### The shared views

| view `kind` | what the phone shows |
|-------------|----------------------|
| `wait` | Your tonttu, the title in cut letters, one line, and what you sent last. With `tone: 'win'` it's your result: your tag with a straw sticker put down on it, holding the title (`+200`), and the line why under it. With `tone: 'loss'` your tag gets no sticker. A real loss (the round took points: the TV sends `points`, what the round did to your score; or a title of −N; or `fail`, from `api.wait(..., 'fail')`, a conflict or a bust) is a torn lingonberry slip with the title and the line (birch with `?loss=birch`). A miss, a loss that cost nothing, is a plain birch slip: "No points this time.", the line under it, and the round's title small over it. |
| `intro` | The round's name in cut letters and its story. |
| `break` | Your tag with your points, your place, and for the host the Carry on strip. |
| `text` | The question on a torn strip, a birch pad to write on, and Send. With `drawing`, the drawing lies on the table as the TV shows it: a cut-paper sweater (`<pd-sweater>`), or ink and cut-outs on a birch sheet for a blank drawing. |
| `choice` | The question and the answers as birch tags. With `nums` it's a vote: a tap turns a tag straw, and the Send vote strip sends it. Without, the tap sends. `apart: n`: the first n answers lie apart under the list as a wide tag ("Nobody brought it" under the names). `hats: [colour or { colour, answers } or null, ...]`: an answer that is a player shows their hat, cut as they answered with `answers` (Doll.code). |
| `draw` | The drawing view (Ugly Sweater, Chimney Whispers). |

A choice never scrolls while that can be helped, at 360 by 640 too. Tags stay at
least 48 px high and their words 16 px. When they don't fit, `fitOptions` tries these
in turn:
1. Smaller tags.
2. A slimmer question and closer gaps, without the line "The numbers match the TV."
3. Two columns. Short answers (24 letters or fewer) always get them. Longer ones get
   them only when there are more than eight.
4. Two dense columns: each tag 44 px high, enough for a thumb. Sixteen names fit at
   360 by 640 this way.

Only a list that still doesn't fit scrolls. A vote among sixteen at 360 by 640 does.
It then says "Scroll down for N more" under its faded edge. Eight answers of 70
letters fit at 360 by 640, the host's phone too.

### Helpers for a round's phone view

| helper | what it does |
|--------|--------------|
| `paperScreen(root, o)` | Puts a paper screen in `#main`, cuts its pieces and drops them in. `o.after(root)` runs before it is cut (the place to size things). `o.landed(root)` runs once its pieces have landed, for a piece that comes after them. `o.drop: false` skips the drop, for a screen sent again. `o.skip`: a selector for pieces that don't drop with the rest (one that starts hidden and comes later; `Motion.scene` takes the same). `o.dock: true` lets the Host tab lie beside the screen's straw strip (below). |
| `mainKey(label, o)`, `key(label, o)` | A straw strip (`mainKey`) or a birch tag inside a real button. `o.kind: ''` is a square key, which keeps its own square size. `o.paper: 'lingon'` is a key that ends something, with pale words. `o.cls` adds classes. |
| `buzz(pattern)` | The phone buzzes (ms or a pattern), only once someone has touched the page: before that Chrome refuses and logs an error. |
| `setOff(b, off)`, `setLabel(b, text)` | A key that can't be pressed, and a key's new word. |
| `statusLine(seed)` | What went wrong under the answers. `line.say(text)` puts pale words on a torn lingonberry slip, as red is for losses and failures. `line.say(text, true)` is calm news in soft paint, such as `Sending…`. `line.say('')` clears it, and it takes no room then. |
| `ask(question, yes, onYes, o)` | The host is asked before something that can't be taken back. A sheet holds the question on birch, the `yes` key, and Go back. `o.lose: true` makes the yes key lingonberry, for a key that ends something. `o.host: true` means the question goes when the host controls go. Any other question goes with its screen. |
| `drawingPiece(drawing)` | A drawing to look at, as big as fits in the room the box is given. |
| `moreBelow(list)` | A line to put under a list that scrolls: `Scroll down for 3 more`, counting the pieces below the edge or under its fade. Call `line.show()` once it is in the page; it keeps up as the list scrolls, and takes no room when the list fits. The host's sheets use it. |
| `cutTitle(text, cls)`, `paint(tag, cls, text)` | A title in cut letters, and painted words on the table. |

**The docked Host tab.** On the host's phone the Host tab has a row of its own at the
bottom. A screen whose last element is its straw strip (`.ph-send`, which `mainKey`
makes) can pass `dock: true`. The Host tab then lies at the left of the strip's row,
and the screen gets the row back. That only happens while the strip has nothing else
on it, such as the break the host asked for. The text, choice and break views dock.
A round's view can do the same.

### The paper drawing

`paper/draw.js` holds `PaperDraw`, the drawing as cut paper, for the TV and the phone.
- `PaperDraw.piece(drawing, W, o)` cuts a sweater whole for the TV.
- `PaperDraw.easel(canvas, drawing)` paints the phone's drawing sheet.
- `<pd-sweater base seed>` is a sweater as wide as CSS makes it. Plain, it's a blank
  one in wool `base`. With `el.drawing = {...}` set before it goes in the page, it's
  that drawing.

Both pages load it after `draw.js`, with `paper/shapes.js` before it.
