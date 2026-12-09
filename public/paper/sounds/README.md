# The sounds

Drop recordings here. The game plays a cue from its file when there is one, and as the beep it has always made when there isn't. So nothing has to be ready at once: one good fanfare is already a better night.

## How a file gets played

1. Name the file after its cue, from the tables below, and put it in this folder.
2. Write the file's name on a line of the `RECORDED` list at the top of `public/paper/sound.js`.
3. Run `node tools/paper-lint.js`. It says when the list and this folder don't agree: a file that is not on the list is never played, and a name on the list without a file puts an error in the console on party night.

A second take of a cue gets a number: `fanfare.mp3`, `fanfare-2.mp3`, `fanfare-3.mp3`. The takes play in turn, which helps most for the cues that come up often.

## The format

| | |
|---|---|
| File type | MP3, mono, 128 kbps, 44.1 or 48 kHz. A WAV works too and is fine for trying a sound out. Don't use OGG: Safari may not play it. |
| Start | The sound starts within 20 ms of the start of the file. A cue with silence before it sounds late. |
| End | A short fade at the end, 30 ms or more, so the file doesn't click when it stops. |
| Loudness | The same for every file: about -16 LUFS for anything longer than a second, and a loudest peak of about -3 dB for the short ones (a meter can't measure the loudness of a snip). No file peaks above -1 dB. |
| Size | All the cues and lines together should stay near 1.3 MB. |

Level every file the same way, and don't make the small sounds quieter yourself. The game sets how loud each cue plays against the others: that is the "Plays at" column.

On top of that, every recording plays at half of what is in the file. A file at -16 LUFS then comes out at about -22, which is about as loud as a TV programme, so the TV's volume can stay where it is. It also leaves room for two sounds at once. One compressor on the output holds a fanfare, a line and a bell at the same moment under the limit, and leaves one sound on its own untouched.

A recording will still sound louder than the beep it replaces, because the beeps are quiet. Expect to turn the TV down a little when the first files go in.

## The fifteen cues the game has today

"Used" counts the places in the code that play the cue. "Until then" is what plays while this folder has no file for it.

| Cue | File | When it plays | Used | The paper sound | Length | Plays at | Until then |
|---|---|---|---|---|---|---|---|
| `fanfare` | `fanfare.mp3` | A winner, a big reveal | 19 | Kantele chord with sleigh bells | 1.5 to 2 s | 100% | Today's beep, 1.6 s |
| `swish` | `swish.mp3` | A card or a scene slides in | 9 | Paper sliding on the table | 0.4 to 0.8 s | 60% | Today's beep, 0.2 s |
| `drumroll` | `drumroll.mp3` | Before a reveal | 9 | Fingers drumming on a wooden table | 1 to 1.6 s | 80% | Today's beep, 1 s |
| `bell` | `bell.mp3` | A highlight, an award card | 9 | One sleigh bell | up to 1 s | 80% | Today's beep, 0.9 s |
| `go` | `go.mp3` | A timed challenge starts | 6 | Two knocks and a snip | up to 1 s | 90% | Today's beep, 0.8 s |
| `pop` | `pop.mp3` | A small thing appears | 5 | A soft tap, a hat landing | up to 0.3 s | 60% | Today's beep, 0.1 s |
| `tick` | `tick.mp3` | Each of the last five seconds | 4 | A small snip | up to 0.4 s | 50% | Today's beep, 0.06 s |
| `lock` | `lock.mp3` | An answer is locked in | 3 | A rubber stamp | up to 0.5 s | 60% | Today's beep, 0.05 s |
| `crash` | `crash.mp3` | The sleigh tips over, a present rips | 3 | A long tear | 1 to 2 s | 90% | Today's beep, 0.8 s |
| `join` | `join.mp3` | A phone joins the lobby | 1 | Snip and rustle | up to 0.6 s: it plays for every phone | 60% | Today's beep, 0.3 s |
| `start` | `start.mp3` | Each round's title card | 1 | A table sweep | 1 to 2 s | 80% | Today's beep, 0.7 s |
| `allIn` | `all-in.mp3` | Everyone has answered | 1 | Two knocks | up to 1 s | 70% | Today's beep, 0.4 s |
| `timeUp` | `time-up.mp3` | Time ran out | 1 | One long cut | about 1 s | 80% | Today's beep, 0.5 s |
| `sad` | `sad.mp3` | A loss, nobody won | 1 | One low pluck | 1 to 2.5 s | 80% | Today's beep, 0.75 s |
| `jingle` | `jingle.mp3` | The first round's title card | 1 | The carol on kantele | about 3 s | 90% | Today's beep, 2.8 s |

Two file names differ from their cue: `all-in.mp3` and `time-up.mp3`. File names here are in small letters with dashes.

`sound-suggestions.md`, next to the plan, lists CC0 recordings to listen to for each of these.

## The eight paper moves

New cues for the moves of the paper look. The game never had a beep for them, so until a file is here each one plays a quiet stand-in: a breath of noise or a soft thud, enough to hear when the move comes.

| Cue | File | The move | Length | Plays at | Until then |
|---|---|---|---|---|---|
| `snip` | `snip.mp3` | Scissors close: a piece is cut out | up to 0.3 s | 50% | Stand-in, 0.1 s |
| `tear` | `tear.mp3` | Paper is torn | 0.5 to 1.5 s | 70% | Stand-in, 0.45 s |
| `stamp` | `stamp.mp3` | A rubber stamp comes down | up to 0.5 s | 70% | Stand-in, 0.12 s |
| `rustle` | `rustle.mp3` | Paper is picked up or shuffled | up to 0.8 s | 40% | Stand-in, 0.3 s |
| `knock` | `knock.mp3` | One knock on the table | up to 0.3 s | 70% | Stand-in, 0.1 s |
| `slide` | `slide.mp3` | A piece slides across the table | up to 0.6 s | 50% | Stand-in, 0.22 s |
| `unfold` | `unfold.mp3` | A folded card opens | up to 0.6 s | 50% | Stand-in, 0.2 s |
| `pluck` | `pluck.mp3` | One kantele string | up to 1.5 s | 70% | Stand-in, 0.5 s |

A piece drops in 417 ms and a scene never moves for more than 1.6 s, so a sound for a move should be over when the move is.

## The announcer

One person, about 30 lines. A line is a file named `say-` and then the line in small letters with dashes, and the game plays it with `Sound.say('scores-so-far')`. The cues go quiet under a line and come back after it. A line with no file is silent, so lines can arrive one at a time too.

| Line | File |
|---|---|
| A round's name, for each of the sixteen rounds | `say-round-` and the round's id, as in `say-round-census.mp3`. The ids are in `public/games.js`. |
| "Scores so far" | `say-scores-so-far.mp3` |
| "Double points" | `say-double-points.mp3` |
| "Glögi break" | `say-glogi-break.mp3` |
| "Third place" | `say-third-place.mp3` |
| "Second place" | `say-second-place.mp3` |
| "The real Santa is" | `say-the-real-santa-is.mp3` |

File names have only the letters a to z, numbers and dashes, so "Glögi" is `glogi`. A stand-in voice from `sound-suggestions.md` is named the same way: "Go" is `say-go.mp3` and "Time's up" is `say-time-up.mp3`. Players' names are never spoken. Leave about 100 ms of room before the first word and after the last. Level the lines to about -16 LUFS, like the long cues. A line plays at 100%. Nothing in the game calls `Sound.say` yet: the package that puts a line into the game adds its row to this table.

## The lobby loop

Optional. `bed-lobby.mp3` loops quietly while the lobby is up: `Sound.bed(true)` starts it and `Sound.bed(false)` fades it out. It plays at 25%, so it stays under talk. Level it like the others, to about -16 LUFS. Cut it so the end runs into the start without a gap, 30 seconds or longer. Nothing in the game calls `Sound.bed` yet either.

## Where each file came from

Add a line here for every file that goes into this folder: who made it or where it was found, and its licence. Nothing in the folder needs a credit today, because the folder is empty.
