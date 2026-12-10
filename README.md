# Santa's Party Pack

**An hour of Christmas party games for the office.** One TV, everyone's phone, and nothing to install. Scan the code, cut out your tonttu, and spend the evening tearing presents out of your colleagues' hands.

<p align="center"><img src="docs/readme/hero.jpg" alt="A chain of paper tonttu holding hands in the snow under the title, Santa in his sleigh, and two paper phones" width="900"></p>

## What you'll be doing

- **Merry Merge Conflict.** Grab a present. If someone else grabs it too, it rips. Beware the Krampus box.
- **Ugly Sweater.** Knit the ugliest sweater you can on your phone. Someone else writes its slogan.
- **Gift Race Condition.** Everyone taps once, without talking. Tap at the same moment as someone and the sleigh tips over.
- **Undercover Tonttu.** Get a colleague to say your secret word, then shout "Tonttu!"
- **Large Elf Model.** The whole room is Santa's chatbot, one word at a time.
- **Hold the Candle.** Let go at exactly 7.00 seconds. There's no clock.
- **Rooftop Run.** Which is bigger, older, colder? Guess wrong and you fall off the sleigh.
- **Reindeer Derby.** Bet your carrots on the colleagues racing through trivia.
- **Korvatunturi's Casino.** Bet your Christmas spirit on how sure you are.
- **Santa's Census.** Who has ever replied all by accident? Guess how many said yes.
- **Secret Santa.** Make a wish. Everyone else grants it, with a catch.
- **Fetch Request.** Santa names a thing. First to bring one to the TV wins.
- **Letters to Santa.** Finish Santa's letter. The best ending wins double.

Plus Memory Leak, Chimney Whispers and Catch the Falling Star, music in ten Christmas genres, and a final board with awards. From 3 to 16 players.

<p align="center">
  <img src="docs/readme/sweaters.jpg" alt="The ugliest sweater results on the TV" width="32%">
  <img src="docs/readme/rooftop.jpg" alt="Everyone on the sleigh in Rooftop Run, heading for the snowbank" width="32%">
  <img src="docs/readme/derby.jpg" alt="Reindeer Derby on the TV" width="32%">
</p>

## Run it

You need [Node.js](https://nodejs.org) 16 or newer. There's nothing to install and no build step.

```sh
git clone https://github.com/tero-laanti/santa-party-pack.git
cd santa-party-pack
node server/server.js
```

1. Open `http://localhost:3030` on the computer plugged into the TV.
2. Scan the QR code with your own phone first: the first phone in is the host.
3. Everyone else scans it too. Phones must be on the same Wi-Fi as the computer.
4. Start the game from your phone.

Want a go on your own first? `http://localhost:3030/practice.html` is a game against bots.

Everything else, from picking rounds to party night tips, is in the [host's guide](docs/host-guide.md).
