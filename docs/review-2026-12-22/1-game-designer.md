# 3

VERDICT: From the rules side this is a strong brief: the loop, the house and the cozy rules fit together, and almost every complaint in 1.4 has a real mechanic behind it. The gaps are where the new features meet each other, and a team that sees only this document would have to guess there. The single most important problem is paying: 2.7, 2.9 and 3.2 say coins flow "one by one", but the last house part costs 9,000 coins, which is about five minutes of standing still at the fastest rate the document allows, and the pour-in rules do not say what happens after a pop, what "can be paid" means, or what a cat pad does without a free room. Second: the last third of the playthrough reveals nothing new (the Roof and Home are 46% of all prices and bring no pads), which brings back the "everything is bought, the game plays itself" complaint before the ending. Third: the first three minutes now carry about twenty new things, and one player in eight gets a jackpot with Giant Fruit on spin 2.

## 1. [critical] 2.7, 2.9, 2.10 (Cashier Cat), 3.2
PROBLEM: Coin flows are described as "one by one" and "countable", but the numbers cannot work. All prices together are 30,458 coins; the last house part is 9,000. The fastest flow in 3.3 is one coin per quarter tick (about 30 coins a second): 9,000 coins = 5 minutes standing on the house pad, a 1,800 pad = 1 minute. Late income is also about 35 to 45 coins a second, more than the fastest flow, so the tray could never be emptied coin by coin. Collecting has a time limit (2.5 s for a full tray) but paying has none ("big prices take a little longer"). A team will either build a 5-minute payment or silently invent its own rule.
FIX: Add to 2.7: "**Big amounts.** One flying coin can stand for many: a coin, a stack, a sack. A flow never shows more than about 30 flying coins. The rules move the amount in equal steps on the beat; the flying coins are the picture of it." In 2.9 replace "Big prices take a little longer and build more tension" with "Paying a price you can cover takes about 1 second for the first pads and never more than about 4 seconds, also for the last house part." In 3.2 add after the list: "When amounts are big, one coin on screen stands for a stack or a sack." In 2.7 change "climbs coin by coin" to "climbs with every coin that arrives". In 2.10 Cashier Cat add: "The coins still fly from the tray to you in a stream, wherever you are, so you keep seeing and hearing your money arrive." (otherwise the coin pleasure of 2.7 disappears for the second half of the game).

## 2. [critical] 2.8, 2.9, 2.13, 5.5
PROBLEM: Pour-in payment has four holes. (1) After a pop the next thing appears on the same pad at once (next house part, next level, next hauler). If the player is still standing there, the rest of their coins flows into it. Worst case: you finish the Foundation (60), four new pads pop up, and the 200 coins you wanted for them are already inside the Ground floor. (2) "Once it can be paid" (guide marker, 2.13) and "the cheapest thing it can pay for" (bot, 5.5) have no meaning any more, because with part payment everything can always be paid a little. The old arrow bug in 5.4 will come back in a new form. (3) Nothing says what a cat pad does when no room is free. After the first hauler, the pad shows hauler 2 for 200 coins with no room: does it take coins? If yes, coins are locked into something that cannot pop. (4) The marker never points at the house pad, although the Foundation is the only way to get group B.
FIX: Add to 2.9 after "Paying a pad": "**Paying rules.** (a) After a pop, a pad takes no more coins until you step off and on again. The house pad too. (b) 'You can pay' always means: your balance covers the rest of the price. The guide marker and the bot use this meaning. (c) A cat pad with no free room is closed: it shows a small house sign, takes no coins, and its sign says 'Needs a room: build the next house part'. It opens with a little pop when a room is free. (d) Coins in a pad stay there. There is no refund." In 2.13 change the marker order to end with "...then the first pad once you can pay it, and once the house pad, the first time you can pay the Foundation." In 5.5 add: "The bot skips closed cat pads. The careless bot also pays in parts, to test that nothing gets stuck."

## 3. [major] 2.8 (house table), 2.9 (groups), 2.16
PROBLEM: The end of the game is empty. Roof (5,000) gives only a room and no pads; Home (9,000) gives nothing but the ending. Together they are 14,000 of 30,458 coins (46%). By the document's own table the Roof comes at 16:30 and the house at about 20:00: three and a half minutes with one thing to buy (the last kitten), and nothing new revealed since group F at about 13:30. That breaks the row "longest wait for the next purchase: at most 90 seconds" in the same table, and it is the complaint Phoenix hated most ("every upgrade is bought, you just stand there"), moved to before the ending. Also: Signboard in group B is not felt, because early on customers always wait for fruit, so faster customers change nothing (principle 4).
FIX: Make it one clean rule: every house part except the last gives one room and one group of 3 pads. 21 pads = 7 groups of 3. A (first coins): Bigger Basket 1, Oiled Reels 1, New Fruits 1. B (Foundation): Hauler Cat, Bushier Tree 1, Speedy Boots. C (Ground floor): Lever Cat, New Fruits 2, Bigger Basket 2. D (Windows and porch): Cashier Cat, Signboard, Bigger Stand 1. E (Upper floor): Cat Backpacks, Oiled Reels 2, New Fruits 3. F (Upper walls): Bushier Tree 2, Lucky Clover, Bigger Stand 2. G (Roof): New Fruits 4, Second Counter, Oiled Reels 3. Keep the same 21 prices as one ladder: A 15/18/25, B 50/60/80, C 90/150/160, D 180/200/320, E 350/400/450, F 700/800/900, G 1,300/1,500/1,800 (bot tunes). In the house table, Roof gives "room 6 · pad group G". In 2.16 change the last row to "at most 90 seconds, except the last house part, which is meant to be poured into bit by bit while you buy the last pads". Smallest version if the regroup is too much: only move New Fruits 4 from F to the Roof.

## 4. [major] 2.3, 2.12, 2.13
PROBLEM: Too many new things in the first three minutes for a game whose first principle is "simple". I count about 20 (list in the report); the first prototype had about 12. The slot machine alone shows five new things in the first twelve spins. With the numbers as written: spin 1 is a scripted pair, 35% of pairs lock, so 35% of new players see vines on their second spin, and 12.5% get a jackpot with a Giant Fruit on spin 2, before their first sale (checked with a small script). Spin 1 also drops 7 fruit for a basket of 6. And the special customer may arrive at 2:00, in the same minute as the first kitten. This fights "start small" (1.3) and the "so easy a child can play" quality Phoenix praised.
FIX: Add to 2.13: "**New things come one at a time.** Until the first jackpot the tree shows only plain spins, pairs and the dramatic third reel; the pot hangs in the tree and fills. No jackpot before spin 5. The first jackpot (by spin 12 at the latest) brings the first Giant Fruit. Vines can lock only after the first jackpot. The special customer comes only after the first kitten is hired." In 2.12 replace "never in the first two minutes" with "never before the first kitten is hired". In 2.3 make the scripted first pair small: "spin 1 is a pair and pays 5 (two, two and one) so it fits the first basket", or simply let the team keep 7 and accept one fruit left on the ground.

## 5. [major] 2.3 (ground limit, the pot), 2.9 (Bushier Tree), 5.3 (Speed)
PROBLEM: The pot, a jackpot and the ground limit do not fit. At the start the limit is 40, but a jackpot (18) plus a full pot (30 to 33) is about 50 fruit from one spin, so the limit is broken even from an empty yard. At q = 3 one spin can drop 150 fruit onto a ground that may already hold 100. 2.3 says nothing is deleted, 5.3 says fruit on the ground is capped: a builder cannot follow both. Second, the pot's own show almost never happens. With "full at 30", only 16% of pot tips are the pot tipping by itself at the start (once per about 100 spins), and about 2% after Lucky Clover; nearly always a jackpot empties it first (average 11 fruit in it). So "it wobbles and tips over by itself" is close to dead code, and the pot is only a jackpot bonus. Third, the document does not say which fruit goes into the pot.
FIX: In 2.3 replace the ground-limit line with: "The ground limit is checked only at the lever pull: the tree does not start a spin while more fruit than the limit lies on the ground. A payout always falls in full, so after a jackpot there can be more than the limit for a while. The speed caps of 5.3 are sized for the worst case (limit + jackpot + pot). The Giant Fruit does not count." In the pot text change "(start: 30 × q)" to "(start: 12 × q)" and add "The bonus fruit is a copy of one of that spin's symbols; fruit in the pot is real fruit and keeps its kind." With 12 the pot tips by itself about every 24 spins at the start (44% of all tips), and jackpot plus pot is at most 32 at the start, inside the limit of 40.

## 6. [major] 2.3 (4. Giant Fruit), 2.6, 2.10
PROBLEM: The Giant Fruit has open cases that change the rules engine. "If another jackpot comes before you fetch it, the waiting giant grows": by how much, and what if the two jackpots are different fruit (an apple giant is worth 12 coins, a durian giant 600)? What if the second jackpot comes while the giant is already on the player's head: a second giant, or one? Does it count toward the ground limit? At the stand: does it need room in the boxes or a customer (2.6 calls it a sale), and what if the stand is full? Each team member would answer differently, and the "nothing lost or doubled" check needs one answer.
FIX: Add to 2.3 point 4: "**Giant rules.** There is never more than one giant: a new jackpot makes it grow, on the ground or on your head. It holds a coin value: every jackpot adds 12 × q times the coin value of that jackpot's fruit, and it looks like the most valuable fruit in it. It waits forever, does not count toward the ground limit, and kittens walk around it. It needs no room in the stand and no customer: when you reach the delivery zone it sells at once, also at a full stand, and its coins land on the tray."

## 7. [major] 2.10 (Lever Cat calls you), 2.3 (sticky reels), 2.11
PROBLEM: The call can turn into a leash, and it is the only thing that keeps the slot machine exciting once the cat spins (three quarters of the game). Vines lock on 8.6% of spins at the start and about 14% after Lucky Clover. With cat spins of 4.0 s going down to 2.4 s that is a call every 45 seconds at first and every 16 seconds at the end. Each call the player ignores stops the tree for 10 seconds; each call the player answers drags them back to the tree. And answering gives nothing: the same 30% chance the cat would have had. Phoenix already doubted this feature ("it might break the player's brain"). Also missing: what happens to a locked pair when the tree is paused by the ground limit, or when the kittens fall asleep in the middle of a call.
FIX: Add to the call paragraph: "The cat calls at most about once every 45 seconds, and only when the tree is ready to spin; other locked pairs it pulls itself. Your own pull on a locked pair hits more often (start: 45% instead of 30%), so coming is a treat and not a chore. A locked pair never runs out: it waits through a paused tree and through a nap, and the call starts fresh afterwards." Add both numbers (45 s, 45%) to the test menu sliders in 4.5.

## 8. [major PHOENIX] 2.10 (Lever Cat lazy pulls), 2.11, 3.3
PROBLEM: Two rules fight each other. 2.10 rewards standing on the spin spot: the cat's pulls are 1.5 times slower, the player's are full speed, so the best place to be is parked on the spot (in the first prototype the bot did exactly that; its notes say the player's own pull was worth +50% harvest). 2.11 puts the kittens to sleep after a minute without input, and a parked player gives no input. So the best play becomes: stand still and tap a key once a minute. 2.11 also never says what "input" is (keys, stick, mouse movement, standing on a pad?). If standing on the spin spot counted as playing, walking away from the keyboard on the spot would bring the old problem back. Small side effect: 1.5 times a spin of 5 or 3 beats is 7.5 or 4.5 beats, which breaks "a spin is a whole number of beats" in 3.3.
FIX: Add to 2.11: "Playing means any key, stick, button or mouse movement. Standing still is not playing, also on the spin spot or on a pad. The player's own lever pulls keep working while the kittens sleep." Decision for Phoenix: (A, my pick) cut the lazy pull. The Lever Cat pulls at normal speed; what makes your own pull better is the call with its better chance (issue above) and the full drama. One rule less, no reason to park, spins stay on the beat. (B) keep the lazy pull and accept that parking on the spot is the strongest way to play; then at least change 1.5 to a factor that keeps whole beats (for example: the cat's spin is always 2 beats longer).

## 9. [major] 1.4 (Progression), 2.5, 2.6, 2.9, 2.16, 5.8 check 6
PROBLEM: The complaint "progression is not wild enough" has no mechanic behind it. The targets in 2.16 (coins per minute 40 times, activity 3 times) are what the first prototype already measured (40 times and 3.8 times, NOTES.md), and that was the version Phoenix called "not crazy enough". The end-game sizes are also the same as before: basket 24, four haulers with 10, stand 100, two counters, tree size 3. My estimate: late in the game the kittens and the player can carry about 7 fruit a second, while the new tree grows 9 to 13. So the richer slot machine mostly turns into a paused tree with a drooping lever, not into a busier yard.
FIX: In 2.16 and 5.8 change the targets to "coins per minute at least a hundred times, the yard at least five times as busy (the first prototype reached forty and four)". Give the visible steps a bigger jump, as starting values for the bot: Bigger Basket 6 → 14 → 36; Cat Backpacks 4 → 14; Bigger Stand storage 15 → 50 → 150 and basket 4 → 8 → 14; Bushier Tree q 1 → 2 → 4 with ground limits 40 → 80 → 150. Add one line to 2.16: "Late in the game the tree should rarely stand paused: if it does, the yard needs more carrying, not less fruit." No new pads are needed.

## 10. [minor] 2.12, 2.6
PROBLEM: The special customer is not defined for the most common case. Early in the game the stand is nearly always empty or holds 1 to 3 fruit. If the special customer takes what is there and leaves, the surprise is two apples at double price. "If the stand is empty they wait" does not say what happens with a half-empty stand, whether they stand in the normal queue (which may be full with four people), or whether they block the counter. The same question is open for normal customers with less than a full basket. As written, the one surprise of the heart can easily feel like nothing, and then the test of "what do surprises do" gives a wrong answer.
FIX: Replace the middle of 2.12 with: "They do not queue: they park at their own spot beside the counter. They stay until their three baskets are full; fruit that comes in goes to them first. Then they pay double in one big burst and leave. There is no timer. None arrives while the kittens sleep." Add to 2.6: "A normal customer leaves with what is there, at least one fruit." This makes the special customer a small job ("quick, bring fruit") without any clock.

## 11. [minor] 2.9 (text under the group table), 2.16
PROBLEM: Three small things about rooms that a builder will read wrongly. (1) "Which kitten moves into which room is your choice" sounds like a screen where you place kittens into rooms. What is meant is the order of hiring. (2) Hauler Cat is listed only in group B but can be bought four times; the rule for pads with levels ("shows its next level when that level's group has appeared") gives no answer for haulers 2 to 4. (3) In 2.16 "Second kitten by 6:30" stands above "Ground floor about 4:30", but the second kitten needs the Ground floor's room.
FIX: Replace the sentence with: "Six rooms, six kittens: one new kitten for each house part. All rooms are the same. Which kitten you hire next is your choice." Add: "The Hauler Cat pad stays after each hire and shows the next hauler's price at once; it is closed until a room is free." In 2.16 put the Ground floor row above the second kitten row.

## 12. [minor] 2.3 (points 2 and 3), 2.9 (Lucky Clover), 2.14, 4.5
PROBLEM: Small holes in the slot machine and the ending. (1) The dramatic third reel needs the first two reels to match, but the document does not say on which reels a pair sits. If the team puts every pair on reels 1 and 2, the drum roll plays on 30% of all spins and hits one time in ten: tiring. If the odd fruit is on a random reel, it plays on about 20% of spins and hits about one time in four: good. (2) A locked pair may be on reels 1 and 3; "only the third reel spins" is then wrong. (3) Lucky Clover is the only pad without numbers. (4) The ending throws "one enormous jackpot" and "coins fountain from the stand": real fruit and coins, or only a picture? The nothing-lost check needs to know. (5) Most playthroughs will never show an epic or legendary jackpot (legendary is about 3 jackpots in 100, and only late), so Phoenix cannot judge the five fanfare levels by playing.
FIX: (1) Add to point 2: "A pair puts its odd fruit on a random reel. So the first two reels match in one pair out of three, and when they match, the third hits about one time in four. Keep this ratio when the odds change." (2) In point 3 write "only the free reel spins". (3) Lucky Clover starting values: pairs 27% → 34%, jackpots 3% → 6%, vines lock 35% → 50%, locked hit 30% → 40%. (4) In 2.14: "The ending jackpot is a real jackpot of the rarest unlocked fruit and ignores the ground limit. The coin fountain is only a picture and adds no coins." (5) Add to the buttons in 4.5: "next spin is: pair with vines / jackpot (choose the rarity); fill the pot; call the special customer".

STRENGTHS:
- 2.3 'The result is rolled first; the reels only act it out', with the three scripted moments. This is the right base for a slot machine with a growing fruit list, and it makes the drama, the sticky reels and the tests simple. Keep it word for word.
- The house as the goal (2.8): each part gives a room and a pad group. This answers Phoenix's own worry ('why pay into the house during the game') with one rule, and 'one new kitten per house part' is a clean gate. Six rooms and six kittens match exactly.
- Pour-in payment with a filling bar and a pop (2.9). It answers 'I could not see the progress of an upgrade' and gives the house its small visits ('run over with 40 coins').
- Sleepy cats (2.11): the wind-down order (lever first, then haulers, then cashier) is cozy, easy to read, and fixes exactly the walk-away problem. Customers selling out the stand while the yard sleeps is a nice touch.
- The cozy rules and 'read every bottleneck from the yard' (2.15). Four pictures, four meanings. This keeps the game wordless and should not be touched.
- 'Things happen one at a time, in rhythm' and the one beat, one key system (3.2 to 3.4). It is the main juice and it is described as a feeling plus one exact grid, which is the right amount of rule.
- Every risky new feature is marked TRY with a switch, and the test menu lists them (4.5). This matches how Phoenix decided them in the interview ('questionable, but let's try').
- The sticky reels idea itself: one whole spin with something exact to hope for is the best single answer to 'not slot machine enough'.
- The Giant Fruit as a job only the player can do: late in the game it is the one income that does not need carrying room, so the player stays useful.
- Part 6 and Part 7: every wish has a place, and 'nothing from Part 6 is built' is said clearly. The document stays short and in plain English; none of my fixes needs more than a few lines.

REPORT:
ASSUMPTIONS I MADE
- Hauler walking speed is not in GDD-v2 ("slower than the player"); for estimates I used the first prototype's numbers (3.5 s per walk, 2.8 s with backpacks).
- Lucky Clover has no numbers in GDD-v2; for late-game estimates I used pairs 34%, jackpots 6%, lock 50%, hit 40%.
- Throwaway scripts (slot machine odds only, not a game simulation): /private/tmp/claude-501/s/337030842089/scratchpad/review/lead-designer/slot.js and /private/tmp/claude-501/s/337030842089/scratchpad/review/lead-designer/slot2.js. Throughput figures below are hand estimates, not measured.

1. SLOT MACHINE NUMBERS (script, 2 million spins each)
| | Start, q=1 | End, q=3, Clover (my guess) |
|---|---|---|
| Fruit per spin, with pot and vines | 6.0 (4.5 without pot and vines) | 21.1 |
| Giant Fruit, as fruit per spin | 0.64 | 3.9 |
| Jackpots, share of spins | 5.3% | 10.9% |
| Vines lock, share of spins | 8.6% | 14.5% |
| When reels 1 and 2 match, the third hits | 27% | 37% |
| Pot tips by itself (share of all pot tips), full at 30 | 16% | 2% |
| Average fruit in the pot at a jackpot | 11.5 | 22.5 |
| Biggest drop from one spin | 50 (ground limit 40) | 150 (ground limit 100) |

Pot size variants (share of tips that are the pot's own; spins between own tips at the start): 30q: 16%, 98 spins · 20q: 28%, 48 · 15q: 37%, 32 · 12q: 44%, 24.

First spins as written (spin 1 = pair, 35% lock, 30% hit): vines on spin 2 for 35% of players; jackpot on spin 2 for 12.5%; the scripted jackpot at spin 12 is needed in 50% of games.

2. PRICES
House 19,110 + pads 9,548 + haulers 2 to 4 1,800 = 30,458 coins. Roof + Home = 14,000 (46%). For comparison the first prototype cost 6,138 in total and ended at about 11 minutes.

3. THROUGHPUT ESTIMATE (fruit per second)
| | Start | End |
|---|---|---|
| Tree can grow | 1.9 (6.0 per 3.2 s spin) | 8.8 by the cat (2.4 s), 13 by the player (1.6 s) |
| Can be carried | about 0.7 (6 per trip) | about 7 (4 haulers with 10, player with 24) |
| Can be sold | 1.4 (4 per 2.8 s) | 11 (two counters, 10 per 1.8 s) |
| Average coin value of a fruit | 1 | 4.7 |
| Coins per minute | about 35 to 40 | about 2,000 plus giants, so 2,300 to 2,500 |
Growth is about 60 times, and carrying is the late bottleneck: the tree would stand paused a good part of the time. At that income the last house part (9,000) alone is about 3.5 to 4 minutes.

4. LEVER CAT CALL FREQUENCY
Cat spin 4.0 s (Oiled Reels 1, lazy pull) and 8.6% locks: a call about every 45 s. Cat spin 2.4 s and 14.5% locks: about every 16 s. Each ignored call stops the tree for up to 10 s.

5. THE FIRST THREE MINUTES: NEW THINGS A PLAYER MEETS (as written)
1 moving · 2 the spin spot pulls the lever · 3 three different or a pair, a pair pays more · 4 the dramatic third reel · 5 the pot filling · 6 vines locking reels (35% chance on spin 2) · 7 walk over fruit to stack · 8 basket limit and the ring · 9 the delivery zone and the boxes · 10 customers, baskets, queue · 11 the coin tray and collecting · 12 four pads appear at once (three plus the house pad) · 13 pouring coins in, also in parts · 14 the house: part, room, new pads · 15 Plum joins at spin 8 (discovery pop) · 16 the jackpot shower · 17 the Giant Fruit · 18 the pot tipping over · 19 uncommon fruit and rarity glow · 20 Foundation and four more pads · 21 the first kitten and "needs a room" · 22 the special customer (possible from 2:00).
With the order proposed in the issue list, 6 and 22 move out of the first three minutes and 16 to 18 arrive together as one event, after the basics.

6. DOES EVERY COMPLAINT IN 1.4 HAVE A MECHANIC?
| Complaint | Mechanic | Verdict |
|---|---|---|
| Anticipation weak | wider spread, dramatic reel, vines, pot (2.3) | Yes. Needs the pair placement rule and, after the Lever Cat, a call that is worth answering |
| Agency weak | pad groups, pad or house, which kitten next | Partly. Real choices are "pad or house part" and "which kitten"; order inside a group matters little because everything gets bought. Good enough for the heart |
| Curiosity weak | house reveals groups; special customer | Partly. Nothing is revealed after group F (about 13:30), and the special customer is undefined for an almost empty stand |
| Progression not wild | "bigger contrast" | No. Same targets and same end sizes as the first prototype |
| Coins weightless | 2.7 | Yes, once flows have a time limit and the Cashier Cat keeps the coins visible |
| Paying progress invisible | bar, tremble, pop (2.9) | Yes |
| Golden Tree a weak goal | the house (2.8) | Yes |
| Walking away finishes the game | sleepy cats (2.11) | Yes, once "input" is defined |
| Looked like a phone game | Part 4 | Yes |
| Nothing to do when all is bought | known gap after the ending (2.14) | The same feeling now also appears before the ending (Roof and Home) |

7. EDGE CASES I WALKED THROUGH AND FOUND FINE AS WRITTEN
- Ending with pads still unbought: fine, "keep playing" covers it. Ending with no kittens: fine.
- Giant Fruit never fetched: it waits, nothing is lost.
- Player and Lever Cat both at the lever: the player's presence decides, clear.
- Kittens: six rooms and six kittens match; the first room can only take a hauler, real choice starts with room 2.
- First jackpot "by 1:15" with "by spin 12": believable; the first prototype's bot reached its spin-12 jackpot at 0:52.
- A failed locked spin pays a pair and the vines fall off: no endless chain.

8. THINGS I WOULD NOT ADD OR CHANGE
Plum at spin 8 and Lemon at spin 20 (cheap early discoveries); the Giant Fruit flying to the player on a cat jackpot (a nice picture, one line of rule); coins flying straight to the player as a TRY (Phoenix asked for it).
