# Math Arcade

Arcade-style math practice for kindergarten to grade 5. Fourteen games share one problem engine, so any
game can be played at any grade level. Time, money and fractions have their own levels, which work in most of those
games, plus one hands-on game each: Set the Clock, Coin Shop and Pizza Parts.

**Play it: https://phalconavatar.github.io/math-arcade/**

## Play on your own computer

Double-click `index.html`. There is nothing to install or build.

## Privacy

The game collects nothing. Progress is kept in the browser's local storage. A Content-Security-Policy in `index.html`
blocks outside scripts, fonts, images and requests, so a later change can't break that rule by accident.

## Where things are

| File | What it does |
| --- | --- |
| `js/engine.js` | Turns a recipe into problems, wrong choices, comebacks for missed problems and difficulty nudges |
| `js/topics.js` | Time, money and fraction problems, and which games can play them |
| `js/levels.js` | Grade presets: each level is just a recipe |
| `js/round.js` | One round: score, streaks, stars, round length |
| `js/store.js` | Profiles, unlocked levels and the fact map |
| `js/play.js` | The screen every mode runs in: clock, pause, banner, sounds |
| `js/modes/` | One file per mode |
| `js/art.js` | All artwork, icons, demos and prizes |
| `js/app.js` | Menus and the grown-ups' screen |

To add a mode, copy a file in `js/modes/`, push it onto `MG.play.modes`, add a script tag to `index.html`, and give it an
icon and a demo in `js/art.js`.

## Numbers worth tuning

- Mastery: one right answer in a Type-it or Build-it mode, or 3 quick ones in a row in a choice mode (`recordFact` in `js/store.js`).
- Next level opens at 70% right with a typical answer within three times the target time (`PASS_` values in `js/round.js`).
- Critter strength in Tower Defense: `hp` in `js/modes/tower.js`.
- Target times: 5 seconds for a basic fact, more for bigger numbers (`par` in `js/engine.js`).
