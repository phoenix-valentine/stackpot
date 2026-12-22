# Design interview, 22 December 2026

Claude asked 28 questions in rounds; Phoenix answered by voice. Word for word.

---

## Phoenix

Right, I like the prompt. Just few things that I want to add. First of all, I want to say that there should be not that many restrictions. So the game design document is more like a suggestion and a vision, but not a rule and like law, like book, like it's not strict, because I don't want to limit and restrict and box Claude too much, because I feel like if I give it even like less instructions, I think it does even better. And then when I give it too many instructions and too many limitations and constrictions, then I feel like it does something bad. So I just want to keep it loose. Then another thing below, I'm gonna paste the answer from ChatGPT for what fun is and how to test it, and then also the brainstorm ideas for the slot machine, just for you to be aware what was the answers. And I'm gonna go through that and also pick and choose and think about it. Then when you say juice, how the heart feels. Yeah, like the main thing for me would be, I would say, for the juice, and it's kind of like timing and sounds. So it has to be like very like ASMR, kind of like musical sounding game. The timing of all the stacking and unstacking and getting coins and spending coins has to be like very satisfying, right? That's kind of like a big part, I feel like, of the loop, of just having that satisfaction of just this almost like popping the bubble wrap. Then for part 3, build rules for ultracode run. Yes, but at the same time, don't limit it. Kind of like make sure that we don't burn through the credits, but this time we have more credits than ever because we can do a reset and then we reach the limit soon. So it's pretty good. Yeah, so like I don't want you to limit the ultra code. I want it to do like the best it possibly can, and just put all the effort into the heart of the game, so then we can expand from there. Just like put the roots, the foundation, and then everything else will just come on top. And I like the part 4 idea bank. Yes, save the plan, save the ideas that we have, everything that I described and everything that you described too. So like save that. And also I think in the original game design document there were some ideas that were saved. So also like consider them, either use them or also save them into ideas for later. Then another thing that I want you to do is I want you to interview me. I want you to grill me to make sure that nothing left unanswered. So everything, like if you have any questions, any concerns, any ideas, any suggestions, I would say voice your ideas, voice your suggestions, see if we can do anything better, if we can improve the game design document, if you have any ideas about my ideas, if you want to change something, add something, remove something, any questions that you have about anything, feel free to ask. So we just polish the game design document for the one last time, and that's the thing that we're gonna do. We're just gonna make the game design document perfect before we try to do another prototype.

## Claude

Three quick notes first:

- **Your paste didn't arrive.** I don't see the ChatGPT answers (the "what is fun" one and the slot machine one). Send them again when you can.
- **Your additions are noted:** loose document, timing and sound as the main juice, no limit on ultracode effort, and the old design ideas go into the idea bank.
- **I'm not starting any agents now.** This turn is only the interview.

Here is round 1: the big decisions that everything else hangs on. Answer "yes" to accept my pick, or tell me what you want instead.

❓ **Q1 - Improve or start over**: Does the new run improve the prototype we have (same code, same 2D engine), or start from zero, maybe in another engine or in 3D?

➡️ Improve what we have. The rules, tests and build setup work and cost a lot to make. Fruit and coins get "thickness" through drawing and shading. It gets onto Steam with a desktop wrapper, which is a normal route for browser games.

---

❓ **Q2 - What "the heart" includes**: Is the heart only the loop of the first 10 minutes: slot machine, fruit, carrying, stand, customers, coins, upgrade pads and the first cats? The new goal (house), prestige, events, juice stand and story would all wait in the idea bank.

➡️ Yes. The Golden Tree stays as a temporary ending. The run gets the loop right, and we add the goal and the rest on top later.

---

❓ **Q3 - Loose or precise**: I see one risk with a loose document. Last time, 14 agents built parts that fit together only because the shared numbers and names were exact. So: loose on *what the game is* (vision, feelings, ideas, freedom to decide), exact only where parts must fit together?

➡️ Yes. The document says "this is the vision, improve on it freely". Only a small technical part stays strict.

---

❓ **Q4 - Desktop controls**: WASD or arrow keys, plus a controller. The mouse is only for menus and for pointing at things to read about them. No click-to-move. The game still has one action: moving.

➡️ Yes.

---

❓ **Q5 - Words in the game**: The old rule was "no text, only numbers". Desktop players expect tooltips and a settings menu. Do we allow short English text there, and keep the yard itself wordless?

➡️ Yes. It also solves "what does this upgrade do": you point at a pad and read one line.

---

❓ **Q6 - The world on a wide screen**: For the heart, is the yard still one screen with no scrolling, but laid out wide for a monitor, with smaller characters and more room?

➡️ Yes. A bigger, scrolling world belongs with the farm and expansion ideas later.

---

❓ **Q7 - Phone**: Do we keep the touch joystick working, since it is already built, but design and test only for the computer?

➡️ Yes.

---

❓ **Q8 - Sounds in this run**: Timing and sound are the main juice. Agents can't hear, and ElevenLabs costs money. So in the run, do we build the "musical" system (one beat, one key, everything in time) with the code-made sounds, and swap in ElevenLabs sounds afterwards, together with you, by ear?

➡️ Yes.

---

❓ **Q9 - Art in this run**: Do we keep the current art style for the heart, and pick the new style (pixel art or other) as a separate step after you make concept art?

➡️ Yes. Redoing art now would be thrown away once the style changes.

---

❓ **Q10 - Ultracode effort**: "Don't limit it" and "don't burn credits" pull against each other. My answer: no limit on quality or effort, but the work goes in stages, with a playable game after each one. If a limit hits, nothing is left half done. Is that the right kind of rule?

➡️ Yes.

---

The next round depends on these answers. It will cover the slot machine (after your brainstorm and the ChatGPT ideas), how exactly coins and upgrades should feel, and the walk-away problem.

---

## Phoenix

I'm gonna answer for questions. So question 1, improve or start over? Great question. I kind of want to try to start over. It's great. Prototype, the best one so far. But at the same time, if we have these limits, we might as well try to maybe go beyond and just try one more time. And now we saw the new ideas that I implemented with the new game design document. And I'm thinking maybe making some quick, not ultra code prototype in 3D and just seeing how that works. Just something simple. And then, or maybe 2.5D, like something that has more thickness. Or like some fake pixel art, pixel art that looks kind of 3D. And then for the engine, maybe trying Godot or Phaser, if that makes sense to use it. I don't know. And then when we build a new prototype, we can just start from the beginning and maybe use one of the engines, or maybe if 3D prototype looks great, maybe we'll do that. All right, moving forward, what the heart includes. Yeah, so the heart, I would say the question 2. So yes, for now, just golden tree. Or maybe, you know what? Golden tree is lame. How about we try the house? How about um, oh man, I don't know. It's like just like if we try the house, yeah, we gotta like brainstorm like what makes player want to spend money on the house. But I would say whatever. Let's maybe instead of golden tree, just a house, and then maybe add some ideas that you have of how we can make it so the player can spend money on the house, and it's just construction in the progress, right? Like you just build it little by little. So we'll do that. Then question 3, loose or precise. Yeah, for the question three, yes, sort of like keep it precise where it has to be too precise and like technical. Um, but vision is also kind of like precise. It's already defined, but still, like just like a little loose. Just it's not like fully like concrete and strict. Because this is just the beginning of development. It can be changed. Anything can be changed at this point. Question 4, desktop controls. Yes, I say I like it. Then question 5, words in the game. We allow short English there. Let's see. Yeah, so tooltips and setting menu. Of course, we use English. Like we can't avoid using language anyway. We will use English for sure. Yeah, and then like some new players would guess like what the upgrade does. So it would be good to just for them to be able to read it. Question 6, the word on the white screen. Yes, for the heart, it's just one screen, there's no scrolling, and it's laid out for the monitor, for the landscape mode, and it's meant to be played that way. And then once we do it on the phone, we might switch it up and maybe do it a bit different, but for now the focus is on the computer, right? And then question 7, phone, do we keep touch joystick working? Yeah, why not? But for now we just test for the computer, right? Phone is more like secondary. Question 8, sounds in this run. Timing and sounds are the main juice. Engines can't hear, and 11 labs cost money. So in the line we built musical system. I can give you API for 11 labs and you can use it because I think I paid subscription and I have a lot of credits. If that's better. If you want to do it yourself, I think it's also fine. And question number 9, art in this run. For the art, it will be a whole new mission. I will have to sit down and look at different concepts, different styles, and I just come up with something new. Yeah, we'll pick a new style as a separate step after I make concept art. So yeah, it's like right now it's focused on the heart. All right, question 10, ultra code effort, don't limit it and don't burn credits, pull against each other. My answer, no limit on quality or effort, but work goes in stages with a playable game after each one. If limit hits, nothing is left half done. Is that kind of rule? Yes, I would say I agree. Go on stages, start building from the heart, from the root, from the foundation, and then build up like a tree. Just getting from the most fundamental core to more shallow stuff, right? And then, so I already copy pasted answers from ChatGPT, and you have some ideas, so you can implement them as well. And if you have any more questions, feel free to ask.

## Claude

Thanks. Seven of your ten answers are settled: Q3 to Q7, Q9 and Q10. Three of them opened new decisions: starting over and 3D (Q1), the house (Q2) and ElevenLabs (Q8).

I checked a few facts first. Godot is not installed on your Mac, and all your games so far are browser games.

Here is round 2.

❓ **Q11 - The order of work**: First a small look test (no ultracode), then you pick the look, then I write the new design document, then the big run. Is that the order?

➡️ Yes. The look decides the engine, and the engine decides how the document's technical part is written.

---

❓ **Q12 - What the look test compares**: A tiny scene with no economy: the tree, the player walking, fruit falling and stacking, coins, the stand. Two versions side by side:
- **A. Real 3D, low poly**, with shapes I build in code and a fixed camera looking down at an angle.
- **B. 2.5D**: flat art like now, but with thick coins and fruit, real shadows and a tilted view.

Pixel art that looks 3D would need PixelLab credits, so I'd add it only if you ask.

➡️ Yes, A and B. Low poly is a real style, it can look handmade, and I can make it without paid tools.

---

❓ **Q13 - The engine**: Stay in the browser, and use the 3D library Three.js if 3D wins. No Godot.

The reason is how I work. I can open, see and test a browser game myself. With Godot I would build half blind, and you would have to check everything in its editor. A browser game still goes onto Steam with a desktop wrapper. Phaser gives us little that we don't already have.

➡️ Yes.

---

❓ **Q14 - What "start over" means**: New visuals, new feel and a new layout from zero. But the rules (odds, prices, cats, customers) and their tests were built separate from the picture on purpose. Do we reuse them as a starting point and change what the new design needs?

➡️ Yes. It saves a big part of the run for the things you care about.

---

❓ **Q15 - The house**: My idea for why you would pay into it during the game: **the house is where your helpers live.**
- You start with a tent. The house is one big building site in the yard.
- You pay for it part by part: foundation, walls, rooms, roof. Coins flow in and you see each part appear.
- **Each finished room lets one more cat move in.** No room, no new cat. So the house gives you something every time, not only at the end.
- It replaces the little cat house. The last part (the roof and your family moving in) is the ending.

➡️ Yes. It also gives you a real choice: the next upgrade, or the next room?

---

❓ **Q16 - The slot machine**: Build this combo into the heart:
1. Wider spread: small normal spins, big jackpots.
2. Sticky Reels: vines lock a matching pair for the next spin.
3. Giant Fruit: a jackpot grows one huge fruit you carry.
4. The growing pot (or wobbly branch) that fills up and finally drops.
5. The tree's voice: each result has its own sound.

Cascading reels, the collection board and the rest go into the idea bank.

➡️ Yes.

---

❓ **Q17 - The Lever Cat**: When vines lock a pair, the cat stops and waves at you. **Only your pull spins the third reel.** If you don't come within about 10 seconds, the cat pulls it anyway, so nothing is lost. And a jackpot from a cat pull sends the giant fruit flying to land near you.

➡️ Yes. The cat does the boring spins and calls you for the exciting ones.

---

❓ **Q18 - Walking away**: Cats get sleepy when you stop playing. After about a minute with no input they yawn and nap, and they wake up when you move. The game then can't finish itself while you're away.

The other option is a limit on how many coins can pile up.

➡️ Yes to sleepy cats. It's cozy, easy to see, and fixes exactly the problem you found.

---

❓ **Q19 - ElevenLabs**: First I build the timing system with code-made sounds. Then I generate ElevenLabs sounds, and **you** listen and pick, because I can't hear. For the key: you put it in a small file on your Mac that never goes to GitHub, and you don't paste it in the chat.

➡️ Yes.

---

## Phoenix

All right, answering more questions. So question 11, the order of work. First, small look test. I don't really understand the question fully. You mean like look test, like prototypes using just Fable or Ultra Code, or something like that, or maybe some concept art. Not sure, but that's actually a good idea. I'm thinking now maybe generating some concept art first and a bunch of it and just see how it looks. I think it would be a great idea. Maybe ChatGPT or something, and then going from there, I can give it to you and you can use that to make a game. So I think it's great. I'm gonna make some concept art. That would be like one of my tasks, I guess, for today, to just make like a reboot of the game pretty much. So I'm just gonna use all the ideas, all the design document, and just give it maybe to ChatGPT and ask it to make art and see some concept arts. And then I'll give the concept art to you, and then yes, we can use Ultra Code and make some great prototype. And for now, what we could do is I would like you to maybe make a 3D prototype. We already have this 2D prototype, so you already have pretty much everything you need. So pretty much take what you have, make it 3D or like 2.5D, like add some thickness, add some volume, some weight, and just see how it looks. And I just want to see it for myself and see if that makes sense. That will be one of the steps for you while I'm making the concept art and refining the game look, and just kind of like to picture what I want to see.
Question 12. What the loop test compares? Yes, for now, so while I'm doing concept art with ChatGPT and refining the game look for the new prototype that we're gonna make using Ultra Code, you're gonna make 2 prototypes based on the prototype that we already have. One will be real 3D, low poly. The other one will be 2.5D. And I think no one really need to connect Pixel Lab for now. If you need it, I could. I mean, you have API, I'm sure, and I give you permission to use it. I think I still have some credits left. But yeah, just kind of like trying, so like 2D versus 3D versus 2.5D and seeing how all those 3 look just to pick the right orientation.
Yeah, question 15, I agree. The engine, okay, stay in the browser. I mean, if you can make a game, Godot looks like overkill for the game anyway, and the phaser doesn't give much, so whatever, no need.
I say start over means just starting over. I just want to kind of like pretty much roll the dice of trying again on Ultra Code, because I noticed this thing about Claude that every time you can use the same prompt, you can use the same game design document, and it just creates the different game. And sometimes it's better, sometimes it's not. So I just sort of want to roll the dice and see if it can generate something better than what we have, or maybe not. Maybe it will make something worse. But since we have the credits, why not? Question 15, I totally love that. So do that. So the goal is to build a house. You build it in parts. It's like, imagine it's a big house. It's a big project that you can see from the very beginning, a construction project, right? And you have foundation, and you just start building it, right? And the more you build, you create more. You can have more cats. So like instead of the cat house, you have this construction going on, and you build a house, and your goal is to finish the house. And it's very expensive, and it's very big, and it takes a while. So you just building yourself a house.
All right, question 16. So building some combo into the heart. So wider spread. Yes, let's do that. Sticky reels. Yes. Giant fruit. Questionable, because I feel like jackpot is cool that it drops a lot of things and you just walk around to pick them up. But let's try it. You know, why not? Try and see how it works. Growing pot, also a bit questionable, but we can try and see. And then trees voice, each result has its own sound. Yes, why not? Let's try. You know, different jackpots of different rarity can have different sounds. More celebration for like more rarity. And other ideas can go into idea bank. Then question 17, the lever cat. Yeah, I would say why not? You know, let's try. Let's see how it works. Only you pull. Yeah. I don't know if it's gonna be fun or not, because it might kind of like break players' brain. They will be like, why the cat stopped and waving at you, you know? But it has to be obvious, right? It has to have some like almost like emoji, big emoji, just be like, hey, come over here, you know, pull the lever, it's locked. Question 18, walking away. I agree. So like if you stop moving, if you stop playing, let's say a minute of no input, the cats, they just snap and they don't do nothing. And they don't spin, they don't collect coins, they don't collect fruit. So they kind of did all the work. So first, let's say like we stop the cat who's spinning the lever, so there's no more fruit production. Then we clear all the fruits. And then the last one will just collect all the coins, and so there's nothing to do and everybody's just sleeping. And then once you come back, that's when the cat starts spinning again, right? So these cats, they kind of like lazy. They work only when you look at them, when you play yourself. And then question 11. Oh, I mean question 19. 11 labs. First, build a time and system with code made sounds. Then you generate 11 lab sounds and you listen and pick. Yeah, I agree. Do what you gotta do. Just yeah, I think 11 labs can generate really good sounds. But yeah, make maybe code made sounds first, and then when we do more like juice polish, then we can have a few options from 11 labs, so I can pick and choose, and we can do that.

## Claude

Most of it is settled now. Here is what I'm taking from your answers:

- **Engine:** we stay in the browser.
- **House:** a big building site you see from the start. You pay for it part by part, and each room lets one more cat move in. Finishing it is the goal.
- **Slot machine:** wider spread, sticky reels and the tree's voice are in. Giant fruit and the growing pot are in as tests.
- **Lever Cat:** it calls you for a locked pair, with a big, obvious "come here" sign.
- **Sleepy cats:** after a minute with no input, the Lever Cat stops first, the haulers clear the last fruit, the cashier collects the last coins, then everyone naps. They wake when you come back.
- **Sounds:** code-made first, ElevenLabs options later for you to pick by ear.
- **You:** concept art with ChatGPT. **Me:** a 3D and a 2.5D version to compare with the 2D one.

Round 3 is the last big one.

❓ **Q20 - What I do first**: You want to give the design document to ChatGPT to make concept art. So I write the new document first, then build the look tests. The look and engine part of the document stays open until you pick.

➡️ Yes. The document is cheap to write, and you need it today.

---

❓ **Q21 - Size of the look tests**: Each version (3D and 2.5D) is a playable slice of the first 3 minutes: the tree and machine, falling fruit, stacking, the stand, customers, coins, the first pads and one cat. It is not the whole game. The current rules run underneath, so both versions play the same and only the look differs.

For 3D I need the library Three.js: one file of about 1 MB, downloaded from its official package into the project folder.

➡️ Yes to slices. They show you thickness, weight and the camera, which is all you need to choose.

---

❓ **Q22 - Rolling the dice**: The new run starts from zero and owes the old prototype nothing. But may it *look* at the old code and my notes, so it doesn't repeat mistakes we already fixed? One example is the upgrade arrow that never showed.

➡️ Yes. It is free to do everything differently, and it can still learn from the old one.

---

❓ **Q23 - The jackpot**: You like that a jackpot drops lots of fruit to run around and pick up. So we keep the big shower, and add one giant fruit in the middle of it as the prize. Also, every new slot feature (sticky reels, giant fruit, growing pot) gets an on/off switch in a test menu, so you can compare with and without.

➡️ Yes.

---

❓ **Q24 - More choice in upgrades**: Now only 3 pads are open, in a fixed order. New idea: pads come in groups. Each finished house part reveals the next group of 3 or 4 pads, and inside a group you buy in any order.

➡️ Yes. You get real choice, and the house matters even more: "what comes with the next part?"

---

❓ **Q25 - One surprise in the heart**: Your biggest complaint was "predictable". Events like the truck wait in the idea bank. But do we put one small surprise into the heart to test the idea: a special customer who shows up now and then, looks different, and buys a lot or pays double?

➡️ Yes. It is small because it uses the stand we already have.

---

❓ **Q26 - Length of the new prototype**: The house is big and expensive. For testing, should one full playthrough take about 20 minutes? The 3 hours come later, with content.

➡️ Yes. It is long enough to feel the house grow and short enough to test again and again.

---

One fact for planning: your weekly Fable limit is at 77% and resets in about 2.5 days. Writing the document is cheap. The two look tests are bigger, so I'll watch the limit and stop at 80% of the 5-hour window, as agreed.

After your answers I'll write a one-page summary of everything we agreed, for you to confirm.

May I download the Three.js library file (about 1 MB, from its official package) into the project folder when I start the 3D look test?

---

## Phoenix

All right, question number 20. What do you do first? You make the design document. So you make a new version 2 game design document. It's not for ChatGPT, it's for the game, right? So you already have really good game design document that we made before. So now you just take kind of like all the new ideas, all the new things I said, and review of the prototype, and you build a new game design document so we can make a new, even better prototype. And then of course I'll use that document to give it to ChatGPT so it can make some concept art. But you don't really make it specifically for ChatGPT. That's not the goal. You make it for the game. You make it for the prototype. And then after we're done with that, after the new game design document is done, we'll build alternative sort of prototypes for different perspectives, so 2.5D, 3D, and just see how it looks based on the game that we already have, based on the prototype we already have. So then we don't have to spend too much credits, no alter code, nothing. We just use what we have and we just make it thicker and just more kind of like real, and just see how that looks and how that feels. And if I like it, maybe we'll switch. If not, we'll just keep it 2D.
Question 21, size and look test. Yeah, each version, 3D, 2D, play both slides of the first 3 minutes. I think it's good. You can keep it 3 minutes, so you can keep like the original prototype right here, which runs maybe like 10 minutes, I think. Which is, I don't think it's that much more work to do the 10-minute prototype rather than 3-minute prototype. But 3 minutes is also good, whatever. Like, just want to see how it looks and how it feels.
Question 22. Rolling the dice. Yes, it can look at the prototype we built, at the code we have, at the nodes, but at the same time, kind of want almost make it blind, to be honest, because often I notice when I let it look at the prototype or something or nodes, it just keeps giving me the same exact thing. But I kind of like, if I keep it blind and it just makes everything from scratch, that's when it's actually making something new, something different. So I'm kind of like, I don't know. Just probably given instructions that like given freedom to not to follow the exact same path. It could follow the exact same path, but I don't want for it to be too influenced by the prototype and nodes that we have. Maybe showing the nodes, but not the code, not the prototype. I'm not sure, to be honest.
Question 23, the jackpot. Yes, let's do that. Let's do lots of fruit to run around and one big giant fruit in the middle. And then, yeah, settings for sure. I feel like that the part that I missed for now that we do testing. Add a lot of settings, like whatever settings we have, whatever we can tweak, adjust, turn on, turn off, get more or less of things, just like add a lot of settings so I can play around and but also keep it like the important settings, not just anything.
Question 24. I like it. Yes, when we upgrade the house, we get more paths, more choices to upgrade other things. Like we can move on with the game. Like we upgrade the house, and now we can upgrade the tree and cats and everything, right? So I think it's good. So the house kind of like matters more now. It unlocks more paths, more upgrades. I think it's great.
Question 25. Yes, let's do that. One surprise at the heart just to test how it looks, how it feels. Special customer, why not? And then question 26, the length of the prototype. I would say, yeah, I mean, 20 minutes sounds actually pretty good. I mean, even though for a full game, I feel like 20 minutes is pretty good because then they can do prestige and restart and play over and over again. Another thing that I forgot to mention that I want in my game is I want it to be replayable. So we'll have to like brainstorm and find ways to make it replayable, to make it not just kind of like you play it once and you forget it. Like you buy and you play once and that's it, you know. But you just kind of like there is some sort of something that motivates you to just keep playing and keep restarting and playing again.
All right, and then you said one fact for planning, my weekly limit is at 77%. Don't think about my weekly limit and remove the limit that I said earlier, that like 80% or 5-hour window. You can go to 100% if necessary. It's just there is a promotion from Claude right now that I can use to reset anytime. So I can use up my entire Fable limit, and then it can reset, and then it can use it up again until Thursday. And so I have a lot, and then after Thursday, after it resets, I have another full Fable limit. So I have a lot of credits. So that's why I'm thinking just really polishing and making the best freaking game design document we can ever make, and then making the best prototype we can make. Like this prototype we already have is great. It's so good, but can we make it better? Can we just like take it to the next level? That's what I want to see. Like, can we just like the heart of the game has to be so fun, has to be so perfect, has to be just like so just polished, so nice, and then everything else will just come on top, like all the sounds and animations and colors and art and everything, and more content and more surprises and everything. But for now, just like making sure while we have that opportunity to use a bunch of Claude, like once that we can reset, I just want to really ultra code the heart of the game. And also, yes, you may download the 3JS library when you start 3D look test. Yes.

## Claude

Got it all. The 80% stop rule is gone from my notes, and thanks for the Three.js approval.

Two small questions are left, then the summary.

❓ **Q27 - How blind is the new run?** You weren't sure. My suggestion: the run works in a **new, empty folder**, so it can't see the old code or the old prototype. It gets only the new design document, plus about ten short lines of lessons learned ("the arrow must show the first upgrade", "don't hide where customers appear"). Those are facts, not designs, so they won't pull it toward the same game.

➡️ Yes. You get a true fresh roll, and the old prototype stays safe in its own folder to compare.

---

❓ **Q28 - Reviewers for the document**: You want the best document we can make. Last time, the first document got much better after a few fresh agents reviewed it. Do I do that again? I write it, then three reviewers check it: one reads it as the builder, one checks fun and feel, and one tests the numbers (house prices, the new jackpots, the 20 minutes). Then I fix what they find. It is a small run, far smaller than the build.

➡️ Yes. The numbers check matters most: the house and the new slot machine change the whole economy.

---

## What we agreed

**The game**
- Stackpot, a cozy computer game for Steam. Bright, happy and safe for kids. Simple and fun beats complicated.
- Played with WASD or a controller. The mouse is for menus and tooltips. Short English text is allowed there, and the yard stays wordless.
- One wide screen, no scrolling. The phone joystick keeps working but isn't the focus.

**The heart (what the big run builds)**
- The loop: spin, fruit falls, stack, carry, sell, coins, upgrades, cats.
- **Slot machine:** small normal spins and big jackpots. Sticky reels. A jackpot gives a fruit shower plus one giant fruit. A growing pot. Every result has its own sound, and rarer means a bigger celebration.
- **Lever Cat:** it does the plain spins and calls you with a big clear sign when a pair is locked.
- **The house** replaces the Golden Tree as the goal: a big building site, paid part by part. Each room lets a new cat move in, and each finished part reveals a new group of upgrade pads. Inside a group you choose freely.
- **Sleepy cats:** after a minute without input they finish their jobs and nap.
- **One surprise:** a special customer.
- **Feel:** fruit and coins have weight. Coins flow in and out one by one. Big sales feel big. Pads fill up, shake and pop. All sounds follow one beat and one key, like music.
- **Test menu:** switches and sliders for the important things, so you can compare.
- **Length:** about 20 minutes for one playthrough.

**The document**
- Loose on the vision, exact only where parts must fit together.
- An idea bank holds everything else: prestige and replay value, events, juice stand, cooking, farm, story, art style, music, and the ideas from the old document and from ChatGPT.

**The order**
1. I write the new design document (GDD-v2).
2. You make concept art with ChatGPT. I build the 3D and 2.5D look tests from the current prototype, without ultracode.
3. You pick the look.
4. The big ultracode run builds the heart from zero, in stages, with a playable game after each stage.
5. Later, with you: ElevenLabs sounds, the art style, more content.

One note on replay value: you added it this round. It goes into the idea bank together with prestige, because it doesn't change the heart. We decide it before the full game.

---

## Phoenix

Right. Let's keep going. Question 27. Yes, I agree with what you said. So new folder, so it doesn't have access to the files we made, so it just doesn't copy and everything. And then the lessons that we learned, just add them. So yeah, new game design document, I will read it, I will adjust it. And yeah, we'll try a true fresh row and we just see how it looks. And question 28, reviewers for the document. Yes, I think it's great. I think do what you do. Review the document from different angles, and like imagine if you like actual video game development studio and you have a bunch of people, different people working there, and you can just review it and just make sure it's really good. It's really like perfect. So maybe I even run an ultra code to make the game design document, because I think this is like, even before making the heart, it is the heart. Like that document, we just put in the game on paper, and I think this is important. So maybe I'll run ultra code, and you can run a bunch of agents and review it from different angles and just make sure that the game design document is good. And of course, for the new game design document, you already built the prototype. You already built the game. Like that prototype is pretty much a full game already. So it's already a great job. So you can use that to describe the vision of the game in the game design document. You can make a new game design document based on the game you already made. So that's another thing, but improved version.
