# French voice workflow

**10 November 2026: the parent resumed TTS using the newly selected Milo voice, requesting a complete Session 1 regeneration and Session 2 audio.** The screen-free parent lesson remains screen-free.

## Current voice

- Approved synthetic voice: **Milo - On compte**, using its fixed reference audio and exact transcript, never a fresh design.
- Model: `openbmb/VoxCPM2`, pinned revision `7936080b41163874f38610f46f438e2c0757f9fd`.
- Reference SHA256: `4a32b269d96766276246d3240917f59f916602ceaa9f4146da7ba5cd552e6e3e`.
- Settings: reference continuation, seed 42, CFG 2, 20 steps, maximum length 250. No denoiser, automatic retries or compilation. Output uses the approved whole-clip gain adjustment, 48 kHz mono PCM16 WAV.
- GPU generation uses the supplied isolated environment and checks at least 9 GiB free VRAM. The user has now authorised the documented borrowing/restoration workflow; read the current private guide before doing so, record whether the assistant was running, and restore it only if we stopped it. The revised Session 2 batch finished on CPU with two threads and did not stop the assistant. The guide location is saved in ignored local notes.

The parent's Mac helper is installed at `~/bin/milo`. It takes exactly the French text and a local output directory. Connection, environment, reference files, raw generation records, and the separate batch entry point remain in ignored local build notes and the remote project. Infrastructure details are excluded from this public repository.

The original helper reloads the model for every call. A separate batch entry point reuses one loaded model and one prompt cache with the same pinned reference, generation settings, output guards and per-text seeds. The existing helper and reference are unchanged.

## App assets

- `public/audio/phrases.json` has 98 clip IDs, covering the original 63 unique whole utterances plus 30 new recordings. Identical transcripts may reuse an entire recording. Names are never spliced.
- All 46 previous Session 1 clips were regenerated, retaining both generic and Prénom variants. The previous MP3s, captions and catalog are backed up locally.
- The revised Session 2 adds 12 complete has/wants contrasts, two new-word introductions, six “J’ai” models, two new request models, a question and starter, and six story pages with the cheese-hat twist. Previous Session 2 clips are retained. Understanding remains touch-only; speaking remains parent-led.
- Raw WAVs and their provenance records stay local / on the generation machine. App MP3s are encoded at 128 kbps with no extra rate or loudness processing. Catalog hashes version playback URLs.
- `scripts/generate-milo-audio.py` stages a corpus through the installed helper or a validated local WAV cache. It resumes completed utterances and never writes to `public/audio` itself. Review and promote the staged assets only after checks pass.

The older Edge and Qwen workflows remain available for reference. Do not accidentally overwrite the selected Milo voice with those providers.

## The mouse’s voice — 30 November 2026

The Chapter 3 story, *Pas mon fromage !*, has a second speaker. The parent asked for a new voice for her rather than Milo’s recordings raised in pitch.

- Voice: **La souris — coquine et pétillante**, a fresh VoxCPM2 voice design from a written description (a small, high, sparkling six-year-old girl’s voice), seed 314, CFG 2, 20 steps, same pinned model revision as Milo.
- Reference transcript: “Coucou ! Moi, c’est la petite souris. J’adore le fromage ! Oh, ça sent bon ici… Tu veux jouer avec moi ?” Reference SHA256: `493225671a29e254ae1200b83df3a0e331b63a561058c69d1e8382a28b9efb17`. Never redesign it; reuse that audio and transcript for any new mouse line, as with Milo.
- Her lines are whole utterances continued from that reference: seven in the first batch, and an eighth, “Je partage.”, added the same day at the parent’s request. A second design, *douce et maligne* (seed 7), was recorded with the same lines and kept with the raw audio. Its lines measured only about three semitones above Milo’s and drifted below its own reference; the chosen voice measured about six and a half semitones above Milo and matched its reference. That was a pitch measurement, not a listening review. **The parent then listened to both and approved this voice on 30 November 2026.**
- The batch also recorded Milo’s three new story lines with his approved reference. It ran on CPU with two threads in one model load, and did not stop the live assistant. Milo’s helper, reference and the listening page were not changed.
- `catalog.json` pins her voice as `mouseVoice`. Her clips are catalogued with her voice name and are not in `phrases.json`, which remains the transcript source for Milo alone: 156 clip IDs.

## Chapter 3 speaking game — 1 December 2026

The rebuilt speaking game, *À toi de servir !*, has Milo ask a question before each of the child’s lines, and adds a joke offer.

- Seven new Milo lines, listed in `scripts/service-speaking-corpus.json`: the starter “Tu veux… ?”, “On échange !”, “Tu as faim ou tu as soif ?”, “Que fais-tu ?”, “Berk !”, “Tu veux une chaussure ?” and “Tu veux du jus de chaussette ?”. They continue from his approved reference with the usual settings. `phrases.json` now has 163 clip IDs.
- One new mouse line, “Oui, s’il te plaît.”, continued from her pinned reference; she now has nine.
- Both runs used the CPU with two threads and did not stop the live assistant. Raw output and reference hashes were verified before the MP3s were promoted.
- These eight clips were checked by hash and duration only. The parent has not yet listened to them.


## The mouse made squeakier, and « À toi de servir ! » — 1 December 2026

- After playing the story, the parent found the mouse’s voice too close to Milo’s. Both of her designs describe a young child, as Milo’s does. Three new designs were recorded for comparison (an old-lady mouse, a cartoon squeak and a whisper), together with the current voice raised four semitones and played 8% faster. **The parent chose the raised version by ear**, and asked for more volume: it sounded faint.
- `scripts/mouse-voice.py` now makes every mouse clip from its raw recording: pitch and formants up four semitones, tempo ×1.08, then loudness. Her clips already measured the same as Milo’s (about −19 LUFS) and were still heard as faint, so they are set to −16 LUFS, with a limiter at the usual peak. All nine clips were re-made; the catalog records the effect under `mouseVoice.effect`. Her reference and raw recordings are unchanged. The three unused designs are kept with the raw audio.
- One new Milo line, “À toi de servir !”, said as he hands the child his apron. It was recorded on CPU with his approved reference and added to `scripts/service-speaking-corpus.json`; `phrases.json` now has 164 clip IDs.
- The parent has heard the chosen mouse sample but not the re-made clips at their new volume, nor the new Milo line.

## The narrator, and garden chapter 1 — 2 December 2026

- The parent asked for a narrator: a voice that asks about the scene (« Que fait Milo ? ») and gives the speaking games' hints, which Milo used to say himself. Three VoxCPM2 voice designs were recorded with the same four sample lines: a gentle storyteller, a bright teacher and a warm man. **The parent chose the teacher, « La maîtresse enjouée », by ear.** Seed 33, CFG 2, 20 steps, the pinned model revision. Reference transcript: “Dans le jardin, il y a un petit ourson. Il s’appelle Milo. Regarde bien… Qu’est-ce qu’il fait ? À toi de jouer !” Reuse that reference for any new narrator line; never redesign it.
- 47 narrator lines (`scripts/narrator-corpus.json`): the garden's orders and sentences for Milo and the mouse, « Que fait Milo ? », « À toi de parler ! », the starter « Milo… », two story lines, and her own copies of every hint in the café speaking games. Milo keeps his clips for what he says in character.
- 15 new Milo lines (`scripts/garden-corpus.json`) and 8 new mouse lines (`scripts/garden-mouse-corpus.json`, through `scripts/mouse-voice.py`). `phrases.json` now has 179 clip IDs.
- One CPU batch with two threads, without stopping the live assistant. Before the voice was chosen, speech recognition (Whisper small, run on the Mac) was used to catch cut or wrong words in the three samples; the chosen voice's lines all came back as written.

## Garden chapter 2, « Où est mon nez ? » — 5 December 2026

- 15 Milo lines (`scripts/body-corpus.json`) and the same 15 in the mouse's voice (`scripts/body-mouse-corpus.json`, through `scripts/mouse-voice.py`): « Où est… ? », « C’est… ! » and « Oui ! C’est… ! » for *ma tête, ma main, mon pied, mon nez, mon ventre*. One CPU batch, without stopping the live assistant; Milo's approved reference at seed 42, the mouse's at seed 314.
- **« ma main » may be heard as « maman ».** Whisper small wrote « maman » for five of the six hand lines. Second takes (seed 101) of those six did no better by its measure (it found « maman » the likelier wording in all twelve takes), so the first takes are installed and the second are kept with the raw audio. Whisper is not a good judge here: on the Mac's own French voices it told the two apart for one voice only. **The parent has to judge these six lines by ear.**

## Garden chapter 2's story, « Sur mon nez ! » — 5 December 2026

- 15 lines from `scripts/ladybird-corpus.json`: 9 for Milo, 5 for the narrator, 1 for the mouse (through `scripts/mouse-voice.py`). Two lines are reused from earlier: « Je dors. » and « Merci ! ». One CPU batch; five lines got a second take (seed 101) because they looked risky: the laugh, the sneeze and the three with « ma main ».
- Whisper heard the second takes of « Hi hi hi ! Sur mon ventre ! » and « Sur ma main ! » as written, and those are installed. « Atchoum ! » is the first take (« Attchoum », 0.8 s; the second was twice as long). **« Ma main ? Non. » was heard as « Maman, non » in both takes**; the first is installed and has to be judged by ear. « coxinelle » and « Milo d’Or » are Whisper's spellings of the right sounds. `phrases.json` now has 213 clip IDs.

