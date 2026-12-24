# Save Yugoslavia / Spasi Jugoslaviju

A historical strategy game for the browser. It is 1973, you are Josip Broz Tito, and you are about to write a constitution that must outlive you. Your decisions make the end of Yugoslavia less likely, or bring it closer.

**[▶ Play it in your browser](https://sandrajovicevic.github.io/save-yugoslavia/)** · nothing to install · English and Serbo-Croatian

Historical claims were checked against search excerpts, not full sources; see [docs/HISTORY.md](docs/HISTORY.md).

![Title screen](docs/title.jpg)

![The map](docs/map.jpg)

**Status:** three chapters, the whole arc. 1973 to May 1980 as Tito, then 1980 to 1987 and 1988 to 2000 as a successor you choose. The second and third can also be started directly. English and Serbo-Croatian. Each chapter takes roughly 30 to 60 minutes (estimate, not yet measured with players).

## My role and Claude's role

**The idea is mine:** you are Tito, writing the 1974 constitution, and "based on your decisions … you can either prevent the fall of Yugoslavia or speed up its end". I asked for a strategy game based on historical facts, an early-2000s isometric look, Yugo-nostalgia and 16-bit tunes.

**My decisions.** I set the tone: as unbiased as possible, not avoiding difficult topics or villainizing only one country. From Claude's options, I chose a mix of events and map management, real successors plus an invented one, playing on to 2000 if war comes, mixed turn lengths, and building 1980–1987 first. I later asked for better graphics and sound.

**What I changed.** Claude proposed ending in 1992 and handing power to the collective Presidency after Tito. I extended the game to 2000 and asked for a successor the player chooses. I made reading the sources optional. These changes came before building, not from playtesting.

**What Claude did.** Claude proposed most of the remaining design, which I accepted. It wrote the code, tests and event texts in both languages, made the art and music with scripts, checked claims against search excerpts, and ran simulated games to balance difficulty.

## Play locally

There is nothing to install or build. Serve the folder and open http://localhost:8080:

```bash
python3 -m http.server 8080
```

The online version is published with GitHub Pages from `main`.

## How it works

- Six constitutional questions. The veto rule you write really decides who can block you later.
- 26 dated historical events and five kinds of crisis that appear only if your own numbers cause them.
- Between events you spend influence on an isometric map: talk, invest, loosen, tighten, prepare successors.
- 1980 to 1987: seven possible successors (six real, one invented), 26 more dated events, inflation and fear as new pressures, and six kinds of crisis. A turn is half a year until 1987, then a quarter.
- 1988 to 2000: no more forecasts. A visible danger-of-war meter shows its causes. In 1991, 1992 and 1998 it decides whether shooting starts. Republics can leave by agreement. If war comes you play on (ceasefires, convoys, testimony, refugees, courts), and there is no way to win it.
- At the end of the first two chapters, a model plays the remaining years to 2000 a thousand times from your final position. It is speculation with visible causes. Avoiding war counts for more than keeping the borders.

The third chapter deals with war crimes, camps, sexual violence and genocide. The gravest events show no scores and play no music.

Every event is marked as documented, disputed by historians, or created by the game. Sources are in the in-game archive. See [docs/HISTORY.md](docs/HISTORY.md) for the method and its limits, and [docs/DESIGN.md](docs/DESIGN.md) for rules and roadmap.

## Code

| Path | What |
|---|---|
| `src/engine.js` | All rules. Pure and seeded, no browser code |
| `src/content/` | Constitution, events, republics, glossary, sources, endings, in both languages |
| `src/map.js`, `src/main.js`, `src/audio.js`, `src/fx.js` | Isometric map, interface, sound, movement inside the pictures |
| `tools/art/` | Blender (bpy) scripts that build the map, sprites and scenes from real elevation data. To redo only sprites: `sprites.py <out> [names]`, then `post.py - <out> - .` |
| `tools/music/` | The soundtrack (`compose.py`), place sounds and effects (`ambience.py`), synthesised in numpy |
| `tools/players.mjs` | Plays whole runs, 1973-2000, as different kinds of player and counts how often war comes |
| `tools/balance.mjs`, `balance2.mjs`, `balance3.mjs` | Play many games of chapter 1, 2 and 3 and print average outcomes |

Tests need only Node 20 or newer:

```bash
npm test
```

The interface tests (`test/ui.test.js`) also need Playwright with Chromium. Without it they are skipped, and the test report says so. To install it without changing the project:

```bash
npm install --no-save playwright && npx playwright install chromium
```

Credits and licences of third-party material: [docs/CREDITS.md](docs/CREDITS.md).
