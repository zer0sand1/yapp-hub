# yappwithme — Agent Instructions

## Project
A PWA that displays 308 questions with blurred YouTube video backgrounds and music. Two modes: **Flow Mode** (tap to advance) and **Discover Mode** (swipe with embedding-based recommendations).

## Tech Stack
- React 18 + Vite
- SQLite via sql.js (WASM in browser, built with better-sqlite3)
- YouTube IFrame Player API (single reused iframe)
- Spotify Web API (build-time song discovery)
- sentence-transformers / @xenova/transformers (build-time embeddings)
- vite-plugin-pwa for PWA
- vitest + React Testing Library for tests
- Comfortaa font (Google Fonts)

## Key Conventions
- CSS Modules for component styles (`ComponentName.module.css`)
- React Context for state (no Redux)
- `stopPropagation()` on controls to prevent tap-through
- Single YouTube iframe reused via `player.loadVideoById()`
- Database built at build time, loaded into browser as static `.db` file
- User swipe preferences stored in localStorage (not SQLite)

## Build Commands
- `npm run dev` — dev server on localhost:5173
- `npm run build` — production build to `dist/`
- `npm run build:data` — run all data pipeline scripts (parse → categorize → embed → Spotify → YouTube → DB)
- `npm test` — run vitest unit/integration tests
- `npx serve dist` — serve production build locally

## Data Pipeline (in order)
1. `node scripts/01-parse-questions.js` — parse questions.txt → questions.json
2. `node scripts/02-categorize-moods.js` — weighted keyword mood scoring
3. `node scripts/03-generate-embeddings.js` — sentence embeddings (all-MiniLM-L6-v2)
4. `node scripts/04-fetch-spotify-songs.js` — fetch 5 songs per mood from Spotify
5. `node scripts/05-match-youtube-videos.js` — find YouTube IDs for each song
6. `node scripts/06-build-database.js` — assemble everything into yappwithme.db

Run all: `npm run build:data`

## Implementation Order
See `context/PROMPTS.md` — follow prompts 1-22 sequentially. Verify each with `context/CHECKLIST.md`.

## 10 Mood Buckets (priority order for tie-breaking)
joyful > vulnerable > reflective > nostalgic > social > playful > curious > philosophical > romantic > conversational

## Key Files
- `src/data/questions.json` — 308 parsed questions
- `src/data/moodConfig.json` — mood bucket colors and config
- `src/data/songPool.json` — 50 songs with YouTube IDs
- `src/database/schema.sql` — SQLite schema
- `scripts/build-all.js` — orchestrates all data pipeline scripts
- `public/yappwithme.db` — compiled SQLite database loaded by app
