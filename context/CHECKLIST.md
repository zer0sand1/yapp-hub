# yappwithme — Implementation Checklist

Use this checklist to verify each prompt was implemented correctly before moving to the next.

---

## PROMPT 1: Project Initialization

- [ ] `npm run dev` starts on `localhost:5173`
- [ ] "Hello yappwithme" renders in the browser
- [ ] `npm run build` succeeds without errors
- [ ] Folder structure exists: `src/components/`, `src/hooks/`, `src/context/`, `src/database/`, `src/data/`, `src/utils/`, `src/styles/`, `scripts/`

---

## PROMPT 2: SQLite Database Schema

- [ ] `node scripts/06-build-database.js` runs without errors
- [ ] `public/yappwithme.db` file exists
- [ ] Database has tables: `questions`, `songs`, `embeddings`, `preferences`
- [ ] Dev server loads without errors
- [ ] Console logs database object when it's ready
- [ ] `useDatabase` hook returns `{ db, isReady }`

---

## PROMPT 3: Parse Questions from Raw Text

- [ ] `node scripts/01-parse-questions.js` runs without errors
- [ ] `src/data/questions.json` has 308 entries
- [ ] Each entry has `id` (number) and `text` (non-empty string)
- [ ] No question text contains the leading number (e.g., "1. ")
- [ ] Multi-line questions are correctly combined into one text
- [ ] Database now has 308 questions

---

## PROMPT 4: Mood Engine

- [ ] `npm test` passes `moodEngine.test.js` (all tests)
- [ ] `node scripts/02-categorize-moods.js` runs without errors
- [ ] All 308 questions have a `mood` field in questions.json
- [ ] Counts per mood are printed (should sum to 308)
- [ ] Tie-breaking works correctly (test demonstrates)
- [ ] Database has mood assignments for all questions

---

## PROMPT 5: Generate Question Embeddings

- [ ] `node scripts/03-generate-embeddings.js` runs without errors
- [ ] Progress printed for all 308 questions
- [ ] Database has 308 embeddings in the `embeddings` table
- [ ] Each embedding is an array of 384 floats
- [ ] `cosineSimilarity` tests pass
- [ ] `npm test` passes all tests

---

## PROMPT 6: Fetch Songs from Spotify API

- [ ] `.env` file has `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`
- [ ] `node scripts/04-fetch-spotify-songs.js` runs without errors
- [ ] 50 songs are in the database (5 per mood bucket)
- [ ] Each song has: `title`, `artist`, `spotify_uri`, `mood_bucket`
- [ ] Songs actually exist on Spotify (checked manually for a sample)
- [ ] Fallback songs work if API fails

---

## PROMPT 7: Match Songs to YouTube Videos

- [ ] `.env` file has `YOUTUBE_API_KEY`
- [ ] `node scripts/05-match-youtube-videos.js` runs without errors
- [ ] All 50 songs have a `youtube_id`
- [ ] `npm run build:data` runs all 6 build scripts end-to-end
- [ ] Final database has: 308 questions + moods, 308 embeddings, 50 songs + YouTube IDs

---

## PROMPT 8: App State Management

- [ ] App loads without errors
- [ ] `useAppContext` returns `{ state, dispatch }`
- [ ] State initially matches `initialState`
- [ ] Dispatching `LOAD_QUESTIONS` updates the questions array
- [ ] Dispatching `NEXT_QUESTION` advances `currentIndex`
- [ ] Dispatching `TOGGLE_MUTE` flips `isMuted`
- [ ] Dispatching `SET_INTERACTED` sets `hasInteracted: true`
- [ ] Online/offline event listeners work (check console on network toggle)
- [ ] All reducer actions logged to console for debugging

---

## PROMPT 9: Intro Screen

- [ ] On fresh load, only the intro screen is visible (no questions yet)
- [ ] Intro shows app name: "yappwithme"
- [ ] Intro shows instruction: "Tap anywhere to begin"
- [ ] Tapping the intro makes it fade out smoothly
- [ ] After intro dismisses, it never shows again in this session
- [ ] No other content is visible behind the intro

---

## PROMPT 10: QuestionDisplay

- [ ] Question text is centered both vertically and horizontally
- [ ] Font is Comfortaa (or chosen soft font)
- [ ] Text is readable on dark background (has text shadow)
- [ ] Font size responds to viewport (smaller on phone, larger on desktop)
- [ ] First question shows after intro dismisses
- [ ] Tapping the question advances to the next one
- [ ] Each new question fades in
- [ ] Rapid taps are debounced (500ms)

---

## PROMPT 11: YouTube Background Player

- [ ] YouTube video loads as background on first question
- [ ] Video is blurred (20px) and dimmed (0.6 brightness)
- [ ] Video covers the entire viewport (scaled up 1.2x)
- [ ] Video starts at a random point between 30-60% of duration
- [ ] When video ends, it loops from the same start point (not from 0:00)
- [ ] Changing question loads a new video
- [ ] Mute state syncs: muted when `isMuted: true`, unmuted when false
- [ ] Console shows no YouTube API errors

---

## PROMPT 12: Controls

- [ ] Mute icon is visible at bottom-right
- [ ] Clicking mute icon toggles audio (does NOT advance question)
- [ ] Mute icon changes appearance when muted (shows slash)
- [ ] Offline indicator appears when network is disconnected
- [ ] Offline indicator disappears when network reconnects
- [ ] Mode toggle switches between 'flow' and 'discover'
- [ ] Controls do NOT trigger question advancement when clicked
- [ ] Icons are 24px, initially low opacity, full opacity on hover

---

## PROMPT 13: Offline Fallback

- [ ] Turn off WiFi/internet connection
- [ ] Animated CSS gradient appears as background
- [ ] Gradient colors match the current mood
- [ ] Gradient animates slowly (15s cycle)
- [ ] Tapping still advances questions when offline
- [ ] Controls still work when offline
- [ ] Turn internet back on, gradient is replaced by video

---

## PROMPT 14: Flow Mode (Complete)

- [ ] Full intro → questions → video flow works
- [ ] First question appears after intro dismisses
- [ ] Video loads blurred in background
- [ ] Audio plays from random midpoint (if not muted)
- [ ] Tapping advances to next question with new video
- [ ] Going through 20+ questions works smoothly
- [ ] Mute/unmute works at any time
- [ ] Offline/online switching works at any time
- [ ] No console errors after 20+ taps
- [ ] No memory leaks (check browser task manager for memory)

---

## PROMPT 15a: SwipeCard Basic

- [ ] Switch to Discover Mode
- [ ] Card renders with question text
- [ ] Card has rounded corners and shadow
- [ ] Mood label is visible at top of card
- [ ] Card is 85vw x 70vh on mobile, 400px x 500px on desktop
- [ ] Card background is cream/white (not transparent)
- [ ] Clicking left half of card logs "swiped left"
- [ ] Clicking right half of card logs "swiped right"

---

## PROMPT 15b: SwipeCard Touch Drag

- [ ] Touch drag: card follows finger left/right
- [ ] Mouse drag: card follows mouse left/right
- [ ] Card rotates slightly (max 15deg) when dragged
- [ ] Card opacity decreases when dragged far
- [ ] Dragging > 100px and releasing → card flies off-screen in that direction
- [ ] Fast flick (< 100px but high velocity) → card flies off-screen
- [ ] Small drag + slow release → card snaps back to center
- [ ] After card flies off-screen, `onSwipeLeft` or `onSwipeRight` is called
- [ ] Next card is visible underneath

---

## PROMPT 16a: Recommendation Engine

- [ ] `npm test` passes all cosine similarity tests
- [ ] Mocking 3 right swipes on reflective questions → reflective questions rank higher
- [ ] Mocking 1 left swipe on playful questions → playful questions rank lower
- [ ] Scores are in range [-1, 1]
- [ ] Empty swipe history → original shuffle order maintained
- [ ] `useRecommendations` hook returns reordered queue correctly

---

## PROMPT 16b: Discover Mode Wiring

- [ ] Switch to Discover Mode → swipeable cards appear
- [ ] Swipe right → question flies off-screen right, next card appears
- [ ] Swipe left → question flies off-screen left, next card appears
- [ ] Queue visibly changes after swipes (more similar questions appear)
- [ ] All 308 questions can be swiped through
- [ ] Swiping through 10 questions — preferences feel coherent
- [ ] After all questions swiped, queue resets
- [ ] Mode indicator shows which mode is active
- [ ] Video background continues playing in Discover Mode

---

## PROMPT 17: PWA Configuration

- [ ] `npm run build` succeeds
- [ ] `dist/` folder has `manifest.webmanifest`
- [ ] `dist/` folder has service worker JS file
- [ ] Chrome Lighthouse PWA audit passes (or near-pass)
- [ ] iOS meta tags present in `index.html`
- [ ] `safe-area-inset` padding works on notched phones (test in Chrome DevTools)
- [ ] Running `npx serve dist` serves the app successfully
- [ ] App can be installed as PWA on Chrome Desktop
- [ ] Manifest has correct: name, short_name, description, icons

---

## PROMPT 18: Error Handling & Edge Cases

- [ ] Force a render error → ErrorBoundary shows friendly message
- [ ] Tapping error screen reloads the page
- [ ] Block YouTube in dev tools → app shows gradient instead
- [ ] YouTube video fails → next song in pool loads
- [ ] Database fails to load → error screen shown
- [ ] Slow network → loading spinner shows while video loads
- [ ] All questions swiped left → queue resets gracefully
- [ ] Empty question queue → handled without crash

---

## PROMPT 19: Unit Tests

- [ ] `npm test` runs and passes
- [ ] MoodEngine has 5+ test cases (including edge cases)
- [ ] Cosine similarity has 5+ test cases
- [ ] Shuffle array has 3+ test cases
- [ ] All tests meaningful (not just "true === true")
- [ ] `package.json` has `test` script

---

## PROMPT 20: Integration Tests

- [ ] Test: Intro screen → tap → first question appears
- [ ] Test: 5 questions can be tapped through
- [ ] Test: Mute toggle changes audio state
- [ ] Test: Offline → gradient appears
- [ ] Test: Discover Mode → card renders
- [ ] Test: Swipe right → next card appears
- [ ] All integration tests pass

---

## PROMPT 21: Responsive Design & Polish

- [ ] Text fits without touching edges on 320px width
- [ ] Text is comfortably readable on 2560px width
- [ ] Controls have thumb-friendly tap targets on mobile (min 44px)
- [ ] Spacebar advances question in Flow Mode
- [ ] Arrow keys advance in Flow Mode
- [ ] Left/right arrow keys swipe in Discover Mode
- [ ] Transitions between questions are smooth (0.5s)
- [ ] Mood colors transition smoothly when mood changes
- [ ] Lighthouse performance score ≥ 85

---

## PROMPT 22: Final Build & Deployment

- [ ] `npm run build:data` succeeds
- [ ] `npm run build` succeeds
- [ ] `dist/` folder has: `index.html`, JS/CSS bundles, `yappwithme.db`, icons, manifest
- [ ] `npx serve dist` — app works in production mode
- [ ] App installs on iOS (Safari → Share → Add to Home Screen)
- [ ] App installs on Android (Chrome → Install)
- [ ] App installs on Desktop (Chrome → Install)
- [ ] Offline mode works in installed PWA
- [ ] HTTPS is enabled on deployment
- [ ] No 404 errors in console
- [ ] README.md has setup + build + deploy instructions

---

## Final Acceptance Test

- [ ] Open app for the first time → Intro screen appears
- [ ] Tap intro → First question with blurred video background
- [ ] Tap question → Advances to next with new video
- [ ] Toggle mute → Audio on/off
- [ ] Switch to Discover Mode → Swipeable cards
- [ ] Swipe right → More similar questions
- [ ] Swipe left → Fewer similar questions
- [ ] Turn off internet → Gradient background appears
- [ ] Turn on internet → Video resumes
- [ ] All 308 questions can be cycled through
- [ ] No crashes, no console errors
- [ ] App looks good on phone, tablet, and desktop

---

## Document Info

- **Version:** 1.0
- **Total Prompts:** 23 (including split prompts 15a/15b and 16a/16b)
- **Total Checks:** ~160
