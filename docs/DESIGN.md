# Design

## Decisions
1. The player is Tito until May 1980. After that, a successor the player chooses.
2. The full game runs from 1973 to 2000. This version ends with 1987.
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

## Balance (`node tools/balance.mjs`, 40 seeds, 8 for the last row)
| Style | War or limited conflict |
|---|---|
| Historical choices, no map actions | 79 % |
| Historical choices, one talk each quarter | 71 % |
| Random | 50 % |
| Historical choices and constant repression | 90 % |
| Search that reads the hidden formula | 0 % |

The last row means a perfect player is currently safe. Human play testing should decide whether that is too kind.

### Chapter 2 (`node tools/balance2.mjs`, 28 seeds, 7 for search)
| Style in 1980-87 | War share, after 1973-80 as in history | War share, after a well-played 1973-80 |
|---|---|---|
| Historical choices | 88 % | 47 % |
| Historical choices and constant repression | 93 % | 66 % |
| Random | 66 % | 32 % |
| Careful: follows only visible hints, spends every star | 23 % | 13 % |
| Search that reads the hidden formula | 17 % | 4 % |

Following history ends near the real figures: debt 20.7 billion dollars, inflation about 118 % a year. The careful script never forgets to act, so people will do worse; how much worse needs play testing.

### Chapter 3 (`node tools/balance3.mjs`, 42 seeds)
Outcome by the number killed in the game: war (60,000 or more), stopped (8,000 or more), limited, none.

| Style in 1988-2000 | After 1973-87 as in history | After a well-played 1973-87 |
|---|---|---|
| Historical choices | war 100 %, about 133,000 killed, 3.8 million displaced | the same |
| Random | war 95 % | war 69 %, none 14 % |
| Careful: follows only visible hints, talks and reforms | none 38 %, limited 12 %, stopped 50 % | none 100 % |
| Spends everything on the danger meter, little on trust | limited 17 %, stopped 83 % | none 100 % |

Two known weaknesses. A tireless script that never wastes a star is completely safe after a good first half, so the last chapter may be too kind to experts. And historical choices from 1988 override even an excellent 1973-87, which is a strong claim about how much still depended on those years. Both need play testing.

## Chapter 3 rules
- **Danger of war** adds up fear, weapons outside control, regional tension, the army, legitimacy, whether an agreed exit exists, negotiations and wars next door. Past 5 of 10 war is likelier than peace, give or take one point of luck.
- **Three crossroads:** June 1991, April 1992, spring 1998. Each has a peaceful counterpart event.
- **In a war** the player can only shorten it, get people out and record facts. No option wins it, none scores the killed.
- **Solemn events** (Vukovar, the camps, the Old Bridge, Markale, Srebrenica, Operation Storm, the expulsions of 1999 and others) show no hints or scores, play no music, place sounds or effects, and open the historical note at once. No choice made on 11 July 1995 prevents the genocide; the text says that the decisions that could have lay earlier.
- **Tolls** follow from the length and intensity of each war, calibrated so that history gives roughly the documented totals.

## Look and sound
- **Seasons:** summer, autumn and winter are three renders of the same scene. Winter leaves the coast bare. Spring is the summer picture with a light green tint.
- **War on the map** is a darker tone and thin smoke over towns. No explosions, no units firing. Pictures of the gravest events do not move, apart from candle light.
- **Sound button** has three steps: all, no music, off. With "reduce motion" set in the system, map and pictures stand still.
- **Pictures** are framed automatically (`fit` in `scenes.py`), so no corner of a model is cut off.

## Next
1. Play testing, and a native read of the Serbo-Croatian text.
2. A historian's read of chapter 3, especially the solemn events.
3. Sources for the points listed as general knowledge in HISTORY.md.
