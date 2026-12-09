# Santa's Party Pack: all review findings

60 findings, merged from 95 reports by 7 reviewers. A second agent confirmed every one by reading the code. Where a third agent re-checked an important one, both severities are shown (second/third). Severity is for this party: high means it visibly breaks the party; medium means it's noticed and annoying; low means an edge case.

## F01 [high] A phone that is offline when a question goes out is shut out of it, and in Chimney whispers out of the whole round
`public/tv.js:280`, found by logic, sim

Confirmed as described. A player whose socket is down (the TV has received 'leave') at the moment ask() runs is left out of that question:
- api.players is active() (tv.js:280/136), and ask() creates views only for the list it is given (157-165).
- receive() drops answers from anyone without a view (177-178).
- On reconnect, the join and hello handlers (109/119) re-send the stale p.view, twice. Reloading the phone does not help.
- Chimney whispers takes `order` once (games.js:154) and reuses it for every step (180). Anyone offline at that moment, or joining later, gets only the final vote.
- Secret Santa does the same: `players` is taken at games.js:276 and reused for all grant questions (284).
- Votes right after the catwalk (4.5 s x n) or the chain replay (~200 s at 16) miss iPhone users whose phones locked. The wake lock (phone.js:278-280) is requested once and released by any lock or app switch, so after a player's first lock, iOS auto-lock alone causes this. Android usually keeps the socket through a short screen-off, so mostly iPhones are affected.

Corrections:
1. In 'Play the whole pack' the order is sweater, chain, wishes, letters. The round after Chimney whispers is Secret Santa, not Ugly sweater. Missing the knit question mostly happens at the start of the pack.
2. At the start of the pack, the most common path is a phone that locked in the lobby. tv.js:114 deletes that player, so they come back as a new player: 'Game in progress / You join at the next question.', then 'Sit this one out'. The proposed main fix (leftAt plus a 120 s grace in api.players) covers neither this nor brand-new late joiners. I verified this on a patched copy: it fixes mid-game drops (the returning player gets the knit with the time left, and gets the vote), but the lobby-drop player still got only the vote. Covering it needs the optional 'offer the pending question on join' part, plus keeping lobby leavers for a short while, with Chimney's makeView returning null for unknown pids. Chimney late joiners should not be told 'You join at the next question'.
3. Even with the fix, a returning player only gets a question that is still open. checkDone counts offline players as done, so if everyone else has already answered, the question closes without them.

**Scenario:** 16 people, about half on iPhones. During the 3-minute Chimney whispers replay several people lock their phones and pocket them. The vote opens as the replay ends, while their sockets are down. They unlock 3 s later and see 'Got it / Look at the TV' while the TV asks 'Which chain was the funniest?'. The same thing happens at the next round: the TV says 'On your phone: Knit the ugliest Christmas sweater you can' while their phone says 'Ugly sweater / Look at the TV' for the whole 90 s. Then they get 'Sit this one out' for the slogan.

**Fix:** Keep recently dropped players in the round. checkDone already skips them while they are offline, and setView already stores their view, so a returning player finds the question waiting (tv.js:109).
- In the 'leave' handler set `p.leftAt = Date.now()`.
- In runPack's api use `players: () => [...players.values()].filter((p) => p.online || Date.now() - (p.leftAt || 0) < 120000)`.

I checked this on a scratch copy in the harness. The returning player gets the drawing question with the time left and knits. In Chimney whispers they get every step. Full packs at 3/8/12/16 players run with no errors.

Optionally, also offer a pending question to anyone who reconnects without a view: store makeView and endAt on the job and call it from the 'join' handler. In that case Chimney's makeView must return null for pids it doesn't know, because jobs.get(p.pid) is undefined for them and would throw.

## F02 [medium] A short disconnect by the last player still answering ends the question for everyone; any reconnect wipes work in progress
`public/tv.js:115`, found by logic, sim

The claim is real, and the trigger is a little broader than stated.

**1. Question closes early.**
- checkDone (tv.js:196) counts an offline player as done. It runs on 'leave' (tv.js:115) and after every answer (tv.js:192).
- So a question closes as soon as every expected player has either answered or is offline. The player who dropped does not have to be the last one still answering. It is enough that they are still offline, for example away in another app for a few seconds, when the last connected player answers.
- finish() (tv.js:152-154) sets their view to 'Time is up' and resolves 0.7 s later. The next ask then uses api.players(), which only includes online players, so if they are still offline they are left out of the next step as well. In Letters that step is the vote. In Ugly sweater they have no sweater, so they get no slogan to write.
- When they reconnect, both 'join' and 'hello' send them 'Time is up'.
- Reproduced:
  - Sweater: 7 of 8 had submitted, the 8th dropped with about 87 s left, and the slogan step started 0.72 s later. The catwalk showed 'Sweater 1 of 7'.
  - Letters: the last writer dropped with about 55 s left. The vote started 0.72 s later without them, and their phone showed 'Time is up'.

**2. Reconnect wipes work.**
- Any reconnect during a text or drawing question gets the stored view twice: once from 'join' (tv.js:109) and once from 'hello' (tv.js:119). That is two identical views with the same id, with `left` set to the time remaining.
- phone.js:98-101 calls render() every time. render() builds a new empty textarea or a blank drawing, so half-written text or a half-finished drawing is lost. The question stays open with less time left.
- Reproduced with the real phone.js: the text box value went from the typed half-sentence to "".
- This also happens when the server never noticed the drop (half-open socket). In that case attach() replaces the old socket, no 'leave' is sent, and only the wipe happens.
- For choice views the re-render loses nothing. An early close can still cost that player their vote.

**Precondition:** the phone's socket must actually close. That is typical for iPhone Safari on an app switch or screen lock, and for Wi-Fi roaming. Android Chrome usually keeps the socket during a short app switch.

**Proposed fix:** the grace period addresses part 1 and the phone-side same-id guard addresses part 2. Both are needed.

**Scenario:** The last person still writing their letter switches apps for a few seconds: a Finnish guest checking an English word in a translator, or someone answering a message. Their socket drops, everyone else is done, so the TV ends the letter question at once and starts the vote. They come back to 'Time is up' with half of the 60 s unused and their ending gone. If they were not last, they come back to a blank canvas or text box with less time.

**Fix:** Give a dropped player a grace period before they count as done:
- In 'leave', set `p.leftAt = Date.now()`.
- Replace the immediate check with `const job = pending; setTimeout(() => checkDone(job), 8000);`.
- In checkDone use `job.answers.has(p.pid) || (!p.online && Date.now() - p.leftAt >= 8000)`.

I checked this in the harness on a scratch copy: the blip no longer closes the question, and the phone gets its drawing view back with the time left.

On the phone, keep the current view when a view with the same id arrives, so a reconnect does not wipe the canvas or textarea. In phone.js onMessage: `if (current && m.view.id && m.view.id === current.id) return;` before render, and set `current = m.view` when rendering.

## F03 [medium] In the lobby a dropped phone is deleted, so the organiser loses host to whoever joined second, and colours collide
`public/tv.js:114`, found by design, logic, network, sim

The claim is accurate.

What happens: in the lobby, any phone 'leave' the relay sees deletes the player (tv.js:114). Triggers include:
- a page reload;
- iOS Safari closing the socket about 10 s after a lock or app switch;
- the 'Change room code' button.

A silent drop that the reconnect replaces first does not trigger it.

On return, the player is appended at the end of the Map. vip() (tv.js:137) is the first online non-bot in that order, so the host role moves for good to the next-oldest connected phone. That phone gets "You're the host" with 'Play the whole pack' and the single-round buttons. The organiser's phone shows "You're in / <name> starts the game", and their 'start' is ignored (tv.js:121). The only other way to start is Space on the TV keyboard, which starts the whole pack.

Colour: COLORS[players.size % 16] (tv.js:103) means that after any lobby deletion, the next join, whether a rejoin or a brand-new guest, usually reuses a colour still in use. I reproduced the claim's case: the returning p0 gets p5's colour. This only confuses people in the #who row, where baubles are shown without names. tv.js:300 prunes offline players the same way after the pack ends.

Merged mid-question report: also confirmed. If the last player still answering drops, tv.js:115 ends the question at once (57 ms in the harness), and the player returns to "Time is up".

The proposed fix, `if (phase === 'lobby') refreshLobby();`, works in the harness: host stays p0 and colours stay unique. One residual: while the organiser is offline, vip() still falls to the next online phone, so that phone briefly shows the host view and can start. To close that window, keep a sticky hostPid and reassign it only after about 60 s offline, or add a confirm step to 'Play the whole pack'.

Also prune long-offline players when runPack starts. Otherwise players who left in the lobby stay in the Map and can appear on the scoreboard with 0 points.

**Scenario:** The organiser joins first, then spends a few minutes getting 15 people to scan the QR code, with their own phone locked in a pocket. iOS drops the socket. When they unlock, a sales guest's phone says "You're the host" with 'Play the whole pack' and the single-round buttons. The organiser has to find that guest, or the guest taps a single round before everyone is in.

**Fix:** Don't delete on a lobby leave: `if (phase === 'lobby') refreshLobby();`. active(), vip() and refreshLobby already ignore offline players.

The original host keeps their Map position, so they are host again when they return, and colours stay unique. If wanted, prune players who have been offline for several minutes when runPack starts. I checked this in the harness: host stays p0 and no colours are duplicated.

## F04 [medium] The TV invites anyone at the laptop to add bots that play the real game and can't be removed
`public/tv.js:308`, found by logic, sim

The TV always shows "B: add a test player Space: start" (tv.js:305). It sits in the top-right corner (theme.css:294, z-index 2) in every phase, all party long, and HTML collapses the extra spaces.

Pressing B on the TV keyboard in the lobby, including between packs (phase returns to 'lobby' at tv.js:299), adds a bot named Rudolph, Blitzen, Mrs Claus and so on.
- The bot is always online. The cleanup at tv.js:300 only removes offline players, so the bot stays through every later pack.
- It is in every api.players() question. It counts in "N in the room" on the TV and on the host's phone.
- It answers every ask: canned lines (duplicates such as two "Socks. Again." cards can appear), random doodles drawn whatever the prompt, and random votes on every ballot it gets.
- Chimney whispers: a chain that passes through a bot gets a random doodle or an unrelated scene line, so the chain breaks.
- Secret Santa from hell keeps only 8 wishes, so bot wishes take human slots.
- Bots score and can top the final board. The TV then says "The real Santa is Rudolph". In simulation this happened in about 37% of packs if humans voted at random, and 0% if humans never voted for canned lines.

Nothing on the TV keyboard or the host's phone removes a bot. Only reloading the TV page clears them. That reload is a clean fix: sessionStorage keeps the room code and the relay re-announces every connected phone, so nobody has to re-join. But the host can't do it from the phone, and people may not know F5 is safe.

Space in the lobby calls runPack() with no ids (tv.js:313-315). That starts all four games at once, ignores the host's choice and doesn't wait for people still joining; late joiners get in at the next question (tv.js:109). Nothing stops a running pack except a reload.

This is a documented test feature (README), but at the party it is ungated and advertised on the big screen.

Fix: show the hint and enable B and Space only with an explicit flag such as ?test. Don't key it on localhost, because the README runs the party from http://localhost:3030. Optionally add a key that removes bots in test mode.

**Scenario:** Between packs someone passes the laptop, reads the hint on the big screen and presses B six times for a laugh. Six reindeer join. In Letters to Santa their 'Socks. Again.' endings pick up random votes, their random votes swing every wish vote, and the host doesn't know that F5 on the TV is the only way to get rid of them.

**Fix:** Turn the test keys and the hint on only in an explicit test mode, for example:
- `const TEST = new URLSearchParams(location.search).has('test');`
- `if (!TEST) return;` at the top of the keydown handler
- `$('#keys').textContent = TEST ? 'B: add a test player   Space: start' : '';`

Don't key this on localhost: the README tells people to run the party from http://localhost:3030. Add an X key that deletes bots in test mode, and update the README.

## F05 [medium] With 9-16 players, up to half the room writes a wish that is silently thrown away
`public/games.js:273`, found by design, logic, sim

The claim is accurate. A few details need correcting or qualifying.

- **What happens:** games.js:263-265 asks every online player for a wish (50 s), after the TV says "Keep it short. The others get to grant it." (line 262; the claim cites 263). Line 266 shuffles the wishes and line 273 keeps 8 at random. Players never see any mention of the cap; it appears only in a code comment at line 272.
- **Who is affected:** at 9, 12 and 16 players, 1, 4 and 8 wishes vanish (11%, 33% and 50% of the room). The reveal loop at line 294 only goes through the kept 8. People whose wishes were cut still grant 2 of the kept wishes and still score, so it isn't a points problem.
- **"Every game with 9-16 players":** this holds whenever more than 8 wishes are actually sent. With 9-10 players, someone who doesn't answer can shrink or remove the cut. The phone sends any typed text when the timer runs out, so engaged players nearly always count.

The merged design report's round-length numbers hold as worst-case bounds, where every question runs its full timer. Simulated round times are 537 s at 8 players (3 grant questions each), 486.5 s at 12 and 496 s at 16, plus a 3.5 s title card. That is a separate round-length concern. Also, the number of catches per wish is not fixed. `dealWishes` sometimes leaves 2 and 4 instead of 3 at 8 players. At 12 players it is mostly 3 and at 16 mostly 4, with a few spread by one either way.

On the proposed fix: choosing the 8 wishers up front stops wasted effort and keeps the promise. The cost is that the other 8 see "Sit this one out" for up to 50 s. If that matters, a cheaper fix keeps everyone wishing and puts a TV line right after collection naming whose wishes Santa picked, or briefly shows the cut wishes as a "Santa's reject pile".

**Scenario:** 14 players. A guest writes 'I wish my manager stopped booking meetings at 16:00', then watches eight other wishes get granted and never sees theirs. Neither do the five others whose wishes were cut.

**Fix:** Choose the wishers before asking, and drop the slice:
- `const chosen = new Set(api.shuffle(api.players()).slice(0, 8).map((p) => p.pid));`
- In the wish question, return null for anyone not in `chosen`.
- Say so on the TV, for example 'Santa picked 8 wishes: <names>. Everyone else grants them.'

If the pack is replayed, prefer people who didn't wish last time.

## F07 [medium] With 9-16 players the scoreboard never shows the bottom half, and phones never show a rank
`public/tv.js:266`, found by logic, sim

With 9-16 players, the bottom players never appear on any TV scoreboard, and no phone ever shows a rank.

What the code does:
- scoreboard() (tv.js:260-272) sorts all players by score and renders only list.slice(0, 8) in one 1100 px column (.board, theme.css:288). The sorted list includes disconnected players, so they can take top-8 slots, and ties at the cut are broken by join order.
- It is shown after each round except the last ('Scores so far', 6 s). That only happens when 2+ rounds are played; 'Play the whole pack' gives 3 interim boards.
- It is shown again at the end ('The real Santa is X', 10 s), then the TV returns to the lobby.
- Players ranked 9 to n never appear on any of these boards.

What the phones show:
- No rank anywhere.
- The bar shows `${score} pts` only when the score is nonzero; at 0 it is blank (phone.js:111).
- During 'Scores so far' the bar is stale. The last view sent before the board is the 'Got it' sent when the vote arrives, before api.score runs. The bar updates only when the next round's intro is sent.
- At the end the phone shows 'The end / You scored N.' (tv.js:297) with no position.

Live verification (16 players: 15 bots and 1 real phone): both the interim board and the final board listed 8 of 16. The phone that finished 16th saw only 'You scored 0.' with an empty bar.

The merged overflow report is real but misstated:
- Title 90 px + gap 30 px + 8 rows of 84 px with 7 gaps of 14 px = 890 px, in an 836 px scene content box.
- The board ends at y=964 of 1080: 54 px past the content box and 34 px into the #foot band, over the snow hills.
- Nothing is clipped and the last card stays readable, so this part is cosmetic, not a stage overflow.

Fix notes:
- A two-column grid of 8 rows still has 8 rows, so it does not remove the 54 px overflow. Rows must be about 77 px or less (for example a 52 px bauble instead of 60 px), or tighten the gaps or title.
- Send each phone its rank with ties shown, for example 'You came =9th of 16 with 300 points', on the final view.
- Re-send the player's score and rank when each scoreboard appears.

**Scenario:** 16 players. After every round half the room looks at the TV for their name and doesn't find it. At the end, eight people don't know whether they came 9th or 16th.

**Fix:** For more than 8 players, render the board as two columns of 8: make .board a grid with `grid-template-columns: repeat(var(--cols), 1fr)`, set `--cols:${list.length > 8 ? 2 : 1}`, and widen it to about 1700 px. At the least, send each phone its rank, for example `waitView('The end', `You came ${rank} of ${n} with ${p.score} points.`)`, and the same after each round.

## F11 [medium] Any re-sent view rebuilds the phone screen and wipes the drawing or text in progress
`public/phone.js:129`, found by deploy, frontend, network, sim

Confirmed by tracing the code and running the real tv.js, games.js, draw.js and phone.js against the relay. phone.js render() (129) rebuilds the screen on every 'view' message with no same-view check. drawView creates a new canvas and an empty `drawing` (188), and textView creates a new empty textarea (164). Nothing typed or drawn is kept outside the DOM.

During play, tv.js re-sends p.view on every relay 'join' (109) and on every phone 'hello' (119). After a phone reconnects, the TV hears leave, join, hello, and the phone rebuilds the same question twice; the drawing kept behind the 'Reconnecting' veil is then thrown away. When the TV socket reconnects, server.js 140-143 replays a join for every phone, so every phone still answering is reset at once. Tested: A's 3-stroke sweater became 0 strokes; after a TV reconnect all 3 players' strokes were gone, and two players' half-typed slogans were emptied. The countdown keeps running from the correct time left, and auto-submit only sends what was redrawn. The 'Waiting for the TV' veil appears only if the relay notices the TV socket close before it reconnects; it also shows the 'Change room code' button. That the iOS keyboard closes is inferred, not tested.

Also confirmed (merged note): if the dropped player is the last one still answering, tv.js:115 checkDone closes the question at once, and the player returns to 'Time is up' with the answer lost.

Likely trigger at the party: single iPhones dropping the socket after an app switch or screen lock mid-answer. A room-wide wipe needs the TV socket or the relay to drop: a Cloudflare or tunnel drop or a relay redeploy on Slopfest. In a local run the TV reaches the relay over localhost, so a laptop Wi-Fi blip does not cause it.

Fix as proposed: if a view arrives with the same id and kind as the one on screen, keep the DOM and only restart the countdown with the new `left`; save drafts in sessionStorage by view.id. Also add a short grace period before checkDone treats a dropped player as done.

**Scenario:** 75 s into the 90 s Ugly sweater round, the TV laptop's Wi-Fi drops for a second, or cloudflared reconnects its tunnel. Every phone flashes 'Waiting for the TV', then all 16 half-knitted sweaters disappear and players have 15 s to start again. Most auto-submit nothing, so the showcase round collapses. On a smaller scale, anyone whose phone reconnects mid-question (an iOS app switch to answer a message, a Wi-Fi roam) loses their half-written catch or drawing.

**Fix:** In phone.js, remember {id, kind} of the view on screen. When a 'view' arrives with the same id and kind, keep the DOM and only clear and restart countdown() with the new `left`. Also save drafts by view.id in sessionStorage (text on 'input'; JSON of drawing on pointerup, undo and wool change) and restore them in textView/drawView, so a pull-to-refresh or an iOS tab discard keeps the work too. Optionally, skip the second re-send in tv.js (the 'hello' at :119 when the join at :109 has just sent the same view).

## F12 [medium] The TV page takes no screen wake lock, so the TV computer sleeps mid-pack and the room stalls
`public/tv.js:320`, found by deploy, network

Real gap. Nothing on the TV page keeps the display awake:
- tv.js, index.html and games.js have no navigator.wakeLock, no media and no fullscreen request.
- Only phone.js:277-280 takes a wake lock, and only for phones.
- The TV computer gets no keyboard or mouse input during play. The host starts the pack from a phone, and tv.js:306-317 ignores keys outside the lobby.
- Measured on this Mac: with the TV page visible and running its 4 CSS animations, PreventUserIdleDisplaySleep stays at 0.

The pack lasts about 15-25 minutes plus the lobby. On default settings the TV therefore goes dark mid-pack:
- macOS laptop: display off after about 10 minutes on power (2 on battery), usually followed by system sleep.
- Windows laptop: typically 5-10 minutes plugged in.
Someone then has to walk over, wake the laptop, and type the password if the lock has already started. This user's Mac is set to 60 minutes for display sleep and the screen saver, and locks 5 minutes after the display goes off. If it drives the TV, the blackout only happens when the page sits untouched for about an hour, for example a lobby opened early.

What happens after the blackout is overstated in the claim:
- LAN mode: the relay sleeps with the laptop, so phones get no 'TV off' message. They keep showing the stale view, then 'Reconnecting' once their sockets fail.
- Slopfest mode: the relay pings every 20 s but ignores pongs (server.js:123, 182-188). It notices a dead TV only when TCP or a proxy gives up. Until then phones see no change and their answers are forwarded into the dead socket. 'Waiting for the TV / No game is open with the code…' and its 'Change room code' button appear only after the relay notices.
- Lost answers and overdue timers all firing at once on wake depend on the platform; Chrome on macOS may not count sleep time.
- If only the display sleeps, the game keeps running unseen, and its timers may be throttled while the page counts as hidden.

Fix:
- At startup, call navigator.wakeLock.request('screen') and catch any rejection.
- Request it again when the page becomes visible again (visibilitychange) and on the first click or keydown.
- This works on https and http://localhost, not on http://<LAN IP>.
- Keep the README fallback: turn off display sleep, or run `caffeinate -d`.

**Scenario:** About 10 minutes into the pack, in the middle of Chimney whispers, the big screen goes black. Someone has to walk to the laptop, wake it, and type the laptop password on the 2 m screen in front of everyone. The answers for that step are lost and the chain continues with gaps.

**Fix:** At startup, request `await navigator.wakeLock.request('screen')` and keep the sentinel. Request it again on every `visibilitychange` back to visible and on the first keydown or click, in case the browser wants a gesture. It works on https (Slopfest) and on http://localhost (LAN mode). Add a README step: turn off display sleep on the TV computer before the party (macOS: `caffeinate -d`; Windows: Power settings).

## F14 [medium] Two clients for the same slot evict each other every second forever (duplicated TV tab, phone open in two tabs), and anyone with the code can take the TV role
`server/server.js:138`, found by network, sim

Confirmed. attach() evicts the current TV (server.js:138) or the phone with the same pid (server.js:146) using close(): an empty close frame (clients see 1005), then the socket is destroyed. The evicted conn's detach() does nothing, so no leave or 'tv off' message goes out. tv.js:93 reconnects 1 s after any close. phone.js:84-88 does the same while `joined` is true. Neither looks at the close code. Two live clients for one slot therefore take turns evicting each other about once a second, forever.

Probe on port 4113, 10 s each:
- Two TV sockets: 10 evictions. The phone got 12 tv messages and its view flipped 10 times between the game's draw view and the duplicate's lobby.
- Two same-pid phone tabs: 10 evictions. The TV got 11 joins and 11 hellos.

Every TV re-attach replays joins. The game TV then re-sends each phone's current view (tv.js:109), which wipes drawings and text in progress for everyone. In the lobby, each phone re-join runs refreshLobby: the TV crowd replays its pop animation and every phone's view is re-sent each second.

Triggers:
- Duplicate Tab copies sessionStorage, so the copy gets the same room. Rare, but it breaks every phone.
- Two tabs in one browser share the localStorage pid, for example after scanning the QR code twice. This is the most plausible trigger. The duel keeps going only where the background tab keeps running JS (desktop, likely Android Chrome). iOS Safari suspends background tabs, so there it is a brief tussle and then one reconnect per tab switch. The affected player flickers 'Reconnecting', cannot finish draw or text answers, and rounds wait for the full 45-90 s timer.

role=tv takeover is confirmed. Any client with the room code receives every pid and name, can push arbitrary text (rendered as plain text) to all phones, and gets the answers sent while it holds the slot (not all answers). A single manual connection lasts about 1 s, but the real TV's re-attach then wipes everyone's work in progress. A reconnect loop keeps the room flickering. The leaked pids also let it impersonate or kick any player.

The single-tab onclose race is real in the code but needs Join tapped within about one network round trip of 'Change room code', so it is unlikely.

Note on the fix: a TV key kept in sessionStorage would be copied by Duplicate Tab too. The key stops outsiders. What ends the duel is a 4000 'replaced' close code with no reconnect, plus ignoring onclose from sockets that are no longer current.

**Scenario:** The host duplicates the TV tab to keep a 'presenter copy' on the laptop screen. From then on every phone flips each second between the copy's lobby and the running game, no drawing survives, and the host cannot see why. Or a curious developer connects as role=tv 'to see what happens' and the room flickers between their messages and the game.

**Fix:** Close replaced connections with a reason, e.g. close(conn, 4000, 'replaced'), with the 2-byte code in the close payload. In tv.js and phone.js onclose, if e.code === 4000, do not reconnect; show 'This game is open in another tab' with a 'Use this tab' button.

Ignore close events from sockets that are no longer current: `const sock = new WebSocket(...); ws = sock; sock.onclose = () => { if (sock !== ws) return; ... }`.

For the TV role: the TV page generates a random key, stores it next to the room code and sends it as &key=. The relay binds the room to the first TV's key and refuses role=tv with a different key (close 4001).

## F15 [medium] One malformed request or message crashes the relay for every room
`server/server.js:32`, found by abuse, deploy, network

Any uncaught exception ends the relay process and every room with it. server.js has no try/catch around the HTTP request handler, the upgrade handler or route()/send(), and no uncaughtException handler. Reproduced on Node 22.16 against the unmodified server.js; each case exits with code 1.

LAN/local runs only. Slopfest forwards only the exact path /ws.
- GET /%, GET /ws%zz and GET /%c0%ae%c0%ae/...: URIError from decodeURIComponent (line 32).
- GET /%00: ERR_INVALID_ARG_VALUE thrown synchronously by fs.readFile (line 44).
- GET //: TypeError Invalid URL (line 31).
- An upgrade request to // or http://[: TypeError Invalid URL (line 54). An upgrade to /ws% does not crash.

Also reachable on Slopfest, by any signed-in player from DevTools on the game page:
- A role=tv socket sends {"to":"*"}, or {"to":"<existing pid>"}, with no d. This calls send(p, undefined), and Buffer.from(undefined) throws ERR_INVALID_ARG_TYPE (lines 175/177 to 91). It needs at least one phone in that room, but the attacker can open their own phone and TV sockets in a made-up room, so the party's room code is not needed.
- A phone socket sends about 8,000 or more levels of nested arrays (about 16 KB, well under the 512 KB cap) while a TV socket is in its room. JSON.parse accepts it, then JSON.stringify at line 91 throws RangeError.

Correction to the scenario: only the phones show 'Reconnecting / Hold on.' The TV shows nothing (tv.js:93 reconnects silently) and keeps running its timers. While the relay is down, questions time out without answers and a round can be skipped (fewer than 2 entries).

In LAN mode nothing restarts node. After a manual restart, everyone reconnects within about 1 s and scores survive, because the TV holds the state. In-progress drawings and text are wiped when the TV re-sends the views.

On Slopfest, the design restarts the server on the next request. All sockets drop and in-progress work is wiped. Per the design, three quick failed starts would lock the server paths for a minute. The platform's actual implementation of this could not be checked.

Fix as proposed: try/catch with a 400 response or socket.destroy() in both handlers, guard msg.d === undefined (or make send() return when JSON.stringify returns undefined), wrap route() in try/catch, and add an uncaughtException logger as a last resort. A restart loop for LAN runs is also worth adding.

**Scenario:** A developer pokes at the hand-rolled server from their laptop or the console and kills it mid-round. Every phone and the TV show 'Reconnecting' until someone finds the terminal. If the platform restarts the process, everyone reconnects but loses what they were drawing (first finding).

**Fix:** Wrap the request and upgrade handler bodies in try/catch (reply 400, or socket.destroy()). In route(), ignore TV messages where msg.d === undefined, or make send() return when JSON.stringify gives undefined. Add process.on('uncaughtException', (e) => console.error(e)) as a last resort so one bad message cannot end the party. For LAN mode, document running it in a loop: `while true; do node server/server.js; sleep 1; done`.

## F16 [medium] Gone phones stay 'online' for 20-40 s or much longer (no pong check, FIN ignored, leave lost while the TV is away), so questions wait the full timer for nobody
`server/server.js:182`, found by network

The core claim is confirmed, with some corrections.

What happens now:
- server.js ignores pongs (line 123) and has no 'end' handler (lines 75-77), and upgraded sockets stay half-open after a FIN.
- A phone is detached at once only on a close frame or an RST.
- After a FIN, it is detached only when a later write fails: 36.5 s in the raw probe and 24.1 s end to end, so up to about 40 s depending on where the 20 s ping cycle is.
- A half-closed peer that keeps ACKing is never detached. Neither is a suspended process whose kernel still ACKs the pings, which is how a locked phone with its browser frozen can behave.
- If the phone's network path silently disappears (it leaves the office Wi-Fi in LAN mode), it stays attached until the TV computer's TCP retransmissions give up, which takes minutes.

Effect in tv.js (real code in a Node vm harness):
- Letters round, 3 phones, two answer at once, the third disappears.
- Close frame: the question ended 0.7 s after the other two answered.
- FIN and gone: it took 24 s longer.
- Frozen phone: the full 60 s question and the full 40 s vote, and the phone was still 'online' afterwards.

Lost leave:
- detach() sends 'leave' to room.tv, which is null while the TV is away (server.js line 164). TV attach replays only joins (lines 140-143), and tv.js keeps its online flags across reconnects.
- Reproduced: the host left during a TV blip. Afterwards tv.js still listed them as online and as vip(), the TV said 'Gus starts the game', and the start buttons went to no phone. Space on the TV keyboard still starts the pack.

Corrections:
- The 'TV blip' scenario is overstated. Only players who disconnect during the TV's reconnect window (about 1-2 s), or whose dead connections the server had not yet noticed when it restarts, become permanent ghosts. People whose leave was already delivered are fine.
- In LAN mode the TV connects over localhost, so its socket essentially only drops on a server restart.
- The cost has a ceiling: a ghost makes each question it is expected in run its full timer (30-90 s). It never stalls the game.

Fix:
- The proposed changes all help: track last-seen on every frame including pongs, drop connections silent for about 45 s, close on 'end', and send a roster when a TV attaches.
- A pong timeout may miss a locked phone whose browser network stack still answers pings (likely on some Android Chrome). An app-level heartbeat from phone.js, or an 'away' message on visibilitychange, would cover that case.

**Scenario:** Two people step outside for a smoke with their phones locked in their pockets. For the next several questions the TV sits with 14 of 16 baubles lit while the timer bar crawls to the end each time, and the evening drags by minutes. After a TV blip, the colleagues who had already gone home still count as players for the rest of the pack.

**Fix:** In read(), set conn.seen = Date.now() for every frame, pongs included. In the ping loop, destroy connections not seen for about 45 s. Add socket.on('end', () => close(conn)). After replaying joins in attach() for a TV, send {t:'roster', pids:[...room.phones.keys()]}; tv.js then marks every non-bot player not in the list offline and calls checkDone(pending).

## F17 [medium (re-check: low)] Reloading or reopening the TV page mid-game throws away the whole pack
`public/tv.js:45`, found by network

The claim is accurate, with small refinements.

The TV saves only the room code, in sessionStorage (tv.js:36-43). Players, colours, scores, the phase and the round in play are in memory only (tv.js:45-50), and there is no beforeunload prompt.

On a reload (Cmd+R) in the same tab:
- The code survives.
- The relay replays a join for each connected phone (server.js:137-143). The fresh TV is in phase 'lobby', so every phone gets the lobby view and any answer or drawing in progress is lost.
- Every score is 0.
- Colours are recomputed in the relay's phone order. They change for anyone whose position changed, and one phone reconnecting (for example after a screen lock) shifts everyone after it.
- The host becomes the first phone in the relay's list, not necessarily the previous host.
- The pack cannot be resumed. "Play the whole pack" restarts from round 1, and every runPack call, including single rounds, zeroes the scores, so the pack-wide "The real Santa is ..." is lost.

Opening the address in a new tab gives fresh sessionStorage and therefore a new code. Every phone stays on "Waiting for the TV / No game is open with the code OLD right now" and must tap "Change room code" and type the new code, or rescan the QR.

Caveat: reopening the closed tab (Cmd+Shift+T) or restoring after a browser crash normally restores sessionStorage. The code then survives, but the outcome is the same as a reload: everyone is back in the lobby and every score is 0.

This was reproduced against the real relay and tv.js. The host moved from Aino to Bertta, scores went from 100/200/300/200 to all 0, and a new tab produced code HXSP with 0 players while the phones received tv off.

**Scenario:** 20 minutes in, the host presses Cmd+R because the TV looks stuck (for example, it is waiting out a ghost's timer), or Chrome crashes. The leaderboard is gone and the final 'The real Santa is ...' can no longer be decided.

**Fix:** After each scoring step and scoreboard, persist {non-bot players with pid, name, colour and score; finished game ids; selected ids} to sessionStorage. On load, restore those players as offline (the joins bring them back online) and offer 'Continue the pack' in the host's lobby view. Put the code in the TV URL (history.replaceState(null, '', '?room=' + ROOM), and read ?room= first) so reopening the same address keeps the room.

## F19 [medium (re-check: low)] Anyone with the room code can take over as the TV, get every pid, push fake screens to all phones and impersonate players
`server/server.js:138`, found by abuse

Real. The relay accepts role=tv from the query string with no secret (server.js:66). A new TV always closes and replaces the current one (137-139) and immediately gets a 'join' with every phone's pid and name (141).

Anyone with the room code (every guest) can open one WebSocket to /ws?role=tv&room=CODE and:
1. Learn every pid.
2. Broadcast any view or {t:'tv',on:false} to all phones. This is text-only, with no XSS. A 50,000-option choice view (200 KB, under the 512 KB cap) is delivered and causes lag, not a lasting freeze.
3. Cut off the real TV. tv.js:93 reconnects 1 s later and re-sends every phone's current view (tv.js:109; once per join in the lobby). phone.js:98-101 rebuilds the screen each time, wiping drawings and text in progress. So even a single poke wipes everyone's work once.

Measured against the real relay with 12 phones over 10 s:
- An attacker that reconnects on close held the slot about 99.5% of the time locally. Phones re-rendered 9-10 times, and 0 of about 90 answers reached the real TV.
- The scenario's exact setInterval(...,500) one-liner is weaker than described. The real TV holds about 35% of the time, phones re-render every ~1.5 s, and about a third of vote taps get through. Drawings and text are still wiped every 1.5 s, so draw and text rounds effectively cannot be answered.
- Connecting as a phone with a leaked pid kicks that phone (server.js:145-146). The TV renames the player (tv.js:107) and credits the intruder's answers and votes to that pid. 'start' is credited only if that player is the host (vip). The victim's phone reconnects after 1 s and kicks the intruder back, so this ping-pongs unless the intruder loops. On Slopfest the platform supplies the name, so the rename would show the intruder's real name. Arbitrary names only work in a local run.
- A duplicated TV tab, whose sessionStorage is copied, shares the code. The two TVs kick each other about every second, indefinitely, and phones get views from two different game states.

The host has no kick and no way to change the code except a new tab, which loses the scores.

**Scenario:** During 'Ugly sweater', someone pastes setInterval(() => new WebSocket(location.origin.replace('http','ws')+'/ws?role=tv&room=ABCD'), 500) into the phone page console. For the rest of the night every phone's drawing resets about once a second and almost no answers reach the TV. The host's only way out is a new TV tab with a new code and getting 16 people to rejoin, after which the prankster can do it again.

**Fix:** Add a TV secret.
- tv.js: generate KEY with crypto.getRandomValues, keep it in sessionStorage next to 'room', and connect with &key=${KEY}.
- server.js attach(): for role tv, if (!conn.key || (room.key && room.key !== conn.key)) { close(conn, 4003); return; } room.key = conn.key;. Close a replaced TV with code 4001; close() needs to write the 2-byte status code.
- tv.js onclose: on 4001, show 'This room is open in another tab' and stop reconnecting. On 4003, pick a new room code.
- Defense in depth: send the TV an opaque id (for example sha256(pid).slice(0,16)) instead of the pid, and route 'to' by that id, so even the TV never holds a phone's credential.
- Phone: if a view arrives with the same id as the one on screen, only update the countdown. That stops TV reconnects from wiping work.

## F20 [medium] No player cap and no kick: one console loop floods the room with fake players that cannot be removed
`public/tv.js:104`, found by abuse, sim

Core claim confirmed, with a few corrections.

Neither the relay (server.js attach, lines 144-149) nor the TV (tv.js join handler, lines 100-105) limits how many phones join. slopfest.json's max of 16 isn't enforced in this repo, and there's no way to kick anyone. A socket with the room code and a new pid becomes a player. It leaves only when its socket closes: in the lobby it is deleted, in play it is marked offline.

Measured on the real TV page (1920x1080) and the real relay:
- **Lobby flood.** 120 sockets from a console loop joined in about 130 ms. The TV showed '123 in the room'. The .crowd grid was 5,588 px tall and 16 names were fully visible.
- **Correction: who disappears.** Players who joined before the flood stay at the top and remain visible. Anyone who joins or reconnects after it lands at the bottom, about y=5,700, off screen. A sleeping phone counts: it is deleted on leave and re-added at the end.
- **Host's phone.** It received 120 new lobby views, so its Start button was rebuilt 120 times. This lasts only as long as the joins keep arriving.
- **Reloading the TV doesn't help.** It keeps the sessionStorage room code, and server.js lines 140-143 replay a join for every connected socket, so all fakes return.
- **What actually clears them:**
  - a new tab with a new code (every real phone keeps reconnecting to the old code and must enter the new one)
  - the prankster closing their tab, while still in the lobby
  - restarting the relay and also reloading the TV
- **Starting anyway, 8 real players + 60 fakes:** the pack took 23.9 virtual minutes, against 6.9 with no fakes.
  - Every ask that includes the fakes runs its full timer: 30-90 s depending on the ask. The exception is the slogan ask, because fakes have no sweater.
  - Chimney whispers makes one chain per seat: 68 chains, 60 of them Santa-only. It also drops from 5 steps to 3 because n > 10.
  - The chain replay took 443 s against 158 s, about 4.75 extra minutes. The Santa chains alone are at least 5.5 s each.
  - The chain vote shows 67 options on every phone.
  - In Secret Santa, each player grants 2 wishes, and those assignments are spread over all 68 seats. Some wishes get 0 or 1 real catches.
  - With realistic human answer times many asks would run their full timer anyway, so the realistic extra time is about 5-6 minutes, mostly the chain replay.
- **#who strip with 124 seats:** 6 rows. Only 46 baubles are visible and 78 are cut off below the stage. The timer bar is squeezed to 5 px.
- **Ballot stuffing works.** Scripted seats can answer. So can a second tab opened as phone.html?room=…&pid=2&name=X, with no devtools (phone.js lines 15 and 291-292). That pid joined mid-game, was added to the next vote, and helped give one entry 4 extra votes.
- **Over 16 players (the merged sim report):**
  - At 16 the rack fits: 8 columns of 190 px.
  - At 17-18 it has 9 columns, 1,870 px wide inside a 1,780 px box, and one sweater is clipped by 20 px.
  - Only at 19-20 does it have 10 columns: 2,080 px, with two sweaters completely off the 1,920 px stage and two clipped.

Unverifiable: whether the Slopfest proxy caps players or connections per account. On Slopfest, fakes would carry the prankster's slopfest_name.

**Scenario:** In the lobby, someone runs for (let i=0;i<60;i++) new WebSocket(location.origin.replace('http','ws')+'/ws?role=phone&room=ABCD&pid=x'+i+'&name=Santa'+i). The real names disappear off the TV. Once the host starts, every question waits out its full timer even though everyone has answered, and the chain replay adds about 6 minutes of 'Santa' lines. The host has no way to remove them.

**Fix:** - Join handler: when the pid is new and 16 human players are already online, send that phone waitView('The room is full', 'Sixteen elves are already playing') and return without adding it.
- server.js attach(): refuse phones beyond about 20 per room.
- On Slopfest: allow one seat per signed-in person, refusing a second live pid with the same slopfest_name, provided the platform's names are unique per account.
- For local runs: let the TV remove a player by clicking their bauble in the lobby, and ignore that pid for the session.
- Optionally, let mid-game joiners vote only from the next round on.

## F21 [medium] A 'hello' makes the TV re-send the whole current view; spamming it during a drawing step floods the TV's upload and stalls the room
`public/tv.js:119`, found by abuse

The core claim is real. Each hello makes the TV re-send that player's whole current view (tv.js:119, via setView and tell), with no throttle on the TV and no rate limit in the relay. phone.js's send and ws can be reached from the console. A loop like for(...) send({t:'hello'}) works from a laptop browser that joined through phone.html?room=CODE.

Corrections and limits:
1. The amplification only applies while the prankster's own unanswered view shows a drawing: the 50 s sweater slogan step and the 45 s Chimney whispers describe steps. Draw-step views are small, so "during a drawing step" in the title is loose.
2. The drawing belongs to another player, so the prankster does not choose its size. About 65 KB is the realistic maximum (16,000 coordinates after Draw.clean; about 95 KB in theory with stamps). A typical drawing is 10 to 25 KB. Since hellos cost the prankster almost nothing, they can make up for a smaller drawing by sending more of them.

Reproduced with the real tv.js, games.js and draw.js against the real relay:
- Localhost, 64.6 KB drawing, 3,000 hellos: the TV sent 194 MB, its bufferedAmount peaked at 193.6 MB, and other phones' "Got it" screens were up to 2.0 s late.
- TV upload limited to 100 Mbit/s: with the 64.6 KB drawing, every phone's next screen was about 16 s late. With a 16.4 KB drawing it was about 3.8 s. With 30,000 hellos and the 16.4 KB drawing, 492 MB queued and every phone was about 41 s late.

Answers still reach the TV, so the game carries on. But each late view starts its phone countdown from the remaining time the TV computed when it sent the view. A flood timed at the end of a step can therefore make the next step's views arrive late, and work the phone auto-sends near its deadline can reach the TV after the question has closed and be lost.

The tab crash at 2 GB was not verified in Chrome. In Node, the TV stand-in survived 490 MB queued, but an unbounded flood reached 3.7 GB queued and died of heap exhaustion. A big enough loop could plausibly kill the TV tab and lose all players and scores.

The proposed fix stands: throttle hello per player on the TV, and add a per-connection token bucket in the relay.

**Scenario:** During 'Write the slogan for this sweater', a developer types for (let i=0;i<3000;i++) send({t:'hello'}) into the phone page console. The TV stutters, and everyone else's next screen arrives late. With a bigger loop, the TV tab dies and the scores are gone.

**Fix:** At line 119, answer hello at most once every 2 s per player: if (Date.now() - (p.helloAt || 0) < 2000) return; p.helloAt = Date.now();. In server.js route(), add a per-phone token bucket (about 20 messages/s; drop the excess and close after sustained abuse).

## F25 [medium] On Slopfest every phone must pass the Access login, and guests without a company address cannot join at all
`README.md:37`, found by deploy, design

On Slopfest, Cloudflare Access sits in front of every *.slopfest.dev host. Live on 2026-12-06, https://<any>.slopfest.dev/phone.html?room=ABCD answers 302 to the slopfest.cloudflareaccess.com login with redirect_url=/phone.html?room=ABCD, so the room code survives the login. Only deploy.slopfest.dev bypasses Access. The app also answers 401 to a game request without an Access JWT (platform serve.ts:57-58), and design spec 12.3 says server paths such as /ws check the token first.

The live login page offers only 'Cloudflare' and 'Email -> Send login code' (one-time PIN). 'Cloudflare' is a Cloudflare-account login shown first, and it is a dead end for nearly every guest. There is no Google login. So every phone that has not signed in before must do an email-code round trip through its mail app. After that, phone.js:284-292 takes the name from /.slopfest/me and joins automatically.

The documented Players policy allows company-domain emails only (setup.md:51-55). Guests have no feature yet: they are a design non-goal (spec line 47), and the invite page in TASKS.md:13-14 and 32-34 is not built. The live policy itself is not visible from outside. A non-allowed guest is not refused outright: per Cloudflare's OTP docs, Access shows 'A code has been emailed to you' but sends nothing, so the guest waits for a code that never arrives.

Access Free allows 50 seats, and seats persist until removed (setup.md:70-71). Current headroom is unknown. README.md:37-44 and the TV join card (tv.js:212-220) never mention the login.

Realistic cost: a few extra lobby minutes plus a few stragglers; the 5-10 minute estimate is pessimistic. Non-company guests, or newcomers past the seat limit, are locked out without any explanation.

Fix: decide by the guest list; if guests cannot be added, run in local mode. On Slopfest, have everyone open the game's own address on their phone beforehand. Ask an admin to add guest emails to the Players policy and to check seat headroom. Add a TV join-card line such as 'Your phone will ask you to sign in: tap Email and use your work address'. State the requirement in the README.

**Scenario:** The host puts the QR up and 14 people scan it. Each one lands on a Cloudflare sign-in page, types a work email, waits for the PIN email and switches apps and back. Some have no work mail on their personal phone, and some PINs land in quarantine. The two partners from a client company are refused outright. If Slopfest already has about 45 seats in use, newcomers past 50 are refused too. Round one starts 5-10 minutes late, and some guests never get in.

**Fix:** Choose the mode from the guest list. If you use Slopfest: the day before, ask everyone to open slopfest.dev on their phone and sign in (the session lasts as long as configured; setup.md:53 suggests a week or a month). Ask a Slopfest admin to add each external guest's email to the Players policy and to check seat headroom on Zero Trust > Users (remove stale users or turn on seat expiration). When the page is served from slopfest.dev, add a line to the TV join card (tv.js:214-220): 'Sign in with your work email when your phone asks.' State the login requirement in this README section. If guests cannot be added, run the party in local mode.

## F26 [medium] No host controls during play: no pause, skip, end or hide-an-answer
`public/tv.js:121`, found by abuse, design, sim

**Confirmed: during play the host has no pause, skip, end or hide control.**
- On a phone, 'start' works only in the lobby (tv.js:121). Any other control message, such as 'pause', reaches the TV and is ignored.
- The TV keys work only in the lobby (tv.js:306-307).
- runPack (tv.js:274-302) awaits sleeps and asks that cannot be cancelled, and nothing can abort it.
- During play the host's phone gets no special view.
- No answer is filtered or can be hidden: receive() only trims text and caps its length.

**The only exit is reloading or closing the TV page.** Killing the relay does not stop it, because the TV reconnects every second and the loop carries on. A reload is a clean but lossy End:
- The room code persists in sessionStorage.
- The relay re-sends a join for every connected phone, so phones drop into a fresh lobby without rescanning.
- Scores, test players and the round in progress are lost.

**Partial workaround:** the host's lobby has a button for each round, so the host can pause between rounds by starting them one at a time. But every start resets all scores to 0 (tv.js:278), so there is no overall winner.

**Toast scenario, simulated with the real games.js:** at minute 12 of the pack the room is in Secret Santa. If the room stops answering then, the TV keeps going for about 4.4 min (12 players) to 6.5 min (16 players):
1. Each remaining wish takes about 42 s and is revealed with 0 votes.
2. Letters times out after 60 s and skips itself ("Santa needs at least two letters").
3. 'The real Santa is…' plays to nobody, then the TV returns to the lobby.

Scores freeze at the moment of the interruption. The game never stalls. If the interruption comes while wishes are being written, Secret Santa skips itself instead of looping.

**Moderation, one detail overstated:** a Letters ending is not on the TV for 48 s with the author's name.
- It is shown without a name for up to 40 s, less if everyone votes sooner.
- The name appears only during the 8 s reveal.

The rest holds:
- Secret Santa shows the wisher's name next to the wish throughout.
- Catches are shown without names while they are read and during the vote (at most 30 s), then with names for 6 s.
- Chimney whispers credits names during the replay itself (games.js:203).
- The sweater catwalk shows each sweater for 4.5 s at 600 px on the 1920x1080 stage.
- There is no content filter anywhere.

**Pacing:** the chain replay is 2.3-3.3 min of pure watching for 8-16 players, and nobody can skip it.

**Scenario:** Twelve minutes in, the CEO starts a toast. The TV keeps going: every phone shows 'Time is up', the eight-wish Secret Santa loop plays to an empty room, and the pack ends on 'The real Santa is…' with nobody watching. In another version, a crude Letters ending about a named colleague sits on the TV for 48 s with the author's name attached, in front of managers and partners.

**Fix:** Rank 4 (Skip and End about 1 h, Pause +30 min, Hide +1 h). Give the host's phone a small bar during play with Pause, Skip and End. In tv.js:
- Make api.sleep and ask() first `await gate`, a promise that resolves on Resume.
- Keep the resolver of the current sleep and the current job, so Skip can resolve the sleep or call job.finish() immediately.
- End sets a flag that runPack checks between rounds; when set, it jumps to the final scoreboard.
- To pause a running ask, clear job.timer and re-arm it with the remaining time on Resume. Phones keep counting down, and their existing auto-submit still delivers answers into the pending job.

For moderation, put 'Hide' toggles for the current answers on the host's phone before the Letters vote, the Secret Santa vote and the sweater catwalk.

## F27 [medium (re-check: low)] Chimney whispers at 11-16 players has one drawing and one guess per chain, so the telephone joke barely happens
`public/games.js:162`, found by design

games.js:162 (`steps = n <= 4 || n > 10 ? 3 : 5`) gives every chain at 11-16 players the shape text → drawing → text. That is one drawing and one sincere guess (the prompt asks "What is this? Describe it for the next elf."). Running the real round confirmed it for every chain at 11, 14 and 16 players. A chain whose drawer submits nothing ends as text → drawing, because the step-3 player draws instead of guessing.

So each chain has one misreading and no drift that builds up. Three things make literal readings likely:
- The blank canvas has the full stamp tray (phone.js:269).
- Several suggested scenes map straight to stamps (reindeer, snowman, coffee).
- Nothing stops a drawer from writing the words on the drawing.

Many end guesses will therefore paraphrase the start line, which also weakens the "funniest chain" vote. The claim overstates this ("barely happens", "laughs maybe twice"). The finger drawings plus one guess still give a draw-and-guess reveal per chain, and verbs and office or tech ideas cannot be stamped. Expect fewer, flatter reveals, not almost none.

All timing figures are exact (title card and scoreboard excluded):
- Replay is n × 12.5 s: 137.5 s at 11 players, 150 s at 12, 200 s at 16.
- The round takes 6.11 min worst / 4.75 typical at 12 players, and 6.95 / 5.58 at 16.
- At 8-10 players it takes 8.24-8.89 min worst, of which 156-195 s is replay.
- 11-16 is 6 of the 9 headcounts in the 8-16 brief.

The cut is deliberate (to keep the replay short), but the time is not needed. The whole pack at 12-16 players runs 15.0-16.3 min typical and 20.8-22.1 worst. At 8-10 players it runs 16.5-16.8 and 23.4-23.5. A 4th step (+75.7 s, about 8.2 min worst at 16 players) still fits the 15-30 min brief.

The proposed pacing works out: 12.5 s for a 4-link chain and 15 s for a 5-link chain. One catch: ending on a drawing makes every vote label "first → a drawing" (games.js:216) and loses the final-words punchline. The vote or its label has to change in the same fix.

**Scenario:** With 14 players: 'A reindeer fixing the printer' becomes a reindeer stamp next to a box, which becomes 'A reindeer and a printer'. This repeats 14 times over three minutes, and the room laughs maybe twice.

**Fix:** Rank 5 (about 30 min).
- Use 4 steps when n > 10 (write, draw, describe, draw, ending on a drawing) and 5 steps for 5-10 players.
- Keep the replay the same length by pacing links at 2.5 s per text and 3 s per drawing, plus a 1.5 s hold. A 4-link chain then takes 12.5 s, still 200 s at 16 players. This also cuts the 5-step replay from 19.5 s to 15 s per chain.
- At 16 players the chimney round goes from 6.9 to 8.2 min worst (+76 s), or +35 s if the end vote is replaced by reactions during the replay (see the next chimney finding).
- A 5-link strip fits on the TV: I measured 5 × 290 px spanning x = 70 to 1850.

With 4 steps, the vote label (games.js:216) reads 'first → a drawing' for every chain, so that vote fix becomes necessary.

## F28 [medium] The TV makes no sound at all: no cues, no fanfare, no music
`public/tv.js:74`, found by design

Confirmed: the TV and the phones are completely silent.
- No audio, speech or vibration code exists anywhere in public/, and there are no audio files.
- server.js:26 maps .mp3 and .ogg, but nothing uses them.
- Every cue is visual only: the 3.5 s round title card (tv.js:291), the linear timer bar (tv.js:74-80), the early finish (tv.js:195-197), the vote reveals and the final 'The real Santa is…' (tv.js:296).

The vote opening is easy to miss on the TV:
- In Secret Santa (games.js:310-319) and Letters (games.js:373-382), the only change is the timer bar and the bauble row appearing at the bottom. There is no 'vote now' text.
- Ugly sweater and Chimney whispers do show a vote question.
- The phone's vote view shows no countdown, because countdown() is only used for text and draw (phone.js:183, 274).

Corrections to the claim:
- Phones do change view at every transition, just without sound or vibration, so players holding their phones still get a cue.
- The Secret Santa example ('2.8 metres tall') is shown on the TV (games.js:282), not on the phone.
- 'Nobody notices' and 'half the room' overstate it. Because any one missed answer makes an ask run its full timeout, the realistic cost is slower pacing (up to 8 × 30 s votes in Secret Santa), fewer votes and flat reveals. Nothing stalls.

The fix stands: short cues synthesised with WebAudio, plus a one-time click on the TV page to unlock the AudioContext.

**Scenario:** During the eight-cycle Secret Santa loop, people drift into conversation. Nobody notices that a vote has opened, timers run out on half the room, and the reveal of the best catch plays to people's backs.

**Fix:** Rank 6 (about 1-1.5 h). Add 6-8 short cues synthesised with WebAudio, so no audio files are needed:
- a sting when each round starts (runPack);
- a soft tick for the last 5 s of each ask (startTimer);
- a chime when checkDone finishes early;
- a drum roll before each reveal and a fanfare on the winner;
- a jingle for 'The real Santa is…'.

Browsers block audio until the page gets a click or key press, and here the host starts from a phone, so add a 'Click to turn on sound' prompt in the TV lobby that resumes the AudioContext. Lengthen the title card to about 6 s. Skip continuous music, since the party will have its own; a quiet loop in the lobby at most.

## F29 [medium] Sweater reveal: in the bottom row the 'Knitted by…, slogan by…' credits fall onto the snow hill, white text on white
`public/games.js:101`, found by design

The claim is accurate. In the sweater reveal, the 19px "Knitted by X, slogan by Y" credits (games.js:113) are #f6f1e7, the snow colour (theme.css:270). The winner's gold styling only changes the slogan card.

When the 2-row rack is taller than #scene's roughly 836px content area, it runs past y=930. The cause is .center-col keeping min-height:auto (theme.css:237). The rack then extends into the empty #foot band, where the hills are. Hill b is #f6f1e7, the same colour as the text, with its top at y≈920 near x=1430. Hill a is #e6dfd0, about 1.15:1 against the text, with its top at y≈930 near x=450 (theme.css:205-207).

Reproduced at 1920x1080 with Fredoka loaded, through the real round with test players:
- 8 players, Finnish full names, short test slogans: the bottom row ends at y=967. The second credit line is fully on snow in 3 of 4 columns, and the winning credit in column 4 was mostly unreadable.
- 8 players, 46-48-character slogans: y=1025, every bottom credit fully on snow.
- 12 players with long slogans: y=963. 16 players with long slogans: y=967.

It does not happen when:
- 8 players use first names only with short slogans (ends at y=921).
- 10-16 players use short or medium slogans (ends at y=880-907).

So with 5-8 sweaters it is triggered by full names or slogans over about 25 characters. With 9-16 sweaters it takes one long slogan in a row.

About the proposed fix: the 260px size alone is not enough. In the 8-player long-slogan case the credits still end at y=974, on the snow. The dark pill or credit-in-card change, or fitting the rack to the available height, is what actually fixes it.

**Scenario:** The ugliest sweater wins from the bottom row. The room cheers and looks for who knitted it, but the names are white on the snow and nobody can read them.

**Fix:** Rank 7 (about 45 min).
- After the rack, spotlight the winner the way the catwalk works: the 600 px sweater with 'Knitted by X · slogan by Y' at about 46 px, for 4-5 s.
- On the rack, move the credit inside the slogan card (dark text on snow) or give it a dark pill background.
- Use a 260 px sweater size when the rack is two rows of four.

## F31 [medium] The chain vote happens from memory and as text only; at 15-16 chains the who-is-done row covers the bottom of the list
`public/games.js:213`, found by design

Real, with the consequence overstated.

What happens in the chain round's vote (games.js:212-248):
- The TV lists each chain as text only: 'first text → last text', or '→ a drawing' if the chain ends on a drawing. No canvas is drawn, and the reveal is also text only, so the drawings are never shown again after the replay.
- Phones (games.js:236, phone.js:152-156) show plain text buttons 'Chain N: <first text>', without the last text. At 16 players that is 15 buttons of about 76 px; on a 375x812 phone about 7 fit before scrolling.
- The vote comes after a replay of 137.5-200 s for 8-16 players. During it, phones stay on 'Got it' or 'Time is up' with 'Look at the TV'.

Layout at 15-16 chains (2 columns × 8 rows, 28 px cards):
- A label wraps to two lines at about 58 characters or more.
- When 7 or 8 of the 8 rows contain a wrapped label, .center-col cannot shrink (min-height auto) and grows from y=74 to about 953-973.
- The who-is-done row sits at y=956-1020 (948-1012 for players who have voted) and paints on top.
- Reproduced in a 16-test-player run: the last row ended at y=972.5. Opaque baubles of players who had voted clip the lower part of a long second line in chains 15 and 16. The semi-transparent baubles of players still voting leave text readable.
- 14 or fewer chains, or labels of about 57 characters or less, do not overlap.
- Any three-line label (both texts near the 60-character limit) adds 34 px per row, and can push chains 15 and 16 mostly behind the baubles and timer or off the stage.

Correction to the scenario:
- At 11-16 players chains are text → drawing → text, so the label's last text is the guess of what the drawing showed. A 'reindeer that looked like a dog' chain therefore shows up as 'A reindeer … → A dog …' and can be found on the TV.
- Votes are text- and memory-driven, and voters must match the TV number to the phone list, which costs time. They are not 'mostly noise'.
- At 8-10 players (5-step chains) the label leaves out both drawings and the middle text.

Fix: draw the chain's drawings as thumbnails in the vote list and the reveal, using api.paint, and show the last text on the phone buttons. An in-replay 'Funny!' tap is optional.

**Scenario:** Everyone laughed at the reindeer that looked like a dog in chain 4, but at vote time nobody can tell which text line was chain 4. Votes go to whichever text pair sounds funniest, or to the last chains shown, so the 100/50-point awards for this round are mostly noise.

**Fix:** Rank 10 (about 1-1.5 h).
- Vote while it's fresh: during each chain's replay, show every phone one big 'Funny!' button (a new 'react' view, or a one-option choice) and count taps per chain. This replaces the 40 s end vote, uses the replay time and gives phones something to do.
- For the reveal, replay the top 3 chains.
- If you keep the end vote instead, draw each chain's drawings as thumbnails in the list (api.paint already does this) and send them to the phones.

## F32 [medium] Every ask waits for the slowest of up to 16 phones, and the TV can't show who that is
`public/tv.js:195`, found by design

Confirmed: every ask ends only when each expected player still connected has answered, or when its timer fires. That is `checkDone` at tv.js:195-197 and the timer at tv.js:167. Only phones that stay connected but idle hold a round open:
- a slow writer working in a second language
- someone chatting with the page still open
- an Android phone whose socket stays alive in a pocket

A phone whose socket actually closes gets a 'leave' and stops blocking at once. A straggler who has typed or drawn something is auto-submitted 1.5 s before the deadline (phone.js countdown), so their ask ends only about 1.5 s early. The host has no skip control, because the TV keys only work in the lobby.

The reviewer's timeline is exactly right when recomputed from the code:

| Players | Worst | Typical |
|---|---|---|
| 8 | 23.5 min | 16.5 min |
| 12 | 20.8 min | 15.0 min |
| 16 | 22.1 min | 16.3 min |

Chimney plus Secret Santa are about 70% of the pack, and 26-46% is non-ask time. The total fits 15-30 min even when every timer runs out, so the cost is idle waiting rather than overrun. The most noticeable stretch is the 8 back-to-back Secret Santa votes. Each has a 30 s timer and about 12 voters.

`renderWho` (tv.js:63-71) draws a 64 px bauble per expected player. It shows only a roughly 29 px initial (0.46em), dimmed to 30% opacity until that player answers, and no names. Colour is the only other cue, and the TV doesn't link colours to names during play.

Colours can also collide. A colour is assigned as `COLORS[players.size % 16]` when a player joins, and a 'leave' in the lobby deletes the player. A phone that locks and rejoins in the lobby therefore takes another player's colour. In my simulation, one rejoin made Mika and Laura share a colour.

Names are never made unique. Two players named Mikko look identical in the sweater "Knitted by / slogan by" credits and the chimney "drew / wrote" credits, which show names only. In the Secret Santa and Letters reveals and on the scoreboards, they differ only by bauble colour.

Minor corrections to the reviewer's wording:
- It is a 64 px bauble with a small letter, not a 64 px initial.
- The waiting baubles are the player's colour at 30% opacity, not grey.
- 'Typical becomes worst-case' is likely at 16 players, but it depends on stragglers' sockets staying open.

**Scenario:** Fourteen people finish the sweater drawing in 45 s, then stare at 'Got it' for another 45 s while two grey 'M' baubles keep the round open. Nobody knows which Mikko or Minna to call out.

**Fix:** Rank 11 (about 1-1.5 h).
- When at least 75% have answered, cut the remaining time to 15 s: re-arm job.timer, restart startTimer, and show 'Waiting for Mikko V. and Minna' on the TV.
- Phones need a small {t:'hurry', id, left} message that only moves their countdown deadline. Re-sending the view would rebuild the editor and lose the typed text or the drawing. The existing auto-submit at 1.5 s then delivers unfinished work.
- Show the first name (up to 8 characters, about 20 px) under each who-is-done bauble.
- On join, add a last-name initial when a name is already taken.

## F33 [medium] Letters to Santa: a wall of 16 small endings and an 8-second all-at-once reveal give reading overload and no shared laugh
`public/games.js:360`, found by design

The claim holds as a design and pacing issue in the finale. The measured overflow is the worst case.

**Confirmed in the code**
- More than 9 endings render at 26 px (games.js:360).
- The phones get the vote at the same moment the cards appear (games.js:373-382). There is no read-through or one-at-a-time showcase, unlike the other three rounds.
- The reveal is the whole grid at once for 8 s (games.js:390-391). It has no winner header, the winner is only a gold card (or several gold cards on a tie), and there is no sound.
- Letters is the last round of the whole pack and goes straight to 'The real Santa is …'.

**Layout measured in Chrome, real round code, 1920x1080**
- 16 x 70-char endings:
  - Vote grid ends at y=881, or y≈909 with the 2-line 'production' letter.
  - Reveal ends at y=1044, or y=1099 with that letter, which clips the last 19 px off-screen.
  - The bottom row sits over the snow hills. The who-is-done row is empty during the reveal, so this is cosmetic and still readable.
- Overflow happens only when most of the 4 rows hold an ending of about 55 chars or more, which wraps to 3 lines. It also happens with exactly 9 long endings at 34 px.
- With typical 30-50-char endings everything fits (y≤913).

**Reading load**
- Each voter reads 15 options, also listed on the phone as 20 px buttons: 6-7 visible before scrolling, about 2 screens, one tap votes, and everyone sees the same order (which favours endings early in the list).
- At 70 chars that is about 1,050 chars, more than the 40 s vote allows. At a typical 35-45 chars it is about 525-675 chars, or 20-45 s, which is tight.
- 26 px is about a 1.65 cm em on a 55-inch TV: comfortable at 2 m, hard at 4-6 m. The phones carry the full text, so the vote still works, but the reading is private and scattered, with no shared moment.

**Scenario:** With 16 players, the funniest ending is card 14. Half the room never reads it. The 16 names flash by for 8 s, and the pack reaches 'The real Santa is…' without one moment the whole room laughed at together.

**Fix:** Rank 12 (about 1 h). Copy what works in the sweater catwalk.
- Before the vote, show each ending alone in large type (60-70 px) for about 3.5 s (16 × 3.5 s ≈ 56 s), ideally with a sound tick, so the room reads and laughs together. Then vote on the phones.
- Reveal the top 3 one at a time (3rd, 2nd, then the winner with name and fanfare, about 12 s) instead of the full grid.
- Alternatively, use head-to-head pairs as in the Secret Santa fix.

## F34 [medium] Three of four rounds are 'write something funny in English, then vote', with 7-9 writing prompts per player and no low-effort way to take part
`public/games.js:53`, found by design

The pack is heavy on writing and has no way to submit a ready-made line.

Load per player (confirmed by simulation):
- 8 players: 9 timed English text prompts, plus 3 drawings and 8 votes.
- 9-10 players: 8 text prompts.
- 11-16 players: 7 text prompts, plus 2 drawings and 9 votes.

All text answers are credited by name on the TV.

Correction to "three of four rounds": two rounds are writing only (Secret Santa from hell: 1 wish plus 2-3 catches; Letters: 1 ending). Both drawing rounds also need writing (Sweater: 1 slogan; Chimney: 2-3 start or describe lines). So every round has timed English writing.

The examples are placeholder text only and can't be sent with a tap:
- Placeholders at games.js:83 (the same 'Ho ho no' for everyone), 182, 184, 264, 288 and 350 ('Your ending').
- phone.js:164-171: submit needs a non-empty value.
- phone.js:183: the automatic send at the end of the timer skips empty text.

BOT_SLOGANS, SCENES, BOT_WISHES and BOT_CATCHES exist but only test bots use them (tv.js:199-201). Letters has no line pool.

Corrections to the scenario:
- A third catch only happens with 4-8 players (games.js:277). With 9-16 players each player writes 2 catches.
- The bauble is not grey. It stays at 30% opacity in the TV's `#who` row (theme.css:227-228).
- A blank answer never stalls the game. Each ask the player is in runs to its 45-60 s timer, because ask() ends early only when everyone online has answered (tv.js:195-197).
- Missing answers are handled cleanly: 'No slogan. It speaks for itself.', a Santa line to start the chain, and missing catches or letters are left out.
- Typing one word is still a low-effort option, but it appears on the TV with the player's name. What is missing is a way to send a decent line without writing it.

Notes on the fix:
- A 'Santa's idea' chip suits slogans, chain starts, wishes and catches.
- It should not offer canned lines for Chimney's describe steps, because those must describe the drawing.
- Letters would need its own set of endings for each letter.
- Grow the pools to about 20 lines so that 16 players don't put the same canned line on the TV.

**Scenario:** A sales partner blanks on their third catch in a row, leaves it empty, and their bauble stays grey while the room waits. After the second round they stop trying.

**Fix:** Rank 13 (about 45 min for the first two changes, 2-3 h for the third).
1. Add a 'Santa's idea' chip to text views that fills in a random, editable line from a pool specific to that prompt. Grow the BOT_* lists to about 20 lines each.
2. Cap catches at 2 for every group size (games.js:277).
3. For variety, replace Letters with a round that needs no writing. For example, a 6-question multiple-choice 'Santa's quiz' with Finnish and Turku Christmas trivia (Turku hosts the Declaration of Christmas Peace) plus a few office questions the host fills in, 20 s each with a speed bonus. It reuses the existing choice view and gives non-developers an equal chance.

## F35 [medium] Phone Wake Lock never engages on the local http:// address and is lost after the first app switch, so phones lock in the lobby and the host role moves
`public/phone.js:279`, found by deploy, frontend, network

The core claim holds, with these corrections:

What phone.js does:
- phone.js:278-280 requests a screen wake lock only once, on the first pointerdown anywhere ({ once: true }). It never requests it again.
- At http://<LAN IP>:3030, navigator.wakeLock is undefined (secure contexts only), so the local setup never gets a lock.
- On HTTPS (Slopfest), phones that auto-join from the QR take no tap in the lobby. That happens when the name comes from /.slopfest/me or from an earlier localStorage name (phone.js:285-292). Those phones get no lock until their first tap in a question.
- Any lock taken is lost at the first app switch, screen lock or other hide, because the browser releases it then.

What follows:
- Phones auto-lock during the lobby and during long TV-only stretches (Chimney replay about 200 s with 16 players, catwalk about 72 s).
- iOS Safari drops the WebSocket on lock.
- The relay notices immediately only if it gets a close frame. A torn-down TCP connection is noticed only on the second write after the peer is gone, about 20-40 s from the 20 s pings, sooner when other joins refresh the lobby. A lock shorter than that, followed by a reconnect, does no harm because attach() replaces the old connection without sending 'leave'.
- Once noticed in the lobby, tv.js:114 deletes the player. If it was the host, vip() (tv.js:137) gives the start buttons to the next online player in join order. The original host rejoins at the end as an ordinary player, often with a colour already used by someone else (COLORS[players.size % 16]). Their start message is then ignored, and the new host's start runs the pack. All of this was verified by running the real tv.js against the real relay.
- During play, a phone the relay already marked offline is left out of any ask built from api.players(): all votes, and every ask in the sweater, Secret Santa and Letters rounds. On rejoin it gets its stale wait view (tv.js:109). The Chimney whispers steps use the fixed `order` list, so offline players there still get the live question when they reconnect.
- If the socket survives instead (mostly Android), asks just run to their timer.

Corrections to the proposed fix:
- There is no keepAwake() helper on the TV. tv.js and index.html contain no wake-lock code at all.
- In local http mode no phone.js change can keep screens on. The fix that helps there is on the TV: mark disconnected players offline instead of deleting them in the lobby (the unused .elf.off style at theme.css:249 fits), keep the host fixed by pid through short absences, and include offline players in asks so they get the live view when they reconnect. On HTTPS, also re-request the lock on visibilitychange to visible and after the release event.

**Scenario:** The organizer scans first, then spends five minutes herding people, and their phone locks. A guest's phone suddenly offers 'Play the whole pack', and the guest taps it before half the room has joined.

**Fix:** Use the same keepAwake() helper as on the TV: request the lock on load when the page is visible, on every visibilitychange to visible, and on pointerdown when it is not held, and request it again after the release event. On plain http, accept that phones will lock (or use the HTTPS tunnel) and make the lobby tolerate it. Mark disconnected players as offline instead of deleting them (the unused .elf.off style at theme.css:249 fits), and keep the host fixed by pid until they have been gone for about a minute.

## F36 [medium] Phone: the Done/Send button and the only countdown sit below the fold on common phones or under the keyboard, and Enter doesn't send
`public/phone.js:264`, found by frontend

Draw view: phone.js:264-271 stacks the hint, a min(100%, 40vh) square easel, colour dots, the pen/undo/wool row, the stamp tray, the stamp-size chip and Done inside main, which has overflow-y:auto. Nothing shrinks to fit, so the content is about 352 px plus the easel width.

Draw view, measured on a 6.1-inch iPhone (390 wide, 664 small / 750 large viewport):
- 652 px of content in a 578 px main. Done (and its countdown) starts 6 px below the fold, and the view looks complete because it ends at the 'Stamp: M' chip.
- Long Chimney 'Draw this:' prompts give 675 px.

Draw view, other phones (Done visibility):
- Hidden on iPhone mini, iPhone SE (137 px too tall) and 360-wide Androids with button navigation.
- Partly cut even on Pro Max iPhones: 36 of 52 px visible, 13 px with a long prompt.
- Visible only on large Androids around 412x915.

Scrolling and countdown:
- The view can be scrolled, but not by swiping on the easel (touch-action:none) or the tray (pan-x). Swipes on the hint, the chip rows or the side margins work.
- The phone's only countdown is in the button label (phone.js:183, 274). The TV's bar still shows time.

Text views (slogan/describe), which the reviewer overstated:
- 6.1-inch: 29 px too tall, and Send shows 39 of 52 px (usable).
- Mini: 17 px visible. SE: hidden.
- With the keyboard open, Send, which sits about 67 px below the textarea, is likely covered.

Enter key: Return inserts a newline because there is no keydown handler or enterkeyhint (the TV collapses it to a space), and the join inputs don't submit on Enter.

Consequence: auto-send at T-1.5 s (phone.js:123) means nothing is lost. But players can't find how to finish, draw steps run the full 90/75 s, the TV's done-baubles stay dim, and players can't see the time left on their phones.

Untested: Safari's iOS 26/27 floating Compact bar, which may leave Done partly visible or partly under the bar.

**Scenario:** Sweater round with 16 players: most iPhone users see the canvas and tools but no Done button. They keep drawing until the auto-submit, and the footer stays dim for the full 90 s (75 s per Chimney draw step). In the slogan step a player presses Return expecting it to send, gets a new line, closes the keyboard, then has to scroll to find Send.

**Fix:** - Draw view: move 'Done · 42' into the top bar (replacing the score) and hide the 30 px lights strip while drawing. Then size the easel from the height that is actually left, e.g. `width: min(100%, calc(100dvh - 350px))` instead of 40vh.
- Text views: put Send directly under the textarea, with the drawing above it at 28vh or less.
- Set `enterkeyhint: 'send'` and add `box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(false); } })`. Do the same for the join inputs.
- Add `interactive-widget=resizes-content` to the phone viewport meta so Chrome shrinks the layout above the keyboard.

## F38 [medium] TV: the text the room has to read in 9-16 player rounds is too small to read from 4-6 m
`public/theme.css:269`, found by frontend

Real, but narrower than claimed.

The cited sizes are exact. Rack slogans are 24px and rack credits 19px (theme.css:269-270). Chimney whispers vote labels are 28px (theme.css:282) and replay credits 22px (theme.css:279). Answer credits are 26px (theme.css:257). Letters drops to 26px from 10 entries (games.js:360). Measured Fredoka x-height is 0.48-0.50 em, which confirms about 7.6 mm (5.2 arcmin at 5 m) for 24px and about 4 arcmin for 19px on a 55-inch TV. At a realistic 3.5 m everything below about 34px is under comfortable reading size, and the 19px credits are near the limit (5.7-7.8 arcmin on a 55-75 inch TV).

These sizes apply at every player count. Only the rack canvas and the Letters font shrink with more players.

The voting does not suffer. Every phone ballot lists "Sweater N: <slogan>", and Letters and Wishes ballots carry the full text. The catwalk also showed each slogan at 46px. The exception is Chimney whispers, whose ballot shows only the first line.

What does suffer is the reveals, where the TV is the only source of who-made-what:
- the sweater reveal's "Knitted by ..., slogan by ..." at 19px, while the phones only say "Got it / Look at the TV";
- the Chimney whispers replay credits at 22px;
- the Letters and Wishes credits at 26px.

The mirrored-MacBook factor is about 0.9 physically, not 0.75, because the TV upscales 900 rows to 1080. Windowed Chrome at 0.82-0.9 is correct.

Fix priorities:
1. Show the winner and its credits large on their own screen (sweater-big plus 40px or larger credits).
2. Use at least about 28px for credits and at least 32-34px for text the room reads.
3. Keep Letters at 34px.
4. Add a fullscreen key.

**Scenario:** 14 sweaters on the rack: the slogans, which are the joke of the round, are 24 px, so the back of the room votes on colours alone. At the reveal nobody past the first row can read who knitted or captioned the winner.

**Fix:** - Set minimum sizes of about 36 px for text the room must read and about 28 px for credits.
- Above 8 entries, split the vote and reveal screens into pages of 8. Alternatively, show only numbers and short labels on the TV and the full text on the phones.
- Keep Letters at 34 px instead of dropping to 26 px (games.js:360).
- Reveal winners on their own screen (sweater-big + the 46 px tag + 40 px 'knitted by / slogan by') instead of the 19 px rack credits.
- Add a fullscreen key on the TV (`document.documentElement.requestFullscreen()`), and tell the host in the README to extend the display rather than mirror it.

## F48 [medium] Local run: phones on mobile data or an isolated guest Wi-Fi cannot reach the laptop, and the TV never says which network to join
`public/tv.js:214`, found by deploy

The claim holds, with a few details sharpened.

**What the code does.** In a local run the TV page is opened at localhost. tv.js:320-326 then fetches /lan.json, and server.js:33-39 answers with http://<first non-internal IPv4>:<PORT>. A test run of the relay here returned http://192.168.68.117:4147. tv.js:211 builds the join link from that, so the QR code holds http://<laptop LAN IP>:3030/phone.html?room=CODE (the link also carries the room code).

**Who cannot join.** Only a phone that can reach that private address on port 3030 can join. These cannot:
- phones on mobile data, which is common in Finland;
- phones on a guest Wi-Fi kept separate from the laptop's network;
- phones on a Wi-Fi that blocks device-to-device traffic (client isolation);
- phones that have not yet accepted a guest-portal page.

A laptop firewall that blocks incoming connections stops everyone. Note that the macOS firewall is off by default; it only matters if it is turned on, for example by MDM. The Windows detail is minor, since the party laptop is probably a Mac.

**What the player sees.** phone.html never loads, so none of the phone's own messages can appear. The player sees only the browser's error page: after up to about a minute if the traffic is silently dropped, or within seconds if the address is unreachable or the connection is refused. The join card (tv.js:214-220) shows only the heading, the QR code, the bare address (for example 192.168.68.117:3030/phone.html) and the room code. Nothing on the TV or the phone says which Wi-Fi to join. The only 'same Wi-Fi' sentence is README.md:20, which players never see.

**Not affected.** The hosted Slopfest version: there the TV page is not on localhost, so the QR code uses the public HTTPS address.

**Fix.**
1. The day before, on site, test the link from a phone on mobile data and from one on the guest Wi-Fi.
2. Show the Wi-Fi name on the join card, ideally with a Wi-Fi QR code.
3. If the network is isolated or split, use the hosted version or an allowed HTTPS tunnel, or bring a router. Opening the TV at the tunnel address makes tv.js:47 put that address in the QR code. Phones then connect securely (wss), it works on mobile data, and phones get the secure page they need to keep the screen awake.

**Scenario:** Half the room scans the code and gets 'Safari can't open the page'. People shout Wi-Fi names across the room, the host spends the first ten minutes doing IT support, and a few people give up.

**Fix:** (1) The day before, on site, open http://<ip>:3030/phone.html from a phone on the network guests will actually use. (2) Show the network on the TV: for example, WIFI_NAME and WIFI_PASS environment variables returned by /lan.json and drawn on the join card as '1. Join Wi-Fi <name>  2. Scan', plus a Wi-Fi QR code (WIFI:T:WPA;S:<name>;P:<pass>;;). (3) If the guest Wi-Fi isolates clients, put the laptop on the guest network, bring a router that has an internet uplink, or expose the relay over HTTPS with a tunnel you are allowed to use (for example `cloudflared tunnel --url http://localhost:3030`). Then open the TV at the tunnel address, so the QR code uses it (tv.js:47). That also works on mobile data and gives phones a secure context for Wake Lock.

## F49 [medium] The Slopfest path depends on game-server support that the reviewed platform code does not have, so deploy and test it early
`slopfest.json:11`, found by deploy

The local platform copy is from 2026-11-16. It has no `server` field, so its validator fails with "server: unknown field". But the workflow downloads the deploy command from deploy.slopfest.dev on every run, and the live site (checked 2026-12-06) accepts `server` (folder, start and paths required). This repo's server block fits that schema, and its workflow matches the live guide's template step for step. Validation will pass and the TV page will deploy. "Nothing deploys" does not happen.

What remains real:
1. The live guide says a game's first server needs a one-time admin approval, and until then its paths answer "waiting for approval". README step 4 already mentions this.
2. The game gives no explanation when /ws is refused (unapproved, crash-looping, or an expired Access session). phone.js:76-88 shows "Joining", then "Reconnecting / Hold on." with no way back to the join screen, and retries every second forever. tv.js:93 retries silently behind a normal-looking "Scan the code to join" lobby. I confirmed both in Chromium.
3. The live guide says the server restarts on every new release, so pushes during the party drop all connections.

The advice stands. Deploy well before the party, check that the game page shows the server as approved, and play one full round with phones signed in through Access, including one on mobile data. Keep local mode rehearsed as plan B. Better still, have the phone and TV show a "server not reachable" message after a few failed retries.

**Scenario:** The team pushes on the afternoon of the party. Validation fails, or the server waits for an admin who is already at the party, and nobody has rehearsed a fallback.

**Fix:** Deploy this week. Confirm that the Actions run is green, that the game page shows the server as approved, and that the Access session lasts longer than the evening. Check that one phone on mobile data (not the office Wi-Fi) can sign in, join and finish a round with the TV. Keep the local mode rehearsed as plan B, and add these checks to the README's deploy section.

## F50 [medium] The TV never shows that it has lost the relay, so every outage looks like a working lobby
`public/tv.js:93`, found by deploy

The TV page never tracks or shows the state of its relay connection. In tv.js:89-94, connect() has no onopen or onerror handler, and onclose only re-runs connect() a second later. tell() (tv.js:96) silently drops every message while the socket is down. The lobby is drawn before the first connect() and never reflects whether the relay is reachable.

What the TV shows during an outage depends on when it happens. If the relay was never reachable, for example a Slopfest server that has not yet been approved, the TV shows the normal lobby with the QR code and "Scan the code to join." If the relay dies after people have joined, it is worse than the claim says. No 'leave' messages can arrive, so the lobby keeps listing everyone as in the room, with a host ("1 in the room. Alice starts the game."). This was verified live after crashing the local relay with a single GET /%E0%A4%A, which throws a URIError at server.js:32.

Mid-game, the TV keeps the question and its timer running. Players stay marked online, so each ask waits its full 45-90 s. The round then reports "...needs at least two... Next round.", blaming the players rather than the connection. Phones alternate between "Joining / Room XXXX" and "Reconnecting / Hold on." with no reason given. The only signal on the TV laptop is a WebSocket error in the devtools console once per second. Once the relay is back, the TV and phones reconnect within about 1 s on their own, so the cost is time to diagnose plus wasted rounds.

The claim overstates which failures this hides:
- In local mode the TV connects over localhost, so a Wi-Fi drop on the TV laptop does not break the TV's socket, and a TV-side indicator would not fire. The phones drop instead, and the QR address can go stale if the laptop's IP changes.
- In local mode, phones on the wrong network cannot load phone.html at all, so they see the browser's own error. Neither the TV strip nor the proposed phone message would appear.
- A local relay that was never started is visible, because the TV page itself fails to load.
- On Slopfest, the proposed phone hint "same Wi-Fi as the TV" is wrong, because phones reach the game over the internet.

The proposed TV strip does help in the cases that matter: a Slopfest server that is unapproved or has crashed, a local relay that crashes after the page has loaded, and the TV losing its network on Slopfest. Pausing or holding the round timers while the TV is offline would also stop outages from burning rounds.

**Scenario:** The Slopfest server is still waiting for approval. The TV looks ready, the phones spin, and the host spends five minutes telling people to scan again before anyone thinks of the server.

**Fix:** Track the socket: in onclose, call document.body.classList.add('offline'), and remove the class in onopen. After 2 s offline, show a strip on the TV: 'Not connected to the game server, retrying', with a hint. On localhost: 'Is node server/server.js still running?'. On slopfest.dev: 'Is the game's server approved and running?'. On the phone, after about five failed attempts in a row, change the overlay text to 'Can't reach the game. Are you on the same Wi-Fi as the TV?'.

## F51 [medium] /lan.json takes the first non-internal IPv4 address, which on many dev laptops is a virtual or VPN adapter
`server/server.js:36`, found by deploy

What happens:
- server.js:35-36 returns the first IPv4 entry with internal=false from os.networkInterfaces(), in the OS's interface order. It does not filter virtual, VPN, CGNAT (100.64/10) or link-local addresses.
- The server prints only 'relay listening on <port>' (server.js:198).
- The TV fetches /lan.json once, and only when opened at localhost or 127.0.0.1 (tv.js:321-326). joinOrigin is never reassigned, and the WebSocket reconnect (tv.js:93) does not fetch it again. The QR code and the address text stay as they were until a full reload.

Verified with PORT=4150:
- Real interfaces on this Mac: en0 192.168.68.117 (correct).
- A Windows-style list with vEthernet (WSL) before Wi-Fi: http://172.24.80.1:4150.
- This Mac with no IPv4 on en0 at TV load: the Tailscale address http://100.114.207.44:4150, kept until reload.

Realistic triggers:
- A Windows TV laptop where WSL/Hyper-V vEthernet, VirtualBox host-only or VPN adapters are listed before Wi-Fi.
- A laptop that joins another Wi-Fi, or brings Wi-Fi up, after the TV page has loaded.

Corrections:
1. Linux is rarely affected. libuv skips interfaces that are not IFF_RUNNING, so an idle docker0 or virbr0 is not reported. IPv4 entries come in ifindex order, so network cards present at boot normally come before docker and VPN interfaces.
2. The address is not fully silent: tv.js:217 prints it as text under the QR code. But nothing flags it as suspect or lists alternatives.
3. The workaround costs nothing. The TV never requests a wake lock and uses no secure-context API. Only phone.js:279 asks for one, and phones load http://<LAN-IP> in every local run, so they never get it either way.

Recovery exists but is undocumented:
- Reopen the TV at http://<LAN-IP>:3030. The room code persists through sessionStorage.
- Or have phones type that address and enter the 4-letter room code.

Slopfest-hosted runs never use /lan.json.

**Scenario:** The TV laptop runs Windows with WSL. The QR code points at 172.24.x.x, every phone times out, and nobody knows which address is the right one.

**Fix:** Rank the candidates instead of taking the first one. Drop interface names matching /^(docker|br-|veth|virbr|vEthernet|VirtualBox|vboxnet|vmnet|utun|tun|tap|wg|tailscale|zt|bridge)/i and addresses in 169.254/16 and 100.64/10, and prefer 192.168/16, 10/8 and 172.16/12. Print every candidate at startup (for example 'TV: open http://localhost:3030. Phones will use http://192.168.1.23:3030'). Honor a JOIN_ORIGIN environment variable in /lan.json, fetch /lan.json again whenever the lobby is redrawn, and document the override in the README.

## F54 [medium] A phone that leaves while the TV is reconnecting stays online forever; a ghost host locks the next game
`server/server.js:164`, found by logic, sim

Real. The TV never changes any player's state when its own socket drops (tv.js:93 only reconnects). A phone's 'leave' that happens while the TV is away is lost: server.js:164 sends it to room.tv === null. It is also lost after a relay restart or Slopfest redeploy, which wipes the rooms, and while the server still holds a half-open TV socket, where it goes into the dead socket. When the TV reattaches, the relay replays only joins for phones still connected (server.js:140-143) and sends no roster. So a player who leaves during a TV outage and never comes back stays online=true on the TV.

Effects:
- checkDone (tv.js:196) then waits for that player on every later question where they get a view, so each one runs to its full timer. Measured: 60.0 s of 60 for letter writing and 40.0 s of 40 for the vote, with all real phones answering at 0.3 s.
- Their bauble stays in the "who" row, and the end-of-pack cleanup (tv.js:300) keeps them.
- If they were the first joiner, vip() keeps picking them. The TV says "4 in the room. Mikko starts the game.", no phone gets the start buttons, and a 'start' from any other phone is ignored (tv.js:121).

Corrections to the claim:
- Pressing Space on the TV keyboard still starts the whole pack, but the ghost stays in every question.
- The ghost goes away if that phone reopens the page (same pid). Otherwise reloading the TV page is the only way to drop it.
- Steps that give the ghost no view do not wait for them, for example the Ugly sweater slogans, since the ghost knitted nothing.

Fix as proposed: on TV attach, have the relay send the list of connected pids, and have the TV mark everyone else offline, removing them if it is in the lobby.

**Scenario:** tvdrop-12: the TV socket was down for 5.3 s mid-question, and Ville closed his phone during it. All 12 later questions (a9-a20) then ran to the full timer, for example every wish vote at 30.7-30.8 s of 30 s and the letter writing at 60.8 s of 60 s, and the TV kept listing him. ghosthost-4: the host, Mikko, closed his tab during a 3 s TV outage. Both letter questions ran to the full timer (3/4 answered). Back in the lobby the TV said '4 in the room. Mikko starts the game.', no phone had a start button, and a 'start' from Anna's phone was ignored.

**Fix:** On TV attach, have the relay send the TV the connected pids (e.g. {t:'roster', pids}). The TV marks everyone else offline, and in the lobby removes them. Alternatively, the relay keeps undeliverable leaves and flushes them on attach. Also make vip() skip players not heard from in about 30 s.

## F55 [medium] At 12-16 players, each vote is 10-15 English options to read in 40 s, and the phone shows no countdown
`public/games.js:236`, found by sim

At 12-16 players, three of the four votes put 10-15 full-text buttons on the phone, capped at 40 s, with no countdown on the phone.

- **Sweater** (games.js:121-131): every sweater except the one you knitted and the one you captioned. That is 14 options at 16 players and 10 at 12, labelled 'Sweater N: slogan' in the TV's number order.
- **Chain** (games.js:231-237): every chain except the one you started. That is 15 at 16 and 11 at 12. The phone label 'Chain N: <start>' shows only the starting line, while the TV list shows 'start -> last', so voters have to match by number from the TV.
- **Letters** (games.js:373-382): every ending except your own, 15 at 16 and 11 at 12. The buttons show raw text with no number, and the TV cards have no numbers either. The vote opens the moment the cards appear, with no read-ahead time.
- **Wishes** is not affected: 2-4 options and 30 s, after a pause of 1.5 s plus 1.2 s per catch.

All votes end early once everyone has voted.

The phone choice view (phone.js:152-156) never calls countdown(), unlike the text view (phone.js:183) and the draw view (phone.js:274). Only the TV's timer bar (tv.js:74-80) shows time running out, so a voter still scrolling sees 'Time is up' with no warning.

Measured at 375x812:
- Letters (15 options, 500 characters): 8 fully visible, list 1.65 screens tall.
- Chain (15): 7 visible, 1.88 screens.
- Sweater (14): 8 visible, 1.53 screens.

The real cost is mainly the letters vote at 12+ players: lost or rushed votes. For sweater and chain the voting is mostly picking a number already seen on the TV, though the list still has to be scrolled.

Notes for the fix:
- Numbered buttons also need numbers added to the letters cards on the TV.
- A choice-view countdown is a one-line countdown(view, onTick, () => {}).
- Above about 8 entries, use a subset or heats.

**Scenario:** typical-16 ballots: sweater 14 options and 423-469 characters; chain 15 options and 613-636 characters; letters 15 options and 474-507 characters. typical-12: 10-11 options and 294-429 characters. On the real phone page at 375x812, 8 of 15 options were visible and the list was 1.6 screens tall.

**Fix:** Vote with big numbered buttons that match the numbered cards on the TV, keeping the text on the TV. Add the countdown to choice views. Above about 8 entries, give each voter a random subset of about 6, or vote in two heats.

## F06 [low] Chimney whispers lets you vote for a chain you drew or described in, and pays you for it
`public/games.js:233`, found by logic, sim

The claim is accurate, with three corrections to the details.

**The behaviour**
- The ballot drops only the chain the voter started, where `entries[0].pid === p.pid` (games.js:233).
- Every other chain the voter drew or described in stays on their ballot.
- Scoring pays every contributor `votes * 50`, or `votes * 100` for the starter (games.js:243-244). Nothing removes the voter's own vote.
- So a non-starter who votes for a chain they worked on earns +50 from their own vote. Each of those votes also gives that chain's starter +100.

**Corrections to the numbers**
- At 5-10 players (5 steps), 4 of n-1 options contain your own work: 4 of 4 at 5 players (every option), 4 of 7 at 8, 4 of 9 at 10.
- At 11-16 players (3 steps), it is 2 of n-1: 2 of 10 at 11 up to 2 of 15 at 16. "2 of 15" holds only at 16.
- With the proposed fix, 4 players also falls back to today's rule (1 option left), not only 3, 5 and 6 players. The 7-16 player range does keep 2-13 options, as claimed.

**Edge case**
- If a player's starting line timed out and Santa wrote it instead, no chain is left off that player's ballot.

**Impact**
- The most this changes is 50 points per player per round.
- Nobody sees it on the TV: the reveal shows only vote counts per chain.
- It is largely luck. A random vote pays the voter 57% of the time at 8 players, 44% at 10, 18% at 12 and 13% at 16.
- The loyalty bias is symmetric, because every chain has the same number of contributors. It makes the funniest-chain vote noisier rather than favouring anyone.
- It is still inconsistent with the other three rounds, which all exclude your own work.

**Fix**
- At minimum, do not pay a voter for their own vote.
- Optionally, also leave every contributed chain off the ballot, falling back to today's rule when fewer than 2 options would be left.

**Scenario:** 8 players. A developer recognises 'Chain 3: Santa stuck in the office lift' as the one they drew and votes for it. So do the other three people who drew or described in it. Chain 3 wins on four votes, all from its own elves, and each of them gets 50.

**Fix:** Mirror the sweater rule, with a fallback for small rooms:
- `const mine = (c) => c.entries.some((e) => e.pid === p.pid);`
- `let open = chains.filter((c) => !mine(c));`
- `if (open.length < 2) open = chains.filter((c) => c.entries[0].pid !== p.pid);`

This leaves 2-13 options for 7-16 players. Below that it falls back to today's rule, because n=3, 5 and 6 would have 0-1 options left.

Also, never pay a voter for their own vote: record `chain.voters` while tallying, and score `chain.voters.filter((v) => v !== pid).length * (pid === starter ? 100 : 50)`.

## F08 [low] Secret Santa from hell is worth 3-6x any other round, so it largely decides the winner
`public/games.js:330`, found by design, logic, sim

Confirmed. In Secret Santa from hell (games.js:313-331) each of up to 8 wishes has its own room-wide vote at 100 points per vote. The catch writers sit out and the wisher's vote counts double. Every other round has one ballot. If everyone answers, the average per player is:

- Secret Santa: 600 at n=8, 667 at n=12, 650 at n=16
- Ugly sweater: 200
- Chimney whispers: 300 at n=5-10, 200 otherwise
- Letters to Santa: 100

So Secret Santa hands out 50-57% of all points. In a simulation that runs the real round code, it accounts for about 60% of the between-player score variance with random votes and about 70% with preference votes. Its top scorer wins the pack 45-65% of the time.

Letters is always the last round in 'Play the whole pack' and is worth the least. It changes the leader in only about 20-30% of packs; with Secret Santa scaled by 0.3 that rises to about 37-43%. With preference voting, in 37-55% of packs the lead going into Letters is already bigger than a clear Letters win (40% of the votes) can recover.

Corrections to the details:
- Players usually vote 5 times (n=8, 3 catches each) or 6 times (n≥9, 2 catches each), not 8.
- 'Two middling catches ≈1000' is inflated. An average haul is about 600-670; 1000 needs about 5 votes per catch.
- Letters can move a player up to (n-1)×100 points, not 'at most 200-300'.
- The weighting does not crown a less deserving winner. The best simulated player wins about as often either way. The cost is suspense: a big jump after round 3 and a finale that is often already decided.

Merged sub-points, both real:
- A tie for first goes to the earliest joiner, usually the host. tv.js:295 runs a stable sort over the players map, which keeps join order. Ties for first happen in about 11-13% of random-vote packs and 2-3% with preference votes.
- The board shows only the top 8 (tv.js:266). Phones show a running 'N pts' (phone.js:111) but never a rank.

Fix: score Secret Santa at about 30 per vote (60 for the wisher's pick), or give each round a fixed points budget. Also, or instead, make the finale worth more, as Jackbox-style escalating rounds do.

**Scenario:** A designer's letter ending wins with 5 of 15 votes (+500). A developer with two middling catches in Secret Santa collects about 1000. The 'real Santa' is mostly whoever did well in that one round, and people see the scoreboard jump after it.

**Fix:** Scale Secret Santa down to roughly the other rounds: about 30 per vote, 60 for the wisher's pick (`api.score(c.pid, c.votes * 30)`). Alternatively, award a fixed budget per round split by vote share, so each round moves the totals by a similar amount. Consider also making the chain's per-vote value independent of `steps`.

## F09 [low] A tie for first crowns the earliest joiner, usually the host
`public/tv.js:295`, found by logic, sim

Real. tv.js:295 takes element [0] of a stable sort over the `players` Map. The comparator `b.score - a.score` returns 0 on ties, and the Map is in join order (tv.js:103-104; a lobby leave and rejoin moves a player to the end, tv.js:114). So among players tied for the top score, the earliest joiner is announced as 'The real Santa is X' (tv.js:296). scoreboard() gives only that line the gold `first` class (tv.js:267, theme.css:293), while the others' equal points are printed just below. Each 'Scores so far' board also gilds only one line this way.

Correction to 'usually the host': the host (vip(), tv.js:137, the earliest non-bot entry) wins every tie they are part of, but is in only about 11-33% of ties (roughly tie size divided by player count). Other ties go to whichever tied player joined earlier.

Measured with the real games.js and 8, 12 and 16 players:
- A whole pack ends tied for first in about 10-12% of runs with uniform random votes, and 5-7% with quality-weighted votes.
- The host is crowned over an equal scorer in about 0.5-3% of whole packs.
- Single-round packs tie more often. Ugly sweater ties in 43-61% under every vote model. With concentrated votes, 90% of those ties are the knitter and the slogan writer of the winning sweater: both score its votes, the reveal credits both, and then the scoreboard crowns one of them by join order. Letters ties in 6-48%, Chimney whispers in 9-32%, and Secret Santa in 11-28%.

The zero-score case is real in code ('The end' only shows when there are no players at all), but it never occurred in simulated packs with 8-16 players. It needs a skipped or crashed round, for example solo testing.

Fix as proposed: name all tied leaders, gild every tied line, and use a neutral title when the top score is 0.

**Scenario:** The organiser, who is also the team lead, and a junior both finish on 1,500. The TV announces 'The real Santa is <team lead>', which is awkward with managers and juniors in the same room.

**Fix:** - Compute `const leaders = list.filter((p) => p.score === list[0].score);`.
- If more than one, use a title like `It's a tie: ${names}` and give every tied line the 'first' class.
- If the top score is 0, use 'The end'.

## F10 [low] dealWishes often gives one wish 2 catches and another 4
`public/games.js:27`, found by logic

Real, but narrower than "often". dealWishes (public/games.js:24-39) deals greedily, player by player in random order. The last players can't take their own wish, which is often the least-loaded one, so that wish stays one catch short and another wish gets one extra.

Measured with the real function (20,000 deals per player count, everyone present and wishing):
- 8 players: 2-vs-4 split in about 30% of games
- 12 players: 2-vs-4 split in about 14%
- 16 players: 3-vs-5 split in about 11%
- 5, 6, 7 players: 41%, 36%, 33%
- 9-11 and 13-15 players: never; the greedy already stays within 1

It only happens when an exactly even split exists (players x each is a multiple of the granted wishes). Other cases where it appears:
- 8 players with 6 wishes: about 30%
- 9 or 13 players when a granted wisher's phone is offline at the deal: about 28% / 13%

Scoring: at 8 players a wish's vote-points are 9 - c (writers sit out, the wisher's vote counts 2). An even split is worth 350 / 200 / 125 points per catch for c = 2 / 3 / 4. With c=2 there are 7 vote-points, not "about six".

Impact: the deal changes a player's expected round score by 24-66 points on average (95th percentile 225-325). Voting alone has a standard deviation of about 230 per round. It is invisible on the TV and nothing stalls.

Fix caveat: the proposed circle deal works when every granted wisher is present: catch counts within 1, never their own wish or a duplicate. It is worse when a granted wisher is offline at the deal, which is realistic: a locked or dropped phone closes the socket, the server sends 'leave', and the player drops out of api.players(). In that case:
- circle deal: spread of 2 or more in 38-88% of deals at 9-11 and 13-15 players
- current greedy: 0-28%

Better option: deal the circle only to wishers who are present (each takes the next min(each, W-1) wishes after their own), then give everyone without a granted wish their wishes with the existing least-loaded greedy. Tested for 3-16 players, with missed wishes and wishers offline at the deal:
- never their own wish or a duplicate
- spread at most 1 with zero or one wisher offline, at most 2 with two offline

**Scenario:** At an 8-player party, one wish gets two catches that share about six vote-points, while another gets four catches competing for about five. The writers on the crowded wish score a third as much for similar work.

**Fix:** Deal round a circle. `wishes` is already shuffled. A wisher takes the `each` wishes after their own, and everyone else takes consecutive runs that cover the circle evenly:

```
const at = new Map(wishes.map((w, i) => [w.pid, i]));
let next = 0;
for (const p of players) {
  const own = at.get(p.pid);
  const take = Math.min(each, wishes.length - (own === undefined ? 0 : 1));
  const start = own === undefined ? next : own + 1;
  const hand = [];
  for (let j = 0; j < take; j++) hand.push(wishes[(start + j) % wishes.length]);
  if (own === undefined) next = (next + take) % wishes.length;
  hands.set(p.pid, hand);
}
```

Tested for n=3-16, including players who didn't wish and wishers who left. Nobody gets their own wish or a duplicate. Catch counts differ by at most 1 when all wishers are present, and by at most 2 if a wisher left before the deal.

## F13 [low] Answers that miss the TV are silently lost: the relay drops them while the TV is away, phones never re-send, and the TV clock keeps running
`server/server.js:173`, found by network, sim

The claim is real and reproduced. While the TV socket is down, `route()` (server.js:173) drops phone messages, because `send()` returns when `room.tv` is null and nothing queues them. phone.js sends each answer once (Send tap or the single auto-submit at line 123) with no ack, retry or 'sending' state. tv.js keeps the question timer running (line 167) and shows no offline state.

During the gap, every phone shows a full-screen veil: 'No game is open with the code XXXX right now.' plus a 'Change room code' button. The veil blocks Send taps, so only the auto-submit fires, and the relay drops it. A player who taps 'Change room code' sends a 'leave' that is also dropped, and the reconnected TV only gets joins for phones still connected. The TV page therefore keeps that player marked online (a ghost).

The TV's own recovery makes the loss bigger than described. On reconnect, `attach()` replays the joins and tv.js re-sends each unanswered player's question view. phone.js `render()` rebuilds the text box or canvas empty, so any TV reconnect during a question wipes every unsent draft or drawing.

Probe results:
- **8 s question, TV dropped at 6.0 s, back by itself at about 7.05 s:** both typed endings were lost. The auto-submits in the gap were dropped, the reconnect blanked the boxes, and the immediate auto-submit sent nothing. The question resolved with no answers and the phones showed 'Time is up'.
- **6 s question, outage from 3 s to 9 s:** the question closed at 6.7 s with no answers, and the phones went from the veil straight to 'Time is up'.

Corrections to the claim:
- Answers tapped before the drop are safe, so a round like Letters to Santa is skipped only if fewer than two players had sent before the drop. 'One or none' assumes most players rely on the auto-submit.
- tv.js retries after 1 s, so a plain socket reset gives about a 1 s gap. A 10 s gap needs a real network or platform outage.
- Moving `pending = null` into the 700 ms timeout would not recover gap losses, because dropped messages never arrive.

What triggers it: an outside drop of the single TV connection in the middle of a question. Nothing in normal play causes one, and in local mode the TV uses localhost. A fix needs a phone outbox that re-sends on reconnect or `{t:'tv', on:true}`, phones keeping the draft when a view with the same id is re-sent, and the TV pausing or extending the deadline while it is offline.

**Scenario:** The TV socket drops for about 10 s around the end of the 60 s Letters to Santa question. Every auto-submitted ending lands in the gap, so the TV gets one or none and shows 'Santa needs at least two letters. Next round.' Meanwhile every phone says no game is open and offers to change the room code, and some tipsy players tap it.

**Fix:** Phone: after sending, keep outbox = {id, value}. Re-send it after every reconnect (after hello) and on {t:'tv', on:true}. Clear it when a view with a different id, or 'Got it', arrives. Show 'Sending…' on the button until then.

Relay: while room.tv is null, queue phone messages (cap around 200 messages or 30 s) and flush them right after the joins in attach().

TV: add ws.onopen/onclose handlers that record how long the outage lasted and show an 'Offline, reconnecting' banner. When the socket reopens, push the pending job's endAt values and timer back by that duration; the joins then re-send views with the extended `left`. Move `pending = null` into the 700 ms timeout so late answers still count.

Phone.js:97: for the first ~15 s, say 'The TV lost its connection. Hold on.' and hide the leave button.

## F18 [low] The 512 KB limit is per frame, so fragmented messages are unbounded
`server/server.js:113`, found by abuse, network

The claim is real, and the outcome is worse than described.

**What the code does.** server.js:113 checks only each frame's length. Lines 124-126 collect every fragment in conn.parts with no running total. Binary frames (opcode 2) and stray continuation frames are accepted and treated as text.

**No raw-socket script needed.** Chromium (tested on version 158) splits large ws.send() calls into frames of at most about 131 KB, so the 512 KB check never fires for browser traffic. One line in DevTools on the real phone page is enough. On the real phone page:
- An 8 MB answer reached the TV whole.
- A 100 MB answer reached the TV whole and took the relay to a 728 MB peak, about 6x the message size, because the relay concatenates, decodes, parses, re-stringifies and re-frames the message.
- A 300 MB junk string took the relay to a 1.3 GB peak.
- Raw FIN=0 fragments: 300 MB grew RSS from 58 to 508 MB in 1.6 s, and the socket stayed open.

**Deterministic crash.** Any single message larger than V8's maximum string length (0x1fffffe8 bytes, about 512 MiB) makes `Buffer.concat(conn.parts).toString('utf8')` at server.js:126 throw ERR_STRING_TOO_LONG inside the socket 'data' handler. Nothing catches it, so the process exits with code 1, whatever the RAM or sandbox limit. I reproduced it with raw frames and with `ws.send(new Uint8Array(6e8))` from the real phone page in Chromium. Text sends from a browser can't hit this particular limit, but they can push a memory-limited sandbox out of memory.

**What happens at the party.** In LAN mode the relay stays down until someone restarts node. Phones show "Reconnecting". The TV gives no on-screen sign and its rounds time out with no answers. When the relay is back, unsent drawings and text are wiped.

**Fix.** The proposed fix is right: a running total capped at MAX_MESSAGE, plus the RFC 6455 section 5.4 sequencing checks. Legitimate messages stay far below the cap. Also:
- Reject opcodes other than text, continuation and control.
- Wrap the decode, parse and route code in try/catch so one message can't kill the process.

**Merged point not reproduced.** send() (line 91) ignores socket.write()'s return value, so a raw client that stops reading makes the relay buffer its replies in memory. This is a separate issue and I did not test it.

**Scenario:** A prankster's script runs the relay out of memory. The platform kills it and every phone and the TV reconnect, losing their work; in LAN mode it stays down.

**Fix:** Track `conn.partsLen += payload.length` and close the connection when it exceeds MAX_MESSAGE; reset it on FIN. Also close on a continuation frame when no message is in progress, and on a new text or binary frame while one is in progress (RFC 6455 section 5.4).

## F22 [low] Player names are not cleaned or de-duplicated, so in local runs anyone can pose as a colleague
`public/tv.js:107`, found by abuse

Real, and confirmed by running the code. Player names are passed through unchanged: server.js:70 only cuts them to 24 UTF-16 units (16 in the phone UI), and tv.js:107 stores m.name without checking other players' names. So in a local run:
- Exact duplicates and Cyrillic look-alikes ('Јukka') pass. Only the bauble colour tells the players apart in the lobby, in reveal credits and on the scoreboard.
- An unmatched U+202E reverses all text after the name in the same paragraph. That covers more than the wishes prompt (games.js:288 on the phone, games.js:300 on the TV). It also hits ' starts the game.' on the TV lobby line (tv.js:225) and on every non-host phone (tv.js:237), 'Knitted by X, slogan by Y' (games.js:113), 'X drew/wrote' (games.js:203) and "X's pick" (games.js:305). In the lobby grid and the scoreboard the name is a flex item, so only the name itself is mirrored.
- A name made of U+200B shows no label and a blank bauble, because charAt(0) is U+200B, so the '?' fallback never fires. That player's reveal credits are effectively anonymous. A ' ' name sent through ?name=%20 also shows no label.
- An emoji-first name puts a lone surrogate in the bauble. Chromium draws it as the U+FFFD diamond on the TV and in the player's own phone bar (phone.js:109).

Two extra facts:
- Once joined, a player cannot rename in the UI. A reload re-joins with the stored name, so even an innocent duplicate stays for the whole session.
- Players can join mid-pack (tv.js:109) without ever appearing in a lobby list, which makes a late impersonator harder to spot.

'Only local runs' assumes Slopfest always sends slopfest_name. If it doesn't, the server falls back to the typed name.

The proposed fix only partly helps:
- The ' 2' suffix goes to whoever joins second. A prankster who joins first turns the real CEO into 'Jukka 2'.
- The duplicate check must skip the player's own pid, because every reconnect sends a fresh join (tv.js:101-107). Otherwise reconnecting players rename themselves.
- It does not catch look-alikes such as 'Jukka.' or Cyrillic letters.
- Stripping all \p{C} also removes the zero-width joiner, which splits combined emoji like 👩‍💻.
- [...name][0] fixes surrogate pairs but still splits flags. Intl.Segmenter would not.
Stripping Cf characters, or isolating names with <bdi> / unicode-bidi:isolate, would also contain the reversal.

At this party the realistic cost is mild: ambiguous credits when two colleagues share a common Finnish first name, plus a possible Unicode prank that turns text backwards. It is not a likely way to wreck the party.

**Scenario:** In a local run, a junior joins as 'Jukka' alongside the real CEO Jukka. At the Letters reveal, a rude ending appears with 'Jukka' under it, and the room takes it as the CEO's.

**Fix:** In the join handler, clean the name: m.name.normalize('NFC').replace(/\p{C}/gu,'').replace(/(\p{M}{2})\p{M}+/gu,'$1').trim() || 'Elf'. If another player already has the same name (case-insensitive), append ' 2'. Take the bauble initial with [...name][0].

## F23 [low] Long text without spaces runs out of its card and off the TV
`public/theme.css:69`, found by abuse

Real. No card-level rule sets overflow-wrap, so any run of text without break opportunities that is wider than its box overflows to the right. On the TV, what people see is that answer cut off at its card's right edge. The overflow beyond the card is dark ink on the dark night background and barely visible, and later cards (position:relative) paint over it, so the other answers stay readable.

- **Letters / wish answer cards** (4 columns, about 20 characters fit at 34px): 70 W's end at x=2378. Even 34-character hashtags, "hahaha" or "Noooo" runs, and long URLs spill 120-850px past the card.
- **Catwalk .tag:** 50 W's spill 822px past the 1400px tag. Realistic slogans fit.
- **Rack slogan:** 50 W's spill 798px. A 37-character hashtag spills 109px.
- **Wish prompt card:** a W wish spills about 900px. Realistic wishes fit.
- **Chains list, wrong in the claim's favour:** with 8 or fewer chains (one column) the label wraps at the " → " and stays inside its card. With 9 or more chains (two columns, most of the 8-16 player range) it is worse than claimed. The columns are 1fr, which means minmax(auto,1fr), so one 40-60 character W start or final description widens column 1 to about 1779px. That pushes column 2 off the TV (to x=2161) and squeezes it into tall, narrow cards. Only 2 of 12-16 chains stay fully visible on the vote and reveal screens; the rest run off the right edge or the bottom.
- **Lobby, overstated:** the crowd columns are also 1fr, so one 16-W name just widens its own column to 460px, and two such names still fit. It takes three in different columns to push the fourth column off-screen.
- **Phones:** long vote options in .btn.paper overflow their buttons and make #main scroll sideways. The buttons can still be tapped.

Game flow is unaffected everywhere. The proposed fix `.card, .btn, .elf span { overflow-wrap: anywhere; }` was tested and resolves all of the above.

**Scenario:** Someone answers every prompt with 70 W's, and each round has one card spilling off the big screen.

**Fix:** Add .card, .btn, .elf span { overflow-wrap: anywhere; } to theme.css.

## F24 [low] Two of the five letters aim at real colleagues and real incidents, and only developers get them
`public/games.js:7`, found by design

Confirmed mechanics:
- LETTERS has 5 prompts (games.js:5-11). games.js:343 picks one uniformly per Letters round: 20% each, so LETTERS[1] (production) plus LETTERS[2] (team lead) is 40%.
- 'Play the whole pack' sends {t:'start'} with no game list. runPack(undefined) runs GAMES in declared order, so Letters is always the final round.
- The reveal prints each author's bauble and name under their ending (games.js:368). The top-voted card gets .answer.win, a gold background (theme.css:260).

Corrections:
1. Only LETTERS[2], 'Dear Santa, please bring my team lead…', actually points jokes at a real colleague who did not opt in and is probably in the room. That is a 20% chance per pack, not 40%.
2. LETTERS[1] is a first-person confession ('I can explain… It started when…'). It names nobody and does not invite blaming a colleague any more than any free-text prompt. At a party where most guests are developers it is a good fit; its only issue is a developer flavour.
3. Nothing in the code excludes non-developers. The answer is free text, and a player who writes nothing just has no card while the round runs normally. 'Team lead' and 'production' are familiar to most staff at a software company. 'A sales partner sits the round out' is speculation.
4. The 'bring my team lead…' ambiguity is real but harmless, since both readings make valid endings.
5. SCENES (games.js:47-51) do not aim at real people or incidents: they are Santa, elves, Rudolph and a gingerbread man. 4 of 8 do contain developer jargon (deploying, pull request, on call, error logs). They appear only:
   - as greyed placeholder text that is never submitted (phone.js:164-173 sends only the typed value)
   - as test-bot lines
   - as Santa's starting line for a chain whose starter typed nothing at step 0 (games.js:191)

   So at most a non-developer occasionally has to draw something like 'Rudolph reviewing a pull request'. In a drawing game where garbled prompts are part of the fun, that is a nit.
6. Mitigation the claim omits: in the whole pack, Letters follows three rounds that all show who wrote or drew what (games.js:113, 203, 305), so players know their ending will carry their name.

Net: a few minutes of content swaps are worth doing. Replace LETTERS[2] with a Santa- or object-focused prompt, optionally soften LETTERS[1], and swap 2-4 SCENES for scenes anyone can draw. The realistic risk is a 20%-per-pack chance of an awkward team-lead roast winning the gold card, not something that derails the party.

**Scenario:** The final round draws 'please bring my team lead…'. Several endings are pointed ('…a clue', '…a one-way ticket to Lapland'). The funniest wins, and the gold card on the TV shows a junior's name while the team lead and the CEO stand two metres away. A sales partner sits the round out because they have no team lead to write about.

**Fix:** Rank 1 of 14 by party impact per hour (about 10-15 min). Replace both letters with prompts that point at Santa's world or at objects rather than people. Examples: 'Dear Santa, the office coffee machine has asked for…', 'Dear Santa, I would like to return last year's present, because…', 'Dear Santa, the elves' new open-plan workshop is…', 'Dear Santa, my New Year's resolution for the office is…'. Swap the dev-only SCENES for scenes anyone can draw, such as 'Santa stuck in the sauna' or 'A reindeer at the office party'.

## F30 [low] Every phone lists vote options in the same order, so long lists favour the first few entries
`public/games.js:381`, found by design

Real, but the effect is smaller than claimed. All four votes send each phone a filtered copy of the TV's order: games.js:123/129 (sweater), 233/236 (chain), 316-318 (Secret Santa), 378/381 (letters). Nothing shuffles per phone.

Per-player differences, by game:
- Ugly sweater: hides two entries, your own sweater and the one you wrote the slogan for. That gives 6, 10 or 14 options for 8, 12 or 16 players. A 12-player voter who knitted and wrote a slogan sees 10 options, not 11.
- Chimney whispers and Letters: hide one entry, giving 7, 11 or 15 options.
- Secret Santa: hides nothing. The writers sit out, and every other voter gets the same 3-4 catches.

Measured on phone.html at 375 wide:
- 812 tall: 7 of 15 Letters endings and 8 of 10 sweater buttons are visible without scrolling.
- About 650 tall (Safari with toolbars): 5 of 15 and 5 of 10.
Sweater buttons are text only (phone.js:152-156).

The order is reshuffled every round (games.js:69, 154, 296, 353). So this does not favour any one player across the night. It gives a per-round tilt toward whichever entries land on top.

The tilt is strongest in Letters:
- The endings appear on the TV at the same moment the 40-second vote opens (games.js:373 then 377), so there is no separate reading time.
- The TV grid reads row by row in the same order, so its first row is the top of every phone's list.
It is weaker for sweaters and chains, which everyone has already seen one at a time, last ones freshest. It is negligible for Secret Santa, where 3-4 short options fit on screen. Expect about one extra vote for the top entries from people who tap without reading. That can flip a close round (winners get about 3-4 of 15 votes). It cannot produce "far more" votes, and nobody will notice.

Fix:
- Letters: shuffle per phone (ballots.set(p.pid, shuffle(mine)) and build options from that list).
- Secret Santa: needs a ballots map, because games.js:321 reads list[index] directly.
- Sweaters and chains: a random shuffle makes the number you picked on the TV harder to find. Prefer starting each phone's numbered list at a different point, or numbered thumbnail buttons.
Keep it low priority: it does not break, stall or visibly affect the party.

**Scenario:** A voter reads the first four Letters endings, taps one and goes back to their drink. Across 15 voters, the four endings at the top of the list get far more votes than their content earns.

**Fix:** Rank 8 (about 15 min for all four votes). Shuffle the options per phone. The sweater, chain and letter votes already store a per-player ballot, so ballots.set(p.pid, shuffle(open)) before building the options keeps the index mapping correct. Secret Santa (games.js:316-322) needs the same ballot map added. Optionally, show sweater thumbnails on the phone (the drawing data is small).

## F37 [low] TV lobby: with 13-16 players the fourth row of elves overflows the scene and their names are drawn in snow-white on the snow hills
`public/theme.css:246`, found by frontend, sim

Mostly accurate; corrections below.

**Core claim (holds).** `.crowd` (public/theme.css:246) is a fixed 4-column grid of 287.5 px columns, with 110 px baubles and 30 px Fredoka names (line box 36 px). Rows measured 188.5 px for the host's row and 154 px for the rest, with 26 px gaps, starting at y=272.5. From 13 players a fourth row is needed:
- Its baubles sit at y=847-957 and its names at y=965-1001 (the claim says 848-958 and 966-1002).
- The lobby `.row` grows to y=74-1001, past `#scene`'s content edge at y=910.
- The overflow lands in the transparent `#foot` area (`#who` is empty and `#timer` is hidden in the lobby). Nothing overlaps it or clips it below the stage's 1080 px edge.

**Names on the hills.** Names inherit `color: var(--snow)` (#f6f1e7) with no background or shadow.
- Columns 2-4 of row 4 are drawn entirely on `.hill.b` (#f6f1e7, contrast 1.00:1), so they are invisible.
- Column 1 is drawn on `.hill.a` (#e6dfd0, contrast 1.18:1): faintly visible up close, unreadable across a room.
- For a long column-1 name (e.g. 16 characters), about 15% of the right end sticks out over the night sky.
- Row-4 baubles and their initials stay visible.

**Long names.** They only wrap on Slopfest.
- Run locally, the phone's name input caps names at 16 characters. All 16-character test names fit on one line; the widest measured was 258 px.
- On Slopfest, the server takes `slopfest_name` up to 24 characters. Names of about 19 or more characters (wider than 287.5 px, e.g. "Elina Järvinen-Laakso" at 303 px) wrap to two lines and push the later rows down about 36 px per wrapped row.
- In a 16-player test with a wrapped name in each of rows 1-3, row 4 moved to baubles at y=921-1031 and names at y=1039-1075: still entirely on the hills and just inside the 1080 clip. Row 3 stayed above the hills (its names ended at y≈894; hill tops are at 920 or lower down).

**Consequence (overstated in the claim).** The last 1-4 joiners can't read their name on the TV. However, their phone says "You're in" and shows their own name and colour, and the TV shows their coloured initial and the "N in the room" count. Rescanning in the same browser reuses the stored pid, so it reconnects the same player. A duplicate player appears only if the link is opened in a different browser. The effect is cosmetic: it does not block or stall the lobby.

**Scenario:** 15 people have joined. The last three to scan see their bauble but no name on the TV, assume the join failed, and rescan or open the link in another browser (which creates a second player) while the host waits to start.

**Fix:** - Make the crowd fit: `grid-template-columns: repeat(auto-fill, minmax(180px, 1fr))` gives 6 columns and 3 rows for 16 players. Use a smaller bauble (about 84 px) above 12 players.
- Make the names readable on any background: `.elf span { background: var(--night); padding: 2px 12px; border-radius: 12px; }`.
- Cheapest global guard: lower the hills so their tops start below y=990 (`.hill.a { bottom: -400px }`, `.hill.b { bottom: -430px }`).

## F39 [low] TV: with 13-16 players the chain vote list (and the 16-entry reveals) runs past the scene, under the footer and off the stage
`public/games.js:218`, found by frontend, sim

Real, but narrower than reported.

Vote screen:
- Only 15-16 chains are affected (8 rows). At 13-14 chains the vote list fits even with maximum-length labels (bottom y=889).
- During the vote a label never needs more than 2 lines: even 121-character labels fit in the ~775 px column. So the list tops out at about 898 px (bottom y≈972).
- That happens only when at least 7 of the 8 rows hold a label longer than about 59 characters (start + ' → ' + last description). Test bots always produce such labels; short party entries end at y≈912 and do not overlap.
- In that case the lower ~24 px of the last row, part of the second line of chains 15/16, sits under the who-has-answered baubles (y 948-1020, x 343-1577).
- The list never reaches the timer (y 1034) and never goes off the stage during the vote.

Going off the stage happens only on the reveal. The footer is empty then, but the green vote badge narrows labels to about 711 px: they wrap at about 55 characters and need 3 lines above about 107.
- With at least 4 rows holding labels over 107 characters, the second line of chains 15/16 is cut at y=1080 (bottom y≈1108), and a gold winner card there is half cut.
- Only when nearly all labels are near the 60+60 maximum do chains 15/16 disappear completely and 13/14 get cut (bottom y≈1244).

Merged items:
- Letters, 16 entries: the 913-1098 range is accurate, but in the worst case only the last row's bottom padding is clipped. The credits end at y≈1076.
- Sweater rack: credits vanish only with 12 sweaters whose slogans are all near 50 characters (1-2 bottom-row credits land on the hill). With 16 sweaters, even maximum-length slogans end at y=920, just clear of the hill.

On the proposed fix: clamping labels to 2 lines fixes the reveal clipping but not the vote overlap, because 8 rows of 92 px still make 898 px, more than the 836 px available. The vote overlap needs a fit-to-scene scale, or the footer space reserved.

**Scenario:** 16 players vote on 'Which chain was the funniest?'. Chains 15 and 16 are half hidden behind the bauble row. If a few labels run to three lines, chains 13-16 are below the bottom of the TV, possibly including the winner's gold card on the reveal.

**Fix:** - Paginate lists over 8 entries (two screens, or vote on each half).
- Clamp chain labels to two lines: `display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden` on the label span.
- As a safety net, add a fit check to show() in tv.js. After setting innerHTML: `const el = $('#scene').firstElementChild; if (el.offsetHeight > 836) { el.style.transformOrigin = 'top center'; el.style.transform = 'scale(' + (836 / el.offsetHeight) + ')'; }`.

## F40 [low] Colours repeat after anyone leaves the lobby or joins late
`public/tv.js:103`, found by frontend, sim

The bug is real. tv.js:103 (and tv.js:311 for test players) gives each new player record COLORS[players.size % 16] and never checks which colours are already in use. players.size goes down when a lobby 'leave' deletes a record (tv.js:114) and when offline players are removed after a pack (tv.js:300). After that, the next record created gets the colour of the most recently added player who is still there. So you get a duplicate unless the deleted player happened to own that colour.

The most likely trigger at this party is not a new guest but someone reconnecting in the lobby. A phone that gets locked or backgrounded, reloaded, or drops Wi-Fi closes its socket. The relay then sends 'leave' and the TV deletes the player. When the phone reconnects with the same pid, the player is re-created with a colour someone else already has. Reproduced with the real relay and tv.js: Mikko reconnects and gets Juha's #3a86ff, and both phone bars show it. chaos-12 also reproduced exactly: P3 drops in the lobby, the host starts, and Noora joins mid-game with Teemu's #4cc9f0.

Joining late does not cause a repeat by itself. Nothing is deleted during play, and a player who drops and reconnects mid-game keeps their colour. A late joiner only collides if someone was deleted earlier. The wrap-around at the 17th record is real because nothing caps the player count. With 8-16 guests it needs extra records: someone rejoining mid-game under a new pid (another browser, or the in-app browser some QR scanners open), or test players.

Impact: scoring is keyed by pid, and names appear next to every bauble except in the #who footer (who has answered). There, and on each player's own phone bar, two people share a colour and can only be told apart by a small initial. If their initials also match, they cannot be told apart at all.

Fix as proposed: give each new player the first colour no current player has, and remember each pid's colour so it survives being deleted from the lobby.

The merged footer claims are partly wrong:
- Waiting baubles at opacity 0.3 are faint, but the footer row sits mostly on the snow-coloured hill shapes: 13 of 16 discs are 87-100% over them. Against the hills the faded discs are 1.15-1.78:1. The faintest are #4cc9f0, #90be6d and #f2a20c; #7209b7 is the most visible at 1.78. The figures measured against the night background (1.11-1.40) apply only to the 2-3 discs in the middle.
- Correct as stated: the snow-coloured initial on answered baubles (1.71-1.93:1 on #4cc9f0, #f2a20c, #90be6d and #2ec4b6), #d62839/#e5383b being nearly the same colour (ΔE2000 5.0, ΔE 8.1 for #d62839/#c9184a), the red-green confusions, and emoji names giving charAt(0) a lone surrogate.
- In a red-green colour-blindness simulation the worst pairs are #bc6c25/#e5383b (1.9) and #3a86ff/#9b5de5 (3.2).
- The wool luminances (0.108 vs 0.096) are right, but the two swatches still differ by about ΔE 12 in that simulation, so this is only a nit.

**Scenario:** chaos-12: Noora joined mid-game and got Teemu's #4cc9f0; both were on the final board. hostblip-8: Mikko rejoined with Kaisa's #f3722c. over-20: 4 colour pairs repeated.

**Fix:** Assign the first colour that no current player has, and keep a player's colour when they rejoin.

## F41 [low] Drawing limits are enforced silently: the ink stops mid-stroke after 600 points, and the TV drops everything after 8,000 points, stamps included
`public/phone.js:249`, found by frontend, sim

Accurate in substance; the "app froze" consequence is overstated, and the MAX_TOTAL half is even rarer than the reviewer says.

(a) Per-stroke cap, public/phone.js:249. Once a stroke reaches Draw.MAX_STROKE (1,200 numbers = 600 points), pointermove returns silently. The line stops following the finger and no message appears.
- A point is kept for each move of at least 6 units (about 1.8 CSS px on the roughly 300 px easel). At normal scribbling speeds that is nearly every frame.
- In simulated zig-zag fills, the cap came after about 5.5-8 s at 120 Hz and about 10-12.5 s at 60 Hz.
- Nothing already drawn is lost: Draw.clean uses the same MAX_STROKE, so the TV receives the stroke intact.
- Lifting the finger and touching again starts a new stroke immediately. The user sees a hiccup, not a freeze.

(b) Total-points cap, public/draw.js:17 and :153. MAX_TOTAL (16,000 numbers = 8,000 points) is not exported (draw.js:179), and the phone never checks it. In Draw.clean on the TV, `break` drops the stroke that crosses the limit and every later op, stamps included. Stamps placed before that stroke survive. I confirmed this by running the real clean(). The slogan writer's phone and the TV would show the cut-down version.
- Because pointermove fires at most once per frame and the phone auto-sends 1.5 s before time runs out, the limit cannot be reached at 60 or 90 Hz.
  - Sweater round: at most 5,310 points at 60 Hz and 7,965 at 90 Hz.
  - Chimney whispers: at most 4,410 at 60 Hz and 6,615 at 90 Hz.
- At 120 Hz it needs at least 66.7 s of nonstop fast drawing: out of 88.5 s in the sweater round, or 73.5 s in Chimney whispers.

The proposed fixes still make sense:
- Continue a capped stroke as a new op.
- Skip only the over-limit strokes, so later stamps survive.
- Export the limit and show "This drawing is full" on the phone.

**Scenario:** A player fills the sweater with red in one long zig-zag. After about 6 s on a 120 Hz Android (about 10 s at 60 Hz) the red stops appearing under their finger, and they think the app froze.

**Fix:** - When `p.length >= Draw.MAX_STROKE`, start a new stroke op from the last point (if under MAX_OPS) instead of returning.
- Export MAX_TOTAL, keep a running point count on the phone, and show 'This drawing is full' before the TV would cut it.
- In clean(), `continue` past strokes over the limit instead of `break`, so later stamps survive.

## F42 [low] Phone: tapping a vote gives no immediate feedback, so a stalled connection or a changed mind silently loses or miscounts the vote
`public/phone.js:156`, found by frontend

Tapping a vote option (phone.js:156) only calls send(). Nothing changes on the phone, with no disabled state and no mark on the chosen option, until the TV's 'Got it' view comes back via phone → relay → TV → relay → phone. That round trip is near-instant on LAN; no Cloudflare hop appears in the code. The TV keeps the first answer it receives and drops later ones (tv.js:176), and 'Got it' does not say which option counted.

Reproduced: during a 1.5 s stall, tapping 'Sweater 7' and then 'Sweater 3' records 'Sweater 7' while the phone shows only 'Got it'. On a half-open socket (readyState stays 1), send() buffers silently. The vote list stays on screen indefinitely, the vote is lost and the TV times out, with only the player's dim bauble on the TV as a hint.

Correction: the readyState !== 1 drop at phone.js:91 does not silently lose votes in practice. Whenever the socket is closed or connecting, the full-screen veil covers the options, and after a reconnect the TV re-sends the still-open vote.

Fix notes:
- Echo the choice on the confirmation screen, e.g. in tv.js receive(): waitView('Got it', 'You voted: ' + view.options[value]).
- Disable the options on tap.
- For a liveness timeout, do not rely on ws.close(). On a half-open socket the close handshake cannot finish, so onclose can come very late. Instead, detach the old socket's handlers and call connect() directly.
- The underlying half-open problem (a stuck phone in any view, and the TV waiting out the full timer) needs a client heartbeat or a reconnect on visibilitychange.

**Scenario:** On busy office Wi-Fi a voter taps 'Sweater 7' and nothing happens for a second, so they tap 'Sweater 3' instead. The TV counts 7 (or nothing, if the socket was stale), and the voter believes they voted for 3.

**Fix:** On tap, disable all options immediately and mark the chosen one ('Sending...' and a gold border). If no new view arrives within about 3 s, re-enable them with 'Not delivered, tap again' and force a reconnect (`ws.close()`).

## F43 [low] Easel: a second finger hijacks the stroke, Undo is a small target with no redo, and long-pressing a stamp likely opens the OS image menu
`public/phone.js:241`, found by frontend

The core claim is real. There is no per-pointer tracking on the easel (phone.js:229-256): every touch that lands on the canvas starts a new op and becomes `current`, moves from any pointer are appended to it, and any pointerup ends it.

Confirmed by running the real drawView handlers with simulated touches:
- Pinch on the canvas: produces two ops, a dot under the first finger and a stroke that alternates between the two fingers (a hatched zig-zag band). When either finger lifts, the other finger's further movement is dropped. Cleaning up takes two Undo taps. Pinch-zoom elsewhere on the page still works; only on the canvas does it turn into ink, because of touch-action:none.
- Stationary resting thumb: gives a straight stray line from the thumb to the drawing finger, not a zig-zag. It also splits the stroke, and when the thumb lifts, the rest of the line being drawn is not recorded.
- Stamp selected: two fingers place two stamps.

Sizes, measured at 375 px wide:
- Colour dots are 32 px at a 42 px pitch.
- Row 2 is 'Thin pen' (82x34), then 'Undo' (60x34), then the 32 px wool squares, about 10 px apart.
- Undo removes one op per click. A double tap removes two. There is no Redo.

Hitting Undo while aiming at 'Thin pen' needs a miss of about 50 px, so the reviewer's scenario is unlikely. A miss aimed at wool square 1 (about 26 px) is more plausible, but players rarely change the wool. This part is a UX opinion, not a bug.

Long-press on stamps: the stamp <img> elements have default draggable=true, user-select and pointer-events, and nothing sets -webkit-touch-callout or cancels contextmenu. On iOS Safari and Android Chrome, a long press on an <img> normally opens the image context menu (Save/Share/Copy), even inside a <button>. The long press also does not fire click, so the stamp is not selected. This is the expected browser behaviour; I did not test it on a device. A quick drag from the tray does nothing at all. Nothing in the UI explains 'tap a stamp, then tap the sweater', so some players will try dragging.

Every case can be fixed in a few seconds (Undo, close the menu, tap instead). The proposed fixes are fine: track one pointerId, ignore non-primary or concurrent pointers, and add -webkit-touch-callout:none and pointer-events:none on .tray img.

**Scenario:** A player tries to pinch-zoom to draw the reindeer's eyes and gets a thick zig-zag across the sweater. Reaching for 'Thin pen', they hit Undo and lose their last 10 s of knitting.

**Fix:** - Track one pointer: ignore pointerdown while `current` is set (or when `!e.isPrimary`), store its pointerId, and return early in pointermove/pointerup for other ids.
- Make the dots and chips 44 px tall, and move Undo away from the pen and wool controls (or add Redo).
- Add `.tray img { pointer-events: none; -webkit-user-drag: none; }`, `body.phone { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }` and `.phone .field { -webkit-user-select: text; user-select: text; }`.

## F44 [low] TV: the QR code is about 17 cm wide on a 55-inch TV and comes from a CDN with no fallback
`public/tv.js:249`, found by frontend

The QR code is drawn at 8 px per module inside a 300 px canvas (tv.js:216, 241-257; theme.css:241). Every likely join URL gives a version-4 code (33 modules, 264 px): the assumed Slopfest URL `https://santas-party-pack.slopfest.dev/phone.html?room=ABCD` (59 bytes, not 58) and LAN URLs of 44-47 bytes. A short 10.x LAN URL gives version 3 (9 px modules, 261 px).

Size:
- Measured in Chrome at 1920x1080, the dark area is exactly 264x264 px.
- That is 13.75% of the screen width: about 16.7 cm on a 55-inch TV, with modules about 5 mm.
- It is about 10% smaller when the browser is not full screen or a 16:10 laptop is mirrored.
- Typical phone cameras scan it from up to about 2.5-3 m. Further away, people zoom or step closer.
- Joining is a one-time step (phones reconnect by themselves using the room in the URL and the stored pid and name), and several people can scan at once. The cost is a minute of walking up, not a queue.

Proposed fix fits:
- The card's bottom is at y=716 and the scene's content area ends at y=910, so 194 px are spare.
- A 440 px canvas gives 12 px modules, a 396 px code, about 25 cm on a 55-inch TV.

CDN dependency:
- qrcode.min.js is loaded synchronously from cdnjs (index.html:28), with no integrity attribute and no local copy.
- If it is missing, drawQr returns at tv.js:243 with no error. Verified in Chrome: the canvas stays fully transparent, leaving a blank cream gap rather than a visible square. Only the 24 px grey URL and the 96 px room code remain, and nothing tells people to type the address.
- A CDN request that hangs rather than fails fast would also hold up tv.js (it loads after the library), so the TV would show no lobby until the request times out.
- This is unlikely on office internet (Slopfest hosting needs internet anyway), the host would notice it during setup, and the repo shows no sign of a restrictive Slopfest CSP.

**Scenario:** The host asks the people on the far sofa to scan. No phone picks up the code until they walk over, so most of the room queues in front of the TV.

**Fix:** - Draw the QR code at 440 px: set the #qr canvas width/height attributes to 440 and `.join canvas` to 440 px. That gives 12 px modules, about 25 cm, and still fits the 460 px inside the card.
- Put a copy of qrcode.min.js in public/. If `qrcode` is missing, show the short join URL in large text instead of an empty canvas.

## F45 [low] The TV keeps every canvas it has ever painted, so memory grows with every pack
`public/draw.js:139`, found by frontend, sim

The claim is accurate, and the real-browser numbers match or slightly exceed it. draw.js:139 adds every repaint closure to the module-level `waiting` Set. Entries are only dropped at draw.js:135, and that only runs when a stamp Image fires onload (draw.js:23). Those 10 images load once at page load, well before the TV's first render, so every TV canvas (catwalk, both racks, every chimney replay strip) stays reachable for the life of the page, along with its detached scene subtree and drawing data.

Verified in headless Chrome 158 with 16 test players: one whole pack leaves 80 detached canvases alive after forced GC. Chrome's own canvas/ResourceProvider accounting is 36.6 MiB at dpr 1 and 146.6 MiB at dpr 2, plus about 20 MiB and 87 MiB of related canvas resources. A second pack doubles it (160 canvases, 73.3 MiB at dpr 1).

The claim's 12-player figure (27.6 MiB, 57 canvases) corresponds to 11 of 12 sweaters submitted; with all 12 it is 60 canvases and about 29.5 MiB. With 8-10 players, Chimney whispers runs 5 steps (6 canvases per chain), so a pack still leaves 72-90 canvases, about 32-37 MiB at dpr 1. Phones leak the same way, but only 4-6 canvases per pack (a few MB).

Practical impact at this party is small. One or two packs on the laptop driving the TV won't be noticed, and a page reload frees the memory. Risk only appears with many packs on a low-memory smart-TV browser.

The proposed fix works: skip waiting.add when every stamp img.complete is true (also true for broken images), and clear `waiting` after the last load. Alternatively, register only drawings that use a stamp whose image is not complete yet.

The merged phone-side point is a separate, unverified concern. It describes the code correctly: phone.js redraws the whole drawing on every animation frame while drawing, and MAX_TOTAL is neither exported nor enforced on the phone. The predicted lag is an estimate that I did not measure.

**Scenario:** Canvas memory retained per 12-16 player pack at devicePixelRatio 1: 27.6-36.6 MB (57-80 canvases). At the browser TV's dpr of 2 that is about 4x (110-150 MB) per pack, and it keeps growing with each pack. Fine on a laptop, but risky on a smart TV browser.

**Fix:** Only register a repaint while some stamp image is still loading (skip waiting.add when every img.complete), and clear 'waiting' once the last image has loaded.

## F46 [low] Phone landscape and notches: viewport-fit=cover without safe-area padding, and the easel shrinks to about 40vh
`public/phone.html:5`, found by frontend

Real, with small corrections. phone.html:5 sets viewport-fit=cover and no CSS or JS uses env(safe-area-inset-*). In landscape on a notched iPhone the page therefore lays out across the 44-62 px left/right safe-area strips. The bar's bauble sits at x=14-52, all of main's children start at x=16, the first tray stamp is at x=18, and text inside the prompt card, the paper answer buttons (text-align:left) and the textarea starts at about x=32-34.

Content is actually hidden only on the side with the cutout and within its vertical band. On notch models (X to 14) the bauble can be partly covered (about 16 of its 38 px). On Dynamic Island models (14 Pro to 16) the bar sits above the island, but the first character or two of left-aligned prompt, option and textarea text in the island's band are hidden. The right edge has no cutout, and portrait is unaffected.

Canvas: .easel is min(100%, 40vh), and iOS resolves vh against the large viewport. Measured with the real CSS, the canvas edge is about 259-300 px in portrait. In landscape it is 156 px on iPhone 12-14, 157 px on 15/16, 172 px on Pro Max, and about 134 px at Android-like heights. The text-view drawing (.look, 36vh) is about 122-155 px. Lights plus bar take exactly 86 px of a roughly 320-345 px visible landscape height. Rotating to get a bigger canvas thus roughly halves its edge, and the tools, stamps and Done button move below the fold (content about 495-530 px vs about 250-305 px visible).

Rotation does not lose the drawing: it is repainted from normalized 0-1000 coordinates, and the countdown auto-submits. The cost is a few seconds of confusion before the player rotates back. Fix as proposed: drop viewport-fit=cover (Safari then letterboxes with the --night background), or pad .bar and main with max(14px/16px, env(safe-area-inset-left/right)). Optionally add a short-landscape layout that sizes the easel by height.

**Scenario:** A player rotates the phone to draw more comfortably and gets a stamp-sized canvas, with the bauble half under the notch.

**Fix:** - Either drop viewport-fit=cover, or keep it and pad .bar and main with `max(14px, env(safe-area-inset-left))` and the like.
- Add `@media (orientation: landscape) and (max-height: 500px)` that hides .lights, puts the canvas on the left and the tools on the right, and sizes the easel by height (`calc(100dvh - 70px)`).

## F52 [low] 'Needs Node, and nothing else' is not true: the QR library and the fonts load from the internet
`public/index.html:28`, found by deploy

Real, with conditions. index.html:28 loads qrcode-generator from cdnjs as a parser-blocking script, and theme.css:3 @imports Google Fonts on both the TV and the phones. If the TV's browser cannot reach cdnjs and has no cached copy, drawQr returns at tv.js:243. The transparent 300x300 canvas then leaves a blank gap in the join card (not a visible square). The LAN URL (e.g. 192.168.x.x:3030/phone.html) and the room code still show, so players can join by typing them, but the subtitle still says "Scan the code to join." Without the fonts the pages use fallback fonts, which only changes the look.

The claim misses that cdnjs serves the file with max-age about 355 days, immutable. If the TV browser has ever loaded the page online in the same profile (for example, the operator tested it), the QR code and fonts load from cache and render normally offline. I verified this in headless Chromium. The QR code only fails offline in a browser that has never opened the page online.

On first paint: when DNS fails fast (a typical offline router) there is no visible delay. When packets are silently dropped (captive portal or a firewall that discards them), the @import and the CDN script delay the TV's first paint, lobby and WebSocket connection, and the phone's first paint and phone.js, until the requests time out. That was 15 s and 8 s in my simulation; real TCP timeouts can be about 75 s.

The README line is about install dependencies, but local mode still needs internet (or a warm cache) for the QR code. This matters only for local hosting on a network without internet; Slopfest mode is online anyway.

**Scenario:** The operator brings an offline travel router so that phones can reach the laptop. The TV shows a blank QR code, and sixteen people type an IP address by hand.

**Fix:** Copy qrcode.min.js (MIT licence, about 20 KB) into public/vendor/ and load it from there. Host the two font files yourself with @font-face, or load the font CSS without blocking rendering. If qrcode is missing, hide the canvas and enlarge the URL text.

## F53 [low] Every push to main redeploys, which restarts the Slopfest relay mid-party
`.github/workflows/slopfest.yml:5`, found by deploy

Core claim confirmed, with one link resting on the platform design rather than its code.

Trigger and deploy:
- .github/workflows/slopfest.yml:3-5 triggers on every push to main: no paths filter, no workflow_dispatch.
- The platform makes a GitHub release live immediately (backslop src/deploy/service.ts:119-120).

Server restart (design only):
- The platform design (platform-design.md:553) says a new live release stops the game's single server and the next request starts the new one.
- The local platform copy (Nov 16) does not run game servers yet (guide.ts:95; schema.json has no `server` key). The pack's newer workflow and its README approval step suggest the live platform follows the design.

What the pack does when that happens:
- On SIGTERM the relay closes every socket at once (server.js:190-196).
- The TV reconnects after 1 s and keeps all game state; it gets no 'leave'.
- Phones show "Reconnecting / Hold on." and retry every 1 s. A phone that gets back before the TV briefly shows "Waiting for the TV" with a "Change room code" button.
- On the phone's join and hello, the TV re-sends the stored view (tv.js:109, 119). The phone re-renders it with a fresh empty draft (phone.js:188 for drawings, :164 for text), so drawings and text in progress are lost.
- The countdown resumes from the TV's endAt. Answers are lost only if the drop lands near the end of the timer, because the 1.5 s auto-submit sent while offline is dropped.
- A simulation with the real relay confirmed it: 7 strokes became 0, and the TV kept its state.

Side effects:
- The TV keeps the old tv.js and games.js, so a pushed fix does not appear on the TV until it is reloaded, and a reload mid-pack loses scores and the round.
- Phones that reload get the new files. Assets may be served from the edge cache for up to 30 s (serve.ts:25-26).

README order:
- Push first, connect later (README.md:41-43) makes the first run fail with 403 "cannot deploy" (service.ts:57-67).
- This matches the platform's own guide (guide.ts:53, 105). It is a one-time setup hiccup; re-run after connecting.

Risk and fix:
- Only someone with push access to this personal, single-author repo can trigger it.
- Mitigation: don't push during the party, or deploy from a party branch or with workflow_dispatch.

**Scenario:** During round two someone spots a typo on the TV, fixes it and pushes from their laptop. A minute later every phone shows 'Reconnecting', and the drawings in progress are gone.

**Fix:** Connect the Slopfest game to a party branch (and change branches: to match), or add workflow_dispatch: and deploy deliberately. Freeze deploys on the night. In the README, say to re-run the failed first run after connecting the repository.

## F56 [low] One missed drawing in Chimney whispers makes every later step a 75 s step
`public/games.js:175`, found by sim

The claim is real and the mechanism is as described. Any job after step 0 that gets no answer leaves its chain one job off from the rest. That happens if the player draws nothing (empty drawings are never sent), doesn't answer, or drops offline. The step timer is 75 s whenever any job in the step is a drawing (games.js:175, 185). So from the next step on, every step mixes drawing and describing and gets 75 s. The only exception is if that same chain misses again and falls back into line by chance.

The claim is broader than the title says:
- A missed description triggers the same thing one step later.
- A missed start line does not, because Santa fills step 0.
- A miss in the final step has no effect.

Effect by player count:
- 8-10 players (5 steps): a miss at step 2 raises steps 3 and 5 from 45 s to 75 s, up to +60 s.
- 11-16 players (3 steps): only step 3 changes, up to +30 s.

The 75 s is an upper limit, not a fixed length: a step ends as soon as everyone online has answered. In practice, the people describing wait for the one person drawing. If anyone answers nothing, the step runs the full 75 s instead of 45 s.

Simulation of the real games.js, 4000 rounds per case:
- At a 5% miss rate, 71% / 45% / 55% of rounds (8 / 12 / 16 players) get a mixed step.
- With slow drawers that costs about +27 / +12 / +15 s per round on average; with quick drawers about +17 / +9 / +11 s.
- At a 10% miss rate it costs about +42 / +21 / +24 s.

The reviewer's 525.5 s run was an unlucky one. Only the extra 2×30 s on the timers comes from this issue. The rest comes from players who answered nothing, which makes any step run its full timer anyway.

Suggested fix: after step 0, give every missed job a Santa placeholder. Use Draw.doodle('blank') for a missed drawing and a SCENES line for a missed description; draw.js is loaded before games.js, so Draw.doodle is available. This keeps the drawing/describing order and the replay intact. Setting each step's timer by its most common job would instead give the lone drawer only 45 s.

**Scenario:** realistic-8 (each player has a 5% chance per question of not answering): the chain steps ran 45, 75, 75, 75, 75 s instead of 45, 75, 45, 75, 45. The round took 525.5 s: longer than the 489.4 s worst case where everyone uses the full timer, and 105 s longer than typical-8. In realistic-12 and realistic-16 the third step also ran at 75 s.

**Fix:** When a drawing is missed, insert a placeholder so the chain keeps its rhythm: Draw.doodle already exists, or use a 'Santa drew this' stamp. Or time each step by its most common job.

## F57 [low] With 3 players the sweater vote has a single forced option and always ends in a 3-way tie
`public/games.js:123`, found by sim

Confirmed at games.js:123. The ballot removes both the voter's own sweater and the one they captioned. Captioning is a cycle (line 79: the knitter of items[i+1] captions items[i]), so with exactly 3 players who all knit and caption, each voter gets a one-button ballot pointing at the next sweater in the cycle. If all three tap, every sweater gets 1 vote, all three are shown as winners, and everyone gets +200 (100 as knitter, 100 as captioner), so the round does not change the standings. Two exceptions: if a player leaves the slogan box empty, that sweater has no captioner and one voter gets 2 options; if a voter does not tap within 40 s, it becomes a 2-way tie. With N players each ballot has N-2 options, so 4 or more players are not affected, and at this 8-16 player party (6-14 options) it will not happen. It only affects the declared minimum of 3 (slopfest.json) or a 3-person or bot test run. The proposed fix is sensible: below 4 sweaters, exclude only the voter's own knitting, or skip the vote.

**Scenario:** min-3 and min-3-worst: Mikko, Anna and Juha each got a one-button ballot.

**Fix:** Below 4 players, exclude only the voter's own knitting (2 options), or skip the vote.

## F58 [low] Names that start with an emoji show half an emoji as the initial
`public/tv.js:64`, found by sim

bauble() (tv.js:64) and showMe() (phone.js:109) take the initial with name.trim().charAt(0), which is one UTF-16 code unit. If a name starts with a character outside the Basic Multilingual Plane, that unit is a lone surrogate. This covers most emoji (🎅 🎄 🦌 🎁 🍺), flags such as 🇫🇮 and ZWJ emoji; ⭐ ❄ ☃ are unaffected. In Chrome the lone surrogate renders as U+FFFD (a diamond with a question mark) in the player's bauble. The name text beside it is correct.

On the TV this affects every bauble() use: the lobby crowd, the #who answer-tracker footer on every question (tv.js:69, where colour then becomes the only identifier), the scoreboards (tv.js:268), and the wish and letters reveals (games.js:300/305/368). It also appears in the player's own phone top bar. I reproduced this live on port 4157 with '🎅 Elina', '🎄Mikko' and '🇫🇮 Jussi' against 'Tero' and '⭐ Sanna'.

Fix in both files: take the first grapheme with Intl.Segmenter, or the first letter via /\p{L}/u so '🎅 Elina' shows 'E'. Array.from(...)[0] only half-handles flags and ZWJ emoji. On Slopfest, server.js prefers the platform's slopfest_name, so typed emoji names mainly matter in local runs.

**Scenario:** typical-16 with a player named '🎅 Elina': a broken initial in the lobby, the wish reveal and the letters reveal (18 TV scenes) and on 48 phone views. The broken glyph was confirmed on the real TV page in a browser.

**Fix:** Use the first grapheme: Array.from(name.trim())[0], or Intl.Segmenter to handle flags and ZWJ emoji.

## F59 [low] Every TV hiccup tells all phones 'No game is open with the code X' and offers 'Change room code'
`public/phone.js:97`, found by sim

The behaviour is real, with two corrections.

What happens: when the relay sees the TV's socket close, server.js:157-160 sends {t:'tv',on:false} to every phone in the room, with no grace period. phone.js:94-97 always covers the phone's current screen, even mid-round, with a full-screen veil: 'Waiting for the TV', 'No game is open with the code ABCD right now.' and a visible 'Change room code' button (phone.js:46-50). The TV retries after 1 s (tv.js:93). When it is back, server.js:140-142 sends on:true, the veil clears and the TV sends each phone its view again. A test against the real relay and the real phone.js confirmed all of this.

Correction 1, not every TV hiccup: if the TV reconnects before the relay notices the old socket died, the new connection replaces it silently (server.js:138, 158) and no veil appears (verified). The veil appears when the TV page reloads or closes, when the browser or a proxy closes the TV's WebSocket, or when phones reconnect before the TV after a relay restart.

Correction 2, the code does not have to be retyped: tapping the button closes the phone's connection and shows the join screen with the room code and the name already filled in (phone.js:56-57). One tap on Join rejoins with the same pid, so the player keeps their score and place.

Cost the claim misses: the phone's 'leave' is sent while room.tv is null (server.js:164), so after the TV reconnects it still counts that player online. Until they rejoin, every following ask waits its full 30-90 s timer (tv.js:196). If the host leaves this way in the lobby, no phone gets the start buttons.

Proposed fix is reasonable: if the phone has already received a view, show 'The TV lost its connection. Hold on…' and offer 'Change room code' only after about 30 s.

**Scenario:** tvdrop-12: this veil appeared 23 times across the 12 phones during two 3-5 s TV outages.

**Fix:** If this phone has already received a view, say 'The TV lost its connection. Hold on…' and only offer 'Change room code' after about 30 s.

## F60 [low] A chain nobody continued shows up as 'X → X' in the vote
`public/games.js:216`, found by sim

Real, at public/games.js:216. label() joins the chain's first and last entries with " → ". When nobody after the starter adds anything, both are the same entry, so the line is printed twice. A turn is missed when the canvas is untouched (Draw.clean returns null), the text box is empty, or the phone is offline. This happens when the starter wrote the line and also when the starter missed and Santa's fallback line was used ("Santa stuck in the office lift → Santa stuck in the office lift"). The doubled row shows on the TV both during the vote (list(false)) and on the results screen (list(true)). Phone ballots are not affected: they show only "Chain N: <first line>". The scenario's "Chain 10: X → X" therefore mixes formats: on the TV it is a red number badge "10" followed by "X → X". It needs every player after the starter to miss. With 11-16 players (3 steps) that is just the next two players around the circle; with 5-10 players (5 steps) it is four in a row, so it is rare at 8-10. Monte Carlo through the real code: about 11-47% of rounds at 12-16 players, depending on how many people are distracted. Fix as proposed: for a one-entry chain show the line plus "(nobody picked it up)", or leave it out of the vote.

**Scenario:** silent4-16: 'Chain 10: A snowman melting in the server room → A snowman melting in the server room'.

**Fix:** With one entry, show just the line plus '(nobody picked it up)', or leave the chain out of the vote.

## F47 [nit] Phone: `.phone .bar { display: flex }` overrides the hidden attribute, so the bar never hides
`public/theme.css:125`, found by frontend

The claim is accurate. In theme.css:125, `.phone .bar { display: flex }` is an author rule, and it overrides the browser's built-in `[hidden]{display:none}`. Only the veil has a `[hidden]` fix (theme.css:177), so `#bar` is always shown, both with the `hidden` attribute in phone.html:11 and after `joinScreen()` sets `$('#bar').hidden = true` (phone.js:55).

Effects, verified in Chromium:
- **First join screen:** it appears for any guest with no stored or platform name, which on a local run is every first-time guest after scanning `/phone.html?room=XXXX`. Above the form they see a 56px pine strip with an empty red bauble (default `--c`) and no initial, name or score.
- **After 'Change room code':** this button is only offered when the relay reports the TV is gone or the code is wrong. The join form then still shows the previous colour and initial, the name and the score (e.g. 'Testi', '300 pts') until the phone rejoins.
- **Slopfest deploy:** when the platform supplies the name, startup skips the join screen and the bar stays under the 'Joining' veil until it is filled in, so the effect is mostly invisible there.

The impact is cosmetic only: joining and play are unaffected. The fix works as proposed: add `.phone .bar[hidden] { display: none; }`, or a global `[hidden] { display: none !important; }`.

**Scenario:** The first thing a guest sees after scanning is a blank red bauble with no name above the join form.

**Fix:** Add `.phone .bar[hidden] { display: none; }`, or a global `[hidden] { display: none !important; }`.
