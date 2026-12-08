# Milestone 1 verification — 8 November 2026

- `npm test`: 14 passing tests cover separate object/action evidence, tap-to-show, incomplete gestures, guidance exclusion, balanced trials, event merging and all 25 prepared MP3s. Named and unnamed story captions match their recordings.
- `npm run ios:sync`, TypeScript/Vite production build and Xcode simulator build pass. Updated app installed over the existing app, preserving progress.
- iPad Pro 11-inch (M5), iOS 26.2: a quick tap on the apple earns “Oui, bravo !”; dragging it to Milo earns “Merci !” and puts it in his hand. No hold timer consumes the start of a drag. Release displacement still handles coalesced move events.
- Unfinished gestures now return silently: off-target drags and taps during give prompts do not record an attempt, trigger retry audio, change hints or advance the trial. Historical motor observations remain intact.
- Chapter selection opens three separately numbered game cards and one story. All four choices fit on iPad landscape. Narrow browser layout uses stacked choices. Upcoming chapters are labelled and disabled.
- All six story pages reviewed: missing apple, water on table, banana on shelf, covered basket, apple revealed inside basket, farewell to the child while Milo holds the apple. Locations remain consistent. Narration regenerated with Éloïse, and audio URLs are versioned to prevent stale cached clips.
- In-app parent signup, confirmation instructions, resend confirmation and sign-in screens implemented. First name is saved with account metadata and copied into the owner-protected learner profile. Other names use unnamed recordings until named audio is prepared.
- Supabase project `zjsrxwsgrbkocovrtbuh` (Ireland): schema installed successfully; both tables have explicit grants and RLS ownership policies. Live unauthenticated reads returned HTTP 401/permission denied for both tables. Email signup is enabled and email confirmation remains required. Exact hosted/local confirmation callbacks configured.
- Project URL and publishable key configured in ignored local environment and GitHub Actions variables. No database password or service-role key is used.

## Remaining user checks

- Create a real parent account in the app, confirm email and sign in on the simulator and dashboard. Authenticated cross-device sync and two-account isolation still need live verification; anonymous denial alone does not establish those.
- Physical iPad signing with a free Personal Team, seven-day rebuild/install and child playtesting.

Simulator and local browser observations from development review are preserved; these are not child learning evidence. Supabase content is private to signed-in owners; the app interface and repository remain public.

## Whole-utterance named narration — 9 November 2026

- Generated 21 fresh named MP3 clips (since 8 December 2026 kept out of the repository, as `named-…`) with one complete utterance per request. Greeting, instructions, hints, feedback and story all select from this pack; no name concatenation is used.
- Verified all 21 unnamed clips against their committed bytes: unchanged. Other learner names select those clips; the child’s own name, with or without its accent, selects the named pack.
- All 21 new files decode with ffprobe; their content hashes and transcripts match the catalog. File hashes version playback URLs even when text stays the same.
- Game feedback advances only after the audio finishes (and the minimum visual delay), preventing names from being cut off by the old 1.1/1.3-second timers.
- 15 tests pass, including pack selection and caption consistency for both named and unnamed users. Native assets are refreshed using the existing simulator build, without rebuilding the native shell or running UI automation. Subjective voice quality still needs listening review.

## Playtest refinements — 9 November 2026

- The child’s name appears in the welcome and goodbye only; routine prompts, feedback and hints use the preserved unnamed clips. All full-sentence named recordings are retained.
- All three games display all four foods. Find: eight show prompts (two per food). Give: eight give prompts (two per food). Mission: one show and one give prompt for each food. Only the first turn is automatically guided. Hand demos run once, including replayed help.
- Voice playback exposes a start event; input becomes active when playback starts. Browser review confirmed a correct tap accepted during the spoken prompt. Stale audio callbacks cannot activate a later prompt. Off-target drags still return silently.
- Original 64-second menu music generated without external samples. Mute persists; music ducks under speech and fades/pauses for games, story, parent area and background visibility. Browser mute/unmute controls checked.
- 23 unit tests cover trial balance, one guided turn, name frequency, early audio readiness, stale callbacks, menu music lifecycle and existing progress logic. TypeScript/Vite build passes. Physical iPad update preserves the installed app’s records and parent session.

## Session 2 and sequential games — 9 November 2026

- 28 unit tests pass, including new progression tests for prerequisites, one-time introductions, repeatable practice, legacy completion IDs, chapter isolation and checkpoint resume after delayed sync. TypeScript/Vite production build passes.
- Browser QA used an isolated local origin with Supabase disabled, so test speaking observations were not uploaded to the family account. Completed all three new games, checked that interrupted Game 1 resumed at turn two, and verified that Games 1/2 closed after completion and Game 3 offered Replay. “Not this time” also advances, with no mastery gate.
- Reviewed all six parent-read story pages and its ending. Verified parent guide renders all seven timed sections, exact French parent/Milo prompts, support ladder, complete story script and print control. Screenshots saved locally under /private/tmp.
- Chapter 2 is parent-led, without new audio. Existing MP3 assets are unchanged. Remote TTS instructions are preserved; all generation remains paused pending the replacement model.
- Parent-reported speech evidence is saved as assessments, separately from automatic Chapter 1 gesture metrics. A model or starter cannot be labelled independent by the game controls.
- Checkpoints and chapter-qualified engagement IDs fit the existing JSON event schema; no Supabase schema or access-policy changes were made. Authenticated cross-device verification still requires the signed-in devices.

## One square per game — 9 November 2026

- Session 1 now has two squares: one understanding game and its story. Session 2 has three: understanding, the existing parent-speaking activity, and the story. Each game opens its current stage rather than exposing three separate game cards.
- Game stages advance independently, 1 → 2 → 3. Stages 1/2 remain one-time introductions with checkpoint resume; Stage 3 remains replayable. Legacy Chapter 1 completion IDs and Chapter 2 speaking IDs are preserved. New Chapter 2 understanding events have distinct IDs.
- Session 2 understanding uses the existing tap/drag game engine with new “Je voudrais…” requests. No speech response, microphone or parent speech-rating controls appear in that game. Until TTS is resumed, the adult reads the displayed request. No unrelated old clip is substituted for the new text.
- 31 tests pass, covering independent game progression, legacy checkpoint isolation, and the new understanding transcripts in addition to existing gesture/audio checks. Browser review completed both understanding introductions via equivalent keyboard controls, verified the same square changed to Stage 2 then Stage 3, and confirmed old speaking progress remained at Stage 3.
- Reviewed the two-square Session 1 layout and the three-square Session 2 layout at desktop and iPad portrait sizes. Temporary viewport override was reset. All browser test records stayed on the isolated, Supabase-disabled preview origin.
- Updated the printable parent plan to distinguish understanding from parent-led speaking. Existing prepared audio remains unchanged; all new TTS generation remains paused.

## Original activity cards and stage stars — 9 November 2026

- Clarified layout: reuse the original three activity cards for Understanding / Speaking with parent / Story; keep each game’s stages inside its own card. Session 1 retains two cards. Removed the interim square-cover styling.
- Each game shows three SVG stars. Stage completion fills that stage’s star, including Stage 3. Replay completions do not add extra stars, and existing history fills the corresponding stars automatically.
- 32 tests pass. Added a progression test for zero, one, two and three earned stars, replay deduplication, track isolation and staying at Stage 3. Browser review showed two stars for understanding and three for speaking on the original three-card row. Test data remained isolated from Supabase.
- The full Session 2 programme remains available under Parents → Session 2 · Lesson plan (with Print), and in docs/session-2.md. All new TTS remains paused.

## Fully screen-free parent lesson — 10 November 2026

- Replaced iPad activities in the parent lesson with real-object review, a teddy demonstration, silly wrong orders, a pretend café, an acted-out story and one final request. The 25-minute programme needs only the bear, food props, a glass, a tray and a cloth. App games remain separate optional activities.
- Updated the dashboard guide and Markdown script, including exact parent/Milo lines, expected child turns and support. Post-session notes can be written on paper; no app stages or digital scores are required by the lesson.
- Created a two-page printable PDF, rendered and visually reviewed both pages. Verified all six timings, the story, French accents and request phrases; no iPad step remains in the printout. A copy is bundled under public/guides for download from the parent guide.
- Production TypeScript/Vite build passes. No new game logic, audio generation or device installation was needed for this content change.

## Approved Milo voice in both app sessions — 10 November 2026

- Installed the parent-supplied Mac helper and used the approved synthetic Milo “On compte” reference with VoxCPM2. All 46 Session 1 clips were regenerated; 22 Session 2 IDs were added. There are 68 MP3 IDs for 63 unique whole utterances. Identical complete transcripts reuse a complete recording; names are never spliced.
- Original audio/captions/catalog are backed up under ignored local build notes. Raw WAVs and generation metadata remain on the Linux machine and were copied back to the Mac. No model files, environments or private infrastructure paths are committed.
- The original helper spent about 85 seconds loading its model for each short clip. A separate, isolated batch runner reused one model and reference cache while preserving seed 42, CFG 2, 20 steps, reference hash, normalization, length guards and 9 GiB free-VRAM guard. The installed helper, approved reference and live assistant were not changed. The batch completed and released its process.
- Checked all raw WAV formats (48 kHz mono PCM16), finite/non-silent signal and unclipped peaks; all MP3s pass ffprobe. Source WAV hashes, pinned reference/settings and published MP3 hashes match the generation records/catalog. These are technical checks; no ASR or claim of subjective pronunciation review is made.
- Session 2 understanding now plays its exact recorded requests and generic shared feedback/hints. Input becomes ready at playback start. Its game remains touch-only. Session 2 speaking adds recorded questions, full models, starters and replay while keeping adult observations and no microphone. The six story pages narrate and replay; leaving/changing pages cancels old audio.
- 34 tests pass, including all Session 2 transcript mappings and byte-accurate version hashes for every clip. TypeScript/Vite production build and Capacitor asset sync pass. Isolated browser review confirmed early input accepted during replayed narration, parent model controls, story replay/page transitions and no playback warnings/errors. Test records did not upload to Supabase.
- The screen-free physical lesson and printable PDF are unchanged; the optional app activities now have prepared audio.

## Has / wants, two new foods and a story twist — 11 November 2026

- Rebuilt Session 2 understanding around “J’ai…” versus “Je voudrais…”, with milk and cheese introduced separately. Each contrast pair switches roles and sentence order; independent rounds show no possession/request picture clues. Stage 3 offers all six foods.
- Speaking alternates describing an actual/chosen possession and requesting something different. Whole models, starters and independent turns remain distinct. A word or gesture can advance without being labelled a full sentence. Requesting a model disables the independent observation button.
- New curriculum keys preserve prior records without treating the former food-matching lesson as completion of the new objectives. Session 1 retains its four foods, gestures and progress.
- 44 tests pass, including contrast shortcut checks, vocabulary separation, hint support across resume, legacy progress isolation and exact transcript/audio hashes. Production web build and native asset sync pass.
- Isolated browser QA (Supabase disabled) completed all three understanding stages, verified the three stars and replay, silent off-target drag, successful drag to Milo, error-to-guided retry and checkpoint resume. Speaking stages 1 and 2 completed with alternating phrases; Stage 3 initially allowed an independent observation, then disabled it after a model.
- Reviewed the six story pages, correct cheese-hat continuity and ending, and the six-food counter at 1024×768 and 768×1024. The portrait page has no horizontal overflow; food buttons remain at least 92×140 CSS pixels. Test tab closed and viewport override reset.
- Added 30 complete recordings with the approved voice. The CPU batch used two threads and did not stop the live assistant. Raw output and reference hashes verified before MP3 promotion; original audio retained.
- Updated the screen-free parent plan and visually checked both pages of its PDF. Saved the game-success and story-twist design principles for future lessons.

## Chapter 3 speaking rebuilt as a live game — 1 December 2026

- *À toi de servir !* now plays over the same live channel as *Le petit café*, in two parts. Part 1: the child serves Milo (hungry), Milo (thirsty) and the mouse (cheese only). Part 2 starts by itself after « On échange ! »: Milo asks *Tu as faim ou tu as soif ?*, brings something of the right kind, and asks *Que fais-tu ?* once it is on her plate. About one offer in ten is a shoe or sock juice: tasted, « Berk ! », thrown away, not counted. Three leftovers on the tray end each part.
- The turn logic is in `src/lib/liveService.ts`; the header, sign-in and waiting screens shared with Chapter 2 moved to `CafeShell.tsx`, and Chapter 2’s game was otherwise left as it was. The old on-device version of the Chapter 3 game is gone.
- 93 tests pass (14 new: both parts’ turns, the mouse, hints, the odd offer and its 10% threshold, stale and malformed messages, and every recorded line the game plays). Lint has no errors; the production build passes.
- Played in a browser at 1024×768 with cloud sharing off, the game in one tab and the dashboard in another, linked by the development-only local channel. Part 1: a refused drink, an accepted food, the starter and whole-phrase hints, two refusals by the mouse followed by her « Je voudrais du fromage. », then cheese and the swap. Part 2: all three snacks, a refused offer, a shoe and a sock juice each accepted and thrown away, and the finale. No console errors and no audio failures; the speaking notes were saved with the expected phrase and level. The part 2 layout was also checked at 768×1024.
- Chapter 2’s *Le petit café* was replayed the same way after its screens were moved: the waiting screen and its help, a starter, an order, a description and the first leftover.
- Not checked: the real Supabase channel between an iPad and the dashboard, touch on a real iPad, and the eight new recordings by ear.

- The dashboard tab that runs both games was still called “Live café”, and the parent could not tell where to connect for Chapter 3. It is now **Live games**, lists both games and names the one open on the iPad. Checked in the same two-tab setup with *À toi de servir !* open.
- Part one restaged after the parent mistook it for the first game (1 December 2026): Milo hands over his apron, sits behind his plate with a napkin, and her tray of foods is at the bottom of the screen. Checked in the two-tab setup at 800×600 and 820×1180: the handover with its new line, a refusal, an acceptance, the mouse, the apron going back at the swap, and the start of part two. No console errors. Not checked on the iPad itself.
- The mouse’s nine clips were re-made higher, faster and louder. Checked by measurement only (about −16.5 LUFS against Milo’s −19); not yet heard in the app.
- Dashboard controls changed to one tap (2 December 2026): tapping what she said serves it or counts it at once, in both live games. “By herself / With help / Not yet” is chosen first only when needed, and “Play the whole phrase” turns the next tap into a model. Checked in the two-tab setup: a refusal, a starter, a whole phrase, an offer counted with help, part two’s need, answer (modelled, then “not yet”) and action, and one order in *Le petit café*. No console errors.

## Garden chapter 1 and the narrator — 2 December 2026

- *Bouge avec Milo !* opens from the garden; chapters 2 to 4 stay grey and cannot be opened. Places change by sliding, with the cards at their usual size.
- *La danse de Milo*, played in a browser at 1180×820: stage 1 (orders, two pictures) through to « Bravo, tu fais bouger Milo ! », and the first turn of stage 2 (four pictures, Milo and the mouse each doing the same two moves). With the clips installed, the narrator's prompt plays and no caption appears. Stage 3 was not played through; its turn mix is tested.
- *Que fait Milo ?* in the two-tab setup: the dashboard names the game and shows the five moves. The starter shows « Milo… » in the narrator's pill, and a wrong move makes Milo answer « Regarde ! Je saute ! ». A full three-round game was not played in the browser (an old café game left open in a hidden page kept answering the dashboard); its rounds and finish are tested.
- *Dors, petite souris !*: the first four pages played with the narrator's, Milo's and the mouse's clips in turn.
- 70 new clips (15 Milo, 47 narrator, 8 mouse). Whisper agreed with 62; « dort » heard as « d’or » is the same sound. The three « saute » lines, the narrator's « J’ai… » and Milo's « Je dors. » were retaken with three new seeds each, and the take Whisper heard best was kept.
- 106 tests pass, including every story line and narrator line recorded in its own voice. Not yet checked: the clips by ear, and the game on the iPad with the real channel.

## « La danse de Milo » rebuilt: one mover, examples first — 3 December 2026

- Played in a browser at 1180×820: level 1's three examples (Milo, the mouse, Milo), then six turns with two animated cards; level 2's two examples and four cards two by two; level 3's examples for marche and tombe, the « Exemples » button through all seven moves, and « On reprend ! » back to the same turn with its line replayed. Reopened, level 3 went straight to the game.
- 18 new clips (9 Milo, 9 mouse), two takes each; Whisper heard at least one take of every line correctly, and the take nearest a natural length was kept. Each line was then played in the app: every example and prompt loaded, with no caption fallback.
- 108 tests pass: levels and cards, one mover per turn, no move twice in a row, old saved turns not resumed, every line in its mover's voice. Not checked on the iPad by touch, nor the clips by ear.

## « La danse de Milo »: moves moved between levels — 3 December 2026

- Level 1 is now marche, cours and saute; level 2 adds danse and dors; level 3 adds tourne and tombe. A level 1 or 2 game saved with the old moves starts afresh instead of resuming.
- Played in a browser at 1180×820: each level's examples and its first turns, with the new moves only.

## Walking and running from the side — 3 December 2026

- Milo and the mouse walk and run in profile, with a hip, a knee and an ankle. The angles come from `src/lib/gait.ts`; its tests check that the walk always has a foot on the ground (both at each step), that the run never has both and is in the air for more than a fifth of the cycle, and that a foot carrying the body rests exactly on the ground.
- Looked at in a browser at 1180×820: eight frozen moments of each cycle for Milo and for the mouse, then the examples and the cards in the game. A still card pauses on the step. Not yet seen moving on the iPad.

## Moves redrawn, the written line and the next stage — 3 December 2026

- Sleeping (lying on the back), falling (forward onto the nose, then up again), turning (front, side, back, other side) and dancing (hips, head, arms and feet each moving) were looked at for Milo and for the mouse in a browser at 1180×820, frozen at several moments of each cycle.
- In the game: the line is written above the cards and repeats when touched; finishing stage 1 showed « Étape suivante », which opened stage 2 with its examples.
- Not yet seen moving on the iPad. The story « Dors, petite souris ! » now shows the new figures, but only its first page was looked at.

## The garden's story rewritten: « La pomme est trop haute ! » — 4 December 2026

- The eleven pages were looked at in a browser at 1180×820: the tree and its apple, the mouse walking, jumping, running and falling under it, Milo arriving and jumping, the mouse on his head with the apple, the dance, the snack and the night.
- Fifteen of its lines reuse recordings; ten are new and are shown without sound until their clips are installed.

## A shorter ending, a mouse that leaves the ground, and a list of story words — 4 December 2026

- The story ends on the shared apple: the night pages are gone, the mouse says « Je partage. » and each eats a half. Eleven pages still, two of them new.
- Her jump is now a leap: frozen frames in a browser at 1180×820 show her crouched on the grass, in the air under the apple with her shadow shrunk, and squashed on landing. Her run crosses the garden and ends in a bound at the apple; frames between two steps show both feet off the ground, and frames in a step show a foot on it.
- The run's flight is part of the gait (`flight` in `src/lib/gait.ts`, scaled by `--air` per figure), so the mouse leaves the ground on her game cards too; Milo's run is unchanged. A test checks that the body rises only while no foot is down.
- `docs/story-vocabulary.md` lists, story by story, the words no game has taught, and the ones that have come back.
- All eleven new lines are recorded (one for Milo, seven for the narrator, three for the mouse), two takes each; Whisper heard every take as written. The take was picked on length and on how Whisper punctuated it, not by ear. Every line of the story now has sound; 115 tests pass.
- Not yet seen moving on the iPad, and no clip heard by ear.

## The run, the leap and the fall as one sequence; Milo less large — 4 December 2026

- Milo is now 183 tall to the mouse's 105 in the story (1.75 times; he was 2.3 times), and she is the same height standing as from the side (she was 86 standing and 96 walking). Measured in a browser from the drawn shapes. All ten pages were looked at again at 1180×820: she still reaches the apple from his head, and neither reaches it by jumping.
- Pages 4 and 5 are one page. Frozen frames show her entering at the right edge, mid-run, at her take-off spot; then, from the narrator's line, leaving the ground, passing under the apple, coming down head first, and lying on her nose and toes beside the tree with three stars. Each part plays once and holds its last frame; nothing loops back.
- A line can now be followed by a longer silence (`gap` in `StoryPlayer`), so the run-in ends as the narrator starts.
- Every moving part is animated inside the figure's own box, as the game's cards are, not on a group around it.
- Played in real time in headless Chrome, sampling her position every frame: she crosses 237 scene units in 2.3 s at a steady speed, the dive starts 50 ms after the run ends and from the same spot, she is down 0.9 s later and does not move again.
- Not checked: Safari and the iPad (no WebKit browser here, and the simulator needs an approval on the desktop). If the mouse still stays in place there, that is where to look.

## The last line: « Je mange la pomme. Miam, miam ! » — 4 December 2026

- The story now ends on Milo's « Merci ! » and the mouse's « Je mange la pomme. Miam, miam ! », in place of the narrator's sentence. The halves are whole on the first line and bitten on the second. Seen in headless Chrome.
- One new clip, in the mouse's voice. Of its two takes Whisper heard one as written and one without « Miam, miam »; the first is installed. Not heard by ear.
- The narrator's « Milo et la souris mangent la pomme. » stays recorded but is no longer used.

## Milo walks in; the mouse's walk page is gone — 4 December 2026

- The mouse's « Je marche ! » page is removed: nine pages. Milo now says « Je marche ! » himself as he arrives.
- He used to walk on the spot while the grass slid under him. He now crosses the garden from the right at the speed of his steps and stops beside the mouse. Played in real time in headless Chrome: about 51 scene units a second for the two lines, then he stands and talks.
- Not seen on the iPad.

## Milo stops when he arrives — 5 December 2026

- On the website Milo went on stepping on the spot after his walk, because each recording was fetched only when it was played, so the next line started late. The standing pose now comes when the walk itself ends, and the walk is shorter than the two lines spoken over it; the mouse's run hands over to her dive in the same way.
- Played in real time in headless Chrome: he walks for 3.2 s, stands facing us, and waves when he speaks. Her dive still starts from where her run ends.
- The README has a new section, « Animating a story: what made it work », with what these rounds taught.
- Not seen on the iPad yet.

## Voice clips kept in memory — 5 December 2026

- A recording used to be fetched only when its line was played, so each line started late, most of all on the website. Now each game or story loads the clips it can play when it opens, three at a time, and lets them go 30 seconds after it closes unless another open screen still uses them. A line plays from memory when its clip is there, and from the file otherwise; if the copy in memory will not play, the file is played instead.
- In Chrome on the local server: the home screen fetched only its greeting; the garden story fetched its 22 lines (the first one also from the file, since it starts before its copy arrives); level 1 of the garden listening game fetched only its moves and « encore ».
- Three new tests: a held clip plays from memory, a copy that will not play falls back to the file, and a clip is let go only after the last screen holding it has closed.
- The delay was not measured, before or after. Installed on the iPad, not heard there.

## Voices through Web Audio — 5 December 2026

- Measured in the Mac's WebKit, the engine of the iPad app, with the clips served the way the app serves them: the audio element started a line about 100 ms after it was asked to, from memory or from the file alike, and reported its end 340–420 ms after the sound stopped. With the next line's 350 ms pause, that made about 0.85 s of silence between lines, against about 0.4 s in Chrome. Web Audio in the same WebKit reported the end within 2 ms, with about 20 ms of output latency.
- Voices now play through Web Audio once a first tap has unlocked it, from the decoded clips a screen holds. A clip not loaded yet, or one that will not decode, plays through the audio element as before. On the iPad the voices are set to play even in silent mode, as the audio element did; this also applies to the menu music.
- In Chrome, the apple story's first line played through the audio element (its clip was still loading) and the rest through Web Audio, each ending at its exact length, with the next line 352 ms later.
- Three new tests: a held clip plays at once and reports its end, a new line stops the previous one, and the audio element is used until Web Audio is unlocked.
- Kept in a commit of its own so it can be reverted. Installed on the iPad, not heard there.

## Garden chapter 2's listening game, « Où est mon nez ? » — 5 December 2026

- Played through its three stages in Chrome on the local server, with a wrong answer, the examples and their review: the right cards, the saved turns and answers (`corps:understanding:*`), the unlocking of each stage. Chapter 1's game, which now shares the same screen, was played one turn and stores its answers as before.
- 30 new clips (15 Milo, 15 mouse), each fetched and played without an audio warning. Whisper agreed with all of them except the hand lines (see the voice notes): **« ma main » has not been judged by ear.**
- 127 tests pass. Not played on the iPad, not played by the child.

## Example cards before each café level — 5 December 2026

- In headless Chrome on the local server, each café game's levels 1 and 2 opened on their cards (5, 1; 2, 2; 2, 2), each card said its line and enabled *Suivant* once it had been heard, and *On joue !* opened the level at its first turn. Each level 3 opened straight on its game; its *Exemples* button showed the chapter's cards over the game, and *On reprend !* went back to the same turn.
- The pictures checked frozen at seven moments, start to end: the finger reaches the food before it lifts or moves, the cloth covers the food until Milo says « J’ai… », the bubble opens before the food reaches his paw. With animations off each picture shows its last pose.
- The garden's two games, whose examples now use the same screen, played their cards as before.
- Changed the same day at the parent's request: one card per phrase, each with its own food, and no combined card. Checked again frozen at seven moments and through each level in headless Chrome.
- Changed again the same day at the parent's request: « Montre-moi », « J’ai » and « Je voudrais » are still pictures (a finger pointing, the food in Milo's paw, the food in his bubble, nothing on the counter); only « Donne-moi » moves. The four cards checked frame by frame.
- Then, at the parent's request, « Montre-moi » and « Donne-moi » loop: the finger rises to the apple and draws back every 1.4 s; the banana fades in on the counter, is pushed into Milo's paw, stays there, fades, and starts again every 3 s. Checked frame by frame over two loops.
- Not played on the iPad, not played by the child, nothing heard.

## Garden chapter 2's story, « Sur mon nez ! » — 5 December 2026

- Played in real time in headless Chrome with its voices, a frame every 300 ms: each page's movement ends before the next line (the ladybird lands before Milo names the part, the mouse stops walking before Milo asks her, the ladybird is on the flower before « Merci ! »). No console error. Each page was also checked frozen at its end, mid-flight, and with animations off.
- Two fixes after watching it: the « ? » beside the part Milo checks stands off his body, where it can be read, and the mouse keeps her hands up while the ladybird sits on them.
- 15 new clips; 137 tests pass, including that every line is recorded in its speaker's voice. **« Ma main ? Non. » has not been judged by ear.** Not played on the iPad, not played by the child.

## « Étape suivante » at the end of every listening level — 5 December 2026

- The café games' levels 1 and 2 now end with *Au chapitre* and *Étape suivante*, as the garden's already did; level 3 keeps only *Au chapitre*. The buttons are one shared component for all listening games.
- In headless Chrome, café chapter 1's level 1 was played through with the keyboard (8 turns): its end screen read « On continue ? » with both buttons, and *Étape suivante* asked for the next level. Chapters 2 and 3 have the same wiring, but this check did not play them through. Not yet tried on the iPad.

## Café chapter 3, level 2: the pictures alone — 5 December 2026

- At the parent's request, *Que fait Milo ?* shows only the pictures to choose from, as the garden's games do: no small Milo beside them, no thought bubble around them. The instruction now reads « Écoute Milo et choisis la bonne image. » Level 3 is unchanged (Milo, the counter, the pictures in his bubble).
- In headless Chrome the level was played to turn 6: its first four turns showed two pictures, its fifth four, none with a bubble or the small Milo; checked at 1180×820 and 820×1180. Level 3 still shows its bubble. Not yet tried on the iPad.

## « Sur mon nez ! » played by puppets — 7 December 2026

- The story's pictures were rebuilt: Milo, the mouse and the ladybird are jointed puppets moved by GSAP (README, « Puppets »). Lines, clips and plot are unchanged; five lines gained a silence before them and several pauses changed, so the story now lasts about 53 s.
- Filmed from the real story player in headless Chrome at 60 frames a second on a driven clock, with each clip lasting its catalog duration: 3163 frames, no console error. Read on contact sheets (four frames a second) and in close-ups of each page: every flight lands before its line names the part, each line's moves end before the next line starts, and the frame-to-frame change shows no jump at any page turn or line change (the largest changes are the sneeze and the fall, which are meant to be sudden).
- By hand: next page in mid-flight, previous page, « Réécouter la page » and autoplay off and on each start the page from its first pose. Found and fixed here: hearing a one-line page again replayed the voice over a picture that had already finished.
- With reduced motion each line shows its end pose; the three « Mon pied ? Non. » lines show Milo looking at the part with its « ? » ring.
- The film used a stand-in for the audio element, so it does not show how the real voices start on the iPad. **Not judged by eye in motion (a film was sent to the parent), not seen on the iPad by me, not played by the child, nothing heard.**
- 138 tests pass; none of them covers the puppets.

## The games played by puppets — 8 December 2026

- Milo and the mouse in the games are now the story's puppets (README, « Puppets in the games »): the café's waiter, the pictures of « J’ai faim », « J’ai soif », « Je mange » and « Je bois », the garden's jump, dance, fall and sleep, and the body-part cards. Four sub-agents each converted one area in its own worktree; each result was read on contact sheets before it was merged, and three things were fixed at the merge (a move that ended before the move to its pose jumped back; a food caught by Milo changed size in one frame; a still figure still breathed).
- Filmed from the merged app in headless Chrome at 30 frames a second on a driven clock, no console error: café chapter 1's examples and three right answers; café chapter 3's examples and three foods dragged to Milo in « Faim ou soif ? » (he eats what he is given); garden chapter 1's examples and three rounds; garden chapter 2's examples and three rounds (the found card's part moves, the other card stays still). Each act was also filmed alone, still, moving and with reduced motion.
- The film tool's drag sends pointer events to the food itself: a mouse driven from the debugger loses the food as soon as it leaves its card, which is not how a finger behaves on the iPad.
- Not filmed in the app: giving a food in café chapters 1 and 2 (« Donne-moi », filmed as acts alone and by the sub-agent), the live café and service games' states (they need the parent's dashboard; their figures were filmed alone), « Que fait Milo ? », the handover and end screens.
- Known and left: the mouse's nibble shows her white tummy through the bite; a banana's bite barely shows; a held food or drink appears at once when Milo goes from hungry straight to eating; the mouse's raised arm crosses her whiskers for a frame or two in the dance; her feet shuffle a little there. The home screen's Milo is still the old drawing.
- **Not judged by eye in motion (a film was sent to the parent), not seen on the iPad (it could not be unlocked; the install is owed), not played by the child, nothing heard.** On the iPad, the body-part cards redraw a copied drawing every frame while a part moves; one card moves at a time, but its cost there is not measured.
- 138 tests pass; none of them covers the puppets.

## The other four stories played by puppets — 8 December 2026

- « La pomme est trop haute ! », « Pas mon fromage ! », « Milo cherche sa pomme » and « Le goûter de Milo » were rebuilt on the puppets by three sub-agents, each in its own worktree; each was read on contact sheets and close-ups before it was merged. Lines, clips and plots are unchanged. Silences were added before or after lines so that moves can finish: up to 2.3 s (the mouse's walk into the café), most between 0.4 and 1.5 s.
- Each story was filmed from the merged app in headless Chrome at 30 frames a second on a driven clock, from its first page to its last, with no console error; the sub-agents also filmed each one with reduced motion (one still picture per line) and with next page, previous page and replay clicked in the middle of a move (each page starts cleanly from its first pose).
- Both home scenes show the puppet waving. « Sur mon nez ! » still opens and plays its first pages after the merges.
- Known and left: in « Milo cherche sa pomme » his feet are behind the table, so his walk shows only as a bob, and his paw does not quite touch the banana on the shelf; in « Le goûter de Milo » the water pours into the glass from the top of the picture; in « La pomme est trop haute ! » Milo's front-on walk has wide strides, the mouse turns by flipping (a thin sliver for a frame or so) and her fall is her usual drawing tipped over; in « Pas mon fromage ! » the mouse's arm is long when she hands the glass over, the sliding cheese passes in front of Milo's face for a moment, and her two refusals use the same gesture. A bite or a sip covers part of a mouth for a moment in each story.
- Each story's timing was set from the clips' catalog durations and measured silences, not by ear.
- **Not judged by eye in motion (a film of each story was sent to the parent), not seen on the iPad (the install is owed), not played by the child, nothing heard.**
- 138 tests pass; none of them covers the puppets.

## The home-screen web app — 8 December 2026

Why: the native app is signed with a free Apple account, whose provisioning lasts seven days; on 8 December the profile had expired and Xcode had no account signed in, so nothing could be installed. The app uses no native feature beyond stored progress, so the website can be the app (README, « On the iPad without Xcode »).

- The built site was served locally (`vite preview`) and its service worker registered by hand in Chromium, since a browser tab does not register it itself (checked: no registration after loading the page).
- All 345 files were kept on the first installation. With the server stopped, the page reloaded and opened, a voice clip asked with its own hash and the menu music were served, and a clip asked with another hash or an unknown file went to the network.
- Parts of a file (`Range`), as the audio element asks for the menu music: `bytes=0-1`, `bytes=100-`, `bytes=-500` gave 206 with the right lengths; a start past the end gave 416.
- An update: a build with one file changed installed and activated, still 345 files, the old copy of the changed file gone. A build whose served file did not match its listed hash was refused and the previous version stayed in control; the clean build then installed.
- `src/lib/platform.test.ts` covers telling the home-screen app from a browser tab. 141 tests pass. Nothing tests the service worker automatically.
- In an iPad simulator (iOS 26.2, Safari's real engine), from the published site: **Share → More → Add to Home Screen** offered the name « Milo » with Milo's icon and « Open as Web App » on; the icon opened the site full screen with no Safari bars; **Parents** asked the arithmetic challenge; the app registered `sw.js` for `/monde-de-milo/` and stored 13 MB; closed and opened again, it loaded with the service worker in control, in portrait and in landscape. In the Safari tab the menu music started after a first tap (Safari showed its sound mark).
- **Not checked: a real iPad, and anything by ear** — voices in the home-screen app, opening it with no connection on the iPad, a game played through, and the child's records arriving after the parent signs in.

## The child’s name kept out of the repository — 8 December 2026

Asked by the parent: remove the child’s name and the clips that say it from the public repository, keep them locally, and leave the family’s app unchanged (README, « The child’s name »).

- The name and 25 clips (21 named ones and 4 older unprefixed ones that also said it) moved to a git-ignored pack, `public/audio/personal.json` and `public/audio/named-*.mp3`; their entries left `catalog.json` and `phrases.json`. The 25 recordings still match the hashes they had in the catalog.
- No tracked file contains the name any more (`git grep`); documents say « the child ». A test fails if a named clip returns to the tracked catalog or the two ignore rules go.
- A build without the pack, as the website's is made: no file of it contains the name or a named clip, it holds 296 clips, and the home greeting reads « Bonjour ! ».
- A build with the pack, as the iPad app's is made: served locally, the home screen greets the child by name and preloads `named-bonjour`; « Milo cherche sa pomme » loads `named-story-1`, `story-2` to `story-4`, `story-5-generic` and `named-story-6`, the same choice of lines as before, with no console error.
- 142 tests pass with the pack and without it. The named path is tested with a made-up pack.
- **Not done: the history.** Commits before this one keep the name, the clips and one commit message; removing them means rewriting and force-pushing the history, which was not asked for.
- **Not checked:** the published site after this push in a browser (only its files were searched), the app on the iPad, anything by ear. The online database stores the child's first name for signed-in parents; that is outside the repository and unchanged.

