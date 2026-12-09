# Review details

Everything the eight reviewers and three skeptics returned, for looking things up. The summary is in [review-ux-ui-fun.md](review-ux-ui-fun.md). Screenshot paths point at the capture in this session's scratchpad. Quoted game text keeps its middle dots, since that's what is on screen today.

Contents: per-round notes, confirmed bugs with evidence, then each reviewer's findings.

## Per-round notes from the three fun reviewers

Ratings are 1 to 5 for this crowd: a Finnish developers' pikkujoulut, 8 to 16 people, glögi in hand.

### Ornament Hash (4, 4, 3)

**a party host, 4/5.** It turns the dead lobby minutes, when people trickle in with glögi, into instant small talk. There are six one-tap questions, the TV shows a live 'Tabs 7, Spaces 1' tally that developers will argue about, and each phone's twin radar sends people looking for their hash twin. The collision check at the start hands out early points and names people on the TV before round one.

- Best: The lobby TV announcing a hash collision between two colleagues while the tally shows the room split on tabs vs spaces.
- Worst: The payoff (office ornament, twins +50, Snowflake Server +100) flies by in 13 s, with cards at 0.2, 3 and 6 s, just as the host wants to start. Nobody learns why the Snowflake is rare. Several bits are near-unanimous in a developer room (dark mode, 'Never' deploy on 23 December), which flattens the tally.
- Change: On the collision-check screen, name the Snowflake Server's rare answers ('the only one who deploys on 23 December') and hold it until the host taps on.
- Change: Swap a near-unanimous bit (dark/light mode) for one that splits a Finnish room evenly, for example joulutorttu star vs pinwheel, keeping MISSION_WORDS out.

**a game designer, 4/5.** Six one-tap cards that are pure Finnish-dev bait (tabs or spaces, pipari, lanttulaatikko or porkkanalaatikko, deploy on 23 December) give early arrivals something to argue about while the room fills. The twin radar and 'Closest pair' push people to walk over to a colleague, which is exactly what an opener should do. The false note is handing out points for a personality quiz that people can re-answer at will.

- Best: The lobby TV naming the closest pair ('Rudolph and Grinch, 1 bit apart'), and two colleagues discovering they are hash twins.
- Worst: The 13-second ornament check at the start is passive, and the +100 for the rarest answers is a head start for answering oddly before anyone has played.
- Change: Replace the points with a social beat: the TV tells each collision to clink glasses, and the rarest answers get at most +50.
- Change: Keep a second set of six cards and rotate them so next year differs.
- Change: Open the check with the most divisive card ('7 of 12 would deploy on 23 December').

**a tipsy first-timer, 3/5.** Six one-tap joke questions are the right warm-up for people walking in with glögi: no rules, nothing to type, and your ornament changes on the TV. The payoff is unclear, though. Nobody is told that twins and rare answers score, and the reveal talks in hex codes, 'hash collision', '1 bit apart' and 'Snowflake Server', which only the developers decode.

- Best: 'This site uses cookies (pipari). Accept all / Reject non-essential': a joke for both Finns and developers that teaches the one-tap phone in two seconds.
- Worst: The check when the game starts: a surprise '+50 Hash collision!' on the phone with no idea what earned it.
- Change: Say in the lobby that twins get +50 and the rarest ornament +100 when the game starts.
- Change: Replace the hex codes on the TV with plain pairs ('Aino and Mikko: twins').
- Change: Retitle 'Snowflake Server' as 'One of a kind' and keep the joke as the subtitle.

### Undercover Tonttu (3, 3, 3)

**a party host, 3/5.** Secret missions ('get your target to say Kubernetes') are a classic mingling mechanic, and the hold-to-reveal phone view keeps them secret. But the pack gives them no room: 3.5 s title cards, 6 s scoreboards and mostly heads-down rounds. Missions succeed by luck, and the host has to stop and verify each claim.

- Best: The final debrief listing every mission with a tick or a cross, when the room realises why someone kept steering the chat to pineapples.
- Worst: The 20 minutes between the briefing and the debrief, with no moment to talk. The 8-player capture ended '0 of 8 secret missions completed'.
- Change: Add a 60–90 s 'glögi break: Tonttu hunting season' card halfway through, showing how many missions are done, and give the host a hold button.
- Change: Show the live mission count on every 'Scores so far' screen so people remember to hunt.

**a game designer, 3/5.** A secret word mission that runs all game is the right idea for a mingling crowd, and the debrief before the final board is a great closer. But the pack never pauses for talk. Each word pays a flat 200, and the list mixes free points at a developer party (Jira, Python, Linux, Kubernetes, Excel, printer) with near-impossible ones (flamingo, kangaroo, volcano, lasagne).

- Best: Someone shouting 'Tonttu!' mid-round, and the debrief revealing who spent the night trying to make whom say 'flamingo'.
- Worst: Holding 'kangaroo' while a neighbour collects 200 because their target said 'Jira' unprompted; the host also has to stop playing to check every claim.
- Change: Tier the words (easy 100, hard 300) or drop the words developers say anyway.
- Change: Add a 2-minute glögi refill break halfway, with a missions-completed counter on the TV.
- Change: Show 'Missions completed: N' on every Scores so far screen.

**a tipsy first-timer, 3/5.** A secret word mission ('Nokia', 'ABBA', 'moose (or hirvi)') makes the whole evening a game and needs no phone skills, and the debrief is a guaranteed laugh. It depends on people remembering it, though: the intro is 45 s of reading, 'Got it' can be tapped without ever seeing the word, nothing reminds you later, and the busy host has to check every claim.

- Best: The mission debrief ('Frosty → Tero: Jira'): the room finds out who was trying to trick whom.
- Worst: The intro: a four-point rule card on the TV and a hold-to-see card on the phone. The tipsy player taps 'Got it' and never learns their word.
- Change: Enable 'Got it' only after the card has been held once.
- Change: Show '🕵 Your mission is still on: hold to peek' on every 'Scores so far' phone screen.
- Change: Make the host's award one tap: the claimer's name appears at the top of the 🕵 Tonttu! sheet.

### Gift Race Condition (4, 3, 4)

**a party host, 4/5.** A one-minute co-op opener that forces a reserved room to talk out loud: everyone taps COMMIT once, and two taps within 0.45 s tip the sleigh. The release notes then blame the culprits by name, which is teasing gold for this crowd.

- Best: The sleigh tipping over and 'git blame: Grinch (2)' putting a colleague's name on the TV.
- Worst: After two conflicts, the mutex bounces any tap within 1 s before the 0.45 s clash check runs. Attempt 3 can't fail, so the finale is a formality.
- Change: Let attempt 3 run without the mutex so the room has to count off out loud; bring in the mutex only after a third conflict.
- Change: Keep the git blame screen up longer, and show 'You broke the build' on the blamed phones.

**a game designer, 3/5.** Twelve developers trying not to tap at the same moment makes for good, tense silence, and the release notes with git blame are the best dev joke in the pack. But everyone scores the same, and after two conflicts the mutex makes a clash impossible, so the attempt that should be the climax is a formality.

- Best: The release notes naming the culprits: 'git blame: Grinch (2), Mrs Claus, Frosty'.
- Worst: Attempt 3 under the mutex: everyone waits a second between taps and the sleigh always ships.
- Change: Shrink the clash window per attempt (450, 300, 200 ms) instead of adding a mutex.
- Change: Pay by attempt (300, 200, 100) and take 20 off each blamed player per conflict.

**a tipsy first-timer, 4/5.** Tap once each, and not at the same time as anyone else: the classic count-to-twenty party game. You understand it by watching, and since it is cooperative, nobody is bad at it alone. It goes flat after two conflicts, when the mutex removes all risk, and the git log on the TV is noise to non-developers.

- Best: Two people tapping in the same half second and the sleigh tipping over, with both names on the TV.
- Worst: Attempt 3 with the mutex: you can't fail, so it is just waiting your turn.
- Change: Bring in the mutex after three conflicts, or narrow the window instead of locking.
- Change: Show a big 'CONFLICT! Aino + Mikko' banner instead of the shell log.
- Change: Make the presents-loaded counter the biggest thing on the screen.

### Ugly sweater (4, 4, 4)

**a party host, 4/5.** Stamps on a sweater template make drawing easy even after glögi, and passing your sweater to the next knitter for a slogan produces 'who wrote THAT on my sweater?'. The 4.5 s-per-sweater catwalk is a real shared TV moment, and votes pay the knitter and the slogan writer alike.

- Best: The catwalk, then the rack crediting 'Knitted by X, slogan by Y' next to the vote counts.
- Worst: About 2.5 minutes heads-down (90 s drawing plus 50 s slogans) with a static TV before anything appears. At 7–8 sweaters the bottom row's credits fall off the screen (w1-067).
- Change: Fill the TV rack with sweater silhouettes as they are submitted, unveiled at the catwalk, and cut drawing to 70 s.
- Change: Fix the two-row reveal so every credit fits above the snow hills, then spotlight the winner full-size with both names.

**a game designer, 4/5.** Drawing on phones is a sure laugh, and having someone else write your sweater's slogan creates jokes nobody planned. It is the strongest comedy round in the pack, held back by its length in big rooms and a reveal layout that cuts off the credits.

- Best: The catwalk: a lovingly drawn reindeer sweater arriving with a slogan its knitter never saw coming.
- Worst: 90 seconds of two-handed drawing with glögi in hand, a 72-second catwalk with 16 players, and a reveal rack that drops 'Knitted by..., slogan by...' off the screen for 5-8 sweaters.
- Change: Fix the rack so the credits fit (240-px tiles from 5 sweaters up).
- Change: Show two sweaters per catwalk slide above 8 players.
- Change: Draw for 75 s with a loud 15-second warning.

**a tipsy first-timer, 4/5.** Drawing needs no English and bad drawings are funnier than good ones, so the tipsy non-gamer is on equal terms with everyone. The catwalk, each sweater 4.5 s on the big screen with a slogan someone else wrote, gets a real laugh from the room. With 5–8 sweaters, though, the reveal cuts off the names, and only 6 ready-made slogans means the idea button repeats itself.

- Best: The catwalk: your sweater on the TV with a slogan you didn't write.
- Worst: The reveal with 5–8 sweaters, where the bottom row's 'Knitted by …, slogan by …' runs off the TV (w1-067).
- Change: Size the rack by the number of rows as well, so two rows fit with their credits.
- Change: Have 20+ slogan ideas, dealt without repeats.
- Change: Send each knitter their vote count on the phone ('Your sweater: 3 votes, +300').

### Merry Merge Conflict (5, 4, 3)

**a party host, 5/5.** The best party round in the pack. Presents sit on the TV, you have 12 s to grab one and can switch until the bell, and pile-ups rip the present in front of everyone. People bluff and shout across the room, the mystery box, quorum sack and Krampus add twists, and payouts wait for the reveal, so the phones spoil nothing.

- Best: The smallest-to-biggest reveal with a drumroll, ending on five baubles piled on the big present as it rips.
- Worst: It is off by default. And the doubled final grab let one player take 670–850 points in 3.5 minutes in the sims, enough to outweigh the rest of the evening.
- Change: Turn it on by default.
- Change: Make the final grab x1.5, or scale values so the round tops out around 400–500 points.

**a game designer, 4/5.** This is the best actual game in the pack: simultaneous grabs shown live on the TV, switching until the bell, bluffing, peeking at the ? box, and one new rule per grab. It creates real table talk ('I'm on the 400, get off it!'). However, the doubled final grab makes it the biggest score swing in the pack.

- Best: The piles shifting in the last seconds before the bell, then the Krampus box drumroll.
- Worst: The x2 final grab: in w1 Tero went from 8th to 2nd with +850 in this one round.
- Change: Make the final grab x1.5, or cap the round at about 400 per player.
- Change: Put it in the default lineup in place of Light Up the Tree or Large Elf Model.
- Change: Use two-letter initials on the piles when names clash.

**a tipsy first-timer, 3/5.** Grab a present and hope nobody else did is a great tipsy mind game ('everyone will go for the 500, so I'll take the 150'), and the reveal from smallest to biggest, with a drumroll, builds well. But each of the six grabs adds a rule (twins, mystery box with peekers, quorum sack, Krampus box, double final) to read inside 12–14 s, and one lucky player can bank +850 and decide the pack.

- Best: The drumroll on the biggest present, and four elves ripping the same 150 ('Biggest pile-up').
- Worst: Grab 4: reading in English what a quorum sack or Krampus box does, against a 12 s timer.
- Change: Four grabs with a single twist (the mystery box).
- Change: Cap the round at about 400 points per player.
- Change: Show each new twist on its own for 5 s before the grab timer starts.

### Santa's Stopwatch: Hold the candle (4, 3, 4)

**a party host, 4/5.** It takes 30 seconds, everyone plays at once, and the candles burn live on the TV, so the room can see who is still holding and count out loud. The results timeline and podium give a quick round of name-and-shame.

- Best: The last two candles still lit after 7 s while the room counts 'eight, nine...'.
- Worst: Once you let go there is nothing to do, and the axis end label wraps ('10.00 / s').
- Change: Fold 24.12 into this round as a second leg instead of playing it separately.
- Change: Add white-space: nowrap to .timeline .axis span (theme.css:475).

**a game designer, 3/5.** A 25-second palate cleanser with a lovely TV touch: each held candle lights up and goes out on release. There is no decision to make, and the reveal shows every result at once, so the closest call gets no drumroll.

- Best: The row of candles on the TV going out one by one, and the one that burns out because someone held on too long.
- Worst: Seven silent seconds of holding a phone, then every result at once on a dot plot whose right axis label wraps onto two lines.
- Change: Reveal from furthest to closest, with the winner last.
- Change: Merge the candle, the star and 24.12 into one Santa's Stopwatch round with three short tests.

**a tipsy first-timer, 4/5.** Press, hold, count to seven, let go: no reading, 25 seconds, and the timeline of everyone's baubles around 7.00 is clear at a glance. Being bad at it is fine, because 'Most impatient' is a badge, not a shame. It is thin on purpose, which is right for a palate cleanser.

- Best: The timeline reveal: a cluster around 7.00 and one person who let go at 4.
- Worst: The +50 bonus goes to almost everyone (7 of 8 within half a second), so it means little.
- Change: Tighten the bonus to ±0.25 s.
- Change: Keep the TV candles that burn in the player's colour while they hold, so the room can heckle.

### Santa's Census (4, 4, 5)

**a party host, 4/5.** Anonymous YES/NO confessions about office life ('ever saved a file called final_final_v2?', 'muted yourself on a call just to sigh?') plus a guess of how many said yes is the most social content in the pack. People laugh, then accuse each other. The YES elves counting up to a drumroll over a ruler of everyone's guesses is great TV, and 25 s per question keeps it snappy.

- Best: The count-up stopping just short of the room's guess, then 'The room guessed 7.2 on average. It was 5.'
- Worst: Each phone shows its points and the YES count (for example '+50, 9 of 12 said YES') the moment the count-up starts; w2-018 vs w2-019 caught the TV at 2 of 9. Whoever looks down kills the drumroll for everyone.
- Change: Send phone results and scores when the count lands (total + 0.6 s), not when it starts.
- Change: Let the host hold 'Santa's verdict' for banter, and consider 5 questions instead of 6.

**a game designer, 4/5.** Anonymous yes-or-no confessions about developer sins are the perfect icebreaker for a reserved Finnish room, and guessing the count gives everyone a stake. The count-up of lit baubles is the best drumroll in the pack, which is exactly why the phone spoiler hurts.

- Best: Baubles lighting one by one until the ruler lands on someone's exact guess.
- Worst: Every phone already shows '+50, 9 of 12 said YES' while the TV is still counting (w2-018 vs w2-019), and this happens six times in a row.
- Change: Send the phone results after the count-up, as Rooftop Run already does.
- Change: Ask 5 questions instead of 6.
- Change: Make a moment of 0 or 1 YES ('One of you has done this. We will not ask.').

**a tipsy first-timer, 5/5.** The best fit for this crowd: one short office confession ('Have you muted yourself on a call just to sigh?'), one anonymous tap, one number to guess, and then the whole room watches the YES lamps light up one by one. No skill, no writing, and nobody is exposed. Its one flaw is real but easy to fix: the phones show the final count before the TV gets there.

- Best: The YES lamps lighting one at a time while the room reacts to each one.
- Worst: Phones showing '+50 · 9 of 12 said YES' while the TV is at 2 lamps (w2-018 vs w2-019), so someone shouts the answer.
- Change: Send the phone results after the count-up ends.
- Change: Ask 5 questions instead of 6 to leave the room wanting more.

### Chimney whispers (2, 2, 3)

**a party host, 2/5.** Write-draw-guess telephone is a proven format, but here it means about three minutes of silent writing and drawing (45 s text, 75 s drawing, no stamps) with a static TV. Above 10 players each chain has only 3 links, so a sentence becomes one drawing and one guess, not enough drift for the joke to build.

- Best: A drawing shown next to the confident, wrong description it produced.
- Worst: The replay walks every chain one link at a time (3–4 s per link plus 2.5 s per chain), then the room votes on text labels ('first -> last'). The round took 6–7.4 minutes in the sims.
- Change: Always use 5 links by splitting the room into chains of 5.
- Change: Replay only the 3–4 most-drifted chains, and vote on thumbnails.

**a game designer, 2/5.** Draw-and-describe telephone is a proven party format, but here it runs 6-7 minutes and repeats Ugly sweater's drawing. With 11-16 players a chain is only write, draw, describe, so there is almost no drift, and drift is the whole joke.

- Best: A drawing misread into something absurd during the replay.
- Worst: Sitting through the replay of 12-16 three-step chains, then voting on pairs of first and last lines.
- Change: Split 11+ players into two groups so every chain gets 5 steps.
- Change: Replay only the 6 chains with the most quick thumbs-up.
- Change: Pay every link the same (today the starter gets double).

**a tipsy first-timer, 3/5.** Telephone pictionary is a proven party hit, and drawing needs no English. Here it runs 6–7.4 min, and rooms of 11 or more get only 3 links per chain, so the drift that makes it funny never builds, while the replay walks through every chain one at a time. The phone vote shows only each chain's first line, so you vote from memory.

- Best: A chain where 'Rudolph reviewing a pull request' comes back as something unrecognisable.
- Worst: Watching chain 11 of 16 replay step by step, with no stake in it.
- Change: Give big rooms 5 links by splitting them into two circles.
- Change: Replay each chain as one slide with all steps side by side.
- Change: Put the final drawing on the phone's vote buttons.

### Rooftop Run (4, 4, 3)

**a party host, 4/5.** Push-your-luck for the whole room: everyone rides, a wrong answer drops you and your sack, and the TV announces who jumped off, so people tease the chickens and cheer the gamblers. The numbers roll for 2.4 s before landing, the phones wait for it, and fallen riders keep guessing from the snowbank, so nobody sits idle.

- Best: Christmas Eve at double value with full sacks: the roll lands and half the sleigh falls off together.
- Worst: It is off by default. A rider who doesn't answer keeps the sack, exactly like jumping, and tied award names truncate to 'Ton...', 'Cup...' (w2-126).
- Change: Turn it on by default.
- Change: Make dozing count as a fall (or bank half) so the jump stays a real decision, and let tied award names wrap.

**a game designer, 4/5.** Push-your-luck for the whole room at once: every roof asks 'stay or jump', and the rolling numbers make each reveal loud. It is the best tension engine in the pack, but a lone survivor takes the entire pile.

- Best: One rider left on the sleigh, the room shouting 'jump!', and the two numbers rolling up.
- Worst: Cupid alone banking 127 presents for 450 points in w2, a lead nobody caught; once you fall, snowbank guesses earn only 1 present (40 points).
- Change: Share the pile as pile / max(right, 3), so a lone survivor gets a third.
- Change: One normal ride plus Christmas Eve, instead of two plus Christmas Eve.
- Change: Make snowbank guesses worth 2-3 presents so fallen players stay invested.

**a tipsy first-timer, 3/5.** 'Which started first: air defence tracking Santa or Sputnik?' with rolling numbers is a nice light quiz with one big tap per roof, and the snowbank keeps losers guessing. But the rules pile up (sack, shared pile, jump off to bank, snowbank guess, double on Christmas Eve, √ points), and one lone survivor's sack (Cupid, 127 presents ≈ +450) dwarfs everyone else's +90.

- Best: The numbers rolling up on both cards while the sleigh dumps half the room into the snowbank.
- Worst: Deciding whether to 🪂 jump off without understanding what 'presents shared by the survivors' means.
- Change: No jump-off in ride 1; introduce it in ride 2.
- Change: Rename '/dev/null' to 'Snowbank'.
- Change: Cap the points from one sack (e.g. 250).

### Light Up the Tree (3, 3, 4)

**a party host, 3/5.** It is the only round that gets people off their phones and moving: 'first to bring a sock to the TV table' means colleagues hopping on one foot, the loudest laugh you can buy. But it rests on the host, who judges by picking a name from every player in the room while a crowd waves items, and on items the venue may not have.

- Best: The sock: half the room pulling one off and racing to the table.
- Worst: An item nobody has (a laptop at a restaurant, an empty Vichy can, an unused nicotine pouch) leaves the room waiting up to 75 s unless the host taps 'Nobody brought it'. The host can't run and judge at the same time.
- Change: Let runners tap 'I'm at the table!' and give the host a one-tap confirm on the first claimant; skip automatically after 30 s with no claim.
- Change: Use items any venue has (a left shoe, a glögi mug with a raisin in it, something with the company logo) and drop the nicotine pouch.
- Change: Mark it as an office-venue round and leave it off by default elsewhere.

**a game designer, 3/5.** It is the only round that gets people off their chairs, and a sprint for a sock or a laptop gets big laughs. But seat position decides most items, the host spends the whole round refereeing from a 17-name list, and each item can wait 75 seconds.

- Best: Someone peeling off a sock and racing to the table by the TV.
- Worst: The host cannot compete (and can even pick themselves), and the sims ran 4-5 minutes against the picker's 3.
- Change: The winner of each item judges the next one, and the judge is never an option.
- Change: Three items of 40 s each.
- Change: Replace seat-luck items with creative ones ('something red', 'the oldest phone in the room') and drop the nicotine pouch.

**a tipsy first-timer, 4/5.** The only round that gets people off their chairs: an item appears on the TV, everyone scrambles to the table, the judge picks the winner. There is nothing to read beyond 'Bring a sock!', and losing is as funny as winning. But the host is stuck judging and can't play, and an item nobody has stalls the room for up to 75 s.

- Best: Eight people hurrying to the table with socks while trying not to spill their glögi.
- Worst: 'Bring an unused nicotine pouch!': most of the room can't take part, and everyone waits for 'Nobody brought it'.
- Change: Replace the nicotine pouch with something everyone carries (a receipt, a key ring, a pipari).
- Change: Cut the judge's time to about 30 s, with an automatic 'Nobody'.
- Change: Let each item's winner judge the next item, so the host can play.

### Memory Leak (3, 3, 3)

**a party host, 3/5.** It is one of the few moments when every head is up at the TV at once, and the 6–7 s flash followed by 'Garbage collected, 0 bytes reachable' is tense. The 404 trick question and calling the lowest score 'Most efficient garbage collector' are proper developer jokes.

- Best: '404: dog not found' stamped over a picture whose only animal is a cat.
- Worst: Everyone already holds a phone, so a photo of the TV beats the round. After the flash it is a quiet private quiz: nine questions at about 14 s each.
- Change: Flag phones whose page went to the background during the flash and name them on the TV ('Comet tried to cache it').
- Change: Cut to 2 questions per picture.

**a game designer, 3/5.** Clean, readable pictures and a satisfying spotlight reveal, with good trick questions ('404: dog not found'). But it is nine near-identical cycles of solo recall, with no reason to interact with the room.

- Best: The spotlight landing on the toy train while the room insists it was red (5 of 8 said red).
- Worst: Questions 7 to 9 feel exactly like questions 1 to 3: about 3 quiet minutes.
- Change: Two questions per picture.
- Change: One 'what changed?' picture shown twice with a difference.
- Change: A double-or-nothing confidence tap on the last question.

**a tipsy first-timer, 3/5.** Look at a picture for six seconds, then answer 'how many elves?': easy to grasp, and the picture is on the TV, so there is little to read. The '404: dog not found' trick question is a good laugh. But the wording turns on you: a wrong answer says 'Leaked', the best player is crowned 'Biggest memory leak', and the worst is named on the TV.

- Best: The trick question with the '404: dog not found' stamp.
- Worst: 'Most efficient garbage collector: Tero, 1 of 9.' The last-place player named in front of colleagues.
- Change: Drop the worst-player line, or make it nameless.
- Change: Phone copy: 'Remembered! +50' / 'Forgotten'; TV: 'Best memory'.
- Change: Match the rules to the timing (the first picture shows for 7 s, the rules say 6).

### Santa's Stopwatch: Catch the falling star (3, 3, 4)

**a party host, 3/5.** It takes 30 seconds, everyone plays, and the results screen ('p50 314 ms, p99 362 ms, 3 of 8 met the 300 ms SLO') is one of the best developer jokes in the pack. But during play the TV shows only the rules card while everyone stares at their own phone.

- Best: The results timeline with the gold 300 ms SLO line.
- Worst: 30 silent, heads-down seconds. Winning margins are tens of milliseconds, within the touch-latency differences between phone models.
- Change: Drop each player's tries onto the TV timeline as they arrive, so the room watches the race.
- Change: Play it back to back with the candle as one stopwatch block.

**a game designer, 3/5.** About 30 seconds, three taps, done, with the funniest reveal copy for developers (p50, p99, SLO). But the TV shows nothing while people play, and with results tens of milliseconds apart the phone matters as much as the player.

- Best: 'p50 314 ms, p99 362 ms, 3 of 8 met the 300 ms SLO.'
- Worst: The round itself: everyone stares at their own phone in silence.
- Change: Show each catch landing on the TV live.
- Change: Score by bands (under 250, 300, 350 ms) so device latency matters less.

**a tipsy first-timer, 4/5.** Tap when the star appears, three tries, the middle one counts: understood in two seconds, and the 999 ms penalty for jumping the gun is a nice jolt. Quick, and nobody has an advantage. The results line (p50, p99, SLO) is a joke only the developers get.

- Best: The flinch, and the 999 ms of shame for tapping too early.
- Worst: 'p50 314 ms · p99 362 ms · 3 of 8 met the 300 ms SLO (+50)': meaningless to half the room, and the phone header said '8th of 8' right above '+150 · 2nd of 8'.
- Change: Lead with 'Under 300 ms: +50' and keep the SLO joke small.
- Change: Fix the stale rank in the phone header.

### Korvatunturi's Casino (2, 3, 2)

**a party host, 2/5.** A clever calibration game for data people, and the log-axis reveal of everyone's error bars is good TV. But each of five questions needs three phone decisions in 40 s (a number on a keypad, an error bar, a bet chip). That is too much arithmetic for glögi o'clock, and it lasts 5 minutes.

- Best: The reveal: everyone's bar on a log axis and the truth line dropping in.
- Worst: Phones say 'the truth was outside your bar' before the truth lands on the TV. Famous numbers (187 888 lakes, 1066, 2 048 words) let an all-in Star bet hit the 800-point cap in one question.
- Change: Play three questions, guess plus error bar only, with a fixed 50% bet.
- Change: Cap the cash-out near 300, and send phone results when the truth lands at 1.8 s.

**a game designer, 3/5.** Estimates with error bars are made for developers, and the calibration report lands. But each question needs a keypad entry, a bar and a bet within 40 seconds, glögi in hand, and the 800-point cap lets one lucky Star decide the night.

- Best: The range chart showing everyone's bars against the truth, and a Star hit (Frosty +324 spirit on 1066).
- Worst: The three-step phone input, and the Sleigh's plus or minus 100 years covering 11 of 14 year answers for a free x1.2.
- Change: Three bars instead of five.
- Change: Cap the round at 400 points.
- Change: Sleigh at plus or minus 50 years on year questions.

**a tipsy first-timer, 2/5.** The facts are good and the reveal (everyone's bars against the truth) is clever, but for a tipsy non-native this is the hardest round in the pack: a rule card of about 60 words, error bars written as '÷2 to ×2' and '±25 %', three steps on the phone within 40 s, and bets as a percentage. Never betting is the best strategy, so the people who play along are punished.

- Best: Someone's ×10 star bar landing on 1066: +324 ✨.
- Worst: Cash-out: most of the room ends with 30–40 points after five minutes of maths, below anyone who never bet (w3-086).
- Change: Cut it for this crowd, or make it one tap among five ranges with a fixed bet.
- Change: Score hits only, so playing never costs you.
- Change: Replace the rule paragraph with one worked example.

### Secret Santa from hell (3, 2, 2)

**a party host, 3/5.** The monkey's-paw premise produces the funniest writing in the pack, and the wisher's double vote ('Tonttu's pick') puts a colleague's taste on display. But it is the longest round (7–7.5 minutes in the sims, labelled 6). Each player writes a wish plus 2–3 catches, and the read-vote-reveal loop repeats up to 8 times while the catch writers sit out.

- Best: 'I wish my tests were green' answered with 'You get it, and so does everyone you dislike.'
- Worst: Wishes 5 to 8: the same 40-second loop again, with the writers staring at 'Sit this one out'.
- Change: Cap it at 5 wishes and one catch per player.
- Change: Let the wisher alone pick the winner and read the catches aloud, instead of a room vote.

**a game designer, 2/5.** Twisted wishes are a good comedy prompt, but everyone has to write a wish and two or three catches in English, followed by up to eight separate 30-second votes. It takes 7-7.5 minutes, and for every wish you wrote a catch for, your phone says 'Sit this one out'.

- Best: A perfect catch ('You get it, and so does everyone you dislike') winning the wisher's double vote.
- Worst: The eighth wish's vote, with three people sitting out and the room's energy gone.
- Change: One catch each on four wishes.
- Change: One gallery vote at the end instead of a vote per wish.
- Change: Or cut it: Letters to Santa does the same job in a third of the time.

**a tipsy first-timer, 2/5.** The idea is funny and the wisher's double vote is a nice touch, but for non-native writers it is four witty English one-liners against 50 s timers (a wish and 3 catches, with no idea button for catches), followed by up to eight votes in a row. It runs 7–7.5 minutes against a 6-minute label.

- Best: The wisher's pick: 'You get it, and so does everyone you dislike. Rudolph · Tero's pick.'
- Worst: The third catch: another blank box, another 50 s, and you've run out of jokes.
- Change: One catch per player and at most four wishes.
- Change: Add 'Santa's idea' to the catch box.
- Change: Say on the prompt that any language is fine.

### Reindeer Derby (3, 3, 2)

**a party host, 3/5.** Betting five carrots with live odds and a double-paying dark horse gives the three quarters of the room who aren't riding a stake in each heat. But during every leg the TV shows only reindeer jogging in place and 'You see it after', so the bettors can't follow or shout.

- Best: The 'Bets closed' board with odds and the dark-horse badge, then the reindeer leaping as the right answer lights up.
- Worst: Three blind 10 s legs per heat, about 2 minutes in all. Each player rides once, about 30 s of action in 5.5 minutes.
- Change: Show the question and options on the TV during the leg; backers will shout help and rivals will shout wrong answers.
- Change: Run 3 heats when there are 10 players or fewer, and name the rider first ('Vixen wins on Cupid').

**a game designer, 3/5.** The live tote board, with odds moving as carrots go down and a dark horse at 18x, creates real cheering. But during each leg bettors see only 'The riders have the question on their phones', so most of the room watches still reindeer, and one dark-horse bet can pay up to 300 points.

- Best: Bets closing with a dark horse at 18x, and then that horse winning.
- Worst: Watching nothing happen through three 10-second legs; Vixen's 43 tipster carrots (430 points) decided w4.
- Change: Show the question on the TV and move each reindeer the moment its rider locks in.
- Change: Cap winnings at 15 carrots per heat.

**a tipsy first-timer, 2/5.** Racing reindeer and a betting board are a fun picture, and riding with '17 carrots on Rudolph' is a real moment of pressure. But you ride once (30 s of questions) in a 5.5-minute round, and the rest of the time you bet in 15 s on odds like 3.2× and 'Dark horse ×2', then watch reindeer move while the TV hides the question. Miss the bet window and you sit the heat out.

- Best: The photo finish when the dark horse wins and pays double.
- Worst: Legs where the TV says 'The riders have the question on their phones. You see it after.', 30 s per heat of watching something you can't follow.
- Change: Show the question on the TV during the leg so the room can shout.
- Change: Put the carrots on the favourite automatically if nobody tapped.
- Change: Play two heats with more riders each.

### Large Elf Model (3, 3, 3)

**a party host, 3/5.** AI satire this crowd gets instantly: probability bars, a rising temperature dial and a HALLUCINATION stamp, and at the end the TV reads the result aloud in a deep voice. But it takes 16 twelve-second typing turns plus two votes. With unique words paying double and temperature climbing to 1.8, picks are close to random and the output is word salad.

- Best: The text-to-speech read-out of the finished 'release notes'.
- Worst: Turns 10–16: heads-down typing for a sentence that has already stopped making sense ('Rudolph now tonttu tinsel with forever rollback tonttu elves...').
- Change: Use one opening of 10 words at 8 s per turn.
- Change: Cap temperature near 1.2, pay every author of the chosen word, and make HALLUCINATION a +50 bonus.

**a game designer, 3/5.** An LLM parody is the right joke for developers in 2026, and the text-to-speech reading, with words lit in their authors' colours, is a great payoff. But the round is 16 identical 12-second word prompts (about 4.7 minutes), and since every phone gets different random chips, the votes scatter and the text usually reads as word salad.

- Best: The model reading its finished text aloud, and the HALLUCINATION stamp when a lone word wins.
- Worst: Prompt 12 of 16: picking a word to follow 'Yesterday I the elves again accidentally refactored forever'.
- Change: Give everyone the same chips each turn so popular words can emerge.
- Change: One text of about 10 words instead of two of 8.
- Change: Drop the glue-word chip and offer '.' only at the end.

**a tipsy first-timer, 3/5.** A developer in-joke that also works for everyone else thanks to the chips: you can tap a word instead of typing, and the text-to-speech reading at the end gets a laugh. But 2 × 8 words at about 15 s each is 4–5 minutes. With 12–16 players most words are unique ('other 51%'), so the text turns into word salad, and the phone never says whether your word made it.

- Best: The model reading the finished nonsense aloud, each word lit in its author's colour.
- Worst: Words 4–7 of the second text: the same screen, the same 12 s, and no idea whether you are scoring.
- Change: One opening of 8 words, or two of 5.
- Change: Tell the author on the phone: 'Your word ‘kinkku’ made it! +50'.
- Change: Make popular words more likely early on, so the sentence holds together before the temperature rises.

### Santa's Stopwatch: 24.12 (2, 2, 3)

**a party host, 2/5.** It is the candle again with a longer silent wait: start, the clock hides after 5 s, stop at 24.12. That is about 25 s of everyone counting in their heads in front of a static rules card, then a results timeline.

- Best: 'Most impatient: Dasher, Most patient: Cupid' on the results.
- Worst: It duplicates Hold the candle, and nothing happens on the TV while it runs.
- Change: Merge it into Hold the candle as a second leg, or show on the TV which baubles are still running.

**a game designer, 2/5.** This repeats the candle at three times the length: tap, then count 24 seconds in silence. The 1-second 'near' band is so generous that 12 of 15 got the bonus in the 16-player run, so it barely separates anyone.

- Best: The 'Most impatient' and 'Most patient' call-outs.
- Worst: Twenty-four seconds of everyone silently counting at their phones.
- Change: Cut it, or make it the candle's second attempt.
- Change: If kept, tighten 'near' to 0.3 s.

**a tipsy first-timer, 3/5.** Simple and works for everyone, and the timeline clusters nicely around 24.12. But 24 seconds of silent counting is long at a party, it repeats the candle, and the hurry rule can end it while you are still counting.

- Best: The timeline with most baubles within a second of 24.12, plus 'Most impatient' and 'Most patient'.
- Worst: 'Time is up · Your stopwatch was still running' (w4-122): cut off because three quarters of the room had already finished.
- Change: Turn off the hurry rule for stopwatches.
- Change: Play it instead of the candle, not as well as.
- Change: Consider a shorter target such as 12.24.

### Letters to Santa (4, 4, 4)

**a party host, 4/5.** Everyone writes one 70-character ending, and the TV shows them big, one at a time. It is a reliable Quiplash-style laugh that fits in 2–3 minutes as a closer: one prompt, one vote, done.

- Best: A strong ending landing alone on the big card and the room laughing before the vote.
- Worst: The letters are read silently. With more than 8 letters the reveal shows only the top 6, so authors with one or two votes are never credited; w4-145 showed 11 of about 16 votes.
- Change: Read each letter aloud with the Elf's text-to-speech.
- Change: Show every letter that got a vote, then put the winner full-screen with a fanfare to close the night.

**a game designer, 4/5.** Short write-and-vote comedy with a relatable office prompt is a reliable laugh, and 70 characters is short enough to write in English after glögi. As the closer it pays the same as every other round, and in big rooms the reveal hides most authors.

- Best: A line like 'A second monitor for my second monitor' landing on the TV.
- Worst: With 16 players: about a minute of letters shown one by one, then a reveal that credits only the top 6.
- Change: Announce it as the double-points final.
- Change: Show two or three letters per slide above 8 players.
- Change: Credit every author on the reveal.

**a tipsy first-timer, 4/5.** One opening, one line to finish, and then each letter appears big on the TV one at a time, so the room laughs together. It is the right closer. Writing a funny English line in 60 s with no idea button is hard for some, and with more than 8 letters the reveal shows only the top six although every vote scores.

- Best: Each letter alone on the TV: 'Dear Santa, the office needs one thing, and it is… Glögi for the whole team.'
- Worst: A blank text box with nothing to help you start, and later your letter that got votes missing from the reveal.
- Change: Add 'Stuck? Use Santa's idea'.
- Change: Show every letter that got a vote, and send each author their votes on the phone.
- Change: Say on the prompt that a Finnish answer is fine.

## Confirmed bugs, with the skeptics' evidence

All 25 claims of medium or high severity were confirmed. Several are the same bug seen by different reviewers.

### Skip this step fires on one tap, sits under Done and next to Tonttu!, and throws away everyone's unfinished work

From ux-flow. Skeptic's severity: medium.

One tap is enough: phone.js:227 sends {t:'host',action:'skip'} on a plain click, while End game (phone.js:228-230) asks confirm(). The TV runs skip() for the host (tv.js:398-401). With a question open, skip() calls pending.finish() (tv.js:476-479), and finish() sends waitView('Time is up','Look at the TV.') to everyone who has not answered (tv.js:504-505).

Unfinished work is lost. The phone only sends its draft from the countdown's onEnd → submit(true) at 1.5 s left (phone.js:338, :626). The wait view has no id, so render() (phone.js:344-357) clears viewTimer and replaces the screen, and the draft is never sent. A late answer is ignored anyway, because pending is null after finish. In Ugly sweater, an early skip that leaves fewer than 2 sweaters cancels the whole contest (games.js:86-89).

Layout: the host bar reads Skip | 🕵 Tonttu! | End game (phone.html), as flex:1 chips with 10 px gaps (theme.css:194-195), directly under the sticky Done (theme.css:185). Measured with the repo CSS at 390x844: Done ends at y=758 and Skip starts at about y=782, so 24 px apart. Tonttu! stays on screen all game while missions are open (w1-055, hostbar.png). The label 'Skip this step' can also read as 'skip my own drawing' to a host who doesn't want to draw.

Not defects: skipping a reveal is what api.sleep is for (tv.js:9, README). Skipping the final board only shortens its 10 s nap (tv.js:946-947).

Fix: While a question is open, make skipping deliberate: a confirm, or hold-to-skip like 🕵 Mission. Waits and reveals can stay one tap.

When skipping an open question, reuse the hurry() path (tv.js:592-607): set job.endAt = now + ~3 s, call clock(job), and resend each unanswered view. The phone's countdown then sends its draft before the TV closes the question. Show 'The host moved on', not 'Time is up'.

Put End game between Skip and Tonttu!, or move both into a small Host menu. Hide Skip on the final board.

### Census phones show the answer while the TV is still doing its drumroll

From ux-flow. Skeptic's severity: medium.

The TV reveal is timed with CSS delays (more-games.js:589-602): the elves light at steps[k] s and '<b>yes</b> of N said YES' pops at --d:total s (theme.css:491, 493). In the same tick, more-games.js:603-612 calls api.view(p, wait('+pts', `${yes} of ${said.length} said YES. You guessed ...`)) for every guesser. setView also sends the new score for the phone's top bar.

The lead is real-time CSS, so the fast-forwarded capture doesn't matter: total = 3.79 s for yes=5 and 4.67 s for yes=9. That spoils every one of the 6 questions in a default round, and the last people to answer are still looking at their phones when the reveal starts.

Screens: w2-007 (phone: '5 of 12 said YES. You guessed 12.') next to w2-008 (TV: 2-3 elves lit, no count yet).

The codebase elsewhere holds phone results until the TV shows them: rooftop.js:533-543 (later(ROLL_MS + 400, tell), plus tell() after the sleep) and derby.js:728-739 ('The phones hear it as the TV shows it.').

Fix: Build the per-player results first, then send them the way Rooftop does. Write a once-guarded tell() and schedule it with a cancellable timer at (total + 0.6) s. Also call it right after `await api.sleep(total*1000+5500)`, and clear the timer before the next question.

Don't use the bare setTimeout the reviewer proposed. If the host skips the reveal, it would fire during the next question and replace that player's new census view with the old result, so they could not answer.

### The sweater rack runs off the bottom of the TV with 5 to 8 sweaters

From ux-flow. Skeptic's severity: medium.

games.js:118-119 give 5-8 sweaters 4 columns at --s:300px. The reveal adds a 'Knitted by X, slogan by Y' credit (games.js:130). At 26 px with max-width s+80 (theme.css:320) it wraps to two lines even with short names, e.g. 'Knitted by Tero, slogan by Anna'.

#scene has 1080-44-150 = 886 px (theme.css:249-250). .center-col (flex item, min-height:auto) grows past that, and #stage clips at 1080.

Measured in headless Chrome with the repo's theme.css, 8 sweaters and Finnish names: when each row has a two-line slogan (about 23-46 characters), the bottom row ends at y=1090, so the second credit line (the slogan writer) is cut. 3-line slogans (the cap is 50 characters) are cut further. With only one-line slogans it fits (1021-1056). A real 8-person game usually has a two-line slogan in each row, so this is the common case. It is also the screen's very bottom edge, which TV overscan crops.

w1-067 shows it with 7 sweaters (the same 2x4 grid). This is the same issue as ui-visual's 'Sweater results fall off the bottom of the TV at 5–8 players'.

Fix: Use about 240 px for 5-8 sweaters (measured: 8 sweaters with 2-3 line slogans end at y=1004), or work --s out from the free stage height. Shorter one-line credits ('Tero + Anna') help too. Keep the bottom ~40 px clear. Test 5, 7 and 8 sweaters with 1-, 2- and 3-line slogans.

### When the host's phone sleeps, host powers move to a guest without telling anyone

From ux-flow. Skeptic's severity: low.

vip() (tv.js:450) is the first online non-bot player in join order, worked out again on every call.

During play, goOffline (tv.js:330-338) only re-renders #who and schedules checkDone; no view is resent. Host actions from anyone but vip() are dropped without a word (tv.js:398). The phone updates its bar only in showMe(), which runs on each 'view' message (phone.js:183-189, 199-221). So the stand-in's bar, labelled just 'Host' (phone.js:215), appears only with their next view.

When the host rejoins, the join handler resends only the host's own view (tv.js:356-366). The stand-in keeps a dead bar until their next view.

'leave' comes when the socket closes, or after 45 s of silence (server.js:22, 211, 239). On a local http run phones can't keep the screen on (README), so a locked host phone is likely.

The fallback itself is intended and recovers on its own, so the harm is confusion: an unexplained or dead bar, or a guest tapping Skip.

Fix: Note vip() before and after goOffline() and the join handler. When it changes, call setView(old, old.view) and setView(new, new.view) so the bar moves at once. Add a flag in aboutMe so the bar can say 'Host while Tero is away'. Optionally keep host powers with an offline host for ~30 s during play.

### Chimney whispers vote and results run off the right edge of the TV at 13–16 players

From ui-visual. Skeptic's severity: medium.

More than 6 chains use 2 columns (games.js:251). More than 12 add .many (games.js:255), which puts each label on one nowrap line (theme.css:341). The tracks are repeat(var(--cols),1fr) (theme.css:334), i.e. minmax(auto,1fr). .chains .card keeps min-width:auto with overflow visible, so each column is at least as wide as its longest whole label.

Measured at 1920x1080 with the repo CSS and realistic labels ('Santa stuck in the office lift → A man in a box'):
- 13 chains: the right column runs from x=1151 to 2133, so all 6 right-column cards are cut and their vote pills are off-screen.
- 16 chains: 8 of 8 cut.
- 12 chains (labels wrap) and very short labels fit.

Screens v16a-130 and v16a-134 match.

Limits: the round is off by default (games.js:168), and this only happens at 13-16 players. Voting still works, since phones list the start lines with the same numbers. The reveal loses half the vote counts.

Fix: Use grid-template-columns: repeat(var(--cols,1), minmax(0,1fr)) and .chains .card { min-width: 0 }. I checked this in a scratch copy: 13 and 16 chains then end at x=1850 with every pill visible, and the ellipsis works. Optionally use a 2-line clamp, or show only how each chain ended.

### Sweater results fall off the bottom of the TV at 5–8 players

From ui-visual. Skeptic's severity: medium.

Same defect as the ux-flow claim 'The sweater rack runs off the bottom of the TV with 5 to 8 sweaters' (games.js:118-119 cols 4 / 300 px; credits at games.js:130; theme.css:315-320).

Measured: each item is about 461 px tall (the claim's ~450 is close). With 8 sweaters, the bottom row ends at y=1090 when each row has a two-line slogan, so the bottom credits' second line is cut. With only one-line slogans it fits.

v8s-031 shows the two winners (#5, #6) in the bottom row with cut credits. Slogans sitting on the snow hill is only a look: #scene is drawn above the hill.

Fix: Same as the ux-flow claim: about 240 px for 5-8 sweaters, or size from the stage height (measured: fits at y≈1004 even with 3-line slogans). Shorter credits help. A winner-first layout is optional.

### Sweater slogans and credits are clipped at 9–16 players

From ui-visual. Skeptic's severity: low.

Sizes (games.js:118-119): 9-12 sweaters get 5-6 columns at 240 px, and 13-16 get 7-8 columns at 190 px. The claim's '8 columns of 190px' holds only for 15-16. theme.css:323 clamps slogans to 2 lines, and theme.css:324 puts the 'X & Y' credit (games.js:130) on one line with an ellipsis.

Measured with realistic slogans and Finnish names:
- 16 sweaters: 9 of 16 slogans and 4 of 16 credits cut.
- 13 sweaters: 3 slogans and 4 credits cut.
- 10-12 sweaters (240 px): no slogans of about 38 characters or less cut, and one long credit ('Sanna & Juha-Pekka').

v16a-045 and v16a-049 match.

The clamp and short credits are a deliberate way to fit 16 sweaters. Every slogan was already shown in full at 600 px in the catwalk (games.js:107-112). The phones' vote buttons list the full slogans (games.js:46-50, 140-144). The winners are marked by gold and the vote pill. The unsorted reveal is a design choice.

Still, the 16-sweater rack ends at y≈860, so about 220 px is unused and the clamp is tighter than it needs to be.

Fix: Use the free height. At 13-16 sweaters, allow a 3-line slogan clamp and let credits wrap to 2 lines, or give the winner(s) a larger card with the full slogan and names. A sorted podium is a nice extra, not a fix that is needed.

### Phone sweater: the sticky Done button covers the stamp tray

From ui-visual. Skeptic's severity: medium.

Done is sticky in the scrolling main (theme.css:185: bottom:0, z-index:2). The easel is min(100%, calc(100dvh - 400px), 560px) (theme.css:163-168). Everything else on the screen needs more than that: the hint, two tool rows, the two-row stamp tray, the 'Stamp: M' row and Done take about 460 px, plus about 84 px for the lights and top bar and about 70 px for the host bar.

I measured the drawView DOM (phone.js:616-623) with the repo CSS on emulated phones:
- 390x844, host: main overflows by 112 px. Done (y 706-758) covers the bottom 9 px of the second stamp row and hides 'Stamp: M' (733-768). At this size 'half hidden' overstates it.
- 390x844, non-host: nothing is covered.
- 390x664, close to iPhone Safari with its toolbar, which stays because the page never scrolls. Host: 39 of 48 px of the first stamp row are under Done and the second row is below the fold. Non-host: half of the second row is under Done.
- 390x750: similar.

A tap on a covered stamp hits Done, which sends the sweater at once with no confirm (phone.js:607-614). The canvas has touch-action:none (theme.css:176), so the screen only scrolls by dragging the tool rows.

Fix: Make the tools fit: put the stamps in one horizontally scrolling row and move the stamp-size chip into the pen/undo row (saves about 105 px). Then leave the real non-easel height in the easel calc: about calc(100dvh - 520px) with a ~200 px minimum, and less again with the host bar. If the screen still overflows, ask for a second tap on Done while more than ~10 s remain, so a missed stamp tap doesn't send an unfinished sweater.

### Stopwatch results: axis end labels wrap and the target label touches the title

From ui-visual. Skeptic's severity: low.

Right label: more-games.js:494 places it at left:1500px inside .axis, which is 1500 px wide (left:0; right:0, theme.css:474). theme.css:475 has no white-space:nowrap, so the absolutely positioned span has 0 px of width and wraps at the space: '29.00 / s', '10.00 / s', '700 / ms' (v16k-024, v16k-013, v16c-168). This happens on every result, whatever the room size.

Target label: theme.css:477 puts it at top:-40px, but .center-col's gap is only 30 px (theme.css:265). It touches the centred title for the candle (mark at x=750) and 24.12 (x=768). The star's mark at x=500 is clear.

Row cap: more-games.js:477 limits dots to rows 0-4, so a sixth dot within 62 px stacks on row 5. 62 px is 248 ms for the candle, 25 ms for the star and 413 ms for 24.12, so it happens with 12-16 players (w4-124 shows overlapping baubles).

All three are cosmetic.

Fix: Give .timeline .axis span white-space:nowrap. Anchor the first label with translateX(0) and the last with translateX(-100%). Move the mark label to top:-48px or add about 15 px of margin above the timeline. Allow up to 7 rows (the timeline's height already follows --rows), or shrink the baubles when the rows run out.

### Rooftop awards cut short names when there is a tie

From ui-visual. Skeptic's severity: low.

rooftop.js:577-590 puts up to three winners (who.slice(0, 3), then '+N') in .rt-aw-who. rooftop.css:88-99 gives the row 1440px with a fixed 440px label (l.93), a flex:none value ('5 roofs survived', about 290px) and nowrap+ellipsis names (l.97). That leaves about 514px for the winners, so with three, each name gets about 85-120px at 38px. w2-126 shows 'Ton…', 'Cup…', 'Pranc…' for Tonttu, Cupid and Prancer. One or two winners fit (about 190px each with two). Three-way ties are plausible: roofs is an integer 0-15 (rooftop.js:462) and snowbank guesses a small integer (l.476). The third award row missing from the shot is only its 1.2 s animation delay (rooftop.css:91), a capture artefact. Low because Rooftop is off by default, it needs a 3+ tie, and the coloured initial baubles partly identify people. Not the same issue as the casino ellipsis claim.

Fix: When there are 3+ winners, wrap them onto their own line under the label (flex-wrap on .rt-award, .rt-aw-who flex-basis 100%), or let .rt-aw-what size to its content instead of a fixed 440px. Keep the 3 + '+N' cap.

### Casino reveal cuts the question to one line

From ui-visual. Skeptic's severity: low.

casino.css:42-44 makes the reveal header one 34px line with nowrap+ellipsis, and casino.js:458/479 put the full q.ask there. About 108-111 characters fit (measured on vcas-016 and w3-069). 5 of 24 questions are longer: worm 126, white 122, booklet 118, agc 114, roosevelt 113 (gifts at 109 is borderline). The cut falls on the actual ask ('About how m…', 'How many copies that fir…', 'What year?'). With pickSet (3 of 10 counts, 2 of 14 years), about 3 in 4 casino games show at least one. The impact is small: the reveal comes straight after the 40 s ask, when the whole question was on the TV at 52-60px (casino.js:356-361, casino.css:34-35) and on every phone (prompt: ask, casino.js:376), and the truth pill and axis carry the answer. The casino is off by default.

Fix: Add a short reveal label to each long question (e.g. short: 'White Christmas: copies sold') and show it in .cas-ht. Or allow two lines at about 30px (line-clamp 2), after checking that the 16-row 'dense' layout still fits with a two-line fact plus the bailout line (it is close to the 836px scene height).

### 'The tree is lit!' shows over a dark tree

From ui-visual. Skeptic's severity: low.

more-games.js:735-746: the closing scene always calls tree(true), which draws a gold, glowing star (l.668), and always says 'The tree is lit!' (l.743). Bulbs nobody won stay #2c3a55 (l.672), and the 'Most lights' line is dropped when nobody lit one, so 0 of 5 looks exactly like v16b-142. The all-dark capture comes from the scripted host never picking a winner. Still, any item the judge marks 'Nobody brought it' (l.710) or lets time out (75 s, l.646/711) leaves a dark bulb under the same celebration. 0 of 5 is rare at a real party; 3-4 of 5 is common, and then the line is only slightly off. This is a separate issue from the pouch icon claim.

Fix: Count lit = lights.filter(Boolean).length. Light the star only when every bulb is lit. Text: all lit gives 'The tree is lit!', some gives '3 of 5 lights. Good enough for an office tree.', none gives 'The tree stayed dark.'

### The nicotine pouch icon is a blank grey disc

From ui-visual. Skeptic's severity: low.

more-games.js:642 gives 'an unused nicotine pouch' the icon U+26AA (medium white circle), drawn at 200px (.wanted .icon, theme.css:509) on the cream card. w2-144 and v8s-040 show a plain grey sphere that reads as a ball, not a pouch or a tin. On Windows or Noto fonts it is a flat outlined white disc, which is fainter still. No emoji exists for snus. The item is named right under it at 76px ('Bring an unused nicotine pouch!'), so nobody is unsure what to fetch, which makes this cosmetic only. The other four icons (sock, laptop, can, tree) are recognisable.

Fix: Drop the icon for this item (render .icon only when an item has one), or give just this item a small inline SVG of a round tin. Redrawing all five items as SVGs is not needed.

### The TV never shows its 'game server not running' warning

From easy-to-run. Skeptic's severity: low.

tv.js:282-285: every close calls setOffline(true) and retries after 1 s. tv.js:303-305: setOffline clears and restarts the 2 s timer on each call. A refused localhost connection fails within milliseconds, so closes arrive about every 1.0 s and the timer is reset before it fires. I reproduced this on port 3947 (/private/tmp/claude-501/s/901040474590/scratchpad/verify-uinet-7q2/outage30.mjs): #status was hidden in 60 of 60 polls over 30 s, with gaps between closes of 1.00-1.8 s. 'Never' is too strong for Chrome, though. In a 120 s run (/private/tmp/claude-501/s/901040474590/scratchpad/verify-uinet-7q2/outage120.mjs) the strip appeared at 30.3 s, once Chrome's own throttle on failed WebSocket handshakes stretched the gaps to 2.2-5.9 s. So in Chrome the warning comes after roughly 15-30 s instead of the intended 2 s. A browser without that throttle might never show it (not tested). Meanwhile the phones say 'Can't reach the game. Are you on the same Wi-Fi as the TV?' after 5 failures (phone.js:130-136). The relay dying mid-party (terminal closed) is rare, hence low.

Fix: In setOffline(true), return early if offlineTimer is already pending or the strip is already shown. Set offlineTimer = null when it fires and in setOffline(false). Optionally change the phone text to: 'Can't reach the game. Same Wi-Fi as the TV? Is the game laptop still running?'

### The join address can point at a VM or VPN adapter, and is read only once

From easy-to-run. Skeptic's severity: medium.

server.js:55 anchors the virtual-adapter regex at the start of Linux/macOS names (^vbox, ^vmnet…). Windows names like 'VirtualBox Host-Only Network' and 'VMware Network Adapter VMnet8' (also 'ZeroTier One […]', Parallels 'vnic0', and VPN adapters named 'Ethernet N') are therefore not filtered; I ran the regex and it returns false for all of them. Their 192.168/10.x addresses pass the private-range test (l.56), so whichever adapter comes first in os.networkInterfaces() wins, and on Windows these adapters are often listed before Wi-Fi. 'vEthernet (WSL)' is already caught by /^veth/i, so 'vethernet' doesn't need adding. The 'Wi-Fi down' fallback (l.57, all[0]) doesn't matter, since phones can't reach the laptop then anyway. tv.js:1027-1032 fetches /lan.json once at load, and only when the TV is on localhost, so a network change after opening keeps a stale or localhost QR until reload. server.js:256 logs only 'relay listening on 3030'. One correction: an override does exist in practice. Opening the TV at http://<LAN-IP>:3030/ makes the QR use that origin (tv.js:87, 1027), but the README tells hosts to open localhost and never mentions it. The URL is printed under the QR (tv.js:769), and the README's day-before phone test would catch the problem. If it hits on the night, nobody can join by QR.

Fix: Match virtual adapter names anywhere in the name, not only at the start (e.g. /virtualbox|vmware|vmnet|vbox|vnic|zerotier|hyper-v|veth|docker|…/i). Accept a JOIN_URL env override. Print every candidate and the chosen join URL at startup. Say in the README that opening the TV at the LAN address forces that address. Re-fetch /lan.json whenever the lobby is shown.

### Census phones reveal the answer before the TV count-up lands

From fun-party-host. Skeptic's severity: medium.

more-games.js:589-600 starts the TV count-up: elves light at --d steps, the count lands at --d total, and the ruler at total+0.6. In the same synchronous block, l.604-612 call api.score and api.view(p, api.wait('+50', '9 of 12 said YES. You guessed 8.')). setView (tv.js:412-418) sends at once and includes me.score (tv.js:443), which api.score (tv.js:893) has already raised, so the phone header jumps too. For 9 YES the count lands at 4.67 s (ruler at 5.27 s); for 12 YES about 5.3 s; for 2 YES 2.8 s. The timing comes from the code, not the fast-forwarded capture; w2-018 and w2-019 only illustrate it. Rooftop (rooftop.js:533-545: later(ROLL_MS + 400, tell), then tell()/flush() after the sleep) and Derby (derby.js:728, commented 'The phones hear it as the TV shows it.') deliberately delay their phone results, so Census is the odd one out. It spoils the drumroll in a default round, 6 times a game, for anyone looking at their phone (the last people to answer always are). The game still works, so medium rather than high.

Fix: Keep api.score where it is, so points survive End game; the header only updates when a view is sent anyway. Send the result views through a cancellable timer at (total + 0.6) s. When the api.sleep ends, early or not, clear the timer and send any unsent views before the next question (Rooftop's later/tell/flush pattern). A bare setTimeout would overwrite the next question's census view on the phones if the host skips.

### Letters reveal hides voted letters when there are more than 8

From fun-party-host. Skeptic's severity: low.

games.js:430-435: with more than 8 letters, the reveal shows letters with votes > 0, sorted by votes and cut to 6. The comment at l.431 shows the six-card cap is deliberate, and every author still gets points (l.464). What is not deliberate: entries were shuffled (l.411) and the sort is stable, so when several letters tie at the cut (usually the 1-vote ones), which of them appear is random. In w4-145, Prancer and Donner appear with 1 vote each, while 4-5 other voted letters don't (11 of up to 16 votes shown). No result view goes to the phones after the vote, so hidden authors get no word. Below about 13 players, votes rarely spread over more than six letters, so this mostly hits big rooms. Separate from the sweater credits claim.

Fix: Show up to 8 cards: the .answers grid (theme.css:300) has 4 columns at this width, so 8 cards stay in the same two rows. Below them, add one line 'Also voted: A (1), B (1)…' for any remaining letters with votes.

### Sweater reveal pushes the bottom row's credits off screen

From fun-party-host. Skeptic's severity: medium.

games.js:118-119: 5-8 sweaters get 4 columns at --s 300px (two rows), and the .many clamps (theme.css:323-324: 2-line slogan, 1-line credit) only apply above 8. Each item is a 300px canvas plus a slogan (30px, up to 50 chars, 2-3 lines at max 360px) plus 'Knitted by X, slogan by Y' (26px, usually 2 lines), about 420-470px in all. Two rows plus the title need about 950-1000px, but #scene has about 836px (1080 minus 44 for the lights, 150 for the foot and 50 of padding; theme.css:247-248). .center-col (theme.css:265) doesn't shrink below its content, so it runs into the foot and gets clipped by #stage overflow:hidden at 1080 (theme.css:206-213). The stage is a fixed 1920x1080 scaled to the window (tv.js:98-100), so every TV looks like w1-067, where the bottom row's credits are cut at the edge. 9+ sweaters (240/190px plus the clamps) fit by the same arithmetic. This is a default round, and it hits every game with 5-8 sweaters, i.e. rooms of about 8 players. The claim's '7-8 sweaters' should read 5-8. None of the nine claims duplicate each other.

Fix: Size the rack by rows, not columns: whenever there are two rows (5-8 sweaters), use --s of about 240px with the .many slogan/credit clamps and the short 'X & Y' credit. Check at 5, 8 and 9 sweaters with 50-character slogans and 16-character names.

### Census phones show the result before the TV count-up

From fun-game-designer. Skeptic's severity: high.

more-games.js:589-600 puts up the reveal. The lamps light one by one through CSS delays (`.cel.on { animation: light-up ... var(--d) both }`, theme.css:491), and the count `<b>${yes}</b> of N said YES` stays hidden until --d = total (more-games.js:593, theme.css:493). The guess ruler appears at total+0.6. For yes >= 3, total = 3.35 + 0.22*(yes-3) s: 4.67 s for 9 YES, 6.2 s for 16. In the same synchronous block, more-games.js:604-611 calls api.score and then `api.view(p, api.wait('+50', '9 of 12 said YES. You guessed 8.'))`. api.view goes straight to setView and tell() (tv.js:885, 412-418). The phone draws the wait view immediately (phone.js:184-190, 360-363), and the header already shows the new points (tv.js:443). The wait only comes after that (more-games.js:614). So every guesser's phone shows the exact count 2-6 s before the TV does, on all 6 questions of a round that is on by default. The screenshots agree: w2-018 phone shows '+50 / 9 of 12 said YES' while w2-019 TV has 2 of 12 lamps lit and no count yet. Rooftop already holds back its phone results (rooftop.js:533-542: later(ROLL_MS + 400, tell), then tell() after the sleep).

Fix: Collect the per-phone results in the loop and send them once the count is on screen, using a cancellable timer at (total + 0.6) s. After `await api.sleep(...)`, send any that have not gone out and clear the timer, the same later/tell/flush pattern Rooftop uses. That way a host Skip cannot leave a late timer that overwrites the next question's census input view. Holding back the view also holds back the header's new points.

### Sweater reveal cuts off the credits for 5-8 sweaters

From fun-game-designer. Skeptic's severity: medium.

games.js:118-119 gives 5-8 sweaters 4 columns of 300-px tiles. The compact style (.rack.many: slogan clamped to 2 lines, credit on one line, 'X & Y') only applies above 8 (games.js:123,130; theme.css:323-324). In the reveal, each tile is a 300-px canvas, plus a slogan (30 px, max-width 360 px, so most wrap to 2 lines), plus the credit 'Knitted by X, slogan by Y' (26 px, max-width 380 px, which almost always wraps to 2 lines). That is about 460 px per tile. The title ends near y 122 and the rack starts near y 152, so two rows plus the 16-px gap end near y 1090. #stage is a fixed 1920x1080 box with overflow:hidden (theme.css:206-216), and .center-col does not shrink below its content, so the overflow runs off the bottom of the TV. out/w1/067 (7 sweaters) shows exactly this: the credits of #5 and #6 are cut mid-line ('...slogan by Grinch', '...Rudolph') over the snow hill. #7, with a 1-line slogan, just fits. The vote screen (066) has no credits and fits. Real slogans (up to 50 chars) often wrap to 2-3 lines, so in an 8-player room the bottom row's credits are regularly clipped or lost. Racks of 4 or fewer (one row) and 9 or more (240/190 px, compact) fit.

Fix: When the rack has two rows (more than 4 items), either use about 240-px tiles or apply the compact reveal style (slogan clamped to 2 lines, one-line 'X & Y' credit). Either keeps the bottom of the rack at or below about 1030 px.

### Census phones show the answer before the TV count-up reaches it

From fun-first-timer. Skeptic's severity: high.

Same issue as the fun-game-designer Census claim, with the same code (more-games.js:589-614: api.show, then api.score and api.view in the same tick, then the sleep) and the same screenshots (w2-018 vs w2-019). One detail is slightly off: the lamps light within `total` seconds (about 3.4-6.2 s, slowing near the end), and the extra 5.5 s is the time the finished reveal stays on screen, not part of the lighting.

Fix: Same as the duplicate: hold the phone results with a cancellable timer until total+0.6 s, and send any unsent ones and clear the timer after the sleep, as Rooftop does with later/tell/flush.

### Phone header shows a stale rank that contradicts the round result

From fun-first-timer. Skeptic's severity: low.

p.rank is only set in scoreboard() (tv.js:852-858). That runs after each 'round'-kind game except the last (tv.js:926-928) and at the very end (tv.js:941), and the rank is reset to '' when the pack starts (tv.js:907). api.score changes only p.score (tv.js:893). Every view carries aboutMe() with the live score and the old rank (tv.js:443), and the phone shows them side by side (phone.js:206). In the default lineup, the rank is blank until the board after Ugly sweater. After that it is stale during every round, and through two rounds at a time where a quick round has no board after it: Hold the candle + Census, and Catch the falling star + Large Elf Model. Screens: w3-062 header '200 pts · 8th of 8' when 200 pts put Tero around =2nd-4th; w3-085 shows '240 pts · 8th of 8', and the very next board says '=4th of 8' (w3-087/088). Two caveats. Before the first board no rank is shown at all, so 'the early rounds' is inaccurate. And the '2nd of 8' on w3-062 is the placing in that round, not the overall rank, though the header's rank really is wrong. It is cosmetic, corrects itself at every board, and does not affect scoring.

Fix: Work out the rank in aboutMe() from the current scores (the same players as scoreboard(): online or score > 0, with '=' for ties), which is cheap with 16 players. Or drop the rank from the header and show it only on the 'Scores so far' and 'The end' screens.

### Ugly sweater reveal runs off the bottom of the TV

From fun-first-timer. Skeptic's severity: medium.

Same issue as the fun-game-designer sweater claim: games.js:118-119 (4 columns at 300 px for 5-8 items), with credits that wrap to 2 lines (theme.css:319-320) and no compact style below 9 items (theme.css:323-324). The fixed 1920x1080 stage with overflow:hidden (theme.css:206-216) clips the second row's credits, as small/w1-067 and out/w1/067 show (7 sweaters). Overlapping the snow hill is cosmetic, since the credit has a dark background; the defect is the clipping at 1080 px.

Fix: Same as the duplicate: about 240-px tiles, or the compact slogan and credit style, whenever the rack has two rows (5-8 sweaters).

### Letters to Santa hides letters that got votes when more than 8 play

From fun-first-timer. Skeptic's severity: medium.

games.js:430-435: with more than 8 letters, the reveal shows only `entries.filter(e => e.votes > 0).sort((a,b) => b.votes - a.votes).slice(0, 6)`. games.js:460-465 still scores every vote (`api.score(e.pid, e.votes * 100)`), whether the letter is shown or not. The round never calls api.view (games.js:399-469), so phones stay on 'Got it · Look at the TV.'. The sort is stable, so ties at the cut-off go by letter number: of several 1-vote letters, the lowest-numbered ones are shown with names and the rest get the same +100 unseen. The sims agree. In the typical-16 full-pack run, the TV showed 3+3+3+2+1+1 = 13 votes, but 1600 points went out to 9 authors, so 3 authors were never shown. typical-16 and worst-16 report 'exp 1200 got 1600', and chaos-12 'exp 1000 got 1200'. In w4-145 (16 players), 6 cards carry 11 votes and half the screen is empty. Showing only the six best is deliberate (comment at games.js:431), but the hidden points are not dealt with. Letters is the last round of the default lineup, so the +100-400 goes straight onto the final board ('The real Santa is ...') with no explanation. In that sim the winner led by 20 points.

Fix: In the reveal for more than 8 letters, list every letter with at least one vote in the compact two-column, one-line layout the vote screen already uses (16 fit), with the author's name on the same line and the vote badge. At the very least, show every letter tied at the cut-off plus a one-line 'Also got votes: ...'. Also send each author a phone result, such as '+200 · 2 votes for your letter' or 'No votes this time'.

### 24.12: the hurry rule can stop a stopwatch mid-count

From fun-first-timer. Skeptic's severity: medium.

Clock mode asks with seconds: 50 (more-games.js:412-416, 449) and has no exemption from the hurry rule. Every answer calls hurry() (tv.js:584-585). Once 75% have answered and more than 18 s are left, it sets endAt = now + 15 s (HURRY_S, tv.js:62, 592-606) and re-sends the view. The phone moves its deadline for the same view (phone.js:348-349) and runs onEnd 1.5 s before it (phone.js:338). For a clock that is still running, onEnd shows 'Time is up · Your stopwatch was still running.' and sends nothing (phone.js:832-839). The pad shows no countdown (phone.js:844 has an empty tick) and the clock face fades after 5 s (phone.js:808-809); only the TV shows the shorter bar and 'Waiting for ...'. In a real room, people stop at about their start time + 24 s, so 75% are done around 26-30 s. The hurry then fires and the end moves to about 41-45 s, so anyone who started later than about 15-19 s cannot finish (about 24 s without the hurry). Practice mode is worse. NPCs answer the clock after 1.2-5.2 s (tv.js:620-631), so with 3 or more NPCs (the default is 7, practice.js:18) the hurry fires at about 5 s and every human clock is cut at about 18.5 s: 24.12 can never be finished in practice. w4-122 shows exactly that case: the capture drives /?practice, and asks run in real time because it only skips waits outside asks (capture.mjs:217-222). The round is off by default (more-games.js:415), so at the party it only hits late starters, but in practice mode it happens every time.

Fix: Give ask() a hurry option and pass hurry: false for the clock mode, since a 15-s hurry cannot fit a 24-s count. A hurry window of at least 26 s would still cut someone who counts slightly long, because the phone stops 1.5 s early, so turning it off is simpler. Also make NPCs answer the clock after about 24 s, so practice mode behaves like a real room.

## Flow of the evening (host and players)

The evening mostly runs itself: every screen says where to look, the TV names the stragglers once most of the room has answered, dropped phones and a TV reload recover cleanly, and the default pack fits the brief at about 23 minutes. The weak point is the host role. Control goes to whoever scans the QR first and can't be handed over, and it moves silently to a guest when the host's phone sleeps. 'Skip this step' ends the question for everyone on one unconfirmed tap, and it sits right under the drawing screen's Done button and next to Tonttu!, so a slip throws away everyone's unfinished sweaters and slogans. Two reveals visibly break: Census phones show the answer during the TV's drumroll, and the sweater rack runs off the bottom of the TV with 5 to 8 sweaters, which is exactly what an 8-person party makes. The vote rounds never tell players how their own entry did, so the rounds people put the most effort into give them the least back. The ending is flat: 10 seconds of final scores, which Skip can cut short, then a sudden drop back to the join screen. Before party night, fix the host role, Skip and the Census timing, and on a local http:// run expect phones to lock after the long TV-only stretches.

What works:

- Every screen says where to look: the TV says 'On your phone' when there's something to do, and waiting phones say 'Look at the TV'. Each round's title card moves every phone at once.
- The hurry rule and the TV's who-row ('Waiting for X') stop one slow phone from holding up 15 people, without shaming anyone too early.
- Recovery is solid. Drafts and the outbox survive drops and reloads, a phone rejoins the open question, a reloaded TV offers 'Continue the game (N rounds left)', and the veil explains a missing TV or a reconnect.
- When time runs out, the countdown sends the unfinished drawing, text or carrot bets instead of losing them.
- Late joiners are told 'You join at the next question' and still get a mission.
- End game asks for confirmation, each Tonttu award asks for confirmation, and the mission shows only while you hold the chip, so neighbours can't peek.
- Ornament Hash gives people something fun to do while others join, and it pays off with the hash collisions and the Snowflake Server.
- Rooftop Run and Reindeer Derby send phone results in step with the TV reveal, and the Merge drumroll reveal builds tension well.
- Stopwatch, Census, Merge, Memory and Casino give each player a personal '+points, you came Nth' line on their phone.
- Gift Race's CI bot and mutex keep that round from stalling.
- The default pack runs about 23 minutes in the simulations, inside the 15-30 minute brief, and quick rounds skip the in-between scoreboard to keep the pace up.
- The humour fits a room of Finnish developers: git log, merge conflicts, SLOs, glögi, Korvatunturi.
- The practice page with 2-15 NPCs lets the host rehearse every round alone, and the ?test keys do nothing without the flag, so they are safe on the night.
- The TV lobby names the host ('<name> starts the game'). The picker remembers the last picks, shows the total minutes and offers 'Back to the recommended rounds'.

Findings:

#### Skip this step fires on one tap, sits under Done and next to Tonttu!, and throws away everyone's unfinished work

defect, high. Where: Host bar, every round. public/phone.js:227 (no confirm; End game at :228-230 has one); public/tv.js:476-479 skip(), and :505 sends 'Time is up' to everyone who had not sent. Screens: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-055-phone-Ugly_sweater.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/uxreview/hostbar.png

One tap on Skip this step ends the open question for the whole room at once. Phones that had not pressed Done or Send get 'Time is up / Look at the TV', and their half-knitted sweater, drawing or slogan is dropped. A phone only sends unfinished work itself when its countdown reaches 1.5 s, and the skip replaces the view before that. During a reveal the same tap cuts the reveal short, and on the final board it jumps straight to the lobby. On the drawing screen the chip sits about 25 px below the sticky Done button, right next to 🕵 Tonttu!, which the host taps while someone is shouting at them.

Why it matters: The host is also playing, in a dim room, often with a glass in hand. One stray tap wipes out 12 people's work in a round that can't be replayed, and the message blames the clock, so nobody knows what happened.

Fix: Make skipping deliberate: a confirm, or hold-to-skip like the 🕵 Mission chip. Move it away from Done and Tonttu!, for example into a small Host menu. When skipping an open question, reuse the hurry path: set endAt to now + 2 s and resend the views, so each phone's countdown sends its draft before the job finishes. Say 'The host moved on' instead of 'Time is up'. On the final board, hide Skip or turn it into 'Back to lobby'.

#### The host is whoever scans the QR first, and there is no way to hand it over

ux, high. Where: Lobby and join. README.md:50 ('The first phone to join is the host'); the party checklist (README.md:78-83) doesn't mention it; public/tv.js:450 vip() is the first online non-bot player in join order; TV lobby line public/tv.js:774

The organiser is usually still connecting the laptop when the QR goes up on the TV, so the first eager colleague becomes host. That person gets the round picker, Skip, End game, Tonttu! judging and the Light Up the Tree judging. Nothing on their phone explains the role beyond the bar. There is no 'make host' or 'claim host' action, and leaving and rejoining doesn't help, because a returning phone keeps its place in the join order.

Why it matters: The wrong person runs the pacing and the judging all evening, or the organiser has to stand over a guest's shoulder telling them what to tap. It shows in the first minute, in front of everyone.

Fix: Cheapest: add 'Join with your own phone before you show the QR to the room' to the checklist and the practice page. Better: let the TV pick the host (click a name in the lobby list) or give the host their own join link or key. Show a new host a one-time card: 'You are the host: you start the game, judge Tonttu claims and judge Light Up the Tree.'

#### Census phones show the answer while the TV is still doing its drumroll

defect, medium. Where: Santa's Census reveal, every question. public/more-games.js:589-612 (the api.view at :611 is sent the moment the count-up starts). Screens: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-007-phone-Santa_s_Census.jpg (phone already says '5 of 12 said YES') vs /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-008-tv-Santa_s_Census.jpg (TV still counting)

The TV lights the elves one by one to a drumroll before it shows 'N of M said YES', but every phone gets '+100 / 5 of 12 said YES. You guessed 4.' as soon as the reveal starts.

Why it matters: Players are still looking at their phones right after guessing, so the room reads the answer off their own or a neighbour's phone and the drumroll falls flat, three or four times a game.

Fix: Send the phone results when the count lands: setTimeout(() => api.view(...), (total + 0.6) * 1000), as Rooftop Run and Reindeer Derby already do.

#### The sweater rack runs off the bottom of the TV with 5 to 8 sweaters

defect, medium. Where: Ugly sweater, the voting rack and the winner reveal. public/games.js:118-119 (5-8 items get 4 columns at 300 px); public/theme.css:315-321 .rack. Screen: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-067-tv-Ugly_sweater.jpg

With 5 to 8 sweaters the rack is two rows of 300 px sweaters, each with a slogan and a 'Knitted by X, slogan by Y' line. In the reveal the bottom row's credits are cut off at the bottom of the TV (w1-067, with 7 sweaters). An 8-person party makes exactly 8 sweaters.

Why it matters: The reveal is the payoff of the round, and the room can't see who knitted or named the sweaters in the bottom row.

Fix: Size the rack from the height available: about 220-240 px for 5-8 items, or compute it as (stage height - header - 2 credit lines) / 2. Test with 5, 7, 8 and 9 sweaters.

#### When the host's phone sleeps, host powers move to a guest without telling anyone

defect, medium. Where: Mid-game, when the host's phone locks or drops. public/tv.js:330-338 goOffline refreshes nobody during play; public/tv.js:398 drops host taps from a non-host; public/phone.js:212-221 shows the bar only when the next view arrives

vip() moves to the next player in join order as soon as the host goes offline, but no view is resent. The stand-in sees Skip, Tonttu! and End game appear at the next question with no explanation. When the real host comes back they get the bar back, but the stand-in keeps a dead bar until their next view, and its taps are dropped without a word.

Why it matters: Phones on a local http run lock often (see the wake lock finding), so this will happen. A guest who suddenly has an unconfirmed Skip button is the worst person to have one.

Fix: Whenever vip() changes, resend the current view to both the old and the new host so the bar appears and disappears at once. Tell the stand-in 'You're the host while Tero is away'. During play, consider keeping host powers with the host for 30-60 s before moving them.

#### The final scores stay up for 10 seconds, then the TV drops back to the join screen

ux, medium. Where: Final scores. public/tv.js:937-956 (final board, nap(10000), back to the lobby). Screens: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-147-tv-final.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-172-phone-final.jpg

After the mission reveal the TV shows 'The real Santa is X' with the full board for 10 seconds. That wait can be skipped, and the host's phone still shows Skip and End game during 'The end', so one tap cuts it short. Then the TV goes back to the QR lobby and the scores are gone. Phones say 'The end. You came 3rd of 12 with 1450 points.' There is no build-up to the winner and no 'play again'.

Why it matters: This is the climax of the evening. With 16 names, 10 seconds isn't enough to read the board, cheer or take a photo, and the sudden jump to a join screen feels like a crash.

Fix: Keep the final board up until the host taps 'Back to lobby', or for at least 30-45 s. Reveal 3rd, 2nd and 1st one at a time with the fanfare. Hide Skip and End game on the end screen. Show 'Last game: X won' in the lobby afterwards.

#### Vote rounds never tell players how their own entry did

ux, medium. Where: Ugly sweater, Letters to Santa, Secret Santa from hell, Chimney whispers: public/games.js has no api.view call at all. In a big room Letters shows only the top 6 entries with votes (public/games.js:434; /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-145-tv-Letters_to_Santa.jpg)

After voting, phones stay on 'Got it / Look at the TV' until the next title card. No phone ever says 'Your sweater got 3 votes: +150'. In a room of 12-16, Letters shows only the top six on the TV, so most writers never learn what their letter got. Their points only turn up later inside the 'Scores so far' total.

Why it matters: The creative rounds are where people put in the most effort, and the reward is seeing how your own entry did. The quick rounds (Stopwatch, Census, Merge, Memory, Casino) already tell you, so the creative ones feel unfinished.

Fix: After each reveal, timed with the TV, send every author api.wait(`+${pts}`, `Your letter got ${votes} votes: ${ordinal(place)} of ${n}.`). For Letters, also list the other entries that got votes in one compact line under the top 6.

#### In the round picker, Start is below 17 rows

ux, medium. Where: Lobby, the host's 'Pick rounds and start' sheet. public/phone.js:254-289 (Start is the last element, after every round and 'Back to the recommended rounds'). Screens: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/extras-phone-host-round-picker.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/extras-phone-host-round-picker-bottom.jpg

The host opens the sheet to start the game and sees a long list of toggles with no button in sight. 'Start · about 23 min' only appears after scrolling past all 17 rounds.

Why it matters: This is when the whole room is watching the host. Scrolling around for Start is dead air, and a first-time host may toggle rounds on and off thinking that's how to begin.

Fix: Make the Start button stick to the bottom of the sheet (it already shows the minutes), and put 'Start the recommended rounds' at the top so most hosts start with one tap.

#### On a local http:// run phones lock during the long TV-only stretches

ops, medium. Where: The whole evening on a local run. README.md:56; public/phone.js:914-919 (the screen wake lock, which needs https). Long TV-only parts: Light Up the Tree (FETCH_SECONDS 75 per item, public/more-games.js:646), the sweater showcase, the mission reveal, the scoreboards

Phones that join http://<laptop-ip>:3030 can't keep the screen on, and phones lock after 30-60 s by default. Light Up the Tree alone is minutes of running to the table, so the next round starts on locked phones in pockets. Nothing vibrates when a new question arrives; navigator.vibrate is only used in Gift Race.

Why it matters: Every locked phone means a slow reconnect, 'Waiting for X' on the TV, and people coming back to 'Time is up', because the hurry rule cuts them off after 15 s.

Fix: Tell players in the lobby, on the phone and on the TV: 'Set auto-lock to Never for the party.' Add the same line to the checklist. Vibrate when a new question arrives; that helps phones that are awake but face down. Use https on party night (Slopfest or a local certificate) so the wake lock works.

#### One-letter baubles make it hard to find yourself on the TV

ux, medium. Where: TV scenes that show players only as baubles: the Stopwatch timeline (public/more-games.js:493), Census pins, Merge grabs, the who-row. Screens: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-123-tv-Merry_Merge_Conflict.jpg (two 'T' baubles), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-169-tv-Santa_s_Stopwatch_Hold_the_can.jpg

Many result scenes show each player only as a coloured ball with one initial. A Finnish office has several J names (Juha, Jukka, Janne, Jussi) and several T names, and some of the 16 colours are close reds and greens.

Why it matters: 'Which J is me?' The point of the timeline, the pins and the grabs is to see where you landed, and people can't tell.

Fix: Use two letters when initials collide (Ju, Ja, Te, To), and put short names under the dots where there is room (the timeline, the census ruler).

#### Derby bettors stare at a hidden question for about 2 minutes

ux, low. Where: Reindeer Derby (off by default), every leg. public/rounds/derby.js:488 ('The riders have the question on their phones. You see it after.') and :703

In each heat most of the room bets and then reads 'Leg 1 of 3. The riders are answering.' while only the riders see the question. Over three legs and four heats that adds up to about two minutes of waiting.

Why it matters: A race is only fun to watch if you can see what they're racing on, and bettors can't cheer for an answer they can't see.

Fix: Show the question on the TV as soon as every rider has answered, or after a few seconds, and tick riders off live as they answer ('Dasher answered'). Or let bettors answer along just for bragging rights.

#### Scoreboards show totals only, not what just changed

fun, low. Where: 'Scores so far' after each big round. public/tv.js:927-928. Phone: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-161-phone-Santa_s_Stopwatch_Hold_the_can.jpg

The board lists rank and total. There is no '+250 this round' and no arrows for who climbed or fell, and the phone just says 'You are 2nd of 8 with 1000 points.'

Why it matters: Who just jumped is the bit people react to. Without it the 6-second board is dull to read.

Fix: Save each player's score at the start of every round. Show the +delta and ▲/▼ on the TV, and on the phone say '+250 in Ugly sweater. You are 2nd of 8, up from 5th.'

#### On the drawing screen the sticky Done button covers the last row of stamps

defect, low. Where: Draw view (Ugly sweater, Chimney whispers). public/theme.css:185 .phone .send { position: sticky; bottom: 0 }. Screen: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-055-phone-Ugly_sweater.jpg

Done sticks to the bottom of the scroll area on top of the second row of stamps and the stamp-size chip below them. On the host's phone the host bar sits right under it.

Why it matters: Players tap stamps they can only half see, or hit Done when they meant a stamp. For the host, a tap just below Done lands on Skip this step.

Fix: Give the scroll area bottom padding as tall as the Done button, or move the stamp tray above the canvas. Leave some space between Done and the host bar.

#### Host jobs clash with the host's own turn: the Tonttu! sheet covers their question, and the tree judge scrolls through 17 options

ux, low. Where: Host during play. public/phone.js:232 and :291-305 tonttuSheet; Light Up the Tree judge options at public/more-games.js:710

A Tonttu claim in the middle of a question opens a full-screen sheet over the host's own answer, and their clock keeps running. In Light Up the Tree with 16 players the judge scrolls a list of 16 names plus 'Nobody brought it', while people are running to the table.

Why it matters: The host loses points for doing their job, and judging is slow exactly when it should be quick.

Fix: Let the claimer start it: a 'Tonttu!' button on their own phone sends the host a one-tap approve or decline card that shows the target and the word. For the tree, show the names as a two-column grid of baubles with 'Nobody' at the top.

#### Large Elf Model's word box glues words together

ux, low. Where: Large Elf Model word entry. public/phone.js:431 (removes spaces while you type); public/more-games.js:786 (the TV keeps only the first word)

Typing 'for the' turns into 'forthe' in the box, so words like 'Glögiforthewhole' and 'Rudolphbrokeprod' end up in the text. The TV would keep only the first word, but the phone never sends the space.

Why it matters: The joke works because the room writes one word at a time. Glued words break that rule and are hard to read on the TV.

Fix: When a space is typed, stop the input at the first word (or send it) and flash 'One word only'.

#### Memory Leak says 6 seconds, but the first picture stays up for 7

defect, low. Where: Memory Leak rules. public/rounds/memory.js:748 (SHOW = [7, 6, 6]) vs :765 ('6 seconds'); README.md:26

The rules card says each picture shows for 6 seconds. The first one shows for 7.

Why it matters: A room of developers will notice, and it undercuts the joke about precise timing ('then the garbage collector runs').

Fix: Say 'about 6 seconds', or show the first picture for 6 seconds too.

#### 'Sit this one out' gives no reason

copy, low. Where: Generic text at public/tv.js:512. Triggered in Ugly sweater slogans (public/games.js:96-100) for players with no sweater in play, and in Secret Santa voting (public/games.js:364-367) for the people who wrote the catches

Players left out of a step only see 'Sit this one out / Look at the TV.'

Why it matters: It reads like a punishment or a bug, especially for a late joiner whose sweater wasn't in.

Fix: Let makeView pass a reason: 'You wrote one of these catches, so you don't vote on them.' or 'You joined after the knitting, so there's no sweater for you to name.'

#### 'Bullseye! The room guessed 4.3 on average' sounds like the average was spot on

copy, low. Where: Santa's Census reveal. public/more-games.js:599

'Bullseye!' appears when anyone guessed exactly right, but the sentence goes on to talk about the average, which usually missed.

Why it matters: Players read it as a contradiction and can't tell who hit it.

Fix: 'Bullseye from Tero and Juha! The room guessed 4.3 on average. It was 5.'

#### The Large Elf Model .bar style also applies to the phone's top bar

defect, low. Where: public/theme.css:532 (.bar) vs public/theme.css:131-138 (.phone .bar); phone markup <div class="bar" id="bar"> at public/phone.html:15

The generic .bar rule meant for the TV's word bars also matches the phone's top bar. It gives the bar height: 54px, border-radius: 12px, overflow: hidden, font-size: 34px and the flash/dim animation. The animation only does nothing because --i isn't set on the phone.

Why it matters: Anyone restyling the Elf bars also changes every phone's header, and giving --i a default value would make every phone's top bar dim after 2 seconds.

Fix: Scope the rule to the Elf scene (.llm .bar) or rename the class.

## Visual design

Santa's Party Pack has a real visual identity. All 17 rounds share the same night-sky look with string lights and paper-cut shapes. The flat illustrations carry good developer jokes, prompts and rules are set big (46–68px), and the data-viz reveals (census ruler, casino error bars, stopwatch dot plots) still read at 16 players. The layouts break at both ends of the player range: at 13–16 players the Chimney whispers vote and results run off the right edge of the TV, and at 5–8 players the sweater reveal falls off the bottom. At 9–16 players the sweater slogans and credits are clipped. Smaller truncations hit the rooftop award names, the casino reveal question and the stopwatch axis labels. Identity is the main problem at 12–16 players: each player is a one-letter bauble in a palette with three reds, three purples and three greens, so the piles, dot plots and saddles no longer show who is who. The phone screens are mostly well built (the casino guess/bar/bet flow and the merge grid are excellent), but there are rough spots: the sticky Done button hides the sweater stamps, Skip this step fires on one tap, wins and losses get the same gold display headline, and lists at 16 players run to two screens. Parts of the styling look AI-made: emoji icons next to drawn art, the Fredoka + Mountains of Christmas pairing, middle dots in nearly every status line, and one cream card style for everything. The biggest moments (round winners and the final 'real Santa' screen) are plain lists, and the final one disappears after 10 seconds. Fix the four high-severity items and the finale before the party; the rest is polish.

What works:

- A coherent 'Christmas card at night' world across all 17 rounds and both devices: navy sky, string lights, falling snow, snow hills, cream cards and a gold, red and green palette.
- Custom flat illustrations with developer humour: the loaded sleigh with the git log, merge presents with ripped boxes and bauble piles, the Memory Leak scenes with '404: dog not found', the derby reindeer with saddles in each rider's colour, the /dev/null snowbank, the HALLUCINATION stamp and the mutex badge.
- The writing is genuinely funny and on-brand for developers, for example the calibration report ('A lot like the sprint estimates'), 'git blame' release notes and the Large Elf Model temperature.
- Big type where it matters: 68px prompt cards, 46px rules, a 96px room code, and 38px leaderboard rows that fit 16 players in two columns (cash-out and mission debrief at 16 are clean).
- Data-viz reveals that hold up at 16 players: the census count with stacked guesses on a ruler, the casino error bars drawn as string lights on a log axis, and the stopwatch dot plot.
- Merge round scales well: 10 presents with bauble piles, clear '+400' and 'conflict' marks, and winner chips at 16 players; on the phone the 10-tile grab grid fits above the fold.
- Phone flows that feel designed rather than generic: the casino Guess/Bar/Bet tabs with live ranges and a preview line, the census YES/NO plus number keypad, the hold-to-show secret mission card, and the large COMMIT target.
- The ready row of baubles, the 'Waiting for Tero' pill and the candy-cane timer show at a glance who is still answering and how long is left.

Best screens:

- `/private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-049-tv-Gift_Race_Condition.jpg`: The shipped sleigh with initialled presents next to a git-log terminal: the illustration and the developer joke are one image, and it reads instantly.
- `/private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16c-044-tv-Merry_Merge_Conflict.jpg`: Merge at 16 players: ten drawn presents with bauble piles, ripped boxes for conflicts, clear value and result tags, and two winner chips. Busy but legible, and it scales.
- `/private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-046-tv-Memory_Leak.jpg`: A fully illustrated Christmas scene in the house palette with the '404: dog not found' stamp: the best example of the paper-cut style carrying a joke.
- `/private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16s-041-tv-settled-Santa_s_Census.jpg`: Census reveal at 16 players: lit elf cells, a huge count, and every guess stacked on a ruler with the bullseye glowing. A clear data-viz payoff that works from across the room.
- `/private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-012-phone-cas-chip-Korvatunturi_s_Casino.jpg`: Best phone screen: the Guess/Bar/Bet tabs show progress, the chips show the stake in points, the 'Inside +75 / Outside −25' preview explains the bet, and everything fits above the fold with big targets.

Worst screens:

- `/private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-134-tv-settled-Chimney_whispers.jpg`: Chimney whispers results at 16 players: the right column runs off the edge of the TV, cutting the chain texts and hiding the vote counts of two of the winners.
- `/private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v8s-031-tv-settled-Ugly_sweater.jpg`: Sweater reveal at 8 players: the second row, which holds both winners, sits on the snow hill and the credits are cut off by the bottom edge.
- `/private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-049-tv-settled-Ugly_sweater.jpg`: Sweater reveal at 16 players: every slogan and credit is clipped ('Deck the halls with…', 'Rudolph & To…'), it is unsorted, and it has two badges per item.
- `/private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-126-tv-Rooftop_Run.jpg`: Rooftop awards: three short winner names cut to 'Ton…', 'Cup…', 'Pranc…' on a screen that is otherwise two thin rows in an empty sky.
- `/private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-055-phone-Ugly_sweater.jpg`: Phone sweater: the sticky Done bar covers half the stamp tray, and 'Skip this step' wraps to two lines in the host bar under the thumb.

What reads as AI-made:

- Emoji used as the icon system in every round, in glossy system style next to flat drawn art: the Mission and Tonttu chips, the mutex lock, Krampus, the quorum ballot box, the rooftop option icons, the casino rungs, the podium medals, a light bulb before every fact, and sparkles as the currency.
- Middle-dot separators in nearly every status line, about 40 in the code: 'Ride 1 of 3 · Roof 1 of 5 · 16 riders aboard', 'Question 1 of 5 · a number', 'Item 1 of 5 · Tero judges', 'p50 287 ms · p99 416 ms · …', 'Start · about 23 min', 'Send · 2', 'Mrs Claus · Donner's pick', 'Inside: +75 · Outside: −25'.
- The stock Google Fonts pairing of Fredoka (rounded UI) and Mountains of Christmas (novelty display), with the display face also used for numbers.
- One component for everything: a cream rounded card with an 18px radius and a hard offset shadow is used for prompts, answers, buttons, legends, podium steps, awards and list rows.
- Every round opens with the same symmetric, centred 'display title plus one grey subtitle' screen, followed by the same rules card with red bold keywords.
- Pill chips and number badges everywhere: red numbered circles, green vote pills and status pills, including on reveals where they add no information.
- Phone waits are a centred gold title with 'Look at the TV.' on an empty navy screen.
- Rules are explained in paragraphs of 4–5 sentences on screen (casino, census and rooftop intros) instead of shown through a demo.
- Reveals are the vote grid re-rendered with the winner's card turned gold, instead of a staged payoff; the finale is the same scoreboard as between rounds.

Findings:

#### Chimney whispers vote and results run off the right edge of the TV at 13–16 players

defect, high. Where: TV, Chimney whispers vote and reveal at 16 players: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-130-tv-settled-Chimney_whispers.jpg and /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-134-tv-settled-Chimney_whispers.jpg; public/theme.css:334 (.chains grid-template-columns: repeat(var(--cols,1), 1fr)), public/theme.css:341 (.chains.many .card > span:nth-child(2) nowrap), public/games.js:255

With more than 12 chains the list becomes .chains.many: two columns of one-line labels with ellipsis. The tracks are plain 1fr and .chains .card keeps overflow visible, so each card's min-content (the whole 'start → end' label) sets the column width. The right column starts at about x=1210 of 1920 and runs off the screen, cutting entries 2–16 ('→ A gi', '→ Rudolp'). On the reveal, the right column's vote pills are not visible at all, including those of two of the three gold winners (#6, #16).

Why it matters: This is the vote and the payoff of a 4–5 minute round, at the expected party size. Half the options can't be read and the winners' counts are literally off the TV.

Fix: Use `grid-template-columns: repeat(var(--cols,1), minmax(0,1fr))` and add `min-width: 0` to .chains .card. Then replace the one-line ellipsis with a 2-line clamp at about 30px, or show only how each chain ended (the start was already seen in the replay).

#### Sweater results fall off the bottom of the TV at 5–8 players

defect, high. Where: TV, Ugly sweater reveal with 7 sweaters: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v8s-031-tv-settled-Ugly_sweater.jpg (settled), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-067-tv-Ugly_sweater.jpg; vote screen /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-066-tv-Ugly_sweater.jpg; public/games.js:118–119 (cols/size), public/theme.css:315 (.rack), public/theme.css:320 (.rack .by)

For 5–8 sweaters the rack uses 4 columns at --s:300px. Each item is a 300px canvas, a slogan card and a two-line 'Knitted by X, slogan by Y' credit, about 450px tall. Two rows plus the title need about 1000px of a 1080px stage whose bottom is the snow hill. In the settled shot the second row's slogans sit on the hill, and the credits ('Knitted by Comet, slogan by Mrs Claus') are cut off by the bottom edge. The two gold winners are in exactly that row.

Why it matters: 8 is the most likely party size and this is the reveal of a drawing round. The winners are the part that gets clipped.

Fix: Size from the available height, not the item count: for 5–8 items use --s:220–240px with one-line credits ('Tonttu + Rudolph'). Better, sort by votes and show the winner large above a small grid of the rest.

#### Sweater slogans and credits are clipped at 9–16 players

defect, high. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-045-tv-settled-Ugly_sweater.jpg (vote), /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-049-tv-settled-Ugly_sweater.jpg (reveal); public/theme.css:323 (.rack.many .slogan -webkit-line-clamp: 2), public/theme.css:324 (.rack.many .by ellipsis), public/games.js:118–119 and :123

Above 8 sweaters the rack has 8 columns of 190px sweaters, slogans clamped to two lines and credits on one line. Even the short test slogans are cut: 'Deck the halls with…', 'Santa saw your…', 'Made by an elf on a…', 'Knitted under…'. Credits read 'Rudolph & To…', 'Jack Frost & V…', 'Gingerbread …'. The reveal is unsorted, and the two winners are marked only by a gold slogan background. Each sweater has two badges (red entry number, green vote count).

Why it matters: The slogan is the joke and the credit is the glory, and both are what the room wants to read. Real slogans typed by colleagues will be longer than these.

Fix: Make the reveal a podium: the top 3 sweaters large with full slogans and full names, and the rest as a strip of small thumbnails with vote counts. For the 9–16 vote screen, drop the credit, allow 3 lines at about 26px, or show the rack in two pages of 8.

#### At 12–16 players the baubles stop telling people apart

visual, high. Where: Ready row /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-015-tv-settled-Ugly_sweater.jpg; stopwatch /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16k-013-tv-settled-Santa_s_Stopwatch_Hold_the_can.jpg; census ruler /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16s-041-tv-settled-Santa_s_Census.jpg; merge piles /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16c-044-tv-Merry_Merge_Conflict.jpg; derby /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-008-tv-Reindeer_Derby.jpg; public/tv.js:36–40 (initial), public/tv.js:47–50 (COLORS), public/theme.css:99 (.bauble)

Each player is a coloured circle with one capital letter. With 16 test players there are two each of T, G, C and D. The palette has three reds (#d62839, #c9184a, #e5383b), three purples (#9b5de5, #b5179e, #7209b7), three greens and three blues. In w4-008 Olaf's and Tero's saddles are the same red. In the candle result the most impatient and the most patient player are both a green-ish 'G'. Real Finnish office names will collide even more (several Mikas, Juhas and Annas).

Why it matters: The visual reveals (dot plots, ruler stacks, piles on presents, snowbank, saddles) only work if people can find themselves. At 16 players the room will keep asking 'which G is me?'.

Fix: Use a two-character monogram when initials clash (for example 'Mi' and 'MK'). Choose 16 hues that are clearly apart, or add a second cue such as a stripe or star pattern per player. Put short name labels on the reveal screens, not only on the podium.

#### The finale is the mid-game scoreboard and lasts 10 seconds

fun, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-147-tv-final.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-051-phone-final.jpg; public/tv.js:941–946, public/tv.js:852 (scoreboard)

'The real Santa is Vixen' uses the same two-column list as 'Scores so far', with the top row in gold. After a fanfare and a 10-second nap the TV goes back to the join/QR lobby. The phone shows the generic wait view ('The end. You came 3rd of 8 with 60 points.'), with Skip this step and End game still in the host bar.

Why it matters: The end of a 25-minute game for 16 colleagues is the photo moment. It looks like any between-rounds screen and is gone while people are still cheering.

Fix: Build a real finale: count up from last place, show a podium with the top 3 large, give the winner a crown or star with confetti, and add one award line per round. Keep it on screen until the host taps 'Back to lobby'. On phones, show the player's rank card with their bauble and hide the host controls.

#### Host bar: Skip fires on one tap and sits under the thumb

ux, medium. Where: Phone host bar: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-013-phone-Ugly_sweater.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-057-phone-Chimney_whispers.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-055-phone-Ugly_sweater.jpg; public/phone.js:227 (skip, no confirm), public/phone.js:229 and :300 (native confirm()), public/theme.css:194–195 and :355–356

'Skip this step' is the bottom-left chip, right under the game's own controls, and ends the current step for everyone with no confirmation. When the detective-emoji 'Tonttu!' chip appears, 'Skip this step' wraps to two lines and the four chips get uneven heights. End game and the mission awards use the browser's native confirm() dialog, which on iOS shows the page address as the title.

Why it matters: The host is also a player. One stray tap during a 40–50 second drawing step throws away everyone's work, and the native dialogs break the look.

Fix: Put host actions behind one 'Host' button or a long press, make Skip need a second tap ('Tap again to skip'), use one-word labels ('Skip', 'Mission', 'End'), and replace confirm() with an in-app sheet.

#### Phone sweater: the sticky Done button covers the stamp tray

defect, medium. Where: Phone, Ugly sweater draw step: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-055-phone-Ugly_sweater.jpg; public/theme.css:185 (.phone .send sticky), public/theme.css:167 (.phone .easel width: min(100%, calc(100dvh - 400px), 560px))

On a 390x844 phone with the host bar, the sticky 'Done · 2' bar sits over the second row of stamps (candy cane, can, mug and ladybird are half hidden) and over the stamp-size button below it. That button can only be reached by scrolling under Done.

Why it matters: Stamps are the fun part of the sweater. Half of them look disabled, and a thumb drawing near the bottom can hit Done, which sends at once.

Fix: Subtract the tray and host-bar height from the easel calc, or put the stamps in one horizontally scrolling row. Make Done non-sticky during drawing, or ask for a second tap.

#### Stopwatch results: axis end labels wrap and the target label touches the title

defect, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16k-024-tv-settled-Santa_s_Stopwatch_24_12.jpg ('29.00 / s'), /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16k-013-tv-settled-Santa_s_Stopwatch_Hold_the_can.jpg ('10.00 / s'), /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16c-168-tv-settled-Santa_s_Stopwatch_Catch_the_fa.jpg ('700 / ms'), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-124-tv-Santa_s_Stopwatch_24_12.jpg; public/theme.css:475 (.timeline .axis span), public/theme.css:477 (.timeline .mark span top:-40px), public/more-games.js:494 and :477

The right axis label sits at left:1500px with translateX(-50%) and no white-space: nowrap, so the number and its unit break onto two lines on every stopwatch result at 8 and 16 players. The gold target label ('24.12 s') sits right under 'Closest to 24.12', and the two lines touch. When more than 5 results fall within about 0.4 s, the rows are capped at 5 (more-games.js:477) and extra baubles stack on top of row 5 (w4-124).

Why it matters: These are lean-in moments when the room checks who won. A broken unit and a crowded heading look sloppy at 3–5 m.

Fix: Add white-space: nowrap and right-anchor the last label (translateX(-100%)). Give the timeline 30–40px more top margin. Allow up to 7 rows, or shrink the baubles when the rows run out.

#### Rooftop awards cut short names when there is a tie

defect, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-126-tv-Rooftop_Run.jpg; public/rounds/rooftop.css:93 (.rt-final .rt-aw-what width 440px), public/rounds/rooftop.css:97 (.rt-aw-name max-width 300px, ellipsis)

'Last elf standing' with three winners shows 'Ton…', 'Cup…', 'Pranc…' (Tonttu, Cupid and Prancer, names of 5–7 letters). The fixed 440px label column and the value column leave about 120px per name.

Why it matters: An award nobody can read is not an award, and ties are common with 12–16 riders.

Fix: Let the winners wrap onto their own line under the award label, or stack label, names and value inside each card. Never cut names shorter than about 12 characters.

#### Casino reveal cuts the question to one line

defect, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-016-tv-settled-Korvatunturi_s_Casino.jpg ('…About how m…'), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-069-tv-Korvatunturi_s_Casino.jpg; public/rounds/casino.css:44 (.cas-rev .cas-ht nowrap + ellipsis)

The reveal header is a single nowrap line with ellipsis. For the longer questions (the Bing Crosby one, the Rudolph booklet one) the part that is lost is the actual question ('About how many copies?').

Why it matters: 'Truth: about 50 million' means nothing if the question is gone, especially for people who looked away while betting.

Fix: Allow two lines (line clamp 2) at 30–32px, or show a short form of the question in the reveal ('White Christmas: copies sold').

#### 'The tree is lit!' shows over a dark tree

defect, medium. Where: TV, end of Light Up the Tree: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16b-142-tv-settled-Light_Up_the_Tree.jpg; public/more-games.js:743

The closing card always says 'The tree is lit!', whatever the number of lit bulbs. In the capture all five bulbs are grey and the card still celebrates.

Why it matters: The one screen that wraps up the round contradicts its own picture, so it reads as a bug.

Fix: Branch on the count: 5 of 5 gives 'The tree is lit!' with a glow; 1–4 gives '3 of 5 lights. Good enough for an office tree.'; 0 gives 'The tree stayed dark.'

#### The nicotine pouch icon is a blank grey disc

defect, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-144-tv-Light_Up_the_Tree.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v8s-040-tv-Light_Up_the_Tree.jpg; public/more-games.js:642 (U+26AA medium white circle)

Each fetch item gets a 200px emoji. For 'an unused nicotine pouch' this is the medium white circle, which renders as a plain grey ball and looks like a missing image or placeholder.

Why it matters: At 200px it is the biggest thing on the screen, in a round that otherwise looks hand-made.

Fix: Draw the five items as flat SVGs in the tree's style (round tin, sock, laptop, can, ornament), or at least use a recognisable picture and put the word under it.

#### Long single-column lists on the phone at 12–16 players

ux, medium. Where: Judge list /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v8s-042-phone-Light_Up_the_Tree.jpg; Tonttu sheet /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-010-phone-sheet-Ugly_sweater.jpg; vote /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-046-phone-Ugly_sweater.jpg; round picker /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/extras-phone-host-round-picker-bottom.jpg; public/more-games.js:710, public/phone.js:293–303, public/phone.js:268–283

The fetch judge gets one full-width row per player plus 'Nobody brought it'. That is 9 rows at 8 players, with the last row under the host bar, and 17 rows at 16. The host's Tonttu sheet is 15 rows of about 80px. Votes at 16 players are 15 rows of about 100px. In the round picker, Start is the last element after 17 rows.

Why it matters: The judge has to pick a name within seconds while people race to the table. Scrolling through 16 names, or down to 'Nobody', is slow and error-prone.

Fix: Use a 2- or 3-column grid of bauble+name buttons (16 fit above the fold) and pin 'Nobody brought it' at the top. Use compact one-line vote rows at 16. Make the picker's Start button sticky.

#### Phone results: numbers in the display font, and losses look like wins

visual, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-013-phone-cas-sent-Korvatunturi_s_Casino.jpg ('−25' in gold), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-011-phone-Undercover_Tonttu.jpg ('+50' reads '+5o'), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-025-phone-Reindeer_Derby.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-020-phone-Memory_Leak.jpg; public/phone.js:362 (h1.big.display), public/theme.css:143 (.phone .big gold)

Every phone result headline is 38px Mountains of Christmas in gold. Its old-style figures make '+50' read like '+5o' and '1 on Vixen' like 'l on Vixen'. A loss ('−25', 'Leaked', 'No points', 'Too slow') gets the same gold celebration as a win.

Why it matters: The phone result is each player's private payoff. It should be readable at a glance and feel different for a win and a loss.

Fix: Set numbers in Fredoka 600 with tabular figures. Add result states: a win in green with a small bounce or confetti, a loss in muted snow or red. Keep the display font for words.

#### A lot of TV text is too small to read from 3–5 m

visual, medium. Where: public/theme.css:289 (.elf small hex 20px) and :284 (18px when many), :293 (.tally .t 23px), :270 (.join .url 24px), :462 (.terminal 24px), :475 (axis 24px), :497 (.ruler .tick 26px), :320 (.rack .by 26px); screens /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-148-tv-lobby_after.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16b-173-tv-settled-Korvatunturi_s_Casino.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-017-tv-Reindeer_Derby.jpg

A lot of secondary text is 18–26px on the 1080p stage: lobby hex codes and answer tallies, the join URL, the git-log terminal, axis and ruler ticks, sweater credits, derby time tags, Large Elf Model bar labels, and the casino name column at 16 rows. On a 55" TV, 24px Fredoka has an x-height of about 7–8 mm. At 4 m that is roughly 6–7 arcminutes, well under the 10–15 needed for comfortable reading, and the grey (--snow-2) on navy loses more.

Why it matters: Much of this text carries the jokes (git log, hash collisions, credits) or data people need (ticks, names).

Fix: Set a TV type scale with a 30px floor for anything meant to be read (28px only for decoration), and lighten secondary text (snow at 85% instead of snow-2).

#### Large Elf Model words in player colours fade on cream

visual, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16s-061-tv-settled-Large_Elf_Model.jpg ('the' in light blue), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-090-tv-Large_Elf_Model.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-115-tv-Large_Elf_Model.jpg; public/theme.css:523 (.tok.by { color: var(--c) })

Each sampled word is set in its author's colour on the #f6f1e7 card. Amber #f2a20c, teal #2ec4b6, light blue #4cc9f0 and light green #90be6d come out at about 1.7–1.9:1 contrast, so those words fade out of the sentence.

Why it matters: The finished text is read aloud as the payoff, and patchy words break both the sentence and who wrote what.

Fix: Keep the words in ink and mark the author with a coloured underline or a small bauble after the word, or use darkened versions of the player colours for text.

#### Emoji icons clash with the flat paper-cut art

visual, medium. Where: Rooftop /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16b-060-tv-settled-Rooftop_Run.jpg (emoji reindeer pulling the drawn sleigh), casino ladder /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-029-tv-settled-Korvatunturi_s_Casino.jpg, podium /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16k-024-tv-settled-Santa_s_Stopwatch_24_12.jpg, fetch /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-134-tv-Light_Up_the_Tree.jpg; public/rounds/rooftop.css:51 and rounds/rooftop.js:631 (.rt-deer), public/more-games.js:487 (medals), public/more-games.js:638–644, public/rounds/casino.css:20 and :88

The illustrations are flat, matte and drawn in the palette, but many icons are glossy system emoji. Examples: the reindeer pulling the sleigh; the star, sock, money-bag and sled on the casino rungs next to a CSS bauble; the 200px fetch items; ogre for Krampus and a ballot box for the quorum sack; medals at about 20px beside 52px baubles; a light bulb before every fact; sparkles as the currency; slot-machine, monkey and life-ring award icons. They also change with the operating system of the TV computer and of each phone.

Why it matters: Mixed styles make the screens look assembled. A drawn reindeer next to an emoji reindeer is the most visible case.

Fix: Replace the recurring ones (reindeer, medals, casino rungs, the Mission chip, fetch items, the currency) with small SVGs in the same paper-cut style. Keep emoji only where the emoji look is itself the joke.

#### At 16 players the replays become long slideshows on a half-empty screen

fun, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-069-tv-settled-Chimney_whispers.jpg; public/games.js:226–242 (chain replay), public/games.js:108–115 (sweater catwalk), public/games.js:426 (letters read one by one)

With 16 players the chain replay takes 16 × (3 + 4 + 3 + 2.5 s), about 3.3 minutes, each a 3-card strip in the middle of an empty sky. The catwalk shows 15 sweaters × 4.5 s, and the letters are shown one per screen.

Why it matters: A room of 16 loses attention fast, and the screen has room for 2–4 chains or sweaters at once.

Fix: At 13+ players show 2 chains side by side (or 4 in a grid), shorten each link to 2 s, and let the host tap to advance. Show sweaters 4 at a time.

#### Results grids are unsorted and the badges read as ranks

visual, low. Where: Letters /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-164-tv-settled-Letters_to_Santa.jpg, Secret Santa /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16c-185-tv-settled-Secret_Santa_from_hell.jpg, sweater /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-049-tv-settled-Ugly_sweater.jpg; public/theme.css:303 (.answer .num), :309–311 (.answer .votes, red on the winner), :318 (.rack .num)

The reveals reuse the vote layout. Each entry keeps its red entry-number circle and gains a green vote pill, and the winner's pill turns red. In the letters reveal the first card reads '12 Artisanal coal' with a red '4' next to it. The grids are left-aligned, so 5 items leave one orphan card and uneven heights.

Why it matters: The room has to work out which number is the rank, which is the vote count, and who won.

Fix: On reveals, drop the entry number, sort by votes, write '4 votes' as text, and give the winner its own larger card with the author's bauble.

#### Red means good, bad and neutral

visual, low. Where: public/theme.css:349 (.board .line .pts red), :350 (.first gold row, red score on gold about 2.7:1), :483 (.podium .step b red times), :311 (winner's votes red); /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16b-185-tv-settled-Korvatunturi_s_Casino.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-147-tv-final.jpg

Red is used for: points on the leaderboard and cash-out ('+150'), podium times next to green points, and the winner's vote badge. Red also marks −50, 'conflict', the cross marks and losses. On the final board, the winner's score is red on gold.

Why it matters: Colour is the fastest cue on a TV, and here it means different things on different screens.

Fix: Use red only for loss or conflict, green for gains, gold for winners, and ink for neutral data such as times and totals.

#### Chimney whispers: what to draw is the smallest text on the phone

ux, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-061-phone-Chimney_whispers.jpg; public/phone.js:617 (prompt rendered as p.hint)

'Draw this: Rudolph reviewing a pull request' is 16px grey hint text above a large canvas. Other views put the prompt in a 20px .card.prompt (phone.js:504).

Why it matters: In a telephone game the phrase is the whole task, and players glance back at it while drawing.

Fix: Render it as .card.prompt at 20–22px in ink on cream, and keep it visible while drawing.

#### Phone question cards look like answer buttons

ux, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v8s-042-phone-Light_Up_the_Tree.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-046-phone-Ugly_sweater.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-002-phone-lobby.jpg; public/theme.css:70–75 (.card), public/theme.css:94 (.btn.paper)

The question is a raised cream rounded card with a drop shadow, almost identical to the cream answer buttons under it.

Why it matters: First-time players tap the question, and the eye can't separate what is being asked from the choices.

Fix: Show the question as snow text on navy, or as a flat card without a shadow. Keep the raised cream look for things you can tap.

#### Merge: the tree's star overlaps rule text that wraps to two lines

defect, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-123-tv-Merry_Merge_Conflict.jpg; public/rounds/merge.css:144 (.merge-tree bottom:60px; height:min(96%, 520px))

The tree is 96% of the yard height but starts 60px up, so it overflows the yard whenever the yard is shorter than about 1500px. When the news line wraps (the quorum rule), the star sits on 'fewer, nothing.'.

Why it matters: Text with a star on top of it looks broken.

Fix: Use height: min(calc(100% - 60px), 520px).

#### Casino 'Bauble' rung sits lower than the others

defect, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-029-tv-settled-Korvatunturi_s_Casino.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-076-tv-Korvatunturi_s_Casino.jpg; public/rounds/casino.css:5 (.cas-bb), public/rounds/casino.css:20 (.cas-ri)

The Bauble rung uses a CSS bauble (0.85em, vertical-align −0.08em) while the others are 60px emoji with line-height 1.1. Its name, range and multiplier sit about 15px lower than its four neighbours.

Why it matters: One misaligned card in a row of five stands out on a big screen.

Fix: Give .cas-ri a fixed height with flex centring, so every icon fills the same box.

#### Census 'Bullseye!' is attached to the room average

copy, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16s-041-tv-settled-Santa_s_Census.jpg; public/more-games.js:599

The line reads 'Bullseye! The room guessed 6.5 on average. It was 6.' The bullseye refers to one person's exact guess (the glowing B bauble), but the sentence reads as if the average hit, and the person is not named.

Why it matters: The exact guesser is the hero of the reveal.

Fix: 'Bullseye: Blitzen guessed exactly 6. The room's average was 6.5.'

#### Small copy inconsistencies

copy, low. Where: Secret Santa /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16c-181-tv-settled-Secret_Santa_from_hell.jpg; casino phone /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-013-phone-cas-sent-Korvatunturi_s_Casino.jpg; cash-out /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16b-185-tv-settled-Korvatunturi_s_Casino.jpg; public/phone.js:468, :626, :694

Several small inconsistencies:
- Wish cards use straight quotes ("I wish for a quiet open office") while the rest uses curly quotes.
- 'You have 75 [sparkles] .' has a space before the period.
- Ties are shown as '8th, 8th' in the casino cash-out but as '=5th' on the scoreboard.
- The phone countdown appears in three styles: a red 'N s' on the card, a suffix on the button ('Send · 2', 'Done · 2'), and the TV candy bar.

Why it matters: Each one is small, but together they make the game feel unfinished.

Fix: Use curly quotes everywhere, attach the currency icon to the number, use '=8th' for ties, and show the phone countdown in one place with a static button label.

#### The same information is shown twice on reveal screens

visual, low. Where: Memory /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16c-098-tv-Memory_Leak.jpg; candle /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-166-tv-Santa_s_Stopwatch_Hold_the_can.jpg

Memory shows the right answer twice: a gold tick bar '3', then the green '3' row of the breakdown. The candle round shows a row of player baubles that duplicates the ready row under it.

Why it matters: Repeats take space and make the eye hunt for a difference.

Fix: Drop the gold answer bar and mark the correct row instead. Hide #who when the scene already lists the players.

#### Most phone waits are an empty navy screen

fun, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/v16a-013-phone-Ugly_sweater.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-007-phone-Memory_Leak.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/visrev/small/vcas-051-phone-final.jpg; public/phone.js:360–363

Most waits are a centred gold display title and 'Look at the TV.' in grey, with two-thirds of the screen empty. The end screen uses the same template.

Why it matters: Phones are in hand all evening. A bit of life keeps people engaged and makes the end feel like an end.

Fix: Show the player's bauble large with their last result, or a 'cheer' button that pops a bauble on the TV.

#### Lobby: small QR code, small text, unused space

visual, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-148-tv-lobby_after.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-001-tv-lobby.jpg; public/theme.css:267–272 (.join canvas 300px, .url 24px), public/theme.css:289

The QR code is 300px, about 19 cm on a 55" TV, which scans from roughly 2 m. The URL is 24px grey, and the hex codes are 18–20px under small ornaments. The lower right third of the lobby is empty at 16 players.

Why it matters: Sixteen people join at once from around the room, so a bigger code means less crowding at the TV.

Fix: QR at 420–480px, URL at 32px, and larger ornaments with names at 28px.

#### The look and the join flow depend on two CDNs

ops, low. Where: public/theme.css:3 (Google Fonts @import), public/index.html (QR library from cdnjs), README.md

Without internet at the venue:
- Fredoka falls back to Avenir Next, Trebuchet MS or system-ui.
- Mountains of Christmas falls back to Snell Roundhand on Macs and Georgia elsewhere.
- The lobby QR code does not render.

Why it matters: Office party networks are often guest Wi-Fi with captive portals, and a missing QR code blocks the whole game.

Fix: Self-host both woff2 files and the QR library in public/.

## Running it on the night

The local run is enough on its own for this party. One `node server/server.js` with nothing to install brings up the TV page on localhost, which finds the LAN address and draws the QR code. Recovery is good too: in my runs a TV reload kept the room, players and scores and offered Continue, a relay restart rebuilt the room by itself, and dropped or late phones were handled. Timing fits the target: adding up the simulation times, the default nine rounds take about 20.6–22 min at 8–16 players (the picker says about 23), so 25–30 min with joining; the full pack is about 55 min, and the picker shows that total. The verdict is "ok" rather than "easy" because the likeliest failures are around the game, and the README barely covers them: the laptop's firewall, a work VPN, phone hotspots that take only 5–10 devices, guests on mobile data, a TV computer without internet (no QR code at all), and a join address that can point at a VM or VPN adapter. In the game itself: the join address disappears from the TV once play starts; the host is whoever scans first and the role moves without notice; Skip has no confirm and throws away unsent work; and the TV's "server not running" warning never appears (checked: hidden in 20 of 20 polls during a 10 s outage). Most fixes are small: bundle the QR library, show a join strip during play, confirm Skip, a few-line timer fix, and a fuller party-night checklist.

Verdict: **ok**.

What works:

- One command, no dependencies: `node server/server.js` serves everything with cache-control no-store, and nothing needs building or installing.
- The TV finds its LAN address itself and prints the QR code, the address and a 4-letter code. A phone that lands on `/` is sent to the phone page.
- Recovery is genuinely good. Phones reconnect and keep half-done work. A TV reload keeps players and scores and offers Continue (checked). A relay restart rebuilds the room by itself (checked). Dropped phones get 8 s of grace and 60 s of re-dealing. The TV names who it is waiting for, and after 75% have answered the rest get 15 s, so one slow phone can't hold up the room.
- Host controls live on the host's phone: the round picker shows minutes and a total and remembers the picks, End game asks for confirmation, and the Light Up the Tree judge follows whoever is host.
- Joining mid-game works once someone has the address: the phone says 'Game in progress — you join at the next question' and gets its own secret mission. A 17th player sees 'The room is full', and duplicate names are numbered.
- The room key stops anyone with the code from hijacking the TV, and the ?test keys do nothing on party night.
- The practice page with NPCs lets a host rehearse alone, and ?test plus B and Space allows a real-phone test without a full room.
- The default lineup fits the target: about 20.6, 21.1 and 22.0 min of play at 8, 12 and 16 players in the simulations, matching the picker's 'about 23 min'. The full pack is about 55 min, and the picker makes that visible.
- Ornament Hash keeps early arrivals busy while others join, and the lobby marks the host ('host · …').
- The TV page holds a screen wake lock on localhost (available in a secure context, checked), and the lobby reminds the host to click for sound.

What the reviewer ran:

- Read README.md, server/server.js, public/index.html, phone.html, practice.html, tv.js, phone.js, games.js, more-games.js, practice.js and rounds/rounds.js, plus the key screens, setup screenshots and the three simulation summaries.
- `node --version` → v22.16.0. `lsof` showed 3971 free and 3030 in use by the owner's preview server, which I didn't touch.
- `PORT=3971 node server/server.js` in the background → 'relay listening on 3971'. Killed at the end (pid 96545); ports 3971–3973 are free again and the repository is unchanged (`git status` clean).
- curl against :3971: /, /index.html, /phone.html, /practice.html, /lan.json, /theme.css, /tv.js, /rounds/derby.js and /stamps/star.svg → 200; /nope.html, /../server/server.js, /%2e%2e/server/server.js and a plain GET of /ws → 404. /lan.json → {"origin":"http://192.168.68.122:3971"}. phone.html also loads through the LAN address, with cache-control: no-store.
- curl to cdnjs (QR library) and Google Fonts → both 200, so this machine has internet.
- partynight.mjs (TV in headless Chrome, phones as WebSocket clients, port 3971). The lobby drew the QR code for 192.168.68.122:3971/phone.html, and wake lock was available on localhost. The first phone (Anna) became host before the organiser. During play the room code and address were absent from the TV. The host phone dropped → the next phone got the host bar 3.0 s later, with no TV notice. The host came back → the role returned to her. A late joiner saw 'Game in progress — You join at the next question'. A TV reload mid-pack kept the code and scores, the host was offered 4 rounds to continue, and Continue resumed. Closing the TV tab and opening a new one → new code HWDV, with phones stuck on the old code.
- second.mjs (own relay on 3972): a second, normally opened TV tab got its own room (WULC) while the first kept running. SIGTERM on the relay and a restart → the TV and phones came back to the same room with the lobby intact.
- outage.mjs (own relay on 3973): killed the relay under a live TV → #status was hidden in 20 of 20 polls over 10 s; the 'server not running' hint never showed.
- `PORT=3971 node server/server.js` while 3971 was busy → 'uncaught: Error: listen EADDRINUSE…' with a stack trace, exit code 0.
- lanpick.cjs (a copy of the /lan.json selection logic): with sample interface lists it chose VirtualBox 192.168.56.1, VMware 192.168.150.1, a Windows VPN adapter 10.212.134.7 and Parallels vnic0 when they came before Wi-Fi. Hyper-V/WSL, docker and tun were filtered correctly.
- offline.mjs: blocked cdnjs and Google Fonts → the QR box was blank while the TV still said 'Scan the code to join'; the address and code were still visible. Screenshot: /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/tv-lobby-offline.jpg.
- practice-then-tv.mjs: practice.html, then http://localhost:3971/ in the same tab → the TV reused practice room TVWM and carried over plan ['census'] and player 'You'.
- Added up the per-round simulation times for the default nine rounds: 20.6, 21.1 and 22.0 min at 8, 12 and 16 players, including the ornament check, debrief and final scores. All 17 rounds come to about 55–56 min of play.
- Scripts: /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/ (partynight.mjs, second.mjs, outage.mjs, offline.mjs, practice-then-tv.mjs, lanpick.cjs).

Findings:

#### Network setup: no firewall or VPN step, and a phone hotspot can't hold the room

ops, high. Where: README.md:80 (Party night checklist, Local run), README.md:42-50 (Run it locally)

The only network advice is: guest Wi-Fi may isolate devices, so use your own router or a phone hotspot, and try one phone the day before. Four things are missing. (1) The laptop's firewall: with the macOS firewall on, macOS asks whether node may accept incoming connections, and that dialog can sit unanswered on the laptop screen while you look at the TV. Windows Defender blocks Node on networks marked Public, which is the default for a new venue Wi-Fi or hotspot. (2) A full-tunnel work VPN blocks LAN traffic. (3) Phone hotspots often take only about 5–10 devices, too few for 8–16 phones plus the laptop. (4) A router without internet means no QR code (see the QR finding). All four look the same as client isolation: the QR link just doesn't load, and the game can't explain why because its page never loads.

Why it matters: This is where a local party game most often fails before it starts, and the host only finds out with 16 people watching.

Fix: Add to README: allow node through the firewall (macOS: Allow; Windows: tick Public as well as Private, or mark the network Private); turn the VPN off; use the venue's own (non-guest) Wi-Fi or a travel router with internet, and a hotspot only for small groups; test at the venue with the party laptop and a phone with mobile data off. Optionally have the server print on start: 'Phones can't open the address? Same Wi-Fi? Firewall? VPN?'

#### Late joiners can't see where to join once the game starts

ux, high. Where: public/tv.js:738-789 (refreshLobby is the only code that shows #join-url and #join-code); checked with /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/partynight.mjs

The QR code, join address and room code appear only in the lobby. During play the TV never shows them: in my run neither the room code nor the address was in the TV text, and phones don't show the room code either. Three kinds of people need a way in after the start: latecomers, people back with a charged phone, and guests whose phone was on mobile data during the lobby. Each one needs someone to read out something like '192.168.68.122:3030/phone.html' and the code.

Why it matters: The README promises late joiners a mission, but getting in means interrupting the host for most of the 25–30 minutes.

Fix: Show a small join strip on the TV during play (address and code, or a ~120 px QR in a corner), at least on the round title cards and 'Scores so far'. Alternatively, add a host-bar button 'Show join code' that puts the QR on the TV for 20 s.

#### The TV never shows its 'game server not running' warning

defect, medium. Where: public/tv.js:282-286 (sock.onclose) and public/tv.js:300-311 (setOffline)

When the relay is gone, each reconnect fails within milliseconds and calls setOffline(true) about once a second. That clears and restarts the 2-second timer, so the strip 'Not connected to the game server… Is node server/server.js still running?' never appears. Checked with /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/outage.mjs: after killing the relay under a live TV, #status was hidden in 20 of 20 polls over 10 s. Meanwhile the phones say 'Can't reach the game. Are you on the same Wi-Fi as the TV?'

Why it matters: If the host closes the terminal or presses Ctrl+C by mistake, the TV looks normal (questions keep timing out with no answers) while everyone checks their Wi-Fi.

Fix: Start the timer once per outage: in setOffline(true), return early if a timer is already pending or the strip is already shown, and reset offlineTimer to null when it fires and on reconnect. Make the phone message mention the server too ('…or the game laptop is offline').

#### No internet on the TV computer means no QR code

ops, medium. Where: public/index.html:36 (qrcode-generator from cdnjs), public/theme.css:3 (Google Fonts), public/tv.js:831-833 (drawQr returns silently)

The QR library loads from cdnjs. With cdnjs and Google Fonts blocked (an offline travel router, a hotspot without data, a captive portal), the lobby card shows an empty cream box while the text still says 'Scan the code to join.' The address and code are still shown, and the fonts fall back fine. Screenshot: /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/tv-lobby-offline.jpg.

Why it matters: The README's own fix for client isolation ('use your own router') often means a router without internet, and then 8–16 people have to type an IP address.

Fix: Bundle qrcode-generator (MIT, about 20 KB) in public/, and either self-host the two fonts or rely on the fallbacks, so the local run works fully offline. Until then, show 'Type this address on your phone' when the qrcode function is missing.

#### The join address can point at a VM or VPN adapter, and is read only once

defect, medium. Where: server/server.js:49-60 (/lan.json), public/tv.js:1025-1032 (fetched once at load)

The adapter filter misses common virtual adapters. I ran the exact selection code on sample interface lists (/private/tmp/claude-501/s/901040474590/scratchpad/hostlens/lanpick.cjs). When listed before Wi-Fi, it picks 'VirtualBox Host-Only Network 192.168.56.1', 'VMware Network Adapter VMnet8 192.168.150.1', a Windows VPN adapter 'Ethernet 3 10.212.134.7' and Parallels 'vnic0 10.211.55.2'. With Wi-Fi down it falls back to any address (here a utun VPN address). The TV fetches the address once, so a TV page opened before joining the party Wi-Fi keeps a stale or localhost address until reloaded. There is no override, and the server doesn't print the address.

Why it matters: On a developer laptop with VMs or a VPN, the QR code can point nowhere without any warning.

Fix: Accept an override (for example JOIN_URL=http://192.168.1.23:3030). Print all candidate addresses and the chosen one at startup. Extend the filter (virtualbox, vmware, vethernet, vnic, ppp, ipsec, zerotier). Fetch /lan.json again whenever the lobby is shown, and warn on the TV when the join address is localhost.

#### The host is whoever scans first, the role moves without notice, and it can't be handed over

ux, medium. Where: public/tv.js:450 (vip(): first online non-bot in join order), public/tv.js:330-338 (goOffline), README.md:50

In my run, a colleague who scanned before the organiser became host ('4 in the room. Anna starts the game'), and the organiser had no way to take over. When the host's phone dropped, the next phone to have joined got the host bar 3.0 s later, with no notice on the TV or on that phone. It lost the bar again when the original host came back. During play the TV never says who the host is; Light Up the Tree names the judge only on its rules screen.

Why it matters: A surprised colleague holding Skip and End game, or a host phone that locks (phones can't use wake lock over http) and makes the bar jump between phones, causes visible confusion.

Fix: README: 'Join with your own phone first.' Code: show a TV banner 'X is the host now' and a one-time note on the new host's phone; show 'Host: X' in the TV footer during play; add a way to hand over the role (a 'Make host' list on the host's phone, or a TV keyboard shortcut).

#### 'Skip this step' has no confirm and throws away unsent work

ux, medium. Where: public/phone.js:227 (sends skip on one tap), public/tv.js:476-479 and 496-507 (skip → job.finish)

One tap on Skip closes the open question for everyone. Phones that haven't sent get 'Time is up', and their drawing or text is dropped; phones auto-send unfinished work only at the deadline. The button is next to the yellow 🕵 Tonttu! button the host uses often, with glögi in the other hand. Only End game asks for confirmation.

Why it matters: One mis-tap during the 90-second sweater knitting wipes every unsent sweater.

Fix: While a question is open, require a confirm or a second tap ('Tap again to skip'), and keep one-tap Skip for plain waits. Alternatively, make Skip trigger the phones' auto-send first, as the deadline does. Move Tonttu! away from Skip.

#### Closing the TV tab starts a new room, and the README's second-tab claim is wrong

ops, medium. Where: public/tv.js:69-78 (room and key in sessionStorage), README.md:54, README.md:76

Reloading is safe (checked: same code, scores kept, host offered 'Continue the game (4 rounds left)'). But closing the tab or the browser (or a crash) and opening the address again gives a new room code. Every phone stays on 'The TV is still away' for the old code, and the scores are gone (checked). The README says 'If you open the TV in a second tab, the first one stops', but a normally opened second tab got its own room (WULC) while the first kept running (checked with /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/second.mjs). Only Duplicate Tab, which copies sessionStorage, takes over.

Why it matters: The results are two lobbies with different QR codes on one evening, or a whole game lost to one accidental Cmd+W.

Fix: Keep the room, key and pack in localStorage, with an explicit 'New room' action, so a new tab on the same computer resumes the room. Fix the README: reloading is safe, closing the tab is not; if you closed it, try Reopen closed tab first.

#### Phones lock during TV-only stretches

ops, medium. Where: public/phone.js:912-927 (wake lock only in secure contexts), README.md:56

Wake lock needs HTTPS, so phones on http://192.168.x.x never get it. Phones often auto-lock after 30 s–1 min, and several TV-only stretches are longer: 16 letters read out take about 1.5 min, the sweater catwalk is 4.5 s per sweater, and the Elf reading adds more. Recovery works (the page reconnects on unlock and the TV re-sends the question). But people miss the start of questions, and the TV waits for them until the time limit, or 15 s once most have answered. When the host's phone locks, the host role moves. The README states the limitation but gives no instruction.

Why it matters: Small stalls and 'Reconnecting' veils spread across 16 people.

Fix: README and lobby: 'Set Auto-Lock to 5 minutes for the game.' Optional code change: when navigator.wakeLock is missing, start a muted looping inline video on the Join tap (the NoSleep.js approach); test it on iOS and Android.

#### The host's jobs during the default pack aren't written down

ops, low. Where: README.md:71-76; public/more-games.js:638-711 (Light Up the Tree: the host judges, FETCH_SECONDS 75); public/phone.js:291-307 (Tonttu sheet)

In the default lineup the host must: award Tonttu claims at any moment (🕵 Tonttu! → look at the agent's held Mission → tap the name → confirm); stand at the table and judge all five Light Up the Tree items, tapping 'Nobody brought it' to keep things moving (up to 75 s per item), which also means the host can't win those 500 points; Skip stuck steps; and click the TV for sound after any reload. The fetch list also assumes the venue has an empty Vichy can and an unused nicotine pouch.

Why it matters: A host who learns these duties mid-game is juggling the phone, the table and the glögi at once.

Fix: Add a short 'Host's job' list to the README. Suggest checking FETCH_ITEMS against what is in the room. Optionally let the host name another judge.

#### No pause

ux, low. Where: public/phone.html:21-27 (host bar: Skip, Tonttu!, End game), public/tv.js:458-484

For a speech, food arriving or a long Tonttu argument, the host can only skip or end the game. The only workaround, which isn't documented, is reloading the TV tab: players and scores stay, the host taps Continue, the interrupted round restarts, and sound must be clicked on again.

Why it matters: Office parties get interrupted, and meanwhile the TV keeps timing out questions.

Fix: Add Pause/Resume to the host bar (hold the waits and question deadlines). Until then, document the reload workaround.

#### Practicing in the same tab carries over into party night

ops, low. Where: public/tv.js:69-78, public/practice.js:121-127

practice.html's TV frame stores room, tvkey and pack in the tab's sessionStorage. Opening http://localhost:3030 in that same tab reused the practice room (TVWM) and its unfinished pack (plan ['census'], player 'You'), so the host's phone would offer 'Continue the game (1 round left)'. Checked with /private/tmp/claude-501/s/901040474590/scratchpad/hostlens/practice-then-tv.mjs.

Why it matters: A confusing first screen on the night; harmless if the host just picks rounds.

Fix: Use separate storage keys in practice mode (for example a 'practice-' prefix), or clear them when index.html loads without ?practice. README: open the TV in a fresh tab.

#### The server says little on start, and a busy port looks like a crash

ops, low. Where: server/server.js:18, 246, 256; README.md:46-50

The server prints only 'relay listening on 3030', not the TV or phone address. With the port taken (tried on 3971), it prints 'uncaught: Error: listen EADDRINUSE: address already in use :::3971' with a stack trace and exits with code 0. The README never mentions PORT.

Why it matters: A busy port or a wrong address costs the host minutes of guessing on the night.

Fix: On start, print 'TV: http://localhost:3030 · Phones: http://192.168.1.23:3030/phone.html'. On EADDRINUSE, print 'Port 3030 is busy. Try PORT=3031 node server/server.js' and exit 1. Document PORT and a minimum Node version.

## Fun, as a party host

Santa's Party Pack is unusually polished for a home-made party game. The developer humour and Finnish details suit this crowd, the newer rounds build their reveals around real drumrolls, and the plumbing (hurry rule, reconnects, phone-side timing, mission words kept out of all round text) means the night won't die on a technical fault. Its fun problem is posture: by the ask timers, roughly half of the default ~21 minutes is people typing, drawing or tapping on their own phones while the TV holds a static prompt. The payoffs appear as silent text, and in Census the phones announce the answer about 4 s before the TV count-up lands. The loudest rounds are the ones built around the TV: Merry Merge Conflict (the best in the pack), Rooftop Run, Gift Race Condition and Santa's Census. Yet Merge and Rooftop are off by default, while Large Elf Model's 16 typing turns and the venue-dependent Light Up the Tree are on. There is no pause and only 6 s between rounds, so Undercover Tonttu, the one mechanic built for conversation, has no room to happen. To get a strong 20–25-minute set: fix the Census spoiler, put Merge and Rooftop in the default lineup, give the host a hold button, read player-written lines aloud, cut 24.12, the Casino and Chimney whispers, and shorten Secret Santa from hell to five wishes.

What works:

- Humour written for this exact room: git blame and the 'senior elf' mutex in Gift Race, p50/p99 and a 300 ms SLO in the stopwatch results, 'Garbage collected, 0 bytes reachable' and '404: dog not found' in Memory Leak, HALLUCINATION and a temperature dial in Large Elf Model. Keep this voice.
- Teasing hooks that put names on the TV: 'git blame: Grinch (2)', Most impatient / Most patient, Biggest memory leak / Most efficient garbage collector, 'Tonttu's pick', Dark horse x2, Best tipster. These create the 'oi, Mikko!' moments a host lives for.
- Santa's Census is the best social mechanic in the pack: anonymous office confessions, a guess of how many said yes, and a YES-elf count-up with a ruler of everyone's guesses.
- The newer rounds stage their reveals for the room. Merge reveals from smallest to biggest present with a drumroll and pays out afterwards, Rooftop holds phone notes until its 2.4 s roll lands, and Derby updates phones at 1.2 s in sync with the TV. Use these as the template for Census and the Casino.
- Merry Merge Conflict and Rooftop Run put the decisions on the TV and make people shout across the room, which is exactly the energy a party needs.
- Finnish anchors with sources: cookies as pipari, porkkanalaatikko vs lanttulaatikko, Joulupukki at the door, Christmas Peace in Turku, Korvatunturi, Vichy. Every quiz fact has a source comment next to it.
- Plumbing that survives a party: the 75% hurry rule with 'Waiting for...' names, drafts that survive a dropped phone, resuming after a TV reload, phone-side timing for the stopwatches, test keys that do nothing without ?test, and mission words kept out of all round text (checked).
- Ornament Hash fills the lobby with small talk (tabs vs spaces tally on the TV, a twin radar on each phone), so the first minutes aren't dead.
- A clean, consistent look: baubles as avatars, big TV type, one obvious action per phone screen. Large Elf Model's probability bars and the Casino's log-axis error bars are genuinely good TV.

Findings:

#### Census phones reveal the answer before the TV count-up lands

defect, high. Where: Santa's Census reveal, public/more-games.js:600-614; screenshots w2-018-phone-Santa_s_Census.jpg (phone already says '+50, 9 of 12 said YES') vs w2-019-tv-Santa_s_Census.jpg (TV has counted 2 of 9 elves)

Right after api.show() starts the YES-elf count-up and drumroll, the loop calls api.score() and api.view(p, api.wait('+50', '9 of 12 said YES. You guessed 8.')) for every player. The TV count lands at total+0.6 s, about 4 s later with 9 YES answers. The points in the phone header also jump at once.

Why it matters: The count-up is the payoff of the most social round in the default lineup. Everyone has a phone in hand, so after question 1 people learn to glance down, someone calls the number out, and the drumroll dies for the remaining five questions.

Fix: Send a neutral 'Watch the TV' view at reveal time. Move the scoring and the result views into setTimeout(..., (total + 0.6) * 1000), the way Rooftop delays its phone notes (later(ROLL_MS + 400, tell)) and Derby sends its own at 1.2 s.

#### The default lineup leaves out the two best TV-centred rounds

fun, high. Where: on: flags in GAMES (public/games.js, public/more-games.js, public/rounds/*.js); host round picker, extras-phone-host-round-picker.jpg

The default lineup is Tonttu, Gift Race, Ugly sweater, Candle, Census, Light Up the Tree, Star, Large Elf Model and Letters. Merry Merge Conflict and Rooftop Run are off, though in both the decisions and the drama play out on the TV and people shout at each other. Large Elf Model (5 min, 16 twelve-second typing turns plus two votes) and Light Up the Tree (depends on the venue) are on.

Why it matters: Most hosts will press Start on the recommended set. That night gets more heads-down typing than it needs and skips the rounds that make a room loud.

Fix: Default to Tonttu, Gift Race, Ugly sweater, Candle, Census, Merry Merge Conflict, Star, Rooftop Run and Letters (22.5 min by the mins labels). Make Large Elf Model opt-in, and Light Up the Tree an opt-in 'office venue' round.

#### The TV goes static while the phones do the work

fun, high. Where: Ugly sweater draw/slogan (90 s + 50 s, games.js); Santa's Census (6 x 25 s); Large Elf Model (more-games.js:823-832, 16 x 12 s); Letters write (60 s, games.js:403-411); Catch the falling star and 24.12 (w3-057, w4-120 show only the rules card)

During input phases the TV shows a fixed prompt plus faded waiting baubles. Adding up the ask windows, roughly half of the default lineup is input time.

Why it matters: With 8–16 people looking down, the room goes quiet and there is nothing to point at or react to. That is when people drift to the bar or their own apps.

Fix: Put live activity on the TV that spoils nothing: sweater silhouettes filling the rack as they come in (unveiled at the catwalk), Elf words dropping in as anonymous bubbles during the 12 s, live tries on the stopwatch timelines, a 'still running' bauble row in 24.12. Shorten the longest windows (sweater drawing 90 to 70 s, Elf turns 12 to 8 s).

#### Player-written lines are shown, never spoken

fun, medium. Where: Letters read-out (public/games.js:418-427), Secret Santa catches (games.js:346-357), sweater slogans, Chimney replays; api.speak exists (public/tv.js:213), but only Large Elf Model calls it (more-games.js:881)

Letters appear for 2.5 s + 40 ms per character as silent text, and catches and slogans likewise. Nothing is read aloud.

Why it matters: Laughter spreads when the whole room hears a line at the same moment. With 16 people, those at the back read at different speeds or not at all. The Elf's read-out shows the pack already has the tool, and it is that round's funniest beat.

Fix: Call api.speak() for each letter, catch and slogan during the read-out and wait for it to finish. Fall back to a 'Host: read this aloud' cue when speech synthesis isn't available.

#### No pause, hold or break for the host

ops, medium. Where: runPack in public/tv.js:914-930 (3.5 s title, round, 6 s scoreboard, next round); the host bar has only Skip this step, Tonttu! and End game

The pack runs straight through. The host can only skip forward or end the game.

Why it matters: Real parties have food arriving, a speech, a toast, a refill rush. It also leaves no talk time for Undercover Tonttu: in the 8-player capture the debrief read '0 of 8 secret missions completed'.

Fix: Add a 'Hold after this round' toggle on the host bar that keeps 'Scores so far' up until the host taps Continue. Optionally add a 90 s 'Glögi break: Tonttu hunting season' card halfway through, showing how many missions are done.

#### Letters reveal hides voted letters when there are more than 8

defect, medium. Where: public/games.js:430-434 (shown = top 6 with votes > 0 when entries.length > 8); w4-145-tv-Letters_to_Santa.jpg

With 9 or more letters the reveal shows only the six most-voted. In the 16-player capture those six cards carry 11 votes, while 15–16 were cast. The other authors get 100 points per vote silently.

Why it matters: This is the last round of the night, and people who got votes look for their name on the TV and don't find it.

Fix: Show every letter with at least one vote, in two columns like the voting layout. Or list 'Also voted: A (1), B (1)' under the top six.

#### Sweater reveal pushes the bottom row's credits off screen

defect, medium. Where: Ugly sweater reveal, .rack rules in public/theme.css:315-324; w1-067-tv-Ugly_sweater.jpg

With 7–8 sweaters in two rows, the bottom row's 'Knitted by Tonttu, slogan by Grinch' sits under the snow hills and runs off the bottom edge.

Why it matters: The credits are the round's social payoff ('who drew that?'), and the bottom row's knitters never get named. Ugly sweater is in the default lineup.

Fix: Shrink --s for two-row racks so the grid fits above the hills, and test at 8 and 9 sweaters. Then spotlight the winner full-size with both names.

#### Light Up the Tree: the host judges from a full name list while also playing

ux, medium. Where: public/more-games.js:650-712 (judge = api.host(); options = every player plus 'Nobody brought it'); FETCH_SECONDS = 75 at :646; w2-131, w2-133

For each item the host's phone lists every player (13–17 names at a full party, the host included) plus 'Nobody brought it'. If nobody has the item, the room waits up to 75 s.

Why it matters: The fun is a crowd charging the TV table, but the host is in that crowd and has to scroll a list while ten people wave socks. A missing item means up to 75 s of dead air.

Fix: Let runners tap 'I'm at the table!' on their phones, and give the host a one-tap confirm on the first claimant (reject shows the next one). Skip automatically after 30 s with no claim. Let the host hand judging to someone else.

#### 'An unused nicotine pouch' is a poor item for an office party

copy, medium. Where: FETCH_ITEMS, public/more-games.js:642

One of the five Light Up the Tree items asks players to produce a nicotine pouch. Other items also depend on the venue (a laptop at a restaurant, an empty Vichy can).

Why it matters: Only nicotine users can win that item, which singles them out at a work event, and some colleagues will find it awkward. An item nobody has stalls the round.

Fix: Replace it with items any venue has: a left shoe, a glögi mug with a raisin in it, something with the company logo, a gingerbread with a bite taken out. Keep 8–10 items and play 5.

#### Reindeer Derby hides the question from the room during each leg

fun, medium. Where: public/rounds/derby.js:488 (legHtml: 'The riders have the question on their phones. You see it after.'); w4-031-tv-Reindeer_Derby.jpg, w4-030-phone-Reindeer_Derby.jpg

For 3 x 10 s per heat, about 2 minutes over 4 heats, the TV shows reindeer jogging in place, and the bettors' phones say 'The riders are answering.'

Why it matters: Three quarters of the room has carrots on the race but nothing to follow or shout about until the reveal.

Fix: Show the question and options on the TV during the leg, with live 'locked in' markers (not the answers). Backers will shout help and rivals will shout wrong answers, which is the derby atmosphere a party wants.

#### Casino's 800 cap can be reached in one question

balance, medium. Where: public/rounds/casino.js:13 (CAP 800), :17 (CHIPS up to 100%), :27 (Star x10); questions 'lakes' 187 888, 'agc' 2 048 words, 'william' 1066, 'gifts' 364

A 100% bet on the Star bar turns 100 spirit into 1 000, worth 800 points. Several questions are numbers a Finnish developer room knows by heart. The sims used random bots, which cashed out only 15–120 spirit, so they hide this.

Why it matters: 800 points is more than any other round pays its winner. One famous number can decide the pack, and once a player reaches the cap they have nothing left to play for.

Fix: Cap the cash-out near 300, or limit Star bets to 50%. Drop the gimmes (lakes, AGC) for this crowd.

#### Merry Merge Conflict can decide the whole pack

balance, medium. Where: public/rounds/merge.js (grab 6 doubles all values); sims: best player 750 / 670 / 850 at 8 / 12 / 16 players

The doubled final grab lets one player take 670–850 points in one 3.5-minute round, against about 200–400 for most round winners.

Why it matters: If Merge becomes a default round, as recommended, its last grab outweighs most of the evening.

Fix: Make the final grab x1.5, or scale present values so the round tops out around 400–500. Keep the Krampus steal, which already reins in the leader.

#### Chimney whispers at more than 10 players has only 3 links

fun, medium. Where: public/games.js:184 (steps = n <= 4 || n > 10 ? 3 : 5)

At 11–16 players a chain is sentence, drawing, guess. The replay then walks every chain one link at a time (3–4 s per link plus 2.5 s per chain), and the vote shows text labels only. The round took 6–7.4 minutes in the sims.

Why it matters: The joke is the drift, and with one drawing there is barely any. That is a long, heads-down round for little payoff.

Fix: Always use 5 links by splitting the room into chains of 5. Replay only the 3–4 most-drifted chains and vote on thumbnails.

#### Secret Santa from hell runs 7+ minutes

fun, medium. Where: public/games.js:300-383 (up to 8 wishes; each player grants 3 wishes, or 2 above 8 players, at 50 s each; per wish: show, 30 s vote, 6 s reveal); sims 424–447 s vs mins: 6

Up to 8 read-vote-reveal cycles. Catch writers sit out each vote ('Sit this one out', w3-100), and a vote is worth 30 points.

Why it matters: It is the funniest premise in the pack, but by wish 5 the repetition and the idle writers have drained it.

Fix: At most 5 wishes and one catch per player. Let the wisher alone pick the winner and read the catches aloud, instead of a room vote.

#### Large Elf Model's scoring pushes toward word salad

fun, medium. Where: public/more-games.js:774 (ELF_WORDS 8 per opening, 2 openings), :824 (temperature 0.7 to 1.8), :849 (weight = count^(1/temp)), HALLUCINATION +100 vs +50; w4-115-tv-Large_Elf_Model.jpg

Unique words pay double, and at temperature 1.8 they win nearly as often as popular ones. The text loses its grammar: 'Rudolph now tonttu tinsel with forever rollback tonttu elves...'.

Why it matters: The text-to-speech read-out is the punchline, and an absurd but coherent sentence is funnier than salad. 16 typing turns is also the longest heads-down stretch in the default lineup.

Fix: Use one opening of 10 words at 8 s per turn. Cap temperature near 1.2, pay +50 to every author of the chosen word, and make HALLUCINATION a +50 bonus.

#### Stopwatch timeline end label wraps onto two lines

defect, low. Where: .timeline .axis span, public/theme.css:475; w1-169 ('10.00 / s'), w3-063 ('700 / ms'), w4-124 ('29.00 / s')

The right-hand axis label breaks between the number and the unit.

Why it matters: Small, but it is on the results screen of all three stopwatch rounds.

Fix: Add white-space: nowrap to .timeline .axis span.

#### Rooftop awards truncate tied names

defect, low. Where: award() in public/rounds/rooftop.js:577-597, .rt-award in rooftop.css:89; w2-126-tv-Rooftop_Run.jpg

When three riders share 'Last elf standing', their names are cut to 'Ton...', 'Cup...', 'Pranc...'.

Why it matters: An award exists to name people, and here you can't tell who won it.

Fix: When there is more than one winner, wrap or stack the names, or shrink the font.

#### Casino phones show the result before the truth lands on the TV

defect, low. Where: Korvatunturi's Casino reveal (public/rounds/casino.js); w3-068 (phone: 'The truth was outside your bar: 2.4 to 2.5 million') vs w3-069 (TV bars, no truth line yet)

Phones get their win or loss immediately, but the truth line drops on the TV at 1.8 s.

Why it matters: It is the same class of spoiler as Census, only smaller.

Fix: Send the phone result when the truth lands, at 1.8 s.

#### The one-word field silently glues phrases together

ux, low. Where: public/phone.js:431 (spaces stripped as you type); w4-090 ('Glögiforthewhole'), w4-115 ('Rudolphbrokeprod')

Typing, swiping or pasting a phrase into an Elf turn removes the spaces, so the TV shows glued tokens.

Why it matters: It looks broken on the big screen, and it confuses people who swipe-type.

Fix: Reject the space with a short 'One word' shake, or keep only the first word.

#### Gift Race attempt 3 can't fail once the mutex is on

balance, low. Where: public/more-games.js:173-174 (WINDOW 450, LOCK 1000), :234 (the bounce check runs before the clash check)

After two conflicts, any tap within 1 s of a commit bounces, so a 0.45 s clash is impossible and the last attempt always ships.

Why it matters: The finale of the icebreaker becomes a formality instead of a room counting off out loud.

Fix: Bring the mutex only after a third conflict, so attempt 3 is a real 'coordinate by voice' try.

#### Rooftop: dozing off is a free jump

balance, low. Where: public/rounds/rooftop.js:443-449 (dozed riders: bank(p.pid, n, true))

A rider who doesn't answer keeps the whole sack, exactly like jumping off.

Why it matters: Someone who wanders to the bar banks for free, and the jump-or-stay decision loses some of its bite.

Fix: Make dozing count as a fall, or let a dozing rider bank only half the sack.

#### 24.12 duplicates Hold the candle, and the stopwatch TVs are blank during play

fun, low. Where: STOPWATCH rounds in public/more-games.js (candle 30 s, star 40 s, 24.12 50 s); w3-057, w4-120

24.12 is the candle with a longer silent count. Star and 24.12 show only the rules card while everyone stares at their phone.

Why it matters: Three near-identical quickies with nothing to watch add little to a party.

Fix: Fold 24.12 into the candle round as a second leg. Show live baubles on the TV as tries and stops come in.

#### Memory Leak can be beaten with a phone photo

ux, low. Where: public/rounds/memory.js:768 ('No photos of the TV, please. Caching is cheating.')

The pictures show for 6–7 s on the TV while everyone already holds a phone, and only the honour system stops a photo.

Why it matters: One photographer takes the round and the others feel cheated.

Fix: Detect visibilitychange or blur on the phone during the flash and name the culprit on the TV ('Comet tried to cache it'), which turns cheating into a joke.

#### Round length labels understate real time

ops, low. Where: mins fields in GAMES; the picker's 'Start, about 23 min'

In the sims, Light Up the Tree (labelled 3 min) ran 3.9–4.9 min, Secret Santa from hell (6) ran 7.1–7.5 min, and Chimney whispers (6) ran 6–7.4 min.

Why it matters: Hosts plan around dinner and speeches, and a custom lineup can run several minutes over.

Fix: Set fetch to 4.5, wishes to 7.5 and chain to 7.

#### Derby names the reindeer where people expect the colleague

copy, low. Where: public/rounds/derby.js:512 ('Cupid wins! Vixen: ...'), stakeTitle at :692; w4-030 ('2 on Prancer, 1 on Vixen, 1 on Dasher'), w4-020 ('Cupid won')

Results and bettor summaries lead with the reindeer, while the bet screen leads with the person.

Why it matters: At a party, the colleague is the star. People bet on Aino, not on Prancer.

Fix: 'Vixen wins on Cupid!' and '2 on Comet (Prancer)'.

#### Secret Santa reveal replays the staggered entrance

visual, low. Where: public/games.js:352 (animation-delay i x 0.5 s in both scenes); w3-098 (2 of 3 cards visible), w3-110 (card 3 half faded, card 4 missing)

When votes are revealed, the cards animate in again, so the 3rd and 4th catches' authors and votes appear 1–1.5 s late.

Why it matters: The reveal is only 6 s, so part of it is spent waiting for cards.

Fix: Use animation: none on the reveal scene and animate only the vote badges.

## Fun, as a game designer

The default nine-round pack fits the brief: it runs about 21-23 minutes with 8-16 players. Its theming (git blame, SLOs, error bars, HALLUCINATION, lanttulaatikko) is exactly right for Finnish developers. The best rounds pair a shared reveal on the TV with a social stake: Santa's Census, Ugly sweater and Letters to Santa. Two optional rounds with real decisions, Merry Merge Conflict and Rooftop Run, deserve the default slots now held by Light Up the Tree (the host is benched and seat position decides) and Large Elf Model (16 identical prompts, scattered votes). The weakest are the long writing-and-voting marathons (Secret Santa from hell, and Chimney whispers at 6-7 minutes) plus 24.12, a slower repeat of the candle. One defect will visibly hurt the night: in Census, phones show the result while the TV is still counting up, spoiling the pack's best drumroll six times per game. The deeper problem is scoring: in three of four runs a single event decided the winner, 200-point missions depend on drawing 'Jira' rather than 'kangaroo', and nothing in the default lineup builds to a finale. Fix the Census timing, make Letters a double-points final, cap single events near 300 points and swap two default rounds, and this becomes a solid 4-out-of-5 night.

What works:

- The theming is made for this crowd: git blame release notes, the /dev/null snowbank, p50/p99 and an SLO on the star, calibration jokes in the Casino, temperature and HALLUCINATION in the Elf, plus Finnish touches (lanttulaatikko, pipari, Korvatunturi, Vichy, Kalevala).
- The default lineup runs about 21-23 minutes with 8-16 players, inside the 15-30 minute window, and alternates quick rounds with big ones.
- Ornament Hash gives early arrivals a one-tap activity and a reason to talk (tabs or spaces, twin radar) before the first round.
- There is a wide variety of verbs: timing taps, drawing, short writing, guessing a count, voting, fetching, push-your-luck and betting.
- The TV is the show: the staged reveals (Census count-up, Rooftop's rolling numbers, Memory Leak's spotlight, the Derby photo finish) are well made and readable.
- Anonymous answers in Santa's Census suit a reserved room, because nobody is put on the spot.
- Merry Merge Conflict teaches one new rule per grab and has the pack's only catch-up mechanic (the Krampus box).
- Rooftop Run's jump-or-stay choice gives the whole room a real decision at once, and the square-root scoring already damps big sacks.
- The hurry rule (15 s once three quarters have answered) and the 'waiting for' baubles keep the pace up, and the stopwatches time on the phone itself, so Wi-Fi lag doesn't matter.
- The mission debrief before the final board is a strong social closer.

Findings:

#### Census phones show the result before the TV count-up

defect, high. Where: Santa's Census reveal; public/more-games.js:611 (api.view in the scoring loop) runs before the wait at :614; /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-018-phone-Santa_s_Census.jpg vs w2-019-tv-Santa_s_Census.jpg

Each phone gets '+50 / 9 of 12 said YES. You guessed 8.' right away. The TV then runs its 3.8-5 s bauble count-up and the guess ruler. In the 12-player run the phone already showed the answer while the TV had lit only 2 of 12 baubles.

Why it matters: Everyone is looking at their phone right after guessing, so the room reads the answer there and the best drumroll in the pack plays to nobody, six times per game.

Fix: Send the phone views after the count-up (await or setTimeout for total*1000 + 600 ms before the view loop), the way Rooftop Run already does with later(ROLL_MS + 400, tell).

#### Mission words are wildly uneven for a flat 200 points

balance, medium. Where: Undercover Tonttu; public/more-games.js:7 (MISSION_POINTS = 200) and :11 (MISSION_WORDS)

The 40 words mix words developers say unprompted (Jira, Python, Linux, Kubernetes, Excel, printer, Bluetooth) with near-impossible ones (flamingo, kangaroo, volcano, lasagne, pineapple). Each is worth 200, against winning totals of 580-1200 in the runs.

Why it matters: Whether you finish with +200 depends on the word you were dealt, and 200 is often the gap between 1st and 4th. The debrief will show it ('you had Jira, I had kangaroo').

Fix: Tier the words on the mission card (easy 100, hard 300), or drop the everyday developer words and pay 150 flat.

#### Single events in the optional rounds decide the winner

balance, medium. Where: rounds/rooftop.js:433 (share = pile / right) and :238; rounds/merge.js:16 (final grab doubles); rounds/derby.js:36 and :265 (maxWin 30, dark horse x2); rounds/casino.js:13 (CAP = 800)

In Rooftop, a lone survivor took the whole pile: Cupid's 127 presents were worth 450 points, and Cupid won w2 910 to 600. Merge's doubled final grab gave Tero +850 in w1, lifting him from 8th to 2nd. In w4, Vixen's 43 tipster carrots (430 points) gave her a lead she kept to the end. A single Casino Star hit can be worth up to 800.

Why it matters: When one lucky moment is worth more than two whole rounds, the rest of the night stops mattering and the final board feels arbitrary.

Fix: Rooftop: pile / max(right, 3). Merge: final grab x1.5. Derby: maxWin 15. Casino: CAP 400. As a rule, keep any single event under about 300 points.

#### No catch-up and a flat finale in the default lineup

balance, medium. Where: public/tv.js runPack (about :907-935); Letters scoring at public/games.js:464

Every round adds points on its own scale, and the last round, Letters to Santa, pays 100 per vote just like the first. The only catch-up in the whole pack is Merge's Krampus box, which is off by default.

Why it matters: Anyone far behind after Large Elf Model has no way back, so the last minutes have no stakes. A double-points final is the standard fix for this.

Fix: Announce Letters to Santa as the double-points final. Optionally give the bottom third a small bonus before the last round.

#### Sweater reveal cuts off the credits for 5-8 sweaters

defect, medium. Where: Ugly sweater reveal rack; public/games.js:118-119 (cols 4, size 300 px for 5-8 items); /private/tmp/claude-501/s/901040474590/scratchpad/shots/out/w1/067-tv-Ugly_sweater.jpg

With 5-8 sweaters the rack uses two rows of 300-px tiles. The second row's 'Knitted by..., slogan by...' lines fall below the bottom of the 1080-px TV.

Why it matters: The reveal is the round's payoff, and half the knitters and slogan writers never see their credit.

Fix: Use 240-px tiles from 5 sweaters up, or size the tiles from the available height.

#### Light Up the Tree benches the host and runs long

ops, medium. Where: public/more-games.js:646 (FETCH_SECONDS = 75) and :702-711 (the judge picks from every player's name)

The host judges every item from a list of all players plus 'Nobody brought it' (17 buttons with 16 players), so they cannot fetch anything themselves. Each item can wait 75 s, and the sims ran 234-291 s against the 3 minutes shown in the round picker.

Why it matters: The host is usually the most engaged person in the room, and here they spend 4-5 minutes refereeing a crowd at the table.

Fix: Have the winner of each item judge the next one, cut to 3 items of 40 s each, and update mins.

#### Large Elf Model: 16 identical prompts and scattered votes

fun, medium. Where: public/more-games.js:823-831 (8 words x 2 texts, 12 s each, chips built per phone)

Each phone gets its own random chips (2 of 37 deck words plus 1 of 12 glue words), so taps scatter. In the 16-player run the top word got 10-24% and 'other' got 20-56%. Glue words collect the most taps, giving text like 'Yesterday I the elves again accidentally refactored forever...'.

Why it matters: The room cannot steer the text, so it reads as noise. About 4.7 minutes of the same prompt is the longest unchanged activity in the default pack.

Fix: Show the same chips on every phone each turn, write one text of about 10 words, and drop the glue chip except '.' at the end.

#### Gift Race mutex removes the risk from the final attempt

fun, medium. Where: public/more-games.js:173-174, :234 (the 1000 ms lock check runs before the 450 ms clash check), :353 (points)

After two conflicts, any tap within 1 s of a commit bounces before the clash check runs, so attempt 3 cannot fail. Everyone also scores the same (200, 100 with the mutex, or best x 10).

Why it matters: Tension should peak on the last try, and this is exactly where the game removes it. With equal points, nothing rides on it.

Fix: Shrink the clash window per attempt (450, 300, 200 ms) instead of adding a mutex. Pay 300/200/100 by attempt and take 20 off each blamed player per conflict.

#### Derby bettors watch still reindeer during the legs

ux, medium. Where: rounds/derby.js:488 ('The riders have the question on their phones. You see it after.'); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-031-tv-Reindeer_Derby.jpg

During three 10-s legs per heat, the 12 non-riders see four reindeer standing still. The question and the picks appear only afterwards.

Why it matters: The race is the payoff of betting, and it is invisible while it happens.

Fix: Show the question on the TV during the leg and move each reindeer the moment its rider locks in, revealing right or wrong afterwards.

#### One-by-one reveals drag in big rooms

ops, medium. Where: public/games.js:114 (catwalk 4.5 s per sweater), :426 (each letter 2.5-6 s), Chimney whispers replay (3-4 s per link)

With 16 players the sweater catwalk takes 72 s, the letters readout about 60 s, and the chimney replay several minutes.

Why it matters: Reveals that go one player at a time grow with the room, so at 16 players there is more watching than playing.

Fix: Above 8 players, show two or three items per slide, or reveal only the top half after a quick thumbs-up.

#### Chimney whispers loses its drift with 11+ players

fun, medium. Where: public/games.js:184 (3 steps when n > 10) and :280 (starter gets 100 per vote, others 50)

With 11-16 players a chain is only write, draw, describe. The replay of 12-16 chains plus the vote takes 6-7 minutes, and the starter earns twice as much per vote as the drawer and the describer.

Why it matters: The joke of telephone is accumulated drift, and one drawing gives little of it. Paying the least creative step the most is backwards.

Fix: Split 11+ players into two groups so every chain gets 5 steps, replay only the top chains, and pay every link the same.

#### Secret Santa from hell runs 7+ minutes with sit-outs

fun, medium. Where: public/games.js:316-381 (wish 50 s, 2-3 catches of 50 s each, a 30-s vote per wish)

The sims ran 423-447 s. The writers of the catches sit out each vote, so phones keep showing 'Sit this one out'.

Why it matters: It means a lot of English writing after glögi and up to eight separate votes. Letters to Santa delivers the same kind of laugh in 2-3 minutes.

Fix: One catch each on four wishes and a single gallery vote, or leave the round off.

#### Phone header rank goes stale after quick rounds

defect, low. Where: public/tv.js:852-857 (rank is set only in scoreboard()), public/phone.js:206; /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-062-phone-Santa_s_Stopwatch_Catch_the_fa.jpg

Points update live, but the rank changes only when a scoreboard is shown. Right after the star, Tero's header read '200 pts - 8th of 8' above '+150, 2nd of 8', although he was actually tied for 2nd.

Why it matters: People glance at the header, and seeing 'last place' after a good round is confusing and deflating.

Fix: Recompute ranks whenever scores change (or when sending a view), not only in scoreboard().

#### Casino phone shows the truth before the TV

defect, low. Where: rounds/casino.js:487 ('Each phone gets its own result')

The phone shows the result and the true range as the reveal starts, while the truth line on the TV lands about 1.8 s later.

Why it matters: It is a small spoiler of the round's reveal.

Fix: Send the phone results after the TV's truth animation.

#### Light Up the Tree judge can award themselves

defect, low. Where: public/more-games.js:702 and :710 (options built from every player, including the judge)

The judge's list of options includes the judge's own name.

Why it matters: It invites an awkward moment or an accusation, and the judge cannot fetch fairly anyway.

Fix: Leave the judge out of the options.

#### Stopwatch timeline: right axis label wraps, dots overlap

defect, low. Where: public/theme.css:475 (.timeline .axis span); public/more-games.js:477 (row = Math.min(rows.length, 4)); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-124-tv-Santa_s_Stopwatch_24_12.jpg

The right-hand axis label breaks onto two lines ('700 / ms', '29.00 / s', '10.00 / s' in w1-169). When more than 5 rows are needed, dots stack on the top row and hide each other (16 players around 24.12).

Why it matters: It is minor polish, but it is visible on the TV in every stopwatch reveal.

Fix: Add white-space: nowrap to .timeline .axis span, and allow more rows or smaller baubles when the plot is crowded.

#### Casino: the Sleigh is a free win on year questions

balance, low. Where: rounds/casino.js:31 (Sleigh x1.2, plus or minus 100 years); 40-s bet with keypad, bar and chips

A Sleigh bet around 1900 covers 11 of the 14 year questions. Five bars and a three-step phone input have to fit into 40 s.

Why it matters: A dominant safe option removes the decision, and the input is slow with glögi in hand.

Fix: Three bars instead of five, and plus or minus 50 years for the Sleigh on year questions.

#### Letters reveal credits only 6 authors in big rooms

copy, low. Where: public/games.js:434 (slice(0, 6) when there are more than 8 entries)

Above 8 letters, the reveal shows only the six best letters that got votes. The other authors are never named.

Why it matters: In a room of 16, ten people never see their line attributed.

Fix: After the top 6, show a quick list crediting every author.

#### Star: phone latency can decide the podium

balance, low. Where: public/more-games.js:406 and :466 (exact ranking by ms); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-063-tv-Santa_s_Stopwatch_Catch_the_fa.jpg

Podium places are tens of milliseconds apart (234, 284 and 290 ms in w3), which is within the difference in touch latency between phones.

Why it matters: The player with an older phone loses to their hardware.

Fix: Score by bands (under 250, 300, 350 ms) instead of strict order, or own it in the copy.

#### Merge piles use one-letter initials

visual, low. Where: rounds/merge.js:143 (pile of baubles showing initials)

Tero and Tonttu both appear as 'T' on the TV piles, and only colour tells them apart.

Why it matters: In a full room people cannot tell who sits on which present, and that is the core of the bluffing.

Fix: Use two-letter initials when names in the room clash.

#### Nicotine pouch as a fetch item

copy, low. Where: public/more-games.js:642 (FETCH_ITEMS)

'an unused nicotine pouch' is one of only five items.

Why it matters: At an office party it singles out the colleagues who use them, and some will find it off.

Fix: Replace it with a neutral item such as a pipari, a business card or something red.

## Fun, as a tipsy first-timer

Through the eyes of a tipsy guest who is not a gamer and not a native English speaker, the default nine-round pack (about 21–23 min in the sims) mostly works. The one-tap and no-language rounds (Census, Light Up the Tree, Ugly sweater, Gift Race Condition, the candle and the star) make sense within seconds. Every answer gets a 'Got it', and most rounds tell each phone what it scored. The weak spot is reading. Rules exist only as a paragraph on the TV for 7–8 s, and the rounds with many rules (Merge, Rooftop, Casino, Derby, Secret Santa) then want a decision or a witty English line under a timer and explain results in dev jargon. That is exactly where this player feels stupid. Five things are visibly broken: the Census phones show the answer before the TV count-up reaches it, Letters hides letters that got votes when more than 8 play, the 24.12 stopwatch can be cut off mid-count by the hurry rule, the sweater reveal runs off the bottom of the TV, and the phone header shows a stale rank that contradicts the round result. Balance swings come from Merge (+850) and Rooftop (one sack ≈ +450), and in the Casino not betting at all wins. The weakest default round is the Large Elf Model: four to five minutes of almost random words with no per-word feedback before a good text-to-speech payoff.

What works:

- Every answer gets an instant 'Got it / Look at the TV', and most rounds send a personal result to the phone ('+50 · You got 6.60 s: 6th of 8', 'Recovered! +50', 'You banked 5 presents: +90 points', '+13 carrots · +130 points'). Keep this pattern and extend it to Elf, Letters and Sweater.
- Big phone buttons with numbers that match the cards on the TV, so you never have to read the options twice.
- The best rounds need no English: drawing (Ugly sweater), one anonymous tap (Census), running to the table (Light Up the Tree), tap timing (Race, candle, star). Bad players are as funny as good ones there.
- Finnish touches that land: the pipari cookie banner, lanttulaatikko, Vichy can, Korvatunturi, Joulupukki, 'moose (or hirvi)', the Kalevala and the Rovaniemi post office.
- 'Stuck? Use Santa's idea' buttons and the Elf's quick-pick chips let non-writers take part without typing.
- Pacing tools: short palate cleansers between the long rounds, the 75% hurry rule, and the host's Skip keep the room moving. The default lineup fits the 15–30 min window (21–23 min in the sims).
- Reveals are built for watching together: drumroll, rolling numbers, YES lamps lighting one by one, the candle timeline with 'Most impatient' and 'Most patient', the sweater catwalk, and one letter at a time.
- The Census is anonymous by design, with harmless office questions, and the mission screen keeps the target's name off the visible part of the phone.
- Rooftop's snowbank keeps knocked-out players guessing for a present or two, so losing doesn't mean sitting out.
- The mission debrief gives Undercover Tonttu a payoff even when nobody completed a mission, and 'The real Santa is X' is a good closing line.
- The stopwatches time everything on the phone, so Wi-Fi lag never decides a result.

Findings:

#### Census phones show the answer before the TV count-up reaches it

defect, high. Where: Santa's Census reveal · public/more-games.js:606-614 · shots small/w2-018-phone-Santa_s_Census.jpg vs small/w2-019-tv-Santa_s_Census.jpg

Each player's result ('+50 · 9 of 12 said YES. You guessed 8.') goes to every phone in the same loop that starts the TV reveal. The TV then spends total×1 s + 5.5 s lighting the YES lamps one by one. In the screenshots the phone already shows the final count while the TV has 2 of 12 lamps lit.

Why it matters: The slow count-up is the best suspense moment in the default pack. Phones are in everyone's hand, so someone reads '9 of 12' aloud and the reveal is ruined, six times per game.

Fix: Send the phone results after the count finishes, scheduled at total×1000+400 ms the way Rooftop uses later(ROLL_MS + 400, tell). Keep 'Watch the TV' on the phone until then.

#### Phone header shows a stale rank that contradicts the round result

defect, medium. Where: public/phone.js:206 and public/tv.js:857 (rank is set only in scoreboard()) · small/w3-062-phone (header '200 pts · 8th of 8' above '+150 · You got 284 ms: 2nd of 8'); w3-085 '240 pts · 8th of 8', then w3-087 '=4th of 8'

The header shows live points but the rank from the last 'Scores so far' screen. It can say you are last while the result line under it says you came 2nd, and it stays wrong through quick rounds and the early rounds.

Why it matters: 'Am I last?' is exactly what an unsure first-timer worries about. Two different ranks on one screen make them think they misunderstood the game.

Fix: Recompute ranks whenever a score changes (cheap with 16 players), or drop the rank from the header and show it only on scoreboards.

#### Letters to Santa hides letters that got votes when more than 8 play

defect, medium. Where: public/games.js:430-468 · sims typical-16/worst-16 'Letters to Santa MISMATCH exp 1200 got 1600', chaos-12 'exp 1000 got 1200' · small/w4-145-tv-Letters_to_Santa.jpg

With more than 8 letters the reveal shows at most the six letters with the most votes, but every vote scores 100. In the 12–16 player sims, 2–4 votes (+200–400 points) went to letters that never appeared. Letters sends no result to the phones either.

Why it matters: This is the last round before the final scores. Authors of hidden letters get points with no explanation, voters see their pick vanish, and 'did my answer count?' has no answer.

Fix: Show every letter with at least one vote (two columns already fit 16 during the vote), and send each author '+200 · 2 votes for your letter' on the phone.

#### Ugly sweater reveal runs off the bottom of the TV

defect, medium. Where: public/games.js:118-131 · small/w1-067-tv-Ugly_sweater.jpg (7 sweaters)

For 5–8 sweaters the rack uses 4 columns at 300 px. In the reveal, the second row's 'Knitted by …, slogan by …' credits are cut off at the bottom of the screen and overlap the snow hill.

Why it matters: Who knitted and who wrote the slogan is the payoff of the round. At the most common party size (5–8 players), the bottom row's names can't be read.

Fix: Choose the size from the row count as well (e.g. 240 px with two rows), or shorten the credits to one line for the reveal.

#### 24.12: the hurry rule can stop a stopwatch mid-count

defect, medium. Where: public/tv.js:590-600 (hurry) with public/more-games.js:412-425 and 449 (clock: 50 s, no exemption) · small/w4-122-phone-Santa_s_Stopwatch_24_12.jpg ('Time is up · Your stopwatch was still running.')

Once 75% of the room has stopped their clocks (around 26 s), the rest get 15 s. Anyone who started about 17 s or more late is cut off before they can reach 24.12, with no warning, because the clock hides after 5 s.

Why it matters: Late starters are the people who were chatting or refilling their glögi. They get 'Time is up' and no score for doing nothing wrong.

Fix: Turn off the hurry rule for 'pad' rounds, or give the clock a hurry window of at least 26 s.

#### Rules live only on the TV, as paragraphs

ux, medium. Where: Rule cards: small/w3-066-tv-Korvatunturi_s_Casino.jpg (~60 words), small/w4-006-tv-Reindeer_Derby.jpg (~50 words), Tonttu small/w1-016 (4 numbered points). Meanwhile the phone says 'Read the rules on the TV' (rounds/memory.js:771) or 'Look at the TV'

Each round explains itself in one TV card shown for 7–8 s. The phone has nothing to read, and the first question starts right after. One-tap rounds survive this, but in Merge, Rooftop, Casino and Derby the first decision depends on the rules.

Why it matters: A tipsy non-native at the back of the room can't read 50–60 English words in 8 s. They learn the rules by losing the first questions, which feels stupid.

Fix: Put one plain sentence on the phone with every first question ('Tap the older one', 'Bet carrots on who will win'). Show an example instead of a paragraph. Make the first question of rule-heavy rounds a free practice.

#### Large Elf Model's middle is four minutes of random words

fun, medium. Where: public/more-games.js:812-874 (2 openings × 8 words, 12 s to answer + 3.2 s reveal) · small/w4-090-tv-Large_Elf_Model.jpg ('other 51%') · sims 273–293 s

With 12–16 players almost every word is unique, so 'other' is the biggest bar and the pick is close to random. Texts end up like 'Yesterday I the elves again accidentally refactored forever Rudolphbrokeprod.' Sixteen identical 15-second turns come before the text-to-speech payoff.

Why it matters: It is the longest round in the default lineup, and the repetition is where tipsy attention drifts back to the bar.

Fix: Use one opening of 8 words, or two of 5. Make popular words more likely early on so the sentence holds together. Keep the text-to-speech reading and the 👍 vote.

#### Elf: the phone never says whether your word was picked

ux, medium. Where: public/more-games.js:859-873 (scores, no api.view) · phones small/w4-079, w4-094, w4-113 all show 'Got it / Look at the TV' while the points jump 130 → 230 → 280 → 380

After each word the phone stays on 'Got it' until the next prompt. The +50/+100 is added silently, and the TV only colours the chosen word.

Why it matters: 'Did my answer count?' The player can't tell whether they scored or someone else did, so the round feels like typing into a void.

Fix: After each pick, tell the authors 'Your word ‘kinkku’ made it! +50' (or '+100 HALLUCINATION') and everyone else 'The room picked ‘kinkku’'.

#### Light Up the Tree: the host has to judge and can't play

ux, medium. Where: public/more-games.js:659-711 (judge = host; FETCH_SECONDS 75; list of every name plus 'Nobody brought it')

For each of the 5 items, the host picks the winner from a list of up to 16 names and has 75 s to do it. Nobody else can end an item early.

Why it matters: The host is usually the keenest player and misses the most physical round. Finding one name in a 16-row list while people crowd the table is slow, and an item nobody has makes the room wait.

Fix: Let each item's winner judge the next item, or let the host hand the judge role to someone who isn't playing. Cut FETCH_SECONDS to about 30 with an automatic 'Nobody', and lay the names out as a two-column grid of big buttons.

#### Undercover Tonttu: easy to skip the mission and then forget it

ux, medium. Where: public/phone.js:631-651 (missionView) · TV rules small/w1-016-tv-Undercover_Tonttu.jpg

'Got it' works without ever holding the card to see the word. After the intro, the only reminder is the 🕵 Mission chip in the header, and nothing prompts you between rounds.

Why it matters: A tipsy player taps the green button, never sees their word, and the game that runs all evening doesn't exist for them until the debrief tells them they had one.

Fix: Enable 'Got it' only after the card has been held once. On each 'Scores so far' phone screen, add '🕵 Your mission is still on: hold to peek'.

#### Reindeer Derby: most of the room watches while the question is hidden

ux, medium. Where: public/rounds/derby.js legs · small/w4-031-tv-Reindeer_Derby.jpg ('The riders have the question on their phones. You see it after.') · phone small/w4-030 'Leg 2 of 3. The riders are answering.'

Each player rides once (3 questions × 10 s). In the other heats they bet for 15 s and then watch three 10 s legs in which the TV shows only moving reindeer. With 16 players, 12 people sit through 30 s of this per heat, four times.

Why it matters: Watching without knowing what is going on is the opposite of party fun: you can't heckle or cheer anyone on.

Fix: Show the question and options on the TV during the leg so the room can shout. The riders still answer on their phones.

#### Casino: not betting beats playing

balance, medium. Where: public/rounds/casino.js (start 100 ✨, cash-out = round(spirit/10)×10, CAP 800) · small/w3-086-tv-Korvatunturi_s_Casino.jpg (most players end on 32–74 ✨) · sims: the whole room earned 110–180 points

Everyone starts with 100 ✨ and cashes out what is left. A player who never bets gets +100, more than most of the players who take part.

Why it matters: The tipsy player who goes for it ends on +20–40 after five minutes of maths and watches the passive player beat them.

Fix: Score winnings only (start at 0 and add bet × multiplier on hits), or make the cash-out at least the starting 100 so playing never costs you.

#### Merge and Rooftop can decide the whole pack in one round

balance, medium. Where: small/w1-160-tv-Merry_Merge_Conflict.jpg ('Best merger Tero +850') · small/w2-126-tv-Rooftop_Run.jpg (Cupid, 127 presents ≈ +450 in one ride) · compare the candle winner +200 and a Census exact guess +100

One lucky run of grabs, or being the lone survivor on Christmas Eve, earns 2–4× what a strong player gets from any default round.

Why it matters: A lucky streak in a rule-heavy round decides who wins the night, which makes the earlier rounds feel pointless for everyone else.

Fix: Cap what one player can win in a round at about 400, or halve the Merge values and the Rooftop √ formula.

#### Memory Leak names the worst player on the TV

fun, medium. Where: public/rounds/memory.js:885 · small/w3-052-tv-Memory_Leak.jpg ('Most efficient garbage collector: Tero, 1 of 9.')

The final 'memory dump' names the best scorer and also, by name, up to three of the lowest scorers.

Why it matters: Being named the worst memory in the room in front of colleagues is the 'feel stupid' moment this crowd should never get. 'Most impatient' in the stopwatches is a quirk; this is a skill ranking.

Fix: Drop the bottom line or make it nameless ('The garbage collector ate 41 answers').

#### Dev jargon carries the rules and results

copy, medium. Where: Star small/w3-063 ('p50 314 ms · p99 362 ms · 3 of 8 met the 300 ms SLO (+50)') · Rooftop '/dev/null' snowbank (small/w2-117) · Ornament reveal ('Hash collision', 'Snowflake Server', '0x1A') · Race 'mutex' · Casino 'error bar', 'calibration report' · Memory 'garbage collector'

The jokes are fine as flavour, but in these places the jargon is the only explanation of a rule or a bonus: why you got +50, what the snowbank is, what earned the +100.

Why it matters: Partners, sales and HR, and tipsy developers reading their second language, can't tell why they won or missed points.

Fix: Lead with the plain rule and keep the joke as a subtitle: 'Under 300 ms: +50 (the SLO)', 'Snowbank', 'Twins: +50', 'Most unusual ornament: +100'.

#### Secret Santa from hell is a long English writing test

fun, medium. Where: public/games.js:304-386 · sims 424–447 s against a 6-minute label

With 8 or fewer players, everyone writes a wish plus 3 catches (50 s each, and the catches have no idea button). Then come up to 8 votes of about 35 s each, during which a wish's catch writers sit out. With 9–16 players only 8 people get to make a wish.

Why it matters: Four witty English one-liners against a timer is the hardest thing the pack asks of non-native speakers, and the voting phase is long and repetitive.

Fix: One catch per player and at most four wishes. Add 'Santa's idea' to the catch box, and say on the prompt that any language is fine.

#### Chimney whispers in big rooms: short chains, long replay

fun, medium. Where: public/games.js:184 (steps = n <= 4 || n > 10 ? 3 : 5) and the replay (4 s per drawing, 3 s per text, 2.5 s per chain) · sims 359–442 s

With 11–16 players each chain has only 3 links, so the drift never gets absurd. The TV then replays 11–16 chains one at a time (about 150–200 s), and the phone vote shows only each chain's first line.

Why it matters: The fun of telephone pictionary is the drift. Here the room mostly watches short, similar chains and then votes from memory.

Fix: Split big rooms into two circles with 5 links each. Replay each chain as one strip with all steps side by side for about 6 s, and put the final drawing on the vote buttons.

#### Merge and Rooftop pile rule on top of rule

fun, medium. Where: public/rounds/merge.js PLAN (twins, ? box with peekers, quorum sack, Krampus box, double final; 12–14 s per grab) · public/rounds/rooftop.js (sack, shared pile, jump off, snowbank guess, Christmas Eve double, √ points)

Each Merge grab adds a new rule that has to be read and weighed inside the grab window. Rooftop asks you to understand banking, jumping off and shared piles before the first 10 s answer.

Why it matters: By grab 4 a tipsy player is guessing what a 'quorum sack' is, which turns a clever mind game into a coin flip.

Fix: Merge: four grabs with a single twist (the mystery box), and show each new twist on its own for 5 s before the timer starts. Rooftop: no jump-off in ride 1; introduce it in ride 2.

#### Memory Leak's wording contradicts itself

copy, low. Where: public/rounds/memory.js:765-767 (rules), 857 (phone 'Leaked'), 884 and 904 ('Biggest memory leak!' for the best player) · small/w3-020-phone ('Leaked · The answer: Blue. You said: Red.')

On the phone 'Leaked' means you got it wrong, but on the TV 'Biggest memory leak' is the winner. The rules also say the picture shows for 6 seconds, while the first picture shows for 7.

Why it matters: A non-native player can't tell whether 'leak' is good or bad, so the result screens confuse rather than celebrate.

Fix: Pick one meaning: 'Remembered! +50' / 'Forgotten' on the phone and 'Best memory' on the TV, with the leak joke as a subtitle.

#### 'An unused nicotine pouch' as a fetch item

copy, low. Where: public/more-games.js:642 (FETCH_ITEMS)

One of the five Light Up the Tree items can only be won by people who use snus or nicotine pouches.

Why it matters: At a work Christmas party it reads like an encouragement to use nicotine, and everyone else stands around until the judge taps 'Nobody brought it' (up to 75 s).

Fix: Replace it with something everyone carries: a receipt, a key ring, a hair tie, or a pipari from the table.

#### Derby betting: miss 15 s and you sit out; the confirmation names reindeer, not people

ux, low. Where: public/rounds/derby-phone.js:69-99 · small/w4-041-phone ('No carrots down · You sit this heat out.') · small/w4-025-phone ('2 on Prancer, 1 on Vixen, 1 on Dasher') while the TV rows read 'Comet on Prancer'

A player who doesn't tap a carrot within 15 s is out of the whole heat. The bet confirmation lists the reindeer, so you have to map reindeer back to colleagues.

Why it matters: Slow or chatting players are the ones left out, and the reindeer-to-person mapping is one more thing to decode.

Fix: Put the 5 carrots on the favourite automatically if none were placed, and write the confirmation with rider names ('2 on Aino (Prancer)').

#### Ornament Hash never says that twins and rare ornaments score

fun, low. Where: public/tv.js:803-808 (lobby radar: '1 bit apart') · public/more-games.js:91-145 (ornamentCheck: +50 twins, +100 Snowflake Server)

The lobby shows hex hashes and '1 bit apart', but not that twins earn +50 and the rarest ornament earns +100 when the game starts. The phone then just pops up 'Hash collision! +50'.

Why it matters: If people knew, they would compare ornaments and chat while the room fills up ('let's be twins!'), which is the point of a lobby game.

Fix: Add one plain line on the TV and the phones: 'Same ornament as someone: +50 at the start. The most unusual ornament: +100.'

#### Elf word box squashes phrases into one long token

ux, low. Where: public/phone.js:431 (removes all spaces when view.word) vs public/more-games.js:785-790 (elfToken takes the first word) · TV small/w4-086 and w4-090 ('Glögiforthewhole', 'Rudolphbrokeprod', 'Moresauna,fewerm')

The phone deletes spaces as you type, so 'glögi please' arrives as 'glögiplease', and the TV's first-word rule never applies.

Why it matters: Squashed words look like a glitch on the big screen, and the player doesn't know why their word looks wrong.

Fix: Keep spaces on the phone and let the TV take the first word, as elfToken intends, or stop the input at the first space.

#### Gift Race Condition's mutex removes all tension

fun, low. Where: public/more-games.js:173-290 (WINDOW 450 ms; mutex locks everyone for 1 s after each commit once there have been 2 conflicts) · small/w1-036 and w1-046

After the second conflict a clash becomes impossible, so the third attempt is just waiting for your turn. The shell log is the main thing on the TV.

Why it matters: The fun is the near miss. Once a failure can't happen, the room stops paying attention.

Fix: Bring the mutex in after three conflicts, or shrink the window instead of locking. Show a big 'CONFLICT! Aino + Mikko' banner instead of the log.

#### Time estimates and pack length

ops, low. Where: public/phone.js:267-277 (picker sums mins) · public/games.js mins: 6 for Secret Santa and Chimney · sims: Secret Santa 7.1–7.5 min, Chimney up to 7.4 min, full pack 56–58 min

The picker's 'about N min' leaves out title cards, scoreboards, the ornament check and the debrief (about 2 min), and two rounds run over their label. Ticking every round gives about 57 min, twice the party's window.

Why it matters: A host who adds 'just a few' extras can easily overrun 30 minutes, and the room's energy fades.

Fix: Correct the mins, add about 10 s per round for overhead, and warn in the picker above 30 min.

## Pacing and lineup

The length is right but the shape isn't. The nine-round default runs 21.0-22.4 minutes from the ornament reveal to the final board at 8-16 players, or 25.8 at 12 when everyone uses the full timers. Joining adds 3-5 minutes, so the default fits 15-30 minutes and the picker's 'about 23' is honest, even though single-round mins are off by up to 60% (Light Up the Tree says 3 but takes 3.9-4.9; the stopwatches say 1 but take 0.4-0.7). Energy peaks at minutes 9-13 with Light Up the Tree. It then drifts down through about 8 minutes of phone typing (Large Elf Model's 16 prompts, then Letters) into a final board that the TV drops after 10 seconds for the lobby. Scoring is broadly balanced, but the biggest swings (600-700 for one player) come from Elf's sampling lottery and from Ugly sweater paying two people per vote. One 200-point mission is also bigger than the median 60-point winning margin, and words like Jira, Linux and sauna are nearly free at a Finnish dev party. Two off-by-default rounds need normalising before any longer night: Merry Merge Conflict (spread 2-3x any other round; its leader won 2 of 3 full-pack sims) and the Casino (one all-in bet can reach the 800 cap). Swap Elf for Reindeer Derby (plus Memory Leak) for a loud second-to-last round, pay votes consistently, cut missions to 150, and make the final a podium the host dismisses.

What works:

- Round lengths hardly grow with the room: the default runs 21.0, 21.5 and 22.4 min at 8, 12 and 16 players. The hurry rule (3/4 answered leaves 15 s) and fixed reveal timings do this.
- Most mins are close (Sweater, Merge, Census, Memory, Casino, Derby, Elf within about 15%), and the picker's 'about 23 min' for the default matches 21-22.5 min of real play.
- The lobby game fills the joining time, and its 13-second reveal hands out the first points (hash collisions +50, Snowflake Server +100) before round one.
- Gift Race Condition is a great cold open: the whole room acts at once, the merge-conflict crashes get laughs, and the flat +100/+200 means nobody is behind before the first scoreboard.
- The stopwatch rounds (25-45 s, no scoreboard after them) are well-placed breathers between the long rounds.
- Letters reads each ending out one at a time before the vote, so the room laughs together right before the winner.
- Several rounds already normalise their own points: Rooftop's 40 x sqrt(presents), Secret Santa from hell's 30 a vote, Merge's room-size scaling and Krampus catch-up, and the Casino's bailout floor.
- Undercover Tonttu adds a social layer between rounds, with a live 'Mission complete' banner and a who-was-hunting-whom reveal at the end.
- Light Up the Tree is the one moment that gets everyone off their chairs.
- The humour fits the room: git, mutex, p99/SLO, hash collisions, LLM temperature, Alko glögi and joulutorttu.

Real lengths: Sim minutes per round at 8/12/16 players vs mins. Bots answer at 20-90% of each timer; each figure runs from the title card to the next scoreboard.
- Undercover Tonttu 0.36/0.36/0.36 vs 1 (0.85 if everyone uses the full timer)
- Gift Race 0.74/0.88/1.18 vs 1
- Ugly sweater 3.36/3.50/3.87 vs 4
- Merry Merge 3.18/3.49/3.60 vs 3.5
- Hold the candle 0.42 vs 1
- Census 3.22/3.69/3.54 vs 3.5
- Chimney whispers 7.36/5.98/6.56 vs 6 (5 steps at 5-10 players)
- Rooftop 3.90/3.54/3.44 vs 4.5
- Light Up the Tree 4.85/3.90/4.10 vs 3 (6.76 with a judge who waits the full 75 s)
- Memory Leak 2.84/2.98/2.97 vs 3
- Falling star 0.49/0.52/0.49 vs 1
- Casino 4.49/4.95/4.83 vs 5
- Secret Santa from hell 7.44/7.06/7.25 vs 6
- Reindeer Derby 4.86/5.32/5.25 vs 5.5
- Large Elf Model 4.55/4.88/4.69 vs 5
- 24.12: 0.70 vs 1
- Letters 2.00/2.38/2.73 vs 3

Framing outside the rounds comes to about 1 min: ornament reveal 13 s, a 6 s scoreboard after each full round (4 in the default), mission debrief 11/13/15 s, final board 10 s. Title cards (3.5 s, or 2.5 s for quick rounds) are inside the round figures.

Default pack, ornament reveal to lobby: 21.0/21.5/22.4 min at 8/12/16 players, and 25.8 at 12 when everyone uses the full timers. The picker says 'about 23' (mins sum 22.5). That is honest for the default only because Light Up the Tree's extra 1-2 min cancels out the short stopwatches, Tonttu and Letters. Joining, typing names and the six ornament questions add a real 3-5 min that no estimate counts.

Full 17-round pack: 56.2/56.0/57.5 min vs a mins sum of 57.

Energy: Default at 12 players, minutes from the ornament reveal:
- 0:00 Hash-collision reveal: a laugh and the first points.
- 0:13 Tonttu missions: a quiet read.
- 0:35 Gift Race: the first spike (everyone taps, the sleigh tips, the mutex joke).
- 1:30-5:00 Ugly sweater: about 2 min of heads-down drawing and captioning, then the catwalk laughs and a vote.
- 5:05 Hold the candle: a 30-second breather.
- 5:30-9:10 Census: six confess-and-guess reveals, steady chuckles.
- 9:20-13:10 Light Up the Tree: the peak, everyone up and walking.
- 13:20 Catch the falling star: 30 s.
- 13:50-18:40 Large Elf Model: 16 heads-down word prompts with fun probability bars and a spoken payoff, the longest stretch of the night.
- 18:50-21:10 Letters: write, read-aloud laughs, vote.
- 21:10 Mission debrief (can read '0 of 12 completed').
- 21:25 Final board for 10 s, then the lobby.

What works: a strong opener (lobby game, reveal, a cooperative race) and breathers in the right places. Back to back, the activity changes every round until the end, where Elf and Letters are both 'type on your phone, watch the TV'.

What doesn't: the one peak sits at 45-60% of the night, then energy drifts down for the last ~8 minutes into a 10-second finale. Nothing in the default tests what people know.

Better: a loud, everyone-in round second to last (Reindeer Derby: each player rides once under their own name while the rest bet carrots and cheer), Letters kept as the shared laugh before the winner, and a podium final the host dismisses. If Elf stays, play it before Light Up the Tree and with one text.

Scoring: Default pack, sim points per round. Totals are at 8/12/16 players, with the average and best player per round:
- Ornament reveal: +50 for each hash collision (twins), +100 for the Snowflake Server (average about 40).
- Gift Race: +100 to everyone (+200 if shipped without the mutex), so no effect on ranks.
- Ugly sweater: 1600/2400/3200 (average 200; best 300-400 with random voters, 700 in one 16-player sim), because each vote pays both knitter and slogan writer 100.
- Hold the candle: 550/650/900 (best 200).
- Census: 1790/2340/2150 (average 134-224; best 270-350).
- Light Up the Tree: at most 500 (5 items of 100; average 20-60; the judging host effectively sits it out).
- Falling star: 400/600/700 (best 200).
- Large Elf Model: 1800/1650/1950 (average 120-225; best 300-600).
- Letters: 800/1200/1600 (100 a vote; best 200-300 with random voters, 500+ when a real room agrees).
- Missions: 200 each (the sims completed none).

Does one round decide the winner? Not by design, but the swings come from the least skilful places. The star-plus-Elf stretch had the biggest spread in 5 of 9 default sims and Sweater's double-paid votes in 3, while the skill rounds (stopwatches capped at 200, Census) move less. A completed mission (200) beats the median final gap between 1st and 2nd (60 points over 9 default sims; range 0-370), so missions often decide the winner.

Can someone who loses early still win? Yes. The leader at the first scoreboard won only 4 of 9 default sims. The spread after round 3 is 250-650 points, while the later rounds can move 1000+. There is no explicit catch-up outside Merge's Krampus box.

Off-by-default rounds:
- Merge's spread is 2-3x any other round (SD 186-284; best +670 to +850), and its leader held on to win 2 of 3 full-pack sims.
- The Casino caps at 800, which one all-in Star-bar hit reaches.
- Derby pays a bettor up to 300 per heat.
- Rooftop (40 x sqrt(presents)) and Secret Santa from hell (30 a vote) are already normalised.

Proposed normalisation: aim for an average of about 100-150 and a best player of at most about 400 per full round, and at most 200 per quick round.
- Sweater: 50 + 50 per vote.
- All vote rounds: points per vote x min(1, 10 / voters).
- Elf: 25 per picked word / 50 for a hallucination / 25 per author on a thumbs-up, with the same chips on every phone.
- Missions: 150 (100 in a 15-minute pack).
- Merge: halve the values, or cap at 400 per player.
- Casino: cap at 300.
- Derby (optional): maxWin 20 carrots.

Findings:

#### The winner gets ten seconds, then the TV jumps back to the lobby

fun, high. Where: public/tv.js:932-955 (missionDebrief, scoreboard('The real Santa is ...'), await nap(10000), refreshLobby); shots small/w1-173-tv-final.jpg, w4-147-tv-final.jpg

After the Letters reveal the pack shows the mission debrief (11-15 s). Then comes the same board as 'Scores so far', retitled 'The real Santa is X', with one fanfare. After 10 s (the host can only shorten this) the TV goes back to the lobby with the QR code and the standings are gone from the TV. There is no build-up (3rd, 2nd, 1st), no podium and no recap of the night, although the rounds compute the material (ugliest sweater, best letter, Santa's best eyes, fastest star, missions done).

Why it matters: This is the one moment the whole room turns to the TV after about 22 minutes. People are still laughing at the letters and the debrief, so many will look up after the board is gone. The host can't keep it up to hand over a prize or take a photo.

Fix: Hold the final until the host taps 'Back to lobby' on their bar. Reveal places bottom-up with a drumroll for the top three (podium cards like the stopwatch ones), then show the full board. Before it, add a 10-15 s 'Awards of the night' card from data the rounds already have: best sweater and slogan, best letter, best eyes, fastest star, missions completed.

#### The default ends on two typing rounds, with its longest round second to last

fun, medium. Where: public/games.js:389-392 (GAMES ends derby, elf, clock, letters; fetch is 9th); public/more-games.js:812 (two openings of 8 words)

At 12 players Light Up the Tree, the only round that gets everyone up, runs at minutes 9-13. Then come Large Elf Model (4.6-4.9 min: 16 word prompts of 12 s, each with a 3.2 s reveal) and Letters to Santa (write for 60 s, read-out, vote), so the last 7-8 minutes are heads-down typing. The picker can't reorder rounds, so any bigger selection also ends with the writing rounds (Secret Santa from hell 13th, Elf 15th, Letters 17th).

Why it matters: Energy drifts down into the finale instead of building up. The longest and most repetitive round sits where attention is lowest and the most glögi has been drunk.

Fix: In the default, replace Elf with Reindeer Derby, the same length, where everyone rides once and the rest bet and cheer (see the 25-minute lineup). If Elf stays, move it in GAMES to just after Santa's Census, so the default ends Light Up the Tree, Catch the falling star, Letters, and play one Elf text (8 words, about 2.4 min) instead of two.

#### One 200-point mission is worth more than the usual winning margin, and some words are free

balance, medium. Where: public/more-games.js:7 (MISSION_POINTS = 200), 11-17 (MISSION_WORDS)

In the nine default-pack sims the final gap between 1st and 2nd was 0-370 points, median 60. A completed mission pays 200 to one player. Words are dealt at random. At a Finnish developers' party, Jira, Linux, Python, Kubernetes, Excel, printer, Bluetooth, sauna and Nokia come up without anyone steering, while flamingo, kangaroo, lasagne, volcano and Elvis take real work.

Why it matters: The night's winner is often whoever drew an easy word and was noticed by a busy host. That feels arbitrary at the final reveal, and it outweighs a whole stopwatch win (200).

Fix: Set MISSION_POINTS to 150 for 20-30 minute packs and 100 for about 15 minutes. Drop the everyday tech and Finland words from MISSION_WORDS, or put them in a 100-point easy tier, so every mission needs steering.

#### Large Elf Model hands out the default pack's biggest swings by lottery

balance, medium. Where: public/more-games.js:828-832 (chips drawn separately for each phone), 849-858 (weights, temperature up to 1.8), 871 (+50/+100), 888 (+50 per author); shot small/w4-090-tv-Large_Elf_Model.jpg

Each phone gets its own random two deck words and one glue word as chips, so even a room that only taps chips splits its votes. At 16 players the top word had 10% and 'other' had 51%. With the temperature rising to 1.8 the pick is close to uniform, and a lone word wins +100 HALLUCINATION. In the nine default-pack sims the star-plus-Elf stretch had the pack's biggest spread in 5 runs (SD up to 224; up to +800 for one player at 8 players, at most 200 of it from the star). Elf alone pays out 1650-1950 points, as much as Census.

Why it matters: The round most likely to move the winner rewards luck rather than reading the room, and it is second to last.

Fix: Give every phone the same chips each turn (one shuffle per word), so popular words emerge and the text reads better. Halve the points (25 per picked word, 50 for a hallucination, 25 per author on a thumbs-up), or pay only for words two or more people sent.

#### Vote rounds pay from 30 to 300 per vote, and the pools grow with the room

balance, medium. Where: public/games.js:151-152 (sweater: 100 to the knitter and 100 to the slogan writer), 280 (chain: 100 + 50 per other link), 381 (wishes: 30), 464 (letters: 100)

Points per vote: Ugly sweater 200 (both authors), Chimney whispers up to 300, Letters 100, Secret Santa from hell 30. Vote pools grow with the number of voters, while the stopwatches, Census and Light Up the Tree have fixed pools. Sweater and Letters are 29% of the default's points at 8 players and 39% at 16. Bots voting at random already gave one player +700 in Sweater at 16 players. A real room that agrees on one sweater and one slogan concentrates even more.

Why it matters: One funny pair can take a third of the winner's total in round 3, and the round weights shift with room size. The Wishes code's own comment makes the same point about its votes.

Fix: Sweater: 50 + 50 per vote. Scale vote points by min(1, 10 / voters): 100 up to 10 voters, about 60 at 16. Chain: 50 to the starter and 25 to the others. Or cap any round's gain at 400 per player.

#### Light Up the Tree runs 4-7 minutes, at the speed the host gives up

ops, medium. Where: public/more-games.js:638-646 (FETCH_ITEMS, FETCH_SECONDS = 75), 653 (mins: 3), 706-711 (the judge's ask)

Sims: 4.85, 3.90 and 4.10 min at 8, 12 and 16 players, and 6.76 min when the judge uses the full 75 s per item, against mins 3. Each item waits until the host taps a name or 'Nobody brought it'. Items the venue may not have (an empty Vichy can, an unused nicotine pouch) wait longest. The host judges, so they effectively sit the round out.

Why it matters: It is the default pack's biggest timing risk, and dead air while 15 people wait for an item nobody has kills the round's energy.

Fix: FETCH_SECONDS 45, with 'Nobody brought it' happening automatically. Use items any office party has (a glögi mug, a phone charger, a business card, something red, something with the company logo). Set mins to 4.5.

#### Merry Merge Conflict decides the night whenever it is ticked

balance, medium. Where: public/rounds/merge.js:22-56 (MIXED, SHAPES, BOX, STEAL, FINE, SACK); 4th in GAMES (public/games.js:160); shots small/w1-069, w1-160, w1-162

In the three full-pack sims Merge's spread was 2-3 times any other round (SD 186-284 points against at most 184; best player +670 to +850). The leader after Merge, round 4 of 17, kept the lead to the end in 2 of 3. In the 8-player screenshot run, Tero went from 8th (150) to 2nd (1000) on one +850 Merge.

Why it matters: In a 35-minute night the winner is fixed by minute 9, mostly by where random grabs collided.

Fix: Halve every value (MIXED, twins 150, jackpot 500, the ? box, SACK, STEAL, FINE), or cap one player's gain in the round at 400. Keep the Krampus box as the catch-up.

#### One all-in Casino bet can be worth 800 points

balance, medium. Where: public/rounds/casino.js:13 (CAP = 800), 172 (points = spirit rounded to 10, up to CAP)

Everyone starts with 100 spirit. Betting 100% on the ±1-year Star bar (x10) for a question like 'William the Conqueror was crowned in ...' (1066) or Charlemagne (800) turns into 1000 spirit, which cashes out at the 800 cap. That is about an average player's whole default pack (800-1000).

Why it matters: One well-read or lucky bet outweighs the rest of the night, while the best player in other rounds gets 200-600.

Fix: CAP 300, or points = 100 x sqrt(spirit / 100), capped at 300 (100 spirit pays 100, 400 pays 200).

#### The picker's minutes are off by up to 60% for single rounds

ops, low. Where: mins in public/games.js, public/more-games.js and public/rounds/*.js; public/phone.js:267 (total = sum of mins)

Real vs mins: Light Up the Tree 3.9-4.9 vs 3; Secret Santa from hell 7.1-7.4 vs 6; Chimney whispers 7.4 vs 6 at 8 players (5 steps); Rooftop 3.4-3.9 vs 4.5; Letters 2.0-2.7 vs 3; Tonttu 0.4 vs 1; candle and star 0.4-0.5 vs 1; 24.12 0.7 vs 1. The total also leaves out about 1 min of framing (ornament reveal, scoreboards, debrief, final). For the default the errors cancel (22.5 shown vs 21-22.4 real). The 15-minute lineup below shows 'about 18', and a night with Wishes, Chimney whispers and Light Up the Tree shows 3-4 min too little.

Why it matters: This number is what the host plans the night with.

Fix: mins: Tonttu 0.5, Race 1, Sweater 4, Merge 3.5, Candle 0.5, Census 3.5, Chimney whispers 7 (6 above 10 players), Rooftop 4, Light Up the Tree 4.5, Memory 3, Star 0.5, Casino 5, Wishes 7.5, Derby 5.5, Elf 5, 24.12 0.75, Letters 2.5. Add 1 min to the picker total.

#### The default never asks what people know

fun, low. Where: 'on' flags: public/rounds/rooftop.js:272, public/rounds/memory.js:740, public/rounds/derby.js:383, public/rounds/casino.js:314

The default's long rounds are drawing and captioning (Sweater), confessing and guessing (Census), fetching, typing words (Elf) and writing (Letters). Every quiz round (Rooftop Run, Memory Leak, Reindeer Derby, the Casino) is off, though they are polished and full of local facts (Alko glögi sales, Korvatunturi).

Why it matters: A knowledge round gives the quieter, sharper colleagues a turn to shine and breaks up the writing.

Fix: Swap Large Elf Model for Memory Leak plus Reindeer Derby (the 25-minute lineup), or for Rooftop Run.

#### Scoreboards show totals only, for six seconds

ux, low. Where: public/tv.js:852-874 (scoreboard), 926-929 (await nap(6000))

'Scores so far' lists totals with no '+N this round' and no movement, and stays up 6 s even at 16 players, where it is two columns of 8.

Why it matters: Comebacks are the story of a party game. Without deltas the room can't see who just jumped from 8th to 2nd.

Fix: Show each player's gain this round and an up or down arrow, and keep the board up 8 s above 8 players.

#### The mission debrief can deflate the last minute

fun, low. Where: public/more-games.js:60-88 (missionDebrief); shot small/w1-171-tv-final.jpg

Right before the winner, the TV lists every agent with a red cross for each failed mission, under a heading like '0 of 8 secret missions completed', with a drumroll.

Why it matters: If few missions came off, the last beat before the final reveal is a list of failures.

Fix: Show completed missions first, with their banner line. When none came off, use a joke ('The elves were too discreet this year') and the two funniest pairings, and keep it under 10 s.

#### No pause for a glögi break in longer lineups

ops, low. Where: public/tv.js:461-489 (host controls: skip and end only)

The host can skip a step or end the game, and nothing else. In a 35-minute night people step away, and the pack keeps going (the hurry rule and the auto-commit bot fill in for them).

Why it matters: A 35-minute lineup with no break loses players mid-round, and the missions have less chance to come off.

Fix: Add a host 'Hold after this round' button that keeps the next scoreboard up until the host taps it.

## Art direction

Seen through an art-direction lens, Santa's Party Pack currently looks like a 2025 AI-built web app in a Christmas costume. The tells:
- every surface is the same cream rounded card with a hard offset shadow and pill badges (42 hard shadows, 87 radii, 19 pills of radius 999px);
- the fonts are Fredoka and Mountains of Christmas from Google Fonts;
- 99 different emoji are used as icons, shown as Apple glyphs up to about 200px on the TV, in 5 of the 9 default rounds;
- player avatars are an initial in a circle, coloured from what looks like a palette-generator rainbow;
- the same string-lights, snowfall and hills wallpaper sits behind every TV screen;
- centred layouts leave 60-70% of the TV empty;
- the sound is single-oscillator WebAudio beeps, including Jingle Bells on a triangle wave.

A room of developers will notice these in the lobby, before the first round starts. The parts worth keeping are real: the ornament lobby, the players' own drawings, the torn MERGE CONFLICT present, the derby track, the HALLUCINATION stamp, the local details (Vichy can, pipari, Korvatunturi), the huge type, and a no-build codebase that is easy to re-skin. I recommend one strict, local direction, PUKKI-TV: a made-up 1987 Finnish Christmas Eve teletext service, using a 40x25 grid, the 8 teletext colours, the public-domain Bedstead font, a page number per round, and phones as remote controls with the four coloured keys. Sound would come from CC0 packs plus a colleague recorded as the TV announcer, and colleagues would draw the mosaic art. No component library is needed: a small tokens.css, a self-hosted font and audio files, about ten hand-made components, a one-page style guide and three enforced rules (no emoji, no rounded cards, everything on the grid) will do more than any kit.

What works:

- The lobby ornaments: every player gets a generated ornament (santa-party-pack/public/ornament.js; /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-001-tv-lobby.jpg). It is a genuine idea; make it the avatar everywhere, or the base for a himmeli or mosaic avatar.
- Players' own drawings (the Ugly sweater rack and the stamp tool, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-067-tv-Ugly_sweater.jpg) are the most human pixels in the game. Every direction should make them bigger and more central.
- Jokes that are drawn, not labelled: the torn MERGE CONFLICT present with '<<<<<<< HEAD' (/private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-079-tv-Merry_Merge_Conflict.jpg), the HALLUCINATION stamp (santa-party-pack/public/theme.css:542) and the per-author coloured tokens in Large Elf Model.
- The Reindeer Derby track with lanes and a checkered finish (/private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-017-tv-Reindeer_Derby.jpg) is a readable scene with stakes.
- Local details colleagues will recognise: the empty Vichy can, the nicotine pouch and 'NOT the game laptop!' in Light Up the Tree (santa-party-pack/public/more-games.js:639-643), plus pipari, Alko glögi, porkkanalaatikko, Korvatunturi and the Kalevala.
- Huge type on a fixed 1920x1080 stage that reads from across the room.
- Each player's colour carries from TV to phone, a good identity thread to keep.
- The big tactile COMMIT button on the phone (santa-party-pack/public/theme.css:404; /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-032-phone-Gift_Race_Condition.jpg): one physical target, good for hands holding glögi.
- The timing metaphors (hold the candle, catch the falling star) are physical and easy to grasp.
- Plain HTML/CSS/JS with no build step and a central theme.css, so a re-skin through tokens is realistic in days, not weeks.

Findings:

#### Emoji used as icons and illustrations

visual, high. Where: santa-party-pack/public/more-games.js:54, :202, :487 (medal emoji), :639-643 (sock, laptop, can, pouch and tree icons in Light Up the Tree), :816 (tree emoji as the Large Elf Model logo), :885-889 (thumbs up/down); santa-party-pack/public/phone.js:209, :633, :875; santa-party-pack/public/rounds/casino.css:88 (light-bulb emoji in CSS content); santa-party-pack/public/rounds/rooftop.js (80 emoji), rounds/casino.js (54), rounds/derby.js (18); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-134-tv-Light_Up_the_Tree.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-169-tv-Santa_s_Stopwatch_Hold_the_can.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-115-tv-Large_Elf_Model.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-088-tv-Rooftop_Run.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-076-tv-Korvatunturi_s_Casino.jpg

public/ contains 99 different emoji. The most used are sparkles (24), gift (11), detective (10), deer (9), check mark (7), carrot (6), tree (5) and light bulb (4). They appear in 5 of the 9 default rounds: the detective chip in Undercover Tonttu, the lock in Gift Race, the medals in Hold the candle, a sock about 200px tall in Light Up the Tree, and the tree logo and thumbs in Large Elf Model. They dominate the optional rounds. On the TV they render as glossy Apple Color Emoji at 120-200px next to flat hand-coded SVGs; in w2-088 an emoji reindeer pulls an SVG sleigh. On phones each OS draws its own emoji set.

Why it matters: Emoji used as icons is the first item on every anti-AI-slop checklist (referodesign, 925 Studios, Fountain Institute). At TV size, 3D emoji next to flat vectors looks assembled from parts, not drawn by one hand. A room of developers will spot it in the first minute.

Fix: Ban emoji in UI strings with a tiny test that scans public/ for Extended_Pictographic characters (players may still type them). Replace them with one drawn icon family made for this game: teletext mosaic glyphs in Direction 1, felt-tip drawings in Direction 3. Medals become '1. 2. 3.' in the display face, and the sparkles are simply deleted. Do not swap in OpenMoji (CC BY-SA 4.0) or Fluent Emoji (MIT repo): that is still emoji as icons.

#### One cream rounded card with a hard offset shadow carries every screen

visual, high. Where: santa-party-pack/public/theme.css:70 (.card: background var(--snow) #f6f1e7, border-radius 18px, box-shadow 0 6px 0), :79 (.btn, box-shadow 0 5px 0 var(--red-2)), :309 and :321 (999px green vote pills), :311 (red pill with 0 4px 0 shadow), :318 (red number circles), :1-2 (comment promising 'a paper-cut Christmas card'); across theme.css, rounds/*.css and practice.css: 42 'box-shadow: 0 Npx 0', 87 border-radius, 19 999px pills; /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-012-tv-Undercover_Tonttu.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-069-tv-Merry_Merge_Conflict.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-028-tv-Santa_s_Census.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-145-tv-Letters_to_Santa.jpg

The lobby, rules, answers, scores, verdicts and results all use one component: a cream box with a 14-18px radius and a flat bottom shadow, plus green and red count pills that look like notification badges. The CSS comment promises paper-cut, but there is no paper: no texture, no cut edge, no layering.

Why it matters: A rounded card with a hard offset shadow and pill badges is the house style of 2024-26 AI UI generators. It reads as a SaaS dashboard, not a Christmas TV show. The cream #f6f1e7 is also close to Claude's own ivory (#faf9f5 / #f0eee6), so big cream panels on a dark background recall claude.ai itself.

Fix: Take radius and offset shadows out of the token set: radius 0 and no shadow tokens. Give each kind of content its own form from the chosen direction (results table, letter, gift tag, ticket, teletext page). Show counts as numbers in the display face, not as pills.

#### Fredoka + Mountains of Christmas from Google Fonts

visual, high. Where: santa-party-pack/public/theme.css:3 (@import from fonts.googleapis.com), :22-23 (--font-display, --font-ui), :39 (.display), :261 (.tv-title, 120px gold with a 0 7px 0 text-shadow); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-001-tv-lobby.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-015-phone-Undercover_Tonttu.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-015-phone-Santa_s_Census.jpg

Fredoka, a rounded geometric sans, sets the UI. Mountains of Christmas, the best-known Google 'Christmas' display face, sets titles, phone headlines ('Got it') and even score changes ('+20').

Why it matters: They are the obvious first picks for 'friendly' and 'Christmas', so the pair reads as defaults. Mountains of Christmas has thin hairlines and wobbly digits that fall apart from a sofa three metres away.

Fix: Use one family with real character, chosen for the direction: Bedstead for Direction 1, Finlandica plus cut-paper titles for Direction 2, Shantell Sans or a colleague's handwriting for Direction 3. Self-host it. Never set numbers in a novelty face.

#### Sound is bare WebAudio beeps, Jingle Bells on a triangle wave and an OS robot voice

fun, high. Where: santa-party-pack/public/tv.js:148-207 (the Sound object; note() at :161, CUES at :175); cues fire at :354 (join), :506 (timeUp/allIn), :533 (tick, counting 5 to 1), :707 and :944 (fanfare), :918 (jingle for the first round, start after that); speak() at :213-260 with say.lang 'en-US' at :249 and say.pitch 0.4 at :251

Every cue is one oscillator with an exponential envelope, wired straight to the speakers, and all of them sit between B4 and C6 (494-1047 Hz):
- jingle: the opening phrase of Jingle Bells;
- fanfare: a sawtooth C-E-G-C;
- tick: a 1400 Hz square wave;
- drumroll: 16 square-wave blips.
There is no recorded sound, no room and no bass. Large Elf Model speaks with whatever en-US system voice the TV machine has, pitched down.

Why it matters: Oscillator beeps are what a code assistant writes when it has no audio assets, and the ear notices within a minute. In a loud room with glögi, thin high beeps either vanish or grate. With one timbre for everything, a win, a loss and 'time's up' all sound like the same toy.

Fix: Keep the Sound.play(name) API, but map the names to about 15 recorded files. Preload them with fetch and decodeAudioData, and put one DynamicsCompressor on the master bus. Sources: Kenney Interface, Impact and Music Jingles (CC0), a CC0 sleigh bell from Freesound, the CC0 kantele for the ending, and one colleague recorded as the announcer. Keep synthesis only as a fallback and for a deliberate 1 kHz test tone. Use text-to-speech only as a clear gag; try a fi-FI system voice reading the English text, if the TV machine has one.

#### On-screen copy is formatted like generated text

copy, medium. Where: 47 ' · ' separators (santa-party-pack/public/more-games.js 15, phone.js 10, rounds/derby-phone.js 4, rounds/casino-phone.js 3); phone.js:651 ('Got it · ${s}'); more-games.js:889; theme.css:420 (.card.rules b in red); games.js blurbs; tv.js:927-928 ('Scores so far'); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-051-tv-Gift_Race_Condition.jpg ('Release notes · v24.12'), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-016-tv-Undercover_Tonttu.jpg (red bold keywords), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-063-tv-Santa_s_Stopwatch_Catch_the_fa.jpg (p50 / p99 / SLO)

The copy uses:
- middle-dot metadata strings;
- 'X of Y' counters everywhere;
- blurbs that are always two short statements ('Knit a sweater. Someone else gives it a slogan.');
- red bold keywords in every rules sentence;
- 'Santa's X' naming and colon-style award titles;
- a developer pun on almost every label.

Why it matters: Middle dots, two-beat blurbs and bolded key phrases are fingerprints of LLM writing. With a pun everywhere, the best jokes (MERGE CONFLICT, HALLUCINATION) stop landing.

Fix: Drop the middle dots in favour of line breaks or columns, and stop bolding keywords. Keep one developer joke per round, picked by a person. Write blurbs in the voice of the chosen direction: in Direction 1, short teletext-style headlines in English, with Finnish only as flavour ('ma 24.12.', 'Hyvää joulua'). Ask two colleagues to rewrite the 9 default intros; their lines will be funnier and more local.

#### Player identity is an initial in a circle, coloured from a stock rainbow

ux, medium. Where: santa-party-pack/public/tv.js:47-50 (COLORS), santa-party-pack/public/theme.css:99-124 (.bauble); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-147-tv-final.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w4-145-tv-Letters_to_Santa.jpg

There are 16 player colours that look like palette-generator swatches: #9b5de5 is a swatch of the 'Electric Vibes' palette, and the others look like other popular generator palettes (not verified). Each player is a bauble with one initial. Duplicate initials happen (T for Tero and Tonttu, C for Comet and Cupid in the simulations), and #c9184a, #e5383b and #d62839 are nearly the same red on a TV.

Why it matters: A coloured circle with an initial is the default placeholder avatar of web apps. With 16 players, colour alone cannot carry identity across a room.

Fix: Let each player draw their own avatar on the phone when joining: reuse the sweater canvas and allow 15 seconds, as Drawful does. Alternatively, use the lobby's generated ornament as the avatar everywhere. Cut to 8-10 clearly different colours and pair each with a pattern, or with a foreground/background pair in Direction 1.

#### Centred single-column layouts leave most of the TV empty

visual, medium. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/extras-tv-empty-lobby.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-001-tv-lobby.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-012-tv-Undercover_Tonttu.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-004-tv-Santa_s_Census.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-012-tv-Santa_s_Census.jpg

Most screens show one card or one title in the middle of the 1920x1080 stage. Round intros are a title plus a one-line blurb. About 60-70% of the screen is wallpaper.

Why it matters: 'Centre one thing' is a generator default. Seen from the sofa, a TV needs a composed frame (header, content, lower third, clock, ticker) to feel like a show.

Fix: Build one fixed broadcast frame shared by all rounds:
- a header strip with the show name, the round's page number and a clock;
- a content area sized to the content;
- a lower third for whose turn it is and who has answered;
- a ticker for live events (joins, answers in, heckles).
Fill the space with player content such as drawings and answers, not decoration.

#### Idle phones show 'Got it / Look at the TV.' on empty navy

ux, medium. Where: santa-party-pack/public/tv.js:394, :505, :512, :584, :919 (waitView(..., 'Look at the TV.')); santa-party-pack/public/phone.js:871 ('Get ready…', 'Read the rules on the TV.'); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-015-phone-Undercover_Tonttu.jpg

Between inputs, the phone shows a one-line status in the novelty font on an empty navy background.

Why it matters: It looks like a web app's loading state. The phone is each player's own screen and the cheapest place to show who they are and add small delights.

Fix: The idle view should always show the player's own avatar and colour, their score and rank, and one small action. That action can be a reaction or one-line heckle that appears on the TV ticker (the remote's 'call in' key in Direction 1), or a doodle pad (Direction 3).

#### The same wallpaper sits behind every TV scene

visual, medium. Where: santa-party-pack/public/index.html (#stage: .lights, .hill.a, .hill.b, .snowfall); santa-party-pack/public/theme.css:42-66 (.lights radial-gradient dots), :68 (.candy timer), :230-232 (.hill ellipses), :233-247 (.snowfall); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-067-tv-Ugly_sweater.jpg

String-light dots, CSS snow and two cream ellipse hills sit behind every screen. In the default Ugly sweater round (w1-067), slogans and names sit on top of the cream hills and lose contrast.

Why it matters: Fixed decorative wallpaper is template behaviour: it puts Christmas symbols on screen instead of building a place, and it competes with the content.

Fix: Remove the global wallpaper. Keep one consistent frame element (header and clock) and give each round its own setting or page.

#### Every element enters with the same pop animation

visual, low. Where: santa-party-pack/public/theme.css:295 (@keyframes pop: scale 0.4 to 1 with a fade), reused across theme.css and rounds/memory.css, derby.css, merge.css, rooftop.css and casino.css

Answers, cards, badges and results all scale in from 40% in the same way.

Why it matters: A uniform scale-in is the stock micro-interaction. Motion carries no hierarchy: a winner arrives the same way as a footnote.

Fix: Define motion tokens per direction: hard cuts plus blink and reveal (Direction 1), stop-motion placing on twos (Direction 2), tape slaps and marker strokes (Direction 3). Save the one big movement for the reveal.

#### Fonts and the QR library load from CDNs on party night

ops, low. Where: santa-party-pack/public/theme.css:3 (fonts.googleapis.com); santa-party-pack/public/index.html (cdnjs qrcode-generator 1.4.4); santa-party-pack/README.md ('The TV page loads its fonts and the QR code library from the internet')

The look of the game and the join QR code both depend on third-party CDNs being reachable at the venue.

Why it matters: If the venue network is slow or filtered, the TV falls back to system fonts and the QR code may not render. That breaks both the first impression and joining.

Fix: Self-host the chosen font files and the QR script under public/ as part of the asset kit.

#### Flat vector scenes with copy-pasted figures

visual, low. Where: /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w3-013-tv-Memory_Leak.jpg (five identical elves), /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-088-tv-Rooftop_Run.jpg, /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-031-tv-Gift_Race_Condition.jpg (flat sleigh)

Flat geometric SVG and CSS figures in the theme's five colours, with characters copied and pasted.

Why it matters: There is no line quality and no variation, which is the generic 'generated illustration' look. Most of these are in optional rounds, but the sleigh is in the default Gift Race.

Fix: Replace them with art from the chosen direction, such as mosaics drawn by colleagues in Direction 1. At minimum, vary each figure's pose, colour and hat. Do the default-lineup screens first.

#### Award winners' names are cut to 3-5 letters

defect, low. Where: Rooftop Run results (optional round, not in the default lineup): /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w2-126-tv-Rooftop_Run.jpg ('Ton…', 'Cup…', 'Pranc…')

Player names are truncated with an ellipsis on the results screen.

Why it matters: Names are the payoff of an award screen; cutting them kills the moment.

Fix: Allow two lines or shrink the text to fit. With 16 players, use two columns with full names.

#### The git terminal is styled as GitHub dark mode

visual, low. Where: santa-party-pack/public/theme.css:462 (.terminal: background #02060f, colour #7ee787, ui-monospace); /private/tmp/claude-501/s/901040474590/scratchpad/shots/small/w1-031-tv-Gift_Race_Condition.jpg

The Gift Race terminal uses GitHub's dark-theme syntax green on near-black, in the system monospace font.

Why it matters: A borrowed product skin reads as a screenshot of a developer tool rather than designed TV.

Fix: In Direction 1, green on black is native teletext, so render the log as a page in Bedstead with #00ff00. In Directions 2 and 3, show it as a printed receipt or a sticky-note commit log.
