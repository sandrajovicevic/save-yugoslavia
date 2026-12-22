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

## Next
1. Play testing, and a native read of the Serbo-Croatian text.
2. 1988–1991: party congress, elections, army, secession, negotiation.
3. 1991–2000: war is never a reward or a combat minigame. The subject is preventing, stopping and accounting for it. Srebrenica is presented as the genocide the courts established.
