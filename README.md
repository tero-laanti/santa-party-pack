# Santa's Party Pack

Christmas party rounds for the office. One TV shows the game, and everyone plays on their phone.

## Rounds

- **Ugly sweater**: knit a sweater on your phone, someone else writes its slogan, the room votes.
- **Chimney whispers**: write a line, the next player draws it, the next describes the drawing, and so on.
- **Secret Santa from hell**: make a wish, the others grant it with a catch, the room votes for the best catch.
- **Letters to Santa**: everyone finishes the same letter, the room votes for the best ending.

## Run it locally

Needs Node, and nothing else: there are no dependencies to install.

```sh
node server/server.js
```

Open `http://localhost:3030` on the computer connected to the TV. Phones on the same Wi-Fi join by scanning the QR code. The first phone to join is the host and starts the rounds.

To test without a full room, open the TV page as `http://localhost:3030/?test`. Then `B` adds a test player that answers by itself and `Space` starts the whole pack. Without `?test` the keys do nothing, so they are safe on party night.

A room holds at most 16 people. Only the TV tab that opened a room can show it: another tab or computer that tries to use the same room code gets a new room instead. If you open the TV in a second tab, the first one stops.

The TV and the phones ask the browser to keep the screen on. Also turn off display sleep on the computer connected to the TV, since not every browser allows it.

## How it fits together

- `public/index.html` and `public/tv.js` are the TV. The TV page holds all game state: players, scores and the round in play.
- `public/phone.html` and `public/phone.js` are the phones. A phone only shows the view the TV sends it (wait, lobby, text, choice or draw) and sends the answer back.
- `server/server.js` relays messages between the TV and the phones in a room. It keeps no game state.
- `public/games.js` holds the rounds. Each round is one async function built from `api.show` (put a scene on the TV), `api.ask` (ask the phones and collect answers) and `api.score`.
- `public/draw.js` draws and checks drawings. A drawing travels as a list of strokes and stamps, not as a picture.
- `public/theme.css` is the shared look.

## Add your own stamps

Put a picture in `public/stamps/` (a PNG with a transparent background works best) and add a line to `public/stamps.js`.

## Deploy to Slopfest

`slopfest.json` and `.github/workflows/slopfest.yml` are set up for it. Every push to `main` deploys.

1. Push this repository to GitHub.
2. Sign in at slopfest.dev, add a game, and give it the address `santas-party-pack`. If you pick another address, change `slug` in `slopfest.json` to match.
3. On the game's page, connect this repository and the `main` branch.
4. Ask an admin to approve the game's server. Until then the phones cannot connect.
