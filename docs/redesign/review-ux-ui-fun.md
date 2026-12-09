# Santa's Party Pack: UX, UI, gameplay and fun review

8 December 2026, against commit 5f29ad4.

How this was done: a headless Chrome run played every round with NPCs at 8, 12 and 16 players and saved 595 TV and phone screenshots. Eight reviewers then read the code and the screenshots, each with one lens: the flow of the evening, the visual design, running it on the night, fun for a party host, fun for a game designer, fun for a tipsy non-native first-timer, pacing and lineup, and art direction. Skeptics checked every bug they claimed (25 of medium or high severity, all confirmed), and I re-checked the nine most important in the code myself. Accessibility was left out on purpose.

The other files from this round:

- [look-and-sound.md](look-and-sound.md): why it looks and sounds AI-made, whether you need a design library, and three art directions
- [voice-guide.md](voice-guide.md): a Christmas voice for the text, the Claude-isms to ban, and a linter
- [copy-audit.md](copy-audit.md): the game's text line by line against that guide, with rewrites
- [new-game-ideas-2.md](new-game-ideas-2.md): eight new rounds
- [review-details.md](review-details.md): every finding with file and line, per-round notes, and the skeptics' evidence


## The short version

- The default pack is a good night already. It runs 21 to 22.5 minutes at 8 to 16 players, the humour is written for this room, and it recovers well from dropped phones, a reloaded TV and a restarted server.
- Three bugs will visibly hurt in the default lineup. Census phones show the answer before the TV's drumroll lands, the Ugly sweater reveal runs off the bottom of the TV with 5 to 8 sweaters, and Letters to Santa hides some voted letters when more than 8 play.
- The host controls are the weakest part. Skip is one unconfirmed tap that throws away everyone's unsent drawings, the host is whoever scans the QR first, and the winner gets 10 seconds on screen before the TV drops back to the join screen.
- Running it is "ok", not "easy". It's one command with nothing to install, but the README skips the network traps: the laptop's firewall, a work VPN, hotspots that hold 5 to 10 devices, and no internet means no QR code.
- Fun: Santa's Census, Ugly sweater and Letters to Santa are the best default rounds, and Large Elf Model is the weakest (long, close to random, and it ends the night on typing). Merry Merge Conflict and Rooftop Run are the best rounds that are off by default. 24.12, the Casino, Chimney whispers and Secret Santa from hell are the ones to cut.
- Luck picks the winner too often. One 200-point mission is worth more than the usual winning margin (a median of 60 points in the simulations), and Merge, the Casino and Large Elf Model can each swing 600 to 850 points.
- Half the default lineup is people looking down at their own phones while the TV shows a still prompt. The best moments are the ones where everyone looks up at the TV together.


## Fix before the party

Ordered by how much each one will hurt on the night. All of them are confirmed in the code.

### Bugs in the default rounds

1. **Census phones spoil the drumroll.** Every phone shows "+50, 9 of 12 said YES" 3 to 6 seconds before the TV's count-up gets there, on all six questions, and the last people to answer are still looking at their phones. `more-games.js:603-612` sends the result in the same tick as the reveal. Fix: send the phone results when the count lands, through a cancellable timer, the way Rooftop Run already does (`rooftop.js:533-543`). A plain `setTimeout` isn't enough: if the host skips, it fires during the next question and replaces that player's answer screen.
2. **The Ugly sweater reveal runs off the TV with 5 to 8 sweaters**, which is exactly what an 8-person party makes. Two rows of 300 px sweaters with two-line credits end at about y=1090 on the 1080 stage, so "slogan by ..." is cut off (`games.js:118-119`). Fix: 240 px tiles and the short "X & Y" credit whenever there are two rows.
3. **Letters to Santa hides voted letters above 8 players.** The reveal shows the top six, ties at the cut are random, and up to three authors' points never appear on screen. It's the last round, so those points turn up unexplained on the final board (`games.js:430-435`). Fix: list every letter that got a vote in the compact two-column layout the vote screen already uses, and tell each author their votes on their phone.
4. **The sweater stamps hide under Done on the host's phone** (390x844), and on everyone's phone on shorter screens such as iPhone Safari with its toolbar. A tap on a covered stamp hits Done and sends an unfinished sweater (`theme.css:163-185`). Fix: one scrolling row of stamps, an easel height that leaves room for the tools, and a second tap on Done while more than 10 seconds are left.
5. **The phone header shows an old rank**, such as "200 pts · 8th of 8" while you're actually 2nd. It only updates at the scoreboards (`tv.js:443, 852-858`). Fix: work the rank out from the live scores.
6. Small ones in default rounds:
   - The stopwatch results axis wraps its end label ("29.00 / s") in Hold the candle and Catch the falling star (`more-games.js:494`, `theme.css:475`).
   - Light Up the Tree says "The tree is lit!" over dark bulbs (`more-games.js:735-746`).
   - The nicotine pouch is a blank grey disc on the TV, many venues won't have one, and all three fun reviewers called it a poor item for an office party.

### Host controls

7. **Skip is one tap and throws away everyone's unsent work.** It sits 24 px under the drawing screen's Done button and next to Tonttu! (`phone.js:227`). Tapping it mid-question shows "Time is up" on every phone that hasn't sent and drops its drawing or text (`tv.js:476-479, 504-505`). Fix: hold-to-skip (or a confirm) while a question is open, and close the question the way the hurry rule does, with 3 seconds left, so the phones send their drafts first. Say "The host moved on", not "Time is up". Hide Skip on the final board.
8. **The host is whoever scans the QR first.** The role can't be handed over, and it moves silently to a guest when the host's phone locks, which is likely over plain http, where phones can't keep the screen on. Cheapest fix: "Join with your own phone before you show the QR" in the README and on the practice page. Better: resend views when the host changes, tell the stand-in why they suddenly have a host bar, and let the host make someone else host.
9. **The winner gets 10 seconds.** The final board is the mid-game scoreboard with a new title, and then the TV goes back to the join screen (`tv.js:937-956`). Fix: keep it up until the host taps "Back to lobby", reveal 3rd, 2nd and 1st with a drumroll, and add an "awards of the night" card from data the rounds already have (best sweater, best letter, best eyes in Census, fastest star).

### Running it

10. **No QR code without internet.** The QR library and the fonts come from CDNs, so a travel router without internet gives a blank QR box. Bundle `qrcode-generator` (MIT, about 20 KB) and self-host the fonts.
11. **Late joiners can't find the address.** The QR and room code are only shown in the lobby. Put a small join strip on title cards and scoreboards.
12. **The join address can point at a VM or VPN adapter** on Windows, because the filter only matches adapter names that start with vbox, vmnet and so on. The address is also read only once, when the TV page loads (`server.js:55`, `tv.js:1027-1032`). Fix: match anywhere in the name, accept a `JOIN_URL` override, print the join URL when the server starts, and fetch it again in the lobby.
13. **The "server not running" warning takes 15 to 30 seconds to appear, or never does**, because every reconnect attempt restarts its 2-second timer (`tv.js:300-311`). It's a three-line fix.
14. **Practising in the same tab carries over into party night.** The practice room and its unfinished pack come back on the real TV page (`tv.js:69-78`). Use separate storage keys for practice.
15. **A busy port prints a stack trace and exits with 0.** Print "Port 3030 is busy. Try PORT=3031 node server/server.js" and exit with 1.
16. **The README needs fixes.**
   - It says a second TV tab stops the first. It doesn't: a normal second tab gets its own room, and only Duplicate Tab takes over.
   - It's missing firewall, VPN and hotspot advice, the PORT variable, the minimum Node version, "set Auto-Lock to 5 minutes", the host's jobs, and that closing the TV tab loses the room.

### Rounds that are off by default

17. **24.12:** the hurry rule cuts running stopwatches off mid-count. In practice mode it always does, because the NPCs answer in 1 to 5 seconds. Turn the hurry rule off for the clock, and make NPCs answer it after about 24 seconds.
18. **Chimney whispers at 13 to 16 players:** the vote and results run off the right edge. `minmax(0, 1fr)` columns and `min-width: 0` on the cards fix it (tested on a scratch copy).
19. **Other cuts:** Rooftop Run cuts tied winners' names to "Ton…", and the Casino reveal cuts long questions to one line.


## Is it easy to run?

**Ok, not easy.** The game itself is easy to start and hard to break:

- one `node server/server.js` and nothing to install
- the TV finds its own LAN address and draws the QR code
- a TV reload keeps the room, players and scores and offers Continue
- a server restart rebuilds the room by itself
- dropped phones keep their half-done work

What can go wrong is mostly around it, on the network and in the host role, and the README barely covers it. A reviewer tried it all on port 3971: QR on the LAN address, a host phone dropping, a late joiner, a TV reload mid-pack, a closed TV tab, a killed server, blocked CDNs, and a busy port.

Party-night checklist, rewritten from what the reviewer found:

1. A few days before, pick the computer: your own laptop with Node 18 or newer, where you can allow incoming connections. Pack the charger and the HDMI adapter.
2. Pick the network. The venue's own (not guest) Wi-Fi works if phones can reach the laptop on it. Otherwise use a travel router, ideally with internet. A phone hotspot only works for small groups, since many take only 5 to 10 devices.
3. Rehearse alone on `practice.html`, in its own tab. Check that the Light Up the Tree items exist at the venue.
4. Test at the venue on the party network with the party laptop. Turn the VPN off, allow node through the firewall (on Windows, tick Public as well as Private), check that the address under the QR is on the party network, and join with a phone that has mobile data off.
5. Put the Wi-Fi name, the join address and "turn mobile data off" on a sign by the TV. Latecomers need it, because the TV shows the address only in the lobby.
6. On the night: laptop on its charger, Do Not Disturb on, Slack and Teams closed, party Wi-Fi on, VPN off. On a Mac, `caffeinate -di node server/server.js` keeps the screen awake.
7. Open `http://localhost:3030` in a fresh tab, go full screen on the TV, click once for sound, and check the volume.
8. Join first with your own phone. The TV should say "<your name> starts the game".
9. Ask everyone to set Auto-Lock to 5 minutes, because phones can't keep their screen on over plain http.
10. During the game: award Tonttu claims, judge Light Up the Tree at the table, and use Skip only for a stuck step, since it closes the question for everyone.
11. If something breaks:
    - Reload a stuck phone.
    - If the TV reloads, tap Continue on your phone and click the TV for sound again.
    - If the TV tab closes, use Reopen closed tab. A new tab means a new room.
    - If the server window closes, start it again and everything reconnects.


## How fun is it?

Each fun reviewer rated every round from 1 to 5 for this crowd. The three are a party host (energy, laughs, social moments), a game designer (decisions, tension, balance) and a first-timer (tipsy, not a gamer, English as a second language). "On" means the round plays by default today.

| Round | On | Host | Designer | First-timer | My call | The change that matters most |
|---|---|---|---|---|---|---|
| Ornament Hash (lobby) | yes | 4 | 4 | 3 | Keep | Say in the lobby that twins get +50 and the rarest ornament +100. Show "Aino and Mikko are twins" instead of hex codes |
| Undercover Tonttu | yes | 3 | 3 | 3 | Keep, give it room | A glögi break halfway with a missions counter. Take out the words developers say anyway (Jira, Linux, Python), and pay 150 |
| Gift Race Condition | yes | 4 | 3 | 4 | Keep | The third attempt can't fail once the mutex is on. Bring the mutex in after three conflicts, or narrow the clash window instead |
| Ugly sweater | yes | 4 | 4 | 4 | Keep | Fix the reveal. Tell each knitter their votes. 75 s of drawing with a 15 s warning |
| Merry Merge Conflict | no | 5 | 4 | 3 | Turn on, after normalising | The ×2 final grab gave one player +850 and decides the night. Use ×1.5 or a 400 cap, and fewer twists |
| Hold the candle | yes | 4 | 3 | 4 | Keep | Reveal from furthest to closest, winner last. Bonus within 0.25 s, not 0.5 |
| Santa's Census | yes | 4 | 4 | 5 | Keep, the best round | Fix the phone spoiler. Five questions instead of six |
| Chimney whispers | no | 2 | 2 | 3 | Cut | Above 10 players a chain has only 3 links, so nothing drifts, and the replay takes minutes |
| Rooftop Run | no | 4 | 4 | 3 | Turn on | A lone survivor takes the whole pile (+450). Give them a share. Dozing should count as falling. No jumping off in ride 1 |
| Light Up the Tree | yes | 3 | 3 | 4 | Keep, with fixes | 45 s per item with an automatic "Nobody", items every venue has, and the winner judges the next item so the host can play |
| Memory Leak | no | 3 | 3 | 3 | Optional | Don't name the worst player on the TV. Two questions per picture. "Leaked" for a wrong answer clashes with "Biggest memory leak" for the winner |
| Catch the falling star | yes | 3 | 3 | 4 | Keep | Show each catch landing on the TV live. Score in bands, so phone touch lag matters less |
| Korvatunturi's Casino | no | 2 | 3 | 2 | Cut | Three decisions in 40 s after glögi, and never betting beats playing |
| Secret Santa from hell | no | 3 | 2 | 2 | Cut | 7 to 7.5 minutes of writing in English and up to eight votes. Letters does the same job in a third of the time |
| Reindeer Derby | no | 3 | 3 | 2 | Optional | The room can't see the question during a leg. Show it on the TV so backers can shout |
| Large Elf Model | yes | 3 | 3 | 3 | Take out of the default | 16 turns of word salad. One text of about 10 words, the same chips on every phone, and tell people when their word made it |
| 24.12 | no | 2 | 2 | 3 | Cut | Hold the candle again, but longer. Fold it into the candle as a second try, if anything |
| Letters to Santa | yes | 4 | 4 | 4 | Keep, as the finale | Show every voted letter, add a "Stuck? Use Santa's idea" button, and make it the double-points final |

The biggest fun problems, one per reviewer:

- **Party host: heads down.** About half of the default lineup is input time on phones while the TV holds a still prompt, and the payoffs are silent text. Put live activity on the TV that spoils nothing: sweater silhouettes filling the rack as they come in, star catches landing on the timeline, the Derby question on screen. And hold phone results until the TV shows them.
- **Game designer: luck picks the winner.** In three of four runs a single event decided the game: a lone Rooftop survivor's +450, a +850 Merge final grab, and 43 Derby carrots. In the default pack the same role falls to the 200-point mission, and whether you get one depends on drawing "Jira" rather than "kangaroo". Nothing builds to a finale.
- **First-timer: too much English, too fast.** Rules exist only as a paragraph on the TV for 7 to 10 seconds, while the phone says "Look at the TV". The rule-heavy rounds (Merge, Rooftop, Casino, Derby) then want a decision under a timer, and they explain results in jargon such as p99, SLO, /dev/null and garbage collector. The one-tap and no-language rounds are the pack's best, for exactly this reason.

Two more, from the UX reviewer:

- **Nobody hears how their own entry did.** In Ugly sweater, Letters and the other vote rounds, the phones stay on "Got it" and your points only turn up later inside the total.
- **There's no time to talk.** It's 6 seconds between rounds and there's no pause, so Undercover Tonttu, the one mechanic built for conversation, gets no room to happen.


## Lineup and scoring

Real lengths from the simulations, in minutes at 8, 12 and 16 players, against the `mins` the round picker adds up:

| Round | mins | Real |
|---|---|---|
| Undercover Tonttu | 1 | 0.4 |
| Gift Race Condition | 1 | 0.7 to 1.2 |
| Ugly sweater | 4 | 3.4 to 3.9 |
| Merry Merge Conflict | 3.5 | 3.2 to 3.6 |
| Hold the candle, Catch the falling star | 1 each | 0.4 to 0.5 |
| Santa's Census | 3.5 | 3.2 to 3.7 |
| Chimney whispers | 6 | 6.0 to 7.4 |
| Rooftop Run | 4.5 | 3.4 to 3.9 |
| Light Up the Tree | 3 | 3.9 to 4.9, and 6.8 if the judge waits out every item |
| Memory Leak | 3 | 2.8 to 3.0 |
| Korvatunturi's Casino | 5 | 4.5 to 5.0 |
| Secret Santa from hell | 6 | 7.1 to 7.4 |
| Reindeer Derby | 5.5 | 4.9 to 5.3 |
| Large Elf Model | 5 | 4.6 to 4.9 |
| 24.12 | 1 | 0.7 |
| Letters to Santa | 3 | 2.0 to 2.7 |

The default pack runs 21.0, 21.5 and 22.4 minutes, against the picker's "about 23". The errors happen to cancel out. Joining, names and the ornament questions add 3 to 5 minutes on top.

**Lineup I'd suggest as the new default** (about 24 minutes of play):

Undercover Tonttu, Gift Race Condition, Ugly sweater, Hold the candle, Santa's Census, Merry Merge Conflict, Light Up the Tree, Catch the falling star, Rooftop Run, Letters to Santa.

It swaps Large Elf Model for Merge, the round two of the three fun reviewers would always play, and adds Rooftop Run as a loud, everyone-on-the-sleigh round second to last. So the night builds to the end instead of drifting through eight minutes of typing. Letters stays as the shared laugh before the winner. Merge and Rooftop need the scoring changes below first.

The pacing reviewer's alternatives:

- **About 15 minutes:** Gift Race, Ugly sweater, Hold the candle, Census, Rooftop Run, Catch the falling star, Letters.
- **About 25 minutes:** today's default with Large Elf Model swapped for Memory Leak and Reindeer Derby.
- **About 35 minutes:** the 25-minute set plus Merge, Rooftop, Large Elf Model and 24.12, leaving out Chimney whispers, Secret Santa from hell and the Casino.

**Scoring changes**, aiming for a best player of about 400 per full round and 200 per quick one:

- Missions: 150 instead of 200. Drop the words developers say anyway (Jira, Linux, Python, Kubernetes, Excel, printer, Bluetooth, Nokia, sauna), or put them in a 100-point easy tier.
- Ugly sweater: 50 to the knitter and 50 to the slogan writer per vote, instead of 100 each.
- Vote rounds: scale points per vote by the room size, `min(1, 10 / voters)`, so a 16-person vote doesn't pay 60 % more than a 10-person one.
- Merry Merge Conflict: final grab ×1.5 instead of ×2, or cap one player's gain at 400.
- Korvatunturi's Casino: cap at 300 instead of 800, if it stays.
- Rooftop Run: a lone survivor takes a third of the pile, not all of it.
- Large Elf Model: the same chips on every phone, so popular words can win, and half the points.
- Letters to Santa: announce it as the double-points final, so the last round can still change the winner.
- Scoreboards: show "+N this round" and an up or down arrow, so the room sees the comebacks.


## Other UX and UI improvements

The host:

- A "Hold after this round" button that keeps the scoreboard up for speeches, food or a glögi break, and gives Undercover Tonttu its talking time.
- A sticky Start button in the round picker (today it's below 17 rows), and "Start the recommended rounds" at the top.
- "Host: Tero" in the TV footer during play.
- Tonttu claims started from the claimer's phone, with a one-tap approve on the host's.

The players:

- One plain sentence of the rule on the phone with each round's first question, such as "Tap the older one" or "Bet carrots on who will win".
- Rules cards the room can actually read. Census shows 32 words for 6 seconds and Derby 62 words for 10. The voice guide sets a budget of 2.5 words per second.
- The plain rule first and the joke second: "Under 300 ms: +50", with "the SLO" as a subtitle.
- A personal result on every author's phone after Ugly sweater, Letters and Large Elf Model.
- An idle phone that shows your own bauble, score, live rank and "Hold to peek at your mission", instead of "Got it / Look at the TV" on empty navy.
- In Undercover Tonttu, "Got it" only after the mission card has been held once. A tipsy player can skip it today and never learn their word.
- Memory Leak shouldn't name the lowest scorers on the TV.

The TV:

- Identity at 12 to 16 players. Each player is a one-letter bauble, and the palette has three similar reds, three purples and three greens. Use two letters when initials clash, fewer and clearly different colours, and names under the dots where there's room. Or use the lobby ornament as everyone's avatar.
- A type floor of 30 px for anything meant to be read. Join URLs, axis ticks, credits, the git log and the tallies are 18 to 26 px today, which is too small from 3 to 5 metres.
- A bigger lobby QR code: 300 px is about 19 cm on a 55-inch TV and scans from about 2 metres. Make it 420 to 480 px.
- Red for losses and conflicts only. Today it also marks points, times and the winner's votes.
- Phone results with a win state and a loss state. Today "−25" and "Too slow" get the same gold headline as "+300", and the novelty font makes "+50" read like "+5o".
- At 16 players, show 2 to 4 replays at a time (sweaters, chains, letters) instead of a long slideshow.
- Reading player lines aloud: the party host wants the robot voice to read every letter and slogan, but the art director calls that voice the most AI-sounding thing in the game. A "read this one out" cue for the person who wrote it gets the laugh without the robot.
