# Open work

9 December 2026, checked against the party-night branch. Nothing on party-night is pushed.

## Done on 8 and 9 December

- **The style pass and the merge-review fixes.** What the style pass left for the redesign is in [style-pass-leftovers.md](style-pass-leftovers.md).
- **Scoring.**
  - Missions pay 150, and words developers say anyway are out.
  - Vote points shrink in rooms over 10.
  - Merge's final grab is ×1.5, capped at 400.
  - A lone right Rooftop rider takes a third of the pile.
  - Letters is the announced double-points final.
  - Scoreboards show "+N" since the last board.
- **Ugly sweater knitters** hear how many votes they got.
- **Break after this round**, from the host's phone.
- **Every round is in the default pack**: 16 rounds, about 62 minutes.
- **The TV and phone readability pass.**
  - A 480 px lobby QR.
  - Nothing meant to be read under 30 px.
  - 16 clearly different colours, two letters on baubles when initials clash, and name tags under questions.
  - Red only for losses and conflicts.
  - Phone results are a gold card for a win, a dark card with a red edge for a loss, and plain for news.
  - Letters and Ugly Sweater show every entry in full at 16 players, on pages.
- **Unused branches** deleted, including fix/party-night-robustness on GitHub.
- **Fonts decided.** DIN Alternate Bold and Superclarendon where the TV laptop has them. Otherwise D-DIN Bold and Besley, which ship with the game. Apple's fonts are never copied into the game.
- **The host's name on the TV** is dropped.
- **Sound, recorded.** 23 CC0 Freesound files you picked, plus your two Suno tracks: the jingle and the lobby loop. They are levelled, given 2–3 takes where they repeat, and wired into the TV. Listen at `/sound-check.html`. Merged into paperitonttu.
- **Phase 2, the paper frame.** The TV lobby, title, intro and rules cards, timer, scoreboards, finale and awards; the phone header, host sheets, join, answers and results; the practice page. Rounds not yet converted play inside it on flat paper. Merged into paperitonttu.
- **The tonttu.** Seven questions, three answers each, cut 2,187 different tonttus. Hat colour comes from join order, and there are no lobby points. The hoodie has its hood down. Review boards at `/tonttus.html`. Merged into paperitonttu; the game doesn't use it yet.

## Waiting on you

- **Host settings.** The proposal is [host-settings.md](host-settings.md): how replays run, relaxed timers, your own LEM callers, Census questions, Tonttu words and more. It needs your yes before it's built.
- **Sound levels by ear.** Play `/sound-check.html` on the real TV and say what's too loud or too quiet.
- **The open Paperitonttu decisions**, as the build reaches them. These are in section 10 of [paperitonttu-plan.md](paperitonttu-plan.md):
  - the new rounds
  - 12 poses a second
  - dropping phone.html
  - an 8 s scoreboard
- **The eight new round ideas** in [new-game-ideas-2.md](new-game-ideas-2.md).

## Paperitonttu, where it stands on 9 December

The cut-paper look goes on every screen: the TV, phones, the host's sheets, the round picker, the practice page and the settings page. Fable agents build it on the `paperitonttu` branch, which was cut from party-night. Party-night stays the playable version until the paper look is finished.

- **Phase 0, the prototypes, is built** on `paper/spikes`. To run them: `node spikes/serve.js`. Next comes your test on the TV and on phones.
- **R0 is done.** Every round now has its own files in `public/rounds/`, and all 16 are kept. Replays at 8, 12 and 16 players showed nothing changed.
- **Phase 1, the foundations, is mostly built.** It is merged into paperitonttu, and the game doesn't load any of it yet.
  - The paper engine, tokens, fonts and tiles (F1).
  - Every paper piece and the shapes (F2).
  - The moves (F3).
  - The style guide at `/styleguide.html` (F4).
  - The sound kit (F5).
  - The checks: `tools/shots.mjs`, `tools/fit-check.js` and `tools/paper-lint.js` (F6).
  - The flat-paper sheet for rounds that aren't converted yet (F7).
- **Phase 1 stopped partway** on 9 December, when the Fable usage limit ran out. It resets on 13 December at 22:00. The last commit on each branch is marked "Unfinished", and neither agent wrote its final report. The next step is to finish and review phase 1, then build phase 2: the TV frame, the phone frame, the elf and the practice page.
- **Choices still open.** Each is set to the prototypes' recommendation as one setting, until you've tested on the TV and phones:
  - hats: 16 colours by join order; stripes now come from a lobby answer;
  - motion: 12 poses a second, with smooth slides;
  - paper grain: 100 %;
  - the scoreboard: stickers land on both cords at once.

## Still open from the review

- **Rounds.** These are the per-round changes in the fun table of [review-ux-ui-fun.md](review-ux-ui-fun.md):
  - Hold the candle revealed from furthest to closest
  - star catches landing live on the TV
  - the Derby question on the TV
- **Scoring left as it is.**
  - The sweater's 50/50 split.
  - The candle's 0.25 s.
  - LEM's half points.
- **Known small cuts at 13 to 16 players.**
  - Chimney Whispers vote captions.
  - Merge result chips when there are nine or more, for names of 13 letters or more.
  - The mission debrief in the worst case.
- **Gift Race.** Its "Still waiting for ..." line goes stale until the next message.
- **Design system**, which comes with the paper build: `tokens.css`, a style guide page, and a test that bans emoji, rounded corners and shadows outside the tokens.
