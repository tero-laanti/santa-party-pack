# The Paperitonttu plan

8 December 2026. Written for the owner first, and for the Fable agents who will build it. It plans the whole redesign of Santa's Party Pack in the cut-paper look you chose. No game code has been changed.

Four sketches go with the plan, in `paperitonttu-sketches/`. Each one is an HTML file and a PNG. You asked for three. The fourth is extra, because the screen the TV shows most often is the one where phones are answering.

| Sketch | PNG | What it shows |
|---|---|---|
| TV lobby with 12 players | `paperitonttu-sketches/tv-lobby.png` | The join sheet with the QR code, the address and the room code, and one chain of 12 paper elves with their names |
| TV scoreboard with 16 players | `paperitonttu-sketches/tv-scoreboard.png` | Sixteen tags on two cords, the totals, and a straw sticker for what the round added |
| Phone, the Census guess | `paperitonttu-sketches/phone-census.png` at 390 by 844, and `phone-census@3x.png` at the sharpness of a real iPhone | One thumb, one decision, one big straw button |
| TV while 16 phones answer | `paperitonttu-sketches/tv-answering.png` | The question, the timer strip, and who is in |

They are made with the same technique as the Census reveal you liked. `paperitonttu-sketches/engine.js` is that mockup's drawing code, turned into one shared file. `cast.js` holds the 16 made-up players. The fonts are stand-ins that are already on this Mac. Section 2.3 names the free fonts that replace them. Nothing was downloaded, and the pages link to nothing online. The pages draw themselves in Chrome on a Mac. Anywhere else they show their PNG.

## The short version

- Every screen is one table top seen from above, covered in night-blue paper. Everything on it is a piece of paper, twine or straw. One candle lights it from the top left.
- Every player is a paper elf. The hat is the player's colour, and the same hat sits on the TV and on the phone. There are eight colours, plain for players 1 to 8 and striped for players 9 to 16.
- The six lobby questions cut your elf. Dress or trousers, heart or star, belt or buttons, braids or beard, tall hat or bobble hat, snow brim or none. That makes 64 different elves, so sixteen identical dolls can't happen, and twins are easy to see.
- A hat going on means you are counted. It works for joining, for answering, and for a yes in the Census.
- The paper is drawn by a small engine. Real hands can still come in, through shapes that colleagues cut and sounds that you record. I recommend building the drawn path first. A craft evening is an extra that can happen at any time.
- The round list changes. Three rounds go and two come on by default. Large Elf Model gets shorter and leaves the default list, if you agree. The Census drops to five questions. Five new rounds are proposed, and three of them come from the paper world.
- Scoreboards show what each round added, and the big luck swings get smaller.
- The build keeps the plain setup. HTML, CSS and JS files, no build step, and it still works offline.
- There is no deadline in this plan. The phases follow what makes sense to build and test first.

## 1. A night of Paperitonttu

The TV is on when people arrive. It shows a dark blue table with a cream sheet lying on it. The sheet carries the QR code, the address, and the room code in big red cut letters. A candle flickers somewhere beyond the top left corner, so the left side of the table is warmer than the right.

Aino scans the code. Scissors snip once, and a paper elf with a red hat unfolds at the bottom of the screen. Her name tag slides onto a length of twine under it. Her phone shows the same red hat next to her name. Every new player unfolds from the end of the chain with a rustle. The phone asks six quick questions, and each answer cuts something, such as a heart in the chest, a belt or a beard. Two elves come out the same, and a red HASH COLLISION stamp thumps down next to them.

Aino starts the game. The lobby is swept off the table in one move, like a hand clearing it. The name of the first round is laid down letter by letter. Four straws click into place as the first unit of the night's himmeli. A colleague's voice, recorded earlier, reads the name of the round.

While phones answer, the TV shows the question on a torn strip and a straw strip that loses one notch every second. Along the bottom, every player has a small paper face. When your answer arrives, your hat drops onto it. Each of the last five seconds ends with a snip.

Reveals are built by hand in front of the room. Hats land on the Census chain one at a time. A present tears in two when two players grab it. The winner of a vote gets a rosette. Nothing fades and nothing glows. Things are cut, torn, stamped, tied and laid down, twelve moves a second, like stop motion.

Between rounds the scores hang as tags on two cords. Straw stickers show what the round added, and then the tags slide along the cords to their new places.

At the end the himmeli is complete and hangs over the table. Third place comes first, then second. Then the winner's elf gets Santa's own hat, and paper snow falls. The awards are rosettes. Then the table is cleared, and the lobby sheet is laid down again.

It sounds like a craft table. Scissors, paper, a rubber stamp, a knock on wood, a sleigh bell, and one plucked kantele string for a right answer. There are no beeps. The robot voice stays only where it is the joke.

It should feel like something a colleague made by hand for this one party.

## 2. The visual system

### 2.1 Five rules

1. There is one table. The night-blue sheet is the only background, on the TV and on phones.
2. There are five papers and two materials. The papers are night, birch, straw, lingonberry and spruce. The materials are twine and straw. Snow-white paper is for small trims only. Hat colours are the only other colours.
3. There is one light. It comes from the top left, and every piece casts its shadow down and to the right.
4. Everything is a piece. A piece is cut with scissors, torn, stamped, tied on twine or glued down. There are no rounded boxes, no outlines, no glows, and no gradients except candlelight.
5. Words are printed, painted or cut. Ink goes on light paper. Pale paint goes on dark paper. A few big words are cut out of paper letter by letter.

### 2.2 Colour

| Paper | Hex | Used for | Never used for |
|---|---|---|---|
| Night | `#1d2a4d` | The table, which is the only background | A piece |
| Birch | `#f0e5cf` | Sheets, strips, tags, elves, cut titles | A page background |
| Straw | `#dba640` | The answer, the leader, points, the main button, timers, the himmeli | Decoration that means nothing |
| Lingonberry | `#ba3230` | Stamps, the room code, Census hats, Santa's hat | "Wrong" or "lost" |
| Spruce | `#2f5d3a` | The head tonttu's notes, and nothing else | "Right" |
| Snow | `#fbf8f0` | Beards, bobbles, hat brims, stripes | Large areas |
| Ink | `#1b1b1b` | Text on birch and straw, and the QR code | Text on night paper |
| Pale paint | `#f4ecd8` | Text on night and spruce | Text on birch |
| Twine | `#b08d55` over `#74592f` | Cords and knots | |

I measured the contrast. Ink on birch is 13.8 to 1, pale paint on night is 12.0, ink on straw is 7.8, and pale paint on spruce is 6.5. Lingonberry on birch is 4.7, so lingonberry carries only stamps and big cut letters. Lingonberry on night is 2.4, so it never carries words there.

Right and wrong have no colours. A right answer gets a straw piece and a kantele pluck. A wrong answer tears, or gets no sticker. The open item "red only for losses" goes away, because red no longer means anything.

Players get eight hat colours. Players 9 to 16 wear the same eight with two snow stripes.

| Players | Colour | Hex |
|---|---|---|
| 1 and 9 | Lingonberry | `#ba3230`, cut from the lingonberry sheet |
| 2 and 10 | Aurora | `#26a694` |
| 3 and 11 | Dandelion | `#f4d454` |
| 4 and 12 | Violet | `#987cde` |
| 5 and 13 | Sea buckthorn | `#ea8028` |
| 6 and 14 | Ice | `#68b4ea` |
| 7 and 15 | Heather | `#ea8eb4` |
| 8 and 16 | Birch leaf | `#70ae46` |

Hat colours appear on hats and nowhere else. I ran the token row through a rough simulation of red-green colour blindness. The eight hats fall into about four groups. Aurora and heather both turn grey, and violet and ice both turn the same blue. So the palette gets one tuning pass that makes the two colours in each pair differ in lightness, and colour is never the only cue. Hat shape, brim, stripes, initials and the name do the rest. One weak spot is known. A dandelion hat on a birch tag has only 1.2 to 1 contrast, so every hat keeps its dark edge and its shadow.

### 2.3 Type

Two families do everything.

| Job | Stand-in in the sketches | Ships with | Licence | Alternative |
|---|---|---|---|---|
| Everything printed or painted | DIN Alternate Bold | Barlow Semi Condensed, weights 600 and 700 | SIL OFL 1.1, by Jeremy Tribby | Finlandica, SIL OFL 1.1, by Helsinki Type Studio |
| Cut letters and big numerals | Superclarendon Black | Besley, weight 900 | SIL OFL 1.1, by Owen Earl | Alfa Slab One, SIL OFL 1.1, by JM Solé |

Barlow Semi Condensed is the closest free match to the letter shapes in the sketches, and it is narrow enough for 16 names. Finlandica has the better story. It was commissioned by the Prime Minister's Office and Business Finland, and Finns drew its ä and ö. It runs wider, so names take more room. Besley is a revival of the first Clarendon, which is the family Superclarendon belongs to. Alfa Slab One has a reserved font name, which makes shipping a cut-down copy awkward, so it is the second choice. The pick is made by rendering the Census reveal with each pair, in spike S1. I am not sure yet that Barlow has same-width figures for the score columns. The spike checks that too.

These are the sizes on the TV, on the 1920 by 1080 stage.

| Text | Size in px |
|---|---|
| Screen title in cut letters | 82 |
| Round name on its title card | 150 |
| The big answer numeral | 372 |
| A question on its strip | 66 |
| Names on tags | 40 in the lobby, 50 on the scoreboard, 48 to 58 in reveals |
| Totals | 52 |
| Notes and instructions | 40 to 48 |
| Labels | 34 at the smallest |
| Initials on a token | 33 with two letters, 38 with one |

On a 55 inch TV one pixel is 0.63 mm. A 40 px name has capitals about 18 mm tall. From 5 m that is roughly 2.4 times the smallest size normal eyesight can read, so 40 px is the floor for names and 34 px is the floor for anything else. The open item asked for 30. I checked every TV sketch at 720 px wide on a laptop, which is the same angle as a 55 inch TV from 5 m. Names, totals and notes stay readable.

These are the sizes on the phone, in CSS px at 390 wide.

| Thing | Size |
|---|---|
| Body text | 17.5, and never under 16 |
| A question | 26 |
| A prompt | 24 |
| The main button | Full width, 64 high, text 26 |
| A second button | At least 48 high, text 17.5 |
| The minus and plus keys | 72 square |
| Side margin | 14 |
| Header | 84 high |

Three more rules. A piece carries at most two type sizes. Score columns are right-aligned with same-width figures. Names are capped at 12 characters (16 today), so one worst case, "Anna-Kaisa M", can be tested on every screen.

### 2.4 How the paper is made

The paper in the sketches is drawn, and the build keeps it that way.

A sheet is built in three layers. First come soft clouds in three sizes, for the uneven pulp. Then thousands of short fibres in a lighter and a darker shade of the sheet. Then a fine grain with a little relief, lit from the top left. The numbers come from a seeded random generator, so a sheet looks the same every time.

A piece is cut from a sheet. Straight edges are cut in scissor bites of about 150 px, each one a hair off the last. Curves are traced and then simplified into the straight facets scissors leave. Cut letters are traced from the font and then cut the same way. Each piece gets three shadows, a light edge on the side facing the candle and a dark edge on the other side.

These are measurements from this Mac, an M1 Max with Chrome 158.

| What | Time or size |
|---|---|
| Making all 13 sheets from nothing | 0.36 to 0.49 s |
| A whole TV picture, sheets included | 0.57 to 0.90 s |
| The phone picture at three device pixels per CSS pixel | 0.53 to 0.58 s |
| A name tag with its hat on a software canvas | about 5 ms |
| One cut letter on a software canvas | about 40 ms |
| A 512 px sheet saved as WebP at quality 90 | about 53 KB |
| A 1024 px sheet saved as WebP at quality 90 | about 208 KB |

So drawing is fast on a good laptop and risky on an old phone. Two more facts shape the build. Safari keeps canvas filters behind a flag, so the soft shadows in the sketches would not appear on iPhones. And canvas letter spacing needs Safari 18.4. The build therefore changes four things.

1. Sheets ship as files. A tool page makes them once, and they are committed as 512 px WebP tiles in `public/paper/tiles/`. All of them together are under 1 MB.
2. A piece is painted once into its own small canvas and then only moved. Nothing is redrawn while it animates.
3. Shadows use the canvas shadow blur, which every browser has, and live in a second layer under the piece.
4. Text is real HTML text on top of the piece. It lays out with CSS and stays sharp.

Real paper is worth it in two places. Shapes cut by a person have a wobble that code only imitates, and "Mikko cut the reindeer" is a good thing to be able to say. The engine can take a phone photo of a cut-out, find its outline and cut it again in engine paper under engine light. The step that follows an outline is already in `engine.js` (the `trace` function). Turning a photo into black and white first is the small new part. Sounds are the other place. Real scissors and real paper, recorded on a phone, beat any download.

Photographed paper as the picture itself is where I would stop. Photos bring uneven light and colour, they cannot make 16 name tags or any sentence on demand, and scanned grain is what turns to mud on a TV. Section 6 has the craft evening in full, and section 10 has the choice.

Three rules keep textures clean on a TV.

1. Grain stays within about 3 % of the sheet's brightness, and fibres under text stay faint.
2. The join sheet lies square, with no rotation, so the QR modules land on whole pixels.
3. A `?flat` switch draws every sheet as a plain colour with edges and shadows only. If a TV sharpens the grain into noise, the host turns it on.

### 2.5 Shadows and layers

The light sits above and to the left of the table. In the sketches it is at x -260, y -440 and 1150 px up. A piece that is lifted more throws a longer and softer shadow.

| Piece | Lift | What you see |
|---|---|---|
| A stamp or printed ink | 0 | No shadow, it is in the paper |
| A glued letter, a hat brim | 1.1 to 1.4 | A hairline shadow |
| A tag or a sticker | 1.5 to 2.6 | A soft edge of 4 to 6 px |
| A sheet, a strip, a note | 2.6 to 3.0 | A wider shadow, and one corner curls a little |
| A piece in the air, while it moves | 6 to 10 | A shadow that is clearly apart from the piece |

Every shadow has three parts. The first is wide and soft, at 14 % with 8 px of blur. The second is the cast shadow, which moves 2.3 px and blurs 0.8 px for every unit of lift. The third is a tight contact line at 50 %.

Pieces rest up to 2 degrees off straight. Stickers go to 4 and stamps to 6. The stacking order never changes. From the bottom up it is table, twine, sheets, chains, tags and hats, with candlelight over everything.

### 2.6 Telling 16 players apart

The reference designer named this as a weak spot, twice. Sixteen dolls looked copied, and the player colours had gone. This is the answer.

- The hat carries the colour. It is the only place a player's colour appears, and it appears everywhere that player does.
- Players 1 to 8 wear plain hats. Players 9 to 16 wear the same colours with two snow stripes.
- The name is always on a tag when there is room, at 40 px or more.
- Where there is no room, a token stands in. It is a birch face 66 px across with the initials in ink and the hat on top. Initials use two letters when the first letter clashes, so Aino and Antti become "Ai" and "An".
- The phone header shows your own hat next to your name, the same hat the TV shows.
- The six lobby answers cut the elf, so the shape differs too. Hat shape and brim come from the same answers, which means two players with the same colour family rarely share a silhouette.
- A hat that is on means counted. In the lobby your elf gets its hat when you join. While phones answer, your hat drops onto your token when your answer arrives, and until then it lies beside it. In the Census the dolls are nameless, and plain lingonberry hats mark the yes votes.

The sketches show how far this holds. I looked at them at the size of a 55 inch TV seen from 5 m. Plain and striped hats are easy to tell apart on the elves and on the tokens. On the small hats on lobby name tags the stripes only just show, so those hats may need to grow.

### 2.7 Motion

Pieces move like stop motion shot on twos. That is 12 poses a second, so one step lasts 83 ms. A piece at rest does not move at all. The candle is the one thing that moves smoothly.

| Move | Steps | Time |
|---|---|---|
| A piece drops in, from 10 units up and 6 degrees off | 5 | 417 ms |
| The gap between pieces dropping in | 2 | 167 ms, and never more than 1.6 s for a whole scene |
| A hat lands | 3 | 250 ms |
| A stamp hits, and the sheet under it jumps | 2 and 1 | 250 ms |
| A tag slides along its cord | 6 to 9 | 500 to 750 ms |
| A strip tears in two | 6 | 500 ms |
| A note unfolds | 4 | 333 ms |
| One elf unfolds from the chain | 3 | 250 ms |
| A scene change | Cut to the bare table, then pieces drop in | No fade |
| Census hats | One every 220 ms, slowing for the last three | As today |
| The timer strip | One notch a second, and the offcut falls in 3 steps | |
| Candle flicker | One slow wave every 3 to 5 s, 2 % in brightness | Smooth |

Phones honour the system setting for reduced motion. With it on, pieces appear in place.

### 2.8 Sound

The call `Sound.play(name)` and every cue name stay, so no round has to change for sound. Each name now plays a recorded file.

| Cue today | Used | Paper sound |
|---|---|---|
| `fanfare` | 19 times | Kantele chord with sleigh bells |
| `swish` | 9 | Paper sliding on the table |
| `drumroll` | 9 | Fingers drumming on a wooden table |
| `bell` | 8 | One sleigh bell |
| `go` | 6 | Two knocks and a snip |
| `pop` | 5 | A soft tap, a hat landing |
| `tick` | 4 | A small snip |
| `lock` | 3 | A rubber stamp |
| `crash` | 3 | A long tear |
| `join`, `start`, `allIn`, `timeUp`, `sad`, `jingle` | 1 each | Snip and rustle, a table sweep, two knocks, one long cut, one low pluck, the carol on kantele |

The paper moves get eight new cues, named `snip`, `tear`, `stamp`, `rustle`, `knock`, `slide`, `unfold` and `pluck`.

The biggest step up is a person. One colleague records about 30 lines. They are every round name, plus lines such as "Scores so far", "Double points" and "The real Santa is". Players' names are never spoken. They arrive as cut letters with the fanfare. Text to speech stays only inside Large Elf Model, where the robot is the joke.

Files are recorded as WAV on a phone in a quiet room, trimmed, levelled to about -16 LUFS and saved as mono MP3 at 128 kbps. About 25 cues and 30 lines come to roughly 1.3 MB. One compressor sits on the master, and cues duck under the announcer. The TV still needs one click to turn sound on, as today. There is no music during play. A quiet kantele bed in the lobby is a choice for you in section 10.

## 3. The TV, screen by screen

Every TV screen shares one frame.

- The stage is 1920 by 1080 and scales to the window, as today.
- Words stay 64 px from the left and right edges and 44 px from the top and bottom.
- The top left holds the title of the screen in cut letters.
- The top right says where we are, with a himmeli and one painted line.
- The bottom 250 px belong to the players whenever phones are answering.
- A screen has at most one spruce note and at most one stamp. The dev joke of the screen lives in the stamp.

### 3.1 The lobby

See `tv-lobby.png`.

- The join sheet is birch, 1040 by 507 px, and it lies square. The QR code is 435 px, made of 29 modules of 15 px, with 36 px of quiet birch around it. Today's code is 300 px.
- The code holds `http://192.168.1.23:3030/?room=KLMN`. The TV page already sends a phone on to `phone.html`, so the address can be that short. It takes the code from 33 modules down to 29, which makes every module bigger, and it makes the address short enough to type. Today the TV page redirects only small touch screens, so package T1 widens that to any touch device that arrives with a room code.
- On a 55 inch TV one module is 9.5 mm. I expect that to scan from 5 m. Risk 2 has the test.
- The address is 54 px. The room code is 120 px, cut from lingonberry. Under it sits "Onko täällä kilttejä lapsia?", where the voice guide puts it.
- The top right says "12 in the room." and "Aino starts the game."
- The elves stand in one chain along the bottom. Up to 12 players, each elf is 130 px wide and 182 px tall. With 13 to 16 players each is 108 px wide, which is the size in the Census reveal.
- Each name sits on a tag 66 px high with the player's hat on it, at 40 px. The tags are threaded on two cords under the chain and take turns, so long names fit. With 13 to 16 players there are three cords.
- A new player unfolds from the end of the chain with a snip and a rustle. An elf stays plain until its six answers are in.
- The head tonttu's spruce note says what to do, and then gives the news. Twins are named ("Noora and Henna cut out the same elf. 50 points each."), and the HASH COLLISION stamp lands on the note. Hex codes are gone.
- The screens say "elf". The voice guide gives "elves" as the on-screen plural of tonttu and allows one Finnish word per screen, and the lobby spends that one under the room code.
- Late joiners still get a small join slip on title cards and scoreboards, with a 203 px code (29 modules of 7 px) and the room code. It is hidden when the room is full.

### 3.2 Title card, intro card and rules card

The title card keeps today's length of 2.5 to 3.5 s. The round's name is laid down in cut letters at 150 px, one letter per step, low on the left. A 16-letter name takes 1.3 s. On the right lies one prop from the round, such as a paper candle or a sleigh. In the top right the himmeli of the night gets its next unit, four straws and a belt in 5 steps, next to "Round 5 of 10". The announcer reads the name. A double-points round gets its stamp here.

The intro card is the head tonttu's note at full size, a spruce sheet of 1300 by 520 px with pale text at 48 px. It holds three sentences at most. It stays as long as today's rule says, which is 4 s plus one second for every 2.5 words, between 8 and 25 s.

The rules card is three birch tags on one length of twine. Each tag has a straw numeral and one sentence of at most 14 words at 44 px. Points sit on straw stickers. The first sentence is also sent to every phone, which closes the open item about a one-sentence rule on the phone. The review found that rules went by too fast in too much English. Three short lines, at the same reading speed, are the fix.

### 3.3 While phones answer

See `tv-answering.png`.

- The question lies on a birch strip with a torn end, in ink at 66 px.
- The timer is a strip of straw 30 px high. It is 1500 px long for 30 s and loses one notch a second, so the room can see time as length. The last three offcuts lie where they fell. The seconds are painted at the right in 48 px. Each of the last five seconds ends with a snip.
- When three quarters of the room have answered, today's hurry rule shortens the time to 15 s. On the table, scissors cut the strip to that length in one move.
- Every player has a token on one cord along the bottom, 112 px apart. A dim face with the hat lying beside it means the answer is still out. The hat drops on when the answer arrives. Above the row it says "11 of 16 are in."
- The host's hat carries a small straw star in every scene. That covers the open item about showing who the host is during play.
- The middle of the screen belongs to the round. The Census shows its bare chain. Ugly sweater pegs each sweater on a line as it arrives. Letters shows envelopes landing.

### 3.4 Reveals

All rounds follow one grammar, taken from the Census reveal.

- One thing is revealed at a time. The eye starts at the top left, and the biggest thing comes last.
- The answer is the only big straw thing on the screen.
- Results are rows of name tags on twine, with the best row first. The best row is cut from straw. Row labels such as "+100" are cut from straw too. Rows without points are toned down a little and labelled once, "No points this time".
- With 16 players a row holds up to four tags at 48 px, and five rows fit.
- Drawings, sweaters and letters are replayed four to a screen with 13 to 16 players and two to a screen with fewer. This is the open item about replays.
- A verdict is a stamp, and a screen gets one.
- The head tonttu's note adds one line at the end, such as "Average guess 10.9. Not bad."

### 3.5 The scoreboard

See `tv-scoreboard.png`.

- Sixteen tags hang on two cords of eight. With eight players or fewer there is one cord in the middle, and the tags grow to 100 px high with names at 58 px.
- A tag is 620 by 86 px. The hat sits at the hole end, then the name at 50 px, then the total at 52 px, right-aligned.
- The rank is painted to the left at 42 px. Ties read "=3rd".
- What the round added sits on a straw sticker at 40 px. A player who added nothing gets no sticker.
- The leader's tag is straw.
- The top right shows the himmeli of the night and "After round 5 of 10".
- The scoreboard runs for about 8 s. Today it is 6 s. The tags hang in the old order for 1 s. The stickers drop on, 2 steps apart. The totals count up in 0.6 s. The tags slide along the cords to the new order in 9 steps. Then everything holds for 4 s.
- For the stickers, `tv.js` remembers every total when a round starts.

### 3.6 The finale and the awards

- The himmeli of the night is complete. It lifts and hangs at the top centre.
- Third place is laid on a low paper step, then second place. Fingers drum on the table. Then the winner.
- "The real Santa is Sanna" is cut at 150 px. The winner's own elf appears at three times its size and gets Santa's hat, which is lingonberry with a snow brim and a bobble.
- Paper snow falls at 12 poses a second, 40 pieces at most. If the room played Paper Snowflakes, the snow is their own snowflakes.
- An award is a rosette, a straw disc with a zigzag edge and two lingonberry tails. Next to it lie the title on a birch strip at 44 px, the winner's tag at 50 px and one line at 40 px. Four awards share a screen for 5 s, and there are up to eight, as today. Tied winners share one rosette with two tags.
- "Back to lobby" appears for the host after the last reveal. Then the table is cleared.

### 3.7 Interruptions

- A break is a birch slip at the top centre that says "Glögi break. Aino continues the game." It also counts the missions that are still open.
- A phone that drops out tilts its token 20 degrees and dims it. The token stands up again when the phone is back.
- The warning that phones cannot open the address keeps its words and becomes a slip with a stamp on the join sheet.
- The hint about clicking the screen to turn the sound on becomes a small slip at the top centre.

## 4. The phone, screen by screen

The phone is used with one thumb, in a loud room, after two glögis. Big targets and readable text come before looks.

Every phone screen shares one frame. See `phone-census.png`.

- The background is the night sheet.
- The header is 84 px high. Your hat and name are on the left. Your points and rank are on the right, such as "930" over "10th of 16". The folded Mission note is at the far right.
- A screen asks for one decision.
- The main action is a straw strip across the bottom, 64 px high, with 14 px margins. It sits above the home indicator and stays above the keyboard.
- Other actions are birch tags at least 48 px high. Nothing you can tap is under 48 px.
- Text is 16 px or more.
- Every tap answers within one step. The piece presses down and its shadow tightens. Phones stay silent, because the TV has the sound.
- At 360 by 640 everything is drawn at 0.92 of its size, and the gaps shrink before the pieces do. Nothing scrolls.
- Host controls leave the screen. The host has a small birch tab marked "Host" at the bottom left. It opens a sheet with Start, Skip (hold), Hold after this round and End game. End game asks once.

| Screen | View in `phone.js` today | Paper version |
|---|---|---|
| Join | The join form | A birch sheet with the room code in four big boxes and the name (12 characters at most). A straw "Join" strip. The QR code fills in the room code |
| Cut out your elf | `deckView` | Your elf at the top, 150 px tall, cut as you answer. One question at a time, as two birch halves side by side, each at least 150 px tall, with a paper picture and one word. Six taps. Then "Your elf is on the TV." |
| Wait | `wait` | Your hat, one line such as "Eyes on the TV.", and what you sent |
| Round intro | `introView` | The round's name in cut letters at 40 px and its one-sentence rule at 20 px |
| Text answer | `textView` | A birch sheet to write on, ink at 20 px, characters left in the corner, a straw "Send" strip above the keyboard |
| Choice | `choiceView` | Up to four birch tags in a column, each at least 64 px high. A tap turns the tag to straw, and the strip sends it. In speed rounds the tap sends |
| Draw | `drawView` | The drawing sheet is birch. The pens are ink, lingonberry, spruce and straw. Tools are paper tabs 56 px high along the bottom. Stamps are paper cut-outs |
| Mission | `missionView` | A folded note. Press and hold to unfold it. The word shows only while you hold. "Got it" appears after you have held it once. A "Tonttu!" strip starts a claim from your own phone |
| Census | `censusView` | Two steps. First the question with YES and NO as two birch halves, 150 px tall. Then the guess shown in the sketch, with hats on a chain of dolls, a minus key, a plus key and a big straw number |
| Hold and tap | `padView`, `tapView` | Everything under the header is one paper pad. In Hold the candle it is a paper candle, and the tissue flame burns while you hold |
| Result | `wait` with a title | A win is a straw sticker dropping onto your own tag, with one line such as "11 of 16 said yes. You guessed 11." A miss is a plain slip that says "No points this time." and the same line. Neither is red |
| Trouble | The veil | A birch slip with a stamp, such as "Waiting for the TV", and a tag to change the room code |

The Census guess shows why the paper helps the game. On the phone you put hats on dolls. Twenty seconds later the TV puts hats on the same dolls. The phone result arrives only when the TV has finished counting, which fixes the spoiler the review found.

## 5. The rounds

### 5.1 The sixteen rounds

The table starts with the lobby game and then lists the sixteen rounds on `party-night`. The review calls Fetch Request by its old name, Light Up the Tree. The review's seventeenth round, 24.12, is already gone from `party-night`.

| Round | Now | Verdict | What changes |
|---|---|---|---|
| Ornament Hash, in the lobby | On | Change | It becomes "cut out your elf". The six bits, the twins rule (+50 each) and the rarest rule (+100) stay. The six questions are rewritten so that each answer is a cut you can see. The TV names twins |
| Undercover Tonttu | On | Keep | The mission is a folded note. It pays 150 (200 today). Words developers say anyway leave the list. A claim starts on the claimer's phone, and the host confirms it. The glögi break shows how many missions are open |
| Gift Race Condition | On | Keep | A paper sleigh. Every present carries the small hat of the player who loaded it. A clash tears the present. The terminal becomes a packing slip with CONFLICT and SHIPPED stamps. The big COMMIT stays, as the straw strip. The mutex comes in after three conflicts |
| Ugly sweater | On | Keep | Sweaters are cut from birch and pegged on a line as they arrive. Stamps are paper cut-outs. Drawing lasts 75 s with a warning at 15 s. Four sweaters share a screen at 13 to 16 players. The winner gets a rosette. Knitter and slogan writer both see their votes |
| Hold the candle | On | Keep | A paper candle with a tissue flame. The reveal runs from furthest to closest on a paper ruler, winner last. Tags stack up to three high on the ruler, so two never overlap. The bonus needs 0.25 s (0.5 today) |
| Santa's Census | On | Keep | The reference round. Five questions (six today). The phone works in two steps |
| Fetch Request | On | Keep, with fixes | 45 s for each item, then an automatic "Nobody". Items every venue has. The winner judges the next item, so the host can play. A paper tree gets one paper candle for each item found. Items are paper cut-outs |
| Large Elf Model | On | Keep, shorter | Two callers. One text of about ten words. Santa's reply is pasted together from cut-out word scraps, like a ransom note. Every phone gets the same scraps, and you are told when your word made it. The HALLUCINATION stamp stays, and so does the robot voice. Half the points. I suggest it leaves the default list (section 5.3) |
| Catch the falling star | On | Keep | A straw star. Each catch lands on a paper ruler on the TV as it happens. Points come in bands |
| Letters to Santa | On | Keep, as the written final | Double points, stamped on its title card. A letter is a birch sheet torn in half, Santa's start on one half and your ending on the other. Four letters share a vote screen with their full endings. Every voted ending is shown |
| Merry Merge Conflict | Off | Turn on | Presents with price tags. A contested present tears for real. Fewer twists. The final grab pays 1.5 times (2 times today), and nobody gains more than 400 |
| Rooftop Run | Off | Turn on | A paper sleigh on twine over cut-paper roofs. About 60 option emoji give way to big words and six paper symbols. A lone survivor takes a third of the pile. Dozing counts as falling. Nobody can jump off in ride 1 |
| Memory Leak | Off | Optional | Scenes are paper collages built from the shape library. Two questions for each picture. The worst player is not named |
| Reindeer Derby | Off | Optional | Paper reindeer on twine lanes. The question shows on the TV during a leg, so backers can shout. Seven category emoji become paper symbols |
| Korvatunturi's Casino | Off | Go | It asks for three decisions in 40 s, and never betting beats playing. Its researched number questions move to Measure Twice |
| Chimney whispers | Off | Go | Above 10 players a chain has only three links, so nothing drifts, and the replay takes minutes |
| Secret Santa from hell | Off | Go | It is over 7 minutes of writing in English with up to eight votes. Letters does the same job in a third of the time |

The three that go, go on the review's gameplay findings. Time has nothing to do with it. Their code leaves the branch, and git keeps it.

Today the game uses 98 different emoji as pictures, in about 200 places. All of them go. The Casino takes 61 of those uses with it. The table shows what replaces the rest. The ten drawing stamps are SVG files today, and they become paper shapes too (section 6.2).

| Where | Emoji today | Paper replacement |
|---|---|---|
| Phone header and mission texts | The detective on the Mission button, and the tick when the mission is done | The folded Mission note. A finished mission gets a DONE stamp on the note |
| Undercover Tonttu reveal | A tick or a cross after each word | A straw sticker with the points for a mission that was done, and nothing for the others |
| Gift Race Condition | The padlock on the mutex badge and on a locked phone | A paper padlock tied to the sleigh, and the same padlock on the phone |
| Hold the candle, Catch the falling star | Gold, silver and bronze medals, and the star on the phone | A rosette for the winner, painted ranks for second and third, and the straw star |
| Fetch Request | Sock, laptop, can, spoon and tree | Paper cut-outs from the shape library |
| Large Elf Model | Santa's face next to his replies, and three horses in a child's letter | Santa's hat, and three small horses printed in ink |
| Merry Merge Conflict | Coal, socks, star and gem in the mystery boxes, a box for the sack, Krampus, and the bell on the phone clock | Cut-outs of a lump of coal, a sock, a straw star and a folded gem. A paper sack tied with twine. A horned Krampus mask. The bell shape |
| Rooftop Run | About 60 option icons, the present on the pile, the reindeer, the parachute and the sleep mark. On the phone, the parachute, the sleigh and the snowflake | Each option is a birch card with its words at full size. One of six symbols on the question strip says what is compared. A calendar leaf means when. Tally marks mean how many. A ruler means how long or tall. A running reindeer means how fast. A weight means how heavy. A thermometer means how cold or how far north. The pile is a stack of paper presents. Paper reindeer pull the sleigh. A jump is a paper parachute on the player's tag. A dozing elf lies on its side |
| Memory Leak | A tick on the answer card | The answer is cut from straw |
| Reindeer Derby | Carrots, seven category icons, ticks and crosses, a horse for the dark horse, a camera for the photo finish and a lightning bolt for the fastest answer | Carrots cut from straw. Seven shapes from the library. A straw dot for a right pick and a torn corner for a wrong one. A PHOTO FINISH stamp, a straw sticker for the dark horse and a rosette for the fastest |
| Practice mode | Speaker icons on the sound button | The words "Sound on" and "Muted" on a birch tag |

### 5.2 New rounds

Three come from the paper world. Two come from the eight ideas that are still waiting for you in `new-game-ideas-2.md`, picked because they suit paper and fill gaps the review named.

| Round | How it plays | Time | Points |
|---|---|---|---|
| Paper Snowflakes | Your phone shows a folded paper wedge. You drag to snip pieces out of it for 40 s. The TV unfolds all the snowflakes at once, fold by fold. The folds make even a clumsy cut look good. Everyone votes for one. No words are needed. The snowflakes come back as the snow in the finale | 2 min | 50 a vote, scaled to the room |
| Measure Twice | A number question on the TV, taken from the Casino's researched set. Everyone types a number. The TV rolls out a paper tape measure and pins every guess to it. Scissors cut at the truth. Three questions | 2.5 min | 150, 100 and 50 for the closest three |
| Torn in Two | Your phone shows half of a torn picture. Find the colleague with the other half, hold the phones edge to edge, and tap each other's hat. It gets everyone off the sofa | 75 s | 150 for the first pair, 20 less for each later pair, never under 50 |
| The Glögi Party Problem | Idea 1 of the eight. Everyone shouts a word at once and tries to catch a partner's word. On the table, a loop of twine with every elf on it shows who shouts at whom | 2.5 min | As in the idea file |
| Almond Leader Election | Idea 2 of the eight. Duels with a hidden almond. The loser's elf joins the winner's chain, so the last duel is two long chains facing each other. It gives the night a loud final | 3.5 min | As in the idea file |

I would build Paper Snowflakes and Measure Twice first. They are small and they belong to this look. Then come the Glögi Party Problem and Almond Leader Election, which fill the review's gaps (voices, bodies, a real final). Torn in Two comes last, because finding a partner in a full room needs testing with real people. Each new round is built in practice mode first and stays only if a test with six or more people goes well.

### 5.3 The lineup

The first release uses rounds that exist today. By the review's simulations it is about 24 minutes of play.

1. Undercover Tonttu, which hands out the missions and runs all night
2. Gift Race Condition
3. Ugly sweater
4. Hold the candle
5. Santa's Census, five questions
6. Merry Merge Conflict
7. A glögi break, with the host's new "Hold after this round"
8. Fetch Request
9. Catch the falling star
10. Rooftop Run
11. Letters to Santa, for double points

Large Elf Model, Memory Leak and Reindeer Derby stay in the round picker. Large Elf Model is your own round, so whether it sits in the default list is your call (section 10).

When the new rounds have passed their tests, Paper Snowflakes goes in after Gift Race Condition, so its snowflakes exist for the rest of the night. The Glögi Party Problem goes before the break. Almond Leader Election becomes the last round, after Letters.

### 5.4 Scoring

The aim comes from the review. The best player should earn about 400 in a full round and about 200 in a quick one, so one lucky round cannot decide the night.

| Where | Today | Proposed |
|---|---|---|
| Missions | 200 | 150, and the easy words leave the list |
| Ugly sweater | 100 and 100 a vote | 50 to the knitter and 50 to the slogan writer |
| Every vote round | The same pay in any room | Pay for each vote times `min(1, 10 / voters)` |
| Santa's Census | Six questions | Five questions. 100 for the exact count, 50 for one away, 20 for two away |
| Hold the candle | Bonus within 0.5 s | Bonus within 0.25 s |
| Merry Merge Conflict | Final grab pays 2 times | 1.5 times, and at most 400 gained by one player |
| Rooftop Run | A lone survivor takes the pile | A third of the pile |
| Large Elf Model | Big swings on luck | Half the points, and the same word scraps for everyone |
| Letters to Santa | Normal points | Double, and announced |
| Scoreboards | Totals | Totals and "+N" for the round |

### 5.5 What happens to the open work

| Open item | With this plan |
|---|---|
| Missions pay 200, easy words | Done in the Undercover Tonttu package |
| Merge final grab doubles | Done in the Merge package |
| Lone Rooftop survivor takes all | Done in the Rooftop package |
| Vote points don't scale | One shared helper in `tv.js`, used by every vote round |
| Letters not announced as double | A stamp on its title card and a line from the announcer |
| No "+N this round" | The new scoreboard |
| Sounds are beeps | The sound kit (package F5) |
| Hold after this round | The host sheet and the break slip |
| Host's name on the TV | The straw star on the host's hat, and the break slip |
| Tonttu claims from the claimer's phone | The Mission note |
| One-sentence rule on the phone | The round intro on the phone |
| Sweater knitters never hear their votes | The phone result |
| Results that differ for a win and a loss | Sticker or plain slip |
| QR is 300 px | 435 px with bigger modules |
| 30 px minimum | 34 px, checked by a script |
| Players hard to tell apart at 12 to 16 | Hats, stripes, tokens with two letters |
| Red only for losses | No longer needed. Red means nothing |
| 2 to 4 replays at a time | The reveal grammar |
| Five Census questions, candle order, live star catches, Derby question on the TV | In each round's package |
| Merge and Rooftop in the default pack | The lineup |
| Letters vote cuts endings at 9 to 16 | Four full letters to a screen |
| Casino cuts 16-character names | No longer needed. The Casino goes, and names stop at 12 |
| Two baubles overlap on the candle timeline | Tags stack on the ruler |
| `tokens.css`, style guide page, lint test | Packages F1, F4 and F6 |

## 6. Assets

### 6.1 From outside

Nothing has been downloaded. I read each licence on its own page on 8 December 2026. Every row needs your OK first.

| What | Where | Licence | Credit | Size | Needed |
|---|---|---|---|---|---|
| Barlow Semi Condensed, weights 600 and 700 | https://github.com/jpt/barlow | SIL OFL 1.1 | None on screen. The licence file ships next to the font | 110 KB and 112 KB as TTF. About 25 KB each once cut down to Latin as WOFF2 (my estimate) | Yes |
| Besley, weight 900 | https://github.com/indestructible-type/Besley | SIL OFL 1.1 | As above | 109 KB, one variable TTF for weights 400 to 900 | Yes |
| Finlandica | https://github.com/HelsinkiTypeStudio/Finlandica | SIL OFL 1.1 | As above | 144 KB, one variable TTF for weights 400 to 700 | Only to compare in spike S1 |
| Alfa Slab One | https://fonts.google.com/specimen/Alfa+Slab+One | SIL OFL 1.1, with the reserved name "Alfa Slab" | As above | 97 KB as TTF | Only to compare in spike S1 |
| Kenney Interface Sounds | https://kenney.nl/assets/interface-sounds | CC0 | None | 100 sounds. The page gives no file size | As a fallback |
| Kenney Impact Sounds | https://kenney.nl/assets/impact-sounds | CC0 | None | 130 sounds. No file size given | As a fallback |
| Kenney Music Jingles | https://kenney.nl/assets/music-jingles | CC0 | None | 85 sounds. No file size given | As a fallback |
| Sleigh bell, by JoshuaPomeroy | https://freesound.org/people/JoshuaPomeroy/sounds/541360/ | CC0 | None | 0.2 s, 18.5 KB as WAV | Yes, unless someone owns a sleigh bell |
| Scissors cutting paper, by florianreichelt | https://freesound.org/people/florianreichelt/sounds/447153/ | CC0 | None | 31.5 s, 11.6 MB as WAV | As a fallback |
| Paper tearing, by Nox_Sound | https://freesound.org/people/Nox_Sound/sounds/529217/ | CC0 | None | 7.2 s, 1.0 MB as WAV | As a fallback |
| Five-string kantele, by Aanimaisema-tiimi | https://freesound.org/s/725729/ | CC0 | None | 42.3 s, 11.6 MB as AIFF | Only for a lobby bed and for plucks |
| Paper 001 | https://ambientcg.com/view?id=Paper001 | CC0 | None | 5 MB as a 1K JPG | Only to compare a scanned sheet with the drawn one |
| Christmas card with tonttus, 1906, Uudenkaupungin museo | https://www.finna.fi/Record/tmk.160999981479400 | Public Domain Mark 1.0 | None asked | One large JPG | Only as a reference for shapes |

Three notes. Freesound needs a login to download, so those four are yours to fetch, or we record our own. The kantele link is the short form of the address, and I have not opened it in that form. The Kenney packs are zip files that are probably a few megabytes each, which I could not confirm.

The QR generator is already in the repo at `public/vendor/qrcode.js` (qrcode-generator, MIT, Kazuhiko Arase). Fredoka and Mountains of Christmas leave with the old look.

No library is needed. That means no design library, no animation library and no npm.

### 6.2 What we make ourselves

| Thing | How |
|---|---|
| Paper tiles | `tools/paper-tiles.html` draws the 13 sheets with the engine and saves them as WebP at quality 90, 512 px each and 1024 px for the night sheet. They are committed in `public/paper/tiles/`. About 0.9 MB in all |
| The shape library | Lists of points in `public/paper/shapes.js`, first drawn in code like the elves in the sketches. About 55 shapes (the list is in 6.3) |
| Cut letters | Traced from Besley in the browser, cut by the engine, and kept per letter |
| Himmeli, twine, straw, stamps, torn edges | Drawn by the engine |
| The QR code | The generator in the repo, drawn as ink on the join sheet |
| Sounds | Recorded on a phone (the list is in 6.3) |
| The announcer | One colleague and about 30 lines |

### 6.3 The craft evening, if you want one

It takes about an hour with four to six people. It gives the game shapes cut by hand and sounds made by hand. It does not supply textures or photos for the screen.

You need these things.

- Ten sheets of A4 card of 160 to 200 g, in one dark colour. The colour does not matter, because the engine supplies the paper.
- A few sheets of white paper to shoot on.
- Scissors for everyone, and no craft knives. Scissor cuts are the look.
- One phone for photos and one for sound.
- A table by a window, or a lamp with a shade.

Cut and shoot like this.

1. Everyone takes six to eight shapes from the list and cuts each one freehand, 8 to 15 cm tall.
2. Lay one shape on white paper. Hold the phone flat above it, so the shape fills most of the picture. Use no flash, and keep hard shadows off the paper.
3. Take one photo for each shape, and write down who cut it.
4. Drop the photos on `tools/cutout.html`. The page finds the outline, cuts the shape again in engine paper under engine light, and shows it on the night table. A shape should be about 1000 px tall in the photo.
5. Keep the ones you like. The page writes them into `public/paper/shapes.js` with the cutter's name, for a credits card after the awards.

The shape list has about 55 entries.

| For | Shapes |
|---|---|
| The elves | A body in a dress, a body in trousers, a tall hat, a bobble hat, Santa's big hat, a beard, a braid |
| The rounds | A reindeer standing, a reindeer running, a sleigh, three presents, a spruce, a candle and its flame, a five-point star, a straw star, a sweater, an envelope, a chimney, a roof with snow, a moon, a rosette, a pair of scissors |
| Fetch Request | A sock, a laptop, a Vichy can, a spoon, a tree ornament |
| Quiz categories | A musical note, a film reel, a keyboard, a snowflake |
| Merge, Rooftop Run and Derby | A lump of coal, a gem, a sack, a Krampus mask, a parachute, a carrot, a padlock, a horse, a calendar leaf, a ruler, a weight, a thermometer |
| Decoration and stamps | A mitten, a bell, a gingerbread heart, a gingerbread pig, a glögi mug, and today's ten drawing stamps (tree, reindeer, snowman, gift, star, snowflake, candy cane, can, mug, bug) |

The sound list takes about 20 minutes. Hold the phone 20 cm away, keep the room quiet, and leave a second of silence around each take.

- Ten single snips and three long cuts through card
- Five tears, two slow and three fast
- Paper sliding on the table, a sheet being unfolded, a rustle of several sheets
- A rubber stamp on a pad of paper, ten takes
- Knuckles on the table, once and twice
- Fingers drumming on the table for 5 s, getting louder
- An arm sweeping the table clear
- A sleigh bell and a kantele, if anyone owns one

The announcer needs about 15 minutes for 30 lines. They are each round's name, and then "Scores so far", "Double points", "Glögi break", "Third place", "Second place" and "The real Santa is".

## 7. The build

This section is for the agents.

### 7.1 The shape of the code

```
public/
  paper/
    tokens.css        colours, sizes, spacing and timings as custom properties
    paper.css         the frame and the parts
    legacy.css        old class names restyled as flat paper, until every round is converted
    paper.js          the engine: seeded random, scissor cuts, tracing, painting a piece and its shadow
    parts.js          the custom elements
    shapes.js         the shape library, as lists of points
    doll.js           the six-bit elf (replaces ornament.js)
    motion.js         drop, lift, slide, stamp, tear, unfold, sweep
    sound.js          the Sound module, playing files
    tiles/            night.webp, birch.webp, straw.webp, lingon.webp, spruce.webp, snow.webp, hat-2.webp to hat-8.webp (hat 1 is cut from lingon.webp)
    sounds/           snip.mp3, tear.mp3, stamp.mp3 and the rest
  rounds/             one file per round, plus its phone view and its CSS
  styleguide.html     every part at real size, with fake players
tools/
  paper-tiles.html    makes the tiles (run once, output committed)
  cutout.html         turns a photo of a cut-out into a shape
  shots.mjs           plays rounds in headless Chrome and saves every screen
  fit-check.js        finds text that is cut off or too small
  paper-lint.js       the three rules of the look
  voice-lint.js       exists on style-pass
```

`paper.js` starts from `paperitonttu-sketches/engine.js`. The sketch engine draws whole pictures on one canvas in Chrome. The game engine paints single pieces, in every browser.

These are the rules of the build.

1. There is no build step and no dependency. Files are loaded with plain script tags, and the game works offline.
2. The round API stays. Rounds keep calling `api.show(html)`, `api.ask`, `api.channel`, `api.sleep`, `api.score`, `api.award`, `api.sound`, `api.bauble`, `api.view`, `api.wait`, `api.timer` and `api.paint`.
3. A paper piece is a custom element in the ordinary DOM. There is no shadow DOM and no framework. The words inside a piece are ordinary HTML, laid out by CSS.
4. A piece paints itself once. When it joins the page it measures its box and puts two canvases behind its content, `.p-shadow` and `.p-face`. After that it is only moved.
5. The cut of a piece comes from a seed. The seed is its `seed` attribute, or a hash of its text. The same tag is cut the same way every time, so nothing jumps when a scene is drawn again.
6. The engine uses no canvas filters and no canvas letter spacing. Shadows use `shadowBlur`. The night table is a CSS background tile.
7. Before a piece has painted, and whenever painting fails, it shows a plain CSS background in its paper colour. The game is playable with no canvas at all.
8. TV canvases are sized in stage pixels. Phone canvases use the device pixel ratio up to 2. All the canvases on one phone screen stay under 4 megapixels together. That last number is my proposal, and spike S2 confirms it or changes it.
9. Motion uses the Web Animations API with `steps()` timing on `transform` and `opacity` only. No script loop drives animation, except in Rooftop Run and Reindeer Derby, which update 12 times a second.
10. Every colour, size and timing comes from `tokens.css`.

These are the parts.

| Element | What it is | Main attributes |
|---|---|---|
| `<p-sheet>` | A cut rectangle. The join sheet, a question strip, a note, a slip, the phone's main button | `paper`, `seed`, `lift`, `tilt`, `torn` |
| `<p-tag>` | A gift tag with a hole | `player` (adds the hat), `paper` |
| `<p-cord>` | Twine that threads the tags inside it | `dir` as `row` or `column` |
| `<p-word>` | Cut letters | `size`, `paper` |
| `<p-stamp>` | A rubber stamp | `tilt` |
| `<p-sticker>` | A small straw label such as "+100" | |
| `<p-elf>`, `<p-chain>` | One elf, or a folded chain of them | `bits`, `player`, `count`, `hats` |
| `<p-hat>` | A hat | `colour`, `striped`, `shape`, `brim` |
| `<p-token>` | A face with initials and a hat | `player`, `on` |
| `<p-himmeli>` | Straw units in a row | `units`, `done` |
| `<p-timer>` | The straw strip on the TV, the clock badge on a phone | `seconds` |
| `<p-qr>` | The join code in ink | `text`, `module` |
| `<p-key>` | A square key for a phone | |
| `<p-shape>` | Any shape from the library | `name`, `paper` |

A scene is still one call. The scoreboard would look like this.

```js
api.show(`
  <p-word size="82">Scores so far</p-word>
  <p-himmeli units="10" done="5"></p-himmeli>
  <p-cord dir="column">
    ${rows.map((r) => `
      <p-tag player="${r.pid}" ${r.leads ? 'paper="straw"' : ''}>
        <span class="name">${esc(r.name)}</span><b class="total">${r.total}</b>
        ${r.plus ? `<p-sticker>+${r.plus}</p-sticker>` : ''}
      </p-tag>`).join('')}
  </p-cord>`);
```

`api.show` drops the new pieces in, in document order, with the timings of section 2.7. A round calls `motion.js` only for its own beats, such as `Motion.stamp(el)` or `Motion.slide(tag, place)`.

### 7.2 What changes in today's files

| File | Lines today | What happens |
|---|---|---|
| `public/tv.js` | 1291 | `bauble(p)` returns a token, so every round gets hats without a change. `renderWho` becomes the who-is-in row. `startTimer` and `stopTimer` drive `<p-timer>`. `banner` becomes a slip. `Sound` moves to `paper/sound.js` with the same interface. `refreshLobby`, `drawQr`, `showWithJoin`, `showIntro`, `scoreboard` and `finale` are rewritten as paper scenes. `runPack` remembers the totals at the start of each round. `COLORS` becomes eight hat colours and a striped flag. The API gains `api.token(p)`, `api.tag(p)` and `api.elf(p)` |
| `public/phone.js` | 1040 | `showMe` becomes the paper header. The host bar becomes the host sheet. The shared views (`wait`, `textView`, `choiceView`, `introView`) are rewritten. Round views move out to `rounds/<id>-phone.js` |
| `public/theme.css` | 707 | It shrinks as scenes convert and is deleted at the end. Fredoka and Mountains of Christmas go with it |
| `public/ornament.js` | 94 | Becomes `paper/doll.js`. The six bits and the functions `clean`, `complete`, `collisions` and `closest` stay. The picture is an elf |
| `public/stamps.js` and `public/stamps/` | 17, and 10 SVG files | Replaced by shapes in `shapes.js` |
| `public/draw.js` | 190 | Keeps the brush. The pens are limited to the palette |
| `public/games.js`, `public/more-games.js` | 531 and 1173 | Split into one file per round (package R0) |
| `public/rounds/` | Five rounds | Converted one at a time. The Casino's three files are removed |
| `public/index.html`, `phone.html`, `practice.html` | | New script and style tags |
| `server/server.js` | | No change |

### 7.3 Work packages

A package owns the files in its row. Two packages that run at the same time never share a file.

Before anything else comes step 0. Merge `style-pass` and `fix/merge-review` into `party-night`, and cut the branch `paperitonttu` from the result. `party-night` is then left alone as the playable fallback.

Phase 0 is four spikes. They live in `spikes/` and are thrown away.

| Package | Owns | It must show |
|---|---|---|
| S1 Type | `spikes/type/` | The Census reveal and the phone guess in both font pairs, next to the stand-ins. It needs the font downloads |
| S2 Pieces as elements | `spikes/parts/` | The 16-player scoreboard built from real elements with no canvas filters. Screenshots from Safari on an iPhone and Chrome on Android. Paint time and memory on the oldest phone at hand, and on a laptop slowed 4 times |
| S3 The real TV | No code | The four PNGs on the TV that will be used, a grain ladder at 0, 50, 100 and 150 %, and QR scans from 3, 4 and 5 m with three phones |
| S4 Motion | `spikes/motion/` | The scoreboard changing order, and a scene dropping in, at 12 poses a second, at 24, and smooth. Three colleagues pick |

Phase 1 is the foundations.

| Package | Owns | It must show |
|---|---|---|
| R0 Split | `public/games.js`, `public/more-games.js`, new files in `public/rounds/`, the round views in `public/phone.js`, the round sections of `public/theme.css`, the script tags in `public/index.html` and `public/phone.html` | One file per round, named `tonttu`, `race`, `sweater`, `stopwatch` (candle and star), `census`, `fetch`, `lem` and `letters`, each with its `-phone.js` and `.css` where it has one. The file `lem` holds Large Elf Model, whose round id stays `elf`. Chimney whispers, Secret Santa from hell and the Casino are removed. Nothing else changes. A practice game gives the same screenshots before and after. It runs alone and first |
| F1 Tokens and engine | `public/paper/tokens.css`, `public/paper/paper.js`, `public/paper/tiles/`, `tools/paper-tiles.html` | The tiles as files. A sheet, a tag and a cut word painted into a given canvas in Safari, Chrome and Firefox |
| F2 Parts | `public/paper/parts.js`, `public/paper/paper.css`, `public/paper/shapes.js` | Every element in the table above and every shape in the list of section 6.3, on the style guide page |
| F3 Motion | `public/paper/motion.js` | Each move of section 2.7, on the style guide page |
| F4 Style guide | `public/styleguide.html`, `public/paper/fake-players.js` | Every part at real size on a 1920 by 1080 stage and in two phone frames (360 by 640 and 390 by 844), with 8, 12 and 16 fake players and the name "Anna-Kaisa M". A `?flat` switch and a `?cvd` switch that imitates colour blindness |
| F5 Sound kit | `public/paper/sound.js`, `public/paper/sounds/` | Every cue of section 2.8 plays from a file, behind the old interface. Until recordings exist it keeps the beeps |
| F6 Checks | `tools/paper-lint.js`, `tools/shots.mjs`, `tools/fit-check.js` | The lint fails on an emoji in a string players see, on `border-radius` or `box-shadow` outside `tokens.css`, and on text under 34 px on the TV or 16 px on a phone. The shots tool saves every TV scene and phone screen of a round |
| F7 Legacy sheet | `public/paper/legacy.css` | Rounds that are not converted sit on the night table as flat paper and still play |

F1 comes after R0. Then F2, F3, F5, F6 and F7 run together, and F4 follows F2. The shots tool starts from the capture script the reviews used, at `/private/tmp/claude-501/s/901040474590/scratchpad/work-integrate/capture2.mjs`. That folder is temporary, so F6 copies it into the repo early.

Phase 2 is the frame. The four packages run together.

| Package | Owns | It must show |
|---|---|---|
| T1 TV frame | `public/tv.js`, `public/index.html` | The lobby, the three cards, the who-is-in row, the timer, the slips, the scoreboard with "+N", the finale and the awards, with sound wired in. The helper that scales vote points to the room |
| H1 Phone frame | `public/phone.js`, `public/phone.html` | The header, the host sheet, join, wait, intro, text, choice and result |
| D1 Elf | `public/paper/doll.js`, `public/rounds/lobby-phone.js` | All 64 elves on the style guide page, and the six questions on a phone. It publishes its function list first, because T1 and H1 call it |
| P1 Practice | `public/practice.html`, `public/practice.js`, `public/practice.css` | A full practice game in the new frame |

Phase 3 is the rounds. Each package owns `public/rounds/<id>.js`, `<id>-phone.js` and `<id>.css`, and four run at a time.

| Wave | Rounds |
|---|---|
| 1 | `census` first, as the pattern for the rest. Then `stopwatch`, `sweater`, `letters` |
| 2 | `race`, `tonttu`, `fetch`, `merge` |
| 3 | `rooftop`, `lem`, `memory`, `derby` |

Round packages do not edit `tv.js`, `phone.js` or the shared files in `public/paper/`. F2 draws the whole shape list in phase 1, so the shapes are already there. A round that needs a new shape, part or token keeps it in its own three files and names it in its hand-over note. The review after each wave moves whatever several rounds need into the shared files.

Phase 4 is the new rounds. Each has its own three files, named `snowflakes`, `measure`, `glogi`, `almond` and `torn`.

Phase 5 is the finish. Recordings go in, the playtest findings are fixed, `theme.css` and `legacy.css` are deleted, and the README is brought up to date.

### 7.4 When a package counts as done

1. `node tools/shots.mjs` has run with 8 and with 16 fake players. Its contact sheets show every TV scene, and every phone screen at 360 by 640 and at 390 by 844. They are saved in `shots/<package>/`.
2. `tools/fit-check.js` finds no text that is cut off or runs over its piece, with the 12-character name in the game.
3. The sofa check passes. Every TV scene is scaled to 720 px wide, and a second agent types back every word it can read from the small picture. A word it cannot read fails the scene.
4. `tools/paper-lint.js` and `tools/voice-lint.js` pass.
5. Playback is smooth on a laptop. With Chrome slowed 4 times and 16 fake players, no frame takes more than 50 ms while pieces move, and a new scene has painted within 300 ms. These two limits are my proposal, and spike S2 confirms or changes them.
6. A whole practice run of the round ends with nothing in the console.
7. An agent that did not write the code compares the screenshots with the sketches and with section 2.

### 7.5 If the build stops halfway

- After phase 1, nothing has changed for players. The new files exist and are not used yet.
- After phase 2, the lobby, the cards, the scoreboard, the finale and the phone frame are paper. Rounds that are not converted run inside the new frame through `legacy.css`. They look plainer, and they play as before.
- During phase 3, each converted round is complete by itself. The default lineup converts first, so a stop after wave 1 or 2 leaves the most played rounds done.
- `party-night` is never touched. The old look is one checkout away at any time.

## 8. Phases and effort

There is no party date in this plan. The order follows what has to exist before the next thing can be built or tested. A session is one focused agent run. All numbers here are estimates.

| Phase | What | Agent sessions | Your time |
|---|---|---|---|
| 0 Decide and test | Step 0, spikes S1 to S4, your decisions | 5 | 1 to 2 hours. Look at the TV, scan the code, pick fonts and motion |
| 1 Foundations | R0, then F1 to F7 | 9 | 30 minutes with the style guide page |
| 2 The frame | T1, H1, D1, P1 and one review | 8 | One practice game |
| 3 The rounds | 12 round packages in three waves, and a review after each wave | 18 | A short playtest after each wave. Three people are enough |
| 4 New rounds | Five prototypes, each with a playtest before any polish | 8 | One playtest with six or more people |
| 5 Finish | Recordings, tuning, clean-up | 4 | One hour of recording, and playtests with 8, 12 and 16 players |

That is about 50 agent sessions and 12 to 15 hours of your time, most of it spent playing. A craft evening fits anywhere after F4. From then on, a cut-out can be seen on the table a minute after its photo is taken.

## 9. Risks, and the cheapest test for each

| Risk | Cheapest test | If the test fails |
|---|---|---|
| The paper grain turns to mud on the TV | Put the four PNGs on the real TV. Five minutes | Lower the grain, or use `?flat` |
| The QR code does not scan from the sofa | Open `tv-lobby.png` on the TV and scan it from 3, 4 and 5 m with three phones. The address in it is made up, so a phone that shows the address has passed | 16 px modules, or the lower error level |
| Pieces are slow or heavy on phones. Safari has no canvas filters, a software canvas was about ten times slower in my measurements, and iPhones limit canvas memory | Spike S2 on the oldest phone at hand | One shadow in place of three on phones, and flat hats |
| Twelve poses a second looks like a slow computer | Spike S4 with three colleagues | 24 poses, or smooth moves with stepped landings |
| Hats get mixed up, above all by colour-blind players | The `?cvd` switch on the style guide page. Two minutes | Tune lightness inside each colour pair, and widen the stripes |
| The free fonts change the feel | Spike S1 | The other font pair |
| Cut letters have to wait for the font file | Block the font file and reload | The title shows as plain text in the same font and swaps when the font arrives |
| The look slides back to boxes with shadows | The lint, the style guide page, and a reviewing agent that holds the sketches | The package is not done |
| The game looks mixed while rounds convert | Play one practice game after phase 2 | Convert in lineup order, and keep `legacy.css` plain |
| The split collides with the two open branches | Do step 0 first, then run R0 alone | Redo the split on the merged branch. It is mechanical work |
| A new round is less fun than it sounds | A practice-mode prototype and one playtest, before any polish | The round is dropped |
| A craft evening gives poor photos | One cut-out and one phone photo through `trace` in the sketch engine. Ten minutes | The coded shapes stay |
| Recorded sounds are uneven | Level every file to the same loudness and play the whole cue list on the TV once | Record again, or use the fallbacks |
| The scoreboard feels long at 8 s with 16 players | Time it in spike S4 | Drop the count-up |

### What I am not sure of

- Whether Barlow Semi Condensed has same-width figures. Spike S1 checks it.
- How far the QR code scans. The module size says 5 m should work, and only the test on the real TV can confirm it.
- The limits in section 7. Four megapixels of canvas on a phone, 50 ms for a frame and 300 ms for a scene are proposals until spike S2 has numbers from real devices.
- The colour-blindness finding. It comes from a rough simulation, so the `?cvd` switch on the style guide page should be checked by a colleague who is colour-blind, if there is one.
- File sizes that pages did not state, which are the Kenney packs and the WOFF2 fonts.
- The effort numbers in section 8.

## 10. Decisions for you

**Decided on 8 December:**

- **Fonts (2):** changed later the same day. The text font is the stand-in DIN Alternate Bold where the device has it (Macs, iPhones), with D-DIN Bold (SIL OFL, `fonts/d-din/`) shipped as the fallback for everyone else. Headings: Superclarendon Black where installed, with Besley 900 as the fallback. One `@font-face` per role, using `src: local(...)` for the installed font, then `url(...)` for the shipped file. Layouts must fit with both fonts in each role, so the fit checks run with the shipped fallbacks and spot-check the Mac fonts. Never copy DIN Alternate or Superclarendon into the repo: Apple's licence doesn't allow it. Barlow Semi Condensed (pair 2) is dropped.
- **Rounds and lineup (4, 5):** no round goes for now. Every round is in the default pack to start with, and the lineup gets trimmed after playtesting.
- **Scoring (7):** the six changes in open-work.md are being built on party-night: missions 150 with the easy words out, vote pay scaled by room size, the Merge final grab at 1.5× with a 400 cap, a third of the pile for a lone Rooftop survivor, Letters as the announced double-points final, and "+N" on the scoreboard. Still open: the sweater split, five Census questions, the 0.25 s candle bonus, and Large Elf Model at half points.
- **Sound (8):** the owner listens to CC0 candidates first (`sound-suggestions.md`).
- **Host's name on the TV:** not wanted. Drop the straw star on the host's hat.
- **Hold after this round:** built on party-night now.
- **Host customisation:** proposed in `host-settings.md`, waiting for a yes. It replaces "2 to 4 replays at a time".

**Decided on 9 December:**

- **Tonttu claims** stay as today, with the host picking the name. **No one-line rule** on the phone.
- **The word on screen (3):** "tonttu" is allowed on screen. This overrides the voice guide's "elf".
- **Names (10):** up to 16 characters stay. The cap is not 12.
- **Census (10):** five questions.
- **Hats and the lobby questions:** every look comes from the lobby questions, and that includes the stripes. The hat colour still comes from join order, so 16 players never share one. The questions are being redrafted. **The lobby hands out no points**, so the +50 for a hash collision and the +100 for Snowflake Server go.

1. **Drawn or real paper.** Choice A is drawn paper only. Choice B is drawn paper plus a craft evening for shapes and sounds. Choice C is photographed paper as the picture itself. I recommend A now, and B whenever you feel like it. Nothing waits for it. I advise against C.
2. **Fonts.** Barlow Semi Condensed with Besley, or Finlandica with Alfa Slab One. I recommend the first pair, confirmed by spike S1. This needs your OK for the downloads.
3. **The word on screen.** The screens say "elf", as the voice guide asks, and Paperitonttu stays the name of the look. Or "tonttu" is allowed on screen. I recommend "elf".
4. **Three rounds go.** Korvatunturi's Casino, Chimney whispers and Secret Santa from hell. I recommend letting them go.
5. **The default lineup** in section 5.3, with Merry Merge Conflict and Rooftop Run on. Large Elf Model is your round. I recommend keeping it in the picker after its rework and out of the default list.
6. **New rounds.** I recommend prototypes of Paper Snowflakes and Measure Twice first, then the Glögi Party Problem and Almond Leader Election, then Torn in Two. This also settles two of the eight ideas that are waiting for you.
7. **Scoring.** I recommend all the changes in section 5.4.
8. **Sound.** Record our own, with a colleague as the announcer, or use downloads only. I recommend recording, with the CC0 files as fallbacks. I also recommend no music during play, and a kantele bed in the lobby only if it stays quiet enough to talk over.
9. **Motion.** Twelve poses a second, or smooth. I recommend twelve, confirmed by spike S4.
10. **Four small ones.** Names stop at 12 characters. The join address loses `phone.html`. The Census has five questions. The scoreboard runs for 8 s. I recommend yes to all four.
11. **The order of work.** Merge the two open branches first, then start a new `paperitonttu` branch. I recommend yes.

### Downloads to say yes or no to

| For | Download |
|---|---|
| The build | Barlow Semi Condensed in two weights, and Besley |
| The font comparison only | Finlandica and Alfa Slab One |
| Sound, only if we do not record our own | The three Kenney packs, and the four Freesound files, which need your login |
| Reference only | Paper 001 from ambientCG, and the 1906 card from Finna |
