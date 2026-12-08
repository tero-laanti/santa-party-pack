# Santa's Party Pack

Christmas party rounds for the office. One TV shows the game, and everyone plays on their phone.

## Rounds

The host picks the rounds on their phone before starting. These play by default, in this order, and take about 23 minutes:

- **Undercover Tonttu**: everyone gets a secret mission that runs all game: get your target to say a word. See [Missions](#missions).
- **Gift Race Condition**: load Santa's sleigh, one present each. Everyone taps COMMIT once, and two taps within half a second is a merge conflict that tips the sleigh over. After two conflicts a mutex keeps order.
- **Ugly sweater**: knit a sweater on your phone, someone else writes its slogan, the room votes.
- **Santa's Stopwatch: Hold the candle**: hold the candle on your phone and let go at exactly 7.00 seconds.
- **Santa's Census**: anonymous yes-or-no confessions. Guess how many of the room said yes.
- **Light Up the Tree**: the TV names an item, and the first to bring it to the table by the TV lights a light on the tree. The host judges on their phone.
- **Santa's Stopwatch: Catch the falling star**: tap the star the moment it appears. The middle of three tries counts.
- **Large Elf Model**: the room is the AI. Everyone sends the next word of the text, and popular words are more likely to be picked.
- **Letters to Santa**: everyone finishes the same letter, the room votes for the best ending.

These are off by default; turn them on in the round picker:

- **Chimney whispers**: write a line, the next player draws it, the next describes the drawing, and so on.
- **Secret Santa from hell**: make a wish, the others grant it with a catch, the room votes for the best catch.
- **Santa's Stopwatch: 24.12**: start a stopwatch that hides after 5 seconds, and stop it at exactly 24.12.
- **Merry Merge Conflict** (about 3.5 min): six grabs. Presents of different values sit under the tree, and everyone grabs one on their phone. Alone, it's yours; two or more on the same present and it rips, and nobody gets it. Later grabs add a mystery box, a quorum sack, a Krampus box and a final grab at double value.
- **Rooftop Run** (about 4.5 min): the whole room rides the sleigh. Each roof asks which of two things is bigger, older, faster or colder. Right answers stay aboard and share the roof's presents; a wrong answer drops you in the snowbank with your sack lost, unless you jumped off first to keep it. Three rides, and the last one, Christmas Eve, counts double.
- **Memory Leak** (about 3 min): a Christmas picture shows on the TV for six seconds, then three questions about it, such as how many reindeer or what colour Santa's hat was. Three pictures, +50 for each right answer.
- **Korvatunturi's Casino** (about 5 min): Santa's error bars. Everyone starts with 100 Christmas spirit. For each of five numbers, guess, pick an error bar and bet 0–100 % of your spirit. A narrower bar pays more if the truth is inside it. At the end your spirit turns into points.
- **Reindeer Derby** (about 5.5 min): heats of a few riders, who race through three quick questions on their phones. Everyone else bets five carrots on the winner, and the winner's backers share the pot. The reindeer with the fewest carrots on it is the dark horse, and backing it pays double.

The stopwatches time everything on the phone itself, so a slow network makes no difference. A candle still held, or a stopwatch still running, when the time runs out doesn't count.

### Ornament Hash, in the lobby

While people join, each phone asks six one-tap questions, such as tabs or spaces. Each answer changes a part of your ornament, so your ornament is a 6-bit hash of you, and you can change your answers until the game starts. When the host starts, the TV shows the office ornament, the hash collisions (identical ornaments, +50 each) and the Snowflake Server, whose answers were the rarest (+100).

### Missions

Undercover Tonttu plays first. Everyone gets a target and a secret word, and someone else has you as their target. Your mission is shown only while you hold it: hold **🕵 Mission** at the top of your phone to see it again.

When your target says the word, shout "Tonttu!" and show the host your phone. The host taps **🕵 Tonttu!** on their bar, checks your mission, and taps your name: +200. Missions run until the end of the game, people who join late get one too, and the TV reveals all the missions before the final scores.

## Run it locally

Needs Node and nothing else to install. The TV page loads its fonts and the QR code library from the internet, so the computer connected to the TV needs internet access.

```sh
node server/server.js
```

Open `http://localhost:3030` on the computer connected to the TV. Phones on the same Wi-Fi join by scanning the QR code. The first phone to join is the host and starts the rounds, so join with your own phone before you show the QR code. The host can hand the job over later by tapping **Host** on their phone.

To try the rounds alone, use the [practice page](#practice-against-npcs). To test with real phones but without a full room, open the TV page as `http://localhost:3030/?test`. Then `B` adds a test player that answers by itself and `Space` starts the rounds that are on by default. Without `?test` the keys do nothing, so they are safe on party night.

A room holds at most 16 people. Only the TV tab that opened a room can show it: another tab or computer that tries to use the same room code gets a new room instead. If you open the TV in a second tab, the first one stops.

The TV and the phones ask the browser to keep the screen on. Also turn off display sleep on the computer connected to the TV, since not every browser allows it. Phones on a plain `http://` address can't keep their screen on.

Click anywhere on the TV page once to turn the sound on; browsers block sound until then.

## Practice against NPCs

Open `http://localhost:3030/practice.html` to try the rounds by yourself. One window shows the TV and your phone side by side, and NPCs fill the room and answer by themselves. Your phone is the host.

- **NPCs**: how many play with you, from 2 to 15. Change it between games.
- **Play**: starts one round at once, or the default pack. The host's phone can pick rounds as usual too.
- **Skip step** and **End game** do what they do on the host's phone.
- **Sound** turns the TV's sound on or off. **New room** starts over with new scores.

A real phone can join the practice room too, by scanning the code on the TV. On a phone screen, the TV sits above your phone. The NPCs answer at random, so they are easy to beat.

## During the game

- The host's phone has a bar at the bottom. In the lobby it has **Pick rounds and start**. During the game it has **Skip this step**, **🕵 Tonttu!** for missions, and **End game**.
- When three quarters of the room has answered, the rest get 15 seconds, and the TV shows who it is waiting for.
- A phone that drops keeps its drawing or text, and gets back into the question when it reconnects.
- If the TV page is reloaded mid-game, the players and scores stay, and the host can continue with the rounds that were left.

## Party night checklist

- **Local run:** phones and the laptop must be on the same network. Guest Wi-Fi often blocks devices from seeing each other, so use your own router or a phone hotspot, and say on the invite which network to join. Try one phone the day before.
- **Slopfest:** every phone has to get past the Cloudflare Access sign-in, so make sure every guest has an allowed account, and test one phone on mobile data beforehand.
- Leave room at the table by the TV for Light Up the Tree.
- Don't push to `main` during the party: every push redeploys and restarts the relay.

## Change the words

These lists are in `public/more-games.js`:

- `MISSION_WORDS`: the secret words for missions. Keep them out of the text the rounds show, or reading the TV aloud would complete a mission.
- `FETCH_ITEMS`: what Light Up the Tree asks for, in random order. The host has `FETCH_SECONDS` to judge each one.
- `CENSUS_QUESTIONS`: each game asks `CENSUS_COUNT` of them.
- `ELF_OPENINGS` and `ELF_DECK`: how the Large Elf Model's texts start, and the words the phones suggest.

The Ornament Hash questions are `CARDS` in `public/ornament.js`. Keep six of them, one for each part of the ornament.

The rounds in `public/rounds/` keep their content in their own file, and each fact has its source in a comment next to it:

- `PAIRS` in `rooftop.js`: the two things on each roof.
- `QUESTIONS` in `casino.js`: the numbers to guess.
- `DERBY_CATS` in `derby.js`: the question categories for the riders.
- `SCENES` in `memory.js`: the pictures, and the questions each one can ask.
- `PLAN` and `MIXED` in `merge.js`: what each grab adds, and the values of the presents.

Keep the mission words out of these too.

## How it fits together

- `public/index.html` and `public/tv.js` are the TV. The TV page holds all game state: players, scores, missions and the round in play.
- `public/phone.html` and `public/phone.js` are the phones. A phone only shows the view the TV sends it (wait, lobby, deck, text, choice, draw, mission, census, pad or tap, plus the kinds the rounds in `public/rounds/` add) and sends the answer back.
- `server/server.js` relays messages between the TV and the phones in a room. It keeps no game state.
- `public/games.js` lists the rounds in play order (`GAMES`) and holds the original four. `public/more-games.js` holds the next ones, and `public/rounds/` the newest. Each round is one async function built from `api.show` (put a scene on the TV), `api.ask` (ask the phones and collect answers), `api.sleep` (a wait the host can skip), `api.score` and `api.sound`. Gift Race Condition and Merry Merge Conflict use `api.channel` for live taps.
- `public/rounds/` holds rounds as plug-ins: `<id>.js` is the round on the TV, `<id>-phone.js` adds the phone views it needs (a round that only uses the built-in views has none), and `<id>.css` is its look. `rounds/rounds.js` loads first on both pages and has the three places they register in:
  - `ROUNDS[id]` (TV): the round itself. Add it to `GAMES` in `games.js` to play it.
  - `KINDS[kind]` (TV): a new phone view kind. `clean(value, view)` checks an answer from a phone and returns it cleaned, or `undefined` to drop it. `bot(view, player)` answers for a test player, and the optional `live(view, player)` lists a test player's live messages as `[[ms, value], …]`.
  - `VIEWS[kind]` (phone): draws that view kind on the phone.

  The kinds they add are `grab` (Merry Merge Conflict), `pair` (Rooftop Run), `bet` (Korvatunturi's Casino), and `carrots` and `quiz` (Reindeer Derby). Memory Leak uses the built-in `choice`, so it has no phone file. To add a round, add its tags next to the others: the TV script and the CSS in `public/index.html`, and the phone script and the CSS in `public/phone.html`.
- `public/ornament.js` is Ornament Hash, shared by the TV and the phones.
- `public/practice.html` and `public/practice.js` are the practice page. It shows the TV (`index.html?practice`, the same test mode as `?test`) and a phone in frames, and drives the TV through the `Practice` object at the end of `tv.js`.
- `public/draw.js` draws and checks drawings. A drawing travels as a list of strokes and stamps, not as a picture.
- `public/theme.css` is the shared look.

## Add your own stamps

Put a picture in `public/stamps/` (a PNG with a transparent background works best) and add a line to `public/stamps.js`.

## Deploy to Slopfest

`slopfest.json` and `.github/workflows/slopfest.yml` are set up for it. Every push to `main` deploys.

1. Push this repository to GitHub.
2. Sign in at slopfest.dev, add a game, and give it the address `santas-party-pack`. If you pick another address, change `slug` in `slopfest.json` to match.
3. On the game's page, connect this repository and the `main` branch.
4. Ask an admin to approve the game's server. Until then the phones cannot connect.
