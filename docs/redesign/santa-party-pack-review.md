# Santa's Party Pack: review and better games

The setting: a developers' Christmas party with 8–16 players, one TV and everyone on their phone, for about 15–30 minutes.

Sources:
- Seven review agents: logic, networking, abuse, game design, front-end, deployment, and a simulated playtest.
- 95 raw findings, merged into 60. A second agent re-checked each one against the code and confirmed all 60. A third check confirmed the important ones again, downgrading three.
- I played it in the browser (me plus 15 bots) and tested the TV takeover live.
- Nine ideation agents produced 45 game ideas, which merged into 33.

Details are in [review-findings-all.md](review-findings-all.md) (all 60 findings with fixes) and [game-ideas-all.md](game-ideas-all.md) (all 33 ideas in full).

## Bottom line

- **It runs.** The simulation ran 17 games (about 4.9 hours of virtual play) with no exceptions and no stalls. Points always matched the vote counts, and HTML escaping held. A full pack takes **18–20 min typical and up to 23 min worst case** at 8–16 players, which is inside your target.
- **The risks are live-party ones, not crashes.**
  - Anyone can take over the TV.
  - A phone that briefly drops loses its drawing or gets shut out of a question.
  - One malformed request crashes the local relay.
  - On Slopfest, every phone must get through the Cloudflare Access login.
  - The TV computer can go to sleep mid-game.
  - The host has no skip or end button.
- **The mix doesn't fit the room.** Three of the four rounds are "write something funny in English, then vote". That's 7–9 timed English writing prompts per player for a mostly Finnish crowd with drinks in hand.
- **It gets worse at 16 players.**
  - Votes are 10–15 text options with no countdown on the phone.
  - Votes spread so thin that 5–6 entries tie for the win.
  - Up to half the room's wishes are silently thrown away.
  - TV text is 19–28 px, which can't be read from 4–6 m.
  - The Chimney whispers replay is about 3 minutes of watching. Its vote is a text list of 16 chains with no drawings.
- **What to keep.** Keep **Ugly sweater**, which is visual and low-pressure. Make **Chimney whispers** optional, or fix it. Cut **Secret Santa from hell**: it's the longest round, the most writing, discards wishes, and is worth 3–6× the points of any other round. Cut or replace **Letters to Santa**, which is a wall of text with a weak reveal. Then add wordless rounds from the lineup below.

## Must-fix before the party

Ordered by party impact per hour of work. Effort figures are estimates for working with an AI coding assistant.

| # | Problem | Where | Fix | Effort |
|---|---|---|---|---|
| 1 | **Anyone can take over the TV.** The room code is on screen, and a second "TV" connection kicks the real one. Both then reconnect every second and kick each other, forever. The fake TV receives every player's ID, and every reconnect redraws all phones, which erases their drawings. I reproduced this live: 3 kicks in 8 seconds. A duplicated TV tab does the same thing by accident (F14, F19). | `server/server.js:138`, `public/tv.js:93` | Give the TV a random key, kept in sessionStorage. The server binds the room to the first key and refuses others. It closes a replaced connection with code 4000, and clients don't reconnect after 4000 ("Open in another tab"). | 1 h |
| 2 | **A reconnect erases work in progress, and dropped phones get shut out.** Every time a view is re-sent, the phone rebuilds the screen and the drawing or text is lost. A phone that is offline when a question goes out is skipped. In Chimney whispers that means the whole round. A short drop by the last player still answering ends the question for everyone (F11, F01, F02). | `public/phone.js:129`, `public/tv.js:109,115,280` | On the phone, keep the screen if the view id is the same and only restart the countdown. Save drafts by view id in sessionStorage. On the TV, give a dropped player 8 s before they count as done, and keep recently dropped players in asks. | 2 h |
| 3 | **One malformed request kills the relay for every room.** For example `GET /%` throws in `decodeURIComponent`. This affects local runs (F15). | `server/server.js:32` | Wrap the request and upgrade handlers in try/catch. Ignore messages with `msg.d === undefined`. Add a last-resort `uncaughtException` logger. | 20 min |
| 4 | **Players who have left stay "online".** There is no pong check and closed connections are ignored, so they stay for 20–40 s or forever. A "leave" sent while the TV is reconnecting is lost, which can leave a ghost host that blocks the next game (F16, F54). | `server/server.js:164,182` | Track a last-seen time per connection and drop silent ones after about 45 s. Handle the socket's `end` event. When the TV reattaches, send it a list of connected players. | 1 h |
| 5 | **The host role moves if the host's phone drops in the lobby.** A lobby "leave" deletes the player, so the host role goes to the next phone for good, and colours start to repeat (F03, F40). | `public/tv.js:114` | Mark the player offline instead of deleting them. | 10 min |
| 6 | **The tester keys show on the TV all evening.** "B: add a test player, Space: start" is always visible. Bots added from the laptop play the real game and can't be removed (F04). | `public/tv.js:305-317` | Enable the keys and the hint only with `?test`. | 10 min |
| 7 | **The TV and phones fall asleep.** The TV page takes no wake lock. The phones' lock is requested once, never on plain http, and is lost after the first app switch (F12, F35). | `public/tv.js:320`, `public/phone.js:279` | Request a wake lock at start and again on every `visibilitychange`. On party night, also turn off display sleep on the TV computer. | 30 min |
| 8 | **No player cap and no rate limit.** One console loop can flood the room with fake players. Spamming `hello` makes the TV re-send big drawing views (F20, F21). | `public/tv.js:104,119` | Cap the room at 16 humans ("The room is full"). Answer at most one `hello` per player every 2 s. | 30 min |
| 9 | **The host has no controls during play.** There is no skip, end, pause or way to hide an answer, and anything typed goes on the big screen with the author's name (F26). | `public/tv.js:121` | Add a small host bar on the phone: Skip and End (1 h), Pause (30 min), Hide answer (1 h). | 1–2.5 h |
| 10 | **Getting phones in on party night.** On Slopfest every phone must get through the Access login, and guests without an allowed account can't join at all. The live platform accepts the `server` block, but the server must be approved and running (F25, F49). The local fallback fails on guest Wi-Fi that isolates devices, and `/lan.json` may pick a VPN or Docker address (F48, F51). | `README.md`, `server/server.js:36` | Decide this week. **Slopfest:** everyone signs in the day before, an admin adds guest emails, and you test one phone on mobile data. **Local:** use your own router or hotspot, filter virtual adapters, and show the Wi-Fi name on the TV. Don't push to `main` during the party, because every push redeploys and restarts the relay (F53). | 1 h + a rehearsal |
| 11 | **Readable at 16.** TV text is 19–28 px. The 16-player lobby's last row and the sweater reveal credits are white text on the snow hill. The Letters reveal and the chain vote run past the bottom of the screen (F38, F29, F37, F39, F33). | `public/theme.css:246-282`, `public/games.js:101,218,360` | At least 36 px for text the room must read and 28 px for credits. Use pages of 8 or two columns above 8 entries. Show a two-column scoreboard and each player's rank on their phone (F07). | 2 h |
| 12 | **The TV is silent.** There is no sound at all (F28). | `public/tv.js:74` | Add 6–8 WebAudio cues: round start, last 5 s tick, "everyone's in", drum roll, fanfare. No audio files needed. | 1–1.5 h |

Also worth doing:
- Votes: show big numbered buttons on the phone that match the numbered cards on the TV, and add a countdown to vote screens (F55).
- Add a "Santa's idea" button that fills a suggested line, since today the shown suggestion can't be sent as-is (F34).
- When 75% have answered, cut the remaining time to 15 s and show who the room is waiting for (F32).
- For Chimney whispers at 11+ players, use 4 steps so the telephone joke survives (F27).
- Let people vote with a "Funny!" tap during the chain replay instead of from memory afterwards (F31).
- Show the winner big after a reveal instead of highlighting 5–6 tied cards in gold.

From my playtest:
- The stamps make Chimney whispers too literal ("Rudolph…" gets a reindeer stamp). Turn stamps off for that round.
- On a 375 px phone, the coffee, energy-drink and bug stamps sit off-screen in the stamp tray.
- The chain replay draws each picture at only 290 px on a 1080 px screen.

## Measured round lengths (simulated, typical play)

| Round | 8 players | 12 players | 16 players |
|---|---|---|---|
| Ugly sweater | 3.4 min | 3.7 min | 4.1 min |
| Chimney whispers | 7.0 min | 5.2 min | 6.4 min |
| Secret Santa from hell | 7.5 min | 7.0 min | 7.4 min |
| Letters to Santa | 1.6 min | 1.7 min | 1.7 min |
| **Whole pack** | **20.0 min** | **18.1 min** | **20.0 min** |

In the worst case, where everyone uses the full timer, the pack takes 23.0, 20.4 and 21.7 min. 12 players is the fastest because Chimney whispers drops from 5 steps to 3 above 10 players. At 16 players, typical play is already close to the worst case, because every question waits for the slowest of 16 phones.

## Better games for this party

The rules the best ideas follow:
1. Answers are a tap, a number or your body, not English jokes.
2. Everyone plays at once, so 16 players take no longer than 8.
3. The phone times anything time-sensitive itself and sends only the result, so Wi-Fi lag doesn't matter.
4. There's a big shared reveal on the TV, with sound.
5. The jokes are for developers, but non-developers can still play.

### Recommended new rounds

Effort is S (a few hours), M (about a day) or L (more).

| Round | What happens | Why it fits | Effort |
|---|---|---|---|
| **Ornament Hash** (opener) | While people are still joining, each phone gives 6 one-tap this-or-that cards ("Tabs or spaces? Not a developer? Pick the cosier one."). Each answer flips one "bit" of your ornament, and it appears on the TV's tree. A radar shows your "hash collisions", the colleagues who answered the same way. | Nobody waits in the lobby, and it's an icebreaker with a dev joke. | M |
| **Santa's Census** | An anonymous YES/NO question ("Have you ever pretended to understand a technical term in a meeting?"), then everyone guesses how many said YES. The TV lights up elves one by one to a drum roll. 8 questions. | Warm, one tap, no writing. The room finds out it isn't alone. Keep the questions harmless, since a count of 0 or N reveals everyone. | S |
| **Merge Conflict** | Presents with point tags sit under the tree, and everyone secretly grabs one. A present grabbed by one person goes to them. A present grabbed by two or more rips: MERGE CONFLICT, nobody scores. 7 grabs. | Wordless double-think with shouted bluffs and big reveals. It's basically a choice view and already a dev joke. | S |
| **Rooftop Run** | The whole room rides Santa's sleigh. On each roof: which is bigger? ("People on Earth vs possible IPv4 addresses".) Right answers stay on and share the presents. Wrong answers fall off and lose their sack. You can jump off to bank what you have. 3 rides. | Push-your-luck with groans and cheers, no writing, same length at 8 and 16. Facts need sources. | S |
| **Human Array** | Two teams. Each phone shows one card (a year, a temperature) and the team physically lines up in order, then types their place. The TV runs a bubble-sort animation on the mistakes. Finale: the teams merge-sort together. | Gets people off the sofa, a sorting-algorithm joke anyone can play, no lag issues. Needs floor space. | S |
| **git blame** | Everyone privately types harmless numbers (unread emails, open tabs, battery %). The TV shows each as an anonymous commit ("+23,481 unread emails, chore: will read in 2027"), and the room guesses whose it is. | Dev humour that non-developers get, and you learn about colleagues without awkwardness. Skip anything about money, alcohol or screen time. | S |
| **SantaGPT** | The room is a language model. Each phone sends the next word, with three quick-pick chips for anyone who doesn't want to type. The TV shows the candidates as probability bars and a weighted wheel picks one. The result is read aloud at the end ("Incident report: At 18:00 the sleigh…"). | Topical AI joke, only one word at a time, and good word salad. | M |
| **Code Freeze** (finale) | Act 1: everyone gets an award computed from the night ("FASTEST FINGERS: 187 ms"). Players guess who won the headline awards, and the winner's spotlight shows their sweater. Act 2: stake some of your points on one last question, then the final reveal. | Gives everyone a moment and makes the final scoreboard dramatic. The full version needs per-round stats, so build a simple version first. | L (M simple) |

Strong alternates:
- **Heave-Ho Holy Wars:** a tug-of-war where every question re-forms the teams (tabs vs spaces, lanttulaatikko vs porkkanalaatikko), and tapping in sync on a beat beats tapping fast. It needs clock sync between the phones and the TV. M.
- **Santa's Error Bars:** give a range you'd stake your reputation on. Tight hits win, and misses scroll up the Naughty list. Developers love calibration. M.
- **Santa's Stopwatch:** 50-second timing interludes between rounds, timed on the phone so lag doesn't matter: "let go at exactly 7 s", "catch the falling star". M.

### Setlists

| Length | Order | Notes |
|---|---|---|
| **~15 min** | Santa's Census → Ugly sweater → Merge Conflict → final scoreboard | Doable with one extra evening of building. |
| **~25 min** | *(Ornament Hash while joining)* → Santa's Census → Ugly sweater → Merge Conflict → Human Array → Rooftop Run → finale | The energy rises from calm and warm, through creative and loud, to physical and push-your-luck, then the finale. |
| **~30 min** | The 25-minute set plus SantaGPT or git blame after Human Array | Chimney whispers fits here instead for 10 or fewer players, after the 4-step fix and with stamps off. |

At 8 players the new rounds take the same time as at 16, because everyone plays at once. Only the existing drawing rounds grow with the player count.

### Build order (estimates)

1. **Evening 1:** must-fixes 1–8. That's about 5 hours, mostly small changes in `server.js`, `tv.js` and `phone.js`.
2. **Evening 2:** Santa's Census, Merge Conflict and sound cues. Both rounds reuse `api.ask` with choice-style views and need one new phone view (a count picker, a present grid).
3. **The rest of the week:**
   - Rooftop Run and Human Array.
   - Ornament Hash: lobby-phase play needs a self-paced card deck on the phone.
   - Host controls and readability.
   - A simple Code Freeze finale.
4. **Before the party:** rehearse once with real phones on the real network, Slopfest or local.

### Party-night checklist

- TV computer: display sleep off, browser in full screen, sound on, exactly **one** TV tab.
- Join test: one phone on the network guests will really use. On Slopfest, everyone signs in the day before.
- Nobody pushes to `main` during the party.
- Host script: "Scan the code, type your name, look at the TV. No typing skills needed."
- If the TV freezes, reload it: the room code survives and the phones reconnect. Scores reset, though, because nothing saves the game state (F17), so reload between rounds if you can.

## All 33 ideas

Full versions, with flows, scaling, risks and sample content, are in [game-ideas-all.md](game-ideas-all.md).

| # | Idea | Pitch | Min | Writing | Effort |
|---|---|---|---|---|---|
| C01 | Jingle Cluster (the phone bell choir) | Bold pick. The room becomes a handbell choir. Every phone is one bell with one note, and the sound comes out of that phone, so the melody hops… | 5.5 | none | L |
| C02 | Human Array (sort yourselves, then merge sort) | The players are the array. Each phone shows one card (a temperature, a year, a distance), and each team has to physically line up in order and… | 6 | none | S |
| C03 | Santa's Stopwatch (timing interludes) | Three 45-60 s interludes, one between each pair of rounds. They are built on the one thing laggy party Wi-Fi can't ruin: the phone's own clock.… | 3 | none | M |
| C04 | Blow the fuse | Everyone's Christmas lights hang on one house with one fuse. Every second you stay plugged in earns more than the last, but every plugged-in elf… | 4 | none | M |
| C05 | Ornament Hash (opener while people join) | The lobby becomes the first game, and nobody waits for the host. As soon as you scan the QR code, 'North Pole HR' onboards you with six one-tap… | 4 | none | M |
| C06 | Undercover Tonttu (a social pen-test) | The bold one: a game played mostly away from the screen. In Finnish tradition, tonttu elves peek through windows before Christmas and report to… | 3.5 | light | M |
| C07 | Design by Committee | Each team decorates one Christmas tree together, live, from their phones, and every player holds a secret stakeholder wish: the Linter wants one… | 5 | none | L |
| C08 | Merge conflict (present grab) | Presents with point tags appear under the tree, and everyone secretly grabs one on their phone. Grab it alone and it is yours. If two or more… | 4 | none | S |
| C09 | Snowball siege | Two teams, two snow forts and two Christmas trees full of glass baubles. Flick your phone screen to throw a snowball across the TV, and knock… | 5 | none | L |
| C10 | Santa's Census | Santa is counting office sins. Everyone confesses anonymously with one tap, then guesses how many of the room did the same. The TV counts the… | 5 | none | S |
| C11 | Snowball or Snowflake | A grid of Christmas pictures and a one-word mode. SNOWBALL: pick what most of the room will pick, because the biggest clump of people wins.… | 4.5 | none | M |
| C12 | The Tonttu Report | In Finland the tontut, Santa's elves, peek through windows all December to see who has been nice. Tonight every player is a secret tonttu who has… | 5.5 | none | S |
| C13 | Light Up the Tree | The bold one: a round that gets everyone off the sofa. Each phone gets a 'Find someone who...' card ('has swum in an ice hole', 'can name all nine… | 6.5 | none | L |
| C14 | SantaGPT | The room is a large language model. SantaGPT writes a Christmas text one word at a time: every phone sends a next word, the TV shows the… | 4.5 | light | M |
| C15 | git blame | Santa's naughty list is made with git blame. Everyone privately types a few true numbers from their own phone: unread emails, open browser tabs,… | 5 | none | S |
| C16 | Heave-Ho Holy Wars | A tug-of-war over an avanto (an ice-swimming hole), where every question re-forms the teams: tabs or spaces, lanttulaatikko or porkkanalaatikko,… | 5 | none | M |
| C17 | It Works On My Machine | Each team builds the track that carries a present from Santa's workshop down a chimney. Every player builds only their own piece of it, on their… | 6.5 | none | M |
| C18 | Elf Sprint: Commit & Deliver | Each team is a gift-factory pipeline (BUILD → WRAP → QA → DELIVER) with one elf per station, and every gift physically travels from phone to… | 6 | none | L |
| C19 | The Piparkakku Heist | Someone in the room ate Santa's last gingerbread. The TV is Santa's database: it holds everyone's honest answers but not the thief's name. Each… | 5 | none | M |
| C20 | The North Pole Polygraph | Two players claim the same thing ('I have swum in an ice hole'). One is telling the truth; the other was told to lie. Both hold a thumb on their… | 6 | none | M |
| C21 | Bisect the Grinch | Santa's workshop runs a build every sprint. The TV flashes a toy recipe, everyone rebuilds it from memory on their phone, and each workbench… | 5.5 | none | M |
| C22 | Who's On Call? | Everyone gets a wrapped gift on their phone. Most are nice, but one or two are the Christmas on-call pager. Swap with anyone by picking each other… | 4.5 | none | M |
| C23 | Sleigh Street | The North Pole stock exchange. The big number on the TV is the whole room's guess, and everyone can push it at once: if you think the truth is… | 6 | none | L |
| C24 | Santa's Error Bars | Don't guess a number: give a range you'd stake your reputation on. Catch the truth with a tight range and you're on the Nice list with big points;… | 5 | none | M |
| C25 | Reindeer Derby | A few colleagues saddle up as reindeer and race through three quick trivia questions in a surprise category, while everyone else bets carrots on… | 6 | none | M |
| C26 | Rooftop Run | The whole room rides Santa's sleigh over the rooftops. On every roof two things appear, and the question is which is bigger. Pick right and you… | 5 | none | S |
| C27 | LGTM (Looks Good To Me) | Every team gets the same cosy office-Christmas scene ('main') and secretly commits sneaky changes: nudge the rubber duck, turn one bauble gold,… | 5 | none | L |
| C28 | Memory Leak | The TV flashes a Christmas pixel picture for six seconds while the whole room stares at it. Only then does each phone reveal which 8x8 piece you… | 6 | none | M |
| C29 | Needs More Context | Everyone gets a canvas with a hole in the middle and uses stamps to build whatever the hole is part of: a window, a monitor, a snow globe, a… | 5 | light | M |
| C30 | Pour Request (the glögi pipeline) | A glögi bucket brigade. Every phone is a bowl of mulled wine and each team is a pipeline of elves. You tip your phone to pour into the next elf's… | 6 | none | L |
| C31 | Joulurauha (Christmas Peace) | Turku declares Christmas Peace every Christmas Eve; this round declares it in the office. The Peacekeepers hold their phones flat on an open palm… | 5 | none | M |
| C32 | Race Condition (load the sleigh together) | The old improv warm-up 'count to twenty as a group', recast as a distributed-systems bug. The room has to load N presents onto Santa's sleigh in… | 3 | none | S |
| C33 | Code Freeze (the grand finale) | A three-act finale to replace today's single 'The real Santa is…' scoreboard. - Act 1, the Elf Awards: every player gets a spotlight and an award… | 5.5 | none | L |
