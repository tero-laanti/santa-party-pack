// The rounds of the pack, in running order. Each one is
//   { id, name, blurb, mins, on, kind, run(api) }
// mins: about how long it takes; on: picked by default; kind: 'round' (the
// scores come after it), 'quick' (no scores after it) or 'missions'. tv.js
// explains the api. Each round has a file of its own in rounds/, and registers
// there as ROUNDS[id] (see rounds/rounds.js).
// Add a round by adding an entry to GAMES.
'use strict';

const GAMES = [
  ROUNDS.tonttu,
  ROUNDS.race,
  ROUNDS.sweater,
  ROUNDS.merge,
  ROUNDS.memory,
  ROUNDS.chain,
  ROUNDS.candle,
  ROUNDS.rooftop,
  ROUNDS.elf,
  ROUNDS.fetch,
  ROUNDS.casino,
  ROUNDS.wishes,
  ROUNDS.star,
  ROUNDS.census,
  ROUNDS.derby,
  ROUNDS.letters,
];
