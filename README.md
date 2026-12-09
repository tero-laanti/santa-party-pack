# Santa's Party Pack

Christmas party rounds for the office. One TV shows the game, and everyone plays on their phone.

## Rounds

The host picks the rounds on their phone before the game starts, and the (i) beside a round tells its story. All 16 are ticked to begin with. With their stories they take about 62 minutes, and they play in this order:

| | Round | Ends at about |
|---|---|---|
| 1 | Undercover Tonttu | 1 min |
| 2 | Gift Race Condition | 3 min |
| 3 | Ugly Sweater | 7 min |
| 4 | Merry Merge Conflict | 11 min |
| 5 | Memory Leak | 14 min |
| 6 | Chimney Whispers | 21 min |
| 7 | Hold the Candle | 22 min |
| 8 | Rooftop Run | 27 min |
| 9 | Large Elf Model | 33 min |
| 10 | Fetch Request | 36 min |
| 11 | Korvatunturi's Casino | 42 min |
| 12 | Secret Santa from Hell | 48 min |
| 13 | Catch the Falling Star | 49 min |
| 14 | Santa's Census | 53 min |
| 15 | Reindeer Derby | 59 min |
| 16 | Letters to Santa | 62 min |

The times count the playing only, so add the [breaks](#breaks) you take. Rooftop Run ends about halfway, which makes it a good round to break after. A second break after Letters to Santa leaves room for a speech before the final scores.

The order keeps the long writing and drawing rounds apart, with a quick or loud round between them, and spreads out the three that need everyone's eyes on the TV. **Reset to recommended** in the round picker ticks all 16 again.

Nine of the rounds make a short pack of about 26 minutes:

- **Undercover Tonttu** gives everyone a target and a secret word, and the missions run all game. See [Missions](#missions).
- In **Gift Race Condition**, everyone loads one present onto Santa's sleigh by tapping COMMIT once. Two taps less than 0.45 seconds apart are a merge conflict, which tips the sleigh over and starts the load again. After two conflicts a mutex keeps order, and everyone waits a second after each present. A full sleigh is worth 200 points each, or 100 if it needed the mutex. If it still isn't full after 90 seconds, everyone gets 10 points for each present in the best attempt.
- **Ugly Sweater** has everyone knit a sweater on their phone. Someone else writes its slogan, and the room votes for the ugliest. Each vote is worth 100 points to the knitter and 100 to the slogan writer. With nine or more sweaters the TV shows up to eight on a page and turns the page every 6 seconds while the room votes.
- **Hold the Candle** is a stopwatch round. Hold the candle on your phone and let go at exactly 7.00 seconds.
- **Santa's Census** asks six yes-or-no questions, such as whether you've ever replied all by accident. Everyone answers in secret, then guesses how many people said yes.
- **Fetch Request** names an item, and whoever brings one to the table by the TV first lights one more light on the tree. The host judges on their phone.
- In **Catch the Falling Star**, also a stopwatch round, you tap the star the moment it appears on your phone. You get three tries, and the middle one counts.
- **Large Elf Model** is Santa's hotline. Four callers write in, and the room writes Santa's replies one word at a time. Everyone guesses the next word, and the most common one goes in.
- **Letters to Santa** is the final. It plays last whichever rounds the host picks, and it pays double, which the TV says on its title card and the phones when the vote opens. Everyone finishes the same letter, and the room votes for the best ending. Each vote is worth 200 points. With nine or more letters the TV shows them four to a page, each ending in full, and turns the page every 6 seconds while the room votes.

The other seven fill the hour. For a shorter night, untick them in the round picker:

- **Chimney Whispers** (about 6.5 min) is broken telephone with drawings. You write a line, the next player draws it, the one after that describes the drawing, and so on. Then the room votes for the funniest chain. Each vote is worth 100 points to whoever started the chain and 50 to everyone else who worked on it.
- In **Secret Santa from Hell** (about 6.5 min), up to eight of you make a wish. The others grant each wish with a catch, and the room votes for the best catch. Each vote is worth 30 points, and the wisher's own vote counts double.
- **Merry Merge Conflict** (about 4 min) has six grabs. Presents of different values sit under the tree, and everyone grabs one on their phone. If you're the only one on a present, it's yours, but if two or more grab it, it rips and nobody gets it. Later grabs add a mystery box, a quorum sack and a Krampus box, and in the last grab every present is worth 50 % more, up to 400 points.
- **Rooftop Run** (about 5 min) puts the whole room on the sleigh. Each roof asks which of two things is bigger, older, faster or colder. A right answer keeps you aboard to share the roof's presents. A wrong one drops you in the snowbank and loses your sack, unless you jumped off first to keep it. A rider who is right alone takes a third of the roof's presents, rounded up, instead of all of them. That holds for the last rider left on the sleigh too. From the snowbank you keep guessing, and each right guess banks a present. There are three rides, and the last one, on Christmas Eve, counts double.
- **Memory Leak** (about 3.5 min) shows a Christmas picture on the TV for a few seconds, then asks three questions about it, such as how many reindeer pulled the sleigh or what colour Santa's hat was. There are three pictures, and each right answer is worth 50 points.
- In **Korvatunturi's Casino** (about 5.5 min), you bet on error bars. Everyone starts with 100 Christmas spirit, and there are five numbers to guess. For each one you pick an error bar and bet as much spirit as you dare, and a narrower bar pays more if the answer lands inside it. At the end your spirit turns into points, rounded to 10 and capped at 800.
- **Reindeer Derby** (about 6 min) runs in heats, and everyone rides once. A few riders race through three quick questions on their phones, while everyone else bets up to five carrots, on one reindeer or several. The winner's backers share the pot. The reindeer with the fewest carrots on it is the dark horse, and if it wins, its backers' winnings double.

The stopwatch rounds time everything on the phone itself, so a slow network makes no difference. A candle still held when the time runs out doesn't count.

A big room casts more votes, so in the four rounds with a vote, each vote is worth less once more than 10 people vote. The points for a vote are multiplied by 10, divided by the number of voters and rounded to the nearest 5. With 16 voters, a 100-point vote pays 65 points, a 50-point vote 30 and a 30-point vote 20. Letters to Santa doubles its pay after that, so a vote there is worth 130 points with 16 voters. The voters are the players who get a ballot, so in Secret Santa from Hell the writers of a wish's catches don't count for that wish.

### Ornament Hash, in the lobby

While people join, each phone asks six one-tap questions from North Pole HR, such as tabs or spaces. Each answer changes one part of your ornament, so the ornament is a 6-bit hash of you, and you can change your answers until the game starts.

When the host starts, the TV shows the office ornament, then the hash collisions and the Snowflake Server. Two or more people with identical ornaments are a hash collision, worth 50 points each, and if there are none, the closest pair gets the 50 instead. The Snowflake Server is whoever gave the rarest answers, for 100 points. With fewer than three finished ornaments, the TV skips all this.

### Missions

Undercover Tonttu plays first, if there are at least three players. Everyone gets a target and a secret word, and someone else has you as their target. Your mission only shows while you hold it, so hold **🕵 Mission** at the top of your phone to see it again.

When your target says the word, shout "Tonttu!", then hold **🕵 Mission** and show the host. The host taps **🕵 Tonttu!** on their bar, checks your word and taps your name, and you get 150 points. Missions run until the end of the game, and people who join late get one too. The TV reveals all the missions before the final scores.

## Run it locally

It needs Node 16 or newer and nothing else. The fonts and the QR code library are in `public/vendor/`, so the game doesn't need the internet.

```sh
node server/server.js
```

The server prints two addresses. Open `http://localhost:3030` on the computer connected to the TV. The phones join at the other address, which the TV shows under a QR code, so phones on the same Wi-Fi join by scanning it.

The first phone to join is the host, so join with your own phone before you show the QR code. The host can hand the job over later by tapping **Host** on their phone.

To try the rounds alone, use the [practice page](#practice-against-npcs). To test with real phones but without a full room, open the TV page as `http://localhost:3030/?test`. Then `B` adds a test player that answers by itself, and `Space` starts the rounds that are on by default. Without `?test` the keys do nothing, so they're safe on party night.

A room holds 16 people at most, and test players don't count.

### Settings

Put these in front of the command, as in `PORT=3031 node server/server.js`. In Windows PowerShell, run `$env:PORT=3031` first, then `node server/server.js`.

- `PORT` is the port the server listens on, 3030 if you don't set it. If the port is busy, the server says so and suggests the next one.
- `JOIN_URL` is the address the phones join at, such as `JOIN_URL=http://192.168.1.23:3030`. The server picks the computer's Wi-Fi address by itself, so set this only when it picks the wrong one, such as a VPN's or a second network's. When the computer has more than one address, the server lists them and prints the command to use the next one.

### If phones can't connect

- The phones and the computer have to be on the same network. Guest Wi-Fi often stops devices from seeing each other, so use the venue's own Wi-Fi or bring a travel router. A phone hotspot only works for small groups, since many take only 5 to 10 devices.
- Turn off any VPN on the computer. A VPN can hide the local network from it.
- Let node through the firewall. When a Mac asks whether node may accept incoming connections, click Allow. On Windows, tick Public as well as Private, since venue Wi-Fi is often a public network.
- Check the address under the QR code. It should be the computer's address on the party Wi-Fi, which often starts with 192.168 or 10. If it's another one, start the server again with `JOIN_URL`.
- If the party Wi-Fi has no internet, some phones quietly switch to mobile data, and then they can't reach the game. Ask people to turn mobile data off.

### Keep the TV tab open

- Reloading the TV tab is safe. The room, the players and the scores stay, and the host can continue with the rounds that were left.
- Closing the TV tab loses the room. A new tab starts a new room with a new code, and the phones can't follow it. If you close it by mistake, use Reopen Closed Tab straight away (Cmd+Shift+T on a Mac, Ctrl+Shift+T on Windows), which usually brings the room back.
- A second TV tab opened the usual way gets a room of its own, and the first one keeps running. Duplicate Tab is different. The copy takes the room over, and the first tab says "This TV moved".
- If the server stops, start it again. The TV and the phones reconnect by themselves.

The TV and the phones ask the browser to keep the screen on. Not every browser allows it, so also turn off display sleep on the computer connected to the TV. On a Mac, `caffeinate -di node server/server.js` keeps the screen awake while the server runs.

Phones on a plain `http://` address can't keep their screen on, so ask everyone to set Auto-Lock to 5 minutes for the game. On an iPhone it's in Settings, under Display & Brightness. On Android it's Screen timeout, under Display.

Click anywhere on the TV page once to turn the sound on, since browsers block sound until then. After a reload, click it again.

## Practice against NPCs

Open `http://localhost:3030/practice.html` to try the rounds by yourself. One window shows the TV and your phone side by side, and NPCs fill the room and answer by themselves. Your phone is the host.

- **NPCs** sets how many play with you, from 2 to 15. Change it between games.
- **Play** starts the round picked in the menu, or the default pack. The (i) beside the menu tells that round's story, and the host's phone can pick rounds as usual too.
- **Skip** and **End game** do what they do on the host's phone, and **Back to lobby** leaves the final board. During a [break](#breaks) the bar says Break, and Skip turns into **Carry on**.
- The sound button turns the TV's sound on or off, and **New room** starts over with new scores.

A real phone can join the practice room too, by scanning the code on the TV. On a phone screen, the TV sits above your phone. The NPCs answer at random, so they're easy to beat.

Practice in a tab of its own, and open the TV for the party in a fresh one.

## During the game

The host's phone has a bar at the top, under their name.

- In the lobby it has **Pick rounds and start**, or **Continue or start** after a TV reload. In the round picker, the (i) beside a round tells its story.
- During the game it has **Skip**, **End game** and, while missions run, **🕵 Tonttu!**.
- While a question is open, Skip says **Hold to skip**. Hold it for a second, and the question closes 3 seconds later, so the phones can still send what they have. They then say "The host moved on". Between questions, one tap skips the rules, the story or the wait.
- **Host** lists everyone else in the room, so you can make someone else the host. During the game it also has **Break after this round**. See [Breaks](#breaks).
- After the last round the TV reveals 3rd, 2nd and 1st with a drumroll, then the awards of the night. Tied winners share an award. **Back to lobby** appears once everything is revealed, and the board stays up until the host taps it.

The rest happens by itself:

- Every round starts with a short story on the TV, and the phones show it too.
- The TV shows the scores so far after every round except Undercover Tonttu, Gift Race Condition, the two stopwatch rounds and the last round of the game. A break shows them after any round (see Breaks), and after the last round it covers the top 3. From the second scoreboard on, a small number beside a total is what that player has gained or lost since the scoreboard before, such as +130 or −100. It counts every round in between and any mission points, and a note under the title says so. A player whose score hasn't changed gets no small number.
- Every player gets a colour and a bauble with the first letter of their name. Players who share a letter get two letters each, such as AM for Anna-Kaisa M and Ai for Aino.
- When three quarters of the room has answered, the rest get 15 seconds, and the TV shows who it's waiting for.
- A phone shows its own result as a gold card when it went well, and as a dark card with a red edge when it didn't. News and instructions stay plain.
- A phone that drops keeps its drawing or text, and gets back into the question when it reconnects.
- If the host's phone drops, the next person who joined gets the host bar and a note saying why. The host gets it back on their return.
- Title cards and scoreboards have a small QR code in the corner, so latecomers can join between rounds.
- If the TV page is reloaded mid-game, the players and scores stay, and the host can continue with the rounds that were left. A round cut short by the reload drops the points it had given, so it can be played again from the start. A reload during the finale brings the final board back.

### Breaks

The game runs from round to round by itself, so the host asks for a break ahead of time. During any round, tap **Host** and tick **Break after this round**. A gold strip under the host bar shows that the break is coming, and **Cancel** on the strip calls it off until the round ends.

When the round ends, the game stops on the scores. The TV adds a card that says Break, which round is next, and how many secret missions are done. Every phone shows its points and place, and the host's phone has a big **Carry on**. Nothing moves until the host taps it. **Skip** carries on too, and **End game** goes straight to the final scores.

- Missions still count during a break, and the host can still pay them with **🕵 Tonttu!**. The TV updates the scores and the count.
- A break after the last round comes before the mission reveal and the final scores, so it suits a speech before the winner. The TV keeps the top 3 covered until the host carries on.
- Each break has to be asked for again. A game where nobody asks never stops by itself.
- Phones fall asleep during a long break, and the scores keep everyone listed meanwhile. A phone that's still asleep when the next question opens joins from the question after it, so ask everyone to wake their phone before you tap **Carry on**.
- Between two rounds the QR code stays on the TV, so latecomers can join during the break. They go on the scores at once.
- If the host hands the job over during a break, **Carry on** moves to the new host's phone.
- If the host's phone falls asleep, the next person who joined gets the button, and their phone first asks whether to carry on without the host. The button goes back to the host when their phone wakes up.
- If the TV page is reloaded during a break, the break comes back by itself, with **Carry on** on the host's phone. Click the TV for sound again.

### The host's jobs

- Join first, before anyone sees the QR code, and pick the rounds.
- When someone shouts "Tonttu!", tap **🕵 Tonttu!**, check the word they show you on their phone, and tap their name.
- Before a speech, the food or a glögi refill, tap **Host** and tick **Break after this round**. When the room is ready and the phones are awake again, tap **Carry on**.
- In Fetch Request, stand at the table by the TV and tap who brought each item first, or **Nobody brought it** to move on. Judging leaves no time to fetch anything, so hand the host role over first if you'd rather play.
- Skip only a stuck step. Skipping a question closes it for everyone.
- After a TV reload, tap **Continue or start** on your phone and click the TV for sound.

## Party night checklist

1. A few days before, pick the computer. Your own laptop works best, with Node 16 or newer and the rights to allow incoming connections. Pack its charger and an HDMI adapter.
2. Pick the network. The venue's own Wi-Fi works if the phones can reach the laptop on it, which guest Wi-Fi often blocks. Otherwise bring a travel router, ideally with internet. A phone hotspot only works for small groups.
3. Rehearse alone on the practice page, in its own tab. Check that the venue has the things Fetch Request asks for (`FETCH_ITEMS` in `public/rounds/fetch.js`).
4. Test at the venue, on the party network, with the party laptop. Turn the VPN off, let node through the firewall (on Windows, tick Public as well as Private), check that the address under the QR code is on the party network, and join with a phone that has mobile data off.
5. Put the Wi-Fi name and "turn mobile data off" on a sign by the TV. Latecomers can join from the small QR code on the title cards and scoreboards.
6. On the night, plug the laptop in, turn on Do Not Disturb, close Slack and Teams, join the party Wi-Fi and turn the VPN off. On a Mac, start the server with `caffeinate -di node server/server.js` to keep the screen awake.
7. Open `http://localhost:3030` in a fresh tab, go full screen on the TV, click once for sound, and check the volume.
8. Join first with your own phone, and check that the TV names you as the one who starts the game.
9. Ask everyone to set Auto-Lock to 5 minutes, because phones can't keep their screen on over plain `http://`.
10. During the game, award Tonttu claims, judge Fetch Request at the table, and skip only a stuck step. Ask for a break a round ahead, with **Host** and **Break after this round**.
11. If something breaks:
    - Reload a stuck phone.
    - If the TV reloads, tap **Continue or start** on your phone and click the TV for sound again.
    - If the TV tab closes, use Reopen Closed Tab. A new tab means a new room.
    - If the server window closes, start it again and everything reconnects.

Leave room at the table by the TV for Fetch Request.

On Slopfest, every phone has to get past the Cloudflare Access sign-in, so make sure every guest has an allowed account, and test one phone on mobile data beforehand. Don't push to `main` during the party, since every push redeploys and restarts the relay.

## Change the words

Each round keeps its lists in its own file in `public/rounds/`:

- `MISSION_WORDS` in `tonttu.js` are the secret words for missions. Pick harmless, concrete words that work in Finnish and English, and leave out anything the room says anyway, such as work tools, tech and Christmas. Keep them out of the text the rounds show, or reading the TV aloud would complete a mission.
- `FETCH_ITEMS` in `fetch.js` is what Fetch Request asks for, up to ten items, in random order. The host has `FETCH_SECONDS` to judge each one.
- `CENSUS_QUESTIONS` in `census.js` are the census questions, and each game asks `CENSUS_COUNT` of them. Keep them harmless, since a count of none or all gives everyone's answer away.
- `ELF_CALLERS` in `lem.js` holds the four callers of the Large Elf Model, with each one's message, Santa's opening and the words the NPCs guess.
- `LETTERS` in `letters.js` has the openings of Letters to Santa, each with an example ending for the answer box.
- `BOT_SLOGANS` in `sweater.js`, `SCENES` in `chain.js`, and `BOT_WISHES` and `BOT_CATCHES` in `wishes.js` are what test players write, and the first three also show up on the phones as Santa's idea.

The Ornament Hash questions are `CARDS` in `public/ornament.js`. Keep six of them, one for each part of the ornament.

In these rounds, each fact has its source in a comment next to it:

- `PAIRS` in `rooftop.js` are the two things on each roof.
- `QUESTIONS` in `casino.js` are the numbers to guess.
- `DERBY_CATS` in `derby.js` are the riders' question categories.
- `SCENES` in `memory.js` (not the list of the same name in `chain.js`) are the pictures, with the questions each one can ask.
- `PLAN` and `MIXED` in `merge.js` say what each grab adds and what the presents are worth.

Keep the mission words out of these too. After changing any text, run `node tools/voice-lint.js` from the repository root. It flags any mission word on screen, and the habits that make text read as machine-written, such as a middle dot between two facts.

If a line breaks a rule on purpose, put `voice-ok` and the reason in a comment on that line, and the linter skips it.

## How it fits together

- `public/index.html` and `public/tv.js` are the TV. The TV page holds all the game state, from the players and their scores to the missions and the round in play.
- `public/phone.html` and `public/phone.js` are the phones. A phone only shows the view the TV sends it and sends the answer back. The views in `phone.js` are wait, text, choice, draw, intro and break (the wait between two rounds that the host asked for). The files in `public/rounds/` add the rest.
- `server/server.js` relays messages between the TV and the phones in a room, and keeps no game state. For local runs it also serves `public/`, and `/lan.json` tells the TV the join address.
- `public/games.js` lists the rounds in play order (`GAMES`). Each round has a file of its own in `public/rounds/`, named after its `id`, with two exceptions: `stopwatch.js` is both Hold the Candle (`candle`) and Catch the Falling Star (`star`), and `lem.js` is Large Elf Model, whose `id` is `elf`. Each round is an object with an `id`, a `name`, a `blurb`, its `mins`, `on` if it plays by default, a `kind` and `run(api)`. A `'round'` gets the scores after it, a `'quick'` one gets a shorter title card and no scores, and Undercover Tonttu is `'missions'`. `run` is an async function built from `api.show` (put a scene on the TV), `api.ask` (ask the phones and collect the answers), `api.sleep` (a wait the host can skip), `api.score`, `api.votePay`, `api.award` and `api.sound`. Gift Race Condition and Merry Merge Conflict use `api.channel` for live taps. The comment at the top of `tv.js` lists them all.
  - `intro` (optional) is the round's story, a list of plain-text paragraphs. The TV and the phones show it after the title card, for about as long as it takes to read, and the (i) in the round picker opens it. Without one, the (i) shows the blurb.
  - `series` (optional) is a small heading above the name on the title card, such as "Santa's Stopwatch".
  - `final: true` (optional) marks the pack's final, which is Letters to Santa. It plays last wherever `GAMES` lists it, and its title card and story carry a "Double points" label, so its `run` has to pay double.
  - `api.votePay(base, voters)` is what one vote pays in a round the room votes in, as in `api.votePay(100, ballots.size)`. It scales the base down in a room of more than 10 voters and rounds it to the nearest 5. A new round with a vote should pay with it.
  - `api.award(title, pid, detail)` puts an award on the final board, as in `api.award('Ugliest sweater', pid, '5 votes')`. Each title is given once per game. A round calls it once for each tied winner, and winners in the same run of a round share the award. A later run of a round replaces it. The board shows the last 8.
  - `api.wait(title, text, tone)` is a view that only tells a phone something, as in `api.view(p, api.wait('Shipped!', 'Everyone gets 100 points.', 'win'))`. A result gives the tone `'win'` or `'loss'`, and the phone shows it as a gold card or as a dark card with a red edge. Without a tone the title decides: one that starts with +N is a win, and one that starts with −N, or reads No votes, No points, Too slow or Time's up, is a loss. `'plain'` is neither, whatever the title says.
- `public/rounds/` holds the rounds as plug-ins. `<id>.js` is the round on the TV, `<id>-phone.js` adds the phone views it needs (a round that only uses the built-in views has none), and `<id>.css` is its look, if it has one of its own. `rounds/rounds.js` loads first on both pages and has the three places they register in.
  - `ROUNDS[id]` (TV) is the round itself. Add it to `GAMES` in `games.js` to play it.
  - `KINDS[kind]` (TV) is a new phone view kind. `clean(value, view)` checks an answer from a phone and returns it cleaned, or `undefined` to drop it. `bot(view, player)` answers for a test player, and the optional `live(view, player)` lists a test player's live messages as `[[ms, value], …]`.
  - `VIEWS[kind]` (phone) draws that view kind on the phone.

  The kinds they add are `mission` (Undercover Tonttu), `tap` (Gift Race Condition), `pad` (Santa's Stopwatch), `census` (Santa's Census), `grab` (Merry Merge Conflict), `pair` (Rooftop Run), `bet` (Korvatunturi's Casino), and `carrots` and `quiz` (Reindeer Derby). The first four have no `KINDS` entry yet: `tv.js` still checks the answers of `mission`, `pad` and `census` itself, and a `tap` reaches its round through `api.channel`. The other rounds use the built-in views, so they have no phone file. To add a round, put its tags next to the others, with the TV script and the CSS in `public/index.html` and the phone script and the CSS in `public/phone.html`.

  `rounds/shared.js` has the helpers that several rounds use on the TV: the numbered vote and the pages of a long list. `rounds/lobby.js`, `lobby-phone.js` and `lobby.css` are the parts of Ornament Hash that work like a round: the check that closes the lobby game, and its questions on the phone (the view kind `deck`).
- `public/ornament.js` is Ornament Hash. The TV and the phones both load it.
- `public/practice.html` and `public/practice.js` are the practice page. It shows the TV (`index.html?practice`, the same test mode as `?test`) and a phone in frames, and drives the TV through the `Practice` object at the end of `tv.js`.
- `public/draw.js` draws and checks drawings. A drawing travels as a list of strokes and stamps, not as a picture.
- `public/theme.css` is the shared look, with what several rounds use, such as the answer cards and the rules card. Text the room has to read on the TV is 30 px or larger, here and in each round's CSS, and a new round should keep to that. The letters on a player's bauble are a mark, so they can be smaller.
- `public/vendor/` holds the QR code library (qrcode-generator, MIT) and the fonts (Fredoka, OFL, and Mountains of Christmas, Apache 2.0), each with its licence. No page loads anything from another site.
- `tools/voice-lint.js` checks the words on screen. See [Change the words](#change-the-words).

## How to check a package

A package is one piece of the paper look, such as a round or the TV's frame. Before it counts as done, run these from the repository root. They need Node 22 and Google Chrome, and they install nothing. Chrome is looked for where a Mac keeps it. Anywhere else, set `CHROME` to its path.

- `node tools/shots.mjs census --rounds census --players 8,16 --sofa` plays the round in a hidden, muted Chrome, in one room of 8 test players and one of 16. The first word names the package. Every TV scene is saved at 1920 by 1080, and every phone screen at 360 by 640 and at 390 by 844. A TV scene that brings its pieces in one after another gets a second picture when the last one is in. A phone screen laid out just like an earlier one is saved once. They go to `shots/census/`, which Git ignores, in a folder for each room, `p8` and `p16`. Each folder has contact sheets and an `index.html` to look through the pictures. `--sofa` adds every TV scene 720 px wide, for the check from the sofa. The run fails when a console has an error in it, or when the game doesn't get back to the lobby. A round takes about a minute and the whole default pack about 15. `--split 4` plays the pack in four rooms at once, which is quicker for a look in between. `--fallback` shows the fonts that ship with the game, and `--page styleguide.html` takes pictures of one page with no game. `node tools/shots.mjs --help` lists the rest.
- `tools/fit-check.js` runs inside every page that `shots.mjs` drives. It finds words that are cut off, that run over their piece or off the screen, or that are under 34 px on the TV or 16 px on a phone. The test players' names are as long as the game allows, and one is all W's. What it found is in `fit.txt` beside the pictures and drawn on the copies in the folders that end in `-marked`. With `--strict`, a finding fails the run. A piece that breaks a rule on purpose carries `data-fit-ok`, with the reason in a comment beside it. The top of the file lists the other marks a part can carry.
- `node tools/paper-lint.js` reads the files for the three rules of the look. It fails on an emoji in a string players see, on a `border-radius` or a `box-shadow` outside `public/paper/tokens.css`, and on a size under 34 px on the TV or 16 px on a phone. It reads `public/paper/`, the style guide and the files on its `CONVERTED` list, so a package that converts a round adds that round's files to the list in the same commit. `--all` reads the old look too. The top of the file says how it tells a phone from the TV, and how to let one line through. It also fails when the `RECORDED` list in `public/paper/sound.js` and the files in `public/paper/sounds/` don't agree.
- `node tools/voice-lint.js` checks the words. See [Change the words](#change-the-words).

After changing one of the tools, run `node tools/shots.mjs --self-test` and `node tools/paper-lint.js --self-test`. They try the tools on pages and files that are wrong on purpose.

`tools/replay/` holds the scripts that record a practice game and set two checkouts side by side, picture by picture. `shots.mjs` grew out of them.

## Add your own stamps

Put a picture in `public/stamps/` (a PNG with a transparent background works best) and add a line to `public/stamps.js`.

## Deploy to Slopfest

`slopfest.json` and `.github/workflows/slopfest.yml` are set up for it. Every push to `main` deploys.

1. Push this repository to GitHub.
2. Sign in at slopfest.dev, add a game, and give it the address `santas-party-pack`. If you pick another address, change `slug` in `slopfest.json` to match.
3. Connect this repository and its `main` branch on the game's page.
4. Ask an admin to approve the game's server. Until then the phones can't connect.
