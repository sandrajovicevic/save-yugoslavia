# Design

## Decisions
1. The player is Tito until May 1980. After that, a successor the player chooses.
2. The full game runs from 1973 to 2000, in three chapters.
3. Several endings. Avoiding war weighs more than keeping the borders.
4. Yugoslavia can be saved, but rarely on a first run.
5. Dated decisions and map management are mixed. One turn is a quarter until 1980, half a year from 1980 to 1986, a quarter again in 1987.
6. The constitution is written question by question, and its rules bind the player afterwards.
7. Republic and province leaders have their own interests and can refuse.
8. Little randomness, and its causes are shown.
9. Nostalgia is sincere, and prisons, strikes and Kosovo are in the same picture.
10. No republic or nation is the villain. Real people appear by name; invented lines are labelled.
11. Seven successors: Planinc, Marković, Mikulić, Gligorov, Dolanc, Stambolić and the invented Jasna Kovač. All the real ones are dead and none was indicted for war crimes. Each makes one kind of decision cheaper and starts with one weakness.
12. If war comes in a later chapter, the player keeps deciding until 2000 (ceasefires, refugees, sanctions, courts). There is no combat and no way to win a war.

## Rules in short
- **Visible:** living standard, foreign debt, party unity, army loyalty, legitimacy, relations with Moscow and Washington; trust, tension and development for each of eight units.
- **Slower:** readiness for life after Tito, openness, stored-up resentment. Repression lowers tension now and adds resentment.
- **Veto:** a unit refuses when its trust falls below a threshold. "All eight" needs everyone, "six of eight" tolerates two refusals, "federal majority" ignores them and costs trust when written.
- **After 1980:** `project()` in `src/engine.js` scores what holds the country together and what keeps a break-up calm, adds luck, and draws 1,000 futures. The weights are the author's judgement.
- **From 1980:** leaders can no longer be sacked, but a delegation can be won as an ally before a vote. Inflation reacts to the economic line, debt, reform and the bank rule. Fear grows with tension, inflation and events, is hard to reduce, and lowers trust everywhere.
- **The Eighth Session, 1987:** supporting Stambolić works only if fear is below 5 of 10 and trust in Serbia is at least 36.

## What good intentions cost
- **Before an answer** the player sees its price in influence, whose votes it needs, who is for it, who is against it, and whether it is paid with new debt. What it does to the country shows afterwards.
- **Organised opposition:** every star spent on an answer adds one point (of ten). It feeds fear, splits the party and, from 1988, puts weapons in more hands. Visits to the republics calm it. Solemn events never add to it.
- **Neglect:** a republic or province that nobody visits for more than six turns slowly loses trust and gains tension. The panel names it.
- **Nothing is hidden:** opposition is one of the gauges at the top (turned red from 30), a neglected republic carries a red tag on the map, and the Federation tab counts the open warnings. The panel explains them. The numbers are in `TUNE` in `src/engine.js`.

## Balance
### Whole runs, 1973-2000 (`node tools/players.mjs`, 420 runs each, 210 for later starts, on seeds not used for tuning)
"War" is any fighting at all, including conflicts that were stopped.

| Player | War |
|---|---|
| Historical choices, no map | 100 % |
| Random answers, no map | 100 % |
| Always the answer with most republics on its side, no map | 100 % |
| Follows the arrows that answers used to show, no map | 100 % |
| Understands every decision, no map | 100 % |
| Careful first run: sees through 30-80 % of decisions, uses the map on 30-90 % of turns | 70 % |
| Practised: 60-95 % and 70-100 %, watches the opposition | 10 % |
| Never makes a mistake | 0 % |
| Careful first run, starting in 1980 / 1988 | 94 % / 100 % |
| Practised, starting in 1980 / 1988 | 29 % / 100 % |

The players are models, not people; how often real first runs fail needs play testing. Starting in 1988, after the decisions that were really made, war can be shortened but in these runs never avoided. That was nearly so before (97-100 %). A player who has mastered the rules is safe.

### Single chapters
`tools/balance.mjs` and `tools/balance2.mjs` play one chapter and use the forecast, `tools/balance3.mjs` plays 1988-2000. The scripts there read hidden numbers, so they do better than people.

| Style | War or limited conflict |
|---|---|
| 1973-80: historical choices | 85 % |
| 1973-80: historical choices, one talk each quarter | 74 % |
| 1973-80: historical choices and constant repression | 93 % |
| 1980-87 after history: historical choices | 90 % |
| 1980-87 after history: careful | 37 % |
| 1980-87 after a well-played 1973-80: careful | 20 % |
| 1988-2000 after history: historical choices | 100 %, about 133,000 killed, 3.8 million displaced |
| 1988-2000 after a well-played 1973-87: careful | 81 % |

Following history to 1987 ends near the real figures: debt 20.7 billion dollars, inflation about 120 % a year. Historical choices from 1988 override even an excellent 1973-87, which is a strong claim about how much still depended on those years.

## Chapter 3 rules
- **Danger of war** adds up fear, weapons outside control, regional tension, the army, legitimacy, whether an agreed exit exists, negotiations and wars next door. Past 5 of 10 war is likelier than peace, give or take one point of luck.
- **Three crossroads:** June 1991, April 1992, spring 1998. Each has a peaceful counterpart event.
- **In a war** the player can only shorten it, get people out and record facts. No option wins it, none scores the killed.
- **Solemn events** (Vukovar, the camps, the Old Bridge, Markale, Srebrenica, Operation Storm, the expulsions of 1999 and others) show no hints or scores, play no music, place sounds or effects, and open the historical note at once. No choice made on 11 July 1995 prevents the genocide; the text says that the decisions that could have lay earlier.
- **Tolls** follow from the length and intensity of each war, calibrated so that history gives roughly the documented totals.

## Look and sound
- **Seasons:** summer, autumn and winter are three renders of the same scene. Winter leaves the coast bare. Spring is the summer picture with a light green tint.
- **War on the map** is a darker tone and thin smoke over towns. No explosions, no units firing. Pictures of the gravest events do not move, apart from candle light.
- **Music:** each period has one to two tunes (`theme` in `src/main.js`). A tune is heard twice, then only the place for about 20-30 seconds, then the next one follows. War keeps its single quiet tune.
- **Even volume:** `GAIN` in `src/audio.js` brings the louder place sounds down to the others.
- **Sound button** has three steps: all, no music, off. With "reduce motion" set in the system, map and pictures stand still.
- **Pictures** are framed automatically (`fit` in `scenes.py`), so no corner of a model is cut off.

## Next
1. Play testing, and a native read of the Serbo-Croatian text.
2. A historian's read of chapter 3, especially the solemn events.
3. Sources for the points listed as general knowledge in HISTORY.md.
