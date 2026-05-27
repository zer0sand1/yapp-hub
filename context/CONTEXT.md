# yappwithme — Domain Glossary

## Modes of Play

- **Pass & Play**: Multiplayer on a single device. Players sit in the same room and pass the phone. Names entered by one person at the start.
- **Play Remotely**: Multiplayer over WebSocket. Each player on their own device, enters their own name after joining a shared room.
- **Solo**: Not supported. The app is multiplayer-only.

## Room Model

- **Host**: The player who creates a room. Gets a 6-character alphanumeric room code and a shareable link. Controls session start and end.
- **Guest**: Joins via code or link. Enters their own name (remote) or is added by host (pass & play).
- **Room**: A temporary WebSocket connection group. State is held in-memory on the server. Rooms are destroyed when all players disconnect.
- **At Capacity**: No hard limit, but designed for 2–8 players.

## Game Flow

- **Number Scroller**: A vertical scrollable number selector (like an iOS date wheel). Shows numbers for the current tier only. Player flicks and stops at a number, taps "Select."
- **Bottle Spin**: A name-cycling animation that randomly selects the next answerer. The person who just answered is excluded. Deceleration animation + visual "selected" flash.
- **Question Card**: Displays the selected question and the current player's name. Tier-colored border/accent. "Answer Given" button marks completion.
- **Pass**: A player may skip a question, max 3 per game. The question goes back into the pool. Pass counter is visible per player in the UI.
- **Session End**: Host taps "End Session" at any time. A summary screen shows stats per player (questions answered per tier, passes used, total).

## Tiers

Three intimacy tiers ordered by depth:

| Tier | Vibe | Color Palette | Comes from |
|------|------|---------------|------------|
| 1 — Getting to Know | Warm, inviting, surface-level | Corals, warm yellows | conversational, playful, social moods |
| 2 — Getting Deep | Leaning in, personal | Teals, purples | reflective, curious, philosophical, romantic moods |
| 3 — Getting Deeper | Intimate, vulnerable | Rich navy, dark indigo | vulnerable mood, deep reflective |

- All players start in Tier 1.
- After each player answers 2 questions in the current tier, a "Going Deeper?" prompt appears.
- Anyone can veto. If no one vetoes, the next tier unlocks.
- The host can manually unlock a tier at any time.
- The "at least 2 per tier" threshold is a recommendation displayed in the UI, not enforced.

## Questions

- ~383 questions total: ~308 existing + ~75 from Jackie Luo.
- Each question has: `id`, `text`, `mood` (one of 10 moods from the original system), `tier` (1, 2, or 3).
- Questions are numbered per tier (e.g., Tier 1 = questions 1–130, Tier 2 = 1–120, Tier 3 = 1–133).
- Once a question is answered in a session, it is removed from the pool for that session.
- Mood-color accent dots on question cards preserve variety within tiers.

## Removed Features

- Flow Mode (single-player tap-to-advance)
- Discover Mode (swipe cards + recommendations)
- YouTube player and audio
- Album art floating frames
- Spotify song fetching
- Mood-based video backgrounds

## Kept Features (adapted)

- Background gradient (now tier-based, 3 palettes instead of 10)
- ErrorBoundary
- OfflineFallback (gradient-only, no video)
- Comfortaa font
- CSS modules
- React Context (reworked as GameContext)
- sql.js database (still loads questions from .db file)

## Infrastructure

- **Server**: Node.js + `ws` library, single process, in-memory room state.
- **Server Database**: None initially. In-memory Maps. Could add better-sqlite3 later for persistence.
- **Deployment**: Free tier Railway or Render for the WebSocket server. App remains a static PWA (Vite build).
- **No authentication**: No accounts. Rooms are unauthenticated — anyone with the code/link can join.

## Protocols

- WebSocket messages are JSON with a `type` field.
- Server is the source of truth for game state.
- On reconnect, server sends the full current game state to the rejoining client.
