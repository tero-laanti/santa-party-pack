# Santa's Party Pack voice guide

This is for anyone writing words a player will see, from round names to error messages, and for any model asked to draft them. File references point into `public/` and `public/rounds/` as of 8 December 2026. In quoted game text, `{name}` and `{n}` stand for values the code fills in.

The setting is a Finnish developers' pikkujoulut: 8 to 16 colleagues, one TV, everyone's phone, 15 to 30 minutes, glögi in hand. The text is English, with a few Finnish words on purpose.


## Where the text stands today

The jokes are often good, and there isn't a single em dash. What gives the text away as model-written is the shape of the sentences and the decoration around them. Counts are source lines flagged by the linter at the end of this guide.

- Middle dots as separators, 43 lines: button countdowns `Send · 12` (phone.js:468, 626, 651, 694), the score chip `450 pts · 3rd of 12` (phone.js:206), `Host · 9 in` (phone.js:215), stat strips (more-games.js:485-486), headers like `Release notes · v24.12` (more-games.js:370), and the practice page title (practice.html:6).
- Label-colon hinges, 65 lines: `Alone: it is yours. Two or more: it rips.` (merge.js:11), `Truth inside your bar: the bet comes back × the multiplier. Outside: the bet is gone.` (casino.js:340), `Right: stay on and share the presents. Wrong: fall off and lose your sack.` (rooftop.js:328), `The answer: {a}. You said: {b}.` (memory.js:857).
- Blurbs cut from one template. 9 of the 17 are two short sentences: `Knit a sweater. Someone else gives it a slogan.` (games.js:70), `Make a wish. The others grant it, with a catch.` (games.js:296), `Finish the letter. Vote for the best ending.` (games.js:395), `Confess anonymously. Guess how many said yes.` (more-games.js:537).
- Staccato fragments: `No turns. No talking.` (more-games.js:336), `Tap once. Only once.` (phone.js:872), `You can switch until the bell. Six grabs. Bluffing is encouraged.` (merge.js:460).
- Emoji as bullets and title prefixes, 18 lines: `🎰 High roller` (casino.js:526), `🦌 Each heat, a few of you ride…` (derby.js:455), `📸 Photo finish` (derby.js:551), `🛷 Sack: {n}` (rooftop-phone.js:48), `🔇 Muted` (practice.js:67).
- Pun stacking. 113 lines carry a computing term. Merry Merge Conflict has 32 of them and Memory Leak 16, and Memory Leak's metaphor flips: a wrong answer is `Leaked` (memory.js:857) but the winner is the `Biggest memory leak` (memory.js:884, 904). Four of the five casino verdicts make the same estimates joke (casino.js:512-515).
- Explaining the joke: `This site uses cookies (pipari).` (ornament.js:10), `Porkkanalaatikko (carrot)` (ornament.js:14), `Points = 40 × √presents banked. Big sacks have diminishing returns.` (rooftop.js:599).
- Rules cards nobody can finish. Census shows 32 words for 6 seconds (more-games.js:546-551), Large Elf Model 40 words for 7 (more-games.js:805-810), Reindeer Derby 62 words for 10 (derby.js:455-457 and 23).
- Too many voices. Santa, North Pole HR, the croupier, a senior elf, the CI bot, and an "us" that answers census questions (more-games.js:547, 563, phone.js:690). Santa also sulks: `Nobody made it. Santa is disappointed.` (more-games.js:459).
- Small inconsistencies that add up. Three round names are in sentence case (`Ugly sweater`, games.js:69) and two switch case after a colon (`Santa's Stopwatch: Hold the candle`, more-games.js:385) while the rest are Title Case. Thousands are `180 000` in the casino (casino.js:198) but `520,000` in Rooftop Run (rooftop.js:155) and Merry Merge Conflict (merge.js:70). Curly quotes appear only in casino.js. Full forms where anyone would contract: `Alone it is yours` (merge.js:89), `There is no clock` (more-games.js:389), `That is more than the keypad holds.` (casino-phone.js:64).

These lines already sound like a person. Use them as the model:

- `Nobody backed you. Prove them wrong.` (derby.js:682)
- `No points this time. The reindeer thank you for the carrots.` (derby.js:787)
- `Nobody placed a bet. The croupier yawns.` (casino.js:480)
- `Psst…` then `The ? box holds {socks}. Keep it to yourself, or don't.` (merge.js:247)
- `CI bot auto-committed for {name}. They went to get glögi.` (more-games.js:323)
- `NOT the game laptop!` (more-games.js:640)
- `Walk fast. Don't spill the glögi.` (more-games.js:681)
- `Have you eaten the last joulutorttu in the office kitchen and said nothing?` (more-games.js:523)
- `The colonel on duty played along.` (rooftop.js:60)
- `…the sun is up in Rovaniemi for 2 h 14 min: time enough for Elf and a coffee.` (rooftop.js:207)
- `No slogan. It speaks for itself.` (games.js:111)
- `The real Santa is {name}` (tv.js:941)
- `Can't reach the game. Are you on the same Wi-Fi as the TV?` (phone.js:134)
- `End the game now and show the final scores?` (phone.js:229)

Each has a concrete thing in it (carrots, the game laptop, glögi, the colonel), a straight face, and one beat of humour that doesn't explain itself.


## Persona

The head tonttu. In code and docs you can call him päätonttu, formed like pääkokki (head chef). He never names himself on screen.

He runs Joulupukki's workshop at Korvatunturi and has worked a few hundred Christmas rushes. The players are this year's seasonal crew. He likes them and shows it the Finnish way: he keeps score fairly, notices what people did, and says "not bad" when he means it. He has seen every kind of elf and is hard to impress out loud. The workshop runs a lot like a software team, with a deploy on Christmas Eve, a CI bot and a senior elf who adds a mutex when things get messy, so he talks shop in passing and never stops to explain it.

He talks about the rest of the cast in the third person:

- Santa is the boss. Off screen, keeps lists, a little vain, never cruel. At the end a player takes his title (`The real Santa is {name}`), which is one reason Santa can't be the narrator.
- The croupier (Korvatunturi's Casino), the senior elf (Gift Race Condition), the CI bot, North Pole HR (the ornament questions) and the reindeer (Reindeer Derby, Rooftop Run) are workshop staff he can mention.
- In-world documents (the release notes, an HR form, a CI log) can use their real format, labels and all. That's part of the joke. Keep the format inside the document.

He never says I, we or us. He never cheers, never sulks, and never tells anyone how to feel.

Why him: he puts Christmas first, with the workshop, the sleigh and the dark afternoons as the setting, and dev jokes fit in as workshop slang. Understatement is his natural register, which suits a Finnish room, where big English-style praise sounds insincere and "ei hassumpi" (not bad) is a real compliment. And he knows the players are the show. Brooke Breit, creative director at Jackbox Games, put it this way: "We set players up to be the stars of the show."

Considered and dropped:

- Joulupukki himself. Warm, but "Ho ho ho" turns syrupy fast, a first-person Santa has to judge people (the naughty list in his own voice is a guilt trip), and the finale crowns a player the real Santa.
- The North Pole IT on-call elf. Fits developers, but doubles down on the dev puns the game already has too many of, and turns Christmas into a costume over a sprint review.


## The voice in one paragraph

Plain English with a Finnish attitude. Short sentences that still join up with and, but and so, written to be read aloud over party noise, with contractions. Facts come first: what to do, who won, how many points. Then at most one line of colour, usually understatement or a detail from the office, like the coffee machine, the last joulutorttu or a deploy on Christmas Eve. Christmas is the setting and the warmth, with glögi, piparit, the sleigh and the dark by half past three. Developer jokes are seasoning, one per screen and never explained. Nobody is cheered at or guilt-tripped. The players' own answers are the funniest thing on screen, so the text sets them up and gets out of the way.


## Rules

Each rule comes with a line from the game that breaks it, and a rewrite.

1. One narrator, the head tonttu. Players are "you" on a phone and "everyone" or "you" on the TV. He never says I, we or us.
   Not: `Then guess how many of us said YES.` (more-games.js:547)
   Write: `Then guess how many of you said yes.`

2. Write it to be said out loud, with contractions.
   Not: `There is no clock: count in your head.` (more-games.js:389)
   Write: `There's no clock, so count in your head.`

3. Rules are plain. The joke goes on the title, a result or a wait, never into the rule. A rule has to make sense to someone who has never used git.
   Not: `Two taps at once is a merge conflict: the sleigh tips over and you start again.` (more-games.js:337)
   Write: `If two of you tap together, the sleigh tips over and you start again.` The phone still stamps CONFLICT when it happens (phone.js:877), and that's where the joke lives.

4. A rules card gets at most 3 lines and 2.5 words for every second it's on screen: 15 words for 6 seconds, 25 for 10. That's slower than subtitles, because people are talking, holding a glass and reading from across the room. Scoring goes into chips under the text.
   Not: 32 words in 6 seconds on the Census card (more-games.js:546-548).
   Write: `Santa is counting office sins. Answer in secret, then guess how many said yes.` with the chips `Spot on +100`, `One off +50`, `Two off +20`.

5. Results start with the name and the number. One line of colour after that, at most.
   Not: `Biggest memory leak: {name}, 7 of 9 recovered.` (memory.js:884)
   Write: `{name} remembered the most, 7 of 9.`

6. Praise by understatement. Tease the choice, never the person, and never guilt anyone.
   Not: `Nobody made it. Santa is disappointed.` (more-games.js:459)
   Write: `No times came in. Call it a rehearsal.`
   Model: `Nobody backed you. Prove them wrong.` (derby.js:682)

7. Christmas first, dev second. One dev joke per screen. Never explain it, and never make it the only way to understand something.
   Not: `No quorum: 3 of the 5 needed. Split brain. The sack stays shut.` (merge.js:355), three terms in one line.
   Write: `Only 3 grabbed the sack and it needed 5, so it stays shut.`

8. Name real, specific things instead of greeting-card words.
   Not: `festive fun`, `holiday cheer`, `the magic of Christmas`.
   Write: `the last joulutorttu`, `the game laptop`, `the coffee machine`, `15:00 and already dark`.

9. Vary the rhythm. Join clauses with and, but, so and then. Use one fragment per screen at most and never two in a row. Neighbouring lines, and neighbouring blurbs in the round picker, shouldn't share a shape.
   Not: `No turns. No talking.` (more-games.js:336)
   Write: `No turns and no talking.`

10. No separators in text: no `·`, `|`, `•`, `—`, `→` or `/`. Use layout (two elements) or words (of, and, with). The table under "What replaces the dot" covers every current use.
    Not: `Send · 12` (phone.js:468)
    Write: a button that says `Send`, with the seconds in the clock badge.

11. Colons only for a label in a tight spot (a chip, a stat box, a release note) or to introduce a quote, and one per screen. Never `Label: consequence` inside a sentence. No semicolons on screen.
    Not: `Truth inside your bar: the bet comes back × the multiplier. Outside: the bet is gone.` (casino.js:340)
    Write: `If the answer lands inside your bar, your bet comes back multiplied. If it lands outside, Santa keeps it.`

12. One exclamation mark per screen, and only for something that just happened. None in rules, waits, errors or host text.
    Not: `16 elves are already playing. Cheer them on!` (tv.js:349)
    Write: `16 is all the sleigh takes. Get a glögi and heckle.`
    Fine as they are: `Shipped!`, `Dead heat!`, `Hash collision! +50`.

13. Emoji are pictures of things in the game, shown where the thing is: `5 🥕`, `✨ 120`, the fetch items, the derby category icons, the 🕵 mission chip, 🔒 on a locked phone. They are never bullets, never in front of a title or award, never mood, and never in an error.
    Not: `🎰 High roller` (casino.js:526)
    Write: `High roller`

14. Round names in Title Case, everything else in sentence case. Capitals are for stamps and answer buttons (COMMIT, CONFLICT, SHIPPED, YES, NO) and the odd one-word shout. Inside a sentence, yes and no are lower case.
    Not: `Ugly sweater` (games.js:69) in the same list as `Merry Merge Conflict` (merge.js:88)
    Write: `Ugly Sweater`

15. Numbers are digits. `+100` goes beside a name or in a chip, `100 points` in a sentence, never `pts`. Thousands take a narrow no-break space (U+202F), as casino.js:198 already does: `180 000`. Use a decimal point (`7.00 s`), a space before % (`20 %`), a real minus sign (`−20`), `5 to 10` for ranges in sentences and `5–10` with no spaces in tight labels. Ranks are `3rd of 12`, ties `=3rd of 12`. Clock times look like `15:00` and dates like `24 December`. `24.12` is only for the release-number joke.
    Not: `450 pts · 3rd of 12` (phone.js:206), `520,000 litres` (rooftop.js:155)
    Write: `450` above `3rd of 12`, and `520 000 litres`

16. At most one Finnish word per screen, spelled right with ä and ö, in its normal form. Never explain it, never add an English -s, never use a mission word. Glögi doesn't count against the limit, because it's simply what the drink is called.
    Not: `This site uses cookies (pipari).` (ornament.js:10)
    Write: `This site uses piparit.`

17. One name per thing. Santa is Santa, and Joulupukki only when the Finnish custom is the point. Players are elves only in counts and jokes (`three elves`). Points are points, and ✨ Christmas spirit stays in the casino. One metaphor can't mean two opposite things in the same round.
    Not: `Leaked` for a wrong answer (memory.js:857) when the winner is the `Biggest memory leak!` (memory.js:904)
    Write: `Not quite` for a wrong answer, so a leak only ever means remembering a lot.

18. Errors say what happened, then what to do. No blame, no jokes, no exclamation marks, no "Oops".
    Model: `Can't reach the game. Are you on the same Wi-Fi as the TV?` (phone.js:134)
    Not: `Hold on, it is coming back.` (phone.js:180)
    Write: `Hold on, it's coming back.`

19. Edge cases get one dry line and the game moves on. Write one for each: too few players, nobody answered, a tie, the host skipped, a late join, someone left mid-round.
    Model: `Nobody placed a bet. The croupier yawns.` (casino.js:480)

20. Host text is plain and names the consequence. No jokes on controls.
    Model: `End the game now and show the final scores?` (phone.js:229)
    Not: `Start · about 18 min` (phone.js:277)
    Write: `Start`, with `About 18 minutes with these rounds.` under it.

21. Don't explain: no formulas, no glosses, no "(that's a merge conflict)". If a rule needs a formula, it's too complicated for a TV.
    Not: `Points = 40 × √presents banked. Big sacks have diminishing returns.` (rooftop.js:599)
    Write: `Big sacks pay a little less per present.`

22. The players are the stars. Prompts are specific questions people want to answer. A placeholder is an example answer. Show the players' answers straight, without a comment on each.
    Model prompt: `Have you eaten the last joulutorttu in the office kitchen and said nothing?` (more-games.js:523)
    Model placeholders: `Ho ho no` (games.js:99), `I wish I was taller` (games.js:314)
    Not: `Your ending` (games.js:408)
    Write: an example ending for each letter, such as `a January with no meetings` for `Dear Santa, all I want for Christmas is…` (games.js:10).

### Length limits

| Where | Limit |
|---|---|
| Round name | 4 words at most, 2 or 3 is better |
| Blurb (round picker and TV title card, tv.js:917) | One sentence, 12 words at most |
| TV title | 4 words |
| Any other TV line | 14 words |
| Rules card | 3 lines, and 2.5 words per second it's shown |
| Phone title (wait screens) | 3 words |
| Phone body | 20 words |
| Phone prompt | 15 words. Trivia and census questions can run longer, since they're the content |
| Button | 1 to 3 words, verb first, no timer in the label |
| Chip | 3 or 4 words plus a number |
| Error | Two short sentences |

Current rules cards against the budget: Census 32 words in 6 s (budget 15), Large Elf Model 40 in 7 s (18), Gift Race Condition 34 in 8 s (20), Merry Merge Conflict 44 in 10 s (25), Rooftop Run 54 in 10 s (25), Reindeer Derby 62 in 10 s (25), Korvatunturi's Casino 54 in 12 s (30). Cut the words or show the card longer.

### Screen by screen

| Screen | Its job | Shape | Model |
|---|---|---|---|
| Title card (TV) | Say what the round is | Name, then the blurb | `Reindeer Derby`, `Ride a reindeer through three questions, or bet carrots on who wins.` (derby.js:380-381) |
| Rules card (TV) | How to play and how to score | Plain sentences, points in chips | `If two of you tap together, the sleigh tips over.` |
| Prompt (phone) | Ask the question | A real question | `Who brought {item} to the table first?` (more-games.js:708) |
| Button (phone) | Do the thing | Verb first | `Send`, `Jump off`, `No bet this heat` |
| Wait (phone) | Say where to look or what happens next | Short title and one line | `Eyes on the TV`, `Picture 2 of 5 is on the TV, and it won't stay long.` |
| Result (TV) | Who won and by how much | Name and number, then one line of colour | `{name} remembered the most, 7 of 9.` |
| Result (phone) | Your own outcome | The points and why | `You came 3rd of 12 with 450 points.` (tv.js:945) |
| Error | What broke and what to do | Two plain sentences | `Can't reach the game. Are you on the same Wi-Fi as the TV?` |
| Edge case | Why nothing happened | One dry line | `Nobody placed a bet. The croupier yawns.` |
| Host control | What the button does and what it costs | A plain question | `Give {name} the mission points? Only if their target said the word.` (phone.js:300) |

### What replaces the dot

| The dot now | Example | Replace with |
|---|---|---|
| Button plus countdown | `Send · 12`, `Done · 12`, `Got it · 12` (phone.js:468, 626, 651, 694) | `Send`, with the seconds in the `.clock` badge the choice view already uses (phone.js:481, 508) |
| Button plus a hint | `Start · about 18 min` (phone.js:277) | `Start`, with `About 18 minutes with these rounds.` under it |
| Two facts in a header | `Heat 2 of 3 · 🎄 Finnish Christmas` (derby.js:646, also derby.js:487, derby-phone.js:90, 126, rooftop.js:657) | Two elements: `Heat 2 of 3` in large type, `🎄 Finnish Christmas` smaller underneath |
| Two facts that make a phrase | `Item 2 of 5 · {name} judges` (more-games.js:697) | Words: `Item 2 of 5, judged by {name}` |
| A position | `Picture 2 of 5 · question 1 of 4` (memory.js:815, 844), `Question 3 of 8 · a year` (casino.js:359), `North Pole HR · question 2 of 6` (phone.js:402) | A comma or words: `Picture 2 of 5, question 1 of 4`, `Question 3 of 8` with the unit on the keypad, `Question 2 of 6 from North Pole HR` |
| A list | `Your tries: 300 ms · 312 ms · 290 ms` (phone.js:776, 780), the ornament answers (more-games.js:126), the answer tallies (tv.js:817), the LEM votes (more-games.js:889) | Commas and "and", like `api.andList`: `Your tries were 300, 312 and 290 ms.` Answers and tallies on the TV can be a row of small tags with a gap between them |
| A stat strip | `p50 312 ms · p99 650 ms · 5 of 9 met the 300 ms SLO (+50)` (more-games.js:485, and the candle version on 486) | Three stat boxes side by side, or a sentence (see Before and after) |
| Scoring line | `Exact: +100 · One off: +50 · Two off: +20` (more-games.js:548), `Inside: +60 ✨ · Outside: −20 ✨` (casino-phone.js:138) | Chips: `Spot on +100` `One off +50` `Two off +20`, and `+60 ✨ if it's inside` `−20 ✨ if not` |
| A tag on a value | `+300 · fast-forward merge` (merge.js:327), `values ×2` (merge-phone.js:96), `{name}'s pick` (games.js:354), `host` (tv.js:783), the unit and the number in words under the casino keypad (casino-phone.js:69, 75) | Its own small label next to the number or name: `187 888 lakes`, with `about 188 thousand` on a line of its own |
| Score chip | `450 pts · 3rd of 12` (phone.js:206) | The number on top, the rank under it |
| Host label | `Host · 9 in` (phone.js:215) | `Host`, with `9 in the room` as its own small label |
| Empty value | `·` in the casino tabs (casino-phone.js:183-185, casino.js:550), `·` while loading (practice.html:16) | `?` in a tab, and nothing at all while loading |
| Title and version | `Release notes · v24.12` (more-games.js:370), `3 merge conflicts · git blame: {names}` (more-games.js:372) | `v24.12 release notes`, and `git blame: {names}` on its own line (it's a release note, so the label stays) |
| Header with an attempt | `Attempt 2 · Load 8 presents · everyone taps once` (more-games.js:201) | `Load 8 presents` large, `Attempt 2` small |
| Page title and dropdown | `Practice · Santa's Party Pack` (practice.html:6), `Rooftop Run · 6 min` (practice.js:52-53) | `Santa's Party Pack practice`, and `Rooftop Run (6 min)` |


## Banned patterns

Each pattern says why readers take it for machine writing, how to find it, and what to write instead. "Now" is the count in today's code. The regexes run on the strings a player sees; all of them are in the linter at the end.

### B1. Middle dots and bullets as separators
Why it reads as AI: models compress information into one line with a decorative dot instead of laying it out or writing a sentence, and it shows up all over model-made interfaces and summaries. tropes.fyi lists Unicode decoration among the tells, and the game's own developer spotted the dots as a Claude habit. A person labelling a button writes "Send".
Detect: `[·•‧∙⋅]|&middot;`
Write instead: layout or words, as in the table above.
Now: 43 lines.

### B2. Em dashes, and spaced en dashes
Why it reads as AI: the best-known tell of the last few years. Wikipedia's list now files it as historical because most models are tuned away from it, but it cites a July 2026 Economist study in which Claude was the only current model still using em dashes more than professional writers. A spaced en dash is the same move in disguise. Wikipedia also notes that models which dropped the dash now write more full stops and commas than people do, so removing dashes alone leaves another tell behind. Vary the sentences too (B5, B6).
Detect: `—|&mdash;|\S\s+–\s+\S`
Write instead: a comma or a full stop, and "to" in ranges.
Now: no em dashes, 1 spaced en dash (casino-phone.js:129).

### B3. Not X but Y
Why it reads as AI: negative parallelism ("It's not X, it's Y", "not just X but Y") tops Wikipedia's list, sits at the centre of what Ethan Mollick called "Claudish" (Werner Robitza's write-up), and Ruben Hassid found it spreading through corporate writing.
Detect: `\b(not (just|only)\b|isn'?t just|rather than)|\bit'?s not [^.]{1,30}, it'?s\b`
Write instead: just say Y.
Now: 0. Keep it that way.

### B4. The label-colon hinge
Why it reads as AI: `Alone: it is yours. Two or more: it rips.` is note-taking compression, a label then a half-sentence, from the same family as the "Honest caveat: X" habit Robitza describes. Read aloud it sounds like a slide.
Detect (warning, because chips and release notes use labels legitimately): `\b[A-Z][a-z]+(?: [a-z]+){0,3}: (?:[a-z+−\d{]|<b>)`
Write instead: an if or when sentence, or a chip.
Now: 65 lines.

### B5. Two fragments in a row
Why it reads as AI: tropes.fyi lists short punchy fragments, Hassid calls the rhythm a metronome, and Wikipedia notes newer models leaning on short sentences and full stops. One fragment is a beat. Two in a row is a template.
Detect: `(?:^|[.!?] )(?:[\w'’]+ )?[\w'’]+\. (?:[\w'’]+ )?[\w'’]+[.!]`
Write instead: join them with a comma or "and".
Now: 7 lines, such as `No turns. No talking.` and `Tap once. Only once.` (`Socks. Again.` at tv.js:54 is an NPC's wish and can stay.)

### B6. One template for every blurb
Why it reads as AI: Hollis Robbins describes AI prose as balanced to an unnatural degree. When 9 of 17 blurbs are "Do X. Y happens.", the round picker reads as generated even though each line is fine alone.
Detect: on blurbs, `^[A-Z][^.?!]{3,50}[.?!] [A-Z][^.?!]{3,70}[.?!]$`, and read the picker top to bottom.
Write instead: mix the shapes. One sentence, a question, a little scene.
Now: 9 of 17 blurbs.

### B7. Decorative lists of three
Why it reads as AI: the rule of three is on both Wikipedia's list and tropes.fyi. Models build triplets for the rhythm, whether or not there are three things to list.
Detect (warning): `^(?=.{0,70}$)(?:[^,.!?]{2,30}, ){2,}(?:(?:and|or) )?[^,.!?]{2,40}[.!]$`
Write instead: list what is really there. If the game really has three steps, join them with "then".
Now: 3, such as `On your phone: guess, pick a bar, place your bet.` (casino.js:373)

### B8. Emoji as bullets and title prefixes
Why it reads as AI: Wikipedia lists emoji at the start of headings and list items, and designers count emoji-as-icons among the signs of vibe-coded UI (Fountain Institute, the anti-slop ban list).
Detect: `^\p{Extended_Pictographic}️?\s+[A-Z]` with the `u` flag.
Write instead: no emoji, or the emoji as the object itself (`5 🥕`).
Now: 18 lines. The 🕵 mission chip (phone.html:18, 26, phone.js:209) and the 👍/👎 rating in Large Elf Model (more-games.js:885, a parody of chatbot feedback) are deliberate; mark them voice-ok.

### B9. Chatbot cheer and "Oops"
Why it reads as AI: Wikipedia's list of chatbot pleasantries (Of course!, Certainly!, I hope this helps), and UX writers treat "Oops" as a cliché. In a Finnish room, big praise reads as insincere anyway.
Detect: `\b(oops|uh-?oh|whoops|yay|woo-?hoo|let['’]?s (go|get started|dive)|are you ready|awesome|amazing|incredible|great job|well done|you'?ve got this|cheer (them|us|everyone) on|ho ho ho)\b` (case-insensitive)
Write instead: the fact, or understatement.
Now: 1, `Cheer them on!` (tv.js:349). `HO HO HO` in Memory Leak (memory.js:319, 386) is painted on the sleigh in a picture; mark it voice-ok.

### B10. Exclamation marks in the wrong places
Why it reads as AI: models sprinkle them to sound friendly. Mailchimp's style guide allows one at a time at most, and none in failure messages.
Detect: two in one string, `!\s*!|![^!]{1,60}!`, and by eye in rules, waits, errors and host text.
Write instead: one, on an event.
Now: no doubles. About 35 strings have one, almost all on events. The two `Thank you!` lines in Large Elf Model (more-games.js:890-891) parody a chatbot and stay.

### B11. AI vocabulary and greeting-card filler
Why it reads as AI: Wikipedia keeps lists, by year, of words models overuse: delve, tapestry, testament, vibrant, foster, leverage, and lately practical, steady and quietly. Christmas has its own version: festive fun, holiday cheer, the magic of Christmas, winter wonderland.
Detect: `\b(delve|tapestry|testament|vibrant|seamless|elevate|unlock|leverage|embark|realm|showcase|foster|journey|festive (fun|cheer)|holiday cheer|spread the joy|magic of christmas|winter wonderland|'?tis the season|whether you'?re)\b`
Write instead: a specific noun.
Now: 0.

### B12. Hedges and announcements
Why it reads as AI: "It's worth noting", "Please note", "Here's how", "Let's" (tropes.fyi, Wikipedia). They announce the text instead of being it.
Detect: `\b(it['’]?s worth noting|note that|please note|keep in mind|just so you know|here['’]s (how|what|the)|let['’]s)\b`
Write instead: start with the thing itself.
Now: 0.

### B13. Explaining the word, the maths or the joke
Why it reads as AI: models don't trust the reader, so they gloss the Finnish word and print the formula. Everyone at this party knows what a pipari is.
Detect: `laatikko \(|\((pipari|carrot|swede)\)` for glosses, `\b[A-Z][a-z]+ = |√` for formulas.
Write instead: leave the word alone, and describe what happens instead of the maths.
Now: 2 lines of glosses (ornament.js:10, 14) and 1 formula (rooftop.js:599).

### B14. Pun stacking
Why it reads as AI: models commit to a theme on every line; the Hacker News thread on Claude habits complains about relentless metaphor. One pun is a joke. Five in a row is a theme park.
Detect: count the dev terms on each screen. More than one is a warning. This game's terms: merge, commit, mutex, hash, collision, quorum, split brain, rollout, leak, garbage collector, memory dump, p50, p99, SLO, CI, git blame, force push, fast-forward, hallucination, sprint, stand-up.
Write instead: one per screen, preferably on the title or a stamp.
Now: 113 lines. Merry Merge Conflict and Memory Leak stack three or more on some screens.

### B15. Mixed quotes and mixed case
Why it reads as AI: Wikipedia lists curly quotes and Title Case headings as tells, and mixing styles shows text pasted in from somewhere else.
Detect: `[‘’“”]` in source, and a look down the list of `name:` fields.
Write instead: straight quotes in source, and Title Case only for round names.
Now: 22 lines with curly quotes (casino.js and phone.js:649), and 5 round names off the pattern.

### B16. Secret mission words (a game rule)
Why: this one has nothing to do with AI. Any word from MISSION_WORDS (more-games.js:11-17) on screen hands an Undercover Tonttu agent a free win. The ones a Christmas writer reaches for are sauna (and joulusauna), Lapland, moose and hirvi, Moomin and Muumi, salmiakki, Nokia, penguin, karaoke, ABBA, Titanic, printer, Jira, Excel, Python and Linux.
Detect: the linter builds its regex from the list itself.
Write instead: Korvatunturi or Rovaniemi for Lapland, reindeer for moose, glögi for the sauna joke.
Now: 0.


## Finnish Christmas vocabulary

How to use Finnish words:

- At most one per screen. Glögi is exempt, because it's just the drink's name.
- Lower case for common nouns (glögi, tonttu, joulutorttu, pikkujoulut). Capitals for names (Korvatunturi, Rovaniemi) and inside round names (Undercover Tonttu).
- Get ä and ö right. It's glögi, never glogi or glögg.
- No italics, no quotation marks, no gloss. If the joke only works once the word is translated, the joke isn't ready.
- No English -s. For plurals, use the English word (elves, biscuits) or a fixed Finnish plural (piparit, pikkujoulut, laatikot).
- Let the content carry most of it: questions, food, places. The narrator's own Finnish is kept for a few set pieces, each used once a game.

| Word | What it is (for the writer only) | Use it for |
|---|---|---|
| glögi | Mulled drink, strong or alcohol-free | Anywhere. It's in everyone's hand |
| pikkujoulut | The pre-Christmas office party, this party | The lobby: `Welcome to the pikkujoulut.` |
| tonttu | Santa's elf, also the household spirit | Round names, the shout `Tonttu!`. On screen, the plural is "elves" |
| joulupukki | Santa, literally the Christmas goat | Only when the Finnish custom is the joke, such as the knock on the door on Christmas Eve |
| Onko täällä kilttejä lapsia? | Are there any good children here? What Joulupukki asks at the door | Once, on the lobby screen under the room code |
| No niin | Right then. The all-purpose Finnish start | Once, when the host starts the game: `No niin. First round.` |
| piparit, pipari | Gingerbread biscuits | Prizes and the cookie-banner joke |
| joulutorttu | Star-shaped pastry with prune jam | Office-kitchen crimes (more-games.js:523 already does this) |
| joulukinkku, kinkku | The Christmas ham | Food questions, waits: `The kinkku needs another hour.` |
| laatikot | The Christmas casseroles: porkkanalaatikko (carrot), lanttulaatikko (swede), imelletty perunalaatikko (sweetened potato) | Food debates, with no glosses |
| rosolli | Beetroot salad | Trivia, food debates |
| riisipuuro, manteli | Rice porridge, and the almond hidden in it for luck | Tie-breaks and random bonuses: `{name} found the almond. +50.` |
| Korvatunturi | The fell where Joulupukki lives | The workshop's address and the casino's name |
| Rovaniemi | Santa's hometown on the Arctic Circle | Facts (don't write Lapland, it's a mission word) |
| kaamos | The polar night, the dark season | Jokes about the dark: `It's kaamos outside, and the TV is the brightest thing in the room.` |
| jouluaatto | Christmas Eve, the main day in Finland | Mostly write Christmas Eve. Use the Finnish word for the last ride or a deadline |
| joulurauha | The Christmas peace, declared in Turku at noon on 24 December | Once, on the final scoreboard: `Joulurauha is declared. The scores are final.` |
| Hyvää joulua | Merry Christmas | Once, on the phones at the very end |
| Kippis | Cheers | The toast at the final scoreboard, once |
| ei hassumpi | Not bad, which is real praise | Results, sparingly. Mostly write `Not bad.` in English |
| Tapaninpäivä | 26 December | Day-off jokes |
| joulukuusi, himmeli | Christmas tree, straw mobile | Light Up the Tree, the ornament round |
| lumiukko, tonttulakki | Snowman, the red elf hat | Drawings, trivia, the avatars |
| loska | Slush | Weather jokes: `It's loska outside, so you might as well play round 3.` |

Never use:

- Mission words: sauna, joulusauna, Lapland, moose, hirvi, Moomin, Muumi, salmiakki, Nokia and the rest of MISSION_WORDS.
- Swearing. Perkele is funny at the bar, but this is a work party in front of a TV.
- Tourist-guide Finnish: sisu and kalsarikännit read as an outsider writing about Finns.
- Stereotype jokes about silent Finns. Researchers at the University of Jyväskylä call the silent Finn an academic myth, and the room is full of people who talk.


## Before and after

Real strings, rewritten in the voice. File and line are in today's code.

Titles and names

| Where | Before | After |
|---|---|---|
| games.js:69, 165, 295 | `Ugly sweater`, `Chimney whispers`, `Secret Santa from hell` | `Ugly Sweater`, `Chimney Whispers`, `Secret Santa from Hell` |
| more-games.js:385, 399, 413 | `Santa's Stopwatch: Hold the candle`, `Santa's Stopwatch: Catch the falling star`, `Santa's Stopwatch: 24.12` | `Hold the Candle`, `Catch the Falling Star`, `24.12`, each with `Santa's Stopwatch` in small type above the name (a new `series` field for the title card) |
| more-games.js:129 | `No collisions. Closest pair` | `No collisions, but these two came close` |
| casino.js:526-533 | `🎰 High roller`, `🎯 Bullseye`, `🙈 Confidently wrong`, `🛟 Too big to fail` | `High roller`, `Bullseye`, `Confidently wrong`, `Too big to fail` |
| derby.js:551 | `📸 Photo finish` | `Photo finish` |
| more-games.js:370 | `Release notes · v24.12` | `v24.12 release notes` |

Blurbs

| Where | Before | After |
|---|---|---|
| games.js:70 | `Knit a sweater. Someone else gives it a slogan.` | `Knit an ugly sweater and let someone else write its slogan.` |
| merge.js:89 | `Grab a present. Alone it is yours. Two or more and it rips.` | `Grab the present nobody else wants.` |
| casino.js:312 | `Guess, pick your error bar, and bet your Christmas spirit.` | `Bet your Christmas spirit on how sure you are.` |
| more-games.js:537 | `Confess anonymously. Guess how many said yes.` | `Who here has done it? Answer in secret, then guess how many.` |

Rules cards

| Where | Before | After |
|---|---|---|
| more-games.js:546-548, Census, 6 s | `Santa is counting office sins. Answer YES or NO: nobody sees your answer, only the count.` `Then guess how many of us said YES.` `Exact: +100 · One off: +50 · Two off: +20` | `Santa is counting office sins. Answer in secret, then guess how many said yes.` Chips: `Spot on +100` `One off +50` `Two off +20` |
| more-games.js:805-807, Large Elf Model, 7 s | `You are the Large Elf Model. Each turn, everyone sends the next word.` `Popular words are more likely to be picked, but anything can happen.` `Your word is picked: +50. Only you sent it and it still won: HALLUCINATION, +100.` | `You're the Large Elf Model. Everyone sends the next word, and popular words usually win.` Chips: `Your word picked +50` `Only you sent it +100`. Stamp HALLUCINATION on the TV when it happens |
| merge.js:457-460, 10 s | `Presents are under the tree. Grab one on your phone.` `Grab it alone: it is yours. A fast-forward merge.` `Two or more on the same present: it rips. Merge conflict, nobody gets it.` `You can switch until the bell. Six grabs. Bluffing is encouraged.` | `Grab a present on your phone. If anyone else grabs the same one, it rips. Switch and bluff all you like until the bell.` The header shows `Grab 1 of 6` |
| more-games.js:335-337, Gift Race Condition, 8 s | `Load 8 presents onto Santa's sleigh.` `Everyone taps COMMIT on their phone exactly once. No turns. No talking.` `Two taps at once is a merge conflict: the sleigh tips over and you start again.` | `Load 8 presents. Everyone taps COMMIT once, in any order, without talking. If two of you tap together, the sleigh tips over.` |
| more-games.js:389, Hold the Candle | `Press and hold the candle on your phone. Let go at exactly 7.00 seconds. There is no clock: count in your head.` | `Hold the candle on your phone and let go at exactly 7.00 seconds. There's no clock, so count in your head.` |
| casino.js:340 | `Truth inside your bar: the bet comes back × the multiplier. Outside: the bet is gone.` | `If the answer lands inside your bar, your bet comes back multiplied. If it lands outside, Santa keeps it.` |
| derby.js:455-457, 10 s | `🦌 Each heat, a few of you ride as reindeer: three quick questions on your phone. Most right answers wins. Faster answers break ties.` `🥕 Everyone else bets 5 carrots on the winner. The winner's backers share the pot: +10 points for each carrot won.` `Riders: +40 per right answer, +80 for the win. Back the dark horse (fewest carrots) and your winnings double.` | `Each heat, a few of you ride as reindeer and answer three quick questions. Everyone else bets 5 🥕 on the winner.` Chips: `+40 a right answer` `+80 for the win` `+10 a carrot won`. Explain the dark horse on the betting screen, where it matters |
| rooftop.js:327-329, 10 s | `The whole room rides Santa's sleigh. On every roof: which is more? (Or older, faster, colder…)` `Right: stay on and share the presents. Wrong: fall off and lose your sack. Or jump off to keep it.` `Fallen elves keep guessing from the snowbank. Three rides; the last one is Christmas Eve and pays double.` | `On every roof, pick one of two. Pick wrong and you fall off, sack and all, so jump while you're ahead. The last ride pays double.` Tell fallen players about the snowbank when they land in it |

Prompts and hints

| Where | Before | After |
|---|---|---|
| ornament.js:10 | `This site uses cookies (pipari).` | `This site uses piparit.` |
| ornament.js:14 | `Porkkanalaatikko (carrot)`, `Lanttulaatikko (swede)` | `Porkkanalaatikko`, `Lanttulaatikko` |
| more-games.js:563 | `Then guess: how many of the {n} of us said YES?` | `Now guess how many of the {n} of you said yes.` |
| casino.js:373 | `On your phone: guess, pick a bar, place your bet.` | `Guess on your phone, then pick a bar and how much to bet.` |
| phone.js:402 | `North Pole HR · question {i} of 6` | `Question {i} of 6 from North Pole HR` |
| more-games.js:38 | `Look at your phone: you have a secret mission` | `There's a secret mission on your phone.` |
| more-games.js:286 | `🔒 A senior elf added a mutex: after each commit, everyone is locked for one second.` | `A senior elf has added a mutex. After each commit, everyone waits a second.` The 🔒 belongs on the locked phones |
| games.js:408 | placeholder `Your ending` | An example ending for each letter, such as `a January with no meetings` for `Dear Santa, all I want for Christmas is…` |

Buttons and chrome

| Where | Before | After |
|---|---|---|
| phone.js:468, 626, 651, 694 | `Send · 12`, `Done · 12`, `Got it · 12` | `Send`, `Done`, `Got it`, with the seconds in the clock badge (phone.js:481, 508) |
| phone.js:277 | `Start · about 18 min` | `Start`, with `About 18 minutes with these rounds.` under it |
| derby-phone.js:49 | `Lock: no bet` | `No bet this heat` |
| rooftop-phone.js:48, 51 | `🛷 Sack: 4`, `❄️ Snowbank: 2 presents per right guess` | `4 presents in your sack`, `2 presents for each right guess from the snowbank` |
| practice.js:67 | `🔇 Muted`, `🔊 Sound` | `Sound off`, `Sound on` |
| practice.html:6, practice.js:53 | `Practice · Santa's Party Pack`, `Rooftop Run · 6 min` | `Santa's Party Pack practice`, `Rooftop Run (6 min)` |
| casino-phone.js:183-185 | `·` in an empty tab | `?` |

Results

| Where | Before | After |
|---|---|---|
| more-games.js:358 | `SHIPPED. Release 24.12 is out. Everyone gets +200, double for doing it without a mutex.` | `SHIPPED` as the stamp, then `Release 24.12 is out and nobody needed a mutex, so it's +200 each.` |
| more-games.js:485 | `p50 312 ms · p99 650 ms · 5 of 9 met the 300 ms SLO (+50)` | Three stat boxes: `p50 312 ms`, `p99 650 ms`, `5 of 9 under 300 ms, +50 each` |
| more-games.js:486 | `Average 6.84 s · Most impatient: {name} · Most patient: {name} · 4 of 9 within half a second (+50)` | `{name} let go first and {name} held on longest. 4 of 9 got within half a second, +50 each.` |
| merge.js:355 | `No quorum: 3 of the 5 needed. Split brain. The sack stays shut.` | `Only 3 grabbed the sack and it needed 5, so it stays shut.` |
| casino.js:512-514 | `Overconfident: tight error bars, wrong answers. A lot like the sprint estimates.` `Well calibrated. Santa would like a word about your sprint estimates.` `Very safe. Santa suspects there is padding in your estimates too.` | `Narrow bars and wrong answers. Confident, though.` `Well calibrated. The croupier is getting nervous.` `Wide bars all round. The croupier went to get a glögi.` Keep casino.js:515 as the one estimates joke |
| memory.js:884-885 | `Biggest memory leak: {name}, 7 of 9 recovered.` `Most efficient garbage collector: {name}, 2 of 9.` | `{name} remembered the most, 7 of 9.` `{name} kept 2 of 9. Very tidy.` The title `Memory dump` stays as the screen's one joke |
| derby.js:512 | `{deer} wins! {name}: 3 right answers in 4.2 s` | `{deer} wins! {name} got 3 right in 4.2 s.` |
| more-games.js:626-627 | `You thought 4.2 of us. The truth: 6 of 12.` `Santa's best eyes: {name}, 220 points` | `You guessed 4.2. It was 6 of 12.` `{name} read the room best, with 220 points.` |
| rooftop.js:599 | `Points = 40 × √presents banked. Big sacks have diminishing returns.` | `Big sacks pay a little less per present.` |
| tv.js:945 | `The end`, `You came 3rd of 12 with 450 points.` | `Hyvää joulua`, `You came 3rd of 12 with 450 points.` |

Waits

| Where | Before | After |
|---|---|---|
| tv.js:349 | `The room is full`, `16 elves are already playing. Cheer them on!` | `The room is full`, `16 is all the sleigh takes. Get a glögi and heckle.` |
| tv.js:584 | `Got it`, `Look at the TV.` after every answer, all night | Rotate the title between `Got it`, `Noted`, `Sent north` and `Wrapped` |
| memory.js:855-857 | `Too slow`, `The answer: {a}.` / `Recovered! +50`, `The answer: {a}.` / `Leaked`, `The answer: {a}. You said: {b}.` | `Too slow`, `It was {a}.` / `+50`, `Right, it was {a}.` / `Not quite`, `It was {a}. You said {b}.` |
| phone.js:776 | `Your tries: 300 ms · 312 ms · 290 ms. Watch the TV.` | `Your tries were 300, 312 and 290 ms. The middle one counts.` |
| phone.js:206 | `450 pts · 3rd of 12` | `450`, with `3rd of 12` under it |
| memory.js:776 | `Picture 2 of 5 is loading into memory. It is only on the TV.` | `Picture 2 of 5 is on the TV, and it won't stay long.` |

Errors and edge cases

| Where | Before | After |
|---|---|---|
| more-games.js:459 | `Nobody made it. Santa is disappointed.` | `No times came in. Call it a rehearsal.` |
| phone.js:180 | `Hold on, it is coming back.` | `Hold on, it's coming back.` |
| casino-phone.js:64 | `That is more than the keypad holds.` | `That's more than the keypad holds.` |
| casino-phone.js:129 | `180 000 – 200 000` | `180 000 to 200 000` |

Host

| Where | Before | After |
|---|---|---|
| phone.js:215 | `Host · 9 in` | `Host`, with `9 in the room` as its own label |
| phone.js:296 | `Who completed their mission? Ask them to hold 🕵 Mission on their phone, and check that their target said the word.` | `Who shouted Tonttu? Have them hold 🕵 Mission to show you the word. If their target really said it, tap their name.` |

Keep as they are: the lines listed under "Where the text stands today", plus `Give {name} the mission points? Only if their target said the word.` (phone.js:300), `Enter the room code from the TV.` (phone.js:109), `Nobody sees your answer, only the count.` (phone.js:689) and `The real Santas are {names}` (tv.js:942).


## Checklist for writing a new round's text

- [ ] Name: Title Case, 4 words at most, one pun at most, no mission word.
- [ ] Blurb: one sentence of 12 words at most, in a different shape from the blurbs next to it in the picker.
- [ ] Rules card: 3 lines at most, 2.5 words per second it's shown, scoring in chips, readable by someone who has never used git.
- [ ] Phone prompts: 15 words at most, a real question, placeholders that are example answers.
- [ ] Buttons: 1 to 3 words, verb first, no countdown in the label.
- [ ] Waits: each says where to look or what happens next. Vary the title if players will see it more than twice.
- [ ] Results: name and number first, one line of colour at most, and a personal result on each phone.
- [ ] Edge cases written: too few players, nobody answered, a tie, the host skipped, a late join, someone left mid-round.
- [ ] One dev joke per screen. List the round's dev terms and check that none is explained or needed to follow a rule.
- [ ] Finnish: one word per screen at most, spelled right, not glossed, not on the mission list.
- [ ] Numbers: digits, `+50` chips, narrow no-break space in thousands, real minus sign, no "pts".
- [ ] No `·`, em dash, spaced en dash, emoji bullets, or "!" outside events.
- [ ] Every line sounds like the head tonttu: no I or we, no cheering, no sulking.
- [ ] `node tools/voice-lint.js` shows no errors, and each warning is fixed or marked voice-ok with a reason.
- [ ] Read every screen aloud at party speed, glass in hand, and time the rules card.
- [ ] Play it on practice.html with NPCs, TV muted, and note anything you had to explain out loud.


## How to keep it human

1. Give the voice one owner. One person reads every pull request that changes player-facing text, against this guide, and has the last word.
2. Run the linter on every pull request, in its own workflow so it never depends on the Slopfest deploy. Errors block. A warning is fixed or marked `voice-ok` with a reason on the same line, like `// voice-ok: painted on the sleigh`.
3. Read it aloud, in the head tonttu's voice, at party speed. Jackbox's Roomerang team found that hearing the host read the lines showed them where players still needed clarification or instruction. If you stumble or run out of breath, rewrite.
4. Time the rules card with a stopwatch. If you can't read it out loud before it disappears, nobody at the party will read it at all.
5. Use the colleague test. Mix five new lines with five lines from the keep list and ask two colleagues who use chatbots daily to pick the machine ones. Russell, Karpinska and Iyyer (2025) found that people who use LLMs a lot are very good at spotting LLM text, and a developer party is full of them. If they pick yours, rewrite.
6. Write from the real office. Keep a list of true details (the coffee machine, meeting-room names, the build that always breaks on a Friday, who brings the piparit) and use them. Hollis Robbins describes AI prose as smooth but without images, and a specific detail is an image.
7. If a model drafts text, give it this guide, ask for five options per line, then pick one and rewrite it by hand. Never paste a whole screen. A ban list alone only moves the tic somewhere else: when models stopped using em dashes, they started writing more full stops than people do.
8. Keep a swipe file of lines that got a laugh or a groan in playtests, and add to it after the party. Next year's text starts there.
9. Before the party, play the whole pack on practice.html with NPCs (TV muted) and read every screen once, start to finish.

### The linter

Suggested file: `tools/voice-lint.js`. Run it with `node tools/voice-lint.js` from the repo root. It exits with 1 if there are errors. On today's code it reports 48 errors (43 middle-dot lines, 3 chatbot cheers of which 2 are the sleigh's HO HO HO, 1 "pts", 1 spaced en dash) and 122 warnings, so the first run doubles as a to-do list.

```js
// voice-lint: flags text the voice guide bans. Run: node tools/voice-lint.js
// It reads what a player can see (quoted strings, and text between HTML tags)
// in public/*.js, public/*.html and public/rounds/*.js.
// A line with "voice-ok" in it is skipped: say why next to it.
'use strict';
const fs = require('fs');
const path = require('path');
const root = process.argv[2] || path.join(__dirname, '..', 'public');
const files = [root, path.join(root, 'rounds')].flatMap((dir) => fs.readdirSync(dir)
  .filter((f) => /\.(js|html)$/.test(f)).map((f) => path.join(dir, f)));
// [level, message, regex, 'line' to test the whole source line instead of each string]
const RULES = [
  ['error', 'middle dot or bullet as a separator', /[·•‧∙⋅]|&middot;/, 'line'],
  ['error', 'em dash', /—|&mdash;/, 'line'],
  ['error', 'spaced en dash (write "to")', /\S\s+–\s+\S/, 'line'],
  ['error', 'chatbot cheer', /\b(oops|uh-?oh|whoops|yay|woo-?hoo|let['’]?s (go|get started|dive)|are you ready|awesome|amazing|incredible|great job|well done|you'?ve got this|cheer (them|us|everyone) on|ho ho ho)\b/i],
  ['error', 'AI or greeting-card vocabulary', /\b(delve|tapestry|testament|vibrant|seamless|elevate|unlock|leverage|embark|realm|showcase|foster|journey|festive (fun|cheer)|holiday cheer|spread the joy|magic of christmas|winter wonderland|'?tis the season|whether you'?re)\b/i],
  ['error', 'hedge or announcement', /\b(it['’]?s worth noting|note that|please note|keep in mind|just so you know|here['’]s (how|what|the)|let['’]s)\b/i],
  ['error', 'two exclamation marks in one string', /!\s*!|![^!]{1,60}!/],
  ['error', '"pts"', /(\d|\{x\})\s*pts\b/],
  ['error', 'Finnish word with an English -s', /\b(tonttu|pipari|joulutorttu|glögi|pukki|kinkku)s\b/i],
  ['warn', 'not X but Y', /\b(not (just|only)\b|isn'?t just|rather than)|\bit'?s not [^.]{1,30}, it'?s\b/i],
  ['warn', 'emoji in front of a title or line', /^\p{Extended_Pictographic}️?\s+[A-Z]/u],
  ['warn', 'Finnish word explained in brackets', /laatikko \(|\((pipari|carrot|swede)\)/i],
  ['warn', 'formula on screen', /\b[A-Z][a-z]+ = |√/],
  ['warn', 'colon hinge (write the sentence)', /\b[A-Z][a-z]+(?: [a-z]+){0,3}: (?:[a-z+−\d{]|<b>)/],
  ['warn', 'two fragments in a row', /(?:^|[.!?] )(?:[\w'’]+ )?[\w'’]+\. (?:[\w'’]+ )?[\w'’]+[.!]/],
  ['warn', 'list of three (needed, or rhythm?)', /^(?=.{0,70}$)(?:[^,.!?]{2,30}, ){2,}(?:(?:and|or) )?[^,.!?]{2,40}[.!]$|^(?=.{0,70}$)[^,.!?]{2,30}, [^,.!?]{2,30},? (?:and|or) [^,.!?]{2,40}[.!]$/i],
  ['warn', 'narrator counted as a player', /\bof us\b/i],
  ['warn', 'guilt trip', /\b(disappointed|ashamed)\b/i],
  ['warn', 'curly quote (the source uses straight ones)', /[‘’“”]/],
];
// Every secret mission word, so no screen says one out loud.
const list = fs.readFileSync(path.join(root, 'more-games.js'), 'utf8').match(/MISSION_WORDS = \[([\s\S]*?)\];/)[1];
const MISSION = [...list.matchAll(/'([^']+)'/g)]
  .flatMap((m) => m[1].replace(')', '').split(' (or '))
  .map((w) => [`secret mission word "${w}"`, new RegExp(`\\b${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)]);
// What is on screen: quoted strings and text between tags, with ${...} shown as {x}.
const strings = (line) => [
  ...[...line.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]),
  ...[...line.matchAll(/>([^<>]*[A-Za-z][^<>]*)</g)].map((m) => m[1]),
].map((s) => s.replace(/<[^>]*>/g, '').replace(/\$\{[^{}]*\}/g, '{x}').trim()).filter((s) => /[A-Za-z]/.test(s));
const counts = {};
let errors = 0;
for (const file of files) {
  let inList = false;
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (/MISSION_WORDS = \[/.test(line)) inList = true;
    const skip = inList || /^\s*(\/\/|\*)/.test(line) || /voice-ok/.test(line);
    if (inList && /\];/.test(line)) inList = false;
    if (skip) return;
    const texts = strings(line);
    const hits = [];
    for (const [level, id, re, where] of RULES) {
      const text = where === 'line' ? (re.test(line) ? line.trim() : null) : texts.find((t) => re.test(t));
      if (text) hits.push([level, id, text]);
    }
    for (const [id, re] of MISSION) {
      const text = texts.find((t) => re.test(t.toLowerCase()));
      if (text) hits.push(['error', id, text]);
    }
    for (const [level, id, text] of hits) {
      counts[id] = (counts[id] || 0) + 1;
      if (level === 'error') errors++;
      console.log(`${path.relative(process.cwd(), file)}:${i + 1}  ${level}  ${id}: ${text.slice(0, 70)}`);
    }
  });
}
console.log(`\n${Object.entries(counts).map(([id, n]) => `${String(n).padStart(4)}  ${id}`).join('\n')}`);
console.log(errors ? `\n${errors} errors` : '\nNo errors');
process.exit(errors ? 1 : 0);
```

A pull-request workflow for it, `.github/workflows/voice.yml`:

```yaml
name: Voice
on: pull_request
jobs:
  voice:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: lts/*
      - run: node tools/voice-lint.js
```

What the linter can't catch, and a reviewer has to: one dev joke per screen, rhythm across neighbouring lines, whether a joke explains itself, whether a line sounds like the head tonttu, and whether the rules card fits its time.


## Sources

- Wikipedia, Signs of AI writing (read December 2026): https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- The Economist, "How to spot AI writing", 30 July 2026, as cited on the Wikipedia page above
- tropes.fyi, a catalogue of AI writing tropes: https://tropes.fyi/tropes-md
- Werner Robitza, "The One Thing I Hate About Claude", 22 June 2026: https://slhck.info/software/2026/06/22/claudish
- Hacker News discussion of Claude's writing habits: https://news.ycombinator.com/item?id=49461817
- Ruben Hassid, "It's not X, it's Y", 29 April 2026: https://ruben.substack.com/p/its-not-x-its-y
- Hollis Robbins, "How to tell if something is AI-written", 13 August 2025: https://hollisrobbinsanecdotal.substack.com/p/how-to-tell-if-something-is-ai-written
- Jenna Russell, Marzena Karpinska and Mohit Iyyer, 2025, on how well frequent LLM users detect AI text: https://arxiv.org/abs/2501.15654
- Laith0003, Anti-AI-slop ban list: https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list.md
- Jeff Humble, Fountain Institute, signs of a vibe-coded UI: https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui
- Mailchimp Content Style Guide, grammar and mechanics: https://styleguide.mailchimp.com/grammar-and-mechanics/
- Kate Moran, Nielsen Norman Group, "The Four Dimensions of Tone of Voice", 17 July 2016: https://www.nngroup.com/articles/tone-of-voice-dimensions/
- C.J. Tuor, Jackbox Games, "The Science of Creating a Quiplash Prompt", 14 May 2019: https://www.jackboxgames.com/the-science-of-creating-a-quiplash-prompt/
- Brooke Breit, Jackbox Games, Roomerang dev diary 3, 27 June 2022: https://www.jackboxgames.com/behind-the-scenes-of-roomerang-dev-diary-3/
- Room Escape Artist podcast with Brooke Breit, 22 October 2024: https://roomescapeartist.com/2024/10/22/comedy-collaboration-brooke-breit-creative-director-jackbox-games-repod-s8e4/
- elon.io, Finnish pragmatics, emotional expression: https://elon.io/grammar/finnish/pragmatics/emotional-expression
- Margarethe Olbertz-Siitonen and Marko Siitonen, University of Jyväskylä, on the silent Finn as an academic myth: https://jyx.jyu.fi/bitstream/123456789/53141/1/artikkeliolbertzsiitonensiitonenfinal.pdf
- Wikipedia, Christmas in Finland: https://en.wikipedia.org/wiki/Christmas_in_Finland
- Time Out, meeting Santa in Finland: https://www.timeout.com/finland/travel/meeting-santa-in-finland-everything-you-need-to-know
