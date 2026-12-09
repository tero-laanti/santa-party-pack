// The rounds in this folder are plug-ins: <id>.js is the round on the TV,
// <id>-phone.js adds the phone views it needs, and <id>.css is the look of both.
// This file loads first on both pages, and the rounds register here:
//   ROUNDS[id]   (TV) the round: { id, name, blurb, mins, on, kind, run(api) }.
//                games.js puts it in the running order.
//   KINDS[kind]  (TV) a phone view kind that a round adds:
//                  clean(value, view): checks an answer from a phone. Returns
//                    the answer cleaned, or undefined to drop it.
//                  bot(view, player): the answer a test player sends.
//                  live(view, player): the live events a test player sends, as
//                    a list of [ms after the view opens, value].
//   VIEWS[kind]  (phone) shows a view of that kind, using the helpers in phone.js.
// shared.js has what several rounds use on the TV. lobby.js and lobby-phone.js
// are parts of the lobby game, which is no round: tv.js calls ornamentCheck by
// name, and the phone's questions are the view kind 'deck'.
'use strict';

const ROUNDS = {};
const KINDS = {};
const VIEWS = {};
