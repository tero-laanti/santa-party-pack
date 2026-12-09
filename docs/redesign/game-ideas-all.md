# All 33 game ideas

These come from 9 ideation agents, each brainstorming from one angle (lens in brackets): wordless, colleagues, dev culture, teams, bluffing, estimation, visual, physical, and opener/finale. Near-duplicates are merged; the merged variants are listed under each idea. The ideas were not scored or designed in depth; the recommended lineup in santa-party-pack-review.md is my pick.

## C01 Jingle Cluster (the phone bell choir)
*teams* · about 5.5 min · energy medium · writing none · effort L · sensitive to lag: yes

Bold pick. The room becomes a handbell choir. Every phone is one bell with one note, and the sound comes out of that phone, so the melody hops from person to person around the room. Two choirs take turns playing the tune while the other choir shakes sleigh bells. Then everyone plays 'Jouluyö, juhlayö' together by phone candlelight to melt the Grinch's heart. The secret encore is the Nokia ringtone, played by the whole room.

**Flow:** About 5.5 min.
0:00-0:40 Soundcheck. The TV says: 'Every phone is ONE bell. Volume up, ringer on. When your colour hits the line, tap.' Each phone says 'Tap to ring your bell'. That tap also unlocks the phone's audio, and the TV lights each bell on a big rack as it rings, making a happy cacophony. Clock sync runs in the background ('Tuning the choir… 16/16 in tune'), and the room splits into Red bells and Green bells.
0:40-1:00 Warm-up. A C-to-C scale walks through each choir, then runs back down twice as fast. This gets the first laugh, as the sound travels across the room.
1:00-1:45 Song 1. Red bells play the chorus melody of 'Jingle Bells / Kulkuset' while Green bells shake sleigh bells on beats 2 and 4. Then a score card.
1:45-2:30 Song 2. The choirs swap: Green bells play 'We Wish You a Merry Christmas' and Red bells shake. The score card reads like 'Red 84% in tune vs Green 79%'.
2:30-4:00 Finale. 'Only all of you together can melt the Grinch's heart.' The TV dims to candlelight for 'Jouluyö, juhlayö' (Silent Night): slow 3/4 time with long, forgiving notes. One choir plays the melody, the other plays bass and chord bells. The TV says 'Raise your phones'. Each screen glows like a candle when it rings. A Grinch-heart meter grows with the room's accuracy; at 70% the heart grows three sizes and the Grinch joins in.
4:00-4:20 Awards: the winning choir, Golden Bell (the most accurate ringer) and Most Enthusiastic Ringer (the most extra taps).
4:20-4:40 Secret encore, not scored. 'One more. A Finnish classic.' The Nokia tune, slowed down, with 13 notes jumping around the room.
Scoring: each note is judged on the phone against the synced song clock. Within ±70 ms scores 100, within ±150 ms scores 50, anything else is a miss. Extra taps cost nothing, but they ring, so the room hears them. A choir's score is its average accuracy, with melody notes counting double. Everyone in the winning choir gets +100 and the Golden Bell gets +50. If the finale reaches 70%, everyone gets +100.

**Phone:** A full-screen bell in your colour with your note name (say, 'G'). Above it, a lane where only your own notes fall toward the bell, with a 'next in 3…2…1' countdown over long rests. Tap anywhere to ring. The phone instantly plays a synthesized bell at your pitch (Web Audio, with no network in the loop). Slightly early taps snap to the exact beat (quantized), so the song sounds better than the room deserves. Feedback reads PERFECT, GOOD or LATE. The shaker part is a simpler lane on beats 2 and 4 with a jingle sound. With few players, each phone holds two bells on the left and right halves of the screen. In the finale the screen glows like a warm candle on each ring.

**TV:** A big piano roll scrolls toward a 'now' line. Every note carries its ringer's name and colour, so the room sees 'Mikko's G' coming and shouts at Mikko. Baubles bounce on hits and hits sparkle. A miss leaves a frost crack and a Grinch smirk. Each choir has its own accuracy meter. Score cards read like CI output ('212/247 notes passed, 35 flaky'). The finale shows a dark candlelit scene with snow, the Grinch-heart meter, and a short cut-scene when the heart grows. The encore shows a giant silhouette of a 2000-era phone whose screen lights up note by note.

**8 to 16 players:** A choir needs about 8 pitches. With 16 players, two choirs of 8 each ring one bell. With 8 players, two choirs of 4 each ring two bells (split screen). For 9-15 players an auto-arranger hands out pitches so everyone gets roughly the same number of notes. Melody pitches are uneven (Jingle Bells is mostly E), so rare pitches are paired up and common ones can be doubled; two people ringing the same E is just louder. The shaker part and the finale's bass bells absorb extra players, so every phone has a part in every song.

**Developer angle:** Every phone is a node in a cluster and the TV is the time server. The clock sync works like NTP, and the soundcheck shows real skew numbers. A phone that drops out fails over to the 'autopilot elf': after 2 missed notes the TV quietly plays that bell's part. Results read like CI output with flaky notes, quantization is explained as 'we snap your timestamps to the grid', and the encore is the most famous piece of Finnish tech audio ever made.

**Inclusivity:** No language, reading or writing at all, and no musical skill: you tap when your dot reaches the line. The windows are wide, Silent Night is slow, and the whole screen is the target, which suits tipsy fingers and a glass in the other hand. Quiet people get an audible solo moment without speaking or performing. Hearing-impaired players can play entirely from the visual lane. Notes are labelled by name and position as well as colour. Everyone ends up on the same side in the finale, which makes this a good closer after competitive rounds.

**Risks:** Audio is the big risk. On iOS the ring/silent switch mutes Web Audio unless the page sets navigator.audioSession.type = 'playback' (Safari 16.4+, check on the target phones). Otherwise the TV must tell people to turn the ringer on. Bluetooth earbuds take the sound away from the room. Phone speakers struggle in a noisy room, so frame it as a performance and ask for quiet. Some Android phones add 50-150 ms of output latency, which bells hide. Clock sync over the tunnel needs many pings with min-RTT filtering and a re-sync between songs. Because judging happens on the phone, jitter only affects the TV visuals. This is the largest build here: a live channel, clock sync, a bell synth, note charts, an auto-arranger and a piano roll. Test bots can have the TV play their notes. There is genre overlap: phone rhythm-band games exist (Jackbox's Dodo Re Mi). The difference is one pitch per person, with the sound coming out of every phone, so the music physically moves around the room. It is a handbell choir, not a band of instrument parts. Copyright: use public-domain melodies only (Jingle Bells 1857, Silent Night 1818, the traditional We Wish You…, and Tárrega's 1902 Gran Vals for the Nokia tune). Nokia also holds that tune as a sound mark, which is fine for a private party.

**New phone views:** bell: a full-screen tap target with a personal falling-note lane and a Web Audio bell at the player's pitch, judged locally with quantized playback, shaker: a percussion version of the bell lane, soundcheck: tap to unlock audio and ring, infrastructure: clock sync plus a live channel, shared with any real-time round

**Sample content:**
- Soundcheck: everyone taps to hear their own bell while the TV lights the bell rack
- Warm-up: a C-D-E-F-G-A-B-C scale walking around the room, then back down at double speed
- Song 1: the 'Jingle Bells / Kulkuset' chorus (Red on melody, Green on sleigh-bell shakers)
- Song 2: 'We Wish You a Merry Christmas' (Green on melody, Red on shakers)
- Finale: 'Jouluyö, juhlayö' (Silent Night) in candle mode, with melody plus bass bells and the Grinch-heart meter
- Secret encore: the Nokia tune (E D F# G# / C# B D E / B A C# E / A) slowed to about 90 bpm
- Alternative song: 'Deck the Halls', with the fa-la-las as call-and-response between the choirs

**Merged variants:** {', '.join(c['also'])}

## C02 Human Array (sort yourselves, then merge sort)
*teams* · about 6 min · energy medium · writing none · effort S · sensitive to lag: no

The players are the array. Each phone shows one card (a temperature, a year, a distance), and each team has to physically line up in order and type in their place. The TV draws the result as bars and runs bubble sort on the mistakes, one swap at a time. In the finale the two sorted teams zip together into a single line, and the room has just carried out a merge sort.

**Flow:** About 6 min.
0:00-0:20 Intro. The TV explains: 'Your phone shows one card. Line up from smallest to biggest, left to right as you face the TV. Then type your place.' The TV splits the room into Red and Green teams.
Sort 1, Temperatures (60-75 s): people line up, argue ('is the sauna hotter than a gingerbread oven?') and type their places. If two people claim the same place ('two people say #3'), only those two are asked again, for 15 s. The first team done gets a speed bonus.
Reveal 1 (30 s): bars appear in the order the team submitted, labelled with names. The true values then rise, and a bubble-sort animation swaps the wrong ones with a swap sound and a counter ('2 swaps from perfect'). A fun-fact card shows for the most misplaced item.
Sort 2, Years, with BUBBLE SORT RULES (75 s + 30 s reveal): you may only talk to your direct neighbours and only swap with a neighbour (honour system, big banner). The two teams' years interleave on purpose.
Finale, MERGE SORT (70 s + 30 s): teams keep their Sort 2 cards and their sorted lines. 'Now merge into ONE line.' The people at the front of each line compare cards and step in ('1917 beats 1927, you go first'). Everyone types their new place, 1 to N. The TV animates two arrays merging into one. If the result beats the Grinch's par ('the Grinch bets you'll need more than 2 swaps'), there are fireworks and 'O(n log n) achieved. Merry Christmas.'
Optional encore if there's time (60 s): SILENT NIGHT SORT. Random numbers 1-100, no talking, gestures only.
Scoring (×10 for the pack scale): in each sort, a team gets max(0, 10 − swaps), and the first team done gets +3. The finale is co-op: everyone gets +10 if the room beats the par, otherwise +5.

**Phone:** A big card with an emoji-style icon, a short label and a one-line hint ('Sauna, a typical one'). The value is never shown. Below it is a number pad: 'My place in line: _' and SEND. On a collision the phone buzzes: 'You and Liisa both said #3, sort it out.' The result screen shows your true value, your place and a green or red mark. During the merge the phone also shows your team colour, so the merged line looks like a red-and-green zipper on the TV.

**TV:** While sorting: each team has a row of numbered empty slots that fill with names as places come in. Collisions flash red, a timer runs, and rule banners ('NEIGHBOURS ONLY') stay up. Reveal: a classic sorting-visualizer bar chart (the kind developers watch on YouTube) with the real bubble-sort swaps animated and counted, plus a fun-fact card for each item. Finale: two coloured arrays slide together into one and end as a single 16-bar staircase against the Grinch's par line, with fireworks if the room beats it.

**8 to 16 players:** There are always exactly two teams, so the merge finale always works: 8 = 4+4, 12 = 6+6, 16 = 8+8, odd counts 6+7. Small teams get categories with closer values, so even 4 cards cause an argument, and their merge into 8 is the main event. At 16, merging into one 16-person line is a spectacle. Lines can bend around sofas, and anyone who can't or won't move just types a place while teammates shout it to them. Each category needs about 16 items, split between the teams with interleaving values.

**Developer angle:** Arrays and indexes: places start at 1 tonight because it's Christmas, and a 0-based answer gets a friendly OFF-BY-ONE banner. Collisions, inversions counted as swaps, a sorting visualizer, the neighbours-only rule that turns the room into a literal bubble sort, a merge-sort finale, and Big-O on the victory screen. The cards also tell Finnish tech history: Linux, IRC, SSH, Nokia's Snake, Angry Birds, Clash of Clans.

**Inclusivity:** The knowledge is deliberately mixed (Christmas history, Finnish culture, temperatures, geography, tech), so designers, sales people and guests are often the experts on their own card. Each player has to speak up about one card, and the team carries anyone who is unsure. There is no writing, just short English labels with icons. Moving is optional, since a virtual line works too. Managers and juniors end up shoulder to shoulder in the same line. Scores are per team, and one misplaced card is just one swap among many.

**Risks:** Physical space and drinks: a 16-person line needs a clear stretch of floor. Facts must be bulletproof and far apart, or the reveal turns into a dispute, so show the values with sources. A loud know-it-all can end up sorting everyone (the neighbours-only rule helps). People who have done the 'line up by birthday' icebreaker may find it familiar. There is genre overlap with the card game Timeline and Jackbox's Quixort (team sorting). The differences are that the players are the array, the algorithm rules are physical, and the merge finale. At 8 players, 4-person teams sort quickly. It is cheap to build: a number-pad view, a collision re-ask on top of the existing api.ask, a Kendall-tau swap count and a bar animation.

**New phone views:** card + number pad: place entry, with a collision re-ask through the existing ask, TV-side sorting visualizer (bubble-sort swaps, merge animation)

**Sample content:**
- Temperatures, cold → hot: absolute zero −273 °C, Finland's record low −51.5 °C (Kittilä 1999), freezer −18 °C, human body 37 °C, sauna ~80 °C, gingerbread oven ~200 °C, candle flame ~1,000 °C, surface of the Sun ~5,500 °C
- Years, Team Red: first Christmas card 1843, 'Jingle Bells' 1857, Finnish radio reveals Santa lives on Korvatunturi 1927, Rudolph 1939, IRC invented in Oulu 1988, the first SMS ever ('Merry Christmas') 1992, Nokia 3310 2000, Angry Birds 2009
- Years, Team Green: Finland becomes independent 1917, Linux 1991, SSH by Tatu Ylönen 1995, Snake on Nokia phones 1997, Git 2005, iPhone 2007, Clash of Clans 2012, ChatGPT 2022
- Merge finale: all 16 years above in one line (no ties, by design)
- Distance from Turku, near → far: Naantali ~13 km, Helsinki ~150 km, Stockholm ~265 km, Rovaniemi ~700 km, Korvatunturi ~900 km, North Pole ~3,300 km, Silicon Valley ~8,700 km, the Moon ~384,000 km
- Silent Night sort: random numbers 1-100, no talking, gestures only

**Merged variants:** {', '.join(c['also'])}

## C03 Santa's Stopwatch (timing interludes)
*bookends* · about 3 min · energy high · writing none · effort M · sensitive to lag: no

Three 45-60 s interludes, one between each pair of rounds. They are built on the one thing laggy party Wi-Fi can't ruin: the phone's own clock. Everyone plays at once, the phone times each player to the millisecond and sends only the result, so 300 ms of lag changes nothing. The variants test different things: sense of time (hold a candle for exactly 7 seconds), reflexes (catch a falling star) and rhythm (keep the Jingle Bells beat after the music cuts out), so the same person rarely wins twice. Each one ends in a sorted reveal on the TV and a mock latency report: 'Room p50: 268 ms, p99: 612 ms. SLO breached by Jari.'

**Flow:** Each interlude slots in between rounds, before the existing 6 s scoreboard (which then includes its points), and takes about 50 s:
0-8 s Rules: a title, one sentence and a 3 s demo animation on the TV. The phones switch to the timing pad in a Ready state.
8-30 s Play: everyone at once, timed on the phone. The TV shows live progress.
30-50 s Reveal: results slide into a sorted line from last to first with exact times, the top 3 get gold, silver and bronze, and a stats strip closes it.
Variants, one per slot:
A) Hold the Candle (after round 1): the TV counts 3-2-1 so most people start together (not required, because each phone times its own press). Press and hold the candle, and let go when you think exactly 7.00 s have passed. No clock. Closest wins.
B) Catch the Falling Star (after round 2): 3 tries. The phone waits a random 1.5-4 s (chosen on the phone), then the star drops and you tap. Your median counts. An early tap is a false start ('You woke Santa') and that try counts as 999 ms.
C) Keep the Beat (after round 3): the TV plays the Jingle Bells chorus at 120 BPM with a pulsing bell, and everyone taps along. After 8 beats the music cuts out ('Power cut at Korvatunturi!') and you keep tapping 8 more beats in silence. The lowest average error per beat wins.
Spare D) 24.12: tap Start, then stop the clock at exactly 24.12 seconds (Christmas Eve, in Finnish date order). The clock fades out after 5 s.
Scoring stays below a round's weight: 200 / 150 / 100 for the top 3, and +50 for everyone else within a generous tolerance (within 0.5 s of 7.00 on the candle, a median under 300 ms on the star, under 40 ms average error on the beat).

**Phone:** A full-screen timing pad that reacts on touch-down, not click, with three states: Ready, Playing, Done.
Candle: a big candle whose flame burns while your finger is down. On release it says 'Released. Watch the TV.'
Star: a dark sky and 'Try 1 of 3'. The star drops at a random moment, and a tap shows that try's time ('243 ms'). An early tap shows 'False start'.
Beat: a big bell that pulses on every tap, with a counter from 1 to 16. The beat itself comes from the TV speakers.
The phone measures with performance.now() and sends one number (or the list of tap intervals) as its answer. For the candle and the beat, your exact result appears only after the TV reveal, so the reveal stays a surprise. The star shows each try's time at once, because that's the fun of a reaction test.

**TV:** A 10-second rule card, for example: 'HOLD THE CANDLE. Hold your finger on the candle. Let go at exactly 7 seconds. No clock. Closest wins.'
Candle, live: a row of candles, one per player with their ornament. A candle lights when that player presses (a live event that isn't scored) and goes out on release, so the room watches the candles die one by one. Someone always holds on far too long ('Liisa is still holding!'). Watching others is allowed and usually misleads you.
Candle reveal: each candle slides along a 5-10 s timeline to its exact time, with a gold line at 7.000 and labels like '+0.041 s'.
Star: a scrolling 'production log' as results arrive ('[21:42:03] Mikko caught it in 231 ms'). Then a histogram of ornaments with p50 and p99 markers and a red SLO line at 300 ms ('SLO breached by 4 elves · 2 false starts, Santa is awake').
Beat: each player's silent taps are drawn as dots against a ruler of ideal beats, so drifters visibly slide off the grid. The winner is crowned 'Human Metronome'.

**8 to 16 players:** Everyone plays at once, so 8 and 16 players take the same time. Only the reveal grows: about 0.5 s per player sliding in, or two rows of 8 on the timeline. With 16 players the candles sit in two rows. Ties are unlikely at millisecond resolution. Anyone who doesn't answer within the 22 s play window is listed as 'Timed out (still compiling)', and nobody waits for them. If the night runs long, play only two of the three.

**Developer angle:** It's a joke about latency that really is built around latency: 'we time you on the client because the network lies'. Results come as performance numbers: milliseconds, p50/p99, an SLO, a scrolling production log, jitter for the beat, and 'Timed out (still compiling)' for no-shows. Developers will spend the next coffee break arguing about touch-screen input latency, which counts as a feature.

**Inclusivity:** One sentence of rules, no writing and no knowledge, so non-developers, partners and second-language players are on equal terms. Being tipsy adds to the fun without hurting anyone else's score. The three variants reward different abilities: patience, reflexes and rhythm. Reaction speed drops with age, so the star is the least fair variant: play it for low stakes, or swap in 24.12 if the room's ages vary a lot. Thanks to the tolerance bonus, most players score something. Nobody is singled out for doing badly; the cheekiest line goes to whoever held the candle longest ('Patience of a Spruce').

**Risks:** Heads-down phone time: the live TV visuals are what make it a shared moment, so they are required, not decoration.
Hardware fairness: touch and display latency differ by tens of milliseconds between phone models (often 20-80 ms). That cancels out for the candle and the beat, because press and release carry the same delay and intervals ignore it. It doesn't cancel for the reaction test, so the star is part luck, part skill.
iOS Safari: its long-press behaviour (text selection, the magnifier, the callout menu) will break the candle unless the view sets touch-action: none, user-select: none and -webkit-touch-callout: none, and calls preventDefault on touchstart.
Audio: Keep the Beat needs sound from the TV, and browsers block sound until someone has clicked or pressed a key on the TV page. The host starts from a phone today, so add a 'click to enable sound' step to TV setup.
A notification or screen rotation mid-hold cancels the touch, so allow one restart if a hold ends in under 1 s. Someone will time it with a second phone; let them.

**New phone views:** timing pad: one full-screen touch surface with four modes: hold (press duration), react (local random delay, 3 tries, median), tempo (tap intervals) and stopwatch (start/stop with a fading clock). It measures with performance.now() and returns one result through ask(), live input events: optional fire-and-forget down/up messages so the TV can light and snuff candles live (for show only, never for scoring)

**Sample content:**
- Rule card: 'HOLD THE CANDLE. Hold your finger on the candle. Let go at exactly 7 seconds. No clock. Closest wins.'
- Rule card: 'CATCH THE FALLING STAR. When the star falls, tap. Three tries, your median counts. Tap early and you wake Santa.'
- Rule card: 'KEEP THE BEAT. Tap along to Jingle Bells. When the music stops, keep going. Steadiest elf wins.'
- Rule card: '24.12. Start the clock and stop it at exactly 24.12 seconds. The clock disappears after 5 seconds.'
- Star reveal: 'Room p50: 268 ms · p99: 612 ms · SLO (300 ms) breached by 4 elves · 2 false starts: Santa is awake.'
- Beat reveal: 'Human Metronome: Liisa, 6 ms average error after the music stopped. Jari drifted to 97 BPM.'
- Candle reveal: 'Closest to 7.000 s: Anna, 7.041 s. Longest hold: Mikko, 11.3 s (Patience of a Spruce).'

**Merged variants:** {', '.join(c['also'])}

## C04 Blow the fuse
*wordless* · about 4 min · energy high · writing none · effort M · sensitive to lag: yes

Everyone's Christmas lights hang on one house with one fuse. Every second you stay plugged in earns more than the last, but every plugged-in elf adds load. When the fuse blows, the whole TV goes black and everyone still plugged in loses the round. It's a game of chicken: you want everyone else to unplug first.

**Flow:** TV explainer (10 s): 'Stay plugged in to earn. Everyone plugged in adds load. Unplug before the fuse blows.' with a 3 s demo pop. Then 5 surges of about 40 s each (about 4 min). (1) Sync and countdown (4 s): the phones sync their clocks in the background, the TV counts 3-2-1 and the house lights up. (2) Surge (usually 8-25 s): everyone starts plugged in. Your string of lights glows brighter, and your round points climb faster and faster: 10 x t^1.5 on your phone, so about 110 at 5 s, 320 at 10 s and 890 at 20 s. Each plugged string draws more current as it brightens, and the needle on the fuse box climbs. Tap UNPLUG on your phone to bank your points. Your string clicks off on the TV and your banked points pop up. The fewer people still plugged in, the slower the needle rises, so staying late pays off when the others chicken out. (3) Pop: when the load passes the hidden capacity, there are sparks, a bang and 1.5 s of black screen. The TV is the brightest thing in the room, so the room really goes dark. (4) Candlelight results (8 s): who got burned (sooty strings, round points lost) and who banked, plus a load graph with every unplug marked. The last elf to unplug safely gets 'Brightest house'. Scoring: banked points are kept. Burned players get 0 for that surge. The last safe unplug earns +200.

**Phone:** Your own string of lights and your round points ticking up. The phone works these out itself, so it needs no network. Below them, a huge UNPLUG button. After the tap, the phone shows 'Banked 412'. On the saboteur surge, one random player also gets a secret kiuas (sauna stove) switch: one tap adds a big load spike.

**TV:** A snowy house at night, with each player's light string along the roof, windows and yard trees in their colour with an initial tag. On the right, a fuse box with a '16 A' fuse and a needle moving into a shaded danger band; the real limit is hidden somewhere inside the band. An electrical hum gets louder as the needle climbs, and the lights flicker gently near the top (slowly, never strobing). Unplugged strings click dark one by one. The pop is a bang and a full blackout, then candlelight results with an 'incident report' load graph.

**8 to 16 players:** Capacity scales with the number of players, so the fuse usually blows while 40-60 % of players are still plugged in. 8 players: strings along the roofline. 16 players: roof, windows and two yard trees. Everyone plays every surge. A surge ends when the fuse blows or when the last elf unplugs.

**Developer angle:** It's capacity planning and a thundering herd: when the needle nears red, half the room unplugs in the same half-second. Results arrive as an 'incident report' with a Grafana-style load graph and a 'blameless post-mortem: root cause Mikko'. Under the hood it really runs on NTP-lite and a jitter buffer, which developers will enjoy hearing about. Everyone else, especially the Finns, knows what happens to a fuse when someone switches on the sauna.

**Inclusivity:** One button, no reading, no dexterity. Nerve matters and knowledge doesn't. Strings carry initials as well as colours. For photosensitive guests, keep the flicker slow and the blackout short, and put a small notice on the explainer screen. Getting burned only costs that one surge.

**Risks:** Timing has to be fair over a jittery relay. Phones sync clocks at round start with a few pings, keeping the sample with the lowest round-trip time. The surge starts at a scheduled TV time and the phone stamps UNPLUG in TV time. The TV draws the house about 0.4 s behind real time, so late unplug messages arrive before it decides when the fuse pops; that also makes unplugging in reaction to the blackout always too late. Without this, a laggy phone that unplugged just before the bang can still get burned, and the room will notice. Crash-style betting can feel like gambling, so keep it to points and keep it festive. It needs tuning: if getting burned hurts too much, everyone unplugs at 3 s.

**New phone views:** plug: one huge UNPLUG button with a local points counter; the tap is stamped in synced TV time, clock sync: phone-to-TV ping/pong to estimate the clock offset (shared with Elf handbell choir)

**Sample content:**
- Surge 1, plain: needle visible, normal load.
- Kiuas: at a random moment someone switches on the sauna stove and the needle jumps by a big step.
- Fuse box door closed: no needle, only lights flickering harder and a louder hum near the limit.
- Kitchen: every 5 s an appliance clicks on (coffee maker, waffle iron, a second tree), each one a visible step up.
- Double voltage: points and load both run twice as fast. Short and frantic.
- Saboteur: one random player secretly holds the kiuas switch and scores 150 for each burned player. Revealed in the candlelight.

**Merged variants:** {', '.join(c['also'])}

## C05 Ornament Hash (opener while people join)
*bookends* · about 4 min · energy calm · writing none · effort M · sensitive to lag: no

The lobby becomes the first game, and nobody waits for the host. As soon as you scan the QR code, 'North Pole HR' onboards you with six one-tap this-or-that cards. Each answer flips one bit of your Christmas ornament (shape, colour, shade, stripes, cap, sparkle). Your avatar becomes a visual hash of your opinions and hangs live on a big tree on the TV, where a legend lets everyone decode everyone else ('You're silver? You rejected the cookies?!'). When the host starts, the TV runs a 45-60 s 'hash collision check'. Elves with identical answers are revealed as twins, the most contrarian elf is certified a 'Snowflake Server', and the room meets its average 'consensus elf'. The ornaments then replace today's plain initial-in-a-circle baubles as everyone's avatar for the rest of the night, and the tree comes back for the finale.

**Flow:** Lobby phase (open-ended, usually 2-6 min while people arrive; costs no extra time):
1) Join (0-15 s): scan and type a name as today. The phone goes straight into the deck instead of the static 'You're in' screen.
2) Deck (30-45 s per player, self-paced): 6 cards, one tap each, auto-advance after 0.4 s. Each tap is sent at once. The TV flips that bit of the ornament with a sparkle and ticks a live tally bar.
3) Until the host starts: the phone shows the finished ornament, 'Your elf hash: 0x2D', a twin radar ('2 elves are 1 bit away from you. Find them.') and a Jingle button that swings your ornament on the TV. Answers can be changed until the start.
4) The host's phone shows the same deck plus a pinned 'Start the party (12 elves in)' button. Start triggers a 10 s last call on the TV and phones. Unanswered bits stay grey ('?').
5) Hash collision check (45-60 s, the only added time):
a) Consensus elf (15 s): the TV builds the majority ornament bit by bit with the tallies ('Accept all cookies 11-3: gold cap'). A tied bit is drawn half and half and labelled 'merge conflict'.
b) Collisions (10-15 s): identical ornaments slide together under a HASH COLLISION stamp. If there is no exact pair, the closest pair is shown instead: 'Hamming distance 1: they only disagree about lanttulaatikko'.
c) Snowflake Server (10 s): spotlight on the elf with the rarest answers.
d) 'These are your avatars tonight', then round 1.
Late arrivals after the start get the deck on their 'Game in progress' wait screen, which turns idle waiting into something to do. Their ornament joins the tree at the next scoreboard.
Scoring: +100 for finishing the deck (late arrivals can still earn it), +50 for each twin, +100 for the Snowflake Server. The points are small on purpose: the opener warms people up, tests every phone before round 1 and gets people talking.

**Phone:** Name entry as today, then one card at a time. Each card has a question of at most about 8 words, two big buttons with an icon each, and the ornament preview at the top, which changes on every tap so you see your bit flip. Progress dots show 3 of 6. After the last card: your finished ornament, your hash in hex, the twin radar, a Jingle button and 'Change answers'. The host sees the same deck with a pinned Start button and the player count. Input is taps only. The ornament also replaces the plain bauble in the phone's top bar.

**TV:** Left: the QR code and room code, as now. Right: a big tree with one hook per player. A new player's blank ornament drops onto a hook with their name and gains features as they answer. Under the tree, a legend decodes the bits (gold cap = accepted all cookies, vertical stripes = tabs, long drop = chimney…). Along the bottom run six thin live tally bars ('Cookies 9-2 · Tabs 4-6 · Dark mode 8-3'). The 10-second explanation is a banner: 'Answer 6 quick questions on your phone. Your answers become your ornament. Same answers = hash collision.' The payoff has three beats: the consensus elf assembling bit by bit ('This is the average elf of this company'), the collision stamp (the room turns to look at both twins), and the Snowflake Server spotlight. A soft bell plays on each join and each finished ornament.

**8 to 16 players:** Works from 3 to 30 players. Six two-way questions give 64 possible ornaments. With 16 players an exact collision is very likely: about 87% even with random answers, and real answers are correlated, so higher. With 8 players it's roughly a coin flip, so the reveal falls back to the closest pair (Hamming distance 1 or 2), which always exists. A big group of identical ornaments becomes 'Hash bucket overflow: 4 elves, one ornament'. The tree uses 8 large hooks or 16 smaller ones, and the tally bars just count. Each player has their own deck, so arrival order never blocks anyone.

**Developer angle:** GitHub-style identicons, except the input is your opinions. Your ornament is literally a 6-bit hash of your answers, shown in hex on your phone. The reveal speaks dev: hash collisions, Hamming distance, a majority-vote 'consensus' elf, a tied bit rendered as a merge conflict, hash bucket overflow, and 'Snowflake Server' (the DevOps name for a hand-configured one-off machine) for the most unique elf. The first card is a cookie-consent banner for gingerbread cookies, which lands with anyone who has ever built or clicked one.

**Inclusivity:** Tap-only, with no typing and no knowledge needed. Each card is one short sentence and two icons, so it works in a second language and with tipsy thumbs. Every dev card gives non-developers a way in ('Tabs or spaces? Not a developer? Pick the cosier one.'). Finnish Christmas cards carry English glosses for international guests. Anyone can decode answers from the ornaments, so every question must be harmless: nothing about work performance, alcohol, politics or religion. Most bits are shape, pattern or lightness rather than hue, and the one hue bit is orange vs purple rather than red vs green, so colour-blind players can tell ornaments apart. Late arrivals miss nothing that affects points.

**Risks:** Answers are semi-public by design, so the question pool needs a careful review. Early arrivals finish in under a minute and then only have the Jingle toy and the twin radar, so the host should start soon after most people are in; the deck keeps working for latecomers. The ornament renderer is the real work: all 64 combinations must look good and stay distinguishable at about 40 px on the scoreboard. If the answers are very uniform, half the room may share the consensus ornament, but that's a joke in itself.
Code: today refreshLobby() resets every non-host phone to 'You're in' whenever someone joins, which would wipe a deck in progress. So the deck must live on the phone and send each answer as its own lobby-phase message rather than through ask(). The lobby also deletes a player on 'leave', so keep answers in a separate pid-keyed map; then a phone that reloads or drops off the Wi-Fi keeps its ornament.

**New phone views:** deck: a self-paced stack of two-button cards held on the phone. Each tap is sent at once as its own message, and it works in the lobby phase, outside ask(), ornament: a renderer for the 6-bit ornament on the TV and phone, which also replaces the plain bauble avatar everywhere, toy button: a fire-and-forget tap (Jingle) that animates the player's ornament on the TV

**Sample content:**
- Cookie card: 'This site uses cookies (pipari).' Accept all (gold cap) / Reject non-essential (silver cap)
- 'Tabs or spaces? Not a developer? Pick the cosier one.' Tabs (vertical stripes) / Spaces (horizontal stripes)
- 'Dark mode or light mode?' Dark (deep body) / Light (pale body)
- 'Joulupukki should arrive…' Knocking at the door, Finnish style (round ball) / Down the chimney (long drop shape)
- 'Christmas casserole?' Porkkanalaatikko, carrot (orange) / Lanttulaatikko, swede (purple)
- 'Deploy to production on 23 December?' Yes, I fear nothing (sparks) / Never, I value my holiday (snowflakes)
- Spare card: 'Quick question?' arrives 23.12 at 16:55. Answer it now / Reply in January
- Spare card: 'Christmas tree?' Real spruce / Plastic, reusable, sensible
- Reveal line: 'HASH COLLISION. Mikko and Anna both hashed to 0x2D. Same answers, same ornament.'
- Reveal line: 'Certified Snowflake Server: Tero. Against the room on 5 of 6.'

**Merged variants:** {', '.join(c['also'])}

## C06 Undercover Tonttu (a social pen-test)
*bookends* · about 3.5 min · energy medium · writing light · effort M · sensitive to lag: no

The bold one: a game played mostly away from the screen. In Finnish tradition, tonttu elves peek through windows before Christmas and report to Joulupukki who has been good. Here, Joulupukki has commissioned a social-engineering pen-test. When the pack starts, every phone secretly gets one harmless mission aimed at a real person in the room ('Get Liisa to say Kubernetes', 'Find out what Jari's first computer was'). Missions happen in the gaps between rounds, over glögi, in real conversation. If you suspect someone is working on you, you can bust them. In the finale, the Pen-Test Report puts every mission on the TV, and the targets confirm or deny them live. Each player gets two moments, once as an agent and once as a target. And the room mixes across teams and hierarchy without anyone having to say 'let's mingle'.

**Flow:** Briefing (when the pack starts, about 30 s, overlapping the first round's title card): the TV shows 'Joulupukki has ordered a pen-test. Check your phone. Tell no one.' Each phone shows a mission card that stays hidden until you press and hold it. It shows the target's ornament and name and the objective, with [Accept] or [Swap once]. Missions are dealt as one big cycle (A targets B, B targets C, … the last targets A). So everyone is exactly one agent and one target, and everyone knows someone is coming for them.
During the pack (in the background, the whole 15-25 min): every wait screen shows a small spy-hat chip. Tap it to see your mission. From there you can:
- press 'Mission done', optionally adding up to 40 characters on how;
- press 'Bust someone' and pick who you think is working on you (one bust per player per night).
A correct bust burns the agent at once: the agent's phone shows 'BURNED. Anna spotted you.' and the accuser's shows 'Correct! +150'. A wrong bust shows 'False positive. Your agent is still out there.' Between rounds, the TV shows a ticker without names ('6 of 16 missions claimed · 1 agent burned'). At the second scoreboard, agents who haven't claimed yet get a nudge ('Psst: Liisa is right over there').
Debrief (finale, about 2 min at 16 players, just before the crowning): 'PEN-TEST REPORT'. Missions go up 4 at a time, each showing the agent, the target, the objective and the agent's note. The 4 targets get a prompt: 'Did Mikko get you to say Kubernetes?' [Yes, I fell for it] [No] [I noticed!]. After 10 s, stamps slam down: PWNED, DENIED, DETECTED, or BURNED for agents busted earlier. Then the next 4. The last screen shows the top agents and the best counter-intelligence target.
Scoring:
- PWNED: +200 to the agent.
- DETECTED: +100 to the agent and +100 to the target.
- Correct bust: +150 to the target.
- Wrong bust: costs nothing.

**Phone:** Briefing: a press-and-hold card, so neighbours can't read it over your shoulder. It shows the target's ornament, name and objective, plus Accept and Swap once.
During play: a persistent chip in the top bar over any wait view. It opens a small drawer with the mission, 'Mission done' (optional note, max 40 characters) and 'Bust someone' (players listed with ornaments; one use). The drawer is phone-local state, so it survives the TV changing the view.
Debrief: targets get a 3-button confirmation, and agents see 'Your mission is on the TV now'.

**TV:** The 10-second explanation at the briefing: 'UNDERCOVER TONTTU. Your phone has a secret mission about someone in this room. Do it before the finale without getting caught. Think someone's working on you? Bust them.'
During the pack, a small ticker in the corner of the scoreboards and interludes makes everyone look at everyone.
The debrief is the payoff: a dossier-style 2x2 grid of mission cards, each with a CLASSIFIED stamp, both ornaments, the objective and the agent's note ('she said it while explaining Helm charts'). As each target answers, a big red PWNED or green DETECTED stamp slams down with a sound. Targets find out what three conversations tonight were really about, and the room gets a run of 'so THAT's why you asked about my first computer' moments.

**8 to 16 players:** Missions are dealt as a single cycle, so it works from 4 to 30 players, and everyone is one agent and one target.
- 8 players: everyone watches everyone, so busts are more common and missions are harder (good tension). The debrief is 2 screens, about 1 min.
- 16 players: missions are easier to hide. The debrief is 4 screens, about 2 min.
Late arrivals are spliced into the cycle (A → newcomer → B). If someone leaves early, they're cut out, and their agent gets 'Target left the building. +100 for your trouble.' Expect about half the missions to be attempted; the debrief is fun either way. If combined with Code Freeze, the debrief replaces the honourable-mentions montage, so the finale stays under about 6 min.

**Developer angle:** Framed as an authorised social-engineering penetration test: missions are objectives, completions are PWNED, wrong busts are false positives, a busted agent is burned, and the debrief is a pen-test report. Some objectives get people to say dev words (Kubernetes, legacy, merge). Others are classic password-reset-question recon ('find out their first computer'), which security-minded developers will find very funny. And the sales and partner guests will probably beat the developers at it, which is half the joke.

**Inclusivity:** It's the one concept where non-developers have the edge, because talking to people is the skill. Objectives ask someone to share something nice about themselves (a film tip, their first computer, their favourite Christmas food), so the target is never the butt of the joke. No physical contact beyond an optional toast, no alcohol needed (any drink counts, water too), and nothing about work performance, salaries or private life. 'Swap once' is always offered, and a quiet 'I'd rather not' option turns a shy player into a watcher who can still bust agents and still gets a debrief moment. Because of the cycle, juniors may target managers and the other way round. That's the point: the mission gives both a safe excuse to talk.

**Risks:** People may forget their missions in a 15-30 min pack; that's why there's the always-visible chip, the ticker and the mid-game nudge. Unattempted missions still work in the debrief ('Nobody even tried to make Tero say Korvatunturi'). The game runs on honesty, but the target confirms, so a false claim just gets denied on the big screen. Missions can pull people away from the TV, so rounds will time out more often; keep each objective to one sentence of conversation. Content needs care: one wrong objective at a mixed-hierarchy party ('get your boss to promise a raise') would be awkward. So ship a curated pool and no player-written missions. The cycle sometimes pairs people with nothing in common, which is partly the point.
Code: needs phone-side state that survives view changes, plus claim and bust messages outside ask().

**New phone views:** mission chip and drawer: persistent phone-local UI over any TV-driven view, sending claim and bust messages outside ask(), press-and-hold reveal card for private information, person picker for busts (players with ornaments), three-way confirmation (can be a plain choice)

**Sample content:**
- 'Get {target} to say the word Kubernetes.' (Hard mode if {target} works in sales: they'll smell it.)
- 'Find out what the first computer or game console {target} ever used was.'
- 'Get {target} to explain what they do at work in one sentence, as if to Joulupukki.'
- 'Get {target} to recommend you a film or a series for the Christmas break.'
- 'Get {target} to say Korvatunturi.'
- 'Get {target} to hum or sing one line of any Christmas song.'
- 'Get {target} to show you one photo from their phone: a pet, a trip, a meal, anything.'
- 'Find out {target}'s favourite thing on the Christmas table, and why.'
- 'Get {target} to clink glasses with you and say kippis. Any drink counts.'
- Debrief prompt to a target: 'Did Mikko get you to say Kubernetes?' [Yes, I fell for it] [No] [I noticed!]

**Merged variants:** {', '.join(c['also'])}

## C07 Design by Committee
*visual* · about 5 min · energy medium · writing none · effort L · sensitive to lag: no

Each team decorates one Christmas tree together, live, from their phones, and every player holds a secret stakeholder wish: the Linter wants one colour per row, Grandma wants more tinsel, the Minimalist wants seven decorations max, the Cat wants shiny things low enough to swat. Wishes are secret but moods are public, so the TV shows Mikko's face going from smiling to furious and the team has to talk, guess and compromise. Halfway through, scope creep arrives. The reveal flips every stakeholder card with a gag animation (the Cat swats the low baubles off-screen) and crowns the happiest committee.

**Flow:** Explainer (TV, 10 s): 'Decorate your team's tree together. Each of you secretly wants something different. Happiest team wins.'
0:10-0:25 WISHES: each phone flips a stakeholder card (icon, role, one short line, a pictogram of the rule). The TV shows 2-4 bare trees with team and member names and neutral faces.
0:25-2:25 DECORATE (2:00): the phone shows your team's tree with about 40 snap hooks in rows, plus a tray: baubles in red/green/gold/navy/silver, tinsel, a light string, a star (normal or HUGE), candy cane, bell, sock, the hideous '1998 legacy ornament' and the company-logo bauble. Drag from the tray to a hook to hang something. Drag a hung item to move it, or off the tree to remove it; anyone can move anything. Your personal happiness meter (0-100%) sits on top with a hint ('too much tinsel'). On the TV the trees update live, with every member's name and a five-step mood face (delighted to furious) under each tree and a team happiness bar. Saying your wish out loud is allowed, and so is playing coy.
1:20 SCOPE CREEP: a TV banner and phone toast give each team one new shared requirement that counts in everyone's meter ('Budget cut: max 12 decorations', 'CEO visiting: logo bauble on top', 'Legal: remove all candy canes', 'Marketing: add snow').
2:25-3:55 REVIEW (about 20 s per tree): the tree zooms in and the 2-3 most dramatic cards flip with names and percentages, each with a gag: the Linter draws ruler lines through the mixed rows, the Cat swats the low baubles off-screen, Grandma counts the tinsel ('three?!'), the Minimalist faints at 31 decorations, the Accessibility Lead circles red-green neighbours. Team happiness decides the winner, whose lights come on first; then every tree lights up.
3:55-4:10 AWARDS: 'Happiest committee', 'Got their way' (highest personal %), 'Most compromised' (said kindly).
SCORING: each member gets 3 x the team's average happiness (up to 300) plus their own happiness (up to 100). Helping the team pays more than winning your own wish, but the personal bonus still tempts selfishness, just like real projects. Every wish is a graded 0-100% function of the hook grid (row colours, neighbours, bottom rows, centre hooks, colour ratios, counts), so compromises earn partial credit.
Optional spice for a rematch: one player per team is secretly the Grinch and scores if the team ends below 50% happiness.

**Phone:** Secret stakeholder card, then the tree canvas: your team's live tree, a tray along the bottom, drag and drop with snapping to hooks, and your own happiness meter and one-word hint on top. A scope-creep toast arrives mid-round. At the end, a result card: 'You were THE CAT: 88% happy. Your team: 71%.'

**TV:** Two to four tree panels (a 2x2 grid at 16 players, big enough to read from the sofa) with live decorations, each member's name with a live mood face, a team happiness bar and the scope-creep banner. REVIEW: a zoom on each tree, stakeholder cards flipping with gag animations and percentages, then the winner's lights coming on. PAYOFF: all trees lit together with the awards.

**8 to 16 players:** Teams of 4 (3-5 works): 8 players gives 2 trees, 12 gives 3, 16 gives 4. Wishes are dealt per team from a balanced deck: two conflicting pairs (for example Minimalist vs Grandma, Dark mode fan vs Sales) plus easier wishes; teams of 3 drop one pair. Variant for 8 players: one big shared tree with 8 stakeholders, played as a whole-room co-op. Reveal length grows with the number of trees, so cap it at 2-3 cards per tree.

**Developer angle:** Stakeholders as dev roles: the Linter (consistent formatting, one colour per row), the Product Owner, the Accessibility Lead, the Legacy System, DRY, the Security Officer and the Intern. Scope creep lands mid-sprint, the happiness meters are basically OKRs, and everyone has suffered design by committee. The best-scoring team is the one that compromised, which is the most honest thing a party game can tell a software company.

**Inclusivity:** No writing or drawing. Each wish is one short sentence plus a pictogram, so it reads fine in a second language. Half the personas aren't dev roles at all (Grandma, the Cat, the Minimalist, Sales, the Traditionalist): everyone has decorated a tree with opinionated relatives. It's playable seated, the arguing can happen in Finnish, and designers and PMs are in their element.

**Risks:** Wishes must be graspable in seconds, and the metrics need tuning so compromise is possible: graded, never all-or-nothing. Two people dragging the same bauble at once need a rule (the TV decides, last drop wins, the other copy snaps back). Phones are small, so snap hooks and big items matter. Four teams arguing at once is loud, which is intended, but the 2x2 trees must still be readable from 4 m. Personas could land as jabs at real colleagues ('Mikko IS the Linter'), so keep them generic and affectionate and avoid boss personas. It's the biggest shared-state build of the five: the board view needs live two-way updates rather than api.ask. Test bots must be able to place decorations at random.

**New phone views:** board: a shared snap-hook canvas (the tree, about 40 hooks); the phone renders the TV's broadcast state and sends place/move/remove ops, with an optimistic local update, meter: a live personal happiness bar with a hint, computed on the phone with the same scoring code as the TV, role card: a secret card (icon, title, one line, pictogram), toast: an event banner over any view

**Sample content:**
- THE LINTER (ruler icon): 'One colour per row. Consistency!'
- GRANDMA (knitting icon): 'More tinsel. MORE.'
- THE MINIMALIST (zen icon): 'Seven decorations, max.'
- THE CAT (paw icon): 'Shiny baubles low, where I can reach them.'
- ACCESSIBILITY LEAD (eye icon): 'Never red right next to green.'
- PRODUCT OWNER (rocket icon): 'The star must be HUGE.'
- LEGACY SYSTEM (dinosaur icon): 'The 1998 ornament stays front and centre.'
- SALES (coin icon): 'Gold sells. More gold.'
- DRY (recycle icon): 'No two identical decorations side by side.'
- THE INTERN (graduation-cap icon): 'Hang one ornament and make sure it stays where you put it.'
- Scope creep events: 'Budget cut: max 12 decorations' / 'CEO visiting: logo bauble on top' / 'Legal: remove all candy canes' / 'Marketing: add snow' / 'Sales promised the client purple'

**Merged variants:** {', '.join(c['also'])}

## C08 Merge conflict (present grab)
*wordless* · about 4 min · energy high · writing none · effort S · sensitive to lag: no

Presents with point tags appear under the tree, and everyone secretly grabs one on their phone. Grab it alone and it is yours. If two or more elves grab the same present, it rips (MERGE CONFLICT) and nobody gets anything. It's pure double-think, and by round two the room is bluffing out loud.

**Flow:** TV explainer (10 s): 'Grab one present. Alone: it's yours. Two or more: it rips.' with a demo collision. Then 7 grabs of about 28 s each (about 3.5 min). (1) Layout (4 s): presents slide under the tree with tags (for example 100, 100, 200, 300, 500, 800). Special presents get an icon. (2) Grab (8 s): a jingle sounds and everyone taps a present on their phone. People can change their mind until the bell. The TV shows who has picked (baubles light up) but not what. People shout bluffs: 'I'm taking the 800, don't you dare.' (3) Reveal (12 s): presents resolve from smallest to biggest, and the grabbers' baubles drop onto their present. A lone grabber unwraps it ('fast-forward merge') and the points pop up. A crowd plays tug-of-war, the paper rips and a big MERGE CONFLICT stamp lands. Untouched presents sit there sadly. The biggest present goes last, with a drumroll. (4) Score strip (4 s). Special presents arrive from grab 3 on (mystery box, Quorum sack, Krampus; see the samples), and the last grab is worth double. Scoring: a present grabbed alone pays its tag. A ripped present pays nothing to anyone.

**Phone:** The same presents as on the TV, in the same order, colours and sizes, as big picture buttons that show only the number. Tap one to grab it (your bauble sits on it); tap another to switch. The last choice before the bell counts. Then the screen says 'Look at the TV'. On peek rounds, one or two random players see what's inside a mystery box on their own screen and can bluff about it.

**TV:** A tree with presents in an arc beneath it. During the grab: a countdown ring and a row of baubles lighting up as people pick. Reveal, present by present: baubles rain down. A lone grabber gets an unwrap animation and a chime. A collision wobbles for 2 s, then rips in a burst of paper with a MERGE CONFLICT stamp and a '<<<<<<< HEAD' banner fluttering past. The jackpot comes last. For comedy, the TV adds up the points lost to collisions: '2,400 points lost to merge conflicts'.

**8 to 16 players:** There are about 0.65 presents per player: 5-6 for 8 players and 10-11 for 16, so collisions stay likely and the pile-ups get bigger in a big room (a 5-way rip on the 800 is a highlight). Everyone picks in every grab. Tag values scale so that the points on offer per player stay the same.

**Developer angle:** Collisions are merge conflicts, complete with the '<<<<<<< HEAD' banner. A clean grab is a fast-forward merge, and Krampus is a force push that overwrites the leader. The Quorum sack only pays out with a majority quorum, a joke for anyone who knows Raft. Non-developers just see presents ripping.

**Inclusivity:** Only numbers and pictures, and no speed or dexterity needed. 8 s is generous even after a few drinks. Loud bluffers enjoy the talking, while quiet players play exactly as well on their phone. Grabs are short, so a bad guess is forgotten quickly.

**Risks:** The first grabs feel like luck. Strategy appears once people remember who grabbed what, so briefly show last grab's collisions. Bring in special presents one at a time, or the rules pile up. If the room openly coordinates on equal presents, everyone splits the points: fun once, so the next layout should break it with unequal values. The current choice view sends on the first tap. This round needs a picture grid that can change until the deadline, with the TV keeping the latest answer.

**New phone views:** grid: picture buttons that mirror the TV layout, with a selection that can change until the deadline (the TV keeps the latest answer)

**Sample content:**
- 8 players, warm-up: 100, 100, 200, 200, 300, 500.
- Jackpot: 100, 200, 300, 400 and one 1000. Only 5 presents for 8 players.
- Mystery: two '?' boxes (coal -300, socks 0, 600 or 1000 inside) next to 200, 200 and 300. On a peek round, two random players see one box's contents on their phone.
- Quorum sack: pays each grabber 60 x the number of grabbers, but only if at least half the room grabs it. A lone 800 sits next to it to tempt a defector.
- Krampus box (force push): grab it alone and steal 300 from the current leader. If two or more grab it, each loses 100.
- Twins: five identical 300s for 8 players. The room shouts to split up, and someone always betrays the plan.
- Final grab, double points: 16 players, values from 100 to 2000.

## C09 Snowball siege
*wordless* · about 5 min · energy high · writing none · effort L · sensitive to lag: no

Two teams, two snow forts and two Christmas trees full of glass baubles. Flick your phone screen to throw a snowball across the TV, and knock every bauble off the other team's tree before they clear yours. It's QBasic Gorillas as an 8 v 8 snowball fight.

**Flow:** TV explainer (10 s): 'Flick to throw. Smash their baubles. Save yours.' Teams (5 s): the TV splits the room into Team Pipari (orange, left fort) and Team Frost (blue, right fort). Teams are balanced by size and by score, so the leaders end up on different sides, and phones turn the team colour. Training (20 s): everyone throws at a snowman in the middle to learn the flick. Battle 1 (90 s): free fire with a 1.2 s reload, and hits shatter baubles. The wind changes every 20 s. Santa's sleigh crosses about every 30 s: hit it and a hotfix present lands on your side and restores 3 baubles. A cleared tree shows '503 Service Unavailable'. Otherwise, the team with more baubles left at 90 s wins. Results (10 s): winning team, best arm, longest hit. Battle 2 (90 s): teams reshuffle and forts swap sides. In the last 15 s the snowballs are double size. Final (15 s): awards, including 'friendly fire' for the most snowballs thrown into your own fort. Scoring: +25 per bauble you break, +100 for a sleigh hit, and +300 to each member of the winning team in each battle.

**Phone:** Full screen in your team colour, with a small side view: your elf on the left, the enemy on the right. The view is mirrored for the right-hand team, so throwing forward always means up and to the right. A big snowball sits under your thumb. Swipe to throw: the swipe direction sets the angle and its speed sets the power. The snowball flies off the phone and a reload ring fills for 1.2 s. After each throw, a small arc sent back by the TV shows whether your last snowball landed short or long.

**TV:** A wide side view: two forts, a tree behind each, and every player's elf standing at a different height along their wall with their initial. Snowballs carry the thrower's initial and arc with gravity and wind. When two snowballs hit each other mid-air they burst into powder, which the room will love. Baubles shatter with a glassy crash. Along the top, each team's 'uptime %'. A windsock and drifting snowflakes show the wind. Sleigh fly-bys, a falling hotfix present, and a big 503 when a tree is empty.

**8 to 16 players:** 8 players: 4 v 4 with 12 baubles per tree. 16 players: 8 v 8 with 24 baubles per tree, so a battle still lasts about 90 s. With an odd number of players, the smaller team reloads faster (1.0 s instead of 1.2 s). Everyone throws all the time, so nobody waits.

**Developer angle:** Gorillas.bas nostalgia: artillery by angle and power. The trees are production servers with uptime bars, a cleared tree returns 503, sleigh drops are hotfixes, and each team gets a 'DDoS report' at the end (throws per second, hit rate). Non-developers just see a snowball fight.

**Inclusivity:** One gesture and no reading, playable with a drink in the other hand. Teams mix developers, sales and managers, and the wind and stray snowballs even out skill. Team colours are orange and blue, not red and green: red-green colour blindness is common in a male-heavy developer crowd. Left and right sides give a second cue.

**Risks:** Swipes fight the browser. iOS edge-swipe back, pull-to-refresh and scrolling need touch-action: none, overscroll-behavior: none and a swipe zone away from the screen edges. Finding your own snowball among 16 is hard; the initials, a short trail and the landing arc on the phone help. This is the most work of the five: canvas physics and effects on the TV, plus a streaming input channel, because api.ask takes one answer per player and this round needs many. Message load is fine: at most about 13 throws per second with 16 players. A phone that rejoins mid-battle must get the flick view back.

**New phone views:** flick: a swipe-to-throw pad with a reload ring. It sends angle and power for each throw and shows where the last throw landed, stream input: a channel for many inputs per player during a round, alongside the one-answer api.ask

**Sample content:**
- Training: knock the hat off the snowman in the middle (20 s, everyone).
- Wind: snowflakes drift left and every throw bends. The wind changes every 20 s.
- Santa's sleigh flies over: hit it and a hotfix present restores 3 of your baubles.
- A golden star on top of each tree is worth 5 baubles.
- A reindeer wanders between the forts and eats snowballs.
- Last 15 s of battle 2: snowballs double in size.
- Battle 2: teams reshuffle and forts swap sides.

## C10 Santa's Census
*colleagues* · about 5 min · energy medium · writing none · effort S · sensitive to lag: no

Santa is counting office sins. Everyone confesses anonymously with one tap, then guesses how many of the room did the same. The TV counts the elves up one by one, and the room finds out it is not alone: the senior dev has also nodded along to a word they did not know.

**Flow:** 0:00 Title card (10 s): 'Answer honestly, nobody sees it. Then guess how many of us said YES.'
Then 8 questions of about 30 s each:
1. Ask (15 s, ends early when all are in). The question shows on the TV and on the phone. Phone: YES/NO, then 'How many of the 14 of us said YES?' on a row of elf icons. TV: the question in big type, and the baubles tick as phones answer (who has answered, never what).
2. Count-up (6-8 s): N grey elves on the TV light up one at a time to a drumroll, slowing near the end, and stop at the true count. The room cheers as the count passes their guess.
3. Guesses land (5 s): every player's bauble drops onto a 0..N ruler above the elves. The closest glow, and an exact guess gets 'Bullseye!'. Then one perception-gap line: 'You guessed 4 on average. It was 11.'
After question 8, 'Santa's verdict' (20 s): the three biggest perception gaps as Wrapped-style cards ('We think we are nicer than we are'), then 'Santa's best eyes' (top guesser).
Scoring: exact 150, off by one 100, off by two 50. Your own answer scores nothing, and the wide bands make lying to steer the count pointless.
Total about 5 min.

**Phone:** One screen per question. Top: two big buttons, YES and NO, with 'Nobody will see this' under them. Below: a row of N+1 elf icons (0..N, two lines at 16). Tap an elf to set your guess, and the number shows big. Then Send. After sending: 'Locked in. Watch the count.' The phone stays dark during the count-up so eyes go to the TV, then shows your result ('Off by one: +100').

**TV:** The question card in large type with a small Christmas illustration, plus answer-progress baubles. Reveal: a row of N elf silhouettes light up one by one with a tick sound, slowing down, and the final count lands in huge numerals. Then the guesses rain down as named baubles onto the ruler and the closest turn gold. A two-bar perception gap: 'You thought 4/14. Truth: 11/14.' Finale: three Wrapped-style slides ('13 of 14 of us have pretended to understand a word in a meeting'), then the top guessers.

**8 to 16 players:** 8 players: range 0-8, 8 questions; the bands are relatively wide, so exact guesses matter more. 16 players: range 0-16 with the elf row on two lines; same 8 questions and the same length, because everyone answers in parallel. Odd numbers make no difference. A count of 0 or N shows what everyone answered, so only use questions that are harmless even then.

**Developer angle:** Half the questions are developer confessions everyone in tech recognises: 'works on my machine', 'tested in production', 'pasted code from Stack Overflow or an AI without reading it', 'fixed it by restarting it'. The payoff is a metrics dashboard: predicted vs actual, with the room's error bars. 'Check your phone now: more than 20 tabs open?' turns the room into live telemetry.

**Inclusivity:** The questions are mild and universal. Dev questions are worded so non-devs can answer too ('tested in production? Sending a draft by mistake counts'). The bridge question, 'pretended to understand a technical term in a meeting', gets YES from devs and non-devs alike, and juniors learn that seniors do it too. Individual answers are never shown, only the count. No writing: two taps and short, plain English. A small Finnish subtitle under each question costs nothing and helps.

**Risks:** 1) Anonymity is thin at 8 players: a count of 0 or 8 shows everyone's answer. Keep the pool to things that are harmless even if they come out. Never ask about health, money, relationships, alcohol or performance problems. 2) Tipsy people may confess loudly or quiz their neighbours ('you said yes, didn't you?'). That is fine for mild questions and bad for spicy ones, so vet the pool. 3) A player can fake their own answer to steer the count; the 1- and 2-off bands blunt this. 4) The mechanic is genre-familiar (anonymous poll plus guess the count). Without a polished count-up and perception-gap finale it feels like Mentimeter. 5) Eight questions of the same shape can get samey; keep each reveal under 15 s. 6) Say 'office sins', not 'naughty', to avoid innuendo.

**New phone views:** census: YES/NO buttons plus a tap-an-elf count picker (0..N) on one screen; sends {yes, guess}

**Sample content:**
- Have you ever said 'it works on my machine'?
- Have you ever pretended to understand a technical term in a meeting?
- Have you ever replied-all by accident?
- Check now: do you have more than 20 browser tabs open?
- Have you joined a video call in pyjama bottoms?
- Have you ever tested something in production? (Sending a draft to a customer by mistake counts.)
- Have you googled something your job title says you should already know?
- Have you fixed something by turning it off and on again, and taken the credit?
- Have you eaten the last joulutorttu in the office kitchen and said nothing?
- Have you ever written 'quick question' and then asked a long one?
- Have you muted yourself on a call just to sigh?

## C11 Snowball or Snowflake
*colleagues* · about 4.5 min · energy high · writing none · effort M · sensitive to lag: no

A grid of Christmas pictures and a one-word mode. SNOWBALL: pick what most of the room will pick, because the biggest clump of people wins. SNOWFLAKE: pick what nobody else picks. No talking, just read your colleagues. The TV rolls everyone's picks into snowballs, so you can see exactly who thinks like you.

**Flow:** 0:00 Title (10 s): a white SNOWBALL card ('Pick what the room picks') and an icy blue SNOWFLAKE card ('Pick what nobody picks').
10 rounds of about 22 s each, mixed (6 snowball, 4 snowflake); the last one is AVALANCHE (double points):
1. Pick (10 s, ends early): the TV shows the mode banner, a prompt of at most 8 words and a grid of 9-16 picture tiles. The phones show the same grid. A tap locks the pick.
2. Roll (8 s): every player's bauble flies to their tile. Snowball: baubles on the same tile merge into a snowball that grows with a crunch, and the biggest one rolls to the centre with the names on it. Snowflake: lone baubles turn into sparkling snowflakes ('Unique!'), and crowded tiles melt to a sad trombone.
3. Points pop over the baubles (3 s), then the next round.
Finale (20 s): 'Hive mind', the two players whose picks matched most across the round, and 'Lone wolf', the player with the most unique snowflakes.
Scoring: Snowball = 200 x (others on your tile)/(N - 1), plus 50 if yours is the biggest snowball. Snowflake = 200 if you are alone, 50 each if exactly two picked the tile, 0 otherwise. Avalanche doubles.

**Phone:** The same grid as the TV: big picture tiles with a 1-3 word label, laid out exactly as on the TV so people can point at the screen. The mode colour fills the background. Tap a tile: it shakes, glows and locks. Then 'Locked. Watch the TV.' After the roll: '+120. You were in a 9-elf snowball.'

**TV:** The banner (SNOWBALL in white, SNOWFLAKE in icy blue), the prompt and the grid, with lock-in baubles ticking under it. The reveal animation is the round's payoff. The names on the biggest snowball are the shared moment: 'the entire backend team picked the burning laptop'. A running mini leaderboard sits in a corner.

**8 to 16 players:** The grid follows the room: 9 tiles for 8-10 players, 12 for 11-13 and 16 for 14-16, so snowflake rounds stay winnable. Snowball points are normalised by N, so a room of 8 and a room of 16 score alike. Odd numbers make no difference, and no teams are needed.

**Developer angle:** The grids hide dev in-jokes as pictures: deploy times (Fri 16:59), status codes as gifts (200, 404, 418 I'm a teapot), and the 'elf most like our office' grid (asleep on the keyboard, laptop on fire, stuck in a 4-hour meeting, reading docs nobody wrote). Snowflake mode is a hash-collision game. 'Pick a port number' has the devs colliding on 8080 while the designer who picked 5432 wins.

**Inclusivity:** Pictures come first and labels are tiny, so second-language and tipsy players are on equal terms. Snowball rewards reading people, not knowing facts. Finnish Christmas grids give locals and non-devs an edge, dev grids give devs one, and snowflake rounds punish experts who all think alike. Nobody is singled out except as 'you think like the room'.

**Risks:** 1) Majority matching is genre-familiar (Herd Mentality-style). The picture grid, the snowflake flip and the snowball animation are what make it ours, so they have to look good. 2) An obvious focal point (everyone picks sauna) makes a snowball round flat. Once or twice that is a feature; every round would be a bore, so playtest the grids. 3) It needs about 10 picture sets. Emoji are cheap but look different on phones and the TV; extending the pack's SVG stamps is better. 4) Some rounds feel random. That is fine for a 4-minute palate cleanser, but this is not a deep round. 5) On a fixed 9-tile grid, snowflake rounds at 16 players would be hopeless, so the grid has to scale.

**New phone views:** grid: tap one of 9-16 picture tiles laid out exactly like the TV; one tap locks

**Sample content:**
- SNOWBALL: The best Christmas food? (kinkku, lanttulaatikko, porkkanalaatikko, rosolli, graavilohi, riisipuuro, joulutorttu, piparkakku, Fazer Sininen)
- SNOWFLAKE: Pick a number from 1 to 12.
- SNOWBALL: When do we deploy before the holidays? (Mon 9:00, Wed 10:00, Thu 14:00, Fri 16:59, Dec 23 23:59, Dec 24 at noon during the Christmas Peace, January, never, already did)
- SNOWFLAKE: Pick a reindeer. (Petteri Punakuono, Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, Blitzen)
- SNOWBALL: Which elf is most like our office? (asleep on keyboard, five coffees, laptop on fire, 4-hour meeting, in the sauna, reading docs, hiding from email, wrapping gifts, on skis)
- SNOWFLAKE: Pick a port number. (22, 80, 443, 3000, 5432, 6379, 8080, 1337, 25565)
- SNOWBALL: The gift everyone secretly wants. (noise-cancelling headphones, extra day off, socks, rubber duck, second monitor, sauna voucher, coffee beans, plant, just sleep)
- SNOWBALL: Christmas Eve, 3 pm. Where are you? (sauna, kitchen, sofa, skiing, gaming, airport, on-call laptop, bed, church)
- SNOWFLAKE: Pick a door on the advent calendar. (1-16)
- AVALANCHE: The picture that sums up our year. (fire, rocket, rubber duck, coffee, bug, party, snail, sweaty smile, Christmas tree)

## C12 The Tonttu Report
*colleagues* · about 5.5 min · energy calm · writing none · effort S · sensitive to lag: no

In Finland the tontut, Santa's elves, peek through windows all December to see who has been nice. Tonight every player is a secret tonttu who has been watching one colleague. Each files a nice-list report, picked from a hand of cards. The TV opens the envelopes one by one, and everyone guesses which tonttu wrote each one.

**Flow:** 0:00 Title (10 s): 'You've been a secret tonttu all year. Tell Santa one nice thing about your colleague. Then guess the other tontut.'
0:10 File the report (45 s). The phone says 'You watched: AINO'. Assignment is one random cycle, so everyone gives and gets exactly one report; at 8 players it is two cycles, two each. Pick 1 of 6 report cards dealt from a curated pool (3 about work, 3 about tonight), then a seal (rubber duck, coffee, star, reindeer, bug, gingerbread). The seal is a small clue.
1:00 Envelopes (about 14 s each; 16 envelopes at either 8 or 16 players):
- TV: an envelope opens on a git-log style card: 'tonttu-report: AINO / Explains tech so even I get it. / Sealed with: coffee / Signed-off-by: ???'
- Phones (8 s): everyone picks the tonttu from 4 names (the real one plus 3 random others; 3 names at 8 players). Aino guesses too. The tonttu's own phone says: 'This one is yours. Poker face.'
- Reveal (5 s): the tonttu's bauble pops out of the envelope wearing a red tonttu hat, and the guesses show as tiny baubles on the names.
5:00 Finale (15 s): the whole nice list scrolls like film credits, with 'Best detective' and 'Most mysterious tonttu' (fooled the most).
Scoring: a right guess gets 100. If the recipient guesses right, they get 200 and their tonttu gets +100 ('you were seen'). Most mysterious tonttu gets +200 at the end.

**Phone:** Filing: 'You watched AINO' with her bauble, 6 report cards as big buttons (the existing choice view), then a row of 6 seal stamps. Guessing: 4 name buttons with baubles. If the report is yours: 'It's yours. Poker face.' If it is about you: 'This one is about you. Who wrote it?' with the same names.

**TV:** A wax-sealed envelope for each report. It opens with a paper sound, the card slides out in commit typography, and the recipient's bauble glows. Countdown, then the tonttu reveal in the hat and the room's guesses. It ends with a scrolling 'Nice list 2026' of every report and name, which also makes a good screenshot for the company Slack.

**8 to 16 players:** 16 players: one report each, 16 envelopes at about 14 s, about 4 min. 8 players: everyone watches two colleagues, 16 envelopes, the same length, with 3-name shortlists. 12 players: 12 envelopes. Odd numbers are fine because the assignment is a cycle.

**Developer angle:** The cards include the praise devs secretly crave ('Writes the kindest code review comments', 'Writes docs people actually read', 'Deletes more code than they add'), and every envelope is a commit with 'Signed-off-by: ???'. Non-devs get to tell a developer 'Explains tech so even I get it', which may be the nicest thing a dev hears all year.

**Inclusivity:** Everyone gives and gets the same number of reports, so it cannot turn into a popularity contest. No writing: the cards are short, plain English, and every hand has 'tonight' cards ('Best festive spirit in the room tonight') for a colleague you barely know, so partners and new hires are covered. No compliments about looks and nothing about private life. It works as a calm cool-down between louder rounds.

**Risks:** 1) Finnish reserve: public praise can feel cringe. The guessing game and the jokey cards ('Would survive a Finnish winter in a tent') keep it light, but this is the softest round, so play it mid-pack, not last. 2) You may draw someone you hardly know; every hand includes universal cards. 3) A free-text 'write your own' option is tempting, but tipsy free text about a named colleague in front of their manager is the one real HR risk in this list. Leave it out, or give the host a skip button. 4) Without clues, guessing is close to random; the seal and the 3-4 name shortlist keep it above chance. 5) 16 envelopes is about the limit before it drags; keep each reveal snappy. 6) A manager praised by a junior may draw sucking-up jokes; harmless.

**New phone views:** none required: the choice view covers the cards, the seals and the guesses (a choice view with icons would be nicer for the seals)

**Sample content:**
- Explains tech so even I get it.
- Writes the kindest code review comments.
- Stays calm when production is on fire.
- Asks the question everyone else was afraid to ask.
- Would be my first call if the servers caught fire on Christmas Eve.
- Makes new people feel welcome.
- Turns chaos into a plan.
- Fixes things nobody noticed were broken.
- Writes docs people actually read.
- Would survive a Finnish winter in a tent.
- Brings snacks. Santa sees this.
- Best festive spirit in the room tonight.
- Has the best laugh in the office. We hear it from the other floor.

## C13 Light Up the Tree
*colleagues* · about 6.5 min · energy high · writing none · effort L · sensitive to lag: no

The bold one: a round that gets everyone off the sofa. Each phone gets a 'Find someone who...' card ('has swum in an ice hole', 'can name all nine reindeer', 'has broken production'). Go and ask people, in person. Every find draws a light strand between two baubles on the TV until the office Christmas tree is fully lit. The generator makes every person somebody's missing square, so the quiet ones get sought out too.

**Flow:** 0:00 Title (10 s): 'Answer 12 quick facts. Then go and find people. Every find lights the tree.'
0:10 Facts sprint (45 s): 12 yes/no facts about yourself, each with a skip ('never use this one'). The screen says 'Others will find these out'.
0:55 Deal (instant): each phone gets a card of 6 squares (up to 10 players) or 8 plus a free star in the middle (11-16). Every square is true for 1-3 other players. The generator prefers rare facts and balances the cards so every player is the answer to about the same number of squares in the room.
1:00 Mingle (4 min): tap a square and pick a colleague's name. The TV checks it against their facts. Right: both phones sparkle and buzz, both score, and a light strand appears on the TV. Wrong: the square snows in for 20 s. You can use each person for one square only, so you must talk to 6-8 different people. A line gets +200 and a jingle on the TV ('Aino has a line!'), a full card +400. 30 s warning on the TV.
5:00 Lights on (45 s): the web of strands animates into a lit tree with a star on top. Three rare-fact reveals, only from facts nobody skipped ('Only one of us has milked a reindeer: Jussi!'). Awards: 'Best detective' (most finds) and 'Star of the tree' (found the most times).
Scoring: each find gives +50 to the finder and +50 to the person found (being findable pays); a line +200, a full card +400.

**Phone:** Facts sprint: the same queue view as Christmas Twins, with YES, NO and skip. Card: a 2x3 or 3x3 grid of short fact squares with icons. Tapping a square opens a name list (baubles, alphabetical, people already used greyed out). A found square shows the colleague's bauble. Being found shows a toast with a twinkle and a vibration, without interrupting your own picking: 'Mikko found you: ice-hole swimmer! +50'. Header: line progress and time left.

**TV:** Every player's bauble sits on a big Christmas tree outline. Each find draws a twinkling light strand between two baubles in the finder's colour, and the tree brightens as strands add up. A ticker at the bottom ('Laura found someone who can ski backwards') and fanfares for lines and full cards. Finale: the tree lights fully, the star goes on, then the three rare-fact cards and the awards.

**8 to 16 players:** 8 players: a 2x3 card (6 squares, 7 other people) with rows as lines; a 3-minute mingle is enough. 16 players: 3x3 with a free centre (8 squares) and 4 minutes. With about 110 strands the tree looks spectacular. Balancing matters most at 16: without it, the loud people by the bar would be found ten times and the person in the corner never.

**Developer angle:** The facts mix life and dev lore: 'has broken production', 'uses Vim and can exit it', 'has more than 50 browser tabs open right now', 'owns a mechanical keyboard'. Dealing the cards is a constraint-satisfaction problem the devs will appreciate (show 'solved in 3 ms' on the TV), and the finale is a literal graph of how the office is connected.

**Inclusivity:** Most facts are about life, not work: Lapland, sauna, ice swimming, skiing, instruments, ugly sweaters. Non-devs are as findable as devs. Skip means nobody has to share anything, and the facts are trivia, never family, health, origin or religion. Balanced cards make everyone a target, so new hires, partners and shy colleagues get approached by name. The one-square-per-person rule mixes teams and levels. People talk in Finnish or English, whichever they like.

**Risks:** 1) It is a mingle, and some people hate mingling. Give it a hard time limit and play it in the second half, when people are warmed up. 2) Shouting 'WHO HAS BEEN TO LAPLAND' across the room still counts as people talking, and the one-square-per-person rule keeps it social. 3) It needs room to move; if people are stuck at dinner tables, switch to an 'only your table' mode with smaller cards. 4) The TV is ambient while people mingle. The shared moments are the line fanfares and the lights-on finale, so those must be loud. 5) Late joiners have no facts; let them join as finders only. 6) It is the most complex of the five to build (generator, card view, sparkles, graph animation); test the generator with many skips and with small rooms. 7) People hold a phone and a drink in one hand, so tap targets must be big.

**New phone views:** sprint: the same yes/no/skip queue as Christmas Twins, bingo: a 2x3 or 3x3 card of fact squares; tap a square to open a name picker; live updates pushed from the TV, toast: a short celebration overlay with navigator.vibrate when you are found, which does not interrupt the current view

**Sample content:**
- Find someone who has swum in an ice hole (avanto).
- Find someone who can name all nine reindeer.
- Find someone who has broken production (or sent the wrong email to everyone).
- Find someone who has been to Lapland.
- Find someone who owns an ugly Christmas sweater.
- Find someone who has more than 50 browser tabs open right now.
- Find someone who plays an instrument.
- Find someone who has worked in a cafe or a restaurant.
- Find someone who knows all the words to 'Tonttujen jouluyo'.
- Find someone who has worked on Christmas Eve.
- Find someone who has met Joulupukki in person (or been him).
- Find someone who uses Vim and can exit it.

## C14 SantaGPT
*devculture* · about 4.5 min · energy medium · writing light · effort M · sensitive to lag: no

The room is a large language model. SantaGPT writes a Christmas text one word at a time: every phone sends a next word, the TV shows the candidates as token probabilities, and a weighted wheel picks one. You score when your word is picked, so the safe play is to be predictable, while the room wants chaos. After a dozen words, the TV reads the result aloud in a robot voice.

**Flow:** 0:00-0:15 The TV shows a chat window: 'You are SantaGPT. Send the next word. Popular words are more likely, but anything can happen.'
Two responses per round, each 8-10 words, from openings like 'Commit message, Christmas Eve, 23:59:' or 'Incident report: At 18:00 the sleigh'.
Each word takes about 10 s:
1) Predict (7 s): phones show the text so far and ask for one word. Each phone also offers three quick-pick chips for anyone who does not want to type.
2) Sample (3 s): the TV shows the candidates as a bar chart with percentages ('reindeer 31%, crashed 19%, kinkku 6%...'). A highlight runs across the bars and lands, and the word types itself into the chat. If a word with a single vote wins, the TV stamps it 'HALLUCINATION'.
The temperature gauge rises with each word (0.7 -> 1.8) and flattens the odds, so the text gets wilder towards the end.
End of each response (~25 s): the TV reads the text aloud with speech synthesis in a slow robot voice, lighting each word in the colour of whoever proposed it. Phones ask 'Rate this response: thumbs up / thumbs down' ('Thank you, your feedback trains SantaGPT').
About 4.5 minutes for two responses.
Scoring: everyone who sent the picked word gets +100. A single-vote word that wins gets +150 (the hallucination bonus). If most rate a response thumbs up, everyone who contributed a word to it gets +50.

**Phone:** The last 8 words of the text with a blinking cursor; one input field (one word, 16 letters at most, spaces removed; '.' and '!' count as words); three quick-pick chips, different on every phone, drawn from a Christmas/dev word deck (plus '.' near the end); and Send. After sending: 'Your token: reindeer'. At the end of each response: thumbs up / thumbs down buttons.

**TV:** A chat window branded SantaGPT, with a temperature gauge and 'thinking...' dots, the probability bars and the spinning pick, HALLUCINATION stamps, and the read-aloud finale with coloured words and a credits line ('Training data: Anna, Mikko, ...'). The finale is the big shared moment; the bar charts give a small laugh every 10 seconds.

**8 to 16 players:** 8 players give 3-8 candidates per word; 16 give more, and the TV shows the top 8 bars plus 'other'. Because weights follow vote counts, bigger rooms converge more, so the temperature rises a little faster with more players. If fewer than 3 different words arrive, the TV adds low-weight 'pretrained' words so there is always something to pick.

**Developer angle:** One api.ask per word, using the text view (max 16) with a new 'chips' option for quick picks; receive() cuts the answer down to one word. The sampling runs on the TV: weight = count^(1/T). Speech uses speechSynthesis on the TV with an English voice, rate 0.9 and pitch 0.5, and its boundary events to light up each word as it is read. Chrome will not speak without a user gesture on the TV page, so add a 'click to enable sound' step in the lobby. A blocklist (English and Finnish swear words, player names) and a host 'filter' button keep it office-safe. Test players pick from the chip deck.

**Inclusivity:** One word at a time is the lightest writing possible, and the chips mean nobody has to type or spell in English. Non-developers know ChatGPT; developers get the jokes about tokens, temperature and hallucinations. Finnish words are welcome: they become hallucinations, and the robot voice pronounces them badly, which is funny.

**Risks:** Twenty similar steps can feel repetitive, so keep responses short, vary the openings, and keep each step under 10 s. The result can be word salad; the bar charts and the reading make that funny, and giving 3-4 opening words keeps the grammar alive. Rude single words: the blocklist and the weighting make them rare, and the host can skip. Speech voices differ between browsers, so test on the TV computer before the party. During input people look at their phones rather than the TV; the bar reveal pulls their eyes back.

**New phone views:** word (one-word input with quick-pick chips), thumbs (thumbs up/down, can reuse the choice view)

**Sample content:**
- Commit message, Christmas Eve, 23:59: 'Fix ...'
- Incident report: At 18:00 the sleigh ...
- Dear customer, due to Christmas, our support team ...
- Release notes, Santa 2.0: Rudolph now ...
- Stand-up: Yesterday I ...
- A haiku about legacy code: ...
- Chip deck: reindeer, production, glogi, rollback, kinkku, sauna, YAML, accidentally, deleted, forever, Jira, intern, chimney, again, blame, cookies, Teams, on-call

## C15 git blame
*devculture* · about 5 min · energy medium · writing none · effort S · sensitive to lag: no

Santa's naughty list is made with git blame. Everyone privately types a few true numbers from their own phone: unread emails, open browser tabs, photos in the camera roll, battery percent. Then the TV shows the numbers one at a time as anonymous commits ('+31,442 photos: no retention policy'), and the room guesses whose each one is. The payoff is the reveal, 'Author: Mikko', and the most extreme numbers come last.

**Flow:** 0:00-0:10 TV: 'Check your phone. Type the numbers. Then guess who is who.'
0:10-1:10 Commit (60 s): every phone shows the same four questions (picked from a pool), each with a number field and a 'rather not say' toggle, and one Send button.
1:10-4:40 Blame: 8 reveals for 8 players, 10 for 16, about 20 s each.
1) The TV shows a commit card: a hash, 'Author: ???', and a green diff line '+ 23,481 unread emails' with a joke commit message ('chore: will read in 2027').
2) Guess (12 s): phones show a grid of everyone's names. The author's phone shows the same grid with a small 'It's yours. Act natural. Tap anyone.', so neighbours can't tell from their screen.
3) Reveal (6 s): bars of the votes per name, then 'git blame -> Author: Mikko' with Mikko's bauble huge, and the room shouts.
The TV chooses the most interesting numbers (the highest and lowest answer to each question, and nobody twice if it can avoid it) and builds up to the most extreme one.
4:40-5:10 Blame report, a short awards screen: 'Inbox infinity', 'Tab hoarder: memory leak detected', 'Lives on 3% battery: no backups', 'Inbox zero: suspicious, possibly a bot'.
Scoring: +100 per correct guess. The author gets +25 per wrong guess (at most +200), so being hard to guess pays.

**Phone:** 1) Number form: four questions, each with an icon, a numeric keypad and a 'rather not say' toggle, and Send. 2) Guess grid: every player's name with their bauble colour in two columns (15 names fit on one screen); tap one. The author sees the same grid. 3) After the reveal: '+100, you know your colleagues' or 'Nope'.

**TV:** A git-style screen: a commit hash, 'Author: ???', a big green diff line with the number, and a joke commit message. Vote dots land on the bars with names hidden until the reveal, then the blame animation. The final blame report is a short awards ceremony.

**8 to 16 players:** There are min(N, 10) reveals, so 8 and 16 players both take about 3.5 minutes for the blame part. With 16, not everyone gets revealed, so the TV picks the extremes and reveals each person at most once. A grid of 15 names still fits on a phone in two columns. Guests who know nobody guess badly, but they score as hard-to-guess authors.

**Developer angle:** Two small new views: 'numbers' (a short form of numeric fields with skip toggles, sent as one answer object) and 'names' (a grid of player buttons; the choice view would work, but a grid is nicer for 15 names). Choosing the facts and the joke lines happens in games.js. Save the form draft in localStorage: iOS may drop the socket while people switch apps to check their numbers. The TV already resends the current view when a phone reconnects. Test players answer random plausible numbers.

**Inclusivity:** Needs no developer knowledge and no English writing: it is about the people in the room. The git framing (commit, diff, blame, memory leak, retention policy) is flavour that non-developers can decode as 'who did it?'. Every question has 'rather not say'. Answers are numbers only, with no free text, so nobody can be roasted in writing.

**Risks:** Privacy and status: choose harmless questions (photos, tabs, alarms, battery, steps) and skip screen time, alcohol and anything money-related. Both a manager and a junior in the same room must be fine with every question. People who switch apps to check a number may lose the page on iOS, so allow 60 s and tell them to check before typing. Liars break the guessing, but the TV can flag 'suspicious numbers'. Each reveal must stay around 20 s, or 10 reveals drag.

**New phone views:** numbers (numeric form with skip toggles), names (grid of player names)

**Sample content:**
- How many unread emails do you have? (commit: 'chore: will read in 2027')
- How many tabs are open in your phone's browser? (commit: 'memory leak detected')
- How many photos are in your camera roll? (commit: 'no retention policy')
- What is your battery percent right now? (commit: 'running in production without backups')
- How many alarms are set on your phone? (commit: 'added retry logic')
- How many steps today? (commit: 'feat: walked to the coffee machine')
- How many Christmas songs have you heard today? (commit: 'Last Christmas: 14 retries')
- Award: 'Inbox zero: suspicious, possibly a bot'

## C16 Heave-Ho Holy Wars
*teams* · about 5 min · energy high · writing none · effort M · sensitive to lag: yes

A tug-of-war over an avanto (an ice-swimming hole), where every question re-forms the teams: tabs or spaces, lanttulaatikko or porkkanalaatikko, Korvatunturi or the North Pole. Each side pulls by tapping HEAVE on a shared beat, and only the share of each side that hits the beat counts. A small side that keeps in sync beats a big sloppy one (Brooks's law, live). The room ends up chanting HEAVE! HO! and the losers' elves splash into the ice.

**Flow:** About 5 min.
0:00-0:25 Intro. The TV explainer says: 'Pick a side. Tap HEAVE on the beat, together. In sync beats bigger. Losers go swimming.' Phones play 4 practice beats. Each hit sparkles on that player's elf on the TV, which proves everyone is connected and the clock sync works.
Then 5 pulls of about 45 s each:
- Pick (10 s): the holy war appears with two labels and icons. Anyone still undecided at 0 is drafted to the smaller side.
- Split (4 s): named elves run to their ends of the rope. The TV shows the count ('11 vs 5') and each phone turns its side's colour.
- Count-in (3 s): 3-2-1 on the TV and the phones.
- Pull (16 beats, about 15 s, tempo rising from 66 to 84 bpm): tap on the beat. After every beat the rope moves toward the side with the higher sync, meaning the share of its players who hit that beat. Three strong beats in a row trigger a combo surge, which breaks stalemates. From beat 9, each phone can switch sides once (the traitor button), and the TV announces 'Mikko defected to TABS'.
- Result (8 s): the losers are decided when the knot crosses the line, or by the rope's position when time runs out. Their elves slide into the avanto. A verdict appears ('Spaces win. Tabs are deprecated.') along with the most in-sync elf on each side.
Finale (60 s): 'Everyone vs the Grinch', 20 beats, with the whole room on one rope. The Grinch's strength is the room's average sync so far plus 5%, so the contest is always close. If the room wins, he falls in and climbs out with a heart three sizes bigger. If it loses, he runs off with the joulukinkku. The host's phone has Next and Skip the whole time.
Scoring: each player on the winning side gets +100. If the smaller side wins, its players get +50 more. The most in-sync elf on each side gets +25. A traitor who ends on the winning side gets +50 instead of +100. Winning the finale gives everyone +100. All points go to the pack's individual scoreboard.

**Phone:** Pick: two full-width buttons in the side colours, with labels of 2-3 words. Pull: the whole screen turns your side's colour, with one huge HEAVE target and a ring that closes on each beat, like a rhythm game. A tap anywhere counts. The phone judges each tap against its own synced clock: PERFECT within 80 ms, GOOD within 160 ms, SLIP otherwise. Mashing only produces slips. A small arrow shows which way the rope is moving. Android phones also vibrate on the beat. From beat 9 a small 'Switch to TABS (once)' button appears. Result: 'Splash!' or '+100', plus your hit rate.

**TV:** A wide winter scene: a rope across an avanto cut into the ice, with the players' elves (their baubles and names) lined up at both ends and the two side labels in huge type. 'HEAVE… HO…' flashes on alternate beats so the room chants along. A sync bar for each side fills on every beat, the rope jerks, and combos throw sparks. Traitors visibly sprint across the ice. Payoff: the losing elves slide in one by one with splashes and steam while a sauna sign lights up, then the verdict lands as a deprecation notice. The split count stays on screen afterwards, because people love seeing who picked lanttulaatikko. In the finale the Grinch stands alone at one end and everyone else at the other, followed by a short cut-scene.

**8 to 16 players:** Opinion forms the teams on every pull, so sizes vary (with 8 players maybe 6 v 2, with 16 maybe 11 v 5). Pull strength is sync per person, not headcount, so any split is fair, and a lopsided one becomes an underdog story ('all three tea drinkers in Finland'). If 90% or more pick the same side, the TV announces 'Consensus! No holy war today' and splits the room at random into 'dark roast' and 'light roast'. At 8 players a 7 v 1 split makes a lone-wolf moment. That is fine because the stakes are low and the lone wolf gets a badge. At 16 the chanting is deafening, which is the point. A pull takes the same time at any size.

**Developer angle:** The content is developer holy wars: tabs or spaces, dark mode, deploying on Friday, 'Rudolph's red nose: bug or feature?'. Brooks's law is the core rule: adding elves doesn't make a side pull harder. Verdicts are written as deprecation notices, and the soundcheck screen shows off the clock skew ('16 nodes in sync, max skew 21 ms').

**Inclusivity:** There is no writing, and nothing to read beyond two short labels. About half the questions are debates about Finnish Christmas food and traditions, where designers, PMs, sales people and partners know as much as anyone. Every question reshuffles the teams, so managers, juniors and guests keep mixing. Strength is measured per person, so holding a minority opinion is never a handicap. It works sitting down, one-handed with a drink, and the timing windows are generous. Left/right position and labels tell the sides apart as well as colour. Topics stay harmless: no politics, religion or salaries.

**Risks:** This needs clock sync between the phones and the TV: NTP-style ping/pong, keeping the lowest-RTT samples, and re-syncing between pulls. It also needs a small live message channel, because today's api.ask allows one answer per view. The TV would push the beat schedule and phones would send {beat, quality}. Taps are judged on the phone, so 50-300 ms of jitter only delays the rope animation by about half a second and doesn't affect fairness. A badly synced phone still judges consistently against its own flash. Evenly matched sides can stall. The combos and the tempo ramp should fix that, but it needs playtesting. The traitor button may be one rule too many, and it is easy to cut. Five identical pulls can feel samey, so keep it to 4-5 and vary the tempo. Lone dissenters get a spotlight. iOS Safari can't vibrate. Tug-of-war is a party-game staple; the twist here is teams formed by opinion and pulling by sync instead of mashing. Test bots should hit about 85% of beats with some random timing error.

**New phone views:** beat: a full-screen tap target judged on the phone against a synced clock, with a closing ring, optional vibration and a one-time switch-sides button, split: two giant side buttons, then a full-screen team colour, infrastructure: clock-sync ping/pong plus a live TV-phone message channel, shared with any real-time round

**Sample content:**
- Tabs vs Spaces
- Lanttulaatikko vs Porkkanalaatikko
- Santa lives in: Korvatunturi vs the North Pole
- Real tree vs Plastic tree
- Dark mode vs Light mode
- Deploy on Friday: Brave vs Never
- Rudolph's red nose: Bug vs Feature
- Die Hard is a Christmas movie: Yes vs No
- Coffee vs Tea (Finland edition: expect 14 v 2)
- Presents: Christmas Eve vs Christmas morning
- Glögi: raisins and almonds vs plain
- Finale: Everyone vs the Grinch

## C17 It Works On My Machine
*teams* · about 6.5 min · energy medium · writing none · effort M · sensitive to lag: no

Each team builds the track that carries a present from Santa's workshop down a chimney. Every player builds only their own piece of it, on their own phone, and never sees anyone else's. The team has to agree out loud where the present enters and leaves each piece: TOP, MIDDLE or BOTTOM. Each player presses Test ('works on my machine!'), and then the TV runs the integration test in front of the whole room.

**Flow:** About 6.5 min, 3 builds.
0:00-0:30 Intro. A TV explainer with a 3-panel animation: 'Each of you builds one piece of the gift's path. Shout where it comes in and goes out: TOP, MIDDLE, BOTTOM. Then we test it on the big screen.' The TV forms 2-4 balanced teams (Tonttu, Poro, Piparkakku, Lumiukko, each with a colour). Each phone shows something like 'Piece 2 of 4: the gift comes from MIKKO → you → goes to LIISA'.
Build 1 'Hello, World' (60 s): no obstacles. The workshop always outputs MIDDLE and the chimney only accepts TOP. This is the tutorial; teams discover 'everyone keep it straight, the last one goes up'.
Integration 1 (about 10 s per team): each team's black boxes open and the present rolls through. Each handoff plays in slow motion and gets either a tick stamp or a failure caption. On success the present drops down the chimney and a child shouts 'KIITOS!'.
Build 2 'Firewalls' (75 s): every piece gets 1-2 fixed Grinch obstacles (a firewall block, an ice hole) that make some ports impossible, and only that piece's owner knows which. The team shouts its way to a chain that works for everyone ('I can't take MIDDLE!' 'Then I'll give you BOTTOM!'). Then Integration 2.
Build 3 'Breaking change' (75 s): as Build 2, but with 30 s left the Grinch adds a wall to one random piece per team. That phone shakes, the TV flashes 'BREAKING CHANGE in Liisa's piece', and the team has to renegotiate fast. Integration 3 is the 'release to production' and scores double.
Results (30 s): the scoreboard, a 'Cleanest API' award (fewest failed handoffs), and 'Works on my machine of the night' (the funniest failure, replayed).
Scoring: +10 for each handoff passed, from workshop-to-piece-1 through last-piece-to-chimney, and +30 for a delivered present. Build 3 counts double. Every team member gets the team's points.

**Phone:** A header in the team colour: 'from Mikko → you → to Liisa'. Below it, your piece as a 3×3 grid of big tiles. Tapping a tile cycles it through straight, ramp up and ramp down. Grinch walls and holes are fixed tiles. On the left edge, three buttons choose where the test gift comes in: TOP, MIDDLE or BOTTOM. TEST plays a 2-second local animation of the gift through your tiles. The banner then says 'Works on my machine: in MIDDLE → out TOP', or 'Stuck' or 'Fell in'. A big handoff card shows your current IN → OUT in huge letters to read out or hold up. When time runs out, the phone sends its tiles and tested port as one answer, which fits the existing ask model. If you do nothing, every tile stays straight and the gift passes through you at the same height.

**TV:** During builds, each team's chain is a row of closed black boxes ('closed source') with the players' names. Each box has a status light that turns green after a passing local test. The workshop sits on the left, the chimney on the right, with a timer, and the room can see which teams are 'done'. During integration the boxes open in the team colour and a bouncing present rolls through, with the camera zooming in on each handoff. Failures are slapstick: the present plops into an ice hole, bonks a firewall or flies off the screen. A speech bubble rises from the box before the failure saying 'But it works on my machine!', with an error line underneath ('404: chimney not found'). On success there are fireworks in the team colour and the present drops down the chimney. The scoreboard counts handoffs passed.

**8 to 16 players:** Chain length equals team size: 8 = 2×4, 9 = 3×3, 10 = 2×5, 12 = 3×4, 16 = 4×4, and odd counts mix teams of 3 and 4. Levels are hand-written for chains of 3, 4 and 5 with the same number of constraints per handoff. Scoring is per handoff, so chains of different lengths compare fairly. Integration runs one team at a time, about 10 s each: 4 teams give about 45 s of reveal, and 2 teams can run slower for more drama. Each team talks only among itself, so the build phase keeps everyone busy at any size.

**Developer angle:** The round acts out the 'unit tests pass, integration fails' meme. Your phone is literally 'my machine' and ports are API contracts. Build 3 is a breaking change in a dependency, pieces stay closed source until release, the error captions sound real, and there is a Cleanest API award. Developers will argue about interface design within seconds. Non-developers see a marble run and a relay baton handoff.

**Inclusivity:** There is no writing. The only words needed are TOP, MIDDLE and BOTTOM, which also come with arrows and 1/2/3 for non-native speakers and anyone tipsy. The only skill is tapping one of 9 big tiles. A quiet or distracted teammate defaults to straight-through, so the team can plan around them instead of failing. Failures are framed as handoffs ('between Mikko and Liisa'), so the blame is shared and silly. Every player is a link the chain needs, which pulls guests and juniors into the conversation. It works sitting down.

**Risks:** Build 1 can feel trivial and Build 3 too hard, so the levels need playtesting and hand-authored constraint sets that are guaranteed solvable. What a ramp does ('the gift climbs one row as it crosses') needs a 3-second animated hint. Four teams shouting TOP and BOTTOM in one room will mishear each other. That is half the fun, but teams should huddle in different corners. The reveal is sequential, so pacing must be snappy. Teams that finish early have to wait; let them keep testing other ports. The pieces must stay black boxes on the TV during builds, or nobody needs to talk. The green status lights need an optional 'progress' message. Each player has their own colour today, so teams also need a team ring or banner. Test bots should pick a random valid route, sometimes mismatched for comedy.

**New phone views:** tile grid: 3×3 tap-to-rotate tiles, test-port buttons and a local animated TEST, sent as one answer when time runs out, handoff card: a huge IN → OUT read-out

**Sample content:**
- Build 1 'Hello, World': no obstacles; the workshop outputs MIDDLE and the chimney accepts only TOP
- Build 2 'Firewalls': piece 2 has a Grinch firewall on its middle-left tile (can't take MIDDLE), and piece 3 has an ice hole at bottom-right (can't give BOTTOM)
- Build 3 'Breaking change': with 30 s left, one random piece per team gets a new wall
- Legacy tile: a locked ramp labelled 'legacy, do not touch' that forces part of the route
- Failure captions: 'But it works on my machine!', '404: chimney not found', 'Undefined is not a reindeer', 'Present fell in the avanto. Have you tried turning it off and on again?'
- Success caption: 'Deployed to production on Christmas Eve. Brave.'
- Awards: Cleanest API, and Works on my machine of the night

## C18 Elf Sprint: Commit & Deliver
*teams* · about 6 min · energy high · writing none · effort L · sensitive to lag: no

Each team is a gift-factory pipeline (BUILD → WRAP → QA → DELIVER) with one elf per station, and every gift physically travels from phone to phone. Before each 45-second sprint the team commits to a number of gifts. Deliver at least that many and you score double. Fall short and you score only what shipped. The TV shows conveyor belts, wobbling piles of work in progress in front of the bottleneck, live burn-up charts, and the Grinch's broken toys slipping into production.

**Flow:** About 6 min: 3 sprints of about 85 s each.
0:00-0:30 Intro. The TV explains: 'Promise how many gifts your team will deliver. Each of you does one step. Deliver what you promised: double points.' Teams of 3-5 get colours, and each phone shows its station with a 3-second practice loop.
Planning (15 s): phones show planning-poker cards (3, 5, 8, 13, 20, 40, coffee). The team's promise is the middle card. The TV reveals every team's promise with a drumroll ('Team Poro commits to 40?!') and draws it as a dashed target line.
Sprint (45 s): gifts flow left to right. Finishing your task pushes the gift into the next phone's inbox; the TV holds the queues. If your inbox is empty, you show as Blocked and get a SWARM button. It pulls a gift from the longest queue, so you do that station's task and help the bottleneck. The Grinch slips in broken toys for QA to bin. A broken toy that reaches a chimney sets off a PRODUCTION INCIDENT siren.
Review (15 s): 'Promised 13, delivered 15: LGTM ×2 = 26' or 'Promised 40, delivered 22: 22', plus quick awards (Swarm hero, Bugs caught).
Sprint 2: teams re-estimate (velocity!) during a Christmas Eve rush, with faster gifts and more Grinch defects.
Before Sprint 3: REORG! Everyone moves one station to the right, and the leading team must lend one elf to the last team ('moved to a more important project'). This is the comeback mechanic.
Final (30 s): a velocity chart over the 3 sprints, the winner, and Most accurate estimators.
Scoring: if delivered ≥ promise, score 2 × promise (extra gifts earn nothing: scope creep). Otherwise score what was delivered. +1 for each Grinch toy binned, −3 for each incident, then ×10 to fit the pack's point scale. Every team member gets the team's points.

**Phone:** Planning: a fan of big poker cards. Sprint: one icon-only micro-task of about 2 s, repeated:
• BUILD: tap the three toy parts in the order shown (wheels, body, chimney).
• WRAP: swipe across the box three times, then tap the bow.
• QA: one look at the toy, then a giant SHIP (tick) or BIN (bug) button.
• DELIVER: drag the gift onto the house whose roof matches the tag colour (3 houses).
A strip at the top shows the team colour, your inbox ('3 waiting') and the team's tally against its promise. When you're blocked, it says 'Waiting for WRAP… SWARM: help WRAP (5 waiting)'. At review you see your team's result card. Gifts live in the TV's queues, so a phone that disconnects just becomes a 'sick elf' whose station the others swarm.

**TV:** One horizontal pipeline per team, up to 4 rows. Each row shows station boxes with the players' baubles and names, gifts gliding along belts, and boxes visibly piling up in front of slow stations. The WIP pile grows comically tall and wobbles. At the right end, chimneys puff and ding for every delivery, and a mini burn-up chart climbs toward the dashed promise line. An incident cuts to a living room where a three-eyed rubber duck pops out of a present, followed by a siren. Review cards get stamped 'LGTM ×2' or 'See you in the retro'. In the reorg animation a manager reindeer carries an elf across to another team. The final screen is a velocity chart per team.

**8 to 16 players:** There are as many stations as team members. With 3: BUILD, WRAP and DELIVER, with QA folded into DELIVER as a ship-or-bin choice before dragging. With 4: all four. With 5: two WRAP elves (horizontal scaling). 8 = 2×4, 9 = 3×3, 10 = 2×5, 12 = 3×4, 16 = 4×4. The backlog never runs out and every queue starts with 2 gifts, so nobody waits at the start, and SWARM means blocked players always have work. Each team is scored against its own promise, so different team sizes matter less than in a straight race.

**Developer angle:** It satirizes the year everyone just had. Planning poker with the coffee card, velocity, burn-up charts, WIP piling up at bottlenecks (Theory of Constraints, The Phoenix Project), swarming, QA versus production incidents, LGTM, the retro, a surprise reorg, and Brooks's law when the borrowed elf has to be onboarded mid-sprint. The toys include a rubber duck (for debugging) and an indestructible Nokia 3310. For non-developers it's a classic factory-line comedy, and sales and PMs will get the promise-versus-delivery joke instantly.

**Inclusivity:** Tasks are icons only, with no English or writing. Each takes seconds, has a huge target and works one-handed. Stations rotate at the reorg, so nobody is stuck with the hard job. The promise is the team's middle card, so no single person owns a bad estimate. Bottlenecks are labelled by station ('the WRAP pile'), never by person, and SWARM turns 'you're slow' into 'let's help'. Guests and non-developers wrap just as fast as senior engineers.

**Risks:** This is the biggest build of the five: a live message channel (api.ask allows one answer per view), four micro-task views, pipeline queues and a 4-row TV animation. For testing, bots should finish a task every 2-4 s. It's frantic, and some people will say it feels too much like work, so lean into the satire and keep the sprints short. Even with station labels, whoever sits at the bottleneck can feel watched. The middle-card promise and the double-or-actual scoring need one clear example on screen. Lending an elf from the leading team can annoy them, so announce it as a known twist. Task timings need tuning so that BUILD and WRAP, not a slow phone, are the natural bottlenecks. Team colours must sit alongside today's per-player colours, for example as a team ring or banner. Each handoff adds 100-600 ms of latency, which doesn't matter at this pace. The nearest relatives are co-op kitchen-chaos video games and bidding card games, but neither is a phone party game.

**New phone views:** planning poker: a fan of cards (a styled choice), tap-sequence micro-task, swipe-to-wrap micro-task, ship/bin judge: two giant buttons over a toy picture, drag-to-target micro-task, pipeline status strip: inbox count, blocked state and SWARM button (needs the live channel)

**Sample content:**
- Toys: rubber duck (for debugging), wooden train, Nokia 3310, mechanical keyboard, reindeer plush, gingerbread house
- Grinch defects for QA: a three-eyed rubber duck, a keyboard with no Enter key, a train with square wheels, a teddy with a USB-C nose, a cracked Nokia 3310 ('impossible, must be a fake')
- Planning-poker deck: 3, 5, 8, 13, 20, 40, coffee
- Sprint 2 event: 'Christmas Eve rush: gifts arrive twice as fast and the Grinch's defect rate doubles'
- Sprint 3 event: 'REORG! Everyone moves one station right. Team Poro lends Mikko to Team Lumiukko.'
- Review captions: 'Promised 13, delivered 15: LGTM ×2', 'Promised 40, delivered 22: let's discuss velocity in the retro', 'Zero incidents: QA gets a raise of 0 €'

## C19 The Piparkakku Heist
*bluff* · about 5 min · energy medium · writing none · effort M · sensitive to lag: no

Someone in the room ate Santa's last gingerbread. The TV is Santa's database: it holds everyone's honest answers but not the thief's name. Each clue triggers a public roll call on the phones. If the names that pop up don't match the database count, somebody is lying.

**Flow:** 0:00 Explainer (10 s).
0:10 Profile (40 s): four one-tap questions answered honestly (drink, laptop, sauna, Christmas film). Roles are dealt only after this, so even the future thief answers truthfully.
0:50 Roles (10 s): one thief, plus an accomplice at 12+ who knows who the thief is.
1:00 Three roll calls, about 40 s each. (a) The TV reveals a true clue about the thief, positive or negative ('The thief drinks TEA', 'The thief is NOT on a Mac'). (b) Phones ask 'Are you a TEA drinker?', show the player's own stored answer, and offer YES/NO (10 s). (c) Names of the YES claimants pop onto the TV under 'Database says: 5'. If only 4 names appear: 'ONE TEA DRINKER IS HIDING'. If 6 appear: 'SOMEONE IS FAKING TEA'. (d) 20 s of room chatter.
3:00 Interrogation (60 s): the TV shows the whole board (claimants per clue, database counts, mismatch flags) and a live suspicion bar for each player, fed by changeable picks on the phones.
4:00 Vote locks (10 s).
4:10 Reveal (40 s): the most-accused player is shown first ('The room accuses Mikko...'), then the real thief, then the audit log. The log puts the database's true list next to the claims for each roll call, flashes the liars and exposes the accomplice.
Scoring: an innocent who votes for the thief gets +200. The thief gets +50 for each vote that missed them, and +300 if they are not the most-accused. The accomplice gets +300 if the thief is not the most-accused. Optional: +100 'sharp eye' to anyone whose live pick was on the thief when the vote locked.

**Phone:** Profile: one question at a time, four large icon buttons. Role card in the same layout for every role ('You're innocent. Find the thief.' / 'You ATE it. Lie in the roll calls. Don't get caught.' / 'You're the alibi. The thief is Sara. Help her.'). Roll call: 'Are you a TEA drinker? Your profile says: YES' with YES and NO buttons. The thief and accomplice see the same screen, with their true answer, and choose freely. Between roll calls: a suspect pad (tap a name to set your current suspect, change it any time; it feeds the TV meter). End: the locked vote.

**TV:** Explainer card: 'Someone ate Santa's gingerbread. Answer honestly. The thief will lie. The database never lies.' Roll-call scene: a big clue card with an icon and a monospace flourish line, SELECT COUNT(*) FROM elves WHERE drink = 'tea' -> 5. Claimant baubles pop in one by one, and network jitter only adds suspense. Then MATCH in green, or a MISMATCH siren in red. Board scene: one column per clue with its claimants, count and mismatch flag, plus live suspicion bars. Reveal: a crumb trail animates across the room's baubles to the thief, then an audit-log table of truth vs claims with the lying cells blinking.

**8 to 16 players:** 8 players: one thief, no accomplice, three clues. Clues are chosen so that a thief who never lies is still hidden among 2-3 people. 12-16 players: thief plus accomplice, 3-4 clues, groups of 4-8 per roll call. The accomplice can cancel a mismatch: a fake YES offsets the thief's hidden YES, which makes the bigger room harder. Clue picker: only clues that are true of the thief, with groups of 25-60% of the room, chosen for the most ambiguity. Never a clue that identifies someone on its own. Database counts include only connected players.

**Developer angle:** The TV is a database that nobody can query directly. Every roll call is a SQL COUNT, the reveal is an audit log, and the moral is 'the logs don't lie, users do'. The profile has a few dev options (Linux, tabs vs spaces, 'whatever IT gave me') with answers that non-devs can pick too.

**Inclusivity:** No writing. The only reading is a five-word clue, and every answer has an icon. Dev questions always have a neutral option. No physical ability is needed. The accusation is about a fake crime, and the reveal exposes only trivia (tea, sauna temperature).

**Risks:** Pure logic can stall a tipsy room, so the TV must keep the books (the board). Nobody will remember who claimed what. Balance: a thief who never lies can be found by intersecting the clue groups, so the clue picker needs testing with simulated rooms of bots. Loud players will dominate the interrogation. An innocent may troll by lying (scoring discourages it). A dropped player breaks the counts unless counts are recomputed. If the thief disconnects, reveal and move on.

**New phone views:** role card (identical layout for every role), claim (YES/NO that shows your own stored answer), live pick (changeable choice that streams the current selection to the TV)

**Sample content:**
- Profile: What's in your mug? Coffee / Tea / Glögi / Energy drink
- Profile: Your laptop? Mac / Windows / Linux / Whatever IT gave me
- Profile: Sauna? 60 degrees / 80 degrees / 100+ / No thanks
- Profile: Christmas film? Die Hard / Home Alone / Love Actually / Haven't seen any
- Profile: Christmas dinner must have? Ham / Casseroles / Rice porridge / Chocolate
- Clue: The thief drinks TEA. (SELECT COUNT(*) FROM elves WHERE drink = 'tea' -> 5)
- Clue: The thief is NOT on a Mac.
- Clue: The thief likes the sauna at 100 degrees or more.
- Alarm: 'Database says 5. Only 4 of you claimed it. One tea drinker is hiding.'

## C20 The North Pole Polygraph
*bluff* · about 6 min · energy medium · writing none · effort M · sensitive to lag: no

Two players claim the same thing ('I have swum in an ice hole'). One is telling the truth; the other was told to lie. Both hold a thumb on their phone's 'polygraph sensor' while the TV draws both traces live, the room questions them, and then votes on who's lying. Nobody writes anything.

**Flow:** 0:00 Explainer (10 s).
0:10 Confessions (45 s): each phone shows about 15 experiences. Tap every one you have really done (honest and private).
0:55 Matching (instant): the TV pairs players and, for each pair, finds an experience that exactly one of them has done, preferring rare ones. Whoever has done it tells the truth; the other must lie. Phones show 'You HAVE swum in an ice hole. Defend it.' or 'You have NOT. Claim you have. Lie well.'
1:00 Face-offs, about 35 s each. The TV shows 'WHO HAS REALLY... SWUM IN AN ICE HOLE?' with both names and two live polygraph traces. Both claimants keep a thumb on the sensor. 15 s of open questions from the room ('Where? How cold was it?'). 10 s vote on everyone else's phone: tap the liar. Reveal: the vote split slides in, then a NAUGHTY stamp on the liar and NICE on the truth-teller. For laughs, the machine also gives a verdict (whoever wobbled more). A 5 s beat: 'Truth-teller, tell us the story.'
Finale (15 s): best liar (fooled the most), most credible elf, and the polygraph's accuracy ('3 of 8. Worse than a coin.').
Scoring: voters +100 for each liar spotted. A liar gets +50 for each vote that landed on the truth-teller. A truth-teller gets +25 for each correct vote.

**Phone:** Confessions: a grid of experiences with icons (tap to toggle), then Done. Role screen: the claim plus TRUTH or LIE, in the same layout for both. During your own face-off: a full-screen thumb pad, 'Hold your thumb here. Keep a straight face.' It records touch jitter (and device motion where allowed), about 10 samples a second. Lifting the thumb makes the TV flash SENSOR LOST. Everyone else: two big buttons in the two players' colours, 'Who is lying?'. You vote in every face-off except your own.

**TV:** Explainer: 'Two of you claim the same thing. One is lying. Watch the polygraph, ask questions, vote.' Face-off scene: the claim in huge type and a bauble on each side. Each player has a scrolling green trace on graph paper: amplified jitter over a small noise floor, so it never looks flat, with spikes when someone giggles. A vote counter ticks without showing the split. Reveal: the split bar, the stamp slam with sound, and the machine's verdict ('MACHINE SAYS: MIKKO. Confidence 51%'). Finale awards.

**8 to 16 players:** 8 players: 4 pairs, then a second set of 4 with new pairs, so that most people get to be both truth-teller and liar (8 face-offs, about 5 min). 16 players: 8 pairs, one pass (about 5 min). Odd counts: one trio ('one of three is lying'), or the host sits out. If a pair has no experience that tells them apart, re-pair; with 15 items this is rare.

**Developer angle:** The polygraph looks like a monitoring dashboard: two noisy time series, with a 'p99 spike' label when someone laughs. The machine's verdict parodies an ML model ('trained on 2 samples, 51% confident'). A few experiences are dev-flavoured ('broken production', 'pushed to main on a Friday'), but most are universal. Watching a salesperson defend 'I have broken production' is part of the fun.

**Inclusivity:** No writing. Claims are short and backed by icons. Answering questions is optional and can be done in one word. The experience bank avoids anything personal (health, money, relationships, how much people drink). The matcher can save dev claims for people who ticked at least one dev item.

**Risks:** It leans on a few outgoing people to ask questions, and a quiet pair can be dull; the polygraph show and the 15 s limit keep each face-off short. Colleagues may already know each other's stories. The 'truth' depends on honest confessions. On iOS, motion needs a permission prompt over HTTPS, so touch jitter is the default and motion an extra. The format echoes 'To Tell the Truth' and two-truths-and-a-lie; the automatically matched claims and the live polygraph are what make it ours.

**New phone views:** multi-select grid (toggle items, then Done), hold pad (touch jitter and optional motion streamed to the TV), two-player vote buttons in player colours

**Sample content:**
- I have swum in an ice hole (avanto).
- I have broken production.
- I have been on TV or in a newspaper.
- I have fallen asleep in a sauna.
- I have met someone famous.
- I have cut my own hair and regretted it.
- I have deleted something important by accident.
- I have got lost in a forest.
- I have eaten a whole box of Christmas chocolates in one day.
- I have sung karaoke completely sober.

## C21 Bisect the Grinch
*bluff* · about 5.5 min · energy medium · writing none · effort M · sensitive to lag: no

Santa's workshop runs a build every sprint. The TV flashes a toy recipe, everyone rebuilds it from memory on their phone, and each workbench passes or fails together. A Grinch is breaking builds on purpose. Watch the red and green grid fill up and bisect them out.

**Flow:** 0:00 Explainer (10 s) and secret roles (5 s): one Grinch, or two at 12+ who don't know each other.
0:15 Four sprints of about 55 s each:
(a) Benches (5 s): the TV splits the room into benches of four (names and a bench icon). Phones say 'You're on the Reindeer bench' and list the teammates.
(b) Recipe (4 s): a '3, 2, 1' sound cue, then a row of 4-6 stamps flashes on the TV.
(c) Build (15 s): phones show the 10 stamps. Tap them in order, undo if needed, submit. A Grinch can enter something wrong.
(d) CI (10 s): each bench gets PASS or FAIL with a sound. Your phone privately tells you whether your own build was right. A new column fills in on the bisect grid.
(e) Chatter (15 s): confessions, real or fake ('That was me, I swapped the reindeer!').
Recipes grow to 4, 5, 5 and 6 stamps, so honest mistakes appear and give the Grinch cover.
3:55 Retro (45 s): the TV shows the full grid, and phones set a live suspect.
4:40 Vote (10 s) and reveal (40 s): 'The Grinch was JUHO', then the blame replay: each failed build with who really broke it, honest mistakes included ('Heidi put the reindeer before the star').
Scoring: +100 to everyone on each passing bench, Grinch included, so their cover holds. The Grinch gets +150 for each bench they broke themselves. Elves get +200 for voting for a Grinch. A Grinch gets +300 if they are not the most-voted.

**Phone:** Role card in the same layout for everyone. Bench card with your teammates. Sequence pad: the 10 stamps (the pack's existing stamp SVGs), the sequence so far, Undo, Submit and a 15 s countdown. After CI, a private result: 'Your build: correct' or 'Your build: wrong (you swapped 2 and 3)'. Retro: live suspect pick (pick two at 12+).

**TV:** Explainer: 'Memorise the recipe. Build it on your phone. A Grinch breaks builds on purpose. Find them.' Benches as coloured rows of baubles. Recipe flash with a whoosh. CI board: PASS/FAIL tiles per bench, styled like a build pipeline. The bisect grid: players as rows, sprints as columns, each cell showing that bench's result. Cells use an icon and a pattern as well as colour, so colour-blind players can read them. Rows with many failures glow. Reveal: spotlight on the Grinch, then a replay of each failed build naming who really broke it.

**8 to 16 players:** 8 players: one Grinch, two benches of four, four sprints. 16 players: two Grinches, four benches of four, four sprints; the grid shows 16 rows in two blocks of 8. The bench shuffler works like git bisect: it separates the players who have failed together most often, so each sprint adds information. Benches of 3-5 absorb odd counts.

**Developer angle:** It is CI and git bisect with reindeer: build numbers, PASS/FAIL pipeline tiles, 'flaky test or sabotage?', and a blame view at the end. Non-devs simply see a memory game and the question 'who keeps ending up on the failing table?'.

**Inclusivity:** A language-free memory task with pictures, with no reading speed involved. The grid does not rely on red and green alone. Honest mistakes cost nothing personally and are part of the Grinch's cover. Players who missed the flash still play.

**Risks:** Everyone has to look at the TV at the same moment, so the countdown cue must be loud. Players who miss the flash fail honestly: some of that is useful noise, but too much makes the round random. The deduction is the same as the failed-mission inference in The Resistance. What differs here: there is no leader and no team vote, everyone plays every sprint, and the memory task makes honest failure common. Tuning: a Grinch who breaks every build is exposed by sprint 3, and one who never does produces nothing; the scoring pushes them to break about 2 of 4. Someone could photograph the recipe, which is fine at a party.

**New phone views:** sequence pad (tap stamps in order, undo, submit), role card, private result message, live suspect pick

**Sample content:**
- Recipe 1: gift, star, reindeer, tree
- Recipe 2: snowman, candy cane, gift, coffee, star
- Recipe 3: coffee, bug, snowflake, snowman, gift
- Recipe 4: candy cane, reindeer, energy drink, star, bug, tree
- CI tile: 'Build #3, Snowman bench: FAILED. Expected star, got reindeer.'
- Grinch role card: 'You're the Grinch. Break builds. Not all of them.'
- TV quip after an all-green sprint: 'All green. Suspicious.'
- Reveal: 'Sprint 2 was broken by Juho (on purpose) and Heidi (by accident).'

## C22 Who's On Call?
*bluff* · about 4.5 min · energy high · writing none · effort M · sensitive to lag: no

Everyone gets a wrapped gift on their phone. Most are nice, but one or two are the Christmas on-call pager. Swap with anyone by picking each other on your phones, but you don't see what you get until it's yours. The TV keeps a public swap ledger and leaks where the pager has been. At the end, guess who's on call for Christmas.

**Flow:** 0:00 Explainer (10 s) and gifts dealt (10 s): the TV shows what's in Santa's sack (Golden Pipari +500, consoles +300, coffee +150, socks +50, pager -300). Each phone shows its own gift privately.
0:20 Three swap windows of 45 s each: walk up to someone, negotiate, then both tap each other's name. A mutual pick swaps at once ('Swapped! You now hold: WOOL SOCKS'). One swap per window. Lying about what you hold is the game.
After each window (15 s): the TV ledger lists who swapped with whom (not what), and says either 'A pager changed hands this window' or 'The pager didn't move.'
Customs check at the start of windows 2 and 3: the TV opens one random player's gift for everyone to see. If it's a pager, the room shrieks, and that player has 45 s to get rid of it.
2:45 Final guess (20 s): phones ask 'Who's on call?' (pick one at 8 players, two at 16).
3:05 Unwrapping (40 s): the TV opens every gift row by row, Golden Pipari and pager last, and draws the pager's chain of custody ('Aino -> Mikko -> Sara').
Scoring: your final gift's value, plus 100 for each pager holder you named. Pager holders get +100 for each vote that missed them.

**Phone:** Your gift card (big icon, name and value) with a 'Swap with...' button that opens the name grid. A pending state ('Waiting for Mikko to pick you...') with Cancel. A swap confirmation showing your new gift. At the end, the final-guess name grid.

**TV:** Explainer: 'Your phone has a secret gift. Swap by picking each other. Two gifts are the on-call pager. Don't be holding one at the end.' During windows: the timer, a live swap counter with pop-ups ('Aino <-> Mikko'), and the sack contents as a reminder. After each window, the ledger as a transaction log. The customs-check spotlight. The final unwrapping, with the pager's path animated across the room's baubles.

**8 to 16 players:** 8 players: one pager, one Golden Pipari, three windows. 16 players: two pagers, two Golden Piparit, three windows; the ledger runs in two columns. Mutual picks keep it fair at any size. The sack is generated from the player count, so the average gift value stays the same.

**Developer angle:** The hot potato is the Christmas on-call pager, with 'legacy code, no docs' as an alternative. The ledger looks like a commit log, or the world's most useless blockchain. The gifts mix office life and Christmas: green build, merged PR, extra day off, mechanical keyboard, rubber duck, socks.

**Inclusivity:** No writing. People can negotiate in any language, Finnish included. Works seated (swap with your neighbours) or standing. Nobody is eliminated. The on-call joke lands for anyone who has had to answer a work phone at Christmas.

**Risks:** People have to move and talk, and a shy cluster may never swap (the TV can nudge: 'Only 2 swaps so far. Cowards.'). Friends may swap back and forth to stall. The pager joke may sting for anyone actually on call, so 'lump of coal' is the safe alternative. The deduction is softer than in the other concepts; the fun is the bluffing and the chain of custody at the end. A network hiccup during a mutual pick needs a clear pending/confirmed state.

**New phone views:** gift card with swap action, mutual-pick pairing (pending, cancel, confirmed), name grid

**Sample content:**
- Golden Pipari (+500)
- Extra day off (+300)
- Mechanical keyboard (+300)
- A green build on the first try (+150)
- Rubber duck that reviews your code (+100)
- Wool socks (+50)
- Christmas on-call pager, 24-26 Dec (-300)
- Ledger line: '#a3f9  Aino <-> Mikko' and 'A pager changed hands this window.'
- Customs check: 'Opening Sara's gift... WOOL SOCKS.'

## C23 Sleigh Street
*estimate* · about 6 min · energy high · writing none · effort L · sensitive to lag: yes

The North Pole stock exchange. The big number on the TV is the whole room's guess, and everyone can push it at once: if you think the truth is higher, tap ▲; if lower, tap ▼. Every tap is a one-candy-cane bet placed at that moment's number. When the Christmas candle gutters out, the true answer drops onto the price chart and every tap turns gold or coal. It is higher-or-lower played as a live tug of war: the room watches the number lurch, overshoot and settle, tries to spot the secret insider, and roars at whoever pumped the reindeer count to a billion.

**Flow:** (1) 0:00-0:12 Rules card with a three-frame animation. (2) 0:12-1:00 Unscored warm-up: 'How many elves are playing right now?' The number opens at 60, the room taps it down, and the reveal shows the real head count and colours everyone's taps. This teaches the mechanic with a question anyone can answer by looking around. (3) Questions 1-4, about 55 s each. 5 s: question card with a ticker ($LAKE) and an opening number placed deliberately wrong (between 1/30 and 30 times the truth, never within 40 % of it). 30-40 s of trading while a candle burns down. It starts flickering at 25 s and goes out at a random moment between 30 and 40 s, like a candle auction, so nobody can snipe at the last second and lag decides nothing. 12 s reveal. (4) Question 5, the Christmas bailout, about 60 s: double canes, and the bottom half of the overall scoreboard get 5 extra canes, named on the TV. (5) 10 s summary: best trader, biggest bag holder, the insiders, and how close the room's final number came on each question. Total about 6 minutes. Market rules: each player gets up to 12 canes per question, 4 in the stocking at the start and then 1 more every 3 s. That spreads taps over the window, so one fast thumb can't move the market alone. Each tap moves the number one step on a log scale: about 9 % per tap with 8 players, 4.5 % with 16, and fixed steps for percentage questions. The steps shrink as the candle burns, so the end is fine-tuning. Each question, one player drawn from the bottom half of the scoreboard is the secret insider, and their phone shows a hint range. A tap wins if the truth is on its side of the number at the moment the TV processed it. A winning tap pays 2 canes (net +1); a losing tap pays nothing (net -1). Scoring: 15 points per net cane, the bailout question counts double, and the round total is floored at 0. A strong trader ends around 500-700, about what a voting-round winner gets. Best slot: the energy peak in the middle of the pack, never first.

**Phone:** A 'trade' screen. At the top, the question in six to ten words. In the middle, the live number in big type, rounded to three significant digits ('188k', '1.2M'), with a small sparkline. Below it, two thumb-sized buttons, ▲ HIGHER and ▼ LOWER, with different colours and shapes so colour-blind players can tell them apart. Underneath: the stocking (canes left, plus a ring showing when the next one drops) and your last few fills as confirmed by the TV ('▲ at 12.4k', '▼ at 3.1M'). There is no numeric countdown, just a small candle that flickers in sync with the TV. The insider's phone also says: 'You're the insider: it's between 150k and 250k. Subtle or greedy, your call.' Taps vibrate on Android. After the candle: 'Candle's out. Waiting for the truth.' Then your result: '+7 canes, +105 pts: 9 taps right, 2 wrong.'

**TV:** Rules card (10 s): 'The number is the room's guess. Truth higher? Tap ▲. Lower? Tap ▼. Each tap bets one candy cane at that moment's number. If it's on the right side when the candle dies, it pays double.' During trading: a big chart fills the screen, with time running right and the number on a log scale running up. The current number glows at the head of the line, and each tap is a small dot in the tapper's bauble colour. A side column shows every player's bauble with an arrow stack for their net push; the room watches it to hunt for the insider. A ticker tape runs along the bottom ('MIKKO ▲ 41.2k  LIISA ▼ 3.1M'), and the candle burns in the corner. Sleigh-bell ticks follow the tap rate, so a frenzy sounds like one. Reveal: the chart freezes, a drumroll plays, a gift box drops to the true value and a gold line runs across the chart. Every dot recolours: gold for winning taps, coal for losing ones. Then the profit-and-loss board: the top three traders, the bag holder of the day (biggest loss, usually whoever pumped it), the insider unmasked ('The insider was Anna: +12'), and 'the room's final number was 6 % off'. On the dark-mode question the TV also names the light-mode minority.

**8 to 16 players:** No teams. The step size is ln(1000)/(10 × players), so the number moves equally fast with 8 or 16 people. The side column holds 8 baubles in one column and 16 in two. With 8, every push is visible and personal ('Ville is moving the market alone'). With 16, it is a stampede, with more overshoot and more profit for contrarians. Cane budgets are per player, so scores scale without tuning. There is one insider per question at any size. Works down to about 5 players; below that the market is too thin.

**Developer angle:** It looks like a trading terminal: tickers ($TUX, $VIM, $DARK), a log-scale y-axis and a live consensus number. The room is literally running a price-discovery algorithm, and the TV can say so. A tech crowd gets the jokes about pump and dump, bag holders, insider trading and bailouts. The dark-mode question uses real telemetry: each phone reports prefers-color-scheme when it joins, and the reveal names the light-mode users. Devs can work out the seconds-until-Christmas-Peace question on their phone calculator while everyone else trades on instinct. It is also the one round that streams input both ways through the relay, which the developers in the room will want to hear about.

**Inclusivity:** Two buttons and one number: no typing, almost no reading, and the same unit for everyone. You don't need to know the answer to play. Following the crowd costs little, and knowledge pays more. The insider is drawn from the bottom half, so a non-developer regularly gets the secret on a Linux question. The question mix covers Finland, Christmas, the room itself and only some tech, so a salesperson who knows Finland's 188,000 lakes beats the kernel hackers on that one. The live-room and flash-image questions need no knowledge at all. Losses are capped at 12 canes a question and the round is floored at 0, so nobody gets wiped out.

**Risks:** Hardest of the five to explain. 'Each tap is a bet at that moment's number' only clicks after the warm-up, so never skip it, and expect some random mashing on the first real question (it only costs canes). A question nobody knows anything about turns into noise. The insider fixes most of that, but still pick questions where some people know more than others. This is the only live round. The TV broadcasts the number to every phone 4-5 times a second and accepts many inputs per player. Through a Cloudflare tunnel with 50-300 ms of lag, a tap can fill a few steps away from the number the player saw (slippage). The TV is the single authority and confirms each fill, and the random candle end removes the last-second race, but test it on the party Wi-Fi first. Announce the dark-mode check on the question card so it reads as a joke, not surveillance. Finance themes can feel cold, so keep the vocabulary Christmassy (canes, stocking, candle) and use market words only as jokes. Never rely on colour alone. Build: api.ask takes one answer per player and receive() drops repeats, so this needs a new live primitive. For example, api.live(players, view, onInput), with phone-to-TV 'input' messages and small TV-to-phone 'patch' updates that don't re-render the screen. It also needs a chart, and a test bot that taps toward a noisy truth.

**New phone views:** trade: live ▲/▼ tapper with a streamed number and sparkline, a cane stocking with a refill timer, an insider hint line and TV-confirmed fills; needs a streaming input channel and partial screen updates

**Sample content:**
- Warm-up (unscored): 'How many elves are playing right now?' Truth: the live player count.
- $LAKE 'How many lakes does Finland have?' 187,888 lakes larger than 5 ares (SYKE figure, via [finland.fi](https://finland.fi/?p=16769)).
- $DARK 'What percent of the phones in this room are in dark mode right now?' Measured live from prefers-color-scheme; the reveal names the light-mode users.
- $TUX 'In January 2025 the Linux kernel source passed a milestone. How many lines?' 40 million (40,063,856 at the time; [Tom's Hardware](https://www.tomshardware.com/software/linux/linux-kernel-source-expands-beyond-40-million-lines-it-has-doubled-in-size-in-a-decade)).
- $DEER 'How many reindeer are left in Finland after the autumn round-ups?' About 200,000; the legal maximum is 203,700 ([Reindeer Herders' Association](https://paliskunnat.fi/reindeer/wp-content/uploads/2020/09/Reindeer_2020.pdf)). Store the truth as a band (190,000-204,000) and check this year's count.
- $PEACE 'How many seconds from now until the Christmas Peace is declared in Turku, 24 December at 12:00?' The TV computes it from its clock at the reveal; about a million at a mid-December party.
- $TREE (flash): the TV shows a generated Christmas tree for 4 seconds, then asks 'How many baubles?' The reveal shows the tree again with every bauble numbered.
- $VIM 'In May 2017 Stack Overflow celebrated helping how many developers exit Vim?' 1 million ([Stack Overflow blog](https://stackoverflow.blog/2017/05/23/stack-overflow-helping-one-million-developers-exit-vim/)).

## C24 Santa's Error Bars
*estimate* · about 5 min · energy calm · writing none · effort M · sensitive to lag: no

Don't guess a number: give a range you'd stake your reputation on. Catch the truth with a tight range and you're on the Nice list with big points; miss it and your name scrolls up the Naughty list. At the end Santa publishes a calibration report on the whole room, and it reads a lot like your sprint estimates.

**Flow:** (1) 0:00-0:10 Rules card: one example bar catching the truth line. (2) Six questions, about 45 s each. First, 20 s to answer: the TV shows the question with an icon and the baubles of who has answered. Then a 20-25 s reveal. Every player's range appears as a horizontal bar on one shared axis (log scale for counts, linear for years), sorted tightest to widest. A sleigh flies along the axis and drops the truth as a gold vertical line. Bars that catch it light up like garlands and show their points; bars that miss turn to coal. The tightest hit gets the star ('Nicest elf'), and the misses scroll past as the Naughty list. Question 3 counts double. Question 6 is the Krampus question at triple points, so anyone can still catch up. (3) 25 s: Santa's calibration report. For each range size it shows how often people picked it and how often it caught the truth ('Star picks: 14. Hits: 2.'). Three awards: Most calibrated elf, Confidently wrong (tightest miss of the round), and Coward of Christmas (widest average range, said with love). Total about 5 minutes. Scoring: you pick a best guess and one of five range sizes. Star ±5 % = 150 points, Bauble ±25 % = 100, Stocking (half to double) = 60, Sack (one fifth to five times) = 30, Sleigh (one twentieth to twenty times) = 10. For years, the five sizes are ±1, ±5, ±15, ±40 and ±100 years. A hit scores the points for the size you chose, times the question's multiplier; a miss scores 0. A good player lands around 400-600, comparable to a voting-round winner. Playing safe on every question only makes about 100. Best slot: right after a loud round, as the breather.

**Phone:** An 'estimate' screen in two steps. Step 1, your best guess: a calculator-style keypad with thousand, million and billion buttons. The number shows formatted and in words ('187 888, about 188 thousand'), so an extra zero is obvious. Year questions get a year keypad. Step 2, how sure you are: five big buttons from Star to Sleigh, each showing the actual range it would make and its points ('Stocking: 94k-376k, 60 pts'). One tap locks it in: 'Locked: 150k-600k for 60.' No answer means no points. During the reveal you see your own result: 'Nice list! +100' or 'Naughty list: the truth was 3x your top end.' After the report you see your personal stats: hit rate for each range size.

**TV:** Rules card (10 s): 'Give your best guess, then how sure you are. Tight range = more points. Miss = Naughty list.' While answering: the question in big type, a small icon, and the row of baubles showing who has answered. Reveal: up to 16 horizontal bars stacked with names on the left, drawn from narrowest to widest. The sleigh flies in along the axis with bells and drops the truth. Hits light up as garlands with their points; misses darken to coal with a soft thud. A gold star lands on the nicest elf. The Naughty list scrolls like film credits. It usually holds most of the room, which makes it a group joke rather than a pillory. The calibration report is a small dashboard of how sure people said they were against their actual hit rate, with a one-line verdict ('Overconfidence level: senior developer').

**8 to 16 players:** Everyone answers every question, so the round is identical at 8 and 16. Sixteen bars of about 44 px each fit a 1080p screen; use two columns beyond that. At 8 the reveals are quicker, so add a seventh question. At 16 the Naughty list is longer and funnier. No teams.

**Developer angle:** Estimation is the most developer thing there is: story points, 'two weeks', p90 latency, error bars on a benchmark. The calibration report is a sprint retro for the whole party. Every dev and every PM will recognise the joke 'you said you were sure, and you were right 14 % of the time'. Some questions can be computed rather than known. The 364 gifts in The Twelve Days of Christmas are a sum of triangular numbers, and the seconds until Christmas Peace can be worked out on a phone calculator, so devs get to flex. Optional house questions come straight from the company's own data. A tiny script can turn git log, Jira or Slack exports into questions, for example 'How many commits did we push in 2026?' (git rev-list --count --since=2026-01-01 HEAD).

**Inclusivity:** No words to type, only a number and one of five buttons. A wide range always has a decent chance, so a non-developer who picks Sack on a Linux question still scores. Finland and Christmas questions favour whoever knows them, which is often not the developers. Five fixed range sizes are far easier for tipsy thumbs than a two-handle slider. The Naughty list nearly always holds most of the room, so a miss never feels personal. The awards reward honesty (Most calibrated) as much as knowledge.

**Risks:** Typing big numbers on a phone is the main friction (extra zeros, thousand vs million). The formatted preview and the number in words catch most of it. This is the calmest of the five, so each reveal has to stay under 25 s or it drags. Several 'facts' are really estimates (saunas, letters, reindeer). Store those truths as a band and count any overlap as a hit, or the Star pickers will argue. Check what a number actually measures. Turku Cathedral's tower is about 85.5 m from the ground but is often quoted as 101 m, which is its height above sea level ([Wikipedia](https://en.wikipedia.org/wiki/Turku_Cathedral)). That is exactly the kind of local question that backfires. Keep the calibration roast affectionate. Garland and coal must differ in shape and lighting, not only colour.

**New phone views:** estimate: a number keypad with thousand/million/billion buttons, a formatted preview with the number in words, and a year mode; then five range-size buttons that show the resulting range and points

**Sample content:**
- 'In what year was the first commercial Christmas card sent?' 1843, the same year Dickens published A Christmas Carol.
- 'How many lines of code did the very first Linux (0.01, 1991) have?' 10,239 ([SLOC table](https://www.wikipedia.org/wiki/Line_of_code)).
- 'If you received every gift in The Twelve Days of Christmas, how many gifts would that be?' 364, computable as 12 × 13 × 14 / 6.
- 'How many letters reach Santa Claus' Main Post Office in Rovaniemi in a year?' About 500,000; use the band 450,000-550,000 ([Time Out](https://www.timeout.com/travel/santa-claus-village-rovaniemi)).
- 'How many saunas are there in Finland?' About 3 million. Estimates run from 3.0 to 3.3 million ([finland.fi](https://finland.fi/?p=16806)), so use that band.
- 'How much RAM did the Apollo 11 guidance computer have, in kilobytes?' About 4 (2,048 words).
- 'How many copies has Bing Crosby's White Christmas sold?' About 50 million, Guinness's estimate for the best-selling single ever ([Guinness](https://www.guinnessworldrecords.com/world-records/best-selling-single)).
- Krampus question: 'How many seconds from now until the Christmas Peace is declared in Turku?' The TV computes it live; calculators allowed.
- House question (optional, from the host's file): 'How many commits did we push this year?' Taken from git rev-list on the main repos.

## C25 Reindeer Derby
*estimate* · about 6 min · energy medium · writing none · effort M · sensitive to lag: no

A few colleagues saddle up as reindeer and race through three quick trivia questions in a surprise category, while everyone else bets carrots on who will win. Back the Linux nerd when the category is Finnish tech, the office manager on Christmas movies, or the long shot for a huge payout. Everyone rides once and bets in every other heat, so each player is always either on the track or cheering at it.

**Flow:** (1) 0:00-0:10 Rules card. (2) Four heats, about 80 s each. Paddock, 8 s: the TV shows the heat's riders as reindeer ('Mikko rides as Comet') and a category drawn at random without repeats. Betting, 15 s: every non-rider spreads 5 carrots over the riders, and the TV tote board updates live with parimutuel odds. Riders can see how many carrots are on them. Three legs, about 16 s each. Riders get a three-option question on their phone with 10 s to answer, timed on the phone. Meanwhile the TV shows only the category and a countdown, so the room can't shout answers. Then a 6 s reveal shows the question, which rider picked what, and the right answer. Correct reindeer leap a stride ahead; wrong ones stumble. Finish, 10 s: the leader crosses the line, with a photo-finish flash and the payout board. The winner has the most correct answers; ties go to the lower total answer time, and an exact tie is a dead heat that splits the pot. (3) 10 s finale: Best tipster and Fastest reindeer. Total about 6 minutes. Scoring: the pot is every carrot bet in the heat, shared among the winner's backers in proportion to their carrots, and each carrot won is worth 10 points. If nobody backed the winner, the pot rolls into the next heat as a jackpot. Dark horse: if the winner had the fewest carrots, its backers' payout doubles. Riders score 40 points per correct answer plus 80 for winning the heat. Comeback: the three lowest players overall get 2 charity carrots per heat, and long-shot odds pay the most. Best slot: second or third round, once people have warmed up.

**Phone:** Bettors get a 'bet' screen. There is a big button for each rider (bauble, name and reindeer name), and each tap adds one carrot to that rider. Carrot counts show on the buttons, with a reset link and a 'Lock bets' button; bets also lock at the bell. During the legs, bettors get a 'cheer' screen showing their stake ('3 on Comet, 2 on Vixen') and one big button that sends a burst of carrot, bell and reindeer icons to their rider on the TV. The cheers are decorative and have no effect on the game. After the finish: 'Comet won! +38 carrots, +380 pts'. Riders first see 'You're riding as Comet. 9 carrots on you!' Each leg then shows a 'quiz' screen: the question in at most ten words, three big answer buttons and a 10 s timer on the phone. After answering: 'Locked. Look at the TV.'

**TV:** Rules card (10 s): 'Riders answer 3 questions. Everyone else bets 5 carrots on who wins. Fewer carrots on a rider = bigger payout.' Paddock: a snowy racetrack with the riders' baubles on cartoon reindeer and the category sign. Betting: a tote board showing each rider's carrot pile, with odds that tick as bets arrive. Legs: reindeer pawing at the line, the category sign, a countdown, and cheer particles floating up from the crowd's phones. Reveal: the question and its three options, each rider's bauble beside their pick, the right option lighting up, and the reindeer moving. Finish: a photo-finish freeze and flash, then the payout board ('Pot 45 carrots. Comet wins at 3.8x'). A fanfare plays when the dark horse wins, and a rolling jackpot sign appears when nobody backed the winner.

**8 to 16 players:** Always four heats. Riders per heat is the player count divided by four, so everyone rides exactly once. With 8 players each heat is a duel of 2 riders with 6 bettors; with 12 it is 3 riders and 9 bettors; with 16 it is 4 riders and 12 bettors. Uneven counts split 3/3/2/2 and so on. A duel at 8 is a clean 'who wins?' call with sharp odds; at 16 the tote board gets properly busy. A rider who drops out is scratched and bets on them are refunded.

**Developer angle:** Finnish tech gets its own category, and it is a point of local pride: SSH, IRC, Linux and MySQL all came from Finns. A dev-culture category covers HTTP 418, the 2038 problem and the first text message. The tote board is a live dashboard running real parimutuel maths, and developers will try to reverse-engineer it between heats. The real joke is meta: everyone thinks they know who on the team actually understands Kubernetes, and now they have to put carrots on it.

**Inclusivity:** Betting is about knowing people, not facts, so non-developers are as good at it as anyone, and they make up most of the bettors in every heat. The categories are mixed (Christmas songs, Christmas movies, Finnish Christmas, Finnish tech, dev culture), so non-devs also ride in categories they can win. A mismatch just makes a long shot, and its backers get rich if it comes in. With three options, even a pure guess wins a third of the time. Riders are in the spotlight for one heat of about a minute, then go back into the crowd. Questions stay under ten words for second-language readers, with 10 s to answer.

**Risks:** Some juniors (or managers) hate being publicly wrong. Keep the questions light and the race short, and celebrate a long-shot win loudly. Random categories can feel unfair; if that worries you, let the riders vote between two categories, which adds about 5 s. Bettors are spectators for about 10 s per leg; the cheer button and short legs keep that bearable. Riders can peek at each other's phones, but it's a party. The round needs a decent question bank: at least 3 questions in each of 6-7 categories, more for replays. With only 6 bettors at 8 players the parimutuel odds are coarse, which is fine for duels. Build: bets and answers fit the existing one-answer api.ask, but the live tote board and the cheers need a streaming input channel like the one Sleigh Street needs.

**New phone views:** bet: tap rider buttons to place a fixed number of tokens, with per-rider counts, reset and lock, cheer: one big button that streams decorative bursts to the TV, quiz: the existing choice view plus a timer on the phone that reports the answer time measured there

**Sample content:**
- [Finnish tech] 'Which of these did a Finn invent in 1995?' SSH (correct) / Bluetooth / USB.
- [Finnish tech] 'IRC was born in 1988 at which Finnish university?' Oulu (correct) / Turku / Tampere.
- [Christmas songs] 'What was the first song ever played in space, in 1965?' Jingle Bells (correct) / Silent Night / White Christmas.
- [Christmas songs] 'Wham!'s Last Christmas finally hit UK number one in...' 2021 (correct) / 1984 / 2000.
- [Finnish Christmas] 'What does joulupukki literally mean?' Yule goat (correct) / Christmas grandfather / Winter elf.
- [Finnish Christmas] 'Where is the Christmas Peace declared every Christmas Eve?' Turku (correct) / Helsinki / Rovaniemi.
- [Christmas movies] 'In Home Alone, where is Kevin's family flying?' Paris (correct) / London / Miami.
- [Christmas movies] 'In Elf, what does Buddy pour on his spaghetti?' Maple syrup (correct) / Hot chocolate / Eggnog.
- [Dev culture] 'The first text message ever, in 1992, said...' Merry Christmas (correct) / Hello world / Can you hear me?
- [Dev culture] 'HTTP status 418 means...' I'm a teapot (correct) / Gone / Too many requests.
- [Dev culture] 'When does 32-bit Unix time run out?' 2038 (correct) / 2048 / 2100.

## C26 Rooftop Run
*estimate* · about 5 min · energy medium · writing none · effort S · sensitive to lag: no

The whole room rides Santa's sleigh over the rooftops. On every roof two things appear, and the question is which is bigger. Pick right and you stay aboard and share the presents. Pick wrong and you tumble into the snow with everything you haven't banked. Or jump off and keep your sack. Fallen elves keep guessing from the snowbank, so nobody sits out.

**Flow:** (1) 0:00-0:10 Rules card. (2) Three rides of up to five rooftops each; ride 3 is Christmas Eve and pays double. Boarding, 5 s: every bauble hops onto the sleigh with an empty sack. Each rooftop takes about 14 s. First, 8 s to choose: the TV shows two items side by side (an icon and at most five words each) and the roof's pile ('48 presents, shared by the survivors'). Then a 6 s reveal. Both numbers roll up like counters and the bigger one glows. Wrong riders tumble off into a snowbank, and the pile is split among the survivors. A one-line fact pops up ('More reindeer than lakes, by about 12,000'). The ride ends after roof five, when survivors bank everything ('Christmas delivered!'), or when the sleigh is empty. (3) 10 s finale: Biggest sack, Last elf standing, Best snowbank guesser. Total about 5 minutes. Scoring: roof k carries a pile of k presents per player (8, 16, 24, 32, 40 with 8 players; 16 up to 80 with 16), doubled on ride 3. The pile is split evenly among the riders who chose right, rounded up. Jumping off before the reveal banks your sack, and a wrong answer loses it. If you don't answer within 8 s, you dozed off and slid off the sleigh with your sack safe, which is kind to distracted players. Each correct guess from the snowbank banks 1 present. A present is worth 5 points. The lone survivor of a ride can bank a jackpot, which is how the bottom half catches up, and every ride starts with everyone back on board. Best slot: an easy opener, or the last round before the final scoreboard.

**Phone:** A 'pair' screen. Two big picture buttons (icon plus label) sit side by side. Below them, clearly separated so tipsy thumbs don't hit it by accident, is 'Jump off with 18 presents'. Above them: your sack, the number of riders left, and 'If you're right: at least 4 more'. After choosing: 'Holding on... look at the TV.' If you fall: 'Splash. You're in the snowbank: keep guessing for 1 present a roof.' Snowbank players see the same two buttons without the jump button.

**TV:** Rules card (10 s): 'Which is more? Right = stay on and share the presents. Wrong = fall off and lose your sack. Jump to keep it.' The scene is a wide night view with rooftops scrolling past. The sleigh carries everyone's baubles (two rows at 16), each roof has a growing pile, and a snowbank at the bottom fills with fallen baubles. Each rooftop shows the two items as big cards. Reveal: slot-machine counters race on both cards and stop, and the bigger card glows. The wrong riders' baubles tumble off with a 'plop' each; a mass fall of eight is the moment the room screams. The pile bursts into the survivors' sacks. A lone rider gets a spotlight and a drumroll for the jump-or-stay decision on the next roof.

**8 to 16 players:** Identical for 8 and 16: everyone answers every roof, and piles are sized per player and split among the survivors, so totals stay balanced at any size. At 8 each fall is personal; at 16 the mass falls are louder. No teams.

**Developer angle:** The pairs set developer numbers against Christmas and Finnish ones: IPv4 addresses against people on Earth (the reason IPv6 exists), the biggest signed 32-bit integer, lines of code in the first Linux, the Apollo computer's 4 KB of RAM. Jumping off is 'ship it now or risk the next deploy'. The snowbank is labelled /dev/null.

**Inclusivity:** Two picture buttons and a gut feeling: no typing and very little reading. Many pairs are about Christmas, Finland and everyday intuition, and even the developer pairs are guessable (who would bet against people on Earth?). Nobody is ever out, because the snowbank keeps everyone guessing for points. Missing a roof because you were chatting costs nothing: you slide off with your sack. Banking is a real choice, so cautious players and gamblers both have a way to play.

**Risks:** Close pairs are the fun, and close pairs invite pedants. Use numbers with a clear source and margin, and label them precisely ('reindeer after the autumn round-ups'). Check the reindeer count every year: it hovers just above the 187,888 lakes, and if it ever dips below, the answer flips. Reading two items in a second language in 8 s needs short labels and strong icons. If the pairs are too obvious, nobody falls and the tension dies; if they are too obscure, it's a coin flip. The deck needs playtesting. Risk-averse players may bank on roof 1 every time; the growing piles and the lone-survivor jackpots are there to tempt them. Press-your-luck is a well-known mechanic (Diamant-style), so the originality lives in the content, the shared survivor split and the snowbank. Build: the existing choice view could run this as three options, but a dedicated layout that keeps the jump button away from the answers is worth the small effort.

**New phone views:** pair: two big picture buttons plus a separate jump-off (bank) button showing your sack; snowbank mode hides the bank button

**Sample content:**
- Reindeer in Finland after the autumn round-ups (about 200,000) vs lakes in Finland (187,888): reindeer, narrowly. Check this year's count first.
- Gifts in The Twelve Days of Christmas (364) vs days in 2026 (365): days, by one.
- People on Earth (about 8.2 billion) vs possible IPv4 addresses (about 4.3 billion): people, which is why IPv6 exists.
- Nokia 3310s sold (126 million, the widely cited figure; [Wikipedia](https://en.wikipedia.org/wiki/Nokia_3310)) vs copies of White Christmas sold (about 50 million, the Guinness estimate): the Nokia.
- Largest signed 32-bit integer (2,147,483,647) vs possible IPv4 addresses (4,294,967,296): IPv4, exactly twice as many plus two.
- Years Last Christmas waited for UK number one (36, 1984 to 2021) vs years All I Want for Christmas Is You waited for US number one (25, 1994 to 2019): Last Christmas.
- Apollo 11 guidance computer RAM in kilobytes (about 4) vs Santa's reindeer including Rudolph (9): the reindeer.
- Letters to Santa's Main Post Office in Rovaniemi per year (about 500,000) vs lines of code in Linux 0.01 (10,239): the letters.
- Days Brendan Eich took to write the first JavaScript (10) vs days of Christmas in the song (12): the song.
- Lines of code in the Linux kernel, January 2025 (40 million) vs people in Finland (about 5.6 million): Linux, about seven lines per Finn.

## C27 LGTM (Looks Good To Me)
*visual* · about 5 min · energy medium · writing none · effort L · sensitive to lag: no

Every team gets the same cosy office-Christmas scene ('main') and secretly commits sneaky changes: nudge the rubber duck, turn one bauble gold, swap the coffee for glögi, slip in a tiny bug. Each team's 'pull request' then goes up on the TV next to main, and everyone else hunts for the changes by dropping pins on their phone. Reviewers score for finds. Authors score for changes that were just sneaky enough: found by some reviewers, not all. It's spot-the-difference where the players make the differences. No writing, no drawing, no voting.

**Flow:** Explainer (TV, 10 s): 'Your team secretly changes the picture. Then spot what the other teams changed. Sneaky scores. Invisible doesn't.' Two calibration thumbnails: 'deleted the tree = too obvious', 'moved one snowflake = too sneaky'.
0:10-0:20 TEAMS: phones show your team name and colour (Team Glögi, Team Pipari...) and teammates; the TV shows 'main' full-screen.
0:20-1:20 COMMIT (60 s): everyone edits the scene on their own phone, 2 commits each. Tap any object for Move (drag; there's a minimum distance), Recolour (cycle 4 colours), Swap (a look-alike: mug to glögi glass, duck to penguin, star to snowflake) or Delete; '+' adds a small item (bug, sock, snowflake, cookie). Teammates' commits appear live on your screen with their initials, so the team can coordinate ('hands off the tree, it's mine'). The TV plays keyboard clatter and shows commit counters per team.
1:20 onward, REVIEW LOOP, about 45 s per team PR:
(a) Review, 25 s: the TV shows main (left) and 'PR #2 by Team Glögi' (right), big. Reviewers' phones show the PR scene; they drop up to (changes + 2) pins, with pinch-zoom and tap-to-remove, then press Approve. The authors' phones show 'Your PR is in review' and a live 'found by 3/8' counter on each of their changes.
(b) Reveal, 20 s: changed objects get diff boxes (green = added, red = deleted, yellow = changed) with the author's name. Then every reviewer's pin rains onto the picture as a heatmap, and each change gets its % found and a verdict stamp: 'Too obvious' (over 75%), 'Perfectly sneaky' (25-75%), 'Nobody reviews like that' (under 25%). Callouts: the most-pinned untouched object ('Everyone blamed the cat. The cat is innocent.') and anyone who pinned nothing ('LGTM, approved without reading').
AFTER THE LAST PR (30 s): 'Merging all PRs to main...' applies every change at once, the TV shows the chaotic merged office, then the scores. With only 2-3 teams there's time for a second scene (Santa's webshop UI).
SCORING: reviewers +100 per change found and -25 per wrong pin ('nitpick'). Authors, per change: +200 if perfectly sneaky, +50 if too sneaky, 0 if too obvious, credited to whoever made the commit (both people in a merge conflict). Team totals are shown for bragging; points are individual.

**Phone:** COMMIT: the scene fills the screen. Tap an object for a bubble menu (move/recolour/swap/delete), use the '+' tray to add an item, and watch 'commits left: 2'; teammates' changes are marked with their initials. REVIEW: the PR scene, where you tap to drop numbered pins (pinch-zoom, tap a pin to remove it), with a pin counter and an Approve button. While your own team's PR is in review, you see your changes with live found-by counters (you'll gloat or despair). After the reveal: '+300: you found 3 of 6, and your duck was perfectly sneaky'.

**TV:** COMMIT: main, big, with per-team commit counters and typing sounds. REVIEW: a large side-by-side of main and the PR, a timer and 'reviews in: 9/12'. REVEAL: animated diff boxes with author names, then the pin heatmap fading in, then % found and a verdict stamp on each change, plus the innocent-cat and approved-without-reading callouts. PAYOFF: every PR merged into one absurd office (three ducks, a gold cat, the calendar on 24, a bug on every screen), then the scoreboard.

**8 to 16 players:** Teams of 3-5. 8 players: 2 teams of 4, 2 commits each, 8 changes per PR, two reviews, about 3.5 min (add the webshop scene for about 6 min). 12: 3 teams of 4, about 4.5 min. 16: 4 teams of 4 with a team budget of 6 commits (first come, first served), four reviews, about 5.5 min. Everyone outside the authoring team reviews each PR (4 to 12 reviewers), so the heatmap gets funnier in a bigger room.

**Developer angle:** Pull requests, LGTM, red/green diffs, nitpicks (a wrong pin costs 25 points), merge conflicts when two teammates touch the same object, the reviewer who approves without reading, and a final merge to main that breaks everything. The webshop variant uses real UI bugs: a 'Chirstmas' typo, a greyed-out Buy button, a wrong decimal comma, a mirrored product photo, a cart badge jumping from 1 to 7.

**Inclusivity:** No writing and no drawing. Everyone played spot-the-difference as a kid, and designers and QA people usually beat the developers at it, which flips the usual hierarchy nicely. Teams are mixed. The big side-by-side on the TV does the heavy lifting, so small phones and weaker eyesight matter less, and pins have a generous hit radius. Text in the scenes is minimal, so a second language isn't a barrier.

**Risks:** The phone scene editor is the biggest build: hit-testing, a bubble menu, dragging, and a shared scene model rendered identically on the TV and phones (a scene.js alongside draw.js). Small objects are fiddly on phones, so reviewers mostly look at the TV and pin roughly; use a hit radius of about 8% of the width plus pinch-zoom. The 'sneaky but not invisible' rule has to be on the explainer, or teams just delete the tree. Reviews are sequential, so the authoring team only watches for about 45 s (the live found-by counters keep that fun). A team that commits nothing gets an 'empty PR' gag, and scoring must handle zero changes. Art: about 30-40 objects plus look-alike variants, of which the 10 existing stamps cover only part. Showing teammates' commits live needs a live channel beyond the one-shot api.ask.

**New phone views:** scene-edit: object scene from a shared JSON model [{id, type, x, y, colour, variant}] with tap for move/recolour/swap/delete, an add tray, a commit limit and teammates' commits shown live, pin: tap-to-pin up to K numbered markers on an image, with pinch-zoom, remove and submit, author-watch: your own changes with live found-by counters

**Sample content:**
- Base scene 'The office, 23 December': tree with 8 baubles, two monitors, rubber duck, coffee mug, cat on the keyboard, window with snow and a reindeer outside, wall calendar on 23, server rack with blinking LEDs, 'Ship it' poster, pile of presents, sticky notes
- Base scene 'Santa's webshop': logo, menu, three product cards (sled 499 €, wool socks 9,99 €, coal 0 €), Buy buttons, cookie banner, footer
- Base scene 'The workshop line': elves at a conveyor belt, gift tags, a broken robot toy, a clock, a 'Days since last incident: 0' sign
- Good sneaky changes: one bauble red to gold; the duck moves onto the monitor; coffee swapped for glögi; calendar 23 to 24; one reindeer antler deleted; a tiny bug added to the second screen
- Webshop changes: the Buy button greyed out; '9,99 €' to '99,9 €'; 'Christmas' to 'Chirstmas'; the sled photo mirrored; cart badge 1 to 7
- Calibration examples on the explainer: 'deleted the tree' (too obvious) and 'moved a snowflake 2 mm' (too sneaky); the editor's minimum move distance prevents truly invisible changes

## C28 Memory Leak
*visual* · about 6 min · energy medium · writing none · effort M · sensitive to lag: no

The TV flashes a Christmas pixel picture for six seconds while the whole room stares at it. Only then does each phone reveal which 8x8 piece you have to repaint from memory. The TV rebuilds the picture live from everyone's pieces, then puts 'what we remembered' next to the original with a git-style red/green diff. The last round is pair programming: the navigator sees the piece, the driver paints it blind, back to back. No writing, no voting, and drawing skill doesn't matter because it's a chunky pixel grid.

**Flow:** Explainer (TV, 10 s): 'LOOK at the TV and remember the picture. Then repaint the piece your phone gives you.'
ROUND 1 'Cold cache' (about 1:30):
0:00-0:03 phones say 'Look at the TV!' while the TV counts down 3-2-1.
0:03-0:09 the TV shows the full picture (32x32 at 16 players) with a draining bar. Phones stay blank, so there's nothing to screenshot.
0:09-0:49 the TV switches to an empty grid with each tile labelled by its painter's name. Each phone shows 'Your piece: row 2, column 3' with a mini locator map, an empty 8x8 grid and the 8 Draw colours (tap, drag, fill, undo). Tiles stream to the TV live, so the picture re-emerges, wrongly, in front of everyone ('your beard doesn't meet mine!').
0:49-1:30 REVEAL: the room's version fills the screen, the original slides in beside it, then a diff overlay blinks the wrong pixels in red and green. 'Memory integrity: 64%'. The three best tiles get named ('Cache hit! Liisa, 97%'); the worst tile appears anonymously as 'Biggest leak'.
ROUND 2 'Cache refresh' (about 1:30): a harder picture and a 5-second flash. Twenty seconds into painting the TV shouts 'REFRESH!' and re-flashes the original for 1.5 s (phones vibrate 'LOOK UP NOW'), and the whole room's heads snap up at once.
ROUND 3 'Pair programming' (about 2:00): random pairs across roles stand back to back. The navigator's phone shows the piece the whole time with A-H / 1-8 coordinates; the driver's phone shows the empty grid with the same labels. Talking only, 50 s of painting. Reveal as before, plus 'best pair'.
FINALE (10 s): a gallery of the three remembered pictures beside the originals, saved as a PNG 'office Christmas card'.
SCORING: per tile, points = 300 x accuracy squared (100% = 300, 80% = 192, 50% = 75). In the pair round both partners get the pair's score. If the whole picture is at least 75% right, everyone gets +100 ('No leaks today').

**Phone:** 'Look up!' screen (with vibration), then the tile locator (a small map of the picture with your square highlighted), then the 8x8 grid editor with big cells (about 40 px), 8 colour swatches each with a symbol, a fill tool, undo and a countdown. After the reveal: your tile next to the original tile, your accuracy and your points, shown only to you. Pair round: the navigator sees a big, labelled, read-only tile and 'DESCRIBE IT, DON'T SHOW IT'; the driver sees the labelled empty grid.

**TV:** The flash picture, full screen with a draining bar. Then a live grid of name-labelled tiles filling in as people paint, which is the room's main thing to watch. REVEAL: the remembered picture and the original side by side, a toggling diff overlay in git colours, a big 'Memory integrity %', 'Cache hit' awards for the top three and an anonymous 'Biggest leak'. The pair round adds 'best pair'. PAYOFF: the gallery of three remembered pictures next to their originals, which is where the biggest laugh usually lands.

**8 to 16 players:** The picture is a grid of 8x8 tiles, four tiles wide, with ceil(N/4) rows: 8 players gives 32x16 (landscape), 12 gives 32x24, 16 gives 32x32. Author each picture at 32x32 with a 32x16 crop. Leftover tiles (say, at 10 players) are painted by 'the intern bot' at about 70% accuracy plus random noise, which doubles as comic relief. Pair round: N/2 pairs, so a 16x16 picture at 8 players and 32x16 at 16; an odd player joins a pair as a second driver (the better tile counts).

**Developer angle:** Memory leak, cache hit/miss and cache refresh; a red/green diff of the picture; an 'integrity check' score; pair programming with real driver and navigator roles; chess-style A1-H8 coordinates for the navigator (developers will instinctively say 'row C, columns 4 to 6, red'). The intern bot paints the leftover tiles badly.

**Inclusivity:** No writing, and the pixel grid makes everyone equally clumsy, so drawing skill doesn't matter. Big cells. The palette is colour-blind-friendly, with distinct brightness and a symbol on each swatch, in the navigator view too. The pair round can be spoken in Finnish or any language. Low scores stay private (the worst tile is anonymous), random pairs mix juniors with managers and sales with backend, and it all works seated.

**Risks:** Difficulty is a guess (6 s flash, 8x8 tiles, 8 colours), so playtest with tipsy colleagues and consider dropping to 6 colours. Someone can photograph the TV during the flash, which only spoils their own fun. The live mirror lets people copy context from neighbours. That's intended ('collective false memory'), but it softens the memory challenge. Pictures must stay recognisable at 32x16 for small rooms, so hand-author the pixel art rather than auto-quantising photos. Accuracy is individual skill and tipsy people will score low; the stakes are small and the misses are the funny part. The pair round is loud and may drown the TV audio. api.ask takes one answer per player, so the live mirror needs a separate 'live' message type (or skip the mirror in version 1 and reveal tiles at the end).

**New phone views:** pixel: WxH grid editor (tap/drag paint, fill, undo) using Draw.COLORS, with optional A-H / 1-8 labels; streams partial state to the TV for the live mirror, look-up: a phone-side cue screen with vibration that tells people to look at the TV, timed on the phone, tile locator: a mini-map showing which piece of the picture is yours, pair views: navigator (labelled reference tile, read-only) and driver (labelled blank grid)

**Sample content:**
- Santa's face: red hat, big white beard, rosy cheeks (Round 1, easy)
- A Christmas tree with a star, baubles and three presents
- A rubber duck in a Santa hat sitting on a keyboard
- The Mona Lisa wearing a Santa hat (public-domain painting, pixelated)
- Munch's The Scream in front of a red '500 Internal Server Error' sign (public domain)
- A reindeer wearing VR goggles
- A sauna in the snow with a wreath on the door and a cloud of steam
- A 1990s brick phone playing Snake, wrapped in tinsel

## C29 Needs More Context
*visual* · about 5 min · energy calm · writing light · effort M · sensitive to lag: no

Everyone gets a canvas with a hole in the middle and uses stamps to build whatever the hole is part of: a window, a monitor, a snow globe, a reindeer's eye. No drawing skill needed. The TV nests everyone's worlds inside each other and plays one long, continuous zoom-out through the whole room's imagination, with live emoji reactions floating up the screen. In round two you build around someone else's world on purpose. It ends, naturally, in a stack overflow. This is the pack's calm, wow-factor art round.

**Flow:** Explainer (TV, 10 s): 'Your canvas has a hole. What is it part of? Build the world around it, then we zoom out through all of you.' A 3-second demo zoom plays (window, then cabin, then snow globe).
0:10-1:25 BUILD R1 (75 s): the phone shows a square canvas with a dashed '?' hole in the centre (a third of the width, can't be drawn on) and a suggestion chip, 'The hole is... a window', with a dice button to reroll. Tools: the existing stamps plus about 20 new ones (cabin, monitor, desk, server rack, whale, sauna, sleigh, elf, cat, picture frame, TV, snow globe, eye, mug, porthole, chimney...), stamp sizes S/M/L, the 8 colours for lines, and an optional 20-character label. The TV shows a 'world factory': one glowing, blurred tile per player that fills in as they stamp.
1:25-2:15 ZOOM R1 (about 3 s per world: about 25 s at 8 players, 50 s at 16): the TV nests every world in a random chain, so each hole contains the next whole world, and plays one continuous zoom-out from the innermost. Each creator's name and label fade in as their layer completes. Phones turn into a reaction pad (laughing, mind-blown, heart-eyes, Christmas tree), and reactions float up the TV like a live stream, credited to the world on screen. Ending: the last world zooms out into a pre-made frame, this very TV in this very office, then the camera dives back into the TV's screen and the chain starts again. 'RangeError: Maximum call stack size exceeded.' Stop.
2:15-3:15 BUILD R2 (60 s): each phone now shows someone else's R1 world already sitting in the hole (a random derangement, never your own). 'Give it the bigger picture, on purpose.'
3:15-4:35 GRAND ZOOM (about 2.5 s per world: about 40 s at 8 players, 80 s at 16): the chain alternates an R2 world, the R1 world it was built around, the next R2 world, and so on, so every other transition makes sense and every other one is surreal. Reactions as before.
4:35-4:55 AWARDS: most laughs 'Best context', most mind-blown 'Didn't see that coming', most heart-eyes 'Prettiest world', most trees 'Most Christmas'. Where the browser supports it, the host can download the grand zoom as a video for the company chat.
SCORING (deliberately soft): +10 per reaction your world receives, with at most 3 counted per reactor per world; each award is +150. Reactions are positive-only.

**Phone:** R1: the existing blank-paper draw view with a hole mask, a suggestion chip with reroll, the stamp tray, colours, undo and an optional label. R2: the same, with another player's world rendered inside the hole. During the zooms: four big reaction buttons with a small haptic buzz; eyes stay on the TV. Afterwards: 'Your worlds got 23 laughs and 9 mind-blowns'.

**TV:** The world factory (blurred tiles lighting up as people build), then a continuous exponential zoom (each world pre-rendered once to a 1024 px offscreen canvas, at most three layers drawn per frame), name and label captions per layer, reaction bursts, the recursion-gag ending with a fake stack trace, and an awards screen replaying the winning worlds.

**8 to 16 players:** One chain holds everyone, so the zoom length grows linearly: at 8 players about 25 s (R1) and 40 s (R2), using about 3 s per world for small rooms; at 16 about 50 s and 80 s. Past about 18 worlds per chain, split it into two reels. No teams, so odd counts don't matter. Bots can submit random stamp scenes for testing.

**Developer angle:** 'Needs more context' is the comment every developer has left on a ticket or a Stack Overflow question. Round one is random nesting, the ending is infinite recursion and a stack overflow, and the stamp set includes 'containers all the way down' (a whale carrying containers). Suggestion chips include 'the hole is a Kubernetes pod', 'the 0 in a 404 page' and 'a terminal window'. It also reuses the pack's drawing format: worlds are op lists that Draw.render paints at any scale, so nesting is just scaling.

**Inclusivity:** Stamps and suggestion chips mean nobody has to draw or come up with an idea from nothing, and labels are optional. Every player's world gets its moment on the big screen with their name. Reactions are positive-only, so nobody can lose badly. It works seated, needs almost no English, and the quieter, artistic guests often shine in it.

**Risks:** Empty or lazy worlds: the TV fills a blank canvas with the suggestion chip's default scene, so the chain never breaks. Crude freehand doodles on the big screen: offer a stamps-only mode and a host skip. Long zooms can cause mild motion sickness or boredom, so use eased motion, 2.5-3 s per layer and under about 90 s per reel. Reaction points are a popularity contest, so keep them soft. Random nesting in R1 can feel incoherent; that's the joke, and R2 adds intent. Rendering needs pre-rendered layers to hold 60 fps on the TV laptop. It has the lowest competitive tension of the five, so schedule it after a loud round. It needs about 20 new frame-like stamps (window, monitor, snow globe, porthole, TV, picture frame...). Reactions are many live inputs per player, not one api.ask answer.

**New phone views:** draw template 'hole': the blank paper with a masked centre square, optionally showing another drawing rendered inside it (Draw.render at one-third scale), suggestion chip: a one-line prompt with a reroll button, react: an emoji reaction pad sending {emoji, layer} as live inputs, many per player

**Sample content:**
- 'The hole is a window': a log cabin wall with a fireplace, stockings and a sleeping cat
- 'The hole is a monitor': a developer's desk at 3 a.m. with energy drinks, a rubber duck and sticky notes
- 'The hole is a snow globe': it sits on Santa's office shelf next to a 'World's best boss' mug
- 'The hole is a reindeer's eye': a reindeer staring in horror at a burning server rack
- 'The hole is the 0 in a 404 page': a 'Santa not found' error page
- 'The hole is a sauna stove door': a Finnish sauna with steam, a wreath and three people in towels
- 'The hole is a Kubernetes pod': a whale carrying containers past the North Pole
- 'The hole is a cup of glögi': a Christmas market stall by a river
- 'The hole is a chimney': a rooftop with Santa's legs sticking out

## C30 Pour Request (the glögi pipeline)
*physical* · about 6 min · energy high · writing none · effort L · sensitive to lag: no

A glögi bucket brigade. Every phone is a bowl of mulled wine and each team is a pipeline of elves. You tip your phone to pour into the next elf's bowl, and they have to hold theirs flat to catch it. Spills splash onto the TV floor as failed builds. The team that gets the most glögi into Santa's mug wins. It's loud and physical with no reading, so it works as an opener or as a wake-up after one of the writing rounds.

**Flow:** 0:00-0:20 Rules card on the TV. Phones show 'Tap to pick up your mug' (that tap asks for motion access), then a tilt test where the glögi sloshes. 0:20-0:45 Teams and formation: the TV draws each team's pipeline with names, and each team stands in a snake or semicircle so every elf faces the one they pour into. The host taps GO (it auto-starts after 30 s). 0:45-1:15 Practice pour with a slow kettle, unscored. 1:15-2:45 HEAT 1 (90 s): the kettle fills the first bowl whenever it is held flat. Each elf pours downstream, and the last elf pours into Santa's mug on the TV. About 60 s in, a siren calls CODE FREEZE: for 5 s any pour spills (with 1 s grace for lag). 2:45-3:15 Deployment report and a slow-motion replay of the worst spill. 3:15-3:30 ROLLBACK: the pipeline order reverses, and everyone turns round to face their new downstream elf. 3:30-5:00 HEAT 2 (90 s): the kettle runs 1.5x faster, with two code freezes and one hotfix almond that rides along in the glögi. 5:00-5:40 Final report, awards and points. Scoring: the litres each team delivers decide the placing. Every member of the 1st team gets +500 and the 2nd +250; with 3-4 teams it's 500/300/150/0. Each elf also earns 1 point per 10 ml they pass on without spilling (capped at 300). If a team gets the almond to Santa unspilled, each member gets +100.

**Phone:** Setup: one tap to enable motion, then the tilt test. Play: a full-screen top-down view of a bowl of glögi. The liquid surface tilts with the phone locally at 60 fps, so there is no network lag. The fill level comes from the TV about 10 times a second. You hold the phone flat on your palm, point its top edge at your downstream elf and tip it forward to pour. The flow grows with the angle past about 30 degrees. Within about 15 degrees of flat counts as ready to catch. Top strip: 'Next: Sanna (TEST): READY / NOT FLAT / FULL'. Bottom strip pulses 'Mikko is pouring into you: HOLD FLAT!'. Android phones buzz when glögi lands (iOS has no web vibration). Fallback when motion access is denied or missing: a big hold-to-pour button. You count as always flat but pour at half speed. Between heats the phone shows your stats (poured, caught, spilled) and your new stage after the rollback.

**TV:** Rules card (10 s): 'Your phone is a bowl of glögi. Point it at the next elf and TIP to pour. Catching? Hold it FLAT. Most glögi into Santa's mug wins. Spills = failed builds. Drinks down!' During heats there are two to four horizontal pipelines. Every bowl is labelled with its elf's name and a stage (commit, lint, test, build, staging). Glögi arcs between the bowls. Spills splash and leave a growing puddle under whoever spilled. Santa's giant mug fills at the end, with a sleigh-bell ding per decilitre, and CI badges flick red on each spill. Sound: glugging that follows the flow, splats, the code-freeze siren, and a cheer at the end. Payoff: each team gets a parody CI run summary (litres delivered and spilled, change failure rate, 'mean time to glögi'). Then come awards (leakiest elf, smoothest pour, almond hero) and a slow-motion replay of the worst spill, rebuilt from the recorded state and set to dramatic music.

**8 to 16 players:** 8 players: 2 teams of 4. 9-11 players: two teams of unequal length. The shorter one gets a 'CI bot' bowl on the TV that pours perfectly but slowly, so both pipelines have the same number of hops. 12-16 players: two long teams of 6-8, which gives the most chaos and is the recommended setup, or 3-4 teams of 4 (the TV layout handles up to 4 lanes). Everyone is pouring or catching the whole time. If a phone goes quiet for 8 s because its owner went to the bar, the pipeline routes round it and the TV says 'NODE DOWN: REROUTING'.

**Developer angle:** The whole round is a CI/CD pipeline. The stages are named lint, test, build, staging and prod. Spills are failed builds and a full bowl is backpressure. The siren is a code freeze, heat 2 is a rollback, and an absent elf is a node that gets routed round. The results come as a parody CI run summary with a change failure rate and 'mean time to glögi'. Non-developers just pour mulled wine and never need to get the jokes.

**Inclusivity:** Nobody needs to read, write or speak English once the rules card has been shown. It is one-handed and works seated in a row of chairs. Developers have no edge over anyone else. Spilling is funny rather than shameful, which suits tipsy players. Phones without motion access get a button fallback. The TV shows names as well as team colours, for colour-blind players. Someone with a hand tremor is at a slight disadvantage, so keep the 'flat' tolerance generous.

**Risks:** (1) iOS only asks for motion access in response to a tap, and a 'Don't Allow' is hard to undo mid-party. Explain before asking, and keep the button fallback. (2) Motion sensors need HTTPS. That's fine through the tunnel or Slopfest, but this round won't work at the plain http:// LAN address the TV prints when it runs on localhost. (3) Tipping sideways can auto-rotate the screen. Use forward tilt only, and a layout that survives rotation. (4) Real spills: people will 'pour' with a real glögi in the other hand, so the rules card says 'drinks down'. (5) The TV is authoritative, so fill levels lag 50-300 ms. The liquid hides that well, but keep the flat and pour thresholds forgiving. (6) One distracted elf can stall a pipeline. Rerouting helps, and peer pressure does the rest. (7) It needs new plumbing. api.ask() collects one answer per player, so this round needs a live channel: about 10 orientation updates a second from each phone, and fill-level updates back to the phone without re-rendering its view. The first sensor round pays for this, and the others reuse it. (8) Two snakes of 8 need floor space. (9) Browsers keep the TV page silent until it gets one click or key press, and the host starts rounds from a phone. Add 'click to enable sound' to the TV lobby.

**New phone views:** sensors: one-tap motion permission and tilt self-test, shared by every motion round, mug: live tilt-to-pour bowl with local slosh, TV-driven fill level, upstream and downstream status strips, and a hold-to-pour fallback

**Sample content:**
- Pipeline stage labels: commit -> lint -> test -> build -> staging -> PROD (Santa's mug)
- CODE FREEZE (siren): for 5 seconds any pour spills on the floor
- FRIDAY DEPLOY: the kettle runs at double speed for 10 seconds
- HOTFIX ALMOND: an almond drops into the kettle and rides along in the glögi. Get it to Santa unspilled for +100 per team member
- ROLLBACK: the order reverses between heats. Turn around and face your new downstream elf
- NODE DOWN: REROUTING, shown when an elf's phone goes quiet for 8 s
- Report lines: 'Build #2412 passed: Santa received 1.8 L', 'Leakiest elf: Pekka, 3 dL on the floor, incident report filed', 'Mean time to glögi: 4.2 s', 'Change failure rate: 23%'

## C31 Joulurauha (Christmas Peace)
*physical* · about 5 min · energy high · writing none · effort M · sensitive to lag: no

Turku declares Christmas Peace every Christmas Eve; this round declares it in the office. The Peacekeepers hold their phones flat on an open palm and keep a straight face. Meanwhile the Grinches try to crack them with jokes, faces and dances, plus a soundboard that fires dev-life sounds and fake notifications on the TV. The phone's gyroscope is the judge: a giggle-wobble blows out your candle. Then the teams swap. It's a laugh-out-loud middle round.

**Flow:** 0:00-0:20 Rules card. Phones: tap to enable motion. The teams are split into Peacekeepers and Grinches. 0:20-0:40 The Declaration: a fanfare and a parody proclamation. The Peacekeepers hold still for 5 s, which calibrates each phone to its owner's natural hand shake. 0:40-1:40 PEACE 1 (60 s): the Grinches attack with jokes, faces, dances, the soundboard, fake notifications and dare cards. No touching. 1:40-2:00 Verdict. 2:00-2:15 The teams swap roles, with a quick recalibration. 2:15-3:15 PEACE 2 (60 s). 3:15-3:35 Verdict. 3:35-4:35 Optional SUDDEN PEACE: everyone holds a candle while the TV itself escalates the chaos and the threshold tightens every 10 s. Whoever goes out gets the soundboard, and the last candle standing wins. 4:35-5:00 Final points. About 5 min (4 without the finale). In the team rounds nobody is eliminated: a candle that goes out relights after a 5 s penalty once you hold still for 2 s. Scoring: each team member gets up to 400 points, 4 per percent of the team's possible candle-seconds kept. A Peacekeeper who never breaks gets +100. A Grinch gets +50 for each break that comes within 1.5 s of one of their sounds (capped at 200). The Sudden Peace winner gets +200.

**Phone:** Setup: tap to enable motion. Peacekeeper: a full-screen candle whose flame reacts to your hand at once (the phone computes it). A small wobble makes it flicker as a warning. A real wobble (a laugh, a snort, a flinch) puts it OUT, with smoke and 'PEACE BROKEN'. It relights after 5 s once you hold still for 2 s. A phone that is too still, because it's parked on a table or knee, dims the flame: 'Hold it, don't park it.' Grinch: a 3x3 soundboard (each player has a cooldown of about 4 s), a 'Notify' button that pops a random fake notification on the TV, and a 'Dare' button that shows a dare to perform. Between rounds: your candle-seconds, or the breaks you caused.

**TV:** Rules card (10 s): 'PEACEKEEPERS: phone flat on your palm. Don't move. Don't laugh. GRINCHES: make them crack. No touching!' The Declaration: a fanfare and captions, read aloud by speech synthesis where the browser has a voice. During play: a row of named candles (lit, flickering, out), a team peace meter and the countdown. Grinch sounds play through the speakers with a caption of who played what, fake notifications slide in as pop-ups, and every break gets a gavel bang and a verdict line. Optionally, a live 'oscilloscope' of each Peacekeeper's gyroscope trace for the nerds. Payoff: a verdict screen with the team's candle-seconds, 'Stone face of the year', 'Glass jaw' (first to crack) and the Grinch MVP sound (most breaks within 1.5 s of being played).

**8 to 16 players:** 8 players: 4 Peacekeepers against 4 Grinches. 16 players: 8 against 8, and 8 candles fit comfortably on the TV. An odd player becomes an extra Grinch. The timings are the same at any size, and nobody waits: both teams are busy in every round.

**Developer angle:** The soundboard and notifications are pure developer life ('PROD IS DOWN (jk)', 'Rudolph force-pushed to main', 'Your PR has 47 comments', 'Quick question?'). The declaration threatens punishment 'according to the statutes of the main branch'. The optional gyroscope oscilloscope shows a still hand next to a snort. Non-developers get reply-all storms and rejected expense claims, and everyone understands 'don't laugh'.

**Inclusivity:** No reading or language is needed; Grinches can joke in Finnish. It works seated. Shy Grinches can just press sounds or read out a dare card instead of performing. Per-player calibration and a forgiving threshold mean a hand tremor doesn't count against anyone, and everyone may rest an elbow. There is a strict no-touching rule. Mixed teams put managers and juniors on both sides; a junior heckling the CTO is half the fun, as long as the host sets the tone.

**Risks:** (1) Heckling can go too far, into touching or personal digs. Put 'No touching, no personal jokes' on the rules card, and keep the soundboard PG. (2) Some people hate being stared at. The 60-second windows and the team format soften it, and anyone may sit out and still use the soundboard. (3) The threshold decides whether it's fun: too strict and breathing knocks people out, too loose and nobody breaks. Calibrate per player and playtest with a couple of tipsy colleagues. (4) Cheating by parking the phone: detect the missing hand tremor. (5) Like any sensor round, it needs motion access and HTTPS; it shares the sensors gate and the live channel with Pour Request. (6) Soundboard spam turns to noise: use per-player cooldowns and play at most two sounds at once. (7) Speech-synthesis voices vary between browsers; captions plus the fanfare are the fallback. (8) The TV needs the one-time click to unlock sound. (9) Family resemblance: motion-threshold knockouts exist in Johann Sebastian Joust. This round is no-contact, humour-driven and team-swapped, with no music-tempo rule. (10) The real declaration is a solemn Turku tradition going back to the Middle Ages, so keep the parody affectionate.

**New phone views:** candle: stillness monitor with per-player calibration, flicker, out and relight states, and detection of a parked phone, soundboard: a grid of sound buttons with cooldowns, plus Notify and Dare buttons

**Sample content:**
- Parody declaration: 'Hear ye! Christmas Peace is hereby declared upon this office. Whosoever disturbs it by giggle, wobble or snort shall be punished under aggravating circumstances, according to the statutes of the main branch.'
- Soundboard: a generic incoming-call ringtone, the Nokia tune at 3x speed, a goat scream (Joulupukki literally means Yule goat), a dial-up modem, a sad trombone, a cat bringing down the Christmas tree, 'quick question…', a slowed-down demonic HO HO HO, keyboard rage
- Fake notifications: 'PROD IS DOWN (jk)', 'Boss: got 5 min? nothing serious', 'Rudolph force-pushed to main', 'Santa requested changes on your wish list (47 comments)', 'Expense rejected: glögi is not a business expense', 'Re: Re: Fwd: please remove me from this list'
- Dare cards: 'Stare silently from one metre away', 'Explain blockchain with total confidence', 'Slow-motion interpretive dance: a failed deploy', 'Your best reindeer impression', 'Whisper: it works on my machine'
- Verdicts: 'Mikko: peace broken at 0:07. Cause: snort. Sentence: one lump of coal.' and 'Anna: 60 of 60 seconds. Finnish poker face confirmed.'

## C32 Race Condition (load the sleigh together)
*bookends* · about 3 min · energy high · writing none · effort S · sensitive to lag: yes

The old improv warm-up 'count to twenty as a group', recast as a distributed-systems bug. The room has to load N presents onto Santa's sleigh in order. Everyone taps once, with no turns and no talking. If two elves commit at the same moment, that's a merge conflict: the sleigh tips over and everyone starts again. It's one button and about a minute of the whole room holding its breath, staring at the TV and then bursting out laughing, all on the same side. (Finns are world champions of comfortable silence; finally there's a sport for it.) It recurs as a thread through the night: release 1 is forgiving, release 2 is stricter, and an optional Christmas Eve release in the finale lets the whole room win together.

**Flow:** Each release takes about 75 s (hard cap 90 s):
0-10 s Rules on the TV. The phones show a big COMMIT button that unlocks after 3-2-1.
10-80 s Attempts. On each tap, a present with the committer's ornament lands on the sleigh and the counter goes up. If two or more taps fall inside the conflict window, the TV shows 'MERGE CONFLICT on present #5: Anna and Mikko', the stack topples and 'git reset --hard' types itself. After a 2 s pause, every button unlocks for a new attempt. After 5 s without a tap, the TV shows 'Waiting for:' with the ornaments of everyone who hasn't committed. After 15 s, 'CI bot auto-committed for Jari' keeps it moving.
Escalation, so a release always finishes:
- After 2 failed attempts: 'A senior elf added a mutex'. After each commit, every button locks for 1 s, and taps during the lock bounce off harmlessly.
- After 4 failed attempts: 'The product owner descoped the release'. N becomes N-3.
End: 'SHIPPED. Release 24.12' with confetti, or at the time cap 'Partial rollout: 11/16 presents'.
The thread across the night:
- Release 1, after round 1: the mutex costs nothing.
- Release 2, after round 3: shipping without the mutex pays double.
- Christmas Eve release (optional), in the finale just before the crowning: the whole room on one sleigh. If it ships, the crown screen adds 'and the whole room shipped Christmas'.
Scoring is cooperative:
- Shipping gives everyone on the team +100, or +200 without the mutex.
- A partial rollout gives +5 per present in the best attempt.
- In team mode, the first team to ship gets +50 each.
- Causing a conflict never costs points.

**Phone:** One huge button and nothing to read.
- Ready: a green 'COMMIT' with a gift icon.
- After your tap: grey, 'You loaded present #4. Watch the TV.'
- Mutex: a padlock for 1 s ('Locked, wait').
- Conflict: a red flash, a vibration where supported (Android) and 'Merge conflict! Reset.', then Ready again.
You get exactly one commit per attempt; the phone enforces it and the TV checks it. In v2, the phone also runs a hidden clock sync at the start.

**TV:** The 10-second rule card: 'RACE CONDITION. Load 12 presents onto the sleigh. Everyone taps ONCE. Two at once = merge conflict, start over. No talking.' Live, the sleigh is centre stage, with presents stacking up (ornaments on them) and a huge counter. Each new present hovers as 'pending' for the length of the conflict window before it lands, so a clashing tap that arrives late can still knock it off. On a conflict, the two clashing ornaments bonk together, the stack topples and a terminal line 'git reset --hard HEAD~4' types itself. Banners announce the mutex and the descope. The payoff is a release-notes card: 'v24.12 shipped in 3 attempts · 2 merge conflicts (git blame: Anna, Mikko) · 1 mutex · 0 descopes'. In team mode, two sleighs race side by side ('Team Tabs vs Team Spaces').

**8 to 16 players:** 8-10 players: one sleigh, with N = number of players. 11-16 players: two teams on a split screen, each counting to its own size. Teams come from the Ornament Hash tabs/spaces bit, rebalanced to even sizes (or random). Taps only clash within a team, and the first team to ship gets a bonus, so it's both co-op and a race. The Christmas Eve release is always the whole room on one sleigh, with the mutex on from the start at 13 or more players. Difficulty grows with N because every extra person adds a chance of a clash. The mutex and the descope keep every release finishable in about 90 s.

**Developer angle:** A concurrency bug as a party game: commits, race conditions, merge conflicts, git reset --hard, a mutex added by a senior elf, a product owner who descopes, a CI bot that auto-commits for elves who went to get glögi, and git blame in the release notes. Developers will start shouting about leader election and exponential backoff. The v2 build does NTP-style clock sync over the WebSocket, which is a fun thing to tell the room afterwards.

**Inclusivity:** One button, no language and no knowledge needed, and no individual losers. Within a team it's fully cooperative, and the only blame is a joke line in the release notes, never a points penalty, so juniors and managers are on the same side. Non-developers get it at once because the rule is physical: two at once = crash. The 'Waiting for' list is gentle, and the CI bot rescues anyone who stepped away. It works for tipsy players; better, really.

**Risks:** This is the one latency-sensitive concept, and there are two ways to build it:
- v1 judges clashes by arrival time at the TV with a wide window (about 600-700 ms). With 50-300 ms of jitter, two taps 0.4 s apart can count as a clash or not depending on the network. A laughing room forgives that; a competitive one may argue.
- v2 fixes it for roughly 40 extra lines. Each phone exchanges about 6 ping-pongs with the TV and keeps the sample with the shortest round trip to estimate its clock offset. Taps are then stamped in TV time, and the TV uses a 350 ms window on real tap time.
People will cheat by talking ('I'll go first!'): either embrace it, or rule that 'if Santa hears you, he adds a present'. One distracted person can block a release, hence 'Waiting for' and the CI bot. All 16 people in one count is hard, hence teams and the mutex.
Code: it needs a streaming input next to ask(), meaning per-tap handling as messages arrive and the TV unlocking buttons after a reset. ask() only collects one answer per player and resolves once.

**New phone views:** big button: one tap per attempt, which the TV can lock, unlock and reset live, live input stream: per-tap messages handled as they arrive (an onAnswer callback or a listen() next to ask()), clock sync handshake (v2): ping/pong between phone and TV so taps carry a TV-time timestamp

**Sample content:**
- Rule card: 'RACE CONDITION. Load 12 presents onto the sleigh. Everyone taps ONCE. Two at once = merge conflict. No talking.'
- Conflict banner: 'MERGE CONFLICT on present #5: Anna and Mikko. git reset --hard. Try again.'
- Escalation: 'A senior elf added a mutex. After each commit, everyone is locked for 1 second.'
- Escalation: 'The product owner descoped the release: 13 presents instead of 16. Nobody is happy.'
- Nudge: 'Waiting for: Liisa, Jari, Tero. Everyone commits exactly once.' Then: 'CI bot auto-committed for Jari. He went to get glögi.'
- Release notes: 'v24.12 shipped in 3 attempts · 2 merge conflicts · git blame: Anna (2) · 1 mutex · 0 descopes'
- Team mode: 'Team Tabs shipped in 41 s. Team Spaces is still in code review.'
- Finale variant: 'CHRISTMAS EVE RELEASE. All 16 elves, one sleigh, one minute. Ship it and everyone wins.'

## C33 Code Freeze (the grand finale)
*bookends* · about 5.5 min · energy medium · writing none · effort L · sensitive to lag: no

A three-act finale to replace today's single 'The real Santa is…' scoreboard.
- Act 1, the Elf Awards: every player gets a spotlight and an award computed from what they actually did tonight, and the room earns points by guessing who won the headline awards.
- Act 2, the Final Deploy: everyone may stake some, all or none of their points on one last question about the evening, and the scoreboard re-sorts live.
- Act 3, the Code Freeze: places are revealed from last to first. The last-placed player gets the almond from the Christmas rice porridge (good luck for next year). The winner's ornament flies up to become the star on top of the tree, every phone in the room lights up, and the TV declares a code freeze in the spirit of Turku's Declaration of Christmas Peace.

**Flow:** Optional set-up: after round 3, the between-rounds scoreboard goes dark ('Code freeze: no more status updates'), so nobody knows the standings going into the finale.
Act 1, Elf Awards (2-2.5 min):
- 4 headline awards, about 20 s each. The TV shows the award and the stat but not the name ('FASTEST FINGERS: caught the falling star in 187 ms'). Phones show 4 candidates as ornaments with names: the winner plus the three closest runners-up. Players have 8 s to guess. After a drumroll comes the spotlight: the winner's ornament, name and stat, and one thing they made tonight (their sweater, their best-voted line or their chain), for 5 s. The winner's phone turns gold ('You're on the TV!'). Correct guessers get +100.
- Honourable mentions: 2 awards per screen, about 4 s each, until every remaining player has had theirs. Each phone flashes gold while its owner is on screen.
Act 2, Final Deploy (about 1.5 min):
- The full scoreboard (all players, two columns at 16), drawn as a deployment pipeline. The TV names only the topic ('The question is about: the ornament tree').
- Phones: stake 0% (stay safe), 25%, 50% or ALL IN, 12 s. Anyone below 400 points stakes as if they had 400, so the bottom half has something to play for.
- The TV reveals all stakes as stacks of presents, with 5 s of 'Anna went ALL IN'. Then the question: 4 options, 15 s.
- The answer, then the scoreboard re-sorts with animated overtakes from the bottom up (15 s).
Act 3, Code Freeze (about 45 s):
- Places from last to 4th drop onto the lower branches in quick bursts. Last place gets the almond: 'Whoever finds the almond in the porridge has good luck. 2027 is your year, Jari.' Then 3rd, 2nd and 1st, each with a drumroll.
- The winner's ornament flies to the top as the star: 'Joulupukki 2026: Anna'. All phones pulse warm gold. The winner's phone goes bright gold with a crown and 'Hold it up!' so the room can find them, and the others show 'Cheer for Anna' with a crown.
- The closing declaration types out on the TV (wording in the samples), then 'Hyvää joulua!'

**Phone:** Act 1: a choice of 4 people drawn as ornaments with names, which are bigger targets than a text list. Then 'Correct! +100' or 'Nope: Anna'. After the reveal of your own award, the phone flashes gold full-screen with the award title, and people will show it to their neighbours.
Act 2: four stake buttons that show what's at stake ('ALL IN: 1450 → 0 or 2900'). Then a 4-option question (names, numbers or ornament pictures), then a result card.
Act 3: a celebration screen with a slow warm pulse, gold and a crown for the winner, and your own final result ('You finished 7th of 16. Hyvää joulua!').

**TV:** The 10-second explanation for Act 2: 'FINAL DEPLOY. Stake some, all or none of your points on one last question. Right: you win your stake. Wrong: you lose it.'
The awards look like an awards show: a spotlight cone, the big ornament, the stat in a monospace 'metrics' font, and a replay of the winner's sweater or best line.
The Final Deploy scoreboard is a pipeline with present stacks, and overtakes animate as ornaments swapping places.
The crowning reuses the Ornament Hash tree if there is one; otherwise it's a plain tree with today's baubles. Everyone hangs at a height by rank, and the winner becomes the star. If the room shipped the Christmas Eve release (Race Condition), the crown screen adds 'and the whole room shipped Christmas together'.

**8 to 16 players:** One award per player, always.
- 8 players: 4 headline awards and 4 honourable mentions (about 1.5 min).
- 16 players: 4 headline awards and 12 mentions, 2 per screen (about 2.5 min).
The award engine needs at least 16 award types plus affectionate fallbacks, assigned greedily so nobody gets two. The final scoreboard shows everyone; today's shows only the top 8, which is the wrong thing for a finale. Stakes and the question are simultaneous, so they take the same time at any N. The total is about 4.5 min at 8 players and 5.5-6 at 16. If the night runs long, skip Act 2 and turn the mentions into a 20 s montage.

**Developer angle:** The finale is a release. The scoreboard is a deployment pipeline, and the wager is 'everything you have is in staging; do you push to production?'. The awards read like a metrics dashboard built from the evening's real telemetry (p50 reaction time, votes per round, git blame for merge conflicts), and the night ends with a code freeze until Epiphany. Developers will immediately want to audit how the awards were computed.

**Inclusivity:** Everyone gets a named, positive moment on the big screen, including whoever came last (they get the almond and good luck). That matters at a company party where juniors and managers share one scoreboard. Awards are affectionate, never 'worst at'; 'Last-Minute Deployer' is as far as the teasing goes. There is no writing, and the choices are short, with ornament pictures instead of long text. The final question is about the evening everyone shared, not trivia that favours developers. The Christmas Peace parody is very Turku; for a non-Finnish room, close with 'Code freeze is now in effect. Happy holidays.'

**Risks:** The biggest cost is telemetry. Every round has to log stats per player (votes received, answer speed, last-second submits, interlude results) through something like api.stat(pid, key, value). The award engine needs tie-breaks and fallbacks for when interludes were skipped. Generated questions can come out odd (for example, a tie on the true answer), so keep a pool of evergreen fallback questions. ALL IN can wipe out the leader after a great night. That's the drama, but keep 'stay safe' always visible, and consider capping stakes at 50% for a gentle room. Some Finns hold the Christmas Peace declaration dear, so keep the parody a gentle nod rather than a mockery. Length is the other risk (see scaling). The phone light show is a simultaneous pulse, not a frame-perfect wave, so latency doesn't matter; don't promise a stadium wave without clock sync.

**New phone views:** person choice: a choice whose options are players drawn as ornaments with names, stake picker: a choice whose labels are computed per player, celebration: a full-screen glow and pulse, gold with a crown for the winner, plus the player's final place, spotlight flash: a short full-screen gold 'You're on the TV' while the player's award is shown

**Sample content:**
- Headline award: 'FASTEST FINGERS: caught the falling star in 187 ms (median of 3)'
- Headline award: 'CROWD PLEASER: 14 votes received tonight, more than anyone'
- Headline award: 'SNOWFLAKE SERVER: disagreed with the room on 5 of 6 onboarding questions'
- Mentions: 'GIT BLAME: caused 3 merge conflicts loading the sleigh' · 'LAST-MINUTE DEPLOYER: submitted with under 3 s left, 3 times' · 'KINGMAKER: voted for the winner in every round' · 'STAMP COLLECTOR: 41 stamps on one sweater' · 'THE NOVELIST: longest answers of the night'
- Final Deploy question: 'How many elves accepted all cookies tonight?' 7 / 9 / 11 / 13
- Final Deploy question: 'Which of these is the room's consensus ornament?' (4 ornament pictures)
- Final Deploy question: 'Whose candle came closest to 7.00 seconds?' (4 ornaments with names)
- Evergreen fallback: 'How many reindeer pull Santa's sleigh, counting Rudolph?' 8 / 9 / 10 / 12
- Almond line: 'Whoever finds the almond in the porridge has good luck. This year it's Jari's. 2027 is your year.'
- Closing declaration: 'Code freeze is hereby declared. Whoever deploys to production before Epiphany shall be on call alone, without glögi. Hyvää joulua!'
