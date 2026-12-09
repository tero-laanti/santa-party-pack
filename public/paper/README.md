# public/paper

The paper look: the engine (`paper.js`, `doll.js`, `shapes.js`, `parts.js`,
`motion.js`), its tokens and sheets (`tokens.css`, `paper.css`, `legacy.css`), the
sounds (`sound.js`, `sounds/`) and what the TV and the phones agree on. This file
holds the agreements.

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
