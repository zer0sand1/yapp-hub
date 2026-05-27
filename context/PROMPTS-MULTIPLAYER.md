# yappwithme — Multiplayer Game Implementation Blueprint

## Overview

Replace the solo Flow/Discover experience with a multiplayer conversation game.
Two modes: **Pass & Play** (same device) and **Play Remotely** (WebSocket).
Questions are organized into 3 intimacy tiers that unlock progressively.
A bottle-spin mechanic randomly selects the next answerer. Number scroller
picks which question to ask. Max 3 passes per player per game.

## Architecture

```
yappwithme/
├── src/
│   ├── components/
│   │   ├── App.jsx                     # Root: routes between Landing, Game, Summary
│   │   ├── App.module.css
│   │   ├── ErrorBoundary.jsx           # Keep unchanged
│   │   ├── OfflineFallback.jsx         # Keep unchanged (no video logic)
│   │   ├── LandingScreen.jsx           # "Play Remotely" / "Pass & Play" choice
│   │   ├── LandingScreen.module.css
│   │   ├── NameEntry.jsx               # Player name entry for either mode
│   │   ├── NameEntry.module.css
│   │   ├── NumberScroller.jsx          # Scrollable number picker (iOS-wheel style)
│   │   ├── NumberScroller.module.css
│   │   ├── BottleSpin.jsx              # Name cycling animation + selection
│   │   ├── BottleSpin.module.css
│   │   ├── QuestionCard.jsx            # Question text + current player name
│   │   ├── QuestionCard.module.css
│   │   ├── TierProgression.jsx         # "Going Deeper?" modal
│   │   ├── TierProgression.module.css
│   │   ├── SessionSummary.jsx          # End-of-session stats per player
│   │   ├── SessionSummary.module.css
│   │   ├── BackgroundGradient.jsx      # Adapted: use tier colors, not mood colors
│   │   ├── BackgroundGradient.module.css
│   │   ├── Lobby.jsx                   # Remote: create/join room, player list
│   │   └── Lobby.module.css
│   ├── context/
│   │   └── GameContext.jsx             # Replaces AppContext — multiplayer state
│   ├── hooks/
│   │   ├── useDatabase.js              # Keep (maybe trim)
│   │   └── useWebSocket.js             # New: WebSocket connection lifecycle
│   ├── data/
│   │   ├── questions.json              # Updated: ~383 questions with tier field
│   │   ├── tierConfig.json             # New: 3-tier color palettes + metadata
│   │   └── moodConfig.json             # Keep for mood accent dots on cards
│   ├── utils/
│   │   ├── shuffleArray.js             # Keep unchanged
│   │   └── tierClassifier.js           # New: build-time tier assignment from mood
│   ├── styles/
│   │   ├── global.css                  # Update: tier color variables
│   │   └── variables.css               # Update: add tier color tokens
│   └── main.jsx
├── scripts/
│   ├── 01-parse-questions.js           # Keep (already done)
│   ├── 02-categorize-moods.js          # Keep (already done)
│   ├── 03-generate-embeddings.js       # Keep (no longer needed but harmless)
│   ├── 04-fetch-spotify-songs.js       # Keep (no longer needed)
│   ├── 05-match-youtube-videos.js      # Keep (no longer needed)
│   ├── 06-build-database.js            # Update: remove song/embedding tables
│   ├── build-all.js                    # Update: simplified pipeline
│   └── 07-tag-tiers.js                 # New: assign tier + add Jackie Luo questions
├── server/                             # New: WebSocket relay server
│   ├── package.json                    # Separate: ws dependency only
│   ├── index.js                        # Server entry point
│   └── roomStore.js                    # In-memory room state management
├── context/
│   ├── CONTEXT.md                      # Domain glossary
│   ├── PROMPTS.md                      # Original solo prompts (historical)
│   └── PROMPTS-MULTIPLAYER.md          # This file
└── public/
    └── yappwithme.db                   # Regenerated with tier data
```

## Removed Files (from original app)

- `src/components/AlbumArtBackground.jsx` + `.module.css`
- `src/components/MiniPlayer.jsx` + `.module.css`
- `src/components/Controls.jsx` + `.module.css`
- `src/components/ModePicker.jsx` + `.module.css`
- `src/components/SwipeCard.jsx` + `.module.css`
- `src/components/ParticalBurst.jsx` + `.module.css`
- `src/components/IntroScreen.jsx` + `.module.css`
- `src/components/QuestionDisplay.jsx` + `.module.css`
- `src/hooks/useYouTubePlayer.js`
- `src/hooks/useRecommendations.js` (or computeRecommendations)
- `src/utils/cosineSimilarity.js` + test
- `src/utils/moodEngine.js` (moved to build-time only in scripts/)

## Game State Shape (GameContext)

```javascript
{
  mode: null,                     // 'local' | 'remote'
  phase: 'landing',               // 'landing' | 'names' | 'lobby' | 'number_pick'
                                  // | 'bottle_spin' | 'question' | 'answered'
                                  // | 'tier_prompt' | 'summary'
  players: [
    {
      id: string,
      name: string,
      passesRemaining: 3,
      answersPerTier: { 1: 0, 2: 0, 3: 0 },
      questionsAnswered: []        // question IDs
    }
  ],
  currentAnswererId: null,        // player ID currently answering
  lastAnswererId: null,           // excluded from bottle spin
  currentQuestionId: null,
  tier: 1,                        // current active tier (1, 2, or 3)
  tierUnlocked: { 1: true, 2: false, 3: false },
  questions: [],                  // full question pool from DB
  questionsRemaining: { 1: [], 2: [], 3: [] },  // arrays of question IDs per tier
  questionIndex: { 1: 1, 2: 1, 3: 1 },           // current number display per tier
  roomCode: null,                 // remote only
  isHost: false,
  connected: false,
  disconnected: false             // remote only, reconnection overlay
}
```

## Message Protocol (Remote)

All messages are JSON `{ type, payload }`:

**Client → Server:**
- `create_room` → `room_created { code }`
- `join_room { code, name }` → `room_joined { players, isHost, gameState }`
- `start_game` → `game_started`
- `select_number { number }` → `number_selected { number, playerId }`
- `bottle_spin_done { selectedPlayerId }` → `bottle_spin_result { selectedPlayerId }`
- `answer_given` → `answer_confirmed { playerId, questionId }`
- `pass_question` → `question_passed { playerId, passesRemaining }`
- `tier_decision { decision: 'deeper' | 'stay' }` → `tier_decision_broadcast`
- `end_session` → `session_ended`
- `disconnect` → `player_left { playerId }`

**Server → Client:**
- `room_created { code }` — to host
- `room_joined { players, isHost }` — to the joining client
- `player_joined { players }` — broadcast to room
- `player_left { players }` — broadcast
- `game_started` — broadcast
- `state_update { gameState }` — full state sync (on reconnect too)
- `error { message }` — validation errors

---

## PHASE 0: FOUNDATION

---

### PROMPT M-1: Project Cleanup + GameContext

```text
Clean up the old solo app and set up the multiplayer foundation.

Steps:

1. DELETE these files (no longer needed):
   - src/components/AlbumArtBackground.jsx, AlbumArtBackground.module.css
   - src/components/MiniPlayer.jsx, MiniPlayer.module.css
   - src/components/Controls.jsx, Controls.module.css
   - src/components/ModePicker.jsx, ModePicker.module.css
   - src/components/SwipeCard.jsx, SwipeCard.module.css
   - src/components/ParticleBurst.jsx, ParticleBurst.module.css
   - src/components/IntroScreen.jsx, IntroScreen.module.css
   - src/components/QuestionDisplay.jsx, QuestionDisplay.module.css
   - src/components/LoadingSpinner.jsx, LoadingSpinner.module.css
   - src/hooks/useYouTubePlayer.js
   - src/hooks/useRecommendations.js (if it exists)
   - src/utils/cosineSimilarity.js, cosineSimilarity.test.js
   - src/utils/computeRecommendations.js, computeRecommendations.test.js
   - Any test files that test removed modules

2. Check src/App.jsx imports — remove all imports of deleted files.
   If any other files import from these, clean those imports too.
   Run `npm run dev` to confirm no broken imports.

3. UPDATE src/styles/variables.css:
   - Keep: Comfortaa font, base spacing, border-radius
   - Remove: mood color variables (reflective-primary, etc.)
   - Add: tier color variables
     ```
     --tier-1-primary: #E8793E;
     --tier-1-secondary: #F5A97F;
     --tier-2-primary: #5B8DEF;
     --tier-2-secondary: #7C3AED;
     --tier-3-primary: #1E1B4B;
     --tier-3-secondary: #312E81;
     --tier-1-accent: #FDBA74;
     --tier-2-accent: #A78BFA;
     --tier-3-accent: #818CF8;
     ```

4. UPDATE src/styles/global.css:
   - Remove mood-related styles
   - Keep base reset, font, safe-area-inset
   - Add a `.tier-1`, `.tier-2`, `.tier-3` utility class that applies the primary color

5. CREATE src/data/tierConfig.json:
   ```json
   {
     "1": {
       "name": "Getting to Know",
       "label": "Tier 1",
       "primary": "#E8793E",
       "secondary": "#F5A97F",
       "accent": "#FDBA74",
       "description": "Warm, inviting, surface-level questions to break the ice"
     },
     "2": {
       "name": "Getting Deep",
       "label": "Tier 2",
       "primary": "#5B8DEF",
       "secondary": "#7C3AED",
       "accent": "#A78BFA",
       "description": "Personal questions that build connection"
     },
     "3": {
       "name": "Getting Deeper",
       "label": "Tier 3",
       "primary": "#1E1B4B",
       "secondary": "#312E81",
       "accent": "#818CF8",
       "description": "Intimate, vulnerable questions for deep bonds"
     }
   }
   ```

6. UPDATE src/components/BackgroundGradient.jsx + .module.css:
   - Accept a `tier` prop (1, 2, or 3) instead of `mood`
   - Use `tierConfig[tier].primary` and `.secondary` for the gradient
   - Keep the full-screen fixed z-index:0 behavior
   - Keep the smooth transition (0.5s) between tier changes
   - Simplify the CSS gradient animation

7. CREATE src/context/GameContext.jsx (replaces AppContext.jsx):
   ```javascript
   // State shape (see above in this document)
   // Actions:
   // - SET_MODE        — sets 'local' or 'remote'
   // - SET_PHASE       — advances the game phase
   // - ADD_PLAYER      — adds a player with name (local mode)
   // - REMOVE_PLAYER   — removes a player by id (local mode)
   // - LOAD_QUESTIONS  — sets the questions array, initializes questionsRemaining
   // - SET_CURRENT_ANSWERER — sets currentAnswererId
   // - SET_LAST_ANSWERER    — sets lastAnswererId (for bottle exclusion)
   // - RECORD_ANSWER   — adds question to player's answered list, removes from pool
   // - USE_PASS        — decrements pass count for a player
   // - UNLOCK_TIER     — sets tierUnlocked[tier] = true
   // - SET_TIER        — changes current active tier
   // - SET_ROOM_CODE   — remote only
   // - SET_IS_HOST     — remote only
   // - SET_CONNECTED   — remote only
   // - SET_DISCONNECTED — remote only
   // - SET_QUESTION_INDEX — updates the number display per tier
   // - RESET_GAME      — back to landing
   //
   // Include a useGameContext hook for consumer components.
   // Do NOT persist any state to localStorage (multiplayer state is ephemeral).
   // Wrap the app tree with GameProvider in main.jsx.
   ```

8. UPDATE src/main.jsx:
   - Import and wrap with GameProvider instead of old AppProvider
   - Render a placeholder "Hello yappwithme multiplayer" to confirm the build works

9. Run `npm run dev` and verify:
   - No console errors from missing imports
   - The app renders without crashing

Run `npm run build` to confirm a clean production build.
```

---

### PROMPT M-2: Data Pipeline — Tier Tagging + Jackie Luo Questions

```text
Augment the data pipeline to tag every question with an intimacy tier,
and merge in the Jackie Luo questions.

Steps:

1. CREATE scripts/07-tag-tiers.js that:
   - Loads `src/data/questions.json` (the existing 308 questions with moods)
   - Assigns a `tier` field (1, 2, or 3) using this mapping:
     - Tier 1: moods 'conversational', 'playful', 'social'
     - Tier 2: moods 'reflective', 'curious', 'philosophical', 'romantic', 'nostalgic'
     - Tier 3: moods 'vulnerable', 'joyful' (joyful goes to Tier 3 because it appears in deep contexts; verify with a keyword check — questions containing "grateful" or "gratitude" stay Tier 2)
   - For each question, also check the text for tier-signaling keywords:
     - Tier 1 keywords: "hobby", "favorite", "weekend", "movie", "book", "food", "travel", "fun"
     - Tier 2 keywords: "regret", "lesson", "value", "believe", "family", "friend", "goal", "dream"
     - Tier 3 keywords: "vulnerable", "insecurity", "love", "relationship", "hurt", "cry", "trauma", "regret", "death", "fear"
     Keyword hits bump tier UP (max Tier 3), they don't lower tier
   - Output updated JSON with tier field added to each question
   - Log the count per tier: "Tier 1: X questions, Tier 2: Y, Tier 3: Z"

2. ADD the Jackie Luo questions to the same pipeline:
   - Embed the three Jackie Luo question sets directly in the script:
     - "Let's Get To Know Each Other" (20 questions) → Tier 1
     - "Let's Get Deep" (25 questions) → Tier 2
     - "Let's Get Deeper" (30 questions) → Tier 3
   - For each, assign a mood by running the existing mood engine (import from src/utils/moodEngine.js or re-implement the keyword logic inline)
   - Generate IDs starting from 309 (after the existing 308)
   - Append them to the questions array before saving
   - Log: "Added 75 Jackie Luo questions"

3. RENUMBER questions per tier:
   - After all questions have tier and mood, assign a per-tier sequence number:
     - Filter by tier, map over, add `tierNumber: index + 1`
   - So each tier has its own 1..N numbering
   - This is the number players see in the scroller

4. UPDATE scripts/06-build-database.js:
   - Remove: songs table, question_embeddings table, swipe_history table
   - Remove: album_art_url, youtube_id, duration_seconds columns
   - Keep: questions table (add tier, tier_number columns)
   - The database now only has a `questions` table with:
     columns: id, text, mood, tier, tier_number
   - This is the only table. Songs, embeddings, swipe_history are gone.

5. UPDATE scripts/build-all.js:
   - Simplify to: parse → categorize → tag-tiers → build-database
   - Remove: embed, spotify, youtube steps
   - Keep a comment referencing the deprecated scripts

6. UPDATE package.json scripts if needed; keep `build:data`.

7. Run `npm run build:data` and verify:
   - questions.json has ~383 entries
   - Each entry has: id, text, mood, tier, tierNumber
   - Log shows tier distribution
   - public/yappwithme.db is regenerated with only the questions table

8. UPDATE src/hooks/useDatabase.js:
   - Simplify to only query questions from the DB
   - Remove: songs query, embeddings query
   - The hook now loads questions and returns them
   - Remove any sql.js complexity specific to old tables

9. Run `npm test` to ensure existing tests for shuffleArray still pass.
   Remove or skip tests for deleted modules (moodEngine, cosineSimilarity).
```

---

## PHASE 1: PASS & PLAY (Local Multiplayer)

---

### PROMPT M-3: Landing Screen + Name Entry

```text
Build the first two screens of the multiplayer flow: the landing choice
and the name entry screen for Pass & Play mode.

Steps:

1. CREATE src/components/LandingScreen.jsx + LandingScreen.module.css:
   - Full-screen background with tier-1 gradient (use BackgroundGradient with tier=1)
   - Two large rounded cards/buttons centered vertically:
     - "Play Remotely" — big icon/emoji (🌐) + label, on tap dispatches SET_MODE('remote'), then transitions to phase 'names' or 'lobby'
     - "Pass & Play" — big icon/emoji (📱) + label, on tap dispatches SET_MODE('local'), then transitions to phase 'names'
   - Each button has a subtle hover/press effect
   - Comfortaa font throughout
   - App name "yappwithme" in a soft large heading at the top
   - Subtitle: "Questions that spark real conversations"
   - z-index: 1 (above BackgroundGradient at z-index:0)

2. CREATE src/components/NameEntry.jsx + NameEntry.module.css:
   - Shows a heading: "Who's playing?"
   - Input field + "Add" button to add a player name
   - List of added names, each with an "X" remove button
   - Minimum 2 names — "Start Game" button is disabled until >= 2
   - "Start Game" dispatches:
     - ADD_PLAYER for each name
     - SET_PHASE('number_pick')  // start game
   - The current mode is read from context to determine behavior:
     - In local mode: one person types all names here, "Back" button goes to landing
   - A "Back" button that dispatches SET_PHASE('landing') and SET_MODE(null)
   - Passing tests:
     - Can add a name and see it in the list
     - Remove button removes the name
     - Start Game disabled with 0 or 1 players
     - Start Game enabled with 2+ players

3. UPDATE src/App.jsx:
   - Import LandingScreen and NameEntry
   - Conditional render based on `state.phase`:
     - phase === 'landing' → LandingScreen
     - phase === 'names' → NameEntry
     - default → fallback text (we'll fill this in M-4)
   - Render BackgroundGradient with `tier={state.tier}` at the root
   - Wrap everything in ErrorBoundary

4. Verify:
   - App opens → landing screen with two buttons
   - Tap "Pass & Play" → name entry screen
   - Add names → list grows, remove works
   - With 2+ names, "Start Game" becomes active
   - "Back" returns to landing
   - No console errors
```

---

### PROMPT M-4: Number Scroller Component

```text
Build the scrollable number picker that lets a player select which question
to ask next.

This is the core interaction: after someone answers, they pick a number
from the current tier's range (e.g., 1–130 for Tier 1). The number
determines which question the next player gets.

Steps:

1. CREATE src/components/NumberScroller.jsx + NumberScroller.module.css:
   - Props (or context-based):
     - `tier` (1, 2, or 3) — determines the max number from questionsRemaining
     - `onSelect(number)` — callback when a number is chosen
   - Behavior:
     - Show a vertical scrollable list of numbers (1 to N where N is the count of remaining questions in the current tier)
     - Numbers are displayed in a fixed-height window showing 5 numbers at a time (like an iOS wheel, middle one highlighted)
     - Touch/mouse drag to scroll: onTouchStart/onTouchMove/onTouchEnd
     - On release, snap to the nearest whole number with a CSS transition
     - Momentum/inertia: if released with velocity, keep scrolling for a bit then decelerate
     - The currently centered/highlighted number gets a larger font and accent color
     - "Select" button below the scroll wheel, confirms the selection
   - Visual:
     - Rounded card with semi-transparent background
     - Number font: large, bold, Comfortaa
     - Current tier accent color for the selected number
     - "Pick a number..." subtle heading above the wheel
     - The number range text: "1 – N" small below the heading
   - Passes the selected number to onSelect, which dispatches SET_PHASE('bottle_spin')

2. Implementation detail for the scroll/snap:
   - Use a container with overflow:hidden, and a list that translates vertically
   - Each number item is a fixed height (e.g., 48px)
   - Track dragStartY, dragCurrentY, calculate delta
   - On release, snap to nearest item index
   - Apply CSS transition for snap-back smoothness
   - For momentum: track last few move timestamps, calculate velocity, continue scrolling

3. UPDATE src/App.jsx:
   - Import NumberScroller
   - Add case: phase === 'number_pick' → render NumberScroller
     - Pass tier={state.tier}
     - Pass onSelect={handleNumberSelect}
     - handleNumberSelect dispatches SET_QUESTION_INDEX and SET_PHASE('bottle_spin')
   - The first time you reach number_pick, randomly select the FIRST answerer
     and set them as currentAnswererId (so the bottle spin includes them),
     then mark them as lastAnswererId for subsequent rounds,
     and EVERYONE else is eligible for the bottle spin.

4. Verify:
   - Navigate to number_pick phase → scroller renders
   - Scroll up/down, numbers move
   - Release → snaps to nearest number
   - Tap "Select" → callback fires with the number
   - With 10 remaining questions in Tier 1, scroller shows 1–10
```

---

### PROMPT M-5: Bottle Spin Animation

```text
Build the bottle spin animation that randomly selects the next answerer
from all players except the one who just answered.

Steps:

1. CREATE src/components/BottleSpin.jsx + BottleSpin.module.css:
   - Props (or context):
     - `players` — array of player objects with id and name
     - `excludeId` — the player who just answered (excluded from selection)
     - `onSelected(playerId)` — callback when animation finishes
   - Never auto-starts — waits for the user to tap a "Spin!" button
   - A "Spin!" button appears below the animation
   - On tap:
     - Names cycle rapidly in a circular/directional pattern
     - Use CSS animation with cubic-bezier for deceleration illusion
     - Duration: ~2 seconds
     - The animation visibly slows to a stop on one name
     - Highlight the winner with a scale-up + glow effect
     - "🎉 [Name]!" text appears below after selection
     - After 1.5s delay, calls onSelected(winnerId)
   - Visual:
     - Names shown in a vertical list that scrolls like a slot machine
     - Each name has a small colored dot (mood accent from context if available)
     - "Spin the bottle!" heading above
     - "Tap to spin" instruction before first spin
     - Selected name pulses with tier accent color
   - The excludeId player is simply not in the cycling list

2. Animation technique:
   - Generate an array of name elements in a container
   - On spin, apply a CSS animation that translates the container
   - Use a pre-calculated target index (random, excluding excludeId)
   - Animation ends with the target centered and highlighted
   - Alternative: use requestAnimationFrame for precise control of deceleration curve

3. UPDATE src/App.jsx:
   - Import BottleSpin
   - Add case: phase === 'bottle_spin' → render BottleSpin
     - Pass players={state.players}
     - Pass excludeId={state.lastAnswererId}
     - On selected: dispatch SET_CURRENT_ANSWERER(winnerId), then SET_PHASE('question')
   - On first round (no lastAnswererId), the first currentAnswererId is randomly set in number_pick, so bottle_spin sets lastAnswererId and selects from remaining

4. Verify:
   - BottleSpin renders with player names
   - Excluded player is not in the list
   - Tap "Spin" → names cycle → slows → stops on a winner
   - Winner is highlighted, callback fires with correct ID
   - With 3+ players, winner is never the excluded player
   - With 2 players, winner is always the non-excluded one (immediate)
```

---

### PROMPT M-6: Question Card + Game Round

```text
Build the question card that shows the selected question to the current
player, and wire up the complete round cycle: number pick → spin → question
→ answer → back to number pick.

Steps:

1. CREATE src/components/QuestionCard.jsx + QuestionCard.module.css:
   - Props:
     - `question` — the question object { text, mood, tier, tierNumber }
     - `playerName` — current answerer's name
     - `players` — all players (for the "passes" summary)
     - `onAnswered()` — callback when player taps "Answer Given"
     - `onPass()` — callback when player taps "Pass"
     - `passesRemaining` — number of passes left for this player
   - Displays:
     - Player name in large text: "**[Name]'s turn**"
     - The question number: "Question #X" (small, subtle)
     - The question text centered, large, in Comfortaa
     - A small mood accent dot (uses the question's mood color from moodConfig)
     - Tier-colored border on the card (use current tier's accent color)
     - Two buttons at the bottom:
       - "Answer Given" — primary, filled, tier-accent color
       - "Pass (X left)" — secondary, outline style, disabled if passesRemaining === 0
     - All buttons have `stopPropagation()` to prevent accidental taps
   - Visual:
     - Card centered on screen, max-width 600px, rounded corners (16px)
     - Semi-transparent background over the gradient
     - Subtle shadow
     - Fade-in animation when the card appears
   - onAnswered: dispatches RECORD_ANSWER, then SET_PHASE('number_pick') (or 'tier_prompt' if threshold met)
   - onPass: dispatches USE_PASS, puts question back in pool, then SET_PHASE('number_pick')

2. UPDATE src/App.jsx:
   - Import QuestionCard
   - Add case: phase === 'question' → render QuestionCard
     - Find the current question from state.questions by state.currentQuestionId
     - Find the current player from state.players by state.currentAnswererId
     - On answered:
       - Dispatch RECORD_ANSWER { playerId, questionId, tier }
       - Check if ALL players have >= 2 answers in current tier
         - If yes: SET_PHASE('tier_prompt')
         - If no: SET_PHASE('number_pick')
     - On pass:
       - Dispatch USE_PASS { playerId }
       - Return question to pool (add questionId back to state.questionsRemaining[tier])
       - SET_PHASE('number_pick')

3. Handle the initial number pick → spin → question flow:
   - At phase === 'number_pick', when a number is selected:
     - Find the question in state.questionsRemaining[tier] that has that tierNumber
     - Remove it from questionsRemaining
     - Set currentQuestionId
     - Set lastAnswererId = currentAnswererId (old)
     - Set the new currentAnswererId (will be set in bottle_spin's onSelected)
     - Phase transitions: number_pick → bottle_spin → question
   - For the VERY first round (no currentAnswererId yet):
     - Last answerer is null, so bottle_spin includes everyone (no exclusion)
     - The number is still picked first before the spin

4. Verify:
   - Full round cycle: number_pick → select number → bottle_spin → question card
   - Question card shows the correct player name and question text
   - "Answer Given" advances to next round (number_pick again)
   - After answering, the question is removed from remaining pool
   - Verify multiple rounds correctly iterate through the cycle
```

---

### PROMPT M-7: Pass Mechanic

```text
Flesh out the pass system: visual pass counter per player, 3-pass limit,
and pass-tracking in the UI.

Steps:

1. UPDATE the GameContext reducer to handle USE_PASS:
   - Finds the player by ID
   - Decrements passesRemaining (clamped to 0)
   - The question that was passed goes back into questionsRemaining[tier]
   - The player's totalPassesUsed counter increments (for session summary)

2. UPDATE src/components/QuestionCard.jsx:
   - The "Pass" button shows: "Pass (N left)" — N is the current player's passesRemaining
   - When passesRemaining === 0, the button is disabled and shows "No passes left"
   - Add a small icon or visual cue next to the pass count

3. ADD a small pass counter badge to each player in the game:
   - This can be a subtle overlay or a strip at the top of the screen
   - Shows each player's name and a small dot indicator:
     - Green dot = 3 passes remaining
     - Yellow dot = 1-2 passes remaining
     - Red dot = 0 passes remaining
   - The player strip appears during number_pick, bottle_spin, and question phases
   - Position: fixed top, semi-transparent, horizontal scroller if many players

4. CREATE the player strip as a separate subcomponent or inline in App.jsx:
   - Shows all players with their current pass status
   - The current answerer is highlighted with a glow/border
   - Pass dots update in real-time

5. Verify:
   - Pass button decrements from 3 → 2 → 1 → 0
   - At 0, button is disabled or hidden
   - Passed question returns to the pool (can be drawn again)
   - Player strip shows correct pass counts for all players
   - Multiple players each have independent pass counts
```

---

### PROMPT M-8: Tier Progression ("Going Deeper?")

```text
Build the tier progression system: track answers per player per tier,
show the "Going Deeper?" prompt when everyone hits the threshold,
and handle the unlock/veto flow.

Steps:

1. CREATE src/components/TierProgression.jsx + TierProgression.module.css:
   - Props:
     - `currentTier` — 1, 2, or 3
     - `nextTier` — 2 or 3 (or null if at max)
     - `players` — array of players with their answersPerTier
     - `onGoDeeper()` — callback when someone votes to go deeper
     - `onStay()` — callback when someone vetoes
   - Displays:
     - Modal overlay (semi-transparent background, centered card)
     - "Going Deeper?" heading
     - Summary: "Everyone has answered at least 2 questions in Tier [X]."
     - Per-player breakdown: show each player's name and how many they answered
     - Two buttons:
       - "Go Deeper" — primary, uses next tier's accent color
       - "Stay Here" — secondary, outline style
     - Small note: "Anyone can vote to stay. All must agree to go deeper."
   - Behavior:
     - On "Go Deeper": call onGoDeeper()
     - On "Stay Here": call onStay()
     - In local mode: one tap on either button decides for the group
     - In remote mode: each player votes, need unanimous "Go Deeper"
       (we'll handle remote voting in Phase 2; for now local only)
     - After stay: phase returns to number_pick with same tier
     - After go deeper: dispatch UNLOCK_TIER(nextTier) and SET_TIER(nextTier)
   - Visual:
     - Beautiful modal with tier gradient colors
     - Animated entrance (slide up + fade)
     - Player stats in a clean list format

2. UPDATE src/App.jsx:
   - Add case: phase === 'tier_prompt' → render TierProgression
   - After answer is recorded (in the question handler), CHECK:
     - Every player has answersPerTier[currentTier] >= 2
     - AND currentTier < 3 (not already at max)
     - If both true: SET_PHASE('tier_prompt')
     - If currentTier === 3 and threshold met: show a "keep going" option
       (stay in Tier 3, no more unlocks)
   - On stay: SET_PHASE('number_pick'), keep same tier
   - On go deeper:
     - UNLOCK_TIER(nextTier)
     - SET_TIER(nextTier)
     - SET_PHASE('number_pick')
   - After tier changes to 2 or 3, BackgroundGradient updates automatically

3. ADD a "Manual Unlock" option:
   - During number_pick or bottle_spin phase, a small gear/ menu icon in the corner
   - Tapping it shows a dropdown: "Unlock Tier 2" or "Unlock Tier 3"
   - Only visible to the host (in local mode, host = the device)
   - Dispatches UNLOCK_TIER and SET_TIER directly

4. Verify:
   - Answer 2 questions each for all players in Tier 1 → prompt appears
   - Summary shows correct answer counts
   - Tap "Stay Here" → back to number_pick, same tier
   - Answer more questions → prompt reappears after 2 more each
   - Tap "Go Deeper" → tier advances to 2, gradient changes
   - Manual unlock works from the menu
   - At Tier 3, prompt says "keep going" instead of deeper
```

---

### PROMPT M-9: Session End + Summary

```text
Build the session end flow: host menu to end, summary screen with stats,
and "Play Again" to restart.

Steps:

1. ADD a small "End Session" button in the corner:
   - Visible during number_pick, bottle_spin, and question phases
   - Small, subtle, with a stop icon (■) or gear menu
   - On tap: confirmation dialog "End the session? Everyone's progress will be saved."
   - Confirm → dispatch SET_PHASE('summary')
   - In remote mode: only host sees this button

2. CREATE src/components/SessionSummary.jsx + SessionSummary.module.css:
   - Props:
     - `players` — full player objects with answersPerTier, questionsAnswered, passesRemaining
     - `totalQuestionsAnswered` — across all players
     - `tiersReached` — the highest tier that was active
     - `onPlayAgain()` — callback to start a new session
     - `onExit()` — callback to go back to landing
   - Displays:
     - "Session Complete!" heading
     - Summary stats line: "You answered [X] questions together"
     - Per-player breakdown cards:
       - Player name
       - Questions answered per tier (Tier 1: X, Tier 2: Y, Tier 3: Z)
       - Total answered
       - Passes used
     - Highest tier reached badge
     - Two buttons:
       - "Play Again" — primary, dispatches RESET_GAME but keeps player names?
         (Actually dispatches to start a new game with same players in same mode)
       - "Exit" — secondary, dispatches RESET_GAME to landing
   - Visual:
     - Tier-3 gradient background (they made it to the deepest)
     - Clean card layout, each player row has mood accent dots

3. UPDATE src/App.jsx:
   - Add case: phase === 'summary' → render SessionSummary
   - On "Play Again":
     - Dispatch actions to reset game state but KEEP the same players and mode
     - Re-initialize questionsRemaining from the full questions pool
     - Reset all passes, answers, and tier back to 1
     - SET_PHASE('number_pick')
   - On "Exit":
     - Dispatch RESET_GAME (full reset to landing)
   - The confirmation dialog for End Session can be a simple window.confirm for now

4. Verify:
   - "End Session" button visible during gameplay
   - Tapping it shows confirmation
   - Summary shows correct stats per player
   - "Play Again" starts new game with same players
   - "Exit" returns to landing screen
```

---

### PROMPT M-10: Wire Pass & Play Complete

```text
Connect all Phase 1 components together. The full Pass & Play game flow
should work end-to-end: landing → names → number_pick → bottle_spin →
question → answer → number_pick (repeat) → tier_prompt → number_pick →
... → end_session → summary.

Steps:

1. REVIEW src/App.jsx to ensure ALL phase transitions are wired:

   ```
   'landing' → LandingScreen (buttons dispatch SET_MODE + SET_PHASE('names'))
   'names' → NameEntry (Start dispatches SET_PHASE('number_pick'))
   'number_pick' → NumberScroller (select dispatches SET_PHASE('bottle_spin'))
   'bottle_spin' → BottleSpin (selected dispatches SET_PHASE('question'))
   'question' → QuestionCard (answered → check tier → 'number_pick' or 'tier_prompt')
   'tier_prompt' → TierProgression (decision → 'number_pick')
   'summary' → SessionSummary (play again → 'number_pick', exit → 'landing')
   ```

2. Ensure the FIRST round special case works:
   - No currentAnswererId exists yet
   - Number is picked first
   - Bottle spin includes ALL players (no exclusion)
   - Selected player becomes currentAnswererId
   - Question shows for them

3. Ensure SUBSEQUENT rounds work:
   - After answering, lastAnswererId = the player who just answered
   - Next bottle spin excludes lastAnswererId
   - Phase: number_pick → bottle_spin → question → (repeat)

4. Edge cases to handle:
   - Questions pool exhausted in current tier: if no remaining questions in the tier,
     auto-advance to next tier (or show "All questions answered!" if at Tier 3)
   - All players have 0 passes remaining: the pass button is hidden/disabled
   - Only 2 players: bottle spin always picks the other person
     (but still show the animation briefly for fun)
   - Player enters the same name twice: warn but allow it

5. Visual polish:
   - Smooth phase transitions (card slide/fade)
   - Tier gradient updates smoothly when tier changes
   - The player strip stays visible across phases
   - The "End Session" button is always accessible

6. Manual test: Play a full game from start to finish:
   - Open app → landing → Pass & Play → enter 3 names → start
   - Pick a number → bottle spin → question appears for correct player
   - Answer → next round with different player
   - Play through tier 1 until all answer 2 each → "Going Deeper?" appears
   - Go deeper → tier 2 → continue
   - Play through tier 2 → deeper → tier 3
   - End session → summary shows correct stats
   - Play again → new game with same players
   - Exit → back to landing

7. Run `npm run dev` and verify no console errors during the full flow.
```

---

## PHASE 2: PLAY REMOTELY (Online Multiplayer)

---

### PROMPT M-11: WebSocket Server

```text
Build the Node.js WebSocket relay server that coordinates remote multiplayer
sessions.

Steps:

1. CREATE server/package.json:
   ```json
   {
     "name": "yappwithme-server",
     "version": "1.0.0",
     "type": "module",
     "scripts": {
       "start": "node index.js",
       "dev": "node --watch index.js"
     },
     "dependencies": {
       "ws": "^8.16.0"
     }
   }
   ```

2. CREATE server/roomStore.js:
   ```javascript
   // In-memory room storage
   //
   // Room shape:
   // {
   //   code: 'ABC123',
   //   hostConnectionId: 'uuid',
   //   players: [
   //     { id: 'uuid', name: 'Alice', connectionId: 'uuid', passesRemaining: 3,
   //       answersPerTier: { 1: 0, 2: 0, 3: 0 }, questionsAnswered: [] }
   //   ],
   //   gameState: {
   //     phase: 'lobby',     // 'lobby' | 'number_pick' | 'bottle_spin' | 'question'
   //                         // | 'tier_prompt' | 'summary'
   //     tier: 1,
   //     tierUnlocked: { 1: true, 2: false, 3: false },
   //     currentAnswererId: null,
   //     lastAnswererId: null,
   //     currentQuestionId: null,
   //     questionsRemaining: { 1: [], 2: [], 3: [] },
   //     questionIndex: { 1: 1, 2: 1, 3: 1 }
   //   },
   //   connections: Map<connectionId, WebSocket>  // not serialized
   // }
   //
   // Methods:
   // - createRoom(hostConnectionId) → room
   // - joinRoom(code, connectionId, name) → room or null
   // - getRoomByCode(code) → room or null
   // - getRoomByConnectionId(connectionId) → room or null
   // - removePlayer(roomCode, connectionId) → updated room or null
   // - removeConnection(connectionId) — cleanup on disconnect
   // - updateGameState(roomCode, partialState)
   // - deleteRoom(roomCode)
   //
   // Room codes: 6 alphanumeric uppercase characters
   // Use a Set to track active codes, regenerate if collision
   ```

3. CREATE server/index.js:
   ```javascript
   // WebSocket server on process.env.PORT || 3001
   //
   // On connection:
   // - Assign a UUID connectionId
   // - Store the ws reference in a global Map<connectionId, ws>
   //
   // Message handling (JSON { type, payload }):
   // - create_room: createRoom, send room_created { code }
   // - join_room: joinRoom, send room_joined { players, isHost, gameState }
   // - start_game: broadcast game_started to all in room, also send full state
   // - select_number: broadcast to room with the number + playerId
   // - bottle_spin_done: broadcast bottle_spin_result with selectedPlayerId
   // - answer_given: broadcast answer_confirmed, update gameState
   // - pass_question: broadcast question_passed, update gameState
   // - tier_decision: broadcast tier_decision, may update gameState
   // - end_session: broadcast session_ended
   //
   // On disconnect:
   // - Remove from room via removeConnection
   // - Broadcast player_left to room
   // - If room has 0 players, delete room after 60s timeout
   // - If host disconnects, assign new host to the next player
   //
   // Health check: respond to ping/pong, close stale connections after 30s no response
   ```

4. Message protocol (define as a comment or constants):
   - All messages are JSON with `type` and `payload` fields
   - See the protocol section at the top of this document for the full protocol
   - Validate incoming messages: unknown types are ignored, missing fields log a warning
   - Server never sends question text — only question IDs. Clients resolve text from their local DB.

5. Run the server:
   ```
   cd server && npm install && npm run dev
   ```
   Verify with wscat or a simple test script:
   - Connect two clients
   - Create room on client 1 → get code
   - Join room on client 2 with code
   - Verify both receive player_joined
   - Start game → both receive game_started

6. Add a health endpoint (HTTP on the same port):
   - `GET /health` returns `{ status: 'ok', rooms: 3 }`
   - Use Node's built-in http.createServer alongside the ws server
   - This is useful for deployment health checks on Railway/Render
```

---

### PROMPT M-12: Remote Lobby (Create/Join Room)

```text
Build the lobby UI for remote multiplayer: create room, join room,
player list, and start game.

Steps:

1. UPDATE src/components/LandingScreen.jsx:
   - "Play Remotely" now dispatches SET_MODE('remote') and SET_PHASE('lobby')
   - Remove the automatic name entry for remote mode

2. CREATE src/components/Lobby.jsx + Lobby.module.css:
   - Two states: "Create" view and "Join" view
   - Default shows two options:
     - Large "Create Room" button → creates room via WebSocket
     - "Join Room" button → shows code input field
   - Create Room flow:
     - Send create_room via WebSocket
     - On room_created response: show room code in large display text
     - Show the shareable link: `yappwithme.app/join/${code}`
     - Show "Share this code with your friends" subtitle
     - A "Copy Code" button that copies to clipboard
     - Player list updates as people join (shows names with "connected" dots)
     - "Start Game" button appears (host only), enabled when >= 1 other player joined
     - When a player joins, show a brief animation/notification
   - Join Room flow:
     - Input field for 6-character code (uppercase, auto-format)
     - "Join" button → sends join_room with the code
     - Name input appears after code accepted:
       - "Enter your name" input field
       - "Join Game" button → sends join_room { code, name }
     - On room_joined: transition to lobby (as a non-host)
     - Show player list, "Waiting for host to start..." message
     - When host starts game: transition to number_pick
   - Visual:
     - Tier-1 gradient background
     - Clean card layout
     - Each player in the list has a small colored dot (mood-accent colored)
     - Room code displayed in a large monospace font for clarity

3. UPDATE src/App.jsx:
   - Add case: phase === 'lobby' → render Lobby
   - The Lobby needs access to the WebSocket hook for send/receive
   - When game_started is received: SET_PHASE('number_pick')
   - When player_left is received: update players in context

4. Verify (with the server running):
   - Open two browser tabs
   - Tab 1: Play Remotely → Create Room → see code
   - Tab 2: Play Remotely → Join Room → enter code → enter name → joins
   - Tab 1 shows both players in the list
   - Start Game → both tabs transition to number_pick
   - Disconnect tab 2 → tab 1 shows player_left notification
```

---

### PROMPT M-13: useWebSocket Hook

```text
Build the WebSocket client hook that manages connection lifecycle,
message routing, and state synchronization.

Steps:

1. CREATE src/hooks/useWebSocket.js:
   ```javascript
   // Hook: useWebSocket(url)
   // Returns: { send, isConnected, reconnect }
   //
   // Behavior:
   // - Connects to the WebSocket server on mount
   // - Automatically reconnects on disconnect (exponential backoff: 1s, 2s, 4s, 8s, max 30s)
   // - Maintains a queue of messages sent while disconnected (send on reconnect)
   // - Parses incoming JSON messages
   // - Calls a dispatch function for each message type
   // - Handles ping/pong keepalive
   // - Closes on unmount (component cleanup)
   //
   // The hook takes a `dispatch` function as a parameter.
   // Incoming messages are mapped to GameContext actions:
   // - room_created → SET_ROOM_CODE + SET_IS_HOST(true)
   // - room_joined → SET_PLAYERS + SET_IS_HOST(isHost) + SET_CONNECTED
   // - player_joined → SET_PLAYERS
   // - player_left → SET_PLAYERS
   // - game_started → SET_PHASE('number_pick') + state sync
   // - state_update → full state replacement
   // - number_selected → update currentQuestionId + phase transition
   // - bottle_spin_result → SET_CURRENT_ANSWERER + phase transition
   // - answer_confirmed → RECORD_ANSWER
   // - question_passed → USE_PASS
   // - tier_decision → UNLOCK_TIER / SET_TIER
   // - session_ended → SET_PHASE('summary')
   //
   // URL: In dev, connect to ws://localhost:3001
   // In production, connect to the deployed server URL (configurable via env var)
   ```

2. The hook should expose `send(type, payload)`:
   ```javascript
   const send = (type, payload) => {
     if (ws.readyState === WebSocket.OPEN) {
       ws.send(JSON.stringify({ type, payload }));
     } else {
       // Queue the message; send when connection reopens
       messageQueue.push({ type, payload });
     }
   };
   ```

3. UPDATE src/App.jsx:
   - Import useWebSocket
   - When mode === 'remote': initialize the hook, pass the game dispatcher
   - When mode === 'local': don't initialize the hook (it's null/undefined)
   - Game actions in remote mode go through both:
     a) Local dispatch (for immediate UI update)
     b) WebSocket send (to broadcast to server)
     - Wrap sends in a helper that checks mode first
   - The WS_URL can be:
     - In dev: `import.meta.env.VITE_WS_URL || 'ws://localhost:3001'`
     - In build: set via VITE_WS_URL env var at build time

4. Handle disconnection gracefully:
   - When WebSocket closes unexpectedly:
     - Dispatch SET_DISCONNECTED(true)
     - Show a "Reconnecting..." overlay (can use a simple component or inline)
     - On reconnect: server sends full state_UPDATE → dispatch replaces state
     - Hide overlay
   - When WebSocket closes intentionally (component unmount): do nothing special

5. Verify:
   - With server running, connect two clients
   - Send a message from client 1 → client 2 receives it
   - Kill the server → "Reconnecting..." overlay appears on both
   - Restart the server → clients reconnect, overlay disappears
   - All game actions sync between clients
```

---

### PROMPT M-14: Wire Remote Multiplayer

```text
Connect all components through the WebSocket layer. The full remote
multiplayer flow works end-to-end.

Steps:

1. UPDATE src/App.jsx for remote mode:

   Phase transitions in remote mode:
   - Phase changes are BROADCAST, not decided locally
   - When a player picks a number: send select_number → server broadcasts number_selected
   - All clients receive number_selected → update state + transition to bottle_spin
   - BottleSpin spin result is sent to server → server broadcasts bottle_spin_result
   - All clients show the same winner → transition to question together

   Role-based visibility:
   - Only the CURRENT ANSWERER sees the question text on their device
   - Other players see: "Waiting for [Name] to answer..." with a pulsing animation
   - This preserves the "in-person" feel — you can't read the question before your turn
   - The player strip still shows all players and their pass counts
   - BottleSpin: only the person who triggered it (the last answerer) can tap "Spin"
     Others see the animation play automatically

2. Implement role-based rendering in QuestionCard:
   - Pass a `isCurrentPlayer` boolean prop
   - If true: show the question text, "Answer Given" and "Pass" buttons
   - If false: show a "waiting" state with the player's name and a subtle animation

3. Implement role-based rendering in BottleSpin:
   - Pass a `canSpin` boolean prop (true for the last answerer, false for others)
   - If canSpin: show the "Spin!" button
   - If !canSpin: show "Waiting for [Name] to spin..." auto-play the animation
     when the bottle_spin_result is received

4. Implement role-based rendering in NumberScroller:
   - Pass a `canPick` boolean prop (true for the last answerer)
   - If canPick: show the scroll wheel and "Select" button
   - If !canPick: show "Waiting for [Name] to pick a number..."

5. Tier progression in remote mode:
   - When the threshold is met, show TierProgression to ALL players
   - Each player votes independently: send tier_decision to server
   - Server tracks votes: need unanimous "deeper" to unlock
   - Server broadcasts tier advancement when unanimous
   - If anyone votes "stay", server broadcasts stay result and resets counter

6. Sync the entire question pool:
   - The host's game state is authoritative
   - When game starts, host sends questionsRemaining arrays to server
   - (Actually this is tricky since questions need to be sent once)
   - Better approach: server sends questions once at game start as part of game_started
   - Or: each client already has the same questions.json from the build

7. Edge cases in remote mode:
   - If current answerer disconnects mid-question:
     - Skip their turn, put question back, pick next player via spin
   - If host disconnects during game:
     - Promote the next player to host (they get "End Session" control)
   - If only 1 player remains: show "Waiting for players..." pause state
     - If no one reconnects in 60s, auto-end session
   - All pass votes and tier decisions use the player's connectionId for identity

8. Verify (with server running):
   - Full remote game: two devices (or browser tabs)
   - Player A picks number → both see bottle spin → Player B selected → Player B sees question
   - Player B answers → Player A picks next number → etc.
   - Pass: Player B passes → count decrements, new number pick
   - Tier progression: both see the prompt, both vote → unlocks
   - Role-based visibility: only current answerer sees question text
   - End session: host ends → both see summary
   - Disconnect during game → reconnection overlay → state restores
```

---

## PHASE 3: POLISH + TESTING

---

### PROMPT M-15: Edge Cases + Error Handling

```text
Handle all edge cases and error states for both local and remote modes.

Steps:

1. ErrorBoundary + Global error states:
   - Keep src/components/ErrorBoundary.jsx unchanged
   - Ensure it catches rendering errors and shows a "Something went wrong. Tap to restart."
   - On database load failure: show "Failed to load questions. Please refresh."
     with a retry button

2. Question pool exhaustion:
   - If questionsRemaining[tier] becomes empty during a game:
     - If tier < 3: auto-advance to next tier (with a brief notification)
     - If tier === 3: show "All questions answered in this tier!"
       - Offer to reshuffle Tier 3 questions (danger: repeats?)
       - Or end the session automatically
   - In the NumberScroller, if the tier has 0 remaining questions:
     - Disable "Select", show "No questions remaining in this tier"

3. All passes exhausted:
   - A player with 0 passes remaining cannot pass anymore
   - The pass button is disabled with "No passes left" text
   - They must answer the question

4. 2-player bottle spin special case:
   - With exactly 2 players, the bottle spin always selects the other player
   - Skip the animation and auto-select (or show a very quick 1-cycle animation for fun)
   - The excluded player is always the one who just answered

5. Remote mode disconnection:
   - CREATE a reconnection overlay component:
     - Shows a pulsing "Reconnecting..." message
     - Tier-colored gradient background
     - Fades out automatically on reconnection
   - If disconnected for > 60s (server-side timeout), remove from room
     - Other players see "X disconnected" notification
     - Game continues without them

6. Remote mode late join:
   - If a player disconnects and reconnects within 60s, they rejoin the room
   - Server sends full state_update on reconnection
   - The reconnecting client replaces their entire game state with the server state
   - If their turn was during the disconnect, it gets reassigned (clean slate)

7. Browser refresh:
   - In local mode: game state is lost (design choice — it's a party game)
   - In remote mode: reconnect via WebSocket → server sends state_update
   - The reconnecting client gets full game state, picks up where they left off
   - If they were the current answerer, their turn is still active

8. All players pass the same question:
   - If a question keeps getting passed (all players use a pass on it), it stays in the pool
   - Eventually it gets answered (someone runs out of passes)
   - No special handling needed — the pass mechanism naturally resolves this

9. Verify each edge case with manual testing:
   - Play through all questions in a tier → auto-advance
   - Use all 3 passes → pass button disabled
   - 2-player game → bottle spin auto-selects
   - Kill WebSocket → reconnection overlay → restore
   - Refresh remote game page → reconnect → state restores
```

---

### PROMPT M-16: Testing

```text
Write unit, integration, and WebSocket tests for the multiplayer game.

Steps:

1. UNIT TESTS — Game state reducer:
   - CREATE src/context/GameContext.test.js or __tests__/GameContext.test.js
   - Test each reducer action:
     - SET_MODE transitions correctly
     - ADD_PLAYER adds a player with correct defaults
     - REMOVE_PLAYER removes by id
     - LOAD_QUESTIONS initializes questionsRemaining correctly per tier
     - RECORD_ANSWER moves question from remaining to answered, increments per-player counter
     - USE_PASS decrements passes, returns question to pool
     - UNLOCK_TIER flips the boolean
     - SET_TIER updates current tier
     - RESET_GAME returns to initial state
   - Test edge cases:
     - RECORD_ANSWER when question is not in remaining (should no-op)
     - USE_PASS when passesRemaining is 0 (should no-op)
     - ADD_PLAYER with empty name (should no-op or trim)
     - LOAD_QUESTIONS with empty array

2. UNIT TESTS — NumberScroller logic:
   - Test snap calculation: drag exactly 2 item heights → snaps to index +2
   - Test inertia: fast drag → continues scrolling, then decelerates
   - Test boundary: can't scroll past item 0 or item N-1

3. UNIT TESTS — tier threshold:
   - Test: all players have < 2 answers → isThresholdMet returns false
   - Test: all players have >= 2 → returns true
   - Test: one player has 2, another has 1 → returns false
   - Test: at Tier 3, threshold returns true but no next tier available

4. INTEGRATION TESTS — Pass & Play full flow:
   - CREATE __tests__/PassAndPlay.test.jsx
   - Render App with GameProvider
   - Simulate: landing → select Pass & Play → add 2 names → start game
   - Simulate: pick a number → bottle spin → see question
   - Simulate: the next round picks the other player
   - Simulate: 2 answers each → tier prompt → go deeper
   - Use vitest + React Testing Library

5. INTEGRATION TESTS — Remote mode (mock WebSocket):
   - CREATE __tests__/RemoteGame.test.jsx
   - Mock the WebSocket with a fake server
   - Simulate: create room → receive code → join → game starts
   - Simulate: state sync messages
   - Simulate: full game round via message passing

6. TEST the tier classifier in the data pipeline:
   - Test that the tier assignments for known questions are correct
   - "What is your favorite movie?" → Tier 1
   - "What is your biggest regret?" → Tier 3
   - "Who has had the most positive impact on your life?" → Tier 2

7. Run all tests:
   - `npm test` — all unit and integration tests pass
   - Test data pipeline: `npm run build:data` succeeds without errors
   - Build: `npm run build` produces a clean dist/

8. Update package.json test script if needed:
   - Should run vitest with jsdom environment
   - Ensure all tests pass before final verification
```

---

## Summary of Prompts

| # | Prompt | Output |
|---|--------|--------|
| M-1 | Project Cleanup + GameContext | Clean app, tier colors, GameContext |
| M-2 | Tier Tagging + Jackie Luo Questions | 383 questions with tier field, rebuilt DB |
| M-3 | Landing + Name Entry | Two-mode landing screen, name entry |
| M-4 | Number Scroller | Scrollable iOS-wheel number picker |
| M-5 | Bottle Spin Animation | Name cycling + random selection |
| M-6 | Question Card + Game Round | Full round cycle (pick → spin → ask → answer) |
| M-7 | Pass Mechanic | Pass counter, 3-per-player limit |
| M-8 | Tier Progression | "Going Deeper?" prompt + unlock |
| M-9 | Session End + Summary | End button, stats summary, replay |
| M-10 | Wire Pass & Play | Complete local multiplayer flow |
| M-11 | WebSocket Server | Node.js + ws relay with rooms |
| M-12 | Remote Lobby | Create/join room UI |
| M-13 | useWebSocket Hook | Client connection + message routing |
| M-14 | Wire Remote Multiplayer | Complete remote multiplayer flow |
| M-15 | Edge Cases + Error Handling | Reconnection, exhaustion, fallbacks |
| M-16 | Testing | Unit, integration, WebSocket tests |

## Critical Dependencies

```
M-1 ──► M-2 ──► M-3 ──► M-4 ──► M-5 ──► M-6 ──► M-7 ──► M-8 ──► M-9 ──► M-10
                                                                    │
                                                                    ▼
                                            M-11 ──► M-12 ──► M-13 ──► M-14
                                                                    │
                                                                    ▼
                                                            M-15 ──► M-16
```

**Must be sequential:**
- M-1 (cleanup) before M-2 (data) before M-3 (UI)
- M-3 (landing) before M-4→M-5→M-6→M-7→M-8→M-9→M-10 (all local game components)
- M-10 (local) before M-14 (remote) — remote builds on the same game logic

**Can be partially parallel:**
- M-11 (server) can be developed alongside M-3→M-10 (local UI)
- M-12 (lobby) needs M-11 done and M-3's landing structure
- M-13 (hook) needs M-11 done
- M-15 (edge cases) can start after M-10
- M-16 (testing) can start after M-10
