# Where the sounds came from

The recordings in `src/` are the sources of the files in `public/paper/sounds/`. `prepare.mjs` cuts, levels and encodes them; its `SOURCES` table says which part of which recording each file is.

## Freesound, CC0

Every one of these is under Creative Commons 0 (CC0 1.0): free to use, change and share, with no credit required. They are credited here anyway. The licence of each was checked on its Freesound page when it came in.

| Cue | Title | Author | Freesound | File in `src/` |
|---|---|---|---|---|
| `fanfare` | Success Fanfare Trumpets * | FunWithSound | https://freesound.org/s/456966/ | `456966__funwithsound__success-fanfare-trumpets.mp3` |
| `win` | Good Answer Harp Glissando * | oggraphics | https://freesound.org/s/610703/ | `610703__oggraphics__good-answer-harp-glissando.wav` |
| `whoosh` | Whoosh * | qubodup | https://freesound.org/s/60013/ | `60013__qubodup__whoosh.flac` |
| `slide` | fh_paper_swipe_surface2_short_01.wav * | Frank1100 | https://freesound.org/s/147285/ | `147285__frank1100__fh_paper_swipe_surface2_short_01.wav` |
| `slideLong` | PaperSlide.wav * | eyesonlegs | https://freesound.org/s/464302/ | `464302__eyesonlegs__paperslide.wav` |
| `drumroll`, `reveal` | Drum Roll, Please! | HoBoTrails | https://freesound.org/s/424927/ | `424927__hobotrails__drum-roll-please.wav` |
| `bell` | Sleigh bells hit | Selector | https://freesound.org/s/369506/ | `369506__selector__sleigh-bells-hit.wav` |
| `go` | Referee whistle sound.wav | Rosa-Orenes256 | https://freesound.org/s/538422/ | `538422__rosa-orenes256__referee-whistle-sound.wav` |
| `unfold` | Pop sound | deraj | https://freesound.org/s/202230/ | `202230__deraj__pop-sound.wav` |
| `knock` | SingleKnock_Wood | NoisyRedFox | https://freesound.org/s/742356/ | `742356__noisyredfox__singleknock_wood.ogg` |
| `pop` | Picture Drop_Heavy Paper_Near_Mono | _stubb | https://freesound.org/s/406586/ | `406586__stubb__picture-drop_heavy-paper_near_mono.wav` |
| `tick` (and `snip`) | Scissors cutting paper 1 | swordofkings128 | https://freesound.org/s/397608/ | `397608__swordofkings128__scissors-cutting-paper-1.wav` |
| `lock` (and `stamp`) | Stamp | kermite607 | https://freesound.org/s/362623/ | `362623__kermite607__stamp.wav` |
| `crash` | Smash.ogg | egomassive | https://freesound.org/s/536777/ | `536777__egomassive__smash.ogg` |
| `tear` | Foley_Paper_Tearing.wav | Nox_Sound | https://freesound.org/s/529217/ | `529217__nox_sound__foley_paper_tearing.wav` |
| `spill` | box of stuff falls.wav | animationIsaac | https://freesound.org/s/136887/ | `136887__animationisaac__box-of-stuff-falls.wav` |
| `start` | Sliding Things Off a Table.mp3 | ryansitz | https://freesound.org/s/380410/ | `380410__ryansitz__sliding-things-off-a-table.mp3` |
| `allIn` | correct | ertfelda | https://freesound.org/s/243701/ | `243701__ertfelda__correct.wav` |
| `timeUp` | Kitchen Timer — Done! | dland | https://freesound.org/s/149506/ | `149506__dland__kitchen-timer-done.wav` |
| `fail` | wah wah sad trombone.wav | kirbydx | https://freesound.org/s/175409/ | `175409__kirbydx__wah-wah-sad-trombone.wav` |
| `sad` | Savarez-ESaite.flac | TiMiDiTy | https://freesound.org/s/465490/ | `465490__timidity__savarez-esaite.flac` |

\* The title as the name of the downloaded file gives it. The capitals may differ from the Freesound page.

## The owner's music

| Cue | Title | Made by | File in `src/` |
|---|---|---|---|
| `jingle` | Joulun Kantele | Made with Suno for this game | `suno__joulun-kantele.mp3` |
| the lobby loop | Joulun Kantele - juhla (the second take) | Made with Suno for this game | `suno__joulun-kantele-juhla-2.mp3` |

The owner made both on a paid Suno plan and owns them. Their tags were taken off before they came here, and `prepare.mjs` writes no tags into the game's files.

## Adding a recording

Put the file in `src/`, give it a row in `SOURCES` in `prepare.mjs`, run `node tools/sounds/prepare.mjs`, and add a line here: the title, the author, the link and the licence.
