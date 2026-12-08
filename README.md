# Santa's Party Pack

Christmas party rounds for the office. One TV shows the game, and everyone plays on their phone.

## Rounds

The host picks the rounds on their phone before starting, and the (i) beside a round tells its story. These play by default, in this order, and take about 23 minutes:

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

Needs Node 16 or newer and nothing else to install. The fonts and the QR code library are in `public/vendor/`, so the game doesn't need the internet.

```sh
node server/server.js
```

The server prints two addresses. Open `http://localhost:3030` on the computer connected to the TV. The phones join at the other address, which the TV shows under a QR code, so phones on the same Wi-Fi join by scanning it.

The first phone to join is the host, so join with your own phone before you show the QR code. The host can hand the job over later by tapping **Host** on their phone.

To try the rounds alone, use the [practice page](#practice-against-npcs). To test with real phones but without a full room, open the TV page as `http://localhost:3030/?test`. Then `B` adds a test player that answers by itself and `Space` starts the rounds that are on by default. Without `?test` the keys do nothing, so they are safe on party night.

A room holds at most 16 people.

### Settings

Put these in front of the command, as in `PORT=3031 node server/server.js`. In Windows PowerShell, run `$env:PORT=3031` first, then `node server/server.js`.

- `PORT` is the port the server listens on, 3030 if you don't set it. If the port is busy, the server says so and suggests the next one.
- `JOIN_URL` is the address the phones join at, such as `JOIN_URL=http://192.168.1.23:3030`. The server picks the computer's Wi-Fi address by itself. Set this when it picks the wrong one, such as a VPN's or a second network's. When the computer has more than one address, the server lists them and prints the command to use the next one.

### If phones can't connect

- The phones and the computer have to be on the same network. Guest Wi-Fi often stops devices from seeing each other, so use the venue's own Wi-Fi or bring a travel router. A phone hotspot only works for small groups, since many take only 5 to 10 devices.
- Turn off any VPN on the computer. A VPN can hide the local network from it.
- Let node through the firewall. When a Mac asks whether node may accept incoming connections, click Allow. On Windows, tick Public as well as Private, since venue Wi-Fi is often a public network.
- Check the address under the QR code. It should be the computer's address on the party Wi-Fi, which often starts with 192.168 or 10. If it's another one, start the server again with `JOIN_URL`.
- If the party Wi-Fi has no internet, some phones quietly switch to mobile data, and then they can't reach the game. Ask people to turn mobile data off.

### Keep the TV tab open

- Reloading the TV tab is safe. The room, the players and the scores stay, and the host can continue with the rounds that were left.
- Closing the TV tab loses the room. A new tab starts a new room with a new code, and the phones can't follow it. If you close it by mistake, use Reopen Closed Tab straight away (Cmd+Shift+T on a Mac, Ctrl+Shift+T on Windows), which usually brings the room back.
- A second TV tab opened as usual gets a room of its own, and the first one keeps running. Duplicate Tab is different. The copy takes the room over, and the first tab says "This TV moved".
- If the server stops, start it again. The TV and the phones reconnect by themselves.

The TV and the phones ask the browser to keep the screen on. Also turn off display sleep on the computer connected to the TV, since not every browser allows it. On a Mac, `caffeinate -di node server/server.js` keeps the screen awake while the server runs.

Phones on a plain `http://` address can't keep their screen on, so ask everyone to set Auto-Lock to 5 minutes for the game. On an iPhone it's in Settings, under Display & Brightness. On Android it's Screen timeout, under Display.

Click anywhere on the TV page once to turn the sound on; browsers block sound until then. After a reload, click it again.

## Practice against NPCs

Open `http://localhost:3030/practice.html` to try the rounds by yourself. One window shows the TV and your phone side by side, and NPCs fill the room and answer by themselves. Your phone is the host.

- **NPCs**: how many play with you, from 2 to 15. Change it between games.
- **Play**: starts one round at once, or the default pack. The (i) beside the menu tells the picked round's story. The host's phone can pick rounds as usual too.
- **Skip step** and **End game** do what they do on the host's phone, and **Back to lobby** leaves the final board.
- **Sound** turns the TV's sound on or off. **New room** starts over with new scores.

A real phone can join the practice room too, by scanning the code on the TV. On a phone screen, the TV sits above your phone. The NPCs answer at random, so they are easy to beat.

Practice in a tab of its own, and open the TV for the party in a fresh one.

## During the game

The host's phone has a bar at the top, under their name.

- In the lobby it has **Pick rounds and start**, or **Continue or start** after a TV reload. In the round picker, the (i) beside a round tells its story.
- During the game it has **Skip**, **End game** and, while missions run, **🕵 Tonttu!**.
- While a question is open, Skip says **Hold to skip**. Hold it for a second, and the question closes 3 seconds later, so the phones can still send what they have. They then say "The host moved on". Between questions, one tap skips the rules, the story or the wait.
- **Host** lists everyone else in the room, so you can make someone else the host.
- After the last round the TV reveals 3rd, 2nd and 1st with a drumroll, then the awards of the night. The board stays up until the host taps **Back to lobby**.

The rest happens by itself:

- Some rounds start with a short story on the TV, and the phones show it too.
- When three quarters of the room has answered, the rest get 15 seconds, and the TV shows who it is waiting for.
- A phone that drops keeps its drawing or text, and gets back into the question when it reconnects.
- If the host's phone drops, the next person who joined gets the host bar and a note saying why. The host gets it back on their return.
- Title cards and scoreboards have a small QR code in the corner, so latecomers can join between rounds.
- If the TV page is reloaded mid-game, the players and scores stay, and the host can continue with the rounds that were left.

### The host's jobs

- Join first, before anyone sees the QR code, and pick the rounds.
- When someone shouts "Tonttu!", tap **🕵 Tonttu!**, check the mission on their phone, and tap their name.
- In Light Up the Tree, stand at the table by the TV and tap who brought each item first, or **Nobody brought it** to move on. Judging leaves no time to fetch anything, so hand the host role over first if you'd rather play.
- Skip only a stuck step. Skipping a question closes it for everyone.
- After a TV reload, tap **Continue or start** on your phone and click the TV for sound.

## Party night checklist

1. A few days before, pick the computer. Your own laptop works best, with Node 16 or newer and the rights to allow incoming connections. Pack its charger and an HDMI adapter.
2. Pick the network. The venue's own Wi-Fi works if the phones can reach the laptop on it, which guest Wi-Fi often blocks. Otherwise bring a travel router, ideally with internet. A phone hotspot only works for small groups.
3. Rehearse alone on the practice page, in its own tab. Check that the venue has the things Light Up the Tree asks for (`FETCH_ITEMS` in `public/more-games.js`).
4. Test at the venue, on the party network, with the party laptop. Turn the VPN off, let node through the firewall (on Windows, tick Public as well as Private), check that the address under the QR code is on the party network, and join with a phone that has mobile data off.
5. Put the Wi-Fi name and "turn mobile data off" on a sign by the TV. Latecomers can join from the small QR code on the title cards and scoreboards.
6. On the night, plug the laptop in, turn on Do Not Disturb, close Slack and Teams, join the party Wi-Fi and turn the VPN off. On a Mac, start the server with `caffeinate -di node server/server.js` to keep the screen awake.
7. Open `http://localhost:3030` in a fresh tab, go full screen on the TV, click once for sound, and check the volume.
8. Join first with your own phone, and check that the TV names you as the one who starts the game.
9. Ask everyone to set Auto-Lock to 5 minutes, because phones can't keep their screen on over plain `http://`.
10. During the game, award Tonttu claims, judge Light Up the Tree at the table, and skip only a stuck step.
11. If something breaks:
    - Reload a stuck phone.
    - If the TV reloads, tap **Continue or start** on your phone and click the TV for sound again.
    - If the TV tab closes, use Reopen Closed Tab. A new tab means a new room.
    - If the server window closes, start it again and everything reconnects.

Leave room at the table by the TV for Light Up the Tree.

On Slopfest, every phone has to get past the Cloudflare Access sign-in, so make sure every guest has an allowed account, and test one phone on mobile data beforehand. Don't push to `main` during the party, since every push redeploys and restarts the relay.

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
- `public/phone.html` and `public/phone.js` are the phones. A phone only shows the view the TV sends it (wait, lobby, deck, text, choice, draw, mission, census, pad, tap or intro, plus the kinds the rounds in `public/rounds/` add) and sends the answer back.
- `server/server.js` relays messages between the TV and the phones in a room. It keeps no game state. For local runs it also serves `public/`, and `/lan.json` tells the TV the join address.
- `public/games.js` lists the rounds in play order (`GAMES`) and holds the original four. `public/more-games.js` holds the next ones, and `public/rounds/` the newest. Each round is an object with an `id`, a `name`, a `blurb`, its `mins`, `on` if it plays by default, and `run(api)`, an async function built from `api.show` (put a scene on the TV), `api.ask` (ask the phones and collect answers), `api.sleep` (a wait the host can skip), `api.score`, `api.award` and `api.sound`. Gift Race Condition and Merry Merge Conflict use `api.channel` for live taps. The comment at the top of `tv.js` lists them all.
  - `intro` (optional) is the round's story, a list of plain-text paragraphs. The TV and the phones show it after the title card, for about as long as it takes to read, and the (i) in the round picker opens it. Without one, the (i) shows the blurb.
  - `series` (optional) is a small heading above the name on the title card, such as "Santa's Stopwatch".
  - `api.award(title, pid, detail)` puts an award on the final board, such as `api.award('Best sweater', pid, '5 votes')`. Each title is given once per game, so a later call with the same title replaces the first. The board shows the last 8.
  - `api.ask(players, view, { seconds, hurry })` gives the rest 15 seconds once three quarters have answered. `hurry: false` keeps the whole time open, as 24.12 does, since its stopwatches are still running.
- `public/rounds/` holds rounds as plug-ins: `<id>.js` is the round on the TV, `<id>-phone.js` adds the phone views it needs (a round that only uses the built-in views has none), and `<id>.css` is its look. `rounds/rounds.js` loads first on both pages and has the three places they register in:
  - `ROUNDS[id]` (TV): the round itself. Add it to `GAMES` in `games.js` to play it.
  - `KINDS[kind]` (TV): a new phone view kind. `clean(value, view)` checks an answer from a phone and returns it cleaned, or `undefined` to drop it. `bot(view, player)` answers for a test player, and the optional `live(view, player)` lists a test player's live messages as `[[ms, value], …]`.
  - `VIEWS[kind]` (phone): draws that view kind on the phone.

  The kinds they add are `grab` (Merry Merge Conflict), `pair` (Rooftop Run), `bet` (Korvatunturi's Casino), and `carrots` and `quiz` (Reindeer Derby). Memory Leak uses the built-in `choice`, so it has no phone file. To add a round, add its tags next to the others: the TV script and the CSS in `public/index.html`, and the phone script and the CSS in `public/phone.html`.
- `public/ornament.js` is Ornament Hash, shared by the TV and the phones.
- `public/practice.html` and `public/practice.js` are the practice page. It shows the TV (`index.html?practice`, the same test mode as `?test`) and a phone in frames, and drives the TV through the `Practice` object at the end of `tv.js`.
- `public/draw.js` draws and checks drawings. A drawing travels as a list of strokes and stamps, not as a picture.
- `public/theme.css` is the shared look.
- `public/vendor/` holds the QR code library (qrcode-generator, MIT) and the fonts (Fredoka, OFL, and Mountains of Christmas, Apache 2.0), each with its licence. No page loads anything from another site.

## Add your own stamps

Put a picture in `public/stamps/` (a PNG with a transparent background works best) and add a line to `public/stamps.js`.

## Deploy to Slopfest

`slopfest.json` and `.github/workflows/slopfest.yml` are set up for it. Every push to `main` deploys.

1. Push this repository to GitHub.
2. Sign in at slopfest.dev, add a game, and give it the address `santas-party-pack`. If you pick another address, change `slug` in `slopfest.json` to match.
3. On the game's page, connect this repository and the `main` branch.
4. Ask an admin to approve the game's server. Until then the phones cannot connect.
