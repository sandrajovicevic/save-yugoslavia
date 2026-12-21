# Design

## Decisions
1. The player is Tito until May 1980. After that, a successor the player chooses.
2. The full game runs from 1973 to 2000. This version ends in 1980.
3. Several endings. Avoiding war weighs more than keeping the borders.
4. Yugoslavia can be saved, but rarely on a first run.
5. Dated decisions and map management are mixed. One turn is a quarter.
6. The constitution is written question by question, and its rules bind the player afterwards.
7. Republic and province leaders have their own interests and can refuse.
8. Little randomness, and its causes are shown.
9. Nostalgia is sincere, and prisons, strikes and Kosovo are in the same picture.
10. No republic or nation is the villain. Real people appear by name; invented lines are labelled.

## Rules in short
- **Visible:** living standard, foreign debt, party unity, army loyalty, legitimacy, relations with Moscow and Washington; trust, tension and development for each of eight units.
- **Slower:** readiness for life after Tito, openness, stored-up resentment. Repression lowers tension now and adds resentment.
- **Veto:** a unit refuses when its trust falls below a threshold. "All eight" needs everyone, "six of eight" tolerates two refusals, "federal majority" ignores them and costs trust when written.
- **After 1980:** `project()` in `src/engine.js` scores what holds the country together and what keeps a break-up calm, adds luck, and draws 1,000 futures. The weights are the author's judgement.

## Balance (`node tools/balance.mjs`, 40 seeds, 8 for the last row)
| Style | War or limited conflict |
|---|---|
| Historical choices, no map actions | 79 % |
| Historical choices, one talk each quarter | 71 % |
| Random | 50 % |
| Historical choices and constant repression | 90 % |
| Search that reads the hidden formula | 0 % |

The last row means a perfect player is currently safe. Human play testing should decide whether that is too kind.

## Next
1. Play testing, and a native read of the Serbo-Croatian text.
2. 1980–1987: choose a successor; debt crisis, Kosovo 1981, shortages, Sarajevo 1984.
3. 1987–1991: party congress, elections, army, secession, negotiation.
4. 1991–2000: war is never a reward or a combat minigame. The subject is preventing, stopping and accounting for it. Srebrenica is presented as the genocide the courts established.
5. Yugo 45 (from late 1980), new wave, Lepa Brena, Dynasty on television, and a sound that wears out with the country.
