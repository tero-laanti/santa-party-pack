# What the style pass left, for the Paperitonttu build

The style pass was merged into party-night on 8 December 2026, at 3fb07ee. The voice linter (`tools/voice-lint.js`) shows one error, "tonttus" in the Undercover Tonttu intro. The branch fix/merge-review rewrites that intro. 86 different emoji are still used as pictures, on 159 lines. The redesign replaces all of them.

Each item below belongs to a screen that the redesign rebuilds anyway, so the package that rebuilds the screen settles it.

## Lines a reviewer still picks as machine-written

- `tv.js:675`: the wait title rotates between "Got it", "Noted", "Sent north" and "Wrapped". Use one.
- `derby.js:686`: "Nobody backed you. Prove them wrong."
- `more-games.js:1139` (Large Elf Model): "None of your words matched the room. Bold choices, all of them."
- Glögi is the default punchline in four places: the CI bot line in `more-games.js`, "Don't spill the glögi" on the Fetch rules card, "Get a glögi and heckle" at `tv.js:376`, and `casino.js:517`, which goes with the Casino.
- Most intros open the same way, with a department doing something (Security, IT, Marketing, Facilities, Legal, HR). Vary the openings when the intros become the head tonttu's note.

## Open choices, and the package that settles each

- **Race rules card points.** There are three cases: 200 each, 100 once the mutex is on, and 10 a present in the best attempt. The paper rules card (three tags, points on straw stickers) settles it, in the race package.
- **Thousands.** Merge writes "1 450", and scoreboards print "1365". The sketches print 1480 with no space. Pick one rule in F1 and T1.
- **Derby's dark horse.** Only the "Dark horse ×2" badge on the tote explains it. Derby package.
- **Casino.** Its bar error stays on screen after a bar is picked. This goes away if the Casino goes.

## For the checks package (F6)

- The linter's colon rule misses a colon that follows a digit or `}`. It doesn't catch `derby.js:742` or `rooftop.js:207`.
- Each package's done check should use the three lenses the style pass used: lines that read as machine-made, text against what the code does, and fit on the TV and on phones.
