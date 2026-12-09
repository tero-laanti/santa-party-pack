# Copy audit

8 December 2026. Two agents read every line of text a player can see, against the rules in [voice-guide.md](voice-guide.md). One read the core files (TV, phone, lobby, the original rounds, practice page), the other the newer rounds (more-games.js and public/rounds/). File and line numbers are for commit 5f29ad4. "Current" is the source as it is today; "suggested" is a starting point to edit by hand, not paste.

## The core files (TV, phone, lobby, the original rounds, practice page)

The frame text in these eight files is clear and mostly plain. The content already sounds like a person: the letters, the starting scenes, the slogan ideas, the ornament questions and 'No slogan. It speaks for itself.' But the places everyone looks at most still read as model-made, and the giveaway is the shape of the text, not the vocabulary. There are 17 middle dots, on the score chip, the four countdown buttons, the host bar and the lobby tally. Colon labels like 'Closest:', 'Twin radar:' and 'Your tries:' read like slide notes, there are staccato pairs like 'Tap once. Only once.', and three of the four games.js blurbs follow the same 'Do X. Y happens.' pattern. There are no em dashes or spaced en dashes, no AI vocabulary and only one cheer ('Cheer them on!', tv.js:349). The bigger gap is that the narrator never appears: every title in tv.js and phone.js is a system status ('Got it', 'Time is up', 'Game in progress', 'The end'), so the head tonttu is silent in the lobby, between rounds and at the finale. Fixing the dots, the after-answer wait, the lobby lines, the mission and race texts on the phone and the end screens would remove most of the machine feel cheaply.

### Patterns

**Middle dot as a separator (B1). No em dashes or spaced en dashes exist in these files.** (17)

- phone.js:206 score chip renders '450 pts · 3rd of 12' on every phone all game
- phone.js:468, 626, 651, 694 countdown inside the button: 'Send · 12', 'Done · 12', 'Got it · 12', 'Send · 12'
- phone.js:215 'Host · 9 in' and phone.js:277 'Start · about 23 min'
- tv.js:783 'host · 0x2A' and tv.js:817 'Tabs 5 · Spaces 3' on the lobby TV
- phone.js:402 'North Pole HR · question 1 of 6'
- phone.js:776, 780 'Your tries: 300 ms · 312 ms · 290 ms'
- games.js:354 ' · Anna's pick'
- practice.html:6 page title, practice.html:16 a lone '·' while loading, practice.js:52-53 dropdown options

Fix: Use layout or words, following the guide's table. Countdowns go in a .clock badge (choiceView already has one, phone.js:481, 508). Two facts become two elements: score over rank, 'Host' plus '9 in the room', the hash plus a 'host' tag, each tally answer in its own span with a CSS gap, and the wisher's pick as a tag. Positions and lists become words: 'Question 1 of 6 from North Pole HR', '300 ms, 312 ms', 'Your tries were 300, 312 and 290 ms'. Practice labels use brackets ('Rooftop Run (4.5 min)', 'The default pack (23 min)'), the page title becomes 'Santa's Party Pack practice', and the NPC count shows nothing until it loads.

**One acknowledgement for everything: the same wait after every answer, with the same instruction worded two ways** (10)

- tv.js:584 'Got it' / 'Look at the TV.' after every answer of the night
- tv.js:394, 505, 512, 919 'Look at the TV.'
- phone.js:729, 776, 819, 874, 884 'Watch the TV.'

Fix: Pick one wording, 'Eyes on the TV.', and use it everywhere. Rotate the after-answer title between Got it, Noted, Sent north and Wrapped. Where the phone has news of its own (the candle time, the star tries, 'You loaded present #3'), show that line without the instruction.

**Label-colon hinges and colons inside sentences (B4, rule 11)** (10)

- tv.js:808 'No hash collisions yet. Closest: A and B, 2 bits apart.'
- phone.js:382-385 'Twin radar: scanning…' and three more readouts
- phone.js:649 'show the host your phone: +200'
- phone.js:776 'Your tries: …'
- tv.js:364 'You also have a secret mission: hold 🕵 Mission at the top to see it.'
- practice.html:36 'A real phone can join too: scan the code on the TV.' and the practice.html:30 tooltip 'Start over in a new room: clears the scores…'

Fix: Write the sentence ('A and B are closest, 2 bits apart') or move the label into its own element ('Twin radar' as a small heading over plain readouts). Keep the colons that introduce the word or a quote: 'Get {target} to say:' (phone.js:324, 635), 'Draw this: {text}' (games.js:209), '{name}: "{wish}"' (games.js:337, 349). Tight labels like 'Stamp: M' (phone.js:540, 551) and the test-key legend (tv.js:969) can also stay.

**Full forms where anyone would contract (rule 2)** (8)

- tv.js:505 and phone.js:837 'Time is up'
- tv.js:928 'You are 3rd of 12 with 450 points.'
- phone.js:180 'Hold on, it is coming back.'
- phone.js:167 'You are playing in another tab or window.'
- games.js:210 'What is this? Describe it for the next elf.'
- games.js:11 'I would like to return…', games.js:14 '…and it is…'

Fix: Time's up, You're, it's, What's, I'd, and it's. games.js:22 is an NPC's catch and can stay as it is.

**Dev jargon carrying the rule (rules 3 and 7, B14)** (4)

- phone.js:881 'Two at once is a merge conflict.'
- tv.js:802 'Answer them on your phone to hash your ornament.'
- phone.js:875 'Locked by the mutex. Wait…'
- phone.js:876 'Bounced off the mutex. Tap again.' (with COMMIT on the button, the race phone shows three dev terms)

Fix: State the rule plainly: the sleigh tips over, you get the same ornament for the same answers, you wait a second after each present. Leave the jokes on the stamps and events: COMMIT, CONFLICT, 'Merge conflict!', 'Hash collision!'. That leaves one dev term per screen.

**Staccato fragments and clipped runs of sentences (B5, rule 9)** (8)

- phone.js:872 'Tap once. Only once.'
- phone.js:495 'Not delivered. Tap again.'
- phone.js:875 'Locked by the mutex. Wait…'
- phone.js:881 'Load 8 presents. Everyone taps once. Two at once is a merge conflict.'
- games.js:87, 179, 319, 413 '… needs at least two …. Next round.' (one template for every edge case)

Fix: Join the pieces with and, so or then: 'Tap once, and only once.', 'That didn't reach the TV, so tap again.' Give each edge case its own dry line instead of the shared 'X needs at least N. Next round.' The NPC wish 'Socks. Again.' (tv.js:54) stays.

**Blurbs from one template (B6, B7)** (4)

- games.js:70 'Knit a sweater. Someone else gives it a slogan.'
- games.js:296 'Make a wish. The others grant it, with a catch.'
- games.js:395 'Finish the letter. Vote for the best ending.'
- games.js:166 'Write it, draw it, guess it, pass it on.' (a four-beat list)

Fix: One sentence of 12 words or fewer per blurb, each shaped differently from its neighbours in the picker (9 of the 17 picker blurbs follow 'Do X. Y.' today). Rewrites are in the list below.

**Round names in sentence case (rule 14, B15)** (3)

- games.js:69 'Ugly sweater'
- games.js:165 'Chimney whispers' (also games.js:179 'Chimney whispers needs at least three players.')
- games.js:295 'Secret Santa from hell'

Fix: Title Case: Ugly Sweater, Chimney Whispers, Secret Santa from Hell. These names show in the host's picker, on the TV title card (tv.js:917) and as the phone's wait title (tv.js:919).

**Curly quotes in source while the rest of the code uses straight ones (B15)** (3)

- tv.js:706 'to say “{word}”' in the mission banner
- phone.js:324 '{target} said “{word}”.'
- phone.js:649 'shout “Tonttu!”'

Fix: Use straight quotes, as games.js already does (314, 331, 337, 349, 367).

**Finnish words glossed in brackets (B13, rule 16)** (3)

- ornament.js:10 'This site uses cookies (pipari).'
- ornament.js:14 'Porkkanalaatikko (carrot)', 'Lanttulaatikko (swede)'

Fix: 'This site uses piparit.' and the two laatikot without brackets. The tally's short labels 'Carrot' and 'Swede' are English names, not glosses, and can stay.

**The narrator counted as one of the players (rule 1)** (1)

- phone.js:690 'How many of the {n} of us said YES?'

Fix: 'How many of the {n} of you said yes?' Write yes in lower case in sentences, including phone.js:677: 'Now guess how many said yes.'

**Emoji or symbols in front of labels (B8)** (2)

- practice.js:67 '🔇 Muted' / '🔊 Sound'
- practice.html:21 '▶ Play'

Fix: 'Sound off' / 'Sound on' and 'Play'. The 🕵 Mission chip and the 🕵 Tonttu! button (phone.html:18, 26, phone.js:209) are deliberate and stay. The 🔒 on a locked race phone (phone.js:875) is the object itself, so it stays too.

**Lists and separators other than the dot** (8)

- tv.js:115 'Waiting for Anna, Ben' and phone.js:384 'Same ornament as Anna, Ben' use bare commas although andList exists (tv.js:799)
- games.js:309 the wishers' names joined with ', '
- games.js:249 '{first} → {last}' inside a vote label
- games.js:130 'Anna & Ben' on a crowded sweater rack
- phone.js:425, 432, 436 the '12 / 80' character counter

Fix: Use andList for names ('Anna and Ben'), 'from X to Y' or two lines for the chain label, 'and' for the rack credit, and '68 left' for the counter. The → drawn between chain cards (games.js:235) is layout and is fine.

**The narrator never speaks outside the rounds: every wait and veil title is a system status** (14)

- tv.js titles: 'The room is full' (349), 'Game in progress' (363), 'Time is up' (505), 'Got it' (584), 'Scores so far' (927), 'The end' (945)
- phone.js veils: 'Joining' (116), 'Reconnecting' (133), 'The TV lost its connection' (180)
- Lobby TV (tv.js:749-802): the title, 'Room code', 'Scan the code to join.', the sound hint and the HR line, with no Christmas line at all

Fix: Keep controls and errors plain. Give the head tonttu the set pieces the guide reserves, once each: 'Welcome to the pikkujoulut.' in the empty lobby (tv.js:775), or 'Onko täällä kilttejä lapsia?' under the room code instead (one Finnish phrase per screen, so not both). Then 'No niin. First round.' as a kicker on the first title card (tv.js:917), 'Joulurauha is declared. The scores are final.' under the final scoreboard (tv.js:941), and 'Hyvää joulua' on the phones at the end (tv.js:945).

### Every middle dot and other separator

- `phone.js:206`: [m.score ? `${m.score} pts` : '', m.rank || ''].filter(Boolean).join(' · ')  (top-bar score chip, renders '450 pts · 3rd of 12')
- `phone.js:215`: `Host · ${h.players} in`  (host bar in the lobby)
- `phone.js:277`: `Start · about ${Math.round(total)} min`  (host's start button in the round picker)
- `phone.js:402`: `North Pole HR · question ${i + 1} of ${Ornament.CARDS.length}`  (lobby questions)
- `phone.js:468`: `Send · ${s}`  (text answer button countdown)
- `phone.js:626`: `Done · ${s}`  (drawing button countdown)
- `phone.js:651`: `Got it · ${s}`  (secret mission button countdown)
- `phone.js:694`: `Send · ${s}`  (census button countdown)
- `phone.js:776`: `Your tries: ${tries.map((t) => `${t} ms`).join(' · ')}. Watch the TV.`  (falling-star result)
- `phone.js:780`: tries.map((t) => `${t} ms`).join(' · ')  (running list under the star pad)
- `tv.js:783`: ${p === host ? 'host · ' : ''}${...hash or 'hashing…'}  (under the host's ornament in the lobby crowd)
- `tv.js:817`: `<span class="…">${esc(card.short[k])} ${n[k]}</span>`).join(' · ')  (each lobby tally pill, 'Tabs 5 · Spaces 3')
- `games.js:354`: ${c.pick ? ` · ${esc(wisher.name)}'s pick` : ''}  (Secret Santa from hell reveal)
- `practice.js:52`: `The default pack · ${Math.round(mins)} min`  (practice dropdown)
- `practice.js:53`: `${g.name} · ${g.mins} min`  (practice dropdown, one per round)
- `practice.html:6`: <title>Practice · Santa's Party Pack</title>  (browser tab title)
- `practice.html:16`: <b class="pcount" id="npc-count">·</b>  (NPC count placeholder until the TV frame reports)

### Rewrites, most important first

**`phone.js:206`** (high)

- Current: `[m.score ? '${m.score} pts' : '', m.rank || ''].filter(Boolean).join(' · ')`
- Problem: Middle dot and 'pts' on the score chip that every phone shows all game ('450 pts · 3rd of 12'). It reads like a dashboard readout.
- Suggested: Two elements in #me-score: the points (`${m.score}`) on top and the rank (`${m.rank}`, e.g. '3rd of 12') in small type under it. No dot, no 'pts'. Before the first points, show the rank alone.

**`tv.js:584`** (high)

- Current: `waitView('Got it', 'Look at the TV.')`
- Problem: The phone's most-seen screen: the same acknowledgement after every answer of the night, so it reads like a system receipt. Its body says what phone.js says elsewhere as 'Watch the TV.'
- Suggested: waitView(pick(['Got it', 'Noted', 'Sent north', 'Wrapped']), 'Eyes on the TV.'). Use 'Eyes on the TV.' wherever 'Look at the TV.' or 'Watch the TV.' appears now.

**`phone.js:468`** (high)

- Current: `'Send · ${s}'`
- Problem: The countdown is glued into the button with a middle dot, so the label changes every second. This is the dot the owner called out.
- Suggested: Button 'Send'. Put the seconds (`${s} s`) in a .clock badge in the prompt card, as choiceView already does (phone.js:481, 508).

**`phone.js:626`** (high)

- Current: `'Done · ${s}'`
- Problem: Same countdown dot, on the 90-second sweater drawing in the default pack.
- Suggested: Button 'Done'. Put the seconds in a .clock badge on the prompt line above the easel (the prompt here is a .hint line, not a card).

**`phone.js:651`** (high)

- Current: `'Got it · ${s}'`
- Problem: Same countdown dot, on the secret mission screen everyone sees in the first round.
- Suggested: Button 'Got it'. Put the seconds in a .clock badge above the mission card.

**`phone.js:694`** (high)

- Current: `'Send · ${s}'`
- Problem: Same countdown dot, on the census screen (default pack).
- Suggested: Button 'Send'. Put the seconds in a .clock badge in the census prompt card.

**`phone.js:402`** (high)

- Current: `'North Pole HR · question ${i + 1} of ${Ornament.CARDS.length}'`
- Problem: A middle dot on the first screen every player sees after joining.
- Suggested: `Question ${i + 1} of ${Ornament.CARDS.length} from North Pole HR`

**`tv.js:817`** (high)

- Current: `'<span class="${k === lead ? 'lead' : ''}">${esc(card.short[k])} ${n[k]}</span>').join(' · ')`
- Problem: Six dots on the lobby TV, which stays on screen the whole time people are arriving.
- Suggested: Join the two spans with '' and space them in CSS (e.g. `.tally .t span + span { margin-left: 18px; }`), so each pill reads 'Tabs 5   Spaces 3' with no dot.

**`tv.js:783`** (high)

- Current: `${p === host ? 'host · ' : ''}${Ornament.complete(p.orn) ? Ornament.hash(p.orn) : 'hashing…'}`
- Problem: A dot between a role and a value under the host's ornament on the lobby TV.
- Suggested: Keep the hash (or 'hashing…') alone in the <small>, and give the host its own small tag under the name: `<small class="tag">host</small>`.

**`tv.js:802`** (high)

- Current: `'North Pole HR has six quick questions for you. Answer them on your phone to hash your ornament.'`
- Problem: 18 words on a TV line (the limit is 14). The rule is told through the dev verb 'hash', and it never gives the point of the lobby game, which is matching someone. 'Hash collision!' (tv.js:805) carries the joke once it happens.
- Suggested: 'Answer North Pole HR's six questions on your phone and find your ornament twin.'

**`tv.js:808`** (high)

- Current: `'No hash collisions yet. Closest: ${esc(near.a.name)} and ${esc(near.b.name)}, ${near.d} ${near.d === 1 ? 'bit' : 'bits'} apart.'`
- Problem: Label-colon hinge ('Closest:') on the lobby TV.
- Suggested: `No hash collisions yet. ${esc(near.a.name)} and ${esc(near.b.name)} are closest, ${near.d} ${near.d === 1 ? 'bit' : 'bits'} apart.`

**`phone.js:215`** (high)

- Current: `'Host · ${h.players} in'`
- Problem: A dot in the host bar for the whole lobby, and '9 in' is clipped.
- Suggested: 'Host' in #host-label, with `${h.players} in the room` as its own small label next to it.

**`phone.js:277`** (high)

- Current: `'Start · about ${Math.round(total)} min'`
- Problem: A dot, with a hint crammed into the most important host button (rule 20).
- Suggested: Button 'Start', with a hint line under it: `About ${Math.round(total)} minutes with these rounds.`

**`ornament.js:10`** (high)

- Current: `'This site uses cookies (pipari).'`
- Problem: Explaining the Finnish word kills the joke (B13), on the first question of the night.
- Suggested: 'This site uses piparit.'

**`ornament.js:14`** (high)

- Current: `a: ['Porkkanalaatikko (carrot)', 'Lanttulaatikko (swede)']`
- Problem: Glosses for a room of Finns. The 'orange' and 'purple' effect lines under each answer stay.
- Suggested: a: ['Porkkanalaatikko', 'Lanttulaatikko']

**`games.js:69`** (high)

- Current: `name: 'Ugly sweater'`
- Problem: Sentence case among Title Case names. It shows in the picker, on the TV title card and as the phone's wait title, and the round is in the default pack.
- Suggested: name: 'Ugly Sweater'

**`games.js:70`** (high)

- Current: `blurb: 'Knit a sweater. Someone else gives it a slogan.'`
- Problem: The two-sentence 'Do X. Y happens.' template (B6) that 9 of 17 blurbs share.
- Suggested: blurb: 'Knit an ugly sweater and let someone else write its slogan.'

**`games.js:395`** (high)

- Current: `blurb: 'Finish the letter. Vote for the best ending.'`
- Problem: Two clipped imperatives in the same template, on the closing round of the default pack.
- Suggested: blurb: 'Everyone finishes the same letter to Santa, and the best ending wins.'

**`games.js:408`** (high)

- Current: `placeholder: 'Your ending'`
- Problem: A label, not an example answer (rule 22). The placeholder is the best place to show the kind of answer that gets a laugh.
- Suggested: Give each LETTERS entry its own example ending: 'a January with no meetings' (all I want for Christmas is…), 'it was a mug that says "Works on my machine"' (return last year's present, because…), 'it knows who took the last joulutorttu' (the coffee machine has asked me to tell you…), 'pushed to main on a Friday' (except for the time I…), 'a meeting room that's actually free' (the office needs one thing…).

**`phone.js:649`** (high)

- Current: `'Don't say the word yourself. When your target says it, shout “Tonttu!” and show the host your phone: +${view.points}. To check your mission later, hold 🕵 Mission at the top.'`
- Problem: 32 words (the phone body limit is 20), a colon hinge before the points and curly quotes. It also never says to hold the chip while showing the host, which the host sheet assumes. Everyone reads it in the first round.
- Suggested: `Don't say the word yourself. When your target does, shout "Tonttu!", then hold 🕵 Mission and show the host. It's worth ${view.points} points.`

**`phone.js:690`** (high)

- Current: `'How many of the ${view.n} of us said YES?'`
- Problem: The narrator counts himself among the players (rule 1), and yes should be lower case in a sentence. Census is in the default pack.
- Suggested: `How many of the ${view.n} of you said yes?`

**`phone.js:881`** (high)

- Current: `'Load ${view.target} presents. Everyone taps once. Two at once is a merge conflict.'`
- Problem: Three clipped sentences, and the rule only makes sense to people who use git. It never says what happens. The CONFLICT stamp and the 'Merge conflict!' note keep the joke.
- Suggested: `Everyone taps once to load ${view.target} presents. Two taps together and the sleigh tips over.`

**`phone.js:872`** (high)

- Current: `ready: ['ready', 'COMMIT', 'Tap once. Only once.']`
- Problem: Two fragments in a row (B5). This is the guide's own example.
- Suggested: ready: ['ready', 'COMMIT', 'Tap once, and only once.']

**`phone.js:776`** (high)

- Current: `'Your tries: ${tries.map((t) => '${t} ms').join(' · ')}. Watch the TV.'`
- Problem: A colon label plus a dot-separated list. It never says that the middle of the three tries is the score, even though the pad shows that number big.
- Suggested: `Your tries were ${tries.slice(0, -1).join(', ')} and ${tries[tries.length - 1]} ms. The middle time counts.` This renders as 'Your tries were 300, 312 and 290 ms. The middle time counts.'

**`tv.js:945`** (high)

- Current: `waitView('The end', 'You came ${p.rank} with ${p.score} points.')`
- Problem: A system label on the last screen of the night. The guide reserves Hyvää joulua for exactly this spot.
- Suggested: waitView('Hyvää joulua', `You came ${p.rank} with ${p.score} points.`)

**`tv.js:928`** (medium)

- Current: `'You are ${p.rank} with ${p.score} points.'`
- Problem: Full form (rule 2), on a screen everyone sees after every big round.
- Suggested: `You're ${p.rank} with ${p.score} points.`

**`tv.js:505`** (medium)

- Current: `waitView('Time is up', 'Look at the TV.')`
- Problem: A full form plus the same body as every other wait. A missed answer deserves one dry line saying what happened.
- Suggested: waitView("Time's up", 'Your answer missed the sleigh.')

**`phone.js:385`** (medium)

- Current: `'Twin radar: the nearest is ${radar.near}, ${radar.d} ${radar.d === 1 ? 'bit' : 'bits'} away.'`
- Problem: The same 'Twin radar:' label-colon starts all four readouts (phone.js:382-385), which every player sees in the lobby (B4).
- Suggested: Show 'Twin radar' as a small label above one plain readout: `${radar.near} is closest, ${radar.d} ${radar.d === 1 ? 'bit' : 'bits'} away.` Lines 382-384 become 'Scanning…', 'No other ornament is finished yet.' and `HASH COLLISION! Same ornament as Anna and Ben.` (join the names with commas and 'and').

**`phone.js:780`** (medium)

- Current: `tries.map((t) => '${t} ms').join(' · ')`
- Problem: A dot-separated running list under the falling-star pad (default pack).
- Suggested: tries.map((t) => `${t} ms`).join(', ')  This renders as '300 ms, 312 ms'.

**`games.js:165`** (medium)

- Current: `name: 'Chimney whispers'`
- Problem: Sentence case among Title Case names in the host's picker.
- Suggested: name: 'Chimney Whispers'. Also change games.js:179 to 'Chimney Whispers needs at least three players.'

**`games.js:166`** (medium)

- Current: `blurb: 'Write it, draw it, guess it, pass it on.'`
- Problem: A four-beat list for rhythm (B7). It leaves out the replay at the end, which is the best part.
- Suggested: blurb: 'Broken telephone with drawings, and the replay shows where it went wrong.'

**`games.js:295`** (medium)

- Current: `name: 'Secret Santa from hell'`
- Problem: Sentence case among Title Case names in the host's picker.
- Suggested: name: 'Secret Santa from Hell'

**`games.js:296`** (medium)

- Current: `blurb: 'Make a wish. The others grant it, with a catch.'`
- Problem: The same two-sentence template (B6).
- Suggested: blurb: 'Your wish comes true, but someone else writes the small print.'

**`phone.js:296`** (medium)

- Current: `'Who completed their mission? Ask them to hold 🕵 Mission on their phone, and check that their target said the word.'`
- Problem: It starts from the abstract 'completed their mission' instead of the moment the host just witnessed (the shout), and doesn't say what to tap.
- Suggested: 'Who shouted Tonttu? Have them hold 🕵 Mission to show you the word. If their target really said it, tap their name.'

**`phone.js:875`** (medium)

- Current: `locked: ['locked', '🔒', 'Locked by the mutex. Wait…']`
- Problem: Two fragments, and a dev term doing the explaining. The 🔒 on the button already says locked, and the TV explains the mutex.
- Suggested: locked: ['locked', '🔒', 'Everyone waits a second after each present.']

**`phone.js:876`** (medium)

- Current: `bounced: ['ready', 'COMMIT', 'Bounced off the mutex. Tap again.']`
- Problem: It says the tap failed without saying why (it landed within a second of someone else's present). COMMIT on the button is already this screen's dev joke.
- Suggested: bounced: ['ready', 'COMMIT', 'Too soon after the last present. Tap again.']

**`tv.js:775`** (medium)

- Current: `'Scan the code to join.'`
- Problem: The empty lobby is the room's first look at the game and has no voice at all. The guide reserves a set piece for it, and it adds the screen's only Finnish word.
- Suggested: 'Welcome to the pikkujoulut. Scan the code to join.'

**`tv.js:349`** (low)

- Current: `'${MAX_PLAYERS} elves are already playing. Cheer them on!'`
- Problem: A chatbot cheer and an exclamation mark in a wait (B9, rule 12). The linter counts it as an error. It only shows if a 17th person tries to join.
- Suggested: `${MAX_PLAYERS} is all the sleigh takes. Get a glögi and heckle.`

**`games.js:354`** (low)

- Current: `${c.pick ? ' · ${esc(wisher.name)}'s pick' : ''}`
- Problem: A middle dot between a name and a tag on the reveal (round is off by default).
- Suggested: ${c.pick ? `<span class="tag">${esc(wisher.name)}'s pick</span>` : ''}, with a CSS gap and no dot.

**`tv.js:364`** (low)

- Current: `'You join at the next question. You also have a secret mission: hold 🕵 Mission at the top to see it.'`
- Problem: A colon hinge and stiff phrasing on the screen every late arrival sees while missions are live.
- Suggested: "You're in from the next question. Hold 🕵 Mission at the top to see your secret mission." Also change tv.js:365 to "You're in from the next question."

### Unclear or wrong

- public/tv.js:307-308 'Not connected to the game server. Retrying… Is the game's server approved and running?' 'Approved' refers to the hosting platform and means nothing to whoever runs the party, and this strip, shown on the TV in front of everyone, never says what to do. Plainer: "Lost the game server, trying again. Check that it's still running." Keep the localhost hint about node server/server.js.
- public/games.js:311 `${everyone ? 'The others' : 'Everyone else'} get to grant it.` In rooms over 8 it renders 'Everyone else get to grant it.', which needs 'gets'.
- public/tv.js:928 and tv.js:945: a tied rank goes into a sentence as 'You are =3rd of 12 with 450 points.', which reads aloud as 'equals third'. Keep '=3rd' on the board (tv.js:867) but write 'joint 3rd' in sentences.
- public/phone.js:649 tells the agent to 'show the host your phone', but the word only shows while 🕵 Mission is held, and the host sheet (phone.js:296) assumes they're holding it. Say 'hold 🕵 Mission and show the host'.
- public/phone.js:775-776: the star pad shows the middle of the three tries in big type, but nothing says the middle time is the score. A player whose best try was 230 ms will think it was lost.
- public/phone.js:876 'Bounced off the mutex. Tap again.' doesn't say why the tap failed (it landed within a second of someone else's present), so anyone who doesn't know the word can't adjust.
- public/phone.js:881 'Two at once is a merge conflict.' never says what happens (the sleigh tips and everyone starts again), so the rule only works for people who use git.
- public/tv.js:802 'Answer them on your phone to hash your ornament.' doesn't give the point of the lobby game. Matching answers give matching ornaments, and twins (+50) and the rarest ornament (+100) score when the pack starts (more-games.js:112-113).
- public/tv.js:774 'Waiting for a phone to start.' (shown when only test players are in the room) reads as if a phone has to start something. It means a person has to join on a phone to host. Better: 'Join on a phone to start the game.'
- public/games.js:337: players type their own full stop, so the prompt can show '"I wish I could fly.". Grant it, with a catch.' Drop the full stop after the closing quote.
- public/tv.js:919 uses the whole round name as the phone's wait title, so 'Santa's Stopwatch: Catch the falling star' (6 words) fills a phone in 38 px display type. The guide's series field fixes the stopwatch rounds, and 'Secret Santa from hell' is 4 words too.
- public/games.js:130: on a rack of more than 8 sweaters the credit shrinks to 'Anna & Ben', which no longer says who knitted and who wrote the slogan.

### Keep as they are

- public/tv.js:941-942 `The real Santa is ${names[0]}` / `The real Santas are ${andList(names)}`
- public/tv.js:805 `<b>Hash collision!</b> ${names} are both ${hash}.` (an event, one exclamation mark)
- public/tv.js:705 'Mission complete!' banner (only swap the curly quotes at 706)
- public/tv.js:927 'Scores so far'
- public/tv.js:512 'Sit this one out'
- public/tv.js:749 'Join on your phone'
- public/tv.js:776 'Click anywhere on this screen to turn the sound on.'
- public/tv.js:379-380 'This TV moved' / 'The game is open in another tab or window. Close this one.'
- public/tv.js:54-56 NPC answers: 'Socks. Again.', 'A reindeer with a pilot licence', 'Glitter that finally leaves', 'A second monitor for my second monitor'
- public/phone.js:109 'Enter the room code from the TV.' and phone.js:99 'Enter the four-letter code on the TV.'
- public/phone.js:134 "Can't reach the game. Are you on the same Wi-Fi as the TV?"
- public/phone.js:229 'End the game now and show the final scores?'
- public/phone.js:300 `Give ${a.name} the mission points? Only if their target said the word.`
- public/phone.js:392 'Your ornament is on the TV' and phone.js:409 'Each answer changes your ornament on the TV.'
- public/phone.js:396 'The host starts the game when everyone is in.'
- public/phone.js:464 "Stuck? Use Santa's idea"
- public/phone.js:534 'This drawing is full. Undo something first.'
- public/phone.js:633 'Press and hold to see your mission'
- public/phone.js:689 'Nobody sees your answer, only the count.'
- public/phone.js:726 'Too quick! One more go.' and phone.js:791 'Too early! 999 ms'
- public/phone.js:751-752 'Burnt out' / 'Time ran out before you let go.'
- public/phone.js:838 'Your stopwatch was still running.'
- public/phone.js:871 'Get ready…' / 'Read the rules on the TV.'
- public/phone.js:877 the CONFLICT stamp with 'Merge conflict! Starting again…'
- public/ornament.js:11-13 'Tabs or spaces?', 'Dark mode or light mode?', 'Joulupukki should arrive…' with 'Knocking at the door' / 'Down the chimney'
- public/ornament.js:15 'Deploy to production on 23 December?' with 'Yes, I fear nothing' / 'Never'
- public/ornament.js:19-24 the effect lines: 'a gold cap', 'stripes across', 'a long drop shape', 'sparks', 'snowflakes'
- public/games.js:12-13 'Dear Santa, the office coffee machine has asked me to tell you…' and 'Dear Santa, I was good all year, except for the time I…'
- public/games.js:53-54 slogan ideas: 'Ho ho no', 'Knitted under protest', 'Deck the halls with tech debt', 'Made by an elf on a deadline'
- public/games.js:59-61 starting scenes: 'Santa stuck in the office lift', 'A reindeer fixing the coffee machine', 'A gingerbread man on call', 'Rudolph reviewing a pull request'
- public/games.js:80 and 83 'Knit the ugliest Christmas sweater you can.' and games.js:94 'Someone knitted this for you. Give it a slogan.'
- public/games.js:111 'No slogan. It speaks for itself.'
- public/games.js:122 'Which sweater wins the ugly contest?' / 'The ugliest sweater of the year'
- public/games.js:234 `${name} drew` / `${name} wrote` (with Santa credited for the scribbles) and games.js:248 '(nobody picked it up)'
- public/games.js:308 'Santa picked these elves to make a wish'
- public/games.js:330-331 'Grant the wish on your phone, but ruin it.' with '"I wish I was taller." "You are. You're now 2.8 metres tall."'
- public/games.js:314 and 337 the placeholders 'I wish I was taller' and 'You do, but…'
- public/phone.html:18, 26 and phone.js:209 the deliberate 🕵 Mission chip and 🕵 Tonttu! button
- public/practice.js:76 "The TV didn't start in this window. Open the TV page with ?test instead, press B to add NPCs, and join with your phone."

## The newer rounds (more-games.js and public/rounds/)

These files read as model-written mostly because of their shape and decoration, not their vocabulary. 26 source lines join facts with middle dots (35 dots in all), and about 50 lines hinge on a label and a colon ('Alone: it is yours. Two or more: it rips.'). Four of the default pack's rules cards here (Census, Gift Race Condition, Light Up the Tree, Large Elf Model) hold about twice what a room can read in the seconds they're shown, with bold phrases in most lines. Dev puns pile up on screens everyone sees, starting with the ornament check that opens every game, and Merry Merge Conflict and Memory Leak put their jokes inside the rules, where they need explaining. The narrator slips between plain instruction, an 'us' that answers census questions, a Santa who sulks and grades sprint estimates, and a croupier who speaks once. There are no em dashes, no chatbot vocabulary and no 'not X but Y', and much of the text already sounds like a person, for example the fetch round, Reindeer Derby's results, the CI bot and most of the trivia facts.

### Patterns

**Middle dots joining facts (no em dashes anywhere in scope)** (26)

- more-games.js:548 `Exact: <b>+100</b> · One off: <b>+50</b> · Two off: <b>+20</b>`
- more-games.js:201 `Attempt ${attempt} · Load <b>${target}</b> presents · everyone taps once`
- rooftop.js:657 `${head.label} · Roof ${head.k} of ${ROOFS} · ${plural(head.riders, 'rider')} aboard`
- derby-phone.js:126 `${view.deer} · leg ${view.leg} of ${view.legs} · ${view.cat}`
- casino-phone.js:183-185 `'·'` as the value of an empty tab

Fix: 35 dots on 26 lines, 25 of them rendered (casino-phone.js:69 builds a string nobody sees). Use the guide's replacement table: two elements for two facts in a header, words ('of', 'judged by', a comma) when the facts make a phrase, stat boxes for stat strips, tags with a gap for lists, and '?' or nothing for empty values. There are no em dashes. There is one spaced en dash (casino-phone.js:129), and the '›' on the casino Next key (casino-phone.js:107) can go too.

**Label-colon hinges ('Label: consequence')** (57)

- merge.js:220 `Quorum sack: never rips. ${sack.q} or more grabbers: each gets ${sack.u} × grabbers. Fewer: nothing.`
- rooftop.js:498-501 ` Splash: …` ` Jumped: …` ` Dozed off: …` ` Snowbank: … right.` all appended to one result line
- memory.js:857 `The answer: ${answer}. You said: ${q.options[a]}.`
- casino.js:340 `Truth inside your bar: the bet comes back × the multiplier. Outside: the bet is gone.`
- more-games.js:504 `You got ${M.fmt(r.ms)}: ${api.ordinal(r.place)} of ${results.length}.`
- derby.js:514 `No winner: nobody got a question right`

Fix: The linter gives 57 warnings in these files, about 50 of them real hinges. It also misses hinges in templates that span several lines (more-games.js:626 'The truth:', rooftop.js:400 'Snowbank:'). Write 'if/when …' or '… so …', or put the number in a chip. Keep colons only in the release notes (more-games.js:371-373), stamps ('404: dog not found') and the chatbot parody ('Training data:').

**Rules cards too long for the time they're shown, with scoring inside sentences** (9)

- more-games.js:679-681 Light Up the Tree: 42 words for 8 s (budget 20). Not on the guide's list
- memory.js:765-768 Memory Leak: 49 words and 4 lines for 8 s (budget 20). Not on the guide's list
- more-games.js:546-548 Census: 34 words for 6 s (budget 15)
- more-games.js:805-807 Large Elf Model: 40 words for 7 s (budget 18)
- more-games.js:335-337 Gift Race Condition: 34 words for 8 s (budget 20)
- derby.js:455-457 Reindeer Derby: 62 words for 10 s. The one-heat card (458-460) is 31 words for 10 s

Fix: Four of these cards are in the default pack (Census, Gift Race Condition, Light Up the Tree, Large Elf Model). Put the action in one or two plain sentences and move the points to chips. The rewrites in (c) bring each card to about its budget. Merge (44 words/10 s), Rooftop (54/10 s) and Casino (54/12 s) complete the nine.

**Dev jokes stacked on one screen and placed inside rules** (98)

- more-games.js:121-136 The ornament check that opens every game has 'Hash collision check', 'merge conflict' for a tied answer, 'Hash collisions', 'Snowflake Server', 'bits apart' and hash codes on one screen
- memory.js:765-768 The rules card has 'loaded into memory', 'garbage collector', 'memory leak' and 'caching'
- merge.js:458 `Grab it <b>alone</b>: it is yours. A fast-forward merge.`
- merge.js:355 `No quorum: ${k} of the ${sack.q} needed. Split brain. The sack stays shut.`
- more-games.js:485 p50, p99 and SLO in one stat line

Fix: Lines with a computing term in visible text: more-games.js 32, Merry Merge Conflict 32, Memory Leak 19, the casino 11, Rooftop Run 4 and Reindeer Derby 0 (its developer questions count as content). Keep one per screen, on a title or a stamp (MERGE CONFLICT, FORCE PUSH, HALLUCINATION, 404, SHIPPED). The race's terminal log and release notes are in-world documents and can keep their jargon.

**Blurbs cut from one template** (5)

- more-games.js:161 `Load the sleigh together, one tap each. Two at once and it tips over.`
- more-games.js:537 `Confess anonymously. Guess how many said yes.`
- more-games.js:796 `The room is the AI. Write it one word at a time.`
- merge.js:89 `Grab a present. Alone it is yours. Two or more and it rips.`
- casino.js:312 `Guess, pick your error bar, and bet your Christmas spirit.` (list of three)

Fix: 5 of the 13 blurbs here. In the picker they sit next to games.js's own two-sentence blurbs. Give each one sentence and vary the shape: a question, a scene or an instruction. Rewrites are in (c).

**Curly quotes in source, and three styles for titles** (21)

- casino.js:77 `In what year was “Silent Night” first sung?`
- derby.js:69 `Who first sang 'All I Want for Christmas Is You'?` (straight single quotes)
- rooftop.js:34 `Silent Night (first sung)` (no quotes)
- more-games.js:42 `shout <b>“Tonttu!”</b>`
- casino.js:497 `' Santa’s bailout topped you up.'` (missed by the linter because it sits inside a ${…})

Fix: 17 lines in casino.js and 4 in more-games.js. Use straight quotes in source, and pick one style for song and film titles (no quotes reads best on a TV).

**Emoji as bullets and title prefixes** (15)

- casino.js:526-533 `🎰 High roller`, `🎯 Bullseye`, `🙈 Confidently wrong`, `🛟 Too big to fail`
- derby.js:455, 456, 458 `🦌 Each heat…`, `🥕 Everyone else bets…`, `🦌 You all ride…`
- derby.js:551 `📸 Photo finish`
- derby.js:535 `🐴 ${deer} was the dark horse: winnings double.`
- rooftop-phone.js:42, 48, 51 `🪂 Jump off with…`, `🛷 Sack: ${sack}`, `❄️ Snowbank: …`
- casino-phone.js:188-189 `${view.icon} Question ${view.n} of ${view.of}`

Fix: Drop them, or move the emoji next to the thing it pictures (`5 🥕`, `✨ 120`). Keep 🕵 Mission, 🔒 on locked phones, 👍/👎 in the chatbot parody, 🥕 counts, the podium medals and 🎁 on the sack. The award icon columns (rooftop.js:595-597, derby.js:562, 566) are borderline, and more-games.js:286 puts 🔒 in front of a news line.

**Full forms where anyone would contract** (13)

- merge.js:11 `Alone it is yours` (also 89, 458)
- more-games.js:389 `There is no clock: count in your head.`
- more-games.js:805 `You are the <b>Large Elf Model</b>.`
- memory.js:776 `It is only on the TV.`
- casino.js:595 `You did not place a bet this round.`
- derby.js:773 `That is the most a bet can win.`

Fix: Contract to it's, there's, you're, didn't and that's. The rest: casino-phone.js:64, casino.js:514, rooftop.js:189, memory.js:767 and the census question at more-games.js:530 ('did not hear').

**Too many voices: 'us', a Santa who judges, a croupier who barely speaks** (11)

- more-games.js:547 `Then guess how many of us said <b>YES</b>.`
- more-games.js:626 `You thought ${worst.avg.toFixed(1)} of us.` (missed by the linter)
- more-games.js:459 `Nobody made it. Santa is disappointed.`
- casino.js:513 `Well calibrated. Santa would like a word about your sprint estimates.`
- more-games.js:627 `Santa's best eyes: <b>…</b>`

Fix: The narrator counts himself as a player three times (more-games.js:547, 563, 626, and phone.js:690 too). Santa sulks once and judges the room seven more times (more-games.js:624, 627; casino.js:511, 513, 514, 515, 533), while the croupier, who runs the casino, speaks once (casino.js:480). The head tonttu should narrate and say 'you'. Give the casino verdicts to the croupier or the house, and keep one Santa estimates joke (casino.js:515).

**Numbers formatted three ways** (18)

- rooftop.js:155 `Alko sold 520,000 litres of strong glögi…` (facts also at 103, 166, 172, 178)
- rooftop.js:212 group() puts commas in every rolling number
- merge.js:70 and merge-phone.js:16 fmt() use commas (totals like 1,250 points lost)
- more-games.js:217 `<b>${commits.length}</b> / ${target}`
- memory.js:894 `<b>${h.right}/${h.of}</b>`
- rooftop.js:603 `You banked ${plural(s.banked, 'present')}: +${points(s.banked)} points.`

Fix: Use one shared formatter with a narrow no-break space, as casino.js:198 already does. Write 'of' instead of slashes, and '0 to 100 %' in sentences (casino.js:339). Put '+50' beside a name and '50 points' in a sentence (rooftop.js:603, derby.js:763, 765, casino.js:594). A lone '–' stands for 'nobody' at rooftop.js:588 and derby.js:219.

**Several bold phrases in each rules line (not in the guide yet)** (46)

- more-games.js:40-44 Undercover Tonttu: 8 bold phrases in 5 lines
- derby.js:455-457: 6 in 3 lines
- more-games.js:546-548: 6 in 3 lines
- rooftop.js:327-329: 5 in 3 lines

Fix: 46 bold phrases on 10 rules cards. Bolding a few words in every line is a chat-model markdown habit, and it makes a TV card look like a slide. Bold at most one thing per card: the button word or the number.

**Explaining the joke, the word or the maths** (9)

- rooftop.js:599 `Points = 40 × √presents banked. Big sacks have diminishing returns.`
- merge.js:219 `each of them gets ${sack.u} × the number of grabbers` (and 220)
- merge.js:227 `the <b>Krampus box</b>, a force push`
- merge.js:458 `A fast-forward merge.`
- rooftop.js:182 `Poinsettias (joulutähti)`
- derby.js:93 `Swede (rutabaga)`

Fix: Say what happens ('Big sacks pay a little less per present.'), drop the glosses, and let the FORCE PUSH stamp land without a caption. Two more: rooftop.js:30 ('1 + 3 + 6 + … + 78 = 364') and casino.js:578 ('rounded to 10').

**Two fragments in a row** (6)

- more-games.js:336 `No turns. No talking.`
- merge.js:460 `Six grabs. Bluffing is encouraged.`
- rooftop.js:362 `All aboard with empty sacks. Up to ${ROOFS} roofs.`
- rooftop.js:463 `Right. Your sack: ${plural(s.sack, 'present')}.`
- rooftop.js:467 `+${plural(share, 'present')}. Your sack: ${s.sack}. Stay on, or jump next roof.`

Fix: Join them with 'and', 'so' or a comma. Use one fragment per screen at most.

**YES and NO in capitals inside sentences** (5)

- more-games.js:563 `how many of the ${n} of us said YES?`
- more-games.js:593 `<b>${yes}</b> of ${said.length} said YES`
- more-games.js:611 `${yes} of ${said.length} said YES. You guessed ${g.guess}.`

Fix: Keep the capitals on the YES/NO buttons and write 'said yes' in sentences. The same applies to 546 and 547, and to phone.js:677 and 690.

**Players called elves in rules** (2)

- more-games.js:679 `The first elf to bring it to <b>the table by the TV</b>…`
- rooftop.js:329 `Fallen elves keep guessing from the snowbank.`

Fix: Use 'whoever' or 'you' in rules. Keep 'elves' for counts and jokes ('three elves', 'Last elf standing').

### Every middle dot and other separator

- `more-games.js:126`: <p>${consensus.map((b, i) => (b === null ? '<b>merge conflict</b>' : esc(Ornament.CARDS[i].short[b]))).join(' · ')}</p>  (TV, ornament check at the start of every game)
- `more-games.js:201`: ${attempt ? `Attempt ${attempt} · ` : ''}Load <b>${target}</b> presents · everyone taps once  (TV, race header for the whole race, 2 dots)
- `more-games.js:370`: <h3>Release notes · v24.12</h3>  (TV, release notes after the race)
- `more-games.js:372`: ${culprits.length ? ` · git blame: ${esc(culprits.join(', '))}` : ''}  (TV, release notes)
- `more-games.js:485`: `p50 ${…} · p99 ${…} · ${near} of ${results.length} met the 300 ms SLO (+50)`  (TV, Catch the Falling Star results, 2 dots)
- `more-games.js:486`: `Average ${M.fmt(avg)}${results.length > 2 ? ` · Most impatient: ${…} · Most patient: ${…}` : ''} · ${near} of ${results.length} ${M.nearText} (+50)`  (TV, candle and 24.12 results, 3 dots)
- `more-games.js:548`: <div>Exact: <b>+100</b> · One off: <b>+50</b> · Two off: <b>+20</b></div>  (TV, Census rules card, 2 dots)
- `more-games.js:697`: Item ${i + 1} of ${items.length} · ${esc(judge.name)} judges  (TV, all 5 fetch item cards)
- `more-games.js:889`: ${ups} 👍 · ${rating.size - ups} 👎 · ${good ? `Thank you!…` : '…'}  (TV, Large Elf Model feedback, twice a game, 2 dots)
- `rounds/merge.js:327`: ${crowd(pids)}: <b class="merge-plus">+${fmt(it.v)}</b> · fast-forward merge  (TV, every present grabbed alone)
- `rounds/merge-phone.js:96`: `${view.prompt || 'Grab a present'}${view.final ? ' · values ×2' : ''}`  (phone, final grab)
- `rounds/memory.js:815`: Picture ${i + 1} of ${scenes.length} · question ${j + 1} of ${qs.length}  (TV, all 9 questions)
- `rounds/memory.js:844`: Picture ${i + 1} · question ${j + 1} of ${qs.length}  (TV, all 9 reveals)
- `rounds/casino.js:359`: Question ${i + 1} of ${questions.length} · ${year ? 'a year' : 'a number'}  (TV, all 5 questions)
- `rounds/casino.js:550`: ${n ? (good ? '✓' : '✗') : '·'}  (TV, calibration report, empty value for a bar nobody picked)
- `rounds/casino-phone.js:69`: const sub = [view.unit, about].filter(Boolean).join(' · ');  (never rendered: sub is only tested for truthiness. Remove it with line 75 so the linter passes)
- `rounds/casino-phone.js:75`: `${view.unit ? ' · ' : ''}${about}`  (phone, under a typed guess of 1 000 or more)
- `rounds/casino-phone.js:138`: `Inside: +${…} ✨ · Outside: ${MINUS}${bet} ✨`  (phone, preview under every bet)
- `rounds/casino-phone.js:183`: tab(1, 'Guess', valid() ? show(guess()) : '·')  (phone, empty tab)
- `rounds/casino-phone.js:184`: tab(2, 'Bar', b ? `${b.name} ×${b.mult}` : '·')  (phone, empty tab)
- `rounds/casino-phone.js:185`: tab(3, 'Bet', pct === null ? '·' : pct === 100 ? 'All in' : `${pct} %`)  (phone, empty tab)
- `rounds/rooftop.js:657`: ${head.label} · Roof ${head.k} of ${ROOFS} · ${plural(head.riders, 'rider')} aboard  (TV, every roof, 2 dots)
- `rounds/derby.js:487`: `Heat ${h + 1} · ${cat.icon} ${esc(cat.name)}`  (TV, every leg)
- `rounds/derby.js:646`: `Heat ${h + 1} of ${heats.length} · ${cat.icon} ${esc(cat.name)}`  (TV, tote while bets are open and after they close)
- `rounds/derby-phone.js:90`: `Heat ${view.heat} of ${view.heats} · ${view.cat}${view.jackpot ? ` · ${view.jackpot} carrots rolled over` : ''}`  (phone, betting screen, 2 dots)
- `rounds/derby-phone.js:126`: `${view.deer} · leg ${view.leg} of ${view.legs} · ${view.cat}`  (phone, rider's question, 2 dots)
- `rounds/casino-phone.js:129`: lo === hi ? end(lo) : `${end(lo)} – ${end(hi)}`  (phone, the range under each error bar. Write 'to')

### Rewrites, most important first

**`more-games.js:546`** (high)

- Current: `<div>Santa is counting office sins. Answer <b>YES</b> or <b>NO</b>: nobody sees your answer, only the count.</div>
<div>Then guess how many of us said <b>YES</b>.</div>
<div>Exact: <b>+100</b> · One off: <b>+50</b> · Two off: <b>+20</b></div>`
- Problem: Census rules (546-548), on screen for 6 s with 34 words (budget 15). The narrator counts himself as a player ('of us'), the answer step is a colon hinge, the scoring line is three label-colons joined by two middle dots, YES and NO are in capitals mid-sentence, and six phrases are bold.
- Suggested: <div>Santa is counting office sins. Answer in secret, then guess how many said yes.</div>
<div class="chips"><span>Spot on +100</span><span>One off +50</span><span>Two off +20</span></div>
(line 547 goes. 14 words plus chips for 6 s)

**`more-games.js:563`** (high)

- Current: `<div class="tv-sub">Then guess: how many of the ${n} of us said YES?</div>`
- Problem: Shown under all 6 census questions. The narrator counts himself as a player, it's a colon hinge, and YES is in capitals mid-sentence. phone.js:690 repeats the line on every phone and needs the same change.
- Suggested: <div class="tv-sub">Now guess how many of the ${n} of you said yes.</div>

**`more-games.js:385`** (high)

- Current: `name: "Santa's Stopwatch: Hold the candle",
name: "Santa's Stopwatch: Catch the falling star",   (399)
name: "Santa's Stopwatch: 24.12",   (413)`
- Problem: A colon inside a round name, with sentence case after it, and 5 to 6 words where names get 4. The name is also the big phone title when the round starts (tv.js:919) and a row in the picker.
- Suggested: name: 'Hold the Candle', series: "Santa's Stopwatch",
name: 'Catch the Falling Star', series: "Santa's Stopwatch",
name: '24.12', series: "Santa's Stopwatch",
(tv.js:917 shows series in small type above the name. The phone title uses the short name)

**`more-games.js:485`** (high)

- Current: `? 'p50 ${M.fmt(byMs[Math.floor((byMs.length - 1) / 2)].ms)} · p99 ${M.fmt(byMs[byMs.length - 1].ms)} · ${near} of ${results.length} met the 300 ms SLO (+50)'
: 'Average ${M.fmt(avg)}${results.length > 2 ? ' · Most impatient: ${nameOf(byMs[0])} · Most patient: ${nameOf(byMs[byMs.length - 1])}' : ''} · ${near} of ${results.length} ${M.nearText} (+50)';`
- Problem: The results strip under both default stopwatch rounds has up to three middle dots, two label-colons, a '(+50)' tag, and p50, p99 and SLO in one line. The guide's 'let go first / held on longest' only fits the candle, but this line also serves 24.12.
- Suggested: Star, three stat boxes: `p50 ${M.fmt(byMs[Math.floor((byMs.length - 1) / 2)].ms)}`, `p99 ${M.fmt(byMs[byMs.length - 1].ms)}`, `${near} of ${results.length} under 300 ms, +50 each`
Candle and 24.12, a stat box `Average ${M.fmt(avg)}`, then: `${results.length > 2 ? `${nameOf(byMs[0])} was the most impatient and ${nameOf(byMs[byMs.length - 1])} the most patient. ` : ''}${near} of ${results.length} got ${M.nearText}, +50 each.`

**`more-games.js:504`** (high)

- Current: `'You got ${M.fmt(r.ms)}: ${api.ordinal(r.place)} of ${results.length}.'));`
- Problem: Every player's own result, twice a game. Colon hinge.
- Suggested: `${M.fmt(r.ms)} puts you ${api.ordinal(r.place)} of ${results.length}.`));

**`more-games.js:389`** (high)

- Current: `rules: 'Press and hold the candle on your phone. Let go at exactly <b>7.00 seconds</b>. There is no clock: count in your head.',`
- Problem: A full form ('There is'), a colon hinge, and three short sentences in a row.
- Suggested: rules: "Hold the candle on your phone and let go at exactly <b>7.00 seconds</b>. There's no clock, so count in your head.",

**`more-games.js:335`** (high)

- Current: `<div>Load <b>${target} presents</b> onto Santa's sleigh.</div>
<div>Everyone taps <b>COMMIT</b> on their phone <b>exactly once</b>. No turns. No talking.</div>
<div>Two taps at once is a <b>merge conflict</b>: the sleigh tips over and you start again.</div>`
- Problem: Race rules (335-337): 34 words for 8 s (budget 20). 'No turns. No talking.' is two fragments, and the rule needs git to make sense ('merge conflict'). The phone's CONFLICT stamp (phone.js:877) already carries that joke.
- Suggested: <div>Load <b>${target} presents</b>. Everyone taps COMMIT once, in any order, without talking.</div>
<div>If two of you tap together, the sleigh tips over and you start again.</div>
(25 words. Cut 'and you start again' to reach 20, since the tipping sleigh shows it)

**`more-games.js:201`** (high)

- Current: `<div class="race-head tv-sub">${attempt ? 'Attempt ${attempt} · ' : ''}Load <b>${target}</b> presents · everyone taps once
${mutex ? '<span class="badge">🔒 mutex</span>' : ''}</div>`
- Problem: The header for the whole race packs three facts and two middle dots, and 'everyone taps once' repeats the phone's own prompt.
- Suggested: <div class="race-head tv-sub">Load <b>${target}</b> presents${attempt ? `<small>Attempt ${attempt}</small>` : ''}
${mutex ? '<span class="badge">🔒 mutex</span>' : ''}</div>
(and the counter at 217 becomes `<b>${commits.length}</b> of ${target}`)

**`more-games.js:358`** (high)

- Current: `? '<b>SHIPPED.</b> Release 24.12 is out. Everyone gets +${pts}${mutex ? '' : ', double for doing it without a mutex'}.'`
- Problem: The ending of every race. 'Everyone gets +X, double for…' adds a comma clause after a cheer. Say what happened, then the points.
- Suggested: ? `<b>SHIPPED.</b> Release 24.12 is out${mutex ? '' : ' without a mutex, which pays double'}. +${pts} each.`

**`more-games.js:359`** (high)

- Current: `: '<b>Partial rollout:</b> ${best} of ${target} presents. Everyone gets +${pts}.';`
- Problem: A label-colon hinge, and 'Everyone gets' again. The stamp stays as the joke.
- Suggested: : `<b>Partial rollout.</b> ${best} of ${target} presents made it onto the sleigh. +${pts} each.`;

**`more-games.js:370`** (high)

- Current: `<h3>Release notes · v24.12</h3>
<div>${fails} merge ${fails === 1 ? 'conflict' : 'conflicts'}${culprits.length ? ' · git blame: ${esc(culprits.join(', '))}' : ''}</div>`
- Problem: The title and version are joined by a dot, and git blame hangs off the end of a line after another dot. It's an in-world release note, so the labels can stay, each on its own line.
- Suggested: <h3>v24.12 release notes</h3>
<div>${fails} merge ${fails === 1 ? 'conflict' : 'conflicts'}</div>${culprits.length ? `<div>git blame: ${esc(api.andList(culprits))}</div>` : ''}

**`more-games.js:327`** (high)

- Current: `const line = 'Waiting for: ${esc(api.andList(waiting.map((q) => q.name)))}';`
- Problem: Shown after 5 s of silence in nearly every race. Label-colon hinge.
- Suggested: const line = `Still waiting for ${esc(api.andList(waiting.map((q) => q.name)))}.`;

**`more-games.js:679`** (high)

- Current: `<div>An item appears on the TV. The first elf to bring it to <b>the table by the TV</b> lights a light on the tree: <b>+${FETCH_POINTS}</b>.</div>
<div><b>${esc(judge.name)}</b> is the judge and picks the winner on their phone.</div>
<div>Walk fast. Don't spill the glögi.</div>`
- Problem: Fetch rules (679-681), not on the guide's list: 42 words for 8 s (budget 20). 'lights a light', the points after a colon, players called 'elf' in a rule, and the judge line repeats what every item card says.
- Suggested: <div>Bring each item to <b>the table by the TV</b>. First one there lights a bulb on the tree.</div>
<div class="chips"><span>+${FETCH_POINTS} a bulb</span></div>
<div>Walk fast. Don't spill the glögi.</div>
(line 680 goes, since every item card names the judge, see 697. 21 words for 8 s)

**`more-games.js:697`** (high)

- Current: `<div class="small">Item ${i + 1} of ${items.length} · ${esc(judge.name)} judges</div>`
- Problem: On all 5 item cards. A middle dot between two facts that make one phrase.
- Suggested: <div class="small">Item ${i + 1} of ${items.length}, judged by ${esc(judge.name)}</div>

**`more-games.js:805`** (high)

- Current: `<div>You are the <b>Large Elf Model</b>. Each turn, everyone sends the <b>next word</b>.</div>
<div>Popular words are more likely to be picked, but anything can happen.</div>
<div>Your word is picked: <b>+50</b>. Only you sent it and it still won: <b>HALLUCINATION, +100</b>.</div>`
- Problem: Large Elf Model rules (805-807): 40 words for 7 s (budget 18). 'You are' isn't contracted, the scoring is two colon hinges, and the HALLUCINATION joke is explained before it happens.
- Suggested: <div>You're the <b>Large Elf Model</b>. Everyone sends the next word, and popular words usually win.</div>
<div class="chips"><span>Your word picked +50</span><span>Only you sent it +100</span></div>
(15 words plus chips. The HALLUCINATION stamp at 864 lands the joke when it happens)

**`more-games.js:889`** (high)

- Current: `api.show('<div class="llm">${chat(temp, '<div class="feedback">${ups} 👍 · ${rating.size - ups} 👎 · ${good
? 'Thank you! Your feedback trains the model. Every author gets +50.'
: 'Thank you! The model will try to do better.'}</div>')}</div>');`
- Problem: The vote counts and the thank-you are joined by two middle dots, twice a game. The chatbot parody text stays as it is.
- Suggested: api.show(`<div class="llm">${chat(temp, `<div class="feedback"><span class="tally">${ups} 👍</span><span class="tally">${rating.size - ups} 👎</span>${good
? `Thank you! Your feedback trains the model. Every author gets +50.`
: 'Thank you! The model will try to do better.'}</div>`)}</div>`);

**`more-games.js:126`** (high)

- Current: `<p>${consensus.map((b, i) => (b === null ? '<b>merge conflict</b>' : esc(Ornament.CARDS[i].short[b]))).join(' · ')}</p>`
- Problem: Opens every game. The office ornament's answers are joined by middle dots, and a tied answer is labelled 'merge conflict', a git joke on a screen that's already about hashes, collisions and a Snowflake Server.
- Suggested: <p class="tags">${consensus.map((b, i) => `<span>${b === null ? 'tie' : esc(Ornament.CARDS[i].short[b])}</span>`).join('')}</p>
(a CSS gap between the tags. The tied piece stays grey)

**`more-games.js:136`** (high)

- Current: `<p>${names(flakes)}: the rarest answers in the room</p>`
- Problem: Every game. A label-colon hinge, where a result should start with the name and a verb.
- Suggested: <p>${names(flakes)} gave the rarest answers in the room</p>

**`more-games.js:38`** (high)

- Current: `<div class="tv-sub">Look at your phone: you have a secret mission</div>`
- Problem: The first line of every game's mission briefing. Colon hinge.
- Suggested: <div class="tv-sub">There's a secret mission on your phone.</div>

**`more-games.js:83`** (high)

- Current: `? 'You completed your mission.'
: 'Your target was ${t ? t.name : 'gone'}, and the word was “${p.mission.word}”.'));`
- Problem: Every agent's last phone screen. The success line is flat where the head tonttu would say 'not bad', 'Your target was gone' reads like a riddle when the target has left, and the quotes are curly.
- Suggested: ? 'Your target said it. Not bad.'
: `Your target was ${t ? t.name : 'someone who left early'}, and the word was "${p.mission.word}".`));

**`more-games.js:626`** (high)

- Current: `You thought ${worst.avg.toFixed(1)} of us. The truth: ${worst.yes} of ${worst.of}.</div>
${eyes.length ? '<div class="tv-sub">Santa's best eyes: <b>${esc(api.andList(eyes))}</b>, ${top} points</div>' : ''}`
- Problem: Once a game. 'of us' again, and a 'The truth:' hinge that the linter misses because the template spans several lines. 'You thought' is used for what is really an average, and 'Santa's best eyes' makes Santa the judge.
- Suggested: The room guessed ${worst.avg.toFixed(1)} on average. It was ${worst.yes} of ${worst.of}.</div>
${eyes.length ? `<div class="tv-sub"><b>${esc(api.andList(eyes))}</b> read the room best, with ${top} points.</div>` : ''}

**`more-games.js:537`** (high)

- Current: `blurb: 'Confess anonymously. Guess how many said yes.',`
- Problem: The two-fragment template. The guide's suggestion ('Answer in secret, then guess how many') would repeat the rules card that follows 3.5 s later, so this one says something the rules don't.
- Suggested: blurb: 'Who here has done it? Only the count goes on the TV.',

**`more-games.js:161`** (high)

- Current: `blurb: 'Load the sleigh together, one tap each. Two at once and it tips over.',`
- Problem: The 'Do X. Y happens.' template, with a fragment ('Two at once and it tips over.').
- Suggested: blurb: 'Load the sleigh one tap each, and never two at once.',

**`more-games.js:796`** (high)

- Current: `blurb: 'The room is the AI. Write it one word at a time.',`
- Problem: The same two-sentence template, and it's unclear what 'it' is in 'Write it'.
- Suggested: blurb: 'The room becomes one chatbot and writes its reply word by word.',

**`more-games.js:274`** (medium)

- Current: `news = '<b>MERGE CONFLICT</b> on present #${n}: ${esc(name(a))} and ${esc(name(b))} committed at once.';`
- Problem: A colon after the stamp, and 'committed at once' adds a second git term next to MERGE CONFLICT. Let the stamp be the joke and say what people did.
- Suggested: news = `<b>MERGE CONFLICT</b> on present #${n}. ${esc(name(a))} and ${esc(name(b))} tapped together.`;
(and the phone note at 280 becomes `${name(a)} and ${name(b)} tapped together.`)

**`more-games.js:286`** (medium)

- Current: `news = '🔒 A senior elf added a <b>mutex</b>: after each commit, everyone is locked for one second.';`
- Problem: An emoji bullet and a colon hinge. The 🔒 belongs on the locked phones, and phone.js:875 already shows it there.
- Suggested: news = 'A senior elf has added a <b>mutex</b>. After each commit, everyone waits a second.';

**`more-games.js:129`** (medium)

- Current: `<h3>${groups.length ? 'Hash collisions' : 'No collisions. Closest pair'}</h3>`
- Problem: Two fragments where one sentence reads better.
- Suggested: <h3>${groups.length ? 'Hash collisions' : 'No collisions, but these two came close'}</h3>

**`rounds/merge.js:89`** (medium)

- Current: `blurb: 'Grab a present. Alone it is yours. Two or more and it rips.',`
- Problem: Shown in the picker every game. Three staccato sentences, one with a full form ('Alone it is yours').
- Suggested: blurb: 'Grab the present nobody else wants.',

**`rounds/casino.js:312`** (medium)

- Current: `blurb: 'Guess, pick your error bar, and bet your Christmas spirit.',`
- Problem: Shown in the picker every game. A decorative list of three that reads like a feature list.
- Suggested: blurb: 'Bet your Christmas spirit on how sure you are.',

**`rounds/merge.js:457`** (medium)

- Current: `<div>Presents are under the tree. <b>Grab one</b> on your phone.</div>
<div>Grab it <b>alone</b>: it is yours. A fast-forward merge.</div>
<div><b>Two or more</b> on the same present: it rips. Merge conflict, nobody gets it.</div>
<div>You can switch until the bell. Six grabs. Bluffing is encouraged.</div>`
- Problem: Merge rules (457-460): 44 words and 4 lines for 10 s. Colon hinges, 'it is yours', git terms in the rules ('A fast-forward merge', 'Merge conflict'), and 'Six grabs.' as a fragment.
- Suggested: <div>Grab a present on your phone. If anyone else grabs the same one, it rips.</div>
<div>Switch and bluff all you like until the bell.</div>
(24 words for 10 s. The header already says Grab 1 of 6, and the demo beside the card shows +300 alone and CONFLICT for two)

**`rounds/rooftop.js:327`** (medium)

- Current: `<div>The whole room rides Santa's sleigh. On every roof: <b>which is more?</b> (Or older, faster, colder…)</div>
<div>Right: stay on and <b>share the presents</b>. Wrong: fall off and <b>lose your sack</b>. Or <b>jump off</b> to keep it.</div>
<div>Fallen elves keep guessing from the snowbank. Three rides; the last one is Christmas Eve and pays <b>double</b>.</div>`
- Problem: Rooftop rules (327-329): 54 words for 10 s. Two label-colon hinges ('Right:… Wrong:…'), a semicolon, a list in brackets, and 'Fallen elves'.
- Suggested: <div>On every roof, pick one of two. Pick wrong and you fall off, sack and all, so jump while you're ahead.</div>
<div>The last ride pays <b>double</b>.</div>
(25 words for 10 s. The phones explain the snowbank when someone lands in it, rooftop.js:456)

**`rounds/derby.js:455`** (medium)

- Current: `<div>🦌 Each heat, a few of you <b>ride</b> as reindeer: three quick questions on your phone. Most right answers wins. Faster answers break ties.</div>
<div>🥕 Everyone else bets <b>5 carrots</b> on the winner. The winner's backers share the pot: <b>+10</b> points for each carrot won.</div>
<div>Riders: <b>+40</b> per right answer, <b>+80</b> for the win. Back the <b>dark horse</b> (fewest carrots) and your winnings double.</div>`
- Problem: Derby rules (455-457): 62 words for 10 s. Emoji bullets, colon hinges and scoring inside sentences. It also says bettors put 5 carrots 'on the winner', but they can spread up to 5 over several reindeer.
- Suggested: <div>A few of you race as reindeer each heat, and most right answers wins. Everyone else bets up to 5 🥕 on the winner.</div>
<div class="chips"><span>+40 a right answer</span><span>+80 for the win</span><span>+10 a carrot won</span></div>
(22 words plus chips. Explain the dark horse on the tote, where the 'Dark horse ×2' badge appears, derby.js:478)

**`rounds/casino.js:339`** (medium)

- Current: `<div>Guess the number, pick an <b>error bar</b>, and bet <b>0–100 %</b> of your spirit.</div>
<div>Truth inside your bar: the bet comes back <b>× the multiplier</b>. Outside: the bet is gone.</div>
<div class="cas-eg">Bet 20 ✨ on a ×4 bar: inside, 80 come back (+60 ✨). Outside, ${MINUS}20 ✨. At the end, your spirit becomes points.</div>`
- Problem: Casino rules (338-341): 54 words for 12 s. The 'Truth inside your bar: … Outside: …' hinge, a list of three, '0–100 %' in a sentence, and a worked example made of colons and fragments.
- Suggested: (339 goes. The how-to moves to the question screen's hint at 373: 'Guess on your phone, then pick a bar and how much to bet.')
<div>If the answer lands inside your bar, your bet comes back multiplied. If it lands outside, the house keeps it.</div>
<div class="cas-eg">20 ✨ on a ×4 bar: +60 or ${MINUS}20</div>
(about 34 words with line 338. 'The house' matches 'house limit' at 578 and keeps Santa off screen. The cash-out screen already says that spirit becomes points)

**`rounds/memory.js:765`** (medium)

- Current: `<div>A Christmas picture is loaded into memory for <b>6 seconds</b>. Then the garbage collector runs.</div>
<div>Then three questions about it, on your phone. <b>+${POINTS}</b> for each one you get right.</div>
<div>Remember the most and you are the biggest <b>memory leak</b>.</div>
<div>No photos of the TV, please. Caching is cheating.</div>`
- Problem: Memory rules (765-768), not on the guide's list: 49 words and 4 lines for 8 s (budget 20). Four dev terms on one card, two lines starting with 'Then', 'you are' not contracted, and '6 seconds' is wrong for the first picture, which stays 7 s (memory.js:748).
- Suggested: <div>Study the picture on the TV, then answer three questions about it on your phone.</div>
<div>No photos. Caching is cheating.</div>
<div class="chips"><span>+${POINTS} a right answer</span></div>
(20 words for 8 s. The title and the 'Memory dump' screen carry the leak joke)

**`rounds/memory.js:855`** (medium)

- Current: `api.view(p, a === undefined ? api.wait('Too slow', 'The answer: ${answer}.')
: a === q.answer ? api.wait('Recovered! +${POINTS}', 'The answer: ${answer}.')
: api.wait('Leaked', 'The answer: ${answer}. You said: ${q.options[a]}.'));`
- Problem: Every player sees this after each of the 9 questions. 'The answer:' and 'You said:' are hinges, and 'Leaked' for a wrong answer flips the round's metaphor, since the winner is the 'Biggest memory leak'.
- Suggested: api.view(p, a === undefined ? api.wait('Too slow', `It was ${answer}.`)
: a === q.answer ? api.wait(`+${POINTS}`, `Right, it was ${answer}.`)
: api.wait('Not quite', `It was ${answer}. You said ${q.options[a]}.`));

**`rounds/memory.js:883`** (medium)

- Current: `else if (leaks.length > 3) verdict.push('Biggest memory leaks: <b>${leaks.length} elves</b>, ${outOf(leaks, top, 'recovered')}.');
else verdict.push('Biggest memory ${leaks.length > 1 ? 'leaks' : 'leak'}: <b>${names(leaks)}</b>, ${outOf(leaks, top, 'recovered')}.');
if (sweepers.length && sweepers.length <= 3) verdict.push('Most efficient garbage ${sweepers.length > 1 ? 'collectors' : 'collector'}: ${names(sweepers)}, ${outOf(sweepers, low)}.');`
- Problem: The results start with a label instead of the name, and 'memory leak' and 'garbage collector' stack on the same screen as 'Memory dump'.
- Suggested: else if (leaks.length > 3) verdict.push(`<b>${leaks.length} elves</b> remembered the most, ${outOf(leaks, top)}.`);
else verdict.push(`<b>${names(leaks)}</b> remembered the most, ${outOf(leaks, top)}.`);
if (sweepers.length && sweepers.length <= 3) verdict.push(`${names(sweepers)} kept ${outOf(sweepers, low)}. Very tidy.`);

**`rounds/rooftop.js:498`** (medium)

- Current: `if (out.wrong.length) line += ' Splash: ${names(out.wrong)}.';
if (out.jumped.length) line += ' Jumped: ${names(out.jumped)}.';
if (out.dozed.length) line += ' Dozed off: ${names(out.dozed)}.';
if (answered) line += ' Snowbank: ${lucky.size} of ${answered} right.';`
- Problem: The result line under every roof (up to 15 a round) can stack four labels in a row: 'Splash: Aino. Jumped: Pekka. Dozed off: Mia. Snowbank: 3 of 5 right.'
- Suggested: if (out.wrong.length) line += ` ${names(out.wrong)} went splash.`;
if (out.jumped.length) line += ` ${names(out.jumped)} jumped.`;
if (out.dozed.length) line += ` ${names(out.dozed)} dozed off.`;
if (answered) line += ` From the snowbank, ${lucky.size} of ${answered} got it right.`;

**`rounds/rooftop.js:398`** (medium)

- Current: `? 'Riders: pick one, or <b>jump off</b> with ${plural(sack, 'present')}.'
: 'Riders: pick one. The sacks are empty, so nobody can jump yet.'}
Snowbank: ${plural(mult, 'present')} per right guess.</div>',`
- Problem: Under every roof question: two label-colons ('Riders:', 'Snowbank:') in one line.
- Suggested: ? `Pick one, or <b>jump off</b> with ${plural(sack, 'present')}.`
: 'Pick one. The sacks are empty, so nobody can jump yet.'}
From the snowbank, a right guess is worth ${plural(mult, 'present')}.</div>`,

**`rounds/rooftop.js:657`** (medium)

- Current: `<div class="rt-where">${head.label} · Roof ${head.k} of ${ROOFS} · ${plural(head.riders, 'rider')} aboard</div>`
- Problem: Three facts and two middle dots in the header of every roof.
- Suggested: <div class="rt-where">${head.label}, roof ${head.k} of ${ROOFS}<small>${plural(head.riders, 'rider')} aboard</small></div>

**`rounds/casino-phone.js:138`** (medium)

- Current: `return 'Inside: +${Math.max(1, Math.round((bet * n) / d))} ✨ · Outside: ${MINUS}${bet} ✨';`
- Problem: The preview under every bet: two label-colons and a middle dot.
- Suggested: return `+${Math.max(1, Math.round((bet * n) / d))} ✨ if it's inside, ${MINUS}${bet} ✨ if not`;

### Unclear or wrong

- memory.js:765 says the picture is 'loaded into memory for 6 seconds', but the first picture stays 7 s (SHOW = [7, 6, 6] at memory.js:748).
- more-games.js:563 and 593: the question asks about 'the ${n} of us' (everyone in the room, and the phone's number row also runs 0 to n), but the reveal counts only the people who answered ('7 of 10 said YES'). So two different totals appear on consecutive screens whenever someone sits a question out.
- more-games.js:624-626: the Census verdict card shows one question with no label saying why it was picked (it's the question the room misjudged most). Add a line such as 'The room's worst guess'.
- more-games.js:143-145: a player who is in a hash collision and is also the Snowflake Server gets 'Hash collision! +50 Snowflake Server! +100' as one big phone title, with two exclamation marks and nothing between the two awards.
- more-games.js:335-337 and 358: the race rules never say what the race is worth (+200 each if shipped without the mutex, +100 with it, 10 per present loaded on a partial rollout), so the line 'double for doing it without a mutex' is the first anyone hears of a bonus, after the race is over.
- more-games.js:336 'exactly once' stops being true after the mutex arrives: a bounced tap has to tap again (phone.js:876 'Bounced off the mutex. Tap again.'), and the CI bot taps for idle players.
- more-games.js:407: the star's nearText 'under the 300 ms SLO' is never shown, because line 485 hard-codes 'met the 300 ms SLO'. Editing 407 changes nothing.
- more-games.js:84 'Your target was gone' reads like a riddle when the target has left the game.
- memory.js:857 versus 884 and 904: a wrong answer is 'Leaked', but the winner is the 'Biggest memory leak', so the same word means forgetting and remembering in one round.
- derby.js:456 'Everyone else bets 5 carrots on the winner', but the phone takes up to 5 carrots spread over any reindeer (derby-phone.js:59, and derby.js:664 says 'Bet up to 5').
- derby.js:575 'No reindeer found a right answer. The carrots go to the reindeer.' The riders are the reindeer, so the second 'reindeer' reads as if the riders get the carrots.
- derby.js:535 uses 🐴, a horse, for a reindeer to make the 'dark horse' pun, which can read as a mistake.
- merge.js:219-220: the quorum sack's pay is a formula ('${sack.u} × the number of grabbers') to work out during a 14 s grab, and sack.u changes with the size of the room.
- merge.js:227 and 229: the TV says the Krampus box steals 'from the leader, ${lead.name}', while the leader's own phone says they would steal from the next player. Both are right, but the leader sees two different rules at the same moment.
- casino.js:339 says 'bet 0–100 % of your spirit', but the phone only offers 0, 10, 25, 50 and 75 % or all in (CHIPS at casino.js:17).
- casino.js:359 '· a number' tells the player nothing. The unit that would help (lakes, copies, metres) appears only on the phone.
- rooftop.js:182 'Poinsettias (joulutähti)' and derby.js:93 'Swede (rutabaga)' gloss themselves in brackets. rooftop.js:30 and 599 print formulas ('1 + 3 + 6 + … + 78 = 364', 'Points = 40 × √presents banked').
- more-games.js:217 '3 / 8' and memory.js:894 '7/9' use slashes where the rest of the game writes '3 of 8'.
- Thousands are formatted three ways. Rooftop Run uses commas (rooftop.js:212 for every rolling number, and the facts at 103, 155, 166, 172, 178), Merry Merge Conflict also uses commas (merge.js:70, merge-phone.js:16), and the casino uses a narrow no-break space (casino.js:198).
- rooftop.js:588 and derby.js:219 show a lone en dash for 'nobody' in the awards and 'no odds' on the tote. That's normal on a tote board, but the guide says empty values should be '?' or nothing.

### Keep as they are

- more-games.js:22 `Everyone gets a secret mission that runs all game.`
- more-games.js:44 `Missions run all game. And someone is after <i>you</i>…`
- more-games.js:53-54 `The missions are live` with `To check yours, hold 🕵 Mission at the top of your phone.`
- more-games.js:68 `${won} of ${agents.length} secret missions completed`
- more-games.js:143 `Hash collision! +50`
- more-games.js:323 `CI bot auto-committed for ${esc(lazy.name)}. They went to get glögi.`
- more-games.js:364 `Shipped!` with `Everyone gets +${pts}.`
- more-games.js:386, 400, 414 blurbs, which are also the phone prompts: `Let go at exactly 7.00 seconds.`, `Tap the moment the star appears.`, `Stop the clock at exactly 24.12 seconds.`
- more-games.js:403 `When the star appears on your phone, tap it. You get three tries, and your middle time counts. Tap too early and that try counts as 999 ms.`
- more-games.js:417 `Tap to start the stopwatch on your phone. It disappears after 5 seconds. Tap again at exactly <b>24.12</b>.`
- more-games.js:390, 404, 418 `Closest to 7.00 seconds`, `Fastest reactions`, `Closest to 24.12`
- more-games.js:515-530 the census questions, especially 523 (the last joulutorttu), 525 `Have you muted yourself on a call just to sigh?` and 526 `final_final_v2`
- more-games.js:599 `Bullseye! The room guessed ${avg.toFixed(1)} on average. It was ${yes}.`
- more-games.js:611 `${yes} of ${said.length} said YES. You guessed ${g.guess}.` (lower-case the yes)
- more-games.js:640 `NOT the game laptop!`
- more-games.js:652 `Be the first to bring the item to the table by the TV.`
- more-games.js:681 `Walk fast. Don't spill the glögi.`
- more-games.js:695, 704 `Bring ${item.what}!` with `First to the table by the TV wins.`
- more-games.js:708 `Who brought ${item.what} to the table first?` and 710 `Nobody brought it`
- more-games.js:724 `${winner.name} brought ${item.what}!` / `Nobody brought ${item.what}.`
- more-games.js:743 `The tree is lit!`
- more-games.js:757-764 the chatbot openings, e.g. `Commit message, Christmas Eve, 23:59: Fix` and `Stand-up, 23 December: Yesterday I` (in-world documents)
- more-games.js:816-817, 826, 862, 864, 879 the chatbot parody chrome: `Large Elf Model v24.12`, `temperature`, `Thinking...`, `(pretrained)`, `HALLUCINATION`, `Training data: ${names}`
- more-games.js:885, 890-891 `Rate this response`, `👍 Good response`, `Thank you! The model will try to do better.` (deliberate parody, mark voice-ok)
- merge.js:243 `Grabbing opens in a moment…`
- merge.js:247 `Psst…` with `The ? box holds ${box.name}. Keep it to yourself, or don't.`
- merge.js:335 `Nobody dared. The ? box held ${box.name}.`
- merge.js:369 `Force push! ${…} takes <b>${fmt(amt)}</b> from ${victim}.` (the stamp joke, then what happened)
- merge.js:443 `Nobody scored in this grab.`
- merge-phone.js:69-71 `You grabbed ${named(it)}. You can switch until the bell.` / `The bell rang. Look at the TV.`
- memory.js:292, 388, 489, 572, 665 `404: dog not found` and its siblings, stamped on the picture
- memory.js:802 `Garbage collected` with `0 bytes reachable` (the one joke on the garbage-collection screen)
- memory.js:818 `The picture is gone. Answer from memory, on your phone.`
- memory.js:888 `Memory dump`
- memory.js:281-663 the picture questions, plain and specific, e.g. `How many stockings hung on the fireplace?`, `What was the snowman holding?`
- casino.js:480 `Nobody placed a bet. The croupier yawns.`
- casino.js:511 `No bets at all. Santa has seen braver stand-ups.`
- casino.js:515 `Somewhere in between. Santa adds 20 % to all your estimates anyway.` (the one estimates joke)
- casino.js:587 `Nobody sat down at the table.`
- casino.js:86 `Builders finished it in about two weeks, and she visited on 11 June. Today the cabin is a souvenir shop.`
- casino.js:114 `Count only the lakes larger than one hectare and you get about 56 000.`
- rooftop.js:60 `In 1955 children trying to phone Santa reached a US air defence hotline instead. The colonel on duty played along.`
- rooftop.js:207 `…the sun is up in Rovaniemi for 2 h 14 min: time enough for Elf and a coffee.`
- rooftop.js:448 `You dozed off and slid down with ${plural(n, 'present')}, all safe. Keep guessing from the snowbank.`
- rooftop.js:557 `Everyone is in the snowbank. Back on the sleigh for the next ride.`
- rooftop.js:596 `Last elf standing`
- rooftop.js:635 `/dev/null` on the snowbank, the roof screen's one dev joke
- rooftop-phone.js:61 `Banks your sack now. You leave the sleigh for this ride.`
- derby.js:381 `Ride a reindeer through three questions, or bet carrots on who wins.`
- derby.js:513 `Dead heat! <b>${…}</b> share the win`
- derby.js:530-531 `The reindeer eat the <b>${result.pot}</b> carrots.` / `The <b>${result.pot}</b> carrots roll into the next heat.`
- derby.js:543 `No winner, so nobody collects.`
- derby.js:664 `Bet up to ${DERBY.carrots} carrots on the winner`
- derby.js:682 `Nobody backed you. Prove them wrong.`
- derby.js:734 `Right!` with `${l.deer} leaps ahead. +${DERBY.perRight}`
- derby.js:787 `No points this time. The reindeer thank you for the carrots.`
- derby-phone.js:59 `All ${max} carrots are down. Reset to move them.`
- derby-phone.js:93 `Odds on the TV`
