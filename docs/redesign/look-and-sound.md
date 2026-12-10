# Look and sound: making Santa's Party Pack look made by people

8 December 2026. This comes from the art-direction reviewer, who looked at more than 25 screenshots and all the CSS and sound code and researched fonts, art and sound packs on the web, plus my notes. Licences were checked on the actual pages; nothing was downloaded.


## What gives it away today

A room of developers will spot most of these in the lobby, before the first round.

- **Emoji as the icon set.** There are 99 different emoji in `public/` (80 lines in rooftop.js, 54 in casino.js, 18 each in more-games.js and derby.js). They show up in 5 of the 9 default rounds, as glossy Apple glyphs up to 200 px tall next to flat drawn SVGs. In Rooftop Run an emoji reindeer pulls an SVG sleigh. On phones every OS draws its own set, so there's no single hand.
- **One cream rounded card with a hard offset shadow for everything**: rules, answers, buttons, podium steps, awards and list rows. The CSS has 42 `box-shadow: 0 Npx 0` rules, 87 border-radius declarations and 19 pill shapes. That's the house style of today's AI UI generators. The cream, `#f6f1e7`, is also close to Claude's own ivory (`#faf9f5` and `#f0eee6` on unofficial palette sites), so big cream panels on a dark background recall claude.ai itself.
- **Vote counts as notification badges**: green and red pills with numbers.
- **Fredoka with Mountains of Christmas.** They're the first answers to "friendly font" and "Christmas font". The novelty face is even used for numbers, so "+50" reads like "+5o" from the sofa.
- **Colours from a generator.** Every Christmas colour is on screen at once, at the same saturation. The 16 player colours look like generator swatches (`#9b5de5` is one), and each player is an initial in a circle, the placeholder avatar of web apps.
- **The same wallpaper behind every TV scene**: string-light dots, CSS snow and two cream hills. The screens never become places, and in Ugly sweater the slogans sit on the hills and lose contrast.
- **One thing centred on the screen**, with 60 to 70 % of the TV left as wallpaper.
- **One "pop" animation for everything.** A winner arrives exactly like a footnote.
- **Beeps for sound.** Every cue is one oscillator between 494 and 1047 Hz, including Jingle Bells on a triangle wave. Large Elf Model reads in whatever en-US robot voice the TV computer has. It's what a code assistant writes when it has no audio files, and it's thin and high in a loud room.
- **Text formatted like generated text**: middle dots, two-beat blurbs, red bold keywords in every rule, and a pun on every label. The [voice guide](voice-guide.md) covers this.
- **Developer tools as decoration**: GitHub's dark-theme green for the Gift Race terminal, and a p50/p99 dashboard for the star. The torn MERGE CONFLICT present shows that drawn jokes land better.
- **Flat vector scenes with copy-pasted figures**, such as five identical elves in Memory Leak.

What to keep, whatever the direction:

- the generated ornaments in the lobby
- the players' own drawings, the most human pixels in the game
- the torn MERGE CONFLICT box, the HALLUCINATION stamp and the Derby track
- the local details: the Vichy can, pipari, Korvatunturi
- the huge type
- each player's colour carried from the TV to their phone
- the big COMMIT button
- the plain HTML, CSS and JS with no build step, which makes a re-skin a matter of days


## Do you need a design library?

No. A small token file and about ten hand-made components fit better:

1. The TV is a fixed 1920x1080 stage and the phone is one column. There are almost no forms, menus, dialogs or data grids, and those are what component libraries are for.
2. The real problem is the lack of a point of view, and every kit brings its own:
   - Web Awesome (Shoelace) is exactly the rounded app look to drop.
   - NES.css is a well-known 8-bit pastiche, and its font has no ä or ö.
   - PaperCSS, Rough.js and Wired Elements give the wobbly Excalidraw look.
   - Swapping Apple emoji for OpenMoji or Fluent Emoji keeps the same tell.
3. The two teletext renderers found don't fit. One is AGPL, and the other needs a TypeScript build.
4. There's no build step today, and plain CSS custom properties keep it that way.

What to build instead:

- **`tokens.css`, about 60 lines**: colour roles, player colour pairs, type sizes, motion timings and z-layers. Radius is 0, and there are no shadow tokens unless the direction needs them.
- **An `assets/` folder**: the self-hosted font, the QR script and about 15 sound files.
- **About ten components.** On the TV: page frame, title, text row, coloured option row, results table, player tag, ticker, picture window, timer and stamp. On the phone: number key, coloured key, text entry and idle card.
- **`public/styleguide.html`**: every component at real size with 16 fake players, so a new round is built from it.
- **Three rules a test enforces**:
  - no emoji in UI strings (a scan of `public/` for pictographic characters; players may still type them)
  - no border-radius or box-shadow outside `tokens.css`
  - every element on the grid


## Three directions

### 1. PUKKI-TV: teletext on Christmas Eve, 1987 (the art director's pick, effort M)

A made-up Finnish Christmas Eve teletext service: deadpan, blocky, confident like a broadcast, nerdy and nostalgic, and warm because everyone in the room remembers Teksti-TV. The rules are strict: a 40x25 grid, eight colours, one public-domain font, page numbers and a ticking clock.

- **Palette**: the eight teletext colours.
  - Black `#000000` is the background, white `#ffffff` the text, and yellow `#ffff00` headlines, scores and the clock.
  - Cyan `#00ffff` is for info, green `#00ff00` for right answers and the git log, red `#ff0000` for Christmas and wrong answers, and magenta `#ff00ff` for secrets and the Tonttu.
  - Blue `#0000ff` is for header bands only, never behind red.
- **Font**: Bedstead, public domain, https://bjh21.me.uk/bedstead/. It has an Extended width for 16:9 and mosaic graphics built in. Check ä, ö and å by eye. Use Finlandica (OFL, https://github.com/HelsinkiTypeStudio/Finlandica) only for long phone text.
- **Art**: Bedstead's own block and mosaic characters as the whole icon set. Colleagues can draw the title pages in the edit.tf teletext editor (http://edit.tf/). There are public-domain tonttu Christmas cards from 1906 in Finna that can be turned into mosaics (https://www.finna.fi/Record/tmk.160999981479400). Pixelarticons (MIT) cover the few phone controls.
- **Motion**: hard cuts, no easing.
  - The page counter rolls on while a page "loads" (P300, P301 ...), and titles arrive row by row.
  - Winners and "time's up" blink, using teletext's flash attribute.
  - Answers stay hidden until the reveal, using conceal and reveal.
  - Long lists rotate as subpages every 6 seconds.
- **TV**:
  - A header row reads "P301 PUKKI-TV ma 24.12. 18:47:13", with a live clock.
  - The round list becomes the P100 index page, and each round gets a page number and a genre. Undercover Tonttu is the crime desk, Gift Race the sports results, the stopwatches the weather, and Letters the readers' letters.
  - Scoreboards become sports-results tables with rotating subpages, so 16 players fit.
  - Players' drawings stay in full colour inside a "live picture" window with a caption strap.
  - The final page declares the Christmas peace, as Turku does at noon on 24 December.
- **Phone**: a 1980s TV remote.
  - Number keys enter numbers, and four big coloured keys (red, green, yellow, blue) pick and vote, matching the coloured rows on the TV.
  - On joining, everyone draws a 6x6 mosaic face that becomes their avatar.
  - The idle screen shows the page number, your face, score and rank, and a "call in" key that puts a one-line heckle on the TV ticker, like Yle's Joulupukin kuuma linja.
- **Risks**:
  - Pure teletext colours vibrate on a big TV: keep backgrounds black and never put red on blue.
  - It only works if it stays strict, with a real grid and real page logic. Otherwise it becomes an NES.css pastiche.
  - Younger colleagues know Teksti-TV less.
  - Don't use Yle's logo or the Teksti-TV wordmark, and don't copy real pages.
  - 25 minutes of one look needs variety, which is what the page genres are for.

### 2. Paperitonttu: cut-paper Finnish folk (effort L)

Handmade, tactile and a little wonky: kitchen-table crafts by candlelight, straw himmeli, old tonttu postcards.

- **Palette**:
  - night-blue paper `#1d2a4d`
  - lingonberry `#b8312f`
  - spruce `#2f5d3a`
  - straw `#d9a441`
  - birch paper `#f2e8d5`, used for cut pieces only and never as a page background
  - ink `#1b1b1b`
- **Fonts**: Finlandica (OFL), Finland's official typeface, for the UI, and Fraunces (OFL) for round titles only. Better still, photograph the twenty or so title words cut from real paper.
- **Art**:
  - real paper cut by colleagues, scanned
  - public-domain tonttu cards from 1906 to 1921 in Finna, and Rudolf Koivu's "Joulutouhu" (1932); the Helsinki City Museum asks for credit
  - CC0 paper textures from ambientCG
  - himmeli shapes drawn from the existing ornament code
- **Motion**: smooth, at the screen's own frame rate (the owner's call on 10 Dec 2026; it was planned as stop-motion on twos, 12 fps, which read as a low frame rate). Each piece drops in by hand and comes to rest up to 2 degrees off, and scores are paper strips sliding along a cord.
- **Risks**: the most expensive direction, since it needs a craft session and scanning. A CSS imitation of paper slides straight back to today's look. Textures turn muddy on TVs, and Fraunces on cream reads as Claude-like.

### 3. Tussi ja teippi: felt-tip, sticky notes and tape (effort S)

Loud, scrappy and self-made: a whiteboard after a retro. Obviously made by these colleagues for this pikkujoulut.

- **Palette**:
  - marker black `#1e1e1e`, red `#d7263d`, green `#1b998b` and blue `#2b59c3`
  - sticky-note yellow `#ffe066`
  - a cool whiteboard white `#f3f6f8`, kept cool because Claude's ivory is `#faf9f5`
- **Fonts**: Shantell Sans (OFL), with its bounce and informality axes varied per word, or a colleague's handwriting turned into a font with Calligraphr. Finlandica for numbers.
- **Art**: felt-tip drawings by colleagues, about 24 icons and 9 title cards, photographed, plus photos of real tape and sticky notes.
- **Motion**: boiling lines (two or three hand-drawn frames looped), notes slapped on with tape, marker strike-throughs for wrong answers, and scores as tally marks drawn stroke by stroke.
- **Risks**: the hand-drawn web look is its own developer cliché (Excalidraw, Rough.js), so it only works with real colleague drawings, not a font alone. Handwriting can be hard to read at 4 metres. Stay away from kraft and beige, which are Claude brand colours.


## Sound, for any direction

Keep the `Sound.play(name)` API and the cue names. Map them to about 15 recorded files, preload them, and put one compressor on the master output. All of these are CC0 and need no credit:

- Kenney Interface Sounds (key presses, page flips, locks): https://kenney.nl/assets/interface-sounds
- Kenney Impact Sounds (soft thuds): https://kenney.nl/assets/impact-sounds
- Kenney Music Jingles, for round stings. There are 85, so preview them first: https://kenney.nl/assets/music-jingles
- Kenney Casino Audio, for chips and scoring: https://kenney.nl/assets/casino-audio
- "512 Sound Effects (8-bit style)", for teletext blips: https://opengameart.org/content/512-sound-effects-8-bit-style
- A 0.2-second sleigh bell for "answer in": https://freesound.org/people/JoshuaPomeroy/sounds/541360/
- A kantele recording for the closing page: https://freesound.org/people/Aanimaisema-tiimi/sounds/725729/
- Dry snow footsteps: https://opengameart.org/content/4-dry-snow-steps

On Freesound, check each file's licence badge. The popular sleigh bells by reinsamba are CC BY 4.0, not CC0, so they need credit.

The biggest single upgrade is a human voice. Record one colleague on a phone as the TV announcer, reading the round intros, "time's up" and the winner. Keep text-to-speech only as a deliberate gag in Large Elf Model, and try a Finnish system voice reading the English for extra comedy.


## My take

PUKKI-TV is the strongest idea here. A hard, specific constraint removes every current tell at once, and it's local: Yle has run Teksti-TV since 1981, and every Finn in the room knows its grammar. Blocky high-contrast type reads well from the sofa, and the reveal mechanics map straight onto the game: conceal and reveal, rotating subpages for 16 players, and four coloured keys for votes. Felt-tip (direction 3) is the cheap fallback, but only with real colleague drawings and voices.

Two caveats:

- The art director's "effort M" covers the page frame and the nine default rounds. The optional rounds have a lot of custom scenery (the sleigh, the Merge presents, the Derby track, the Memory Leak pictures, the casino), and restyling all 17 is more like L.
- If the party is soon, do the direction-independent part first. It removes the loudest tells in about a day:
  1. The voice pass: middle dots, emoji bullets, blurbs and rules cards, per the voice guide.
  2. Recorded sounds instead of beeps.
  3. No emoji as icons in the default rounds.
  4. Self-hosted fonts and the QR script, which also fixes the no-internet QR bug.

The art director's order of work:

1. Add `tokens.css` and self-host the font and the QR script. Delete the global wallpaper, all emoji, and every radius, shadow and pill. (S)
2. Swap the beeps for about 15 sound files behind the same API, and record the announcer. (S)
3. Build the page frame (header with page number and clock, title, ticker) and restyle the nine default rounds. (M)
4. Turn the phone into a remote: number keys, four coloured keys, and a mosaic face drawn on joining. (M)
5. Spend an hour with colleagues drawing title pages in edit.tf, and credit them on a credits page.


## References

- Yle Teksti-TV, running since 7 October 1981: https://yle.fi/a/74-20250332
- International Teletext Art Festival, Helsinki 2012, with Yle: https://www.teletextart.com/ITAF_Yle/index.html
- Joulupukin kuuma linja, Yle's Christmas Eve call-in show, the model for phones as call-in lines: https://yle.fi/joulupukinkuumalinja/
- Hugo, the 1990 Danish show where viewers steered a troll with their phone keypads: https://en.wikipedia.org/wiki/Hugo_(game_show)
- Jackbox's Tee K.O., where players' drawings become the products on screen and the UI only frames them: https://jackboxgames.com/tee-ko
- WarioWare: each microgame has its own complete hand-made style and a one-word instruction: https://mariowiki.com/Microgame
- Balatro: one strict CRT treatment over everything, with lively numbers: https://gmtk.substack.com/p/balatros-cursed-design-problem
- Taskmaster's titles, built from office props, typewriter type and wax seals: https://www.fontsinuse.com/uses/49514/taskmaster-2015-titles-and-graphics
- Untitled Goose Game's recorded piano stems, human performance instead of synth cues: https://gamedeveloper.com/audio/getting-goosey-with-debussy-creating-an-adaptive-score-for-i-untitled-goose-game-i-
- Himmeli as a ready-made Finnish shape language for the ornament avatars: https://www.kansallismuseo.fi/en/items-of-the-month/2024/olkikoristeita-kestilasta

The anti-AI-look checklists the diagnosis drew on:

- https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui
- https://www.925studios.co/blog/ai-slop-design-tells
- https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list.md


Every source the reviewer checked, with the licence it found:

- https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md
- https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui
- https://www.925studios.co/blog/ai-slop-design-tells
- https://www.mindstudio.ai/blog/avoid-vibecoded-landing-pages
- https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list.md
- https://www.shadcn.io/design/anthropic (unofficial Anthropic palette)
- https://www.designpieces.com/palette/anthropic-color-palette-hex-and-rgb/ (unofficial Anthropic palette)
- https://crazy-colors.net/en/palette/electric-vibes/ (#9b5de5)
- https://bjh21.me.uk/bedstead/ (Bedstead, public domain)
- https://www.1001fonts.com/bedstead-font.html (Bedstead: public domain, 45 languages incl. Finnish and Swedish, 12 variants)
- https://github.com/HelsinkiTypeStudio/Finlandica (OFL 1.1)
- https://fontsource.org/fonts/finlandica/about
- https://shantellsans.com (OFL)
- https://fonts.google.com/specimen/Shantell+Sans/about
- https://fonts.google.com/specimen/Fraunces/about (OFL)
- https://github.com/undercasetype/Fraunces
- https://www.calligraphr.com/en/pricing/ (free plan 75 characters; commercial terms not verified)
- https://www.finna.fi/Record/tmk.160999981479400 (Public Domain Mark)
- https://www.finna.fi/Record/tmk.160999982607700 (Public Domain Mark)
- https://creativecommons.org/publicdomain/mark/1.0/deed.fi
- https://www.finna.fi/Record/hkm.048BC984-C412-4F0A-8C89-44FBA09EF205 (Koivu 1932, Public Domain Mark, credit requested)
- https://avoindata.fi/data/en/dataset/kansallisgallerian-kokoelma-aineistot
- https://www.metmuseum.org/art/collection/search/406971
- https://docs.ambientcg.com/license/ (CC0)
- https://ambientcg.com/list?q=paper
- https://openmoji.org/faq (CC BY-SA 4.0)
- https://github.com/microsoft/fluentui-emoji (MIT repo; artwork terms not verified)
- https://game-icons.net/about.html (CC BY 3.0)
- https://github.com/halfmage/pixelarticons (MIT)
- http://edit.tf/ and https://github.com/rawles/edit.tf (GPL-3.0 code)
- https://github.com/andorthehood/img2teletext (licence not checked)
- https://en.wikipedia.org/wiki/Symbols_for_Legacy_Computing
- https://kenney.nl/assets/music-jingles (CC0, 85 assets)
- https://kenney.nl/assets/casino-audio (CC0)
- https://kenney.nl/assets/interface-sounds (CC0)
- https://kenney.nl/assets/impact-sounds (CC0)
- https://kenney.nl/assets/voiceover-pack (CC0)
- https://opengameart.org/content/512-sound-effects-8-bit-style (CC0)
- https://freesound.org/search/?q=sleigh+bells&f=license%3A%22Creative+Commons+0%22
- https://freesound.org/people/JoshuaPomeroy/sounds/541360/ (CC0)
- https://freesound.org/people/se2001/sounds/478601/ (listed under the CC0 filter)
- https://freesound.org/people/reinsamba/sounds/139053/ (CC BY 4.0, not CC0: needs credit)
- https://freesound.org/people/Aanimaisema-tiimi/sounds/725729/ (CC0)
- https://freesound.org/people/Aanimaisema-tiimi/packs/40393/
- https://sonniss.com/gdc-bundle-license/ (royalty-free, no attribution, no raw-file redistribution, no AI training)
- https://opengameart.org/content/4-dry-snow-steps (CC0)
- https://kirrifant.itch.io/footsteps-in-snow
- https://open-props.style/ (MIT)
- https://github.com/papercss/papercss (ISC)
- https://roughjs.com/ (MIT)
- https://github.com/rough-stuff/wired-elements (MIT)
- https://github.com/nostalgic-css/NES.css (MIT)
- https://github.com/shoelace-style/webawesome (MIT core)
- https://unpkg.com/@techandsoftware/teletext/package.json (AGPL-3.0-only, v1.3.1)
- https://github.com/TheMarco/teletext (CC BY 4.0, TypeScript/Vite)
- https://yle.fi/a/74-20250332
- https://www.teletextart.com/ITAF_Yle/index.html
- https://monoskop.org/International_Teletext_Art_Festival
- https://yle.fi/joulupukinkuumalinja/
- https://en.wikipedia.org/wiki/Hugo_(game_show)
- https://yle.fi/a/20-184578
- https://yle.fi/a/74-20128924
- https://jackboxgames.com/party-pack-seven
- https://godisageek.com/reviews/the-jackbox-party-pack-7-review/
- https://jackboxgames.com/tee-ko
- https://mariowiki.com/Microgame
- https://gmtk.substack.com/p/balatros-cursed-design-problem
- https://www.fontsinuse.com/uses/49514/taskmaster-2015-titles-and-graphics
- https://gamedeveloper.com/audio/getting-goosey-with-debussy-creating-an-adaptive-score-for-i-untitled-goose-game-i-
- https://gameinformer.com/b/news/archive/2013/03/28/media-molecule-talks-about-crafting-the-world-of-tearaway.aspx
- https://en.wikipedia.org/wiki/Himmeli
- https://www.kansallismuseo.fi/en/items-of-the-month/2024/olkikoristeita-kestilasta
- https://en.wikipedia.org/wiki/Jenny_Nystr%C3%B6m
