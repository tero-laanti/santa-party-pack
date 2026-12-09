# The sounds

The TV plays every cue of the night from the files in this folder: 49 cue files and the lobby loop. A cue with no file plays the beep it has always made, so the game works with none of them.

To hear them all, open `sound-check.html` next to the game's own page (on the party computer, `http://localhost:3030/sound-check.html` when the game runs on port 3030). It has a button for every cue and every take, a night of the party pack in a minute, and the numbers of every file.

## How a file gets in

The files here are made, not copied. The recordings are in `tools/sounds/src/`, and `tools/sounds/prepare.mjs` cuts, levels and encodes them:

1. Put the recording in `tools/sounds/src/`.
2. Give it a row in `SOURCES` in `tools/sounds/prepare.mjs`: the cue, the part of the recording to keep, the fade, and the takes. The comments there say how.
3. Run `node tools/sounds/prepare.mjs` (it needs ffmpeg). It writes the MP3s here, writes the `RECORDED` list at the top of `public/paper/sound.js` and `levels.json`, and measures every file against the rules below. It takes about 20 seconds, and the same recordings always make the same files.
4. Add the recording to `tools/sounds/CREDITS.md`.
5. Run `node tools/paper-lint.js`. It says when the `RECORDED` list and this folder don't agree.

Without ffmpeg a file can still go in by hand: name it after its cue, put it here, and write its name on a line of `RECORDED`. A second take of a cue gets a number: `pop.mp3`, `pop-2.mp3`, `pop-3.mp3`.

## The format

| | |
|---|---|
| File type | MP3, mono, 44.1 kHz, 128 kbps. The owner's music stays in stereo: the jingle at 128 kbps, the lobby loop at 96 kbps. No tags. |
| Start | The sound starts within 20 ms of the start of the file. |
| End | A fade of 30 ms or more, so nothing clicks when it stops. |
| Loudness | The loudest 400 ms of every take (EBU R128 momentary loudness) at -14 LUFS. A take of a second or more then comes out between -16 and -19 LUFS integrated. |
| Short hard sounds | A knock or a snip reaches the peak limit before -14 LUFS. It stops at -1.5 dBTP, after at most 3 to 5 dB of limiting on its loudest peaks (`limit` in `SOURCES`). |
| Peak | No file over -1 dBTP. `prepare.mjs` measures the finished MP3 again. |
| Stereo | The TV plays a mono file from both speakers, 3 dB louder than the meter reads it. A stereo cue is levelled 3 dB higher on the meter, to -11 LUFS, to sound as loud. |
| The drum roll | Levelled to -16 LUFS integrated instead, because it builds. |
| The lobby loop | -16 LUFS integrated, as the meter reads the stereo file. |
| Size | The 49 cue files are about 890 KB. The lobby loop alone is 750 KB, and the TV asks for it only after the page has loaded and the sound is on. |

Every file is levelled the same way, so the files themselves are not the balance. How loud a cue plays against the others is its "Plays at" level in the `CUES` table of `sound.js`. On top of that, every recording plays at half of what is in its file, which brings the fanfare to about -19 LUFS integrated as it plays, a little above a TV programme at -23. One compressor on the output keeps two loud sounds at once under the limit and leaves a sound on its own untouched.

## The balance

The fanfare is the loudest sound of the night and the rarest. Everything else was set against it by measuring each file's loudest 100 ms (K-weighted, as a loudness meter weighs it), because for a short sound that is what the ear goes by. The table's last column is the result: how loud each cue comes out in the room against the fanfare, in dB.

The big one-offs come closest to the fanfare: the smash at -1.5 dB, the trombone at -2. The winners' harp and the reveal sit about 4.5 dB under it. The sounds that come many times a round are lowest: the slides at -12, the sleigh bells and the light drops at -11, the scissors at -10. The levels were set by measurement. Listen to them in `sound-check.html` on the TV that will be used, and change a "Plays at" in `sound.js` where the ear disagrees.

## Variations

- A cue heard more than once a round has two or three takes: the same recording a few percent faster or slower, or cut a little differently. The takes play in turn.
- Every time a recording plays, it plays up to 2 % faster or slower, so even one take never sounds quite the same twice. The fanfare, the jingle and the trombone always play as they are.
- The same cue twice within 50 ms is heard once. A cue that starts while the same cue still rings plays 20 % quieter for each one still ringing, down to 45 %, so a run of slides or stamps never adds up to a loud one.
- The drum roll never plays twice at once. A cue that ends it (the reveal, the fanfare, the harp, the sad string, the trombone, and a few more) stops it at once.

## The cues

| Cue | File | What it is | When it plays | Takes | Length | Plays at | Against the fanfare |
|---|---|---|---|---|---|---|---|
| `fanfare` | `fanfare.mp3` | Trumpets | The winner of the night on the final board | 1 | 3.2 s | 100% | 0 |
| `jingle` | `jingle.mp3` | The owner's Joulun Kantele, stereo | The first round's title card, once a night | 1 | 5.9 s | 60% | -0.7 on its plucks, about -3 over 3 s |
| `crash` | `crash.mp3` | A smash | Something breaks: Krampus force-pushes | 1 | 1.0 s | 78% | -1.5 |
| `fail` | `fail.mp3` | The wah-wah trombone | Something goes badly wrong, a few times a night at most | 1 | 4.7 s | 69% | -2.0 |
| `reveal` | `reveal.mp3` | The hit at the end of the drum roll | The answer drops after a drum roll | 2 | 1.3 s | 48% | -4.3 |
| `win` | `win.mp3` | A harp glissando | Every other winner | 3 | 1.9 to 2 s | 60% | -4.6 |
| `spill` | `spill.mp3` | A box of light things falls | Light things fall and spread | 2 | 1.0 s | 40% | -4.9 |
| `go` | `go.mp3` | A referee's whistle | A timed challenge starts | 2 | 0.45 s | 42% | -5.6 |
| `start` | `start.mp3` | Things swept off a table | A card is revealed: a title card, the break card | 2 | 1.0 s | 40% | -5.9 |
| `allIn` | `all-in.mp3` | A short "correct" chime | Everyone has answered | 2 | 0.3 s | 41% | -6.0 |
| `timeUp` | `time-up.mp3` | A kitchen timer's bell | Time is up, a grab closes | 2 | 1.6 to 1.8 s | 41% | -6.0 |
| `sad` | `sad.mp3` | One low guitar string | Nobody won, a plain loss | 2 | 2.0 to 2.1 s | 45% | -6.0 |
| `whoosh` | `whoosh.mp3` | A whoosh | Something fast that happens once | 2 | 0.4 s | 38% | -6.8 |
| `slideLong` | `slide-long.mp3` | A long paper slide | The rules slide in | 2 | 1.5 s | 41% | -7.0 |
| `knock` | `knock.mp3` | One knock on wood | Something heavier lands | 3 | 0.16 s | 47% | -7.0 |
| `tear` | `tear.mp3` | Paper torn once | Paper rips: a merge conflict | 2 | 0.75 s | 56% | -7.2 |
| `drumroll` | `drumroll.mp3` | A snare roll | Before a reveal | 2 | 2.8 to 2.9 s | 46% | -7.7 |
| `lock` | `lock.mp3` | A rubber stamp | A choice is stamped | 3 | 0.17 s | 68% | -7.9 |
| `unfold` | `unfold.mp3` | A pop | Something tight pops open | 2 | 0.2 s | 30% | -8.9 |
| `tick` | `tick.mp3` | One snip of scissors | Each of the last five seconds, a countdown | 3 | 0.28 s | 33% | -10 |
| `bell` | `bell.mp3` | Sleigh bells, one shake | A small good mark | 3 | 0.7 to 0.8 s | 22% | -11 |
| `pop` | `pop.mp3` | A picture laid on paper | Something light lands | 3 | 0.17 s | 54% | -11 |
| `slide` | `slide.mp3` | A short paper swipe | A piece slides into place, often | 3 | 0.6 s | 20% | -12 |
| `join` | none | The beep it always had | A phone joins the lobby | | 0.3 s | 60% | |
| `rustle` | none | A stand-in | A paper move for later | | 0.3 s | 40% | |
| `pluck` | none | A stand-in | A paper move for later | | 0.5 s | 70% | |

Three old names play another cue, at that cue's level: `swish` plays `slide`, `snip` plays `tick` and `stamp` plays `lock`. With no file they keep their own beeps.

File names here are in small letters with dashes, so `allIn` is `all-in.mp3`, `timeUp` is `time-up.mp3` and `slideLong` is `slide-long.mp3`.

## Where each cue plays

The file and line, and why that cue. Every one can be changed by changing the name in the call.

- `fanfare`: `tv.js` 1517, the winner of the night on the final board. `tv.js` 1521, the final board when nobody scored and there is no place to reveal.
- `jingle`: `tv.js` 1407, the first round's title card. The title cards after it play `start`.
- `win`, the harp, for every winner below the winner of the night:
  `tv.js` 1048 a secret mission done. The last card of a round, with its winner: `casino.js` 593, `census.js` 153, `chain.js` 144, `derby.js` 789, `fetch.js` 122, `lem.js` 341, `letters.js` 123, `memory.js` 905, `merge.js` 522, `rooftop.js` 630, `stopwatch.js` 149, `sweater.js` 132, `wishes.js` 134.
  Winners inside a round: `casino.js` 478 a big win and 562 the winner after a drum roll, `census.js` 111 a bullseye, `derby.js` 760 a heat's winner, `fetch.js` 90 a fetch's winner, `lobby.js` 69 the hash collisions and 70 the Snowflake Server, `merge.js` 364 the ? box's jackpot and 376 a sack's quorum, `race.js` 218 the release ships, `rooftop.js` 561 the right riders.
- `reveal`: after a drum roll, when the answer itself drops. `tv.js` 1517 third and second place, `casino.js` 477 the truth, `census.js` 111 the true count when nobody hit it, `rooftop.js` 557 the counters stop.
- `drumroll`: `tv.js` 1512 and 1513, `casino.js` 474 and 561, `census.js` 109, `derby.js` 759, `merge.js` 417, `rooftop.js` 553, `tonttu.js` 95. On the final board the winner's roll is asked for twice. The recording is long enough, so the second call is not heard. The roll lasts 2.8 to 2.9 s, and the sound of what it reveals cuts it off. In the census the count can take longer than the roll, which then ends by itself.
- `fail`, the trombone, kept for the few moments when everything goes wrong: `race.js` 218 the release doesn't ship, and `rooftop.js` 560 the sleigh crashes, when everyone aboard (two or more) guessed wrong and falls off together. Ordinary losses get `sad`.
- `sad`: `casino.js` 478 nobody's bet hit, `derby.js` 733 nobody got a leg right and 760 a heat with no winner, `fetch.js` 91 nobody fetched it, `memory.js` 855 nobody was right, `merge.js` 364 the ? box was a dud, 379 a sack without its quorum, and 425 the last present of a grab, after its drum roll, when nobody grabbed it.
- `crash`, the smash: `merge.js` 393 Krampus force-pushes. The only thing in the game that breaks.
- `spill`: `race.js` 135 a merge conflict, when the presents tip over, and `rooftop.js` 560 the wrong riders fall off the sleigh, when not all of them do.
- `tear`: `merge.js` 355 a gift and 368 the ? box torn between those who grabbed it, 400 the Krampus box grabbed by several, and `memory.js` 808 a memory garbage collected.
- `start`, a card is revealed once: `tv.js` 1407 a round's title card after the first, `tv.js` 706 the break card, `lobby.js` 68 the first card of the ornament check, `derby.js` 634 a heat's card, `merge.js` 263 the Final grab, and `rooftop.js` 596 the card at the end of a ride.
- `timeUp`: `tv.js` 825 a question closes with answers missing, and `merge.js` 322 a grab closes.
- `allIn`: `tv.js` 825 a question closes because everyone has answered.
- `slideLong`: the rules come in, `casino.js` 350 and `rooftop.js` 344.
- `slide`, the soft swipe for what comes often: `casino.js` 487, `chain.js` 93, `derby.js` 730 a leg's answers and 744 the deer move up the track, `letters.js` 54, `memory.js` 855 when nobody answered, `sweater.js` 61.
- `whoosh`, fast and once: `lem.js` 321 the reply is sent, `rooftop.js` 556 riders jump off.
- `go`: `casino.js` 378, `fetch.js` 73, `derby.js` 706, `memory.js` 795, `merge.js` 311, `rooftop.js` 378.
- `tick`: `tv.js` 855 the last five seconds of a question, `merge.js` 315 the same in the merge, `memory.js` 788 the countdown before a picture.
- `lock` and `stamp`, the stamp for a choice someone made: `merge.js` 305 a pick, `derby.js` 682 the bets close, `lem.js` 258 the HALLUCINATION stamp, when nobody agreed or no word counted. It comes once for each pick in the merge, so a run of them gets quieter as they stack.
- `bell`, the sleigh bells for a small good mark: `casino.js` 478 some bets hit, `derby.js` 733 a rider got a leg right, `lem.js` 183 a new message and 258 everyone wrote the same word, `memory.js` 855 most were right.
- `pop`, something light lands: `census.js` 110 each elf who said yes, `derby.js` 665 the carrot sheet, `lem.js` 258 the room's word goes in, `memory.js` 855 a few were right, `merge.js` 268 a present, `race.js` 108 a present is committed, `rooftop.js` 416 the choices of a ride.
- `knock`, something heavier lands: `tv.js` 1524 the awards card, `merge.js` 268 a special present, `race.js` 92 a commit bounces off the lock.
- `unfold`: `merge.js` 351 a gift's lid pops off for the one who grabbed it, and 364 the ? box opens on a prize.
- `join`: `tv.js` 439. It keeps its beep, by the owner's choice.

## The paper moves

`motion.js` sends a `p-move` event when a piece of the paper look starts to move, and `Sound.follow(root)` plays a cue for each move under `root`. The TV doesn't move its pieces with `motion.js` yet, so nothing calls it. The `MOVES` table in `sound.js` is ready for then:

| Move | Cue |
|---|---|
| `drop`, `stick`, `land`, `fall` | `pop` |
| `sweep` | `start` |
| `slide` | `slide` |
| `stamp` | `stamp` (the `lock` recording) |
| `tear` | `tear` |
| `unfold` | `unfold` |
| `lift` | `rustle` (a stand-in) |

When the rounds move to the paper look, a moment that already plays a cue must not follow its move as well, or it is heard twice.

## The jingle

`jingle.mp3` is the owner's "Joulun Kantele", made with Suno for this game. It plays once a night, on the first round's title card, at 60%.

- 5.9 s, stereo, 44.1 kHz, 128 kbps MP3. The source is 6.0 s at 48 kHz.
- Its first 0.10 s, a click and silence, is cut. Its own ending is kept whole, with a 30 ms fade so it doesn't click.
- Levelled like a cue: its loudest 400 ms at -11 LUFS on the meter, which is -14 for a mono file. -13 LUFS integrated, -1.8 dBTP. No limiting.
- The title card stays up for 2.5 or 3.5 s, and the round's story follows it in silence for 8 s or more, so nothing plays over the jingle's end. The lobby loop starts fading when the host starts the game, before the jingle.

## The lobby loop

`bed-lobby.mp3` is the owner's "Joulun Kantele - juhla", the second take, made with Suno for this game. It plays while the lobby is up, at 25%.

- The source is 134.8 s. At 70.67 s it plays the tune it played at 9.0 s, in the same chords and on the same beat, so the file is that stretch: a loop of 61.67 s, with one more second on each side.
- `sound.js` plays it as copies of itself that overlap by two seconds (`BED_CROSSFADE`), one fading in as the other fades out. It goes round every 61.67 s without a gap.
- 63.7 s, stereo, 44.1 kHz, 96 kbps MP3, 750 KB. -16 LUFS integrated, -3.1 dBTP. No limiting.
- The TV asks for it only after the page has loaded and the sound is on, so it never holds up the page.
- `refreshLobby` in `tv.js` asks for it whenever the lobby is drawn, and `runPack` fades it out (about a second) when the host starts the game. It comes back in the lobby after the final board. Muted, it is silent, and with no file the lobby is quiet and the console stays clean.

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

File names have only the letters a to z, numbers and dashes, so "Glögi" is `glogi`. A stand-in voice from `docs/redesign/sound-suggestions.md` is named the same way: "Go" is `say-go.mp3` and "Time's up" is `say-time-up.mp3`. Players' names are never spoken. Leave about 100 ms of room before the first word and after the last. Level the lines to about -16 LUFS integrated. A line plays at 100%. Nothing in the game calls `Sound.say` yet: the package that puts a line into the game adds its row to this table.

## Where the files came from

Every recording, with its title, author, link and licence, is in `tools/sounds/CREDITS.md`. The sound effects are CC0 from Freesound. The jingle and the lobby loop were made with Suno for this game.
