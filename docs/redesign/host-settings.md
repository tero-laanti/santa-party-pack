# Host settings: a proposal

8 December 2026. Nothing here is built yet. Say yes, or change what you like, and I'll build it on party-night. The Paperitonttu redesign then gives the same settings its paper look.

## Where the settings live

- **On the laptop that runs the TV.** A Settings button in the TV lobby opens a page with one section per round. Every list is a plain text box with one item per line, and each section has a **Reset to ours** button. Long lists are easier to edit on a keyboard than on a phone.
- **Saved in that laptop's browser**, so whatever you prepare at your desk is there on the night. An **Export** and **Import** button saves the settings to a file and loads them back, so you can prepare on another computer, or keep one file per party.
- **The host's phone keeps only quick choices**: in the round picker, the replay choice and the answer time; during play, Hold, Skip and End, as today.

## For the whole game

| Setting | Choices | Today |
|---|---|---|
| Replays: Chimney whispers chains, Secret Santa wishes, Letters | One at a time / 2 at a time / 4 at a time / Only the winners | One at a time |
| Answer time | Normal / Relaxed, which adds 50 % to every timer | Normal |
| Round stories (the intro before each round) | On / Off | On, and the host can skip each one |
| Hold after every round | Off / On | Off. The Hold button covers one round at a time |

**Only the winners** means the TV skips the slideshow before the vote. Phones show every entry to vote on, and the TV replays only the winning chain, wish or letter afterwards. That is the biggest time saver at 16 players.

## For each round

The rounds with words in them get a text box. You change the words, and the rounds stay the same.

| Round | What the host can change |
|---|---|
| Large Elf Model | The hotline callers. Untick ours, or write your own: who's calling, their message, and the first words of Santa's reply. The word chips on the phones are built from the message plus a stock list, so you don't write those |
| Santa's Census | The yes/no questions, and how many are asked (5 by default) |
| Undercover Tonttu | The secret words, and the points for a mission |
| Fetch Request | The things to fetch, and how many. Worth checking at the venue: no point asking for a spoon if there are none |
| Letters to Santa | The letter openings ("Dear Santa, all I want for Christmas is…") |
| Chimney whispers | The starting lines offered to people who can't think of one |
| Hold the candle | The target time, 7.00 seconds by default |

In-jokes from your own office are where this gets fun: Census questions about your own team, Large Elf Model calls from your customers or CEO, and Fetch items that only exist at your office.

**Left out on purpose:**

- The quiz rounds (Rooftop Run, Reindeer Derby, the Casino). Each question there carries a checked answer and a source, so a text box would make it easy to break them. They could get their own editor later.
- Memory Leak's pictures, which are drawn in code.
- The points of each round, which are balanced against each other.

## Guard rails

- An empty list falls back to ours, so a round never starts with nothing to ask.
- Each line has a length limit that fits the TV: 120 characters for questions and messages, 30 for secret words and Fetch items.
- The Undercover Tonttu box warns that a secret word must never appear on screen. If it does, reading the TV aloud completes the mission.

## How long it takes

About two agent sessions:
- one for the settings store, the page and the export file
- one to wire each round to its list, and to replay every round at 8, 12 and 16 players with custom settings and with ours
