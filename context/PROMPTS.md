# yappwithme — Implementation Blueprint & LLM Prompts

## Project Architecture Overview

```
yappwithme/
├── public/
│   ├── icon-192x192.png
│   ├── icon-512x512.png
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── App.jsx                 # Root: mode switching, routing
│   │   ├── App.module.css
│   │   ├── IntroScreen.jsx         # First-launch tap-to-begin overlay
│   │   ├── IntroScreen.module.css
│   │   ├── QuestionDisplay.jsx     # Question text + tap handler
│   │   ├── QuestionDisplay.module.css
│   │   ├── VideoBackground.jsx     # YouTube iframe (single instance, reused)
│   │   ├── VideoBackground.module.css
│   │   ├── OfflineFallback.jsx     # Animated gradient when no internet
│   │   ├── OfflineFallback.module.css
│   │   ├── Controls.jsx            # Mute toggle, offline indicator, mode switch
│   │   ├── Controls.module.css
│   │   ├── SwipeCard.jsx           # Swipeable card for Discover Mode
│   │   ├── SwipeCard.module.css
│   │   └── ErrorBoundary.jsx
│   ├── hooks/
│   │   ├── useDatabase.js          # sql.js initialization + queries
│   │   ├── useYouTubePlayer.js     # YouTube API wrapper (single player)
│   │   ├── useNetworkStatus.js     # Online/offline detection
│   │   └── useRecommendations.js   # Embedding-based re-ranking
│   ├── context/
│   │   └── AppContext.js           # Global state (React Context)
│   ├── database/
│   │   └── schema.sql              # SQLite schema
│   ├── data/
│   │   ├── questions.json          # Generated at build time
│   │   ├── moodConfig.json         # Static mood definitions
│   │   └── songPool.json           # Generated at build time
│   ├── utils/
│   │   ├── moodEngine.js           # Weighted keyword scoring
│   │   ├── shuffleArray.js         # Fisher-Yates shuffle
│   │   ├── cosineSimilarity.js     # Embedding similarity
│   │   └── constants.js            # Mood priorities, bucket sizes
│   ├── styles/
│   │   ├── global.css
│   │   └── variables.css
│   ├── main.jsx
│   └── index.html
├── scripts/                        # Build-time Node.js scripts
│   ├── 01-parse-questions.js       # Parse questions.txt → JSON
│   ├── 02-categorize-moods.js      # Run MoodEngine, assign buckets
│   ├── 03-generate-embeddings.js   # Compute sentence embeddings
│   ├── 04-fetch-spotify-songs.js   # Get songs per mood from Spotify API
│   ├── 05-match-youtube-videos.js  # Find YouTube IDs for songs
│   ├── 06-build-database.js        # Create SQLite DB with all data
│   └── build-all.js                # Orchestrate all build scripts
├── docs/
│   └── SPECIFICATION.md
├── context/
│   └── PROMPTS.md                  # This file
├── vite.config.js
├── package.json
└── README.md
```

**Key Technology Decisions:**
- **Database:** sql.js (SQLite compiled to WASM) for client-side use
- **Build DB:** Node.js with `better-sqlite3` to generate the .db file
- **Embeddings:** `@xenova/transformers` (ONNX runtime, runs in Node at build time)
- **YouTube:** Single iframe, `loadVideoById()` for switching
- **Swipe:** Custom touch handlers (no heavy library)
- **PWA:** vite-plugin-pwa
- **State:** React Context (no Redux needed)

---

## High-Level Phases

### Phase 1: Foundation
- Project scaffolding (Vite + React + dependencies)
- SQLite schema design
- Build-time scripts for data pipeline

### Phase 2: Core Experience
- App shell + routing
- Intro screen + first-launch flow
- QuestionDisplay + tap-to-advance
- YouTube background (single iframe)
- Controls (mute, offline indicator)

### Phase 3: Modes
- Flow Mode (random order, tap to advance)
- Discover Mode (swipe cards, embeddings)
- Recommendation engine

### Phase 4: Polish
- Offline fallback (CSS gradients)
- PWA config + icons
- Animations + transitions
- Error handling + loading states

### Phase 5: Testing & Deployment
- Unit tests (MoodEngine, utils)
- Integration tests (user flows)
- E2E tests (Playwright)
- PWA testing on devices
- Deployment

---

## Iterative Chunk Breakdown (Round 1)

### Chunk 1: Project Setup + Database Schema
**Goal:** A running Vite app with SQLite database loaded in browser.

**Steps:**
1. Initialize Vite project with React template
2. Install dependencies (sql.js, react, vite-plugin-pwa)
3. Design SQLite schema (questions, songs, embeddings, preferences tables)
4. Create empty database file
5. Wire sql.js into React app (load .db file at startup)
6. Verify: App loads, can query SQLite in console

### Chunk 2: Question Pipeline (Build Scripts)
**Goal:** `questions.json` with 308 categorized questions and embeddings.

**Steps:**
1. Parse `questions.txt` into structured JSON (id, text)
2. Implement weighted MoodEngine with keyword scoring
3. Run categorization on all 308 questions
4. Generate sentence embeddings with transformers.js
5. Store questions + embeddings in SQLite DB
6. Verify: Build script runs, DB has correct data

### Chunk 3: Song Pipeline (Build Scripts)
**Goal:** 50 curated songs with YouTube video IDs in the database.

**Steps:**
1. Set up Spotify API client credentials
2. Search Spotify for 5 songs per mood bucket
3. For each song, search YouTube for matching video
4. Store songs + YouTube IDs in SQLite DB
5. Verify: DB has 50 songs with valid YouTube IDs

### Chunk 4: App Shell + State Management
**Goal:** App renders with global state, intro screen, mode switching.

**Steps:**
1. Create AppContext with reducer (questions, index, mode, mute, online, interacted)
2. Implement IntroScreen component (tap to begin, unmute)
3. Implement mode switcher (Flow / Discover)
4. Wire state to localStorage for persistence
5. Verify: App shows intro, tap advances, mode persists

### Chunk 5: Flow Mode
**Goal:** Tap anywhere to see next question with video background.

**Steps:**
1. Load questions from SQLite into context
2. Implement QuestionDisplay (centered text, mood colors)
3. Implement YouTube player (single iframe, loadVideoById)
4. Implement tap handler (debounced, advances + switches video)
5. Implement Controls (mute toggle, offline indicator)
6. Verify: Full tap-to-advance flow works

### Chunk 6: Discover Mode + Swipe
**Goal:** Swipeable cards with left/right preference tracking.

**Steps:**
1. Implement SwipeCard component (touch handlers, animations)
2. Implement swipe logic (threshold, velocity)
3. Track swipe preferences in IndexedDB
4. Update question queue based on swipes
5. Verify: Cards swipe smoothly, preferences saved

### Chunk 7: Recommendations
**Goal:** Re-rank questions based on swipe history using embeddings.

**Steps:**
1. Load embeddings from SQLite
2. Implement cosine similarity function
3. Implement preference weighting (right swipe = boost, left = deprioritize)
4. Re-sort question queue after each swipe
5. Verify: Similar questions surface after right swipes

### Chunk 8: Offline + PWA
**Goal:** Works offline with animated gradients, installable as PWA.

**Steps:**
1. Configure vite-plugin-pwa (manifest, service worker)
2. Implement OfflineFallback (CSS gradients per mood)
3. Add PWA icons
4. Test offline mode (airplane mode)
5. Test install on iOS Safari + Android Chrome

### Chunk 9: Polish
**Goal:** Animations, transitions, error states, responsive.

**Steps:**
1. Add question transition animation (fade/slide)
2. Add video crossfade or smooth switch
3. Add loading states (spinner while video loads)
4. Add error boundary + fallback UI
5. Responsive adjustments (font sizes, spacing)

### Chunk 10: Testing
**Goal:** Automated tests for critical paths.

**Steps:**
1. Unit tests for MoodEngine
2. Unit tests for cosine similarity
3. Integration tests for tap flow
4. E2E tests for Flow Mode
5. Manual PWA testing checklist

---

## Iterative Step Breakdown (Round 2) — Right-Sized Steps

Each step is 1-2 hours of focused work, testable, and builds on previous steps.

---

## PROMPTS FOR CODE-GENERATION LLM

Each prompt builds on previous prompts. No orphaned code.

---

### PROMPT 1: Project Initialization

```text
Initialize a new Vite project with React for a PWA called "yappwithme". 

Requirements:
- Use `npm create vite@latest yappwithme -- --template react`
- Install these dependencies: `react`, `react-dom`, `sql.js`, `vite-plugin-pwa`
- Install these dev dependencies: `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`
- Create the folder structure:
  - `src/components/`
  - `src/hooks/`
  - `src/context/`
  - `src/database/`
  - `src/data/`
  - `src/utils/`
  - `src/styles/`
  - `scripts/`
- Create `vite.config.js` with basic React plugin
- Create `src/main.jsx` with a simple "Hello yappwithme" render
- Create `src/App.jsx` as the root component
- Create `index.html` with viewport meta tag and title "yappwithme"
- Run `npm run dev` to verify it starts successfully on localhost:5173

Do NOT add any application logic yet. Just the scaffold.

After completing, run `npm run build` to verify the build works.
```

---

### PROMPT 2: SQLite Database Schema

```text
Design the SQLite database schema for the yappwithme app.

The app stores:
1. Questions (308 total): id, text, mood_bucket
2. Songs (50 total, 5 per mood): id, title, artist, youtube_id, mood_bucket, duration_seconds
3. Question embeddings (for recommendation): question_id, embedding (JSON array of floats)
4. User preferences (swipe history): question_id, swipe_direction (left/right), timestamp

Requirements:
- Create `src/database/schema.sql` with CREATE TABLE statements
- Create `scripts/06-build-database.js` that:
  - Uses `better-sqlite3` (Node.js package, install it)
  - Creates a new SQLite database at `public/yappwithme.db`
  - Executes the schema
  - The script should be runnable with `node scripts/06-build-database.js`
- Create `src/hooks/useDatabase.js` that:
  - Uses `sql.js` to load `public/yappwithme.db` in the browser
  - Returns a `db` object and an `isReady` boolean
  - Handles the async initialization of sql.js (WASM loading)
- Update `src/App.jsx` to use the hook and log `db` to console when ready

Run the build script to create the empty database.
Run the dev server and verify the database loads in the browser (check console).
```

---

### PROMPT 3: Parse Questions from Raw Text

```text
Parse the questions from `questions.txt` and store them in the database.

The file `questions.txt` has this format:
- A title line at the top
- Blank lines between questions
- Questions are numbered (1. 2. 3. etc)
- Questions may wrap across multiple lines
- There are 308 questions total

Requirements:
- Create `scripts/01-parse-questions.js` that:
  - Reads `questions.txt` from the project root
  - Extracts each question number and text
  - Handles multi-line questions (lines starting without a number are continuations)
  - Outputs an array of objects: `{ id: number, text: string }`
  - Saves to `src/data/questions.json`
  - The script should be runnable with `node scripts/01-parse-questions.js`
- Create a test: verify all 308 questions are parsed and each has a non-empty text
- Update `scripts/06-build-database.js` to insert parsed questions into the SQLite DB

Run the parse script, verify `src/data/questions.json` exists and has 308 entries.
Run the build script, verify the database has 308 questions.
```

---

### PROMPT 4: Mood Engine with Weighted Scoring

```text
Implement the MoodEngine that categorizes questions into mood buckets.

Mood buckets (10 total):
- reflective, playful, vulnerable, joyful, nostalgic, curious, philosophical, conversational, social, romantic

Requirements:
- Create `src/utils/moodEngine.js` with a function `categorizeQuestion(text)` that:
  - Uses weighted keyword scoring (each keyword hit adds 1 point to a mood)
  - Returns the mood with the highest score
  - On ties, uses this priority order: joyful > vulnerable > reflective > nostalgic > social > playful > curious > philosophical > romantic > conversational
  - Keywords are defined in a map (e.g., reflective: ['grateful', 'gratitude', 'lesson', 'advice'])
  - Include ALL keywords from the specification for each mood
- Create `src/utils/moodEngine.test.js` with these tests:
  - Test that "What are you grateful for?" returns 'reflective'
  - Test that "What is your favorite childhood memory?" returns 'nostalgic'
  - Test that a known question returns the expected mood
  - Test that ties are broken by priority order
- Create `scripts/02-categorize-moods.js` that:
  - Loads `src/data/questions.json`
  - Runs `categorizeQuestion` on each
  - Adds a `mood` field to each question
  - Saves updated JSON
  - Updates the SQLite database with mood assignments
  - Prints a count of questions per mood

Run the tests, verify they pass.
Run the categorize script, verify the database has mood assignments.
```

---

### PROMPT 5: Generate Question Embeddings

```text
Generate sentence embeddings for all questions to power the recommendation engine.

Requirements:
- Install `@xenova/transformers` in the project
- Create `scripts/03-generate-embeddings.js` that:
  - Loads the `all-MiniLM-L6-v2` model from Xenova/transformers
  - Loads the categorized questions from the database
  - Generates a 384-dimensional embedding for each question text
  - Stores embeddings in the SQLite database (as JSON text in the embeddings table)
  - The script should be runnable with `node scripts/03-generate-embeddings.js`
  - Print progress (e.g., "Generated embedding for question 47/308")
- Create `src/utils/cosineSimilarity.js` with a function that:
  - Takes two embedding arrays (length 384)
  - Returns cosine similarity (float between -1 and 1)
- Create `src/utils/cosineSimilarity.test.js` with tests:
  - Same embedding returns 1.0
  - Opposite embedding returns -1.0
  - Two different embeddings return a value between -1 and 1
- Update `scripts/06-build-database.js` to run the embedding generation

Note: This may take a few minutes to run. The model downloads on first use.
Run the script, verify all 308 embeddings are in the database.
```

---

### PROMPT 6: Fetch Songs from Spotify API

```text
Fetch curated songs from Spotify API for each mood bucket.

Requirements:
- Install `spotify-web-api-node` as a dev dependency
- Create a `.env` file in the project root with:
  - `SPOTIFY_CLIENT_ID=your_client_id`
  - `SPOTIFY_CLIENT_SECRET=your_client_secret`
- Create `scripts/04-fetch-spotify-songs.js` that:
  - Authenticates with Spotify using Client Credentials flow
  - For each of the 10 mood buckets, searches Spotify for tracks matching the mood vibe
  - Selects 5 tracks per mood (50 total)
  - Stores: title, artist, spotify_uri, mood_bucket
  - Saves to `src/data/songs.json`
  - Inserts into the SQLite database
  - The script should be runnable with `node scripts/04-fetch-spotify-songs.js`
  - Mood search queries:
    - reflective: "ambient piano relaxing"
    - playful: "upbeat indie fun"
    - vulnerable: "emotional acoustic sad"
    - joyful: "happy upbeat positive"
    - nostalgic: "retro lofi dreamy"
    - curious: "adventure electronic instrumental"
    - philosophical: "cinematic ambient ethereal"
    - conversational: "acoustic chill easy listening"
    - social: "soul rnb community"
    - romantic: "love songs romantic acoustic"
- Error handling: if Spotify API fails, log error and use fallback song list (hardcoded 5 per mood)
- Update `scripts/06-build-database.js` to include this step

Run the script, verify 50 songs are in the database.
```

---

### PROMPT 7: Match Songs to YouTube Videos

```text
Find YouTube video IDs for each Spotify song.

Requirements:
- Install `youtube-search-api` or use direct YouTube Data API v3
- Create a `.env` entry: `YOUTUBE_API_KEY=your_api_key`
- Create `scripts/05-match-youtube-videos.js` that:
  - Loads songs from the database
  - For each song, searches YouTube: `${song.title} ${song.artist} official audio`
  - Takes the first result's video ID
  - Verifies the video exists (optional: check duration is reasonable, > 60 seconds)
  - Updates the song record with `youtube_id`
  - If no match found, tries with just `${song.title} audio`
  - If still no match, uses a fallback YouTube ID for that mood
  - Saves updated songs to `src/data/songs.json`
  - Updates the SQLite database
  - The script should be runnable with `node scripts/05-match-youtube-videos.js`
  - Print progress: "Matched 23/50 songs to YouTube"
- Create `scripts/build-all.js` that orchestrates ALL build scripts in order:
  1. Parse questions
  2. Categorize moods
  3. Generate embeddings
  4. Fetch Spotify songs
  5. Match YouTube videos
  6. Build database
- Update `package.json` with a script: `"build:data": "node scripts/build-all.js"`

Run `npm run build:data` end-to-end. Verify the final database has:
- 308 questions with moods
- 308 embeddings
- 50 songs with YouTube IDs
```

---

### PROMPT 8: App State Management with React Context

```text
Set up global state management for the app using React Context.

State shape:
```javascript
{
  questions: [],           // Loaded from SQLite
  currentIndex: 0,
  currentMode: 'flow',     // 'flow' or 'discover'
  isMuted: true,
  isOnline: true,
  hasInteracted: false,
  isLoading: true,
  queue: [],               // Ordered list of question indices
  swipeHistory: {}         // question_id -> 'left' | 'right'
}
```

Requirements:
- Create `src/context/AppContext.js` with:
  - `AppContext` (createContext)
  - `appReducer` function handling these actions:
    - `LOAD_QUESTIONS`: sets questions array, initializes queue
    - `NEXT_QUESTION`: advances currentIndex
    - `SET_MODE`: switches between 'flow' and 'discover'
    - `TOGGLE_MUTE`: flips isMuted
    - `SET_ONLINE`: updates isOnline
    - `SET_INTERACTED`: sets hasInteracted to true
    - `SET_LOADING`: updates isLoading
    - `RECORD_SWIPE`: records swipe direction for a question, triggers queue re-sort
    - `REORDER_QUEUE`: re-sorts queue based on recommendations
  - `AppProvider` component wrapping children with context
  - `useAppContext` hook for consuming context
- Create `src/utils/shuffleArray.js` (Fisher-Yates shuffle)
- In `src/App.jsx`:
  - Wrap the app with AppProvider
  - Load questions from SQLite using useDatabase hook
  - Dispatch LOAD_QUESTIONS when data is ready
  - Add event listeners for online/offline
  - Log state changes to console for debugging
- Verify: Open browser dev tools, state updates correctly when actions are dispatched

Do NOT add UI components yet. Just the state layer.
```

---

### PROMPT 9: Intro Screen Component

```text
Create the IntroScreen component — the first thing users see.

Requirements:
- Create `src/components/IntroScreen.jsx` that:
  - Shows a full-screen overlay with:
    - App name "yappwithme" in large soft font
    - Subtitle: "Questions that spark real conversations"
    - Instruction: "Tap anywhere to begin"
  - Uses the current mood's colors (start with 'reflective' as default)
  - Animates in (fade + slight scale up) on mount
  - On tap/click anywhere on the screen:
    - Calls `dispatch({ type: 'SET_INTERACTED' })`
    - Fades out the overlay
    - After fade completes, overlay is hidden
  - Uses CSS modules for scoped styles
- Create `src/components/IntroScreen.module.css` with:
  - Full-screen overlay (position: fixed, inset: 0)
  - Centered content (flexbox)
  - Soft rounded font
  - Subtle text shadow
  - Fade-in animation on mount
  - Fade-out animation when dismissed
- Update `src/App.jsx`:
  - Conditionally render IntroScreen when `!state.hasInteracted`
  - Render a placeholder div when `state.hasInteracted` (we'll replace this later)
- Verify: Refresh page, see intro screen, tap it, it disappears
```

---

### PROMPT 10: QuestionDisplay Component

```text
Create the QuestionDisplay component — renders the current question.

Requirements:
- Create `src/components/QuestionDisplay.jsx` that:
  - Takes props: `question` (object with text and mood), `onTap` (function)
  - Displays the question text centered on screen
  - Uses mood-specific colors from `moodConfig.json`
  - Text styling:
    - Soft rounded font (use 'Comfortaa' from Google Fonts)
    - Responsive size: `clamp(1.5rem, 5vw, 3rem)`
    - White text with shadow for readability
    - Max-width: 80vw (desktop), 90vw (mobile)
    - Line-height: 1.6
    - Padding: 2rem
  - Fade-in animation when question changes (CSS keyframes)
  - Click/tap anywhere on the component triggers `onTap`
  - Uses CSS modules
- Create `src/components/QuestionDisplay.module.css` with the styling
- Update `src/index.html` to load Google Fonts (Comfortaa)
- Update `src/styles/global.css` with CSS variables for colors, transitions
- Update `src/styles/variables.css` with mood color definitions
- Update `src/App.jsx`:
  - Render QuestionDisplay with the current question from state
  - Pass `onTap` that dispatches `NEXT_QUESTION`
  - Debounce the tap (500ms minimum between taps)
- Verify: Tap advances through questions, text fades in each time
```

---

### PROMPT 11: Album Art Visual + Tiny YouTube Audio Player

```text
Replace the full-screen YouTube background with a split approach:
album art is the main visual, while a tiny YouTube player in the
corner provides audio.

Design rationale:
- Album art from Spotify is shown in a floating square frame with
  a mood-colored gradient overlay (the main visual)
- A tiny 80x80px YouTube video sits in the bottom-right corner
  just for audio playback (barely visible)
- Full-screen mood gradient sits behind everything

Build-time changes:
- Update `scripts/04-fetch-spotify-songs.js` to capture `album_art_url`
  from the Spotify API response (`track.album.images[1].url`)
- Update `src/database/schema.sql` to add `album_art_url TEXT` column
  to the `songs` table
- Update `scripts/06-build-database.js` to insert `album_art_url`
- Keep `05-match-youtube-videos.js` in the pipeline so songs still
  get YouTube IDs for the audio player
- Re-run `npm run build:data` to regenerate all data

Runtime components:

1. `src/components/BackgroundGradient.jsx` + CSS module:
   - Full-screen fixed div with `z-index: 0`
   - Shows a linear gradient using the current mood's primary/secondary
     colors at 85% opacity
   - Transitions smoothly when mood changes

2. `src/components/AlbumArtBackground.jsx` + CSS module:
   - Fixed-position square frame (random size 150-400px per question)
   - Placed at a random screen position per question (spawns differently
     each time the question changes)
   - Shows Spotify album cover art with `object-fit: cover`
   - Semi-transparent mood gradient overlay (60% opacity) on top of the
     album art — creates a "tinted glass" look (Option A — gradient wash)
   - Frame has a mood-colored 3px border and glowing box-shadow
   - `pointer-events: none` — completely unresponsive to interaction
   - Does NOT move/animate — stationary at the random position
   - Falls back to a solid gradient when no album art URL is available

3. `src/components/MiniPlayer.jsx` + CSS module (replaces VideoBackground):
   - Fixed position: `bottom: 12px; right: 12px; width: 80px; height: 80px`
   - `z-index: 15`, `border-radius: 8px`, `overflow: hidden`
   - `opacity: 0.5`, `pointer-events: none`
   - Contains the `#youtube-player` div used by useYouTubePlayer
   - Provides audio from YouTube videos in the background
   - Small enough to be unobtrusive

4. `src/hooks/useYouTubePlayer.js` (restored from original):
   - Loads YouTube IFrame API dynamically
   - Creates a single persistent YT.Player instance
   - Exposes `loadVideo(videoId, startTime)`, `setMuted(muted)`
   - Handles onReady, onError, onStateChange events
   - On video end, loops from midpoint (40% of duration)

App.jsx wiring:
- Import `BackgroundGradient`, `AlbumArtBackground`, `MiniPlayer`,
  `useYouTubePlayer`
- Load songs from `songs.json` statically
- `getSongForMood(mood, index)` finds the matching song
- When `currentIndex` changes:
  - Find song matching the question's mood
  - Pass `song.album_art_url` to `AlbumArtBackground`
  - Call `player.loadVideo(song.youtube_id, randomStartTime)`
- On intro tap: dispatch `SET_INTERACTED` + `TOGGLE_MUTE`,
  directly call `player.setMuted(false)` to unmute after user gesture
- Sync mute state: `useEffect` watches `state.isMuted`, calls
  `player.setMuted(state.isMuted)` when ready

Z-index layering:
- BackgroundGradient: z-index 0 (back)
- AlbumArtBackground: z-index 5 (middle)
- MiniPlayer: z-index 15 (foreground, tiny corner)
- QuestionDisplay: z-index 20 (text on top of everything)

Verify:
- Album art shows in a floating frame for each question
- Tapping a question changes the album art, position, and size
- The gradient wash subtly tints the album art with mood colors
- Border and glow change with mood
- Tiny YouTube video is visible in bottom-right corner
- Audio plays after tapping the intro screen (unmute on user gesture)
- Tapping through questions changes the music
- Text is always on top of everything
```

---

### PROMPT 12: Controls Component

```text
Create the Controls component — mute toggle and offline indicator.

Requirements:
- Create `src/components/Controls.jsx` that:
  - Takes props from context: `isMuted`, `isOnline`, `currentMode`
  - Renders:
    - Mute button: speaker icon (use inline SVG, no icon library yet)
      - Shows slash when muted
      - Toggles mute on click (calls `dispatch({ type: 'TOGGLE_MUTE' })`)
      - `e.stopPropagation()` to prevent triggering `nextQuestion`
    - Offline indicator: small wifi-off icon, only shown when `!isOnline`
    - Mode toggle: small button to switch between 'flow' and 'discover'
      - Dispatches `SET_MODE` action
  - Position: `absolute; bottom: 2rem; right: 2rem`
  - Icons: 24px size
  - Opacity: 0.5 default, 1.0 on hover
  - z-index: 10
- Create `src/components/Controls.module.css` with the styling
- Update `src/App.jsx`:
  - Render Controls component
  - Ensure Controls don't trigger the tap-to-advance behavior
- Verify:
  - Mute button toggles audio
  - Offline indicator appears when network is disconnected
  - Mode switcher changes the mode state
  - Clicking controls does NOT advance the question
```

---

### PROMPT 13: Offline Fallback (CSS Gradients)

```text
Implement the offline fallback with animated CSS gradients.

Requirements:
- Create `src/components/OfflineFallback.jsx` that:
  - Takes prop: `moodConfig`
  - Renders a full-screen div with animated gradient background
  - Gradient uses mood's primary and secondary colors
  - CSS animation shifts the gradient slowly (15s cycle)
  - Only renders when `!isOnline`
  - z-index: -2 (behind everything, including video)
- Create `src/components/OfflineFallback.module.css` with:
  - Keyframe animations for each mood (e.g., `@keyframes reflectiveGradient`)
  - `background-size: 400% 400%`
  - `animation: [mood]Gradient 15s ease infinite`
- Update `src/App.jsx`:
  - Render OfflineFallback conditionally
  - When offline, hide VideoBackground (or leave it hidden)
- Verify:
  - Turn off WiFi, gradient appears
  - Gradient colors match the current mood
  - Gradient animates smoothly
  - Tapping still advances questions
  - Controls still work
```

---

### PROMPT 14: Flow Mode (Complete)

```text
Wire together all components to create the complete Flow Mode experience.

Flow Mode behavior:
- Random order of questions (shuffled on first load)
- Tap anywhere to advance
- Each question has a blurred YouTube video background
- Audio plays from a random midpoint
- Mute toggle works
- Offline fallback works

Requirements:
- Update `src/App.jsx` to:
  - Initialize queue with shuffled question indices when questions load
  - In Flow Mode (`currentMode === 'flow'`):
    - Render IntroScreen (if not interacted)
    - Render VideoBackground
    - Render QuestionDisplay (centered)
    - Render Controls (bottom right)
    - Render OfflineFallback (when offline)
  - On tap: advance to next question in queue
  - When queue wraps around, reshuffle (but not immediately — maybe after a short delay)
- Add transition animation when question changes (fade out old, fade in new)
- Add a subtle mood label (optional: small text showing current mood)
- Verify the complete flow:
  1. Open app → Intro screen
  2. Tap intro → First question appears with video
  3. Tap question → Next question with new video
  4. Toggle mute → Audio on/off
  5. Go offline → Gradient appears, no video
  6. Come back online → Video resumes
  7. Go through 20+ questions → Works smoothly
```

---

### PROMPT 15a: SwipeCard Component — Basic

```text
Create the basic SwipeCard component structure.

Requirements:
- Create `src/components/SwipeCard.jsx` that:
  - Takes props: `question`, `onSwipeLeft`, `onSwipeRight`
  - Renders a card with:
    - Question text centered
    - Mood label (small text at top)
    - Rounded corners, subtle shadow
    - Fixed size: 85vw x 70vh (mobile), 400px x 500px (desktop)
    - White/cream background (not transparent — cards float over background)
  - Static positioning for now (no drag yet)
  - On click/tap: temporarily log to console which direction was "swiped"
    - Click left half = "swiped left"
    - Click right half = "swiped right"
- Create `src/components/SwipeCard.module.css` with:
  - Card container styles
  - Text styling (slightly smaller than QuestionDisplay)
  - Mood label styling
- Verify: Card renders with question text, clicking halves logs to console
```

---

### PROMPT 15b: SwipeCard Touch Drag Physics

```text
Add touch drag physics to SwipeCard.

Swipe behavior (like Bumble):
- Drag card left/right with touch or mouse
- Card rotates slightly based on drag direction (max 15deg)
- Card opacity decreases as it moves off-screen
- Threshold: if dragged > 100px, release triggers swipe
- Velocity: fast flick (> 0.5px/ms) also triggers swipe even if < 100px
- After swipe, card animates off-screen in the swipe direction (300ms)
- Next card is revealed underneath

Requirements:
- Update `src/components/SwipeCard.jsx`:
  - Add drag state: `dragStart`, `dragCurrent`, `isDragging`
  - Touch handlers:
    - `onTouchStart`: record start X, mark dragging
    - `onTouchMove`: calculate delta, update position, calculate rotation
    - `onTouchEnd`: determine if threshold/velocity met, trigger swipe or snap back
  - Mouse handlers (for desktop testing):
    - `onMouseDown`, `onMouseMove`, `onMouseUp`
    - Same logic as touch
  - Calculate:
    - `deltaX = currentX - startX`
    - `rotation = deltaX * 0.05` (degrees)
    - `opacity = 1 - Math.abs(deltaX) / 500`
  - Apply transform via inline style:
    - `transform: translateX(${deltaX}px) rotate(${rotation}deg)`
    - `opacity: ${opacity}`
  - On release:
    - If threshold/velocity met: animate off-screen, call onSwipeLeft/onSwipeRight
    - If not met: animate back to center (snap back)
  - Use CSS transitions for snap-back and off-screen animations
  - After swipe off-screen, unmount the card
- Update `SwipeCard.module.css`:
  - Add transition classes for snap-back and off-screen
  - Add `will-change: transform` for performance
- Verify:
  - Drag card left, release → card animates off-screen left, onSwipeLeft called
  - Drag card right, release → card animates off-screen right, onSwipeRight called
  - Drag slightly, release → card snaps back to center
  - Fast flick → triggers swipe even with small distance
  - Works with both touch and mouse
```

---

### PROMPT 16a: Recommendation Engine

```text
Build the recommendation engine for Discover Mode.

Requirements:
- Create `src/hooks/useRecommendations.js` that:
  - Takes: `questions`, `embeddings`, `swipeHistory`, `currentQueue`
  - Returns: `reorderedQueue`
  
Algorithm:
1. Calculate mood weights from swipe history:
   - For each mood bucket, count right swipes and left swipes
   - `moodWeight = (rightSwipes - leftSwipes) / totalSwipesForMood`
   - Normalize weights to range [-1, 1]
   - If no swipes for a mood, weight = 0

2. For each question in the remaining queue:
   - Get its embedding
   - Calculate similarity to all right-swiped questions' embeddings
   - `similarityBoost = max(similarity_to_any_right_swipe) * 0.5`
   - Calculate similarity to all left-swiped questions' embeddings
   - `similarityPenalty = max(similarity_to_any_left_swipe) * 0.3`
   - `moodBonus = moodWeight[question.mood] * 0.2`
   - `finalScore = similarityBoost - similarityPenalty + moodBonus`

3. Sort remaining queue by finalScore (descending)
4. Return the sorted queue

- Create `src/utils/cosineSimilarity.js`:
  - Function `cosineSimilarity(a, b)` where a and b are arrays of floats
  - Returns float between -1 and 1
  - Handle edge cases: zero vectors, different lengths
- Create `src/utils/cosineSimilarity.test.js`:
  - Test identical vectors → 1.0
  - Test orthogonal vectors → 0.0
  - Test real embeddings from database
- Verify:
  - Mock swipe history with 3 right swipes on reflective questions
  - Next queue should have reflective questions at the top
  - Mock left swipe on playful questions
  - Playful questions should be near the bottom
```

---

### PROMPT 16b: Discover Mode Wiring

```text
Wire together Discover Mode with swipe cards and recommendations.

Requirements:
- Update `src/App.jsx`:
  - In Discover Mode (`currentMode === 'discover'`):
    - Render SwipeCard with current question
    - Render Controls (mute, mode toggle, offline)
    - Render VideoBackground (reuse existing)
    - Render OfflineFallback (when offline)
    - Stack 2 cards: current (interactive) and next (visible underneath)
  - On swipe right:
    - Dispatch `RECORD_SWIPE` with `{ questionId, direction: 'right' }`
    - After animation, dispatch `NEXT_QUESTION`
    - Then dispatch `REORDER_QUEUE`
  - On swipe left:
    - Dispatch `RECORD_SWIPE` with `{ questionId, direction: 'left' }`
    - After animation, dispatch `NEXT_QUESTION`
    - Then dispatch `REORDER_QUEUE`

- Update `src/context/AppContext.js`:
  - Add action `RECORD_SWIPE`:
    - Save to `swipeHistory` object: `{ [questionId]: 'left' | 'right' }`
  - Add action `REORDER_QUEUE`:
    - Call `useRecommendations` with current state
    - Replace `queue` with reordered version
    - Keep `currentIndex` pointing to the same question (so we don't jump)
    - If queue is empty, reset to initial shuffled order

- Update `src/components/Controls.jsx`:
  - Show swipe hint: "Swipe right for more like this" (subtle, fades after first swipe)

- Verify:
  - Switch to Discover Mode
  - Swipe right on a question
  - Next card appears
  - Queue is re-ranked (check console logs or state)
  - Subsequent questions match the swiped preference
  - Swipe left deprioritizes similar questions
```

---

### PROMPT 17: PWA Configuration

```text
Configure the app as a Progressive Web App.

Requirements:
- Install `vite-plugin-pwa`
- Update `vite.config.js`:
  - Add VitePWA plugin
  - Configure manifest:
    - name: "yappwithme"
    - short_name: "yappwithme"
    - description: "Questions that spark real conversations"
    - theme_color: "#2c3e50"
    - background_color: "#1a1a2e"
    - display: "standalone"
    - orientation: "natural" (not locked to portrait)
    - icons: 192x192 and 512x512 (use placeholder images for now)
  - Configure workbox:
    - Cache all static assets (js, css, html, json, db)
    - Network-only for YouTube API
- Create `public/icon-192x192.png` and `public/icon-512x512.png`
  - Use simple placeholder images (solid color with "YW" text)
  - We can replace with proper icons later
- Add iOS meta tags to `index.html`:
  - `<meta name="apple-mobile-web-app-capable" content="yes">`
  - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`
- Update `src/styles/global.css`:
  - Add safe-area-inset padding for notched phones
- Verify:
  - Run `npm run build`
  - Serve `dist/` folder locally
  - Open in Chrome, check Lighthouse PWA audit
  - Check that manifest is valid
  - Check that service worker registers
```

---

### PROMPT 18: Error Handling & Edge Cases

```text
Add comprehensive error handling and edge cases.

Requirements:
- Update `src/components/ErrorBoundary.jsx`:
  - Catch React rendering errors
  - Show a friendly error screen: "Something went wrong. Tap to restart."
  - On tap, reload the page
- Add error handling to `useYouTubePlayer`:
  - If video fails to load (onError), try next song in pool
  - If all songs fail, switch to offline gradient mode
  - Show a small "video unavailable" message (optional)
- Add error handling to `useDatabase`:
  - If database fails to load, show error screen
  - If query fails, log error and use fallback data
- Add loading states:
  - Show a spinner while the first video loads
  - Show "Loading..." while database initializes
- Handle edge cases:
  - Empty question queue (shouldn't happen, but handle gracefully)
  - All questions swiped left (reset weights, start over)
  - Very slow network (timeout on video load, switch to offline)
- Verify:
  - Force an error by throwing in a component → ErrorBoundary catches it
  - Block YouTube domain in dev tools → App falls back to gradient
  - Throttle network to "Slow 3G" → App still usable
```

---

### PROMPT 19: Unit Tests

```text
Write comprehensive unit tests for utility functions.

Requirements:
- Install `vitest` and `@testing-library/react` as dev dependencies
- Configure `vite.config.js` for testing (test: { globals: true, environment: 'jsdom' })
- Create `src/utils/moodEngine.test.js`:
  - Test `categorizeQuestion` with 20+ sample questions
  - Verify each returns a valid mood
  - Verify weighted scoring (e.g., "grateful childhood memory" scores high for both, tie-breaker picks one)
  - Test edge cases: empty string, very short text
- Create `src/utils/cosineSimilarity.test.js`:
  - Test identical embeddings → 1.0
  - Test orthogonal embeddings → 0.0
  - Test opposite embeddings → -1.0
  - Test with real embeddings from the database (load 2, compare)
- Create `src/utils/shuffleArray.test.js`:
  - Test that shuffle changes order (most of the time)
  - Test that all elements are preserved
  - Test with empty array, single element
- Add `npm test` script to `package.json`
- Run all tests: `npm test`
- Verify: All tests pass
```

---

### PROMPT 20: Integration Tests

```text
Write integration tests for the main user flows.

Requirements:
- Create `tests/flow-mode.spec.js` (using Playwright or Vitest + React Testing Library):
  - Test: User opens app, sees intro, taps to begin
  - Test: User taps through 5 questions, each is different
  - Test: User toggles mute, audio state changes
  - Test: User goes offline, gradient appears
- Create `tests/discover-mode.spec.js`:
  - Test: User switches to Discover mode
  - Test: User swipes right on a question
  - Test: Next question is from a similar mood
- Setup Playwright (optional, or use Vitest + jsdom):
  - Install `@playwright/test`
  - Create `playwright.config.js`
  - Add test scripts to `package.json`
- Run integration tests
- Verify: All critical user flows are covered
```

---

### PROMPT 21: Responsive Design & Polish

```text
Polish the UI for all screen sizes and add final touches.

Requirements:
- Update `src/styles/global.css`:
  - Add responsive breakpoints:
    - Mobile: < 480px (smaller text, tighter spacing)
    - Tablet: 480-768px
    - Desktop: > 768px
  - Adjust font sizes with clamp()
  - Adjust padding and margins
- Update `QuestionDisplay`:
  - Ensure text never touches screen edges
  - Ensure text is readable on all backgrounds
- Update `Controls`:
  - On mobile, controls should be thumb-friendly (larger tap targets)
  - On desktop, controls can be smaller
- Update `VideoBackground`:
  - Ensure blur amount is appropriate for all screen sizes
  - Test on retina displays
- Add subtle animations:
  - Question text fades in/out on change
  - Mood color transitions smoothly (0.5s transition)
  - Controls fade in on hover
- Add keyboard support:
  - Spacebar or arrow keys advance question in Flow Mode
  - Left/right arrow keys swipe in Discover Mode
- Final verification:
  - Test on actual mobile device (or browser mobile mode)
  - Test on desktop
  - Check Lighthouse performance score
```

---

### PROMPT 22: Final Build & Deployment

```text
Prepare the app for production deployment.

Requirements:
- Run `npm run build:data` to regenerate the database with all data
- Run `npm run build` to create the production bundle
- Verify the `dist/` folder contains:
  - `index.html`
  - JS bundles (hashed filenames)
  - CSS bundles
  - `yappwithme.db` (SQLite database)
  - Icons
  - `manifest.webmanifest`
  - Service worker file
- Test the production build locally:
  - `npx serve dist`
  - Open in browser
  - Verify all features work (intro, questions, video, mute, offline)
- Deploy to Netlify:
  - Create `netlify.toml` with SPA redirect rules
  - Drag and drop `dist/` folder to Netlify
  - Verify HTTPS is enabled
  - Test PWA install on mobile
- Create `README.md` with:
  - Project description
  - Setup instructions
  - Build instructions
  - Deployment instructions
- Final checklist:
  - [ ] App installs as PWA on iOS
  - [ ] App installs as PWA on Android
  - [ ] Offline mode works
  - [ ] All 308 questions load
  - [ ] 50 songs play correctly
  - [ ] Mute toggle works
  - [ ] Flow Mode works
  - [ ] Discover Mode works
  - [ ] Swipe recommendations work
  - [ ] No console errors

Celebrate — yappwithme is live!
```

---

## Summary of Prompts

| # | Prompt | Output |
|---|--------|--------|
| 1 | Project Initialization | Vite + React scaffold |
| 2 | SQLite Schema | Database schema + build script |
| 3 | Parse Questions | questions.json from .txt |
| 4 | MoodEngine | Categorization logic + tests |
| 5 | Embeddings | Sentence embeddings for 308 questions |
| 6 | Spotify Songs | 50 songs from Spotify API |
| 7 | YouTube Match | YouTube IDs for all songs |
| 8 | App State | React Context + reducer |
| 9 | Intro Screen | First-launch overlay |
| 10 | QuestionDisplay | Centered question text |
| 11 | YouTube Player | Single iframe background |
| 12 | Controls | Mute, offline, mode toggle |
| 13 | Offline Fallback | CSS gradient backgrounds |
| 14 | Flow Mode | Complete tap-to-advance |
| 15 | SwipeCard | Touch drag + swipe |
| 16 | Discover Mode | Swipe + recommendations |
| 17 | PWA Config | Manifest + service worker |
| 18 | Error Handling | ErrorBoundary + fallbacks |
| 19 | Unit Tests | MoodEngine, similarity, shuffle |
| 20 | Integration Tests | User flow tests |
| 21 | Responsive Polish | Mobile/desktop polish |
| 22 | Build & Deploy | Production build + Netlify |

Total: 22 prompts, each 1-3 hours of implementation.

---

## Critical Dependencies Between Prompts

```
Prompt 1 ──► Prompt 2 ──► Prompt 3 ──► Prompt 4 ──► Prompt 5
   │            │            │            │            │
   ▼            ▼            ▼            ▼            ▼
Prompt 6 ◄── Prompt 7 ◄── Prompt 8 ◄── Prompt 9 ◄── Prompt 10
   │            │            │            │            │
   ▼            ▼            ▼            ▼            ▼
Prompt 11 ──► Prompt 12 ──► Prompt 13 ──► Prompt 14
                                              │
                                              ▼
Prompt 15 ──► Prompt 16 (Discover Mode)
   │
   ▼
Prompt 17 ──► Prompt 18 ──► Prompt 19 ──► Prompt 20 ──► Prompt 21 ──► Prompt 22
```

**Parallelizable:**
- Prompts 3, 4, 5, 6, 7 are build scripts — can be developed independently
- Prompts 9, 10, 11, 12, 13 are UI components — can be developed independently
- Prompts 15, 16 are Discover Mode — can wait until Flow Mode is done

**Must be sequential:**
- Prompt 8 (state) before Prompts 9-16
- Prompt 14 (Flow Mode) before Prompt 16 (Discover Mode)
- Prompt 17 (PWA) before Prompt 22 (deploy)
