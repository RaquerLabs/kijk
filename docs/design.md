# Kijk — learn Dutch from YouTube

*Product design and interactive prototype. Kijk turns any Dutch YouTube video into a word-by-word reading and listening lesson.*

## The idea in one line

Paste a YouTube link, watch the video, follow the Dutch transcript word by word, and click any word to see what it means in that sentence.

## Visual design

**Name.** *Kijk* is Dutch for “watch” or “look” — a word a learner hears all day.

**Mood.** A quiet reading room, not another video site. Warm paper background (#F3EEE4), ink navy text (#20242B), and one Dutch-orange accent (#E4572E) used only for the active word and primary actions. Soft teal (#2E6B66) marks grammar labels. Cards are warm white (#FFFCF6) with thin sand borders and generous corners (22–26 px).

**Type.** A bookish serif (Iowan Old Style / Palatino / Georgia) for headlines, the transcript and the word itself; a clean system sans for controls and notes. The transcript is the hero: 23 px with 1.8 line height on desktop, 20 px on mobile.

**Screens.**
- **Start:** centered hero, one oversized field, one orange Start button, one “Try a sample lesson” chip. Three small numbered principles sit below a hairline; no feature grid, no marketing noise.
- **Preparing:** one thumbnail card with three checklist steps that tick over one at a time. The 2–3 second wait reads as work being done, not a blank spinner.
- **Study:** a sticky top bar with New video, the title, and Saved words; then the player; then a paper transcript card. A slim **Stops** rail sits on the right, aligned with the top of the player. The current line is full ink, past lines drop to about a third opacity, and the active word becomes an orange pill. Everything else stays quiet.
- **Word card:** a 372 px popover anchored to the clicked word; on mobile it becomes a bottom sheet. The reading order is fixed: the word and its sound, the meaning in this sentence, the grammar note, other senses, then **Save word**.

**Motion.** Small and purposeful: a 280 ms screen fade, a 130 ms word highlight, a 170 ms card entrance, and smooth auto-scroll that yields to the reader. Nothing bounces. Auto-scroll stops the moment the learner scrolls by hand and offers **Jump to current word**.

## The experience

### 1. Start screen

One thing on the page: a large input field and a **Start** button.

- Paste a YouTube link and press Start.
- The app checks the link and looks for Dutch captions.
- If the video is new, it shows a short preparation state: *Fetching captions → Matching words to speech → Ready*.
- If the video has no Dutch captions at all, it offers to generate a transcript from the audio (slower, shown as an explicit choice).
- Processed videos are cached, so the second visit is instant.

Nothing else competes with the field. Optional settings (translation language, playback speed) live behind a small menu with sensible defaults.

### 2. Study screen

The layout follows the request: **video on top, transcript below**. On desktop the content is a centered column about 900–1000 px wide. On mobile the video stays pinned at the top while the transcript scrolls underneath.

**Video**
- Standard YouTube player controls, plus a small speed control (0.75×, 1×, 1.25×).
- The video is never downloaded or re-hosted. Playback uses the YouTube embed.

**Transcript**
- One sentence per line, large enough to tap. Words are separate clickable elements.
- The word being spoken gets a strong highlight (filled pill or thick underline).
- The current sentence is full contrast; other sentences are slightly dimmed.
- The transcript auto-scrolls so the active sentence stays in the middle third of the transcript area.
- If the learner scrolls by hand, auto-scroll pauses and a **Jump to current word** button appears. It never yanks the page away from someone who is reading ahead.

**Clicking a word**
- Single click on a word: the video jumps to the start of that word, pauses, selects the word, and opens its meaning card. Pausing is the right default because the click expresses "I want to study this".
- Pressing play or Escape closes the card and resumes.
- The card anchors next to the word; on narrow screens it becomes a bottom sheet.

**Sentence actions**
- Hovering or tapping the line shows small controls: **Play sentence** (loop the sentence) and **Translate sentence** (hidden by default, so the learner tries first).
- Optional later: auto-pause at the end of every sentence, and a "loop until I stop" mode.

### 3. The word card

The card answers four questions in order: *What am I hearing? What does it mean here? How is it built? How do I remember it?*

1. **The word as spoken** — surface form, IPA, and a play button. The play button first replays the exact snippet from the video (the learner hears the real speaker), with text-to-speech as fallback.
2. **The meaning in this sentence** — a short English gloss chosen for this context, plus a literal translation when the phrase is idiomatic.
3. **The dictionary entry** — lemma, part of speech, other common senses (collapsed). For nouns: *de/het* and plural. For verbs: principal parts and whether it is separable. For adjectives: comparative/superlative where useful.
4. **The sentence** — the video sentence with the word highlighted, its translation, and optionally one extra example.
5. **Actions** — **Save word** (adds to a vocabulary list), **I know this** (dims the word in future videos), **Copy**.

Example: the learner clicks **op** in *Ik bel je straks op.* The card explains that the verb is **opbellen** (separable): *to call (someone)*, with *op* at the end of the clause. That kind of note is the difference between a dictionary lookup and a real learning tool.

### 4. Stop points (right rail)

A thin rail sits on the right side of the study screen. It holds up to 10 stop points, each on its own line with a zero-based index and a millisecond timestamp (`0:06.432`).

- **Add:** press `Ctrl + Space` to add a stop at the current video time, or click the **+** button at the top of the rail. Each new stop becomes a new line at the bottom.
- **Replay:** press the line's index on the keyboard (`0`–`9`). `0` replays from the first line, `1` from the second, and so on. Clicking a line does the same. Replay jumps to that time and starts playing.
- **Precision:** stops are captured, stored and replayed to the millisecond. Both the player clock and every stop line show `m:ss.mmm`, and replay seeks to that exact time.
- **Delete:** click the small **×** on the line. The remaining lines renumber from 0 so the keyboard shortcuts always match what is on screen.
- **Limit:** 10 lines. The **+** button disables at ten, and `Ctrl + Space` explains the limit instead of adding.
- **Order:** lines stay in the order they were added, not sorted by time. Adding a stop does not pause or interrupt playback.

On narrow screens the rail shrinks to 54–66 px and keeps the same controls; the add button stays reachable.

## How it works

### Pipeline

1. **Get the text**
   - Prefer human-made Dutch subtitles.
   - Fall back to YouTube's auto-generated Dutch captions.
   - If neither exists, transcribe the audio with Whisper large-v3 (word timestamps on).

2. **Put a time on every word**
   - Auto-generated captions are the happy path: YouTube's auto-caption tracks (VTT with inline timestamps, or `json3` with `tOffsetMs` per word) already carry word-level timing. The transcript can sync immediately, with no audio processing. The sample lesson uses these real timings.
   - Human-made subtitles are usually timed per cue, not per word. Estimate first by splitting the cue across its words; that is instant but drifts around pauses.
   - For manual subtitles and low-quality auto timings, run forced alignment against the audio with a Dutch acoustic model (for example WhisperX with a Dutch wav2vec2 alignment model), then hot-swap the refined timings in the background.

3. **Understand the words**
   - Tokenize into words, punctuation and clitics. Dutch needs care here: *'t*, *z'n*, *da's*, *effe*, hyphenated compounds, and numbers.
   - Part-of-speech tag and lemmatize with a Dutch NLP model (spaCy `nl_core_news_lg` or Frog). Look up the lemma, not the inflected surface form.
   - Detect separable verbs (*opbellen* → *bel … op*) and reflexive verbs (*zich vergissen*).

4. **Resolve the meaning**
   - **Instant layer:** a local dictionary built from Wiktionary (Kaikki extract) and Open Dutch WordNet returns lemma, forms and main senses in milliseconds.
   - **Context layer:** when a word is clicked for the first time, an LLM receives the word, its sentence and the previous sentence, and picks the sense that fits. It returns structured data: contextual gloss, literal meaning, grammar note. The dictionary layer shows immediately; the contextual line fills in if it is not already cached.
   - Cache by hash of (video, token position, chosen sense). A second click is instant and never calls the model again.

5. **Pronunciation**
   - Prefer the audio slice of the word from the video itself, extracted once and stored as a small clip. It is the authentic voice and accent.
   - Fall back to TTS when a clean clip is not possible (word split across cues, background music).

### Stack

- **Web app:** Next.js (TypeScript) + Tailwind. Playback through the YouTube IFrame Player API. A `requestAnimationFrame` loop maps `currentTime` to the current token; no polling timer jitter.
- **Worker:** Python service with yt-dlp, faster-whisper/WhisperX and spaCy. Runs long jobs asynchronously and writes a JSON artifact per video.
- **Data:** SQLite for a single-user prototype, Postgres for a public product. Tables: videos, tokens/timings, saved words, progress per viewer.
- **Cache:** processed video + alignments + word clips, keyed by YouTube video ID and caption track.

### Constraints to respect

- Use the YouTube embed for playback and do not redistribute video. Downloading audio for alignment sits in gray territory under YouTube's terms; for a public product, check this before launch and keep only derived timing data and tiny pronunciation clips. A safer public variant is to align without keeping audio after processing.
- Some videos disable embedding. Detect this and show a clear "Open on YouTube" path instead of a broken player.
- Auto-captions mishear words, especially names, accents and code-switching. The word card should still work on the misheard token, and a later feature can let the learner correct a word for that video.
- Spoken Dutch is full of reduced forms and English loanwords. These are normal input, not errors to hide.

## Interactive prototype

The interactive prototype is in [`prototype.html`](./prototype.html). Open it in a browser; no build step or server is needed. It covers the start screen, preparation state, study screen, word cards, saved words, stop points, keyboard shortcuts, playback speed, seeking, and “replay in video”. The sample lesson is *Easy Dutch 1 — Basic Phrases from the Streets* with its real auto-caption timings; one caption error is corrected (*waren* → *warm*).

The preview player in the prototype is simulated and silent. It uses the real thumbnail and caption timings; in the real product the same overlay logic sits on the YouTube IFrame Player API. The **Watch on YouTube** link opens the real clip.

## Scope

### MVP

- Start screen with one link field.
- Captions fetch and transcript preparation with a visible status.
- Study screen: video, transcript, word-level highlighting, auto-scroll.
- Click word → seek, pause, meaning card with contextual sense, dictionary data and audio.
- Save words to one list.
- Cache processed videos and remember where the learner stopped.

### Next

- Sentence loop, auto-pause, keyboard shortcuts.
- Spaced-repetition review built from saved words.
- Word list with example sentences taken from watched videos.
- Subtitle upload for videos you own.
- Difficulty estimate and "known words" coverage per video.
- Channels and series (learn from the same show every day).
- Browser extension that opens the study screen from YouTube.

## Decisions for you

1. **Who is it for?** A personal tool for you, or a public website with accounts and many users? This changes the stack, cost and legal checks.
2. **Translation language?** English only, or also Portuguese? The card can support several, but one default keeps it focused.
3. **Build it now?** I can turn this into a working prototype in a workspace here — starting with the study screen mockup or the full paste-link-to-transcript flow.
