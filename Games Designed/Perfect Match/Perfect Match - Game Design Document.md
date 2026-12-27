# Perfect Match: Game Design Document

> **Version:** 0.7, matches the current prototype (massive piles, richer CVs, candidates' wishes, marriage clock, signed reasons, returning people)
> **Genre:** Matrimony simulator / desk-work decision game
> **Platform:** Desktop browser, 1280×720 layout (HTML, CSS, JavaScript)
> **Main reference:** *Papers, Please*
> **Contains the secret combination rules. Do not show this document to playtesters.**

Status labels: **Decided** = chosen by the designer. **Proposed** = suggested during design and built into the prototype, still open to change.

---

## 1. Essential Experience (Schell)

> "I made this match, so I am responsible for what became of it."

The player is the **Ghotok**, the matchmaker. They read true CVs, choose two people and marry them. Nobody can refuse. Each marriage then lives on without the player's control, and its outcome returns to them. *(Decided)*

**Design test:** when a marriage fails, does the player say "I did this" or "the game did this"? Only the first means the design works.

### Elemental Tetrad
| Element | Design |
|:--|:--|
| **Mechanics** | Compare CVs, make a final match, live with the delayed result |
| **Story** | A Ghotok supports a family through matchmaking fees |
| **Aesthetics** | A dark desk, paper CVs and a heavy red marriage stamp. Bengali names and setting *(Proposed)* |
| **Technology** | Browser game with no install and no external libraries |

---

## 2. Core Loop

1. **Action:** search the pile, compare two CVs, sign a reason, stamp the marriage.
2. **Immediate reward:** receive the fee.
3. **Delayed feedback:** marriages play out minute by minute; each evening gathers the news.
4. **Consequence:** reputation rises or falls. A failure sends both people back to the pile the next morning.
5. **Progression:** reputation changes fees and new arrivals; the player applies what they learned.

**Fun hook (Koster):** learning which combinations last.
**Core dilemma:** the fee comes now, but the judgment comes later.

---

## 3. The Player's Choice

- The Ghotok's decision is final. There is no refusal and no undo. *(Decided)*
- Responsibility is always heavy. *(Decided)*
- Every CV is complete and true about the details it lists. *(Decided)*
- The player searches **massive piles** of CVs, rich in personal data. *(Decided)* The prototype grows from 30 to 80 CVs.
- **Signed reason:** before stamping, the player clicks the one CV line they believe will hold the couple together. *(Decided)* Every line can be chosen, including the four that do not matter, so the choice never reveals the rules.
- The Ghotok can hold **four weddings a day**. *(Proposed)* With a massive pile, the limit makes each choice count and stops players from marrying everyone for the fees.
- CVs are split into a bride pile and a groom pile. *(Proposed)*
- The player may leave CVs unmatched or end the day early. *(Proposed)*

**Tone rule:** the game never celebrates force. It shows its effect on the couple, because forced marriage is a real harm outside the game (Culture schema, Salen & Zimmerman).

---

## 4. CV Data and Secret Combination Logic *(Proposed)*

There are no good or bad candidates, only good or bad combinations.

### Eight details that matter
| Detail | Works (+1) | Neutral (0) | Strain (-1) |
|:--|:--|:--|:--|
| **Nature** | Fiery + Calm, Playful + Playful | Calm + Calm, Fiery + Playful | Fiery + Fiery, Calm + Playful |
| **Work** | One demanding, one flexible | Both flexible | Both demanding |
| **Age gap** | 0-4 years | 5-8 years | 9+ years |
| **Home** | Both close-knit, or both independent | None | One of each |
| **Money** | Saver + Saver, Spender + Giver | Spender + Spender, Giver + Giver | Saver + Spender, Saver + Giver |
| **Hours** | Both early, or both late | None | One of each |
| **Free time** | Quiet + Social, Travel + Travel | Quiet + Quiet, Social + Travel | Social + Social, Quiet + Travel |
| **Children** | Same wish | One or both undecided | Opposite wishes: **-2** |

### Four details that do not matter
Hometown, education, siblings and favourite food are true but never affect the result. They make candidates feel like people, and part of the puzzle is learning what to ignore (**signal vs. noise**, Koster). Players are told on day 1 that not everything on a CV matters.

**Twist from day 9:** a Fiery + Calm couple cancels the strain of two demanding jobs.

All candidates are aged 22-38. CVs give facts ("Trial lawyer, home after ten"), never the hidden category. Each category has several phrasings, so players must read for meaning.

### Wishes: "Looking for"
Each CV ends with what that person wants in a partner. It never says everything. **Wishes count, but they aren't everything.** *(Decided)*

- **Days 1-2:** one wish each. **From day 3:** one or two.
- A wish only mentions something the player can check on the other CV, such as "Someone who is home in the evenings".
- A person may want someone who does not suit them. A fiery person can ask for "Someone who argues back". Only wishes about home and children always match their own.
- The Ghotok may ignore a wish. All wishes weigh the same. *(Proposed)*

**Scoring:** a met wish is +1 and a broken wish is -1.
- Met wishes can make up for broken ones, or lift a sound match to Perfect.
- Met wishes **never rescue** a pair whose patterns don't fit.
- Broken wishes can tip a strained pair into failure, but never end a marriage that has no other strain.

**Feedback:** the first news of a couple says which wishes were broken. After the wedding, both CVs mark each wish *Met* or *Not met*. If a marriage fails with every wish met, the player reads: "You gave them both what they asked for. You had also read both CVs." This keeps the responsibility with the Ghotok.

**The dilemma (Fullerton):** give people what they want, or what the player believes will last.

### Results
**Perfect** uses the pattern score plus all wishes. The other three use the pattern score minus any wishes broken beyond those met.

| Result | Days 1-2 | Days 3-4 | Days 5-6 | Day 7 on |
|:--|:--|:--|:--|:--|
| **Perfect** (no pattern strains) | 3+ | 4+ | 5+ | 5+ |
| **Good** | 1+ | 1+ | 2+ | 2+ |
| **Bad** | -1 to 0 | -2 to 0 | -3 to 1 | -3 to 1 |
| **Worst** | -2 or lower | -3 or lower | -4 or lower | -4 or lower |

A marriage with no pattern strains is always at least Good. Opposite wishes about children can never score better than Bad. A marriage is judged only on the details visible when it was made.

From day 7, about 2% of random pairs are Perfect, 19% Good, 60% Bad and 19% Worst. Across all days, about 57% of pairs with every wish met still fail.

---

## 5. Marriage Timeline

**Marriage clock:** marriages do not follow the workday. **One real minute is one day of marriage.** *(Decided)*

- The register shows each couple's time together, moving live.
- The clock runs at the desk and while the register is open, even though the workday stops there. *(Decided)* It pauses during the stamp and the evening. *(Proposed)*
- Ending the day early lets the unspent minutes pass for the couples, so rushing never dodges a failure. *(Proposed)*
- A separation is announced on the desk when it happens, and reputation and the fee change at once. *(Proposed)*

A marriage has five stages, one per day of marriage, so its outcome is known within five minutes. Strains surface in this order: **nature → work and hours → home and money → age and free time → children**.

- **Worst** fails at its first strain, always by its third day.
- **Bad** fails at its last strain.
- **Good** survives, but its strains appear in the news as clues.
- **Perfect** stays strong.

News lines hint at the relevant detail without stating the rule. There is no luck in the outcome: randomness only decides which CVs arrive (**input randomness**, Brathwaite & Schreiber).

---

### Signed reasons
The game quotes the player: *"You wrote: 'Their natures will hold them together.'"* It answers when that detail surfaces, or when the marriage ends.

| The reason was | Answer |
|:--|:--|
| Right | You were right. (+1 reputation) |
| Right, but the marriage failed | You were right, but it was not enough. |
| Neutral | It neither helped nor hurt. |
| A strain | It is pulling them apart. / It helped to break them. |
| Not tested in time | They did not last long enough to find out. |
| A detail that does not matter | It made no difference. |

### They come back
- Separated people return to their piles the next morning. Their CV names their former partner, the hint and *"You arranged it."* *(Decided)*
- They can be married again, even to each other. If that marriage fails too, the penalty is 1.5 times larger. *(Proposed)*
- They return once. After a second separation they never come back. *(Proposed)*
- They stay in the pile when other families withdraw, so low reputation leaves the player facing the people they failed. *(Proposed)*

### How players learn
There is no rule book or notebook. The notebook was tried and removed. *(Decided)* Players learn from candidates' wishes, evening news, the CVs and hint returned after a separation, and the marriage register.

---

## 6. Economy

| Resource | Source | Drain |
|:--|:--|:--|
| **Money** | Fee, paid when a match is made | Daily family bills |
| **Reputation** | Marriages that stay strong | Failed marriages |

**Converter:** reputation raises the fee. There are no traders.
**Decided:** both resources; failure costs reputation; a longer marriage means a smaller penalty.

### Tuned prototype values
| Item | Value |
|:--|:--|
| Starting money / reputation | 90 / 50 (reputation runs 0-100) |
| Fee | 1 + 28% of reputation |
| Weddings | Up to 4 a day |
| Bills | Rent 20, food 12, medicine 8; medicine rises 5 at each new phase |
| Marriage clock | 60 seconds = 1 day of marriage |
| Reputation gain | Good +1, Perfect +2 per day of marriage, for up to 5 days |
| Failure after 1 / 2 / 3 / 4 / 5 days of marriage | -20 / -16 / -12 / -8 / -4 reputation |
| Correct signed reason | +1 reputation |
| Failing someone a second time | Penalty × 1.5, rounded |
| Pile size | Full at 50+ reputation, shrinking to 30% at zero |
| Game over | Money below zero after bills |

**Trust:** when reputation falls, families take their CVs back. The player sees the pile itself shrink.

### Feedback loops
- **Positive:** good matches → reputation → higher fees and a full pile. Failure reverses it.
- **Negative:** at 70+ reputation, more candidates are fiery, overworked or firm about children.

### Simulated balance (500 runs per setting)
| Player | 2 matches a day | 3 a day | 4 a day |
|:--|:--|:--|:--|
| Random | 0% | 1% | 2% |
| Only follows wishes | 3% | 14% | 18% |
| Half of choices good | 32% | 64% | 82% |
| 80% of choices good | 93% | 99% | 100% |
| Always careful | 100% | 100% | 100% |

An earlier version let met wishes rescue weak pairs. A player who only followed wishes then always survived at three or more matches a day, a **dominant strategy** (Adams & Dormans), so that was removed.

Each simulated player reads only six CVs per side before a match, and spreads weddings evenly over the workday. Skilled choices also sign a correct reason when one exists; other choices sign a random line. One match a day never survives.

These are simulated players, not people. **Known issue:** skilled players build up spare money with nothing to buy (**inflation**, Adams & Dormans).

---

## 7. Progression

| Days | New on the CV | Lines per CV, without wishes | Pile |
|:--|:--|:--|:--|
| **1-2** | Nature, work, age, one wish, plus the four details that do not matter | 7 | 30 |
| **3-4** | Home, money and a possible second wish | 9 | 44 |
| **5-6** | Hours and free time | 11 | 58 |
| **7-8** | Children | 12 | 70 |
| **9-10** | The twist | 12 | 80 |

This follows Rogers' level beats: introduce, test, combine, twist. Each day lasts up to 240 seconds. The run ends after day 10 with a review of every marriage, playing out any still unresolved. *(Proposed)*

---

## 8. Character, Camera, Controls and Feel

- **Character:** the unseen Ghotok, known through their desk and register.
- **Camera:** one fixed desk view.
- **Controls:** click a CV to place it, or flip through the piles with **W/S** (brides) and **↑/↓** (grooms). **Keep on top** holds promising CVs at the top of the pile. Click a CV line to sign it as the reason, then click **Marry them** to stamp.
- **Feel (Swink):** the stamp slams down with a low thud and a small desk shake, and then the clock stops for 1.5 seconds.
- **Pile:** overlapping papers show a face, name, age and job, so players can scan before opening a CV.
- **Signifiers (Norman):** pile colours separate the sides, new CV details have a marigold mark, and the stamp turns red only when a pair is ready.
- **Marriage register:** shows every past couple and stops the workday, so players can study patterns while the marriage clock keeps running.

---

## 9. Prototype

Open `index.html` in a desktop browser.

| File | Purpose |
|:--|:--|
| `index.html`, `style.css` | Screens and appearance |
| `js/data.js` | Text and all tuning numbers |
| `js/logic.js` | Scoring, timelines and economy |
| `js/game.js`, `js/audio.js` | Day flow, input and sound |
| `tests/logic.test.js` | Rule checks: `node tests/logic.test.js` |
| `tests/simulate.js` | Balance runs: `node tests/simulate.js` |

**Not included:** saving, mobile layout, story events, endless mode, final art and music.

---

## 10. Playtest Plan

Give players no rules beyond the title screen, then ask:
1. After 6-8 matches, can they state one correct pattern?
2. After a failure, do they say "I missed that" or "that's random"?
3. Do they hesitate before stamping?
4. Did they ever make a doubtful match because they needed the fee?
5. Was 240 seconds enough to search and compare?
6. Which CV details do they believe matter, and which do they ignore?
7. Does the pile feel massive in an exciting way or a tiring one?
8. Without a rule book, do they work out how to learn from the news, returned CVs and register?
9. With wishes, does the first match feel like a decision instead of a guess?
10. When a wish conflicts with a pattern they know, do they stop and think?
11. After a failure with every wish met, do they blame the candidates or themselves?
12. Do players wait in the register to see results before marrying anyone else? Does that feel tense or like a loophole?
13. Does a failure within minutes still feel like a consequence of their choice?
14. After a failure, do they say "I thought..." or "the game..."?
15. When a separated person returns, do they try to help, avoid them, or use them for the fee?

## 11. Open Questions

1. Is a peak of 80 CVs the right size, and is the four-wedding limit right?
2. What can spare money buy?
3. Are four details that do not matter too many, or not enough?
4. Where and when is the story set, and who is the Ghotok's family?
5. Should some wishes be stronger than others, such as a "must"?
6. Should the final review name each match's result, or keep it secret for the next run?
