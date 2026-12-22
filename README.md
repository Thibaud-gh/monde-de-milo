# Le monde de Milo

A picture-book café for a six-year-old beginning French. The child explores **chapters**, each containing a listening game and, depending on the chapter, a speaking game played with an adult and an illustrated story. The three café chapters and the garden's first three chapters are playable, as are the listening and speaking games of the garden's fourth, with prepared voices for Milo, a narrator and the mouse.

React + TypeScript + Vite, packaged for iPad with Capacitor. The English parent dashboard runs in the same project at `#/parent`; the child app never displays accuracy scores. Supabase optionally connects the iPad and web dashboard. Without configuration, each device has its own local records, with no fake sample progress.

## Project links

- Source: <https://github.com/Thibaud-gh/monde-de-milo>
- Web app: <https://thibaud-gh.github.io/monde-de-milo/>
- Parent dashboard: <https://thibaud-gh.github.io/monde-de-milo/#/parent>

GitHub Actions builds and deploys `main` automatically. Cloud sharing is configured for this project. Without configuration in a fresh checkout, each device saves its own local records.

## The chapters

| Chapter | Language | Listening game | Speaking game | Story |
|---|---|---|---|---|
| 1 · Bonjour, Milo ! | Four foods; *montre-moi* / *donne-moi* | Le panier de Milo | — | Milo cherche sa pomme |
| 2 · Le goûter de Milo | *J’ai…* / *Je voudrais…*; milk and cheese | Le goûter de Milo | Le petit café (live, with the parent dashboard) | Le goûter de Milo |
| 3 · À table avec Milo | *J’ai faim / J’ai soif*, *Je mange / Je bois*, *Tu veux… ?* | Le service du café | À toi de servir ! (live, with the parent’s dashboard) | Pas mon fromage ! |

The home screen has two places, each with its own scene and chapters, side by side: she slides from one to the other, or taps a place's name. The three chapters above are **the café**. **The garden** is the second theme, about moving and the body. Its four chapters are all playable, each with its listening game, its game with the parent and its story (a chapter that is not built yet is shown grey, marked *Bientôt*, and cannot be opened):

| Garden chapter | Language | Game with the parent |
|---|---|---|
| 1 · Bouge avec Milo ! | *Saute, danse, tourne, cours, dors*; *Milo saute*, *Je saute* | *Que fait Milo ?* (live): Milo moves, the narrator asks, she answers *Milo danse.* Story: *La pomme est trop haute !* |
| 2 · De la tête aux pieds | *Ma tête, ma main, mon pied, mon nez, mon ventre*; *Où est mon nez ?*, *C’est mon nez !* | Listening: *Où est mon nez ?* Speaking: *Où est la coccinelle ?* (live): a ladybird lands on Milo, she says *Sur le pied !* Story: *Sur mon nez !* |
| 3 · Touche ton nez ! | The moves and the body together: *Touche ton nez !*, *Lève les bras !*, *Ouvre les yeux !*, *Tire la langue !*, *Je touche mon nez !*, *Jacques a dit : …* | Listening: *Écoute bien !*, Milo and the mouse giving each other orders. Speaking: *Jacques a dit* (live): she is Jacques, Milo and the mouse obey, the iPad stood up. Story: *Hic !* |
| 4 · Le pique-nique | Nothing new: the café's foods with the garden's body and orders. *J’ai une pomme sur la tête !*, *Lève le pain !*, *Je mange le fromage !* | Listening: *Sur la tête !* Speaking: *Le pique-nique* (live): she feeds Milo and the mouse, *Tu veux du pain ?*, *Sur la tête !*, *Milo mange.* Story: *Où est le fromage ?* |

Numbers are left for a later theme.

**Listening games** need only a touch response. Each has three stages on one card: Stages 1 and 2 are one-time introductions, and Stage 3 can be replayed. A stage left before its end starts again from its first turn; it resumes only if the app stopped in the middle of it. Each completed stage earns one star; a star shows participation, not mastery. At the end of Stage 1 or 2, *Étape suivante* opens the next stage directly, without going back to the chapter screen. The ↻ button on a chapter screen restarts that chapter’s listening game from Stage 1 after a confirmation.

Every listening game opens Stages 1 and 2 with their new words as example cards, one at a time: the picture shows what the line means, Milo says it, she can hear it again and goes on. Each phrase has one card, with a food of its own, rather than a card for every food. Stage 3 brings nothing new and keeps an *Exemples* button that goes through Stages 1 and 2's cards again; the game waits underneath and says its line again afterwards. The café's cards are in `src/content/cafeExamples.ts` and only use lines Milo already says.

- **Chapter 1:** Stage 1 only shows (tap), Stage 2 only gives (drag to Milo), Stage 3 mixes both, so the noun alone never gives the answer. Stage 1's cards name the four foods, then show *Montre-moi la pomme !* (a finger keeps pointing at the apple, in a loop); Stage 2's card shows *Donne-moi la banane !* (the finger slides it into Milo's paw, again and again).
- **Chapter 2:** Milo says what he has and what he would like. The child taps what Milo has under the cloth and drags him what he asks for. Both foods of a pair appear in both roles and both sentence orders. Stage 2 introduces milk and cheese with the three request forms; Stage 3 uses all six foods. Stage 1's cards: *J’ai du pain.* (Milo with the bread in his paw) and *Je voudrais de l’eau.* (Milo with the water in a thought bubble). Stage 2's cards name milk and cheese.
- **Chapter 3:** Stage 1 (*Faim ou soif ?*) gives Milo food or a drink to match what he says. Stage 2 (*Que fait Milo ?*) picks the picture that matches, the pictures alone on the screen as in the garden's games. Stage 3 (*Le dernier service*) combines a picture with a show, give or *Je voudrais* request. The cards show the level's own pictures: hungry and thirsty Milo (something to eat or drink then comes up to him from her side), then eating and drinking.
- **Garden chapter 2 (*Où est mon nez ?*):** the same game with the body. Milo or the mouse asks *Où est mon nez ?* and she touches the card where their nose is lit: every card shows the same one, pale, with one part in its colours inside a yellow ring. Stage 1 (*ma tête, ma main, mon pied*, three parts far from each other) has two cards and opens with its parts named as examples (*C’est ma tête !*); Stage 2 adds *mon nez* and *mon ventre*, on four cards; Stage 3 mixes all five, brings nothing new, and keeps the *Exemples* button. Found: *Oui ! C’est mon nez !* They say *mon* and *ma* because they talk about their own body. Both garden games are one screen (`src/components/CardListening.tsx`): a chapter gives it its levels, clips and pictures.
- **Garden chapter 3 (*Écoute bien !*):** the same game, with orders (`src/content/touch.ts`, `src/components/TouchListening.tsx`). Milo and the mouse take turns telling the other what to do, Milo first: Milo says *Touche ton nez !* and the four cards show the mouse doing four gestures, then the mouse gives Milo an order and the cards show him. She touches the card of the order; the cards then make way for the one told, big, who really does it and says what they do (*Je touche mon nez !*, *J’ouvre les yeux !*). A wrong card brings *On essaie encore !* and the order again. Every order is an action with a body part. Stage 1 (*Touche ton nez !*) has ten: the four touches (head, nose, belly, foot) and up and down for the arms, the head and the hand; the card doing the opposite is always among the four, so only *lève* or *baisse* tells them apart (an arrow beside the figure says which way, and each loop starts from the other position). Stage 2 (*Tire la langue !*) has the five of the face: open and close the eyes, open and close the mouth, put out the tongue (the opposite card again for *ouvre* and *ferme*); the other cards can be stage 1's. Stage 3 (*Tout le monde bouge !*) mixes all fifteen, ten different orders, with nothing new. Stages 1 and 2 open with their gestures as examples, each heard as the order and then the answer (*Ouvre les yeux !* … *J’ouvre les yeux !*); stage 3 keeps the *Exemples* button. The payoff follows `touchPayoffTimes` in `TouchListening.tsx` (the answer 0.8 s after the pick, the next turn 1.4 s after it ends).
- **Garden chapter 4 (*Sur la tête !*):** the same game, with nothing new: the café's foods meet the garden's body and orders (`src/content/picnic.ts`, `src/components/PicnicListening.tsx`). Every line has two words to hear, and the four cards of a turn cross them, so neither alone gives the answer. Stage 1 (*Une pomme sur le nez !*): Milo or the mouse says *J’ai une pomme sur la tête !* and the cards show them with two foods (apple, banana, bread, cheese) on two parts (head, nose, hand, foot); found: *Oui ! Sur la tête !* Eight turns, each food and each part twice. Stage 2 (*Lève la pomme !*) is chapter 3's game with the foods: one tells the other *Touche la pomme !*, *Lève le pain !*, *Baisse le fromage !*, *Mange la banane !* or *Bois le lait !*, the cards show the one told with two verbs and two foods (*lève* always beside *baisse*; a drink beside the other drink and two foods eaten), and found, that one does it, big, and says so (*Je lève le pain !*). Ten turns, each verb twice. Stage 3 (*Le grand pique-nique*) mixes five of each. Stages 1 and 2 open with a few examples (each food on a part; each verb), not with all thirty-four pictures; stage 3 keeps the *Exemples* button. So that she sees which kind of line it is (one is about the one who speaks, the other is told to someone else), a strip above the cards shows who speaks in place of the written line (`src/components/PicnicSpeaker.tsx`): for *J’ai…* the speaker alone, both paws on their chest; for an order both of them, the speaker pointing at the other, who waits, with an arrow from the bubble to them. Milo is always on the left and the mouse on the right, nobody holds a food, and the bubble is the button that plays the line again; the speaker makes the gesture each time the line starts, and once she has found it, whoever is shown big leaves the strip, with the bubble's tail if it was theirs. The strip keeps one height, so the cards never move.
- **Garden chapter 1 (*La danse de Milo*):** Milo or the mouse says *Je saute !* and she touches the card where they do it; all the cards show the same one moving. Each stage opens with its new moves as examples. Stage 1 (marche, cours, saute) has two cards; Stage 2 adds danse and dors, and Stage 3 (*La grande danse*) adds tourne and tombe, with four cards. Stage 3 shows its examples once and keeps an *Exemples* button to see every move again. The line they say is written above the cards and touching it plays it again; the end of a stage offers the next one. They sleep lying down, fall flat on their nose, turn through four views (front, side, back, side), and walking and running are drawn from the side, with legs that bend: the walk always keeps a foot on the ground, the run leaves it between steps (`src/lib/gait.ts` works out the angles and its test writes `src/garden-gait.css`).

**Speaking games** are always played with an adult, who is the only judge of what was said. There is no microphone, recording or automatic speech assessment.

- **Le petit café (Chapter 2)** is played live across two devices. The child sees the café on the iPad; the parent opens **Parents → Live games** on the web dashboard, listens, chooses what Milo serves, and can play a sentence starter or the whole phrase. Each of the three rounds has an order (*Je voudrais…*) and a description (*J’ai…*). It needs cloud sharing, the same parent login on both devices and a connection; see [Connect Supabase](#connect-supabase-free-plan).
- **À toi de servir ! (Chapter 3)** is played live the same way, in two parts.
  - *Part 1, she is the waiter.* Three customers arrive: Milo hungry, Milo thirsty, then the mouse from the story. Each says *J’ai faim* or *J’ai soif*; the child offers something (*Tu veux du pain ?*) and the parent taps what she offered. A customer who is offered the wrong kind says *Non, merci* and she tries again; the mouse refuses everything except cheese. On *Oui, s’il te plaît* the customer eats or drinks and the leftover goes to the tray.
  - *Part 2, « On échange ! »* The game switches by itself and Milo becomes the waiter. He asks *Tu as faim ou tu as soif ?*, brings something of the right kind (*Tu veux… ?*), and once it is on her plate asks *Que fais-tu ?* She answers each question: *J’ai faim / J’ai soif*, *Oui, s’il te plaît / Non, merci*, *Je mange / Je bois*. About one offer in seven (15%) is a joke: a shoe when she is hungry, a glass of sock juice when she is thirsty. If she accepts it she tastes it, Milo says *Berk !*, it is thrown away, and it does not count as one of her three snacks.

- **Que fait Milo ? (Garden chapter 1)** is played live the same way. Milo does one of the five moves on the iPad, the narrator asks *Que fait Milo ?*, and she answers *Milo saute.* The parent taps the move she said; the move Milo is doing has a tick. If she names another move, Milo does his again and says it (*Regarde ! Je saute !*) and she tries again. The five moves, each once in an order of its own, end the game, with a star for each.

- **Où est la coccinelle ? (Garden chapter 2)** is played live the same way (`src/lib/liveLadybird.ts`, `src/components/LadybirdSpeaking.tsx`, `LadybirdControls` in `CafeControls.tsx`). In the garden of the story *Sur mon nez !*, a ladybird flies in while Milo watches the sky and lands on his head, hand, foot, nose or belly (all five a game, each once, in an order of its own); he looks around and asks *Où est la coccinelle ?* (the first time the narrator adds *À toi de parler !*). She answers *Sur le pied !* and the parent taps the part she said; where it is has a tick. Found: he looks there (or puts his paw on his head), says *Oh ! Sur mon pied !*, and the ladybird flies to the flower beside him, which keeps the ladybirds found; its five places, a crown around its heart, are drawn from the start, and five ladybirds on the flower end the game. While a found one flies to the flower, the next one already comes in: Milo sees the first off with a glance, looks up to the sky where the next appears, and it lands on him while he still looks up there; he blinks, looks away for it and asks again, about one and a half seconds after his last line. Another part: he looks there, *Mon pied ? Non.*, shakes his head, and the ladybird beats its wings where it really is; she tries again. The narrator's hints are *Sur…* and the whole answer. Milo's moves are placed on the times of his lines, kept in `lineTimes` in `src/content/ladybirdGame.ts` with the lines themselves.

- **Jacques a dit (Garden chapter 3)** is played live the same way (`src/lib/liveJacques.ts`, `src/components/JacquesSpeaking.tsx`, `JacquesControls` in `CafeControls.tsx`, the times in `src/content/jacquesGame.ts`). She stands the iPad up and is Jacques: Milo and the mouse wait side by side for her order, and she moves with them. The parent taps the order she said among twenty-six, grouped on the dashboard as *Touch* (nine: the head, nose, belly and foot of the listening game, and in this game only the arms, hand, eyes, mouth and tongue), *Up and down* (six), *The face* (open and close the eyes and the mouth, the tongue) and *Moves* (jump, dance, turn, run, sleep, walk), after choosing whether she said *Jacques a dit* first (yes is chosen again after each order). Holding an order for a moment instead of tapping it sends it the other way (said without *Jacques a dit* when the switch says it was said, and the reverse); a fill in the colour of what it will send grows on the button while it is held, and a finger that moves or scrolls sends nothing. With it, both do it and one of them, in turn, says what they do (*Je lève les bras !*, *Je dors !*). Without it, only one does it, in turn; the other points at them laughing, *Jacques n’a pas dit !*, and the one who moved goes red, hides behind their paws, says *Oups !* and shrugs. What each has raised stays up until it is lowered, so *Baisse les bras !* brings them down; a *Baisse…* with nothing up is a bow of the head, or the arms or hand pressed down; the face changes nothing that is up, and a move brings all of it down. There is no end: she plays as long as she likes. On either side of the stage, a grid of pictures plays the narrator saying the word: the twelve verbs on the left, the nine body words on the right, three to a row. The narrator's hints are *Jacques a dit…* and the whole order the parent picks.
- **Le pique-nique (Garden chapter 4)** is played live the same way (`src/lib/livePicnic.ts`, `src/components/PicnicSpeaking.tsx`, `PicnicGameArt.tsx`, `PicnicControls` in `CafeControls.tsx`, the lines in `src/content/picnicGame.ts`). Milo and the mouse are on a blanket in the garden with three things between them, two to eat and one to drink, drawn afresh. There is one round for each, the guests in turn, and three short exchanges in a round. *Offer:* the guest says *J’ai faim.* or *J’ai soif.*, she offers something (*Tu veux du pain ?*); what fits is taken (*Oui, s’il te plaît.*) and ends up on their head, nose, hand or foot, what does not stays on the blanket (*Non, merci.*) and she offers again. *Find:* the narrator asks *Où est le pain ?*, she says *Sur la tête !*; if she names another part, the guest feels it (*Ma main ? Non.*) and the bread wiggles where it is. *Tell:* the guest starts on it, the narrator asks *Que fait Milo ?* or *Que fait la souris ?*, she says *Milo mange.*, and the guest answers *Je mange le pain !* and finishes it: a star lights. She cannot be stuck: the guests' needs are drawn from what is on the blanket, so something always fits, and both needs come up in every game. The three things land on three different parts (a glass on the head or the hand only), and nothing slides on the blanket when something is eaten: its plate stays, empty. A game is three things so that it stays short, with nine things for her to say; the large *Encore !* button at the end starts another at once with the other two foods and the other drink, the other guest first, so two games show all six, and the dashboard follows by itself. The dashboard draws the three steps one over the other and shows the one being played, so no button moves from one to the next, nor from one game to the next.

**Hints come from a narrator**, a third voice who talks to the child from off-stage; her words appear in a dashed box that takes the place of the game's name in the header while she speaks, rather than in a character's bubble, and the notice shown when a sound could not play hangs under the header's right end, so the stage never moves when they come and go. *À toi de parler !* is written only at the bottom of the screen, and shows while she says it. Milo and the mouse only speak as themselves. The round yellow sound button in the header replays the question the child is answering, as it was first asked (*Où est la coccinelle ?* with Milo's mouth moving, the narrator's *Que fait Milo ?*, Milo's question in the café games, the customer's *J’ai faim.*, and in *Le pique-nique* whichever of its three questions she is at), never *À toi de parler !* or a hint said since; the notice shown when a sound could not play replays that sound. *Jacques a dit* has no question: there the button replays the last line.

**The parent's controls are the same in every speaking turn.** The dashboard says what the child is asked and shows each sentence she may answer with as a button, even when only one is expected (« J’ai du fromage. »); the parent taps it once she has said it. When the choices differ only in their end, the start she is expected to say comes first (« Je voudrais… » and then six foods). Two buttons are always there: *Starter* plays the narrator's starter (*Je voudrais…*, *J’ai…*, *Tu veux… ?*, *Oui ou non ?*, *Je…*, *Milo…*, *La souris…*) and *Whole sentence* her whole model, at once when one sentence is expected, else after the parent picks which. Both can be played at any time and again. A sentence said after a hint is saved as prompted, otherwise as independent. Nothing on the dashboard moves under the parent's finger: the sentence above the list keeps the height of the longer of its two forms, and in *Jacques a dit* the last order has its own two lines.

Observations from all the speaking games are saved as speaking notes (independent, prompted or not yet). Hearing a model first means a turn is never saved as independent.

**Stories** have prepared narration and no quiz. A story tells itself from page to page unless the reader stops it with the autoplay button; pages can also be turned by hand and heard again. In Chapter 3’s story, *Pas mon fromage !*, Milo will not share his cheese and a mouse gets it by offering him a drink. Its jokes are in the pictures, so a few lines use words outside the lessons. In the garden's first story, *La pomme est trop haute !*, the mouse cannot reach an apple by jumping or running, nor can Milo, until she climbs onto him; she shares the apple, they eat it, and then they cheer (*Youpi !*) and he dances while she turns. The narrator tells it. In the garden's second story, *Sur mon nez !*, a ladybird wakes Milo from his nap and lands on his foot, his belly, his hand and his nose, each of which he names (*Sur mon pied !*); a sneeze sends it onto his head, where he cannot see it. The mouse arrives, he asks her *Montre-moi la coccinelle !*, she shows him (*Ici ! Sur ta tête !*), takes it and puts it on a flower. In the garden's third story, *Hic !*, the mouse has the hiccups: Milo gives her the chapter's orders (*Lève les bras !*, *Touche ton nez !*, *Baisse la tête !*), she does each one saying what she does (*Je lève les bras !*) and hiccups again. Then it is her turn: *À toi, Milo ! Touche ton pied !*, then, once he is bent over on one foot, *Lève les bras !*; he wobbles and falls, she laughs, and the laugh has chased the hiccups away (*Je n’ai plus le hoquet !*). In the garden's fourth story, *Où est le fromage ?*, Milo and the mouse dance with their backs to their picnic while three ladybirds carry off the cheese, and only the child sees them. Milo suspects the mouse and searches her with two orders of chapter 3 (*Ouvre la bouche !*, *Lève les bras !*): nothing. Then the apple walks off on small legs (*La pomme marche !*); they run after it to a big flower, where the ladybirds are having their own picnic, and Milo shares his bread with everyone, who give him and the mouse some cheese. The words stories use that no game has taught are listed in [docs/story-vocabulary.md](docs/story-vocabulary.md). The stories since Chapter 2 share one player (`src/components/StoryPlayer.tsx`), which can speak several lines per page.

### Animating a story: what made it work

The first versions of the garden's story were pictures that wiggled; the ones that worked show something happening. Three things made the difference. **A character who goes somewhere really crosses the picture**, at the speed its feet push the ground back (`groundSpeed` in `src/components/GaitArt.tsx`), and changes to a standing pose the moment it arrives: legs moving on the spot while the grass slides underneath, or after the walk is over, read as broken. **One event is one page that plays once and holds its last frame**, each part starting exactly where the previous one ended (the mouse runs in, takes off from that spot, dives, lands and stays down); two looping pages for a run and a fall never joined up. Loops are kept for what is repeated by nature, such as jumping again and again or dancing. **The move itself is drawn from how it is really done and then exaggerated for a small body**: walking and running come from a model of the legs with tests on when feet touch the ground (`src/lib/gait.ts`), they are seen from the side, the mouse leaps well above her own height, and a shadow that stays on the grass and shrinks is what makes a jump look high. Sizes are measured, not guessed: Milo is about 1.75 times the mouse's height, and she is the same height in every view.

What to pay attention to next time. **Let the picture, not the voice, decide when things change**: a recording can start late (on the website it used to be fetched only when played; clips are now kept in memory, but a picture should not depend on it), so a pose that waits for the next line will overrun; end a crossing on its own `animationend` (`useArrival` in `src/components/GardenStory.tsx`), make it a little shorter than the lines spoken over it, and use a line's `gap` only to leave the picture time. **A pose that holds something changes when the thing moves**: in the first *Sur mon nez !* the mouse lowered her arms the moment the ladybird landed on her hands, while it still waited there to fly on; whatever is carried must go where its carrier goes (see the puppets below). **Animate inside the figure's own box**, with transform origins in the figure's coordinates, as the game cards do; in CSS, remember that the `animation` shorthand resets a delay or a paused state set elsewhere, and give every animation an end pose that still tells the story with reduced motion. **Check in three passes before showing it**: freeze the animations at chosen moments and look at each frame (`document.getAnimations()`), then play the page in real time in a browser that is really visible, or headless, and log the character's position every frame to catch a jump or a stall (a hidden preview pane does not animate and slows timers, so its timings mean nothing), then watch it on the iPad, which is where the last problems showed up each time.

### Puppets: the story « Sur mon nez ! »

Swapping one drawing for another and sliding it across the picture looked stiff, so *Sur mon nez !* is the first story played by puppets (`src/components/LadybirdStory.tsx`, `src/components/rig/`). It is a trial: the other stories and the games still use the drawings and CSS animations described above, and are converted only once this one has been judged on the iPad.

- **One drawing per character, cut into parts.** Milo, the mouse and the ladybird are each drawn once and stay on the picture for the whole story. A rig (`MiloRig`, `MouseRig`, `BugRig`) keeps the pose as plain numbers (where a paw is, how far the head is turned, how open the eyes are) and writes them to the drawing once a frame. An arm is a curve from the shoulder to the paw, so a pose is given by where the paw is.
- **Moves, not pictures.** [GSAP](https://gsap.com) moves the numbers. Each line of each page adds its moves to a timeline (`moves` in `LadybirdStory.tsx`), every move starts from wherever the puppet is, and the last line of a page ends in the pose the next page starts from, so nothing jumps at a page turn. Going back, or hearing a page again, starts the page from its first pose.
- **What is carried follows its carrier.** The ladybird sits on a mark (`data-anchor`) on Milo's foot, tummy, paw, nose or head, on the mouse's hand or on the flower, and is drawn wherever that mark is this frame; a flight ends on the mark where it is at that moment, so it lands on a paw that is still rising. The yellow rings, the « Zzz » and the stars follow marks in the same way.
- **The picture moves before the line names it.** A line can have a `lead`, a silence before its voice (`src/content/ladybirdStory.ts`): the ladybird flies to Milo's tummy, and only then does he say « Sur mon ventre ! ». The moves inside a line are placed on the times of its words, measured on the clip.
- **Small life.** The puppets breathe and blink between moves, the mouse's tail sways, and a body squashes a little when it lands. With reduced motion none of this runs and each line shows its end, or the moment that tells it best.
- **Checking it.** The page is filmed from the real story player in headless Chrome on a clock the script drives, so that every frame is exactly one sixtieth of a second of story however long the photograph takes; the frames are read on contact sheets, the change from each frame to the next is measured to catch a jump, and the voices are laid under the film at the times the player starts them. This checks frames, not motion: whether it looks alive is judged by eye, on the film and on the iPad.

### Puppets: the other stories

The four older stories play on the same puppets, on the pattern of « Sur mon nez ! » (a stage that owns the puppets, one timeline per line, each page starting where the one before ended, a silence before a line where a move needs the time, a still picture per line with reduced motion). Their lines, clips and plots are unchanged.

- « La pomme est trop haute ! » is `src/components/GardenStory.tsx`: the mouse's run-up and fall, Milo's walk in, her climb onto his head, the shared apple eaten, and the cheer and dance that end it.
- « Pas mon fromage ! » is `src/components/MouseStory.tsx`. A thing that changes hands (the glass, the cheese, its two halves) is drawn once in the scene and flies from the paw that lets go to the paw that takes.
- « Milo cherche sa pomme » (`PommeStory.tsx`) and « Le goûter de Milo » (`SnackStory.tsx`) share `src/components/rig/puppetStage.ts`, a stage for one Milo that works out where his paws and head are from his numbers.
- « Hic ! » (`src/components/HiccupStory.tsx`) was made on puppets from the start, in the garden of « Sur mon nez ! », with the gestures of the chapter's games (copied from `rig/touchActs.ts`). Each hiccup is a jolt of the whole mouse off the grass, her ears and tail flicking, lines around her and a « hic ! » bubble that rises and fades; her ears droop and her mouth turns down when she is sad (the stage moves those parts of her drawing, which her rig leaves alone). Milo falls to his left, away from her, and ends the story patting her head while she hugs him. Where each line's voice starts and how long it lasts are estimates in `hiccupVoice` (`src/content/hiccupStory.ts`), to be measured on the clips once they are recorded.

- « Où est le fromage ? » (`src/components/PicnicStory.tsx`, its drawings in `rig/picnicStoryArt.tsx`) is set along one garden twice as wide as the picture, which goes along it once: in the chase it follows the apple, so that what they run after is always in view (`following`). Milo and the mouse stay on the left of the blanket and the thieves come and go on its right, so whoever looks at the mouse has his back to the food. A food is drawn once and is always held by something (a plate, a paw, a head, a ladybird); what the ladybirds carry moves with them, step for step (`haul`). They stand a moment in the open before they go under the cheese, and keep apart beneath it: overlapping, with their backs hidden, they read as ants. Milo's face goes well over to what he inspects (`lookX` and `lookY` beyond 1). When each voice starts, and each of the three foods Milo names, are in `picnicStoryVoice` (`src/content/picnicStory.ts`); the lines are in `scripts/picnic-story-corpus.json`.

### Puppets in the games

The games use the same puppets as the story, through two components in `src/components/rig/Figures.tsx`: `MiloFigure` and `MouseFigure`. A figure breathes and blinks on its own, moves its mouth with its own voice, and does an *act* (`src/components/rig/acts.ts` for the acts every game shares; a game's own acts are beside them). Giving it another act moves it there from wherever it is, so that a state of a game flows into the next.

- **An act is a pose and what happens once it is reached.** The pose must tell the act on its own: it is what a card that must not move shows, and what shows with reduced motion. The header of `Figures.tsx` says how to write one.
- **The mouth follows the voice.** `src/lib/audio.ts` knows which clip is playing and whose voice it is (from the catalog), and measures how loud the clip is sixty times a second; `voiceLevel('milo')` is how open his mouth should be right now. Before the first tap, when clips still play through the audio element, the mouth opens and shuts at the pace of syllables instead. Where several figures of the same character are on screen as choices, they are given `speaks={false}`.
- **A still figure does not move at all.** With `still`, or with reduced motion, a figure shows its act's pose and neither breathes nor blinks.
- **What a paw holds** is given to the figure (`heldR`, `heldL`, the mouse's `held`) and moves with the paw; an act shows it, turns it and sizes it. Marks of an act that are not the puppet (a drop, crumbs, music notes) are the figure's children, found by the act with `extra(name)`.
- **Filming.** `node scripts/film.mjs` films one component alone, given props for some seconds, or the app itself after clicking its way to a screen, on a clock the script drives; it can click, drag one thing onto another and pick the right answer to what is asked. It writes the frames and a contact sheet to `build/film/`. Its header lists the options.

Where each game's acts are:

| Game | What moves | Acts |
| --- | --- | --- |
| Café chapters 1 and 2, the live café game | Milo the waiter: his eyes and head follow a food being dragged, his paws come up for it, he catches it and holds it, claps for a right answer, tilts his head for another try | `rig/cafeActs.tsx` |
| Café chapter 3 | « J’ai faim », « J’ai soif », « Je mange », « Je bois » as loops (a tummy that rumbles, an empty glass turned over, a bite and chewing, gulps and « ah ! »); Milo the waiter and the mouse in the service game | `rig/needActs.tsx` |
| Garden chapter 1 | The jump and the dance on the puppets; the fall and « Zzz » eased in code. The walk, the run and the turn are as they were | `rig/moveActs.ts` |
| Garden chapter 2 | A card among the choices does not move, only its ring beats; once found, or shown as an example, the part shows itself (the head nods, the nose sniffs, the hand waves, the tummy is patted, the foot taps) | `rig/bodyActs.ts` |
| Garden chapter 3 and *Jacques a dit* | The twenty-six gestures: a paw that really lands on the head, nose, belly or foot (bending down for it); in *Jacques a dit* only, a paw across the body on the other arm held out, on the other paw held up, beside each eye (the eyes wide open), on the mouth, and on the tip of the tongue put out; arms, head (a nod) and one hand up or down, eyes opened wide or shut, the mouth opened wide or shut in a flat line, the tongue put out with a wag, the jump and dance of chapter 1, a turn that shows Milo's back, walking and running on the spot, sleeping standing with the paws under the cheek and *z* rising; in the live game a laugh with a pointing paw, red cheeks, paws over the eyes and a shrug. Both rigs gained a shut mouth and a tongue (`MOUTH.shut`, `MOUTH.tongue`; `MOUSE_MOUTH` with `open`, `shut`, `tongue`). The mouse can face right (`turn` in `MouseRig`). In *Écoute bien !* the one told does the gesture big after the right card (`GesturePayoff`) | `rig/touchActs.ts`, `TouchArt.tsx` |
| *Où est la coccinelle ?* | A stage like the story's (one Milo, five ladybirds, the flower with a larger head), sharing its rings, poses and flower (`ladybirdParts.tsx`) | `LadybirdGameArt.tsx` |

The café's example cards for « Montre-moi », « J’ai » and « Je voudrais » stay still pictures.

### Screen-free parent lesson

Open **Parents → Session 2 · Lesson plan** for a printable, fully screen-free, approximately 25-minute plan with exact parent/Milo prompts, expected responses and support. The detailed script is in [docs/session-2.md](docs/session-2.md), with a [two-page printable PDF](public/guides/milo-lesson-2-screen-free.pdf) also downloadable from the parent plan. The lesson uses only the teddy and food props; the app games are separate optional activities. Only Session 2 has a written plan so far.

**Voices: Milo - On compte, La maîtresse enjouée (the narrator) and the mouse, all VoxCPM2.** Every playable chapter has prepared clips. Generation, reference and validation notes: [docs/tts-workflow.md](docs/tts-workflow.md).

## Run locally

Node 22.12+ (Node 24 recommended), npm, and Xcode 26+ for iOS.

```sh
npm ci
npm run dev
```

Open the printed localhost URL. Use **Parents** to enter the parent area. On the iPad (the native app or the home-screen web app) an arithmetic challenge prevents accidental entry; it is not a security boundary, and a browser tab opens the parent area directly. When cloud configuration is present, parent records also require Supabase authentication.

```sh
npm test
npm run build
npm run ios:sync
npm run ios:open
```

The native project is `ios/App/App.xcodeproj`, scheme **App**. There is no dependency on paid Expo/cloud build services. Native plugin dependencies use Swift Package Manager.

## On the iPad without Xcode: the home-screen web app

The published website can be put on the iPad's home screen, which needs no Apple developer account, no cable and no reinstalling: it never expires and follows every push to `main`.

1. On the iPad, open the published site in Safari.
2. Tap **Share → Add to Home Screen**. The icon is called **Milo**.
3. Open it from that icon. It runs full screen, like the native app.
4. For cloud sharing and the live games, sign in once through **Parents** with the same parent login. The home-screen app has its own storage: it starts with no records and downloads the cloud-synced ones after signing in.

How it works:

- **Telling the apps apart.** `src/lib/platform.ts` sees that the site was opened from the home screen (`navigator.standalone`, or the `standalone` display mode). That is then the child's app, like the native one: **Parents** asks the arithmetic challenge. A browser tab is unchanged.
- **Files kept on the iPad.** Opened from the home screen, the site registers `public/sw.js`, a service worker that downloads every file of the site once (about 12 MB) and serves them from the iPad, so the app opens without a connection and a voice clip never waits for the network. A browser tab does not register it. The two live speaking games and cloud sync still need a connection.
- **Updates.** `vite build` writes into the built `sw.js` the list of the site's files with the SHA-256 of each (`vite.config.ts`). When that list changes, the installed app downloads only the files that changed, checks each against its hash (a mismatch cancels the update, which is tried again at the next launch) and drops the ones that are gone. The page itself is asked from the network first, for three seconds, so a new version shows at the first launch after it is published; without a connection the kept copy opens.
- **Sound.** As in any browser, sound starts with the first tap. A re-recorded clip keeps its file name but its address carries its hash (`?v=`), and the service worker answers only when that matches the copy it holds.

The native app below remains available.

## Free Apple account / your physical iPad

1. Open the native project in Xcode. In **Xcode → Settings → Accounts**, add your Apple account yourself.
2. Select the **App** target, **Signing & Capabilities**, enable automatic signing and select your **Personal Team**. If necessary, choose your own unique bundle identifier.
3. Connect the iPad, trust the Mac, and enable Developer Mode on the iPad if prompted.
4. Select the iPad as the destination and press Run.
5. After the seven-day provisioning expires, reconnect and Run again. **Keep the existing app installed:** installing a new build over it normally preserves its data. Deleting the app erases local, unsynced records. Cloud-synced records can be downloaded after signing in again.

Simulator builds need no signing account. To launch the installed iPad simulator from the CLI:

```sh
npm run ios:run
```

Progress uses Capacitor Preferences on iOS and localStorage in the browser. Export a copy from the parent dashboard before deleting the app or changing devices. The JSON export is a portable record copy; this milestone does not yet provide a restore/import screen.

## The child’s name

The repository holds no child’s name. Milo’s lines exist without a name, and that is what any build made from the repository alone says and shows, the published website included (« Bonjour ! »).

A family can keep its own child’s name, and clips in which Milo says it, beside the other clips on its own machine. Both places are git-ignored:

- `public/audio/personal.json`: `{ "firstName": "…", "clips": { "named-bonjour": { "file": "named-bonjour.mp3", "text": "…", "signature": "…", "contentHash": "…", "voice": "…" } } }`, each clip described as in `catalog.json`;
- `public/audio/named-*.mp3`: the recordings.

A build made where they exist, such as the iPad app built on that machine, greets the child by name in writing and in Milo’s voice. A clip `named-<id>` replaces the line `<id>`, and only for the welcome and the goodbyes (`bonjour`, `fini`, `story-1`, `story-6`): repeating a name on every turn is tiring. The clips are used only when the name in use matches the pack’s, accents and capitals aside (`src/content/learner.ts`, `src/content/narration.ts`).

Without the pack, a signed-in parent account still supplies the first name it was created with: it is then written in the greeting, never spoken. Keep the pack backed up: the repository cannot restore it.

Earlier commits, before 8 December 2026, still contain a name and its clips.

## Connect Supabase (free plan)

The Milo project is now configured locally and in GitHub Actions for `zjsrxwsgrbkocovrtbuh` (Ireland). Its schema is installed. Anonymous reads of both tables were rejected. Account creation, confirmation and authenticated cross-device sync still require user testing. The following steps document setup for a fresh project.

The Supabase **project owner account** and your **app parent login** are separate things. Your child does not need either account.

1. Create a free project at <https://supabase.com/dashboard>. Choose an appropriate nearby region and retain the database password privately.
2. Open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql) once on this **new project**. It creates the protected tables, grants and row-level security policies. Do not put real child names or other identifying information into the sample nickname.
3. Keep email signup and email confirmation enabled in Supabase Authentication. Set the Site URL to your published app URL, and allow the exact confirmation callbacks `https://thibaud-gh.github.io/monde-de-milo/?auth=confirm#/parent` and `http://127.0.0.1:5173/?auth=confirm#/parent`. Parents create accounts in the app, confirm their email, and sign in; no manual Supabase user creation is needed.
4. Find the **project URL** and **publishable key** in the project's connect/API settings. Copy `.env.example` to `.env.local` and fill only those two public client values:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

   Never use a database password, secret key or `service_role` key in frontend configuration. The publishable key is deliberately public; row-level security enforces ownership.
5. Restart Vite. Create your parent account through the app’s Parents screen, supplying a child’s first name, email and password; confirm the email, then sign in on your computer. Rebuild and sync the iOS project, install the new build, and sign in to the **same app parent login** through Parents on the iPad.
6. The first login associates that device's existing local observations with this parent. This first milestone supports **one learner per parent**, not multiple children or two separate parent accounts sharing one learner. A device already associated with another account will refuse to upload into a different account.
7. Play an activity on the iPad and press **Sync now** in the web dashboard. The dashboard also refreshes from Supabase every 30 seconds while open. Uploads happen after events, login and reconnect. The latest parent-lesson selection syncs between devices too.
8. For the two live speaking games (Chapters 2 and 3), also run [`supabase/live-cafe.sql`](supabase/live-cafe.sql) once in the SQL editor. It lets a signed-in parent send and receive on their own private Realtime channel, `milo-cafe:<their user id>`, and nothing else. The iPad and the dashboard exchange the café’s state over that channel; only the resulting speaking notes are stored. Without cloud configuration these two games are unavailable; everything else works locally. In development (`npm run dev`) without cloud configuration, the game and the dashboard open in two tabs of one browser talk to each other directly, so both games can be tried without an account.

Events receive a stable UUID before upload. Duplicate uploads cannot create duplicates. The app marks an event uploaded only after Supabase confirms the write; failed uploads stay queued. History reads are paginated. No child microphone permission, voice recording, or speech recognition is used.

Free Supabase projects may pause after a week of low activity. Play remains local; sync resumes once you restore the project. Online sync and access policies require an actual configured project to verify end-to-end; the local prototype cannot establish that for an account that has not been created yet.

## GitHub Pages

1. Put this project in your chosen GitHub repository. GitHub Free requires a **public repository** for Pages; never commit `.env.local` or record exports.
2. In repository **Settings → Pages → Build and deployment**, select **GitHub Actions**.
3. In **Settings → Secrets and variables → Actions → Variables**, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the same public client configuration used locally.
4. Push to `main`, or run the supplied **Publish dashboard and web app** workflow manually.
5. The dashboard will be at `https://YOUR_NAME.github.io/YOUR_REPO/#/parent`.

The static site contains the interface and bundled illustrations/audio. Family records remain in Supabase and require a parent login. GitHub Pages does not host the database. Changing repository variables requires a new build. Relative asset paths support both root domains and GitHub Pages project subpaths.

Parents sign up in the app; Supabase Auth stores credentials, and the protected learner profile stores the child’s first name. Clips in which Milo says the child’s own name are personal and stay out of the repository, in a local pack (see [The child’s name](#the-childs-name)); a build that has them uses the name only for the welcome and goodbye. Routine game prompts, hints and replies use the unnamed recordings. Every line is a complete utterance; the name is never spliced onto another recording. Other names use the preserved unnamed pack throughout. The repository and Supabase project belong in your accounts. Supabase credentials are configured independently of website publication.

## What's included

- Chapter home with one card per game and one for the story; stages and their stars live inside each listening card.
- Tap to show, pointer drag to give, generous drop tolerance. Unfinished gestures return silently and are never counted as answers.
- Shuffled layouts and balanced trials in every listening game, so position or the noun alone cannot solve a turn. Objects activate when speech starts, allowing answers before narration ends.
- Guided opening, audio replay, fading visual help and forgiving retries. Help stays attached to the whole trial so a successful guided retry is never reported as independent.
- Six foods: apple, banana, bread and water from Chapter 1; milk and cheese from Chapter 2.
- Three live speaking games across the iPad and the parent dashboard, all parent-observed.
- Six narrated stories that play from page to page on their own, with a button to stop that, manual page turns and replay, with no quiz. The child’s name appears only in the greeting and farewell, and is spoken only by a build that has the named clips.
- Quiet original menu music with a saved mute preference, voice ducking, fades and background pausing. No music during games, stories or the parent dashboard. The dashboard keeps away from the phone's sound altogether, so what the parent is listening to goes on playing.
- Parent dashboard: learning journal with separate object, action and has/wants ratios, guided attempts, unfinished gestures and story engagement; speaking notes; the Session 2 lesson plan; live café controls; connection and JSON export.
- Local progress with optional duplicate-safe cloud sync.
- Locally bundled Delius and Nunito fonts, 298 offline Milo voice MP3s, 131 narrator lines, 157 lines in the mouse’s own voice and three synthesized snack sound effects. All Milo clips use the same approved synthetic Milo reference with VoxCPM2; the narrator and the mouse each have a separate designed reference. Playback never falls back to a system voice. See the audio preparation instructions below.

Native iOS bundles its content for offline use; the website does the same once it is opened from the iPad's home screen (see « On the iPad without Xcode »), while a browser tab loads from the network. The tap and drag controls still need playtesting with your child; simulator/mouse tests do not establish that the gesture is comfortable for a six-year-old.

## Further reading

- [Original design](01_Le_Monde_de_Milo_Design.md) and [Week 1 content](Milo_Week1.md)
- [Learning design principles](docs/learning-design.md): how a game is checked so it cannot be solved without the new language
- [Session 2 parent script](docs/session-2.md)
- [Visual direction and references](docs/visual-direction.md)
- [Voice workflow](docs/tts-workflow.md)
- [Verification log](docs/verification.md): what was checked at each milestone, and what still needs a real device or account

## Prepare the French voice clips

The current audio uses the parent-selected synthetic **Milo - On compte** voice with VoxCPM2. The supplied `~/bin/milo` helper sends text to the parent’s generation machine and copies a WAV back. No model or GPU is needed on the Mac for generation. Its private connection instructions are saved locally.

The catalog now holds 298 Milo clips, each a complete utterance. A separate batch entry point reuses the loaded model/reference cache while retaining the supplied helper’s seed, CFG, steps, audio normalization and GPU headroom guard. Original generation scripts, reference and live assistant were not changed.

`public/audio/phrases.json` is the transcript source; `catalog.json` pins the voice and records file hashes, durations and source WAV hashes. The three snack sound effects are catalogued without a transcript.

The mouse in the Chapter 3 story has her own synthetic voice, **La souris — coquine et pétillante**. It was designed once with VoxCPM2 from a written description, and that one reference recording and its transcript are reused for each of her nine lines, the same way Milo’s lines continue from his reference. Her voice is pinned in `catalog.json` as `mouseVoice`; her transcripts live in the catalog, so `phrases.json` stays Milo’s alone. A second candidate, *douce et maligne*, was recorded at the same time and is kept with the raw audio in case it is preferred. The voice was first picked from pitch measurements; the parent then listened to both and approved it on 30 November 2026. Milo’s three lines for that story were staged from `scripts/mouse-story-corpus.json`, and his eight lines for the Chapter 3 speaking game from `scripts/service-speaking-corpus.json`. Heard next to Milo, her designed voice was too close to his, so each of her recordings is passed through `scripts/mouse-voice.py`: four semitones higher, 8% faster and about 3 dB louder than Milo. Use that script for any new mouse line. A story line whose clip is not in the catalog yet is shown without sound. Playback uses hashes in its URLs so existing installations receive refreshed clips. Each game or story loads the clips it can play into memory when it opens and lets them go when it closes (`useHeldAudio` in `src/lib/audio.ts`), so a line does not wait for the network; a clip not in memory yet is played from the file. A new screen that plays clips should pass them all to `useHeldAudio`. Voices play through Web Audio once a first tap has unlocked it: in WebKit, as on the iPad, the audio element takes about 0.1 s to start a line and reports its end about 0.4 s late, while Web Audio starts at once and ends on time. Until then, or for a clip that will not decode, the audio element plays it. Generic and named packs remain separate whole utterances; routine prompts avoid repeatedly using the child’s name.

The narrator, **La maîtresse enjouée**, was designed the same way on 2 December 2026 (a bright, encouraging primary-school teacher) and chosen by the parent by ear from three candidates. Her voice is pinned in `catalog.json` as `narratorVoice`, her transcripts are in the catalog, and her lines are listed in `scripts/narrator-corpus.json`. Garden chapter 1's Milo and mouse lines are in `scripts/garden-corpus.json` and `scripts/garden-mouse-corpus.json`; chapter 2's are in `scripts/body-corpus.json` and `scripts/body-mouse-corpus.json`.

`scripts/generate-milo-audio.py --corpus <texts.json> --output <staging-folder>` stages clips using the installed helper, or a validated WAV cache with `--seed-cache`. Keep the raw WAVs and previous assets, validate the staged MP3s, then promote them and run `npm run ios:sync`. The older `generate-audio.py` uses Edge voices and is retained as a legacy alternative; it is not the current voice pipeline.

Game input becomes valid when the spoken prompt starts. Feedback waits for its whole recording before advancing, so a word or name is not cut off. The app has no speech-synthesis fallback and no speech recognition.

## Menu music

`public/music/menu-cafe.mp3` is an original, sample-free 64-second café waltz. Regenerate it with `python3 scripts/generate-menu-music.py` (numpy and ffmpeg required). The menu starts music after the first user interaction to respect browser/iPad playback rules. The Musique button remembers mute on that device. Web Audio gain keeps the level quiet on iPad, ducks under Milo’s welcome, and suspends outside menus or when the app is hidden.
