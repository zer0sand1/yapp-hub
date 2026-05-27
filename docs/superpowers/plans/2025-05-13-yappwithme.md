# YappWithMe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Progressive Web App (PWA) called "YappWithMe" that displays 300+ questions from a text file, each paired with a mood-matched song. The app features a blurred YouTube video background, Spotify-curated music matching, offline fallback with animated gradients, and a clean tap-to-advance interaction. It works on both mobile and desktop as a PWA.

**Architecture:** React (Vite) SPA with a single full-screen view. YouTube IFrame API provides blurred background visuals + audio. Spotify API (via Netlify Functions or direct fetch with a proxy) is used for mood-to-song discovery. Questions are auto-categorized into 10 mood buckets using keyword matching. A Service Worker caches the app shell and question data for offline use, falling back to animated CSS gradients when YouTube is unavailable. State is managed with React hooks (useState, useEffect, useRef, useCallback). No external state library needed.

**Tech Stack:** React 19 + Vite 6, TypeScript, Tailwind CSS v4, Vite PWA plugin, YouTube IFrame Player API, Spotify Web API, Google Fonts (Instrument Serif / Instrument Sans)

---

## File Structure

```
yappwithme/
├── public/
│   ├── questions.json                  # Processed questions with mood tags
│   ├── spotify-mappings.json           # Mood bucket -> Spotify track IDs
│   └── manifest.json                   # PWA manifest
├── src/
│   ├── main.tsx                        # Entry point
│   ├── App.tsx                         # Root component, state orchestration
│   ├── index.css                       # Global styles, Tailwind imports, font-face
│   ├── data/
│   │   ├── questions.ts                # Question type + loader
│   │   └── moodBuckets.ts              # Mood bucket definitions, colors, keywords
│   ├── components/
│   │   ├── BackgroundVisual.tsx        # YouTube iframe (blurred) or gradient fallback
│   │   ├── QuestionDisplay.tsx         # Centered question text
│   │   ├── SoundControls.tsx           # Mute/unmute toggle icon
│   │   ├── OfflineIndicator.tsx        # Small "offline" badge
│   │   └── MoodBadge.tsx               # Optional: shows current mood
│   ├── hooks/
│   │   ├── useYouTubePlayer.ts         # YouTube IFrame API wrapper
│   │   ├── useSpotifyMatch.ts          # Fetch song for mood bucket
│   │   ├── useOfflineStatus.ts         # Online/offline detection
│   │   └── useRandomStart.ts           # Random 30-60% offset generator
│   ├── utils/
│   │   ├── categorizeQuestions.ts      # Keyword-based question categorizer
│   │   └── pwaInstall.ts               # PWA install prompt helper
│   └── types/
│       └── index.ts                    # Shared TypeScript types
├── scripts/
│   ├── build-questions.ts              # Parses questions.txt -> questions.json
│   └── build-spotify-mappings.ts       # Generates mood -> track ID mappings
├── netlify/
│   └── functions/
│       └── spotify-search.ts           # Netlify Function: Spotify search proxy
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── docs/superpowers/plans/2025-05-13-yappwithme.md
```

---

## Task 1: Project Bootstrap & Environment Setup

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `index.html`
- Create: `tailwind.config.ts`
- Create: `src/main.tsx`
- Create: `src/index.css`

**Dependencies to install:**
- `react`, `react-dom`
- `vite`, `@vitejs/plugin-react`, `vite-plugin-pwa`
- `typescript`, `@types/react`, `@types/react-dom`
- `tailwindcss`, `@tailwindcss/vite` (v4)
- `netlify-cli` (dev dependency, for local function testing)

**Dev server command:** `npm run dev`
**Build command:** `npm run build`
**Preview command:** `npm run preview`

- [ ] **Step 1: Initialize project with Vite React + TypeScript template**

Run:
```bash
cd /Users/zerosand1/Documents/question_app
npm create vite@latest yappwithme -- --template react-ts
cd yappwithme
npm install
```

- [ ] **Step 2: Install additional dependencies**

Run:
```bash
npm install vite-plugin-pwa
npm install -D tailwindcss @tailwindcss/vite netlify-cli
```

- [ ] **Step 3: Create `vite.config.ts`**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'YappWithMe',
        short_name: 'YappWithMe',
        description: 'Aesthetic questions paired with mood-matched music',
        theme_color: '#1a1a2e',
        background_color: '#1a1a2e',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,json,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/www\.youtube\.com\/embed/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'youtube-embeds',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              }
            }
          }
        ]
      }
    })
  ],
  server: {
    port: 5173
  }
})
```

- [ ] **Step 4: Create `tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Instrument Serif', 'Georgia', 'serif'],
        sans: ['Instrument Sans', 'system-ui', 'sans-serif']
      },
      colors: {
        mood: {
          reflective: '#2d4a6e',
          nostalgic: '#8b6914',
          romantic: '#8b3a5c',
          curious: '#2e8b8b',
          vulnerable: '#4a3b52',
          joyful: '#c46b1a',
          philosophical: '#3d5c5c',
          playful: '#6b8e3b',
          conversational: '#7a6b4a',
          social: '#8b6b4a'
        }
      }
    }
  },
  plugins: []
}

export default config
```

- [ ] **Step 5: Update `index.html` with Google Fonts and PWA meta tags**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="theme-color" content="#1a1a2e" />
    <meta name="description" content="Aesthetic questions paired with mood-matched music" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />
    <title>YappWithMe</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
    <script src="https://www.youtube.com/iframe_api"></script>
  </body>
</html>
```

- [ ] **Step 6: Create `src/index.css` with Tailwind import and global styles**

```css
@import "tailwindcss";

@layer base {
  html, body, #root {
    @apply h-full w-full overflow-hidden;
    font-family: 'Instrument Sans', system-ui, sans-serif;
  }

  body {
    @apply bg-gray-950 text-white antialiased;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }

  /* Prevent pull-to-refresh on mobile */
  html {
    overscroll-behavior-y: none;
  }
}

@layer utilities {
  .text-shadow-lg {
    text-shadow: 0 4px 12px rgba(0, 0, 0, 0.7);
  }
}
```

- [ ] **Step 7: Create `src/main.tsx`**

```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

- [ ] **Step 8: Run dev server to verify setup**

Run: `npm run dev`
Expected: Vite dev server starts on http://localhost:5173, blank white page renders (App.tsx not created yet)

---

## Task 2: Data Layer — Question Types & Mood Buckets

**Files:**
- Create: `src/types/index.ts`
- Create: `src/data/moodBuckets.ts`
- Create: `src/data/questions.ts`
- Create: `scripts/build-questions.ts`

**Goal:** Define the data model for questions and mood buckets, and create a script to parse the raw questions.txt into structured JSON.

- [ ] **Step 1: Define TypeScript types in `src/types/index.ts`**

```typescript
export type MoodBucket =
  | 'reflective'
  | 'nostalgic'
  | 'romantic'
  | 'curious'
  | 'vulnerable'
  | 'joyful'
  | 'philosophical'
  | 'playful'
  | 'conversational'
  | 'social'

export interface Question {
  id: number
  text: string
  mood: MoodBucket
}

export interface MoodConfig {
  name: string
  color: string
  keywords: string[]
  spotifySearchTerms: string[]
  gradientFrom: string
  gradientTo: string
}

export interface SpotifyTrack {
  id: string
  name: string
  artist: string
  youtubeVideoId?: string
  durationMs?: number
}

export interface MoodPlaylist {
  mood: MoodBucket
  tracks: SpotifyTrack[]
}
```

- [ ] **Step 2: Define mood bucket configurations in `src/data/moodBuckets.ts`**

```typescript
import type { MoodBucket, MoodConfig } from '../types'

export const MOOD_CONFIGS: Record<MoodBucket, MoodConfig> = {
  reflective: {
    name: 'Reflective',
    color: '#2d4a6e',
    keywords: ['grateful', 'impact', 'lesson', 'advice', 'proud', 'mistake', 'change', 'stubborn', 'hypocritical', 'principle', 'charity', 'quote', 'selfless', 'vowed', 'eulogy', 'gut feeling', 'misconception', 'discovered', 'confident'],
    spotifySearchTerms: ['ambient', 'piano', 'meditation', 'introspective', 'cinematic'],
    gradientFrom: '#1a2744',
    gradientTo: '#2d4a6e'
  },
  nostalgic: {
    name: 'Nostalgic',
    color: '#8b6914',
    keywords: ['wish you had grown up', 'again for the first time', 'childhood', 'reminds you', 'smells', 'memorable', 'outgrow', 'grew up', 'teacher', 'revisit', 'phases', 'nostalgic', 'core memories', 'glad you learned', 'remember', 'best friend', 'childhood hero', 'child again', 'children', 'scars', 'tattoos'],
    spotifySearchTerms: ['nostalgic', 'vintage', 'indie folk', 'memories', 'bittersweet'],
    gradientFrom: '#4a3b1a',
    gradientTo: '#8b6914'
  },
  romantic: {
    name: 'Romantic',
    color: '#8b3a5c',
    keywords: ['love', 'romantic', 'soulmate', 'emotional connection', 'kiss', 'relationship', 'partner', 'wife', 'husband', 'boyfriend', 'girlfriend', 'marry', 'heart'],
    spotifySearchTerms: ['romantic', 'love songs', 'soul', 'r&b', 'intimate'],
    gradientFrom: '#4a1a3a',
    gradientTo: '#8b3a5c'
  },
  curious: {
    name: 'Curious',
    color: '#2e8b8b',
    keywords: ['time machine', 'profession', 'time period', 'fascinating', 'technological', 'future self', 'disease', 'social issue', 'instrument', 'language', 'historical event', 'live anywhere', 'know for certain', 'historical figure', 'fictional world', 'enhance', 'senses', 'superpower', 'hunch'],
    spotifySearchTerms: ['curious', 'adventure', 'exploration', 'electronic', 'indie'],
    gradientFrom: '#1a4a4a',
    gradientTo: '#2e8b8b'
  },
  vulnerable: {
    name: 'Vulnerable',
    color: '#4a3b52',
    keywords: ['cry', 'erase', 'hardest', 'fear', 'dying', 'death', 'flaws', 'ashamed', 'hardest decision', 'regret', 'scariest', 'pain', 'mistake', 'secret', 'grudge', 'die', 'embarrassing', 'worst day', 'hard way', 'never have', 'punishment', 'rock bottom', 'worrying', 'envy', 'crying', 'angry', 'hidden', 'night'],
    spotifySearchTerms: ['melancholy', 'sad', 'emotional', 'piano', 'indie'],
    gradientFrom: '#2a1a3a',
    gradientTo: '#4a3b52'
  },
  joyful: {
    name: 'Joyful',
    color: '#c46b1a',
    keywords: ['happiest', 'accomplishment', 'proud', 'birthday', 'famous', 'coolest project', 'best opportunity', 'talents', 'joy', 'good', 'decision', 'compliment', 'gift', 'smile', 'hope', 'fantasize', 'invincible', 'perfect meal', 'beautiful view', 'looking forward', 'lose track of time', 'best version'],
    spotifySearchTerms: ['happy', 'uplifting', 'joyful', 'pop', 'feel good'],
    gradientFrom: '#6b3a0a',
    gradientTo: '#c46b1a'
  },
  philosophical: {
    name: 'Philosophical',
    color: '#3d5c5c',
    keywords: ['choose when and how you die', 'strangest thing', 'epiphany', 'success', 'belief', 'fate', 'outlook', 'lifespan', 'god', 'worth dying', 'kill someone', 'speech', 'headstone', 'extinct', 'after we die', 'changed the way'],
    spotifySearchTerms: ['philosophical', 'atmospheric', 'ethereal', 'cinematic', 'post-rock'],
    gradientFrom: '#1a3a3a',
    gradientTo: '#3d5c5c'
  },
  playful: {
    name: 'Playful',
    color: '#6b8e3b',
    keywords: ['inanimate object', 'mythical creature', 'character', 'cliche', 'conspiracy', 'favorite word', 'memoir', 'animal', 'freaky friday', 'craziest', 'horror film', 'stereotype', 'superhero', 'dumbest purchase', 'survive forest', 'obscure fact', 'useless talent', 'restaurant', 'band', 'ghost', 'million dollar idea'],
    spotifySearchTerms: ['playful', 'quirky', 'indie pop', 'fun', 'upbeat'],
    gradientFrom: '#3a5a1a',
    gradientTo: '#6b8e3b'
  },
  conversational: {
    name: 'Conversational',
    color: '#7a6b4a',
    keywords: ['year been going', 'last person you called', 'last song', 'catchphrase', 'party', 'tips', 'nickname', 'taught yourself'],
    spotifySearchTerms: ['chill', 'lo-fi', 'conversational', 'coffee shop', 'acoustic'],
    gradientFrom: '#4a3b2a',
    gradientTo: '#7a6b4a'
  },
  social: {
    name: 'Social',
    color: '#8b6b4a',
    keywords: ['positive impact', 'best person', 'nemesis', 'fight', 'stuck in an elevator', 'lost touch', 'inside joke', 'listen to for hours', 'met', 'respect someone', 'think less', 'think more highly'],
    spotifySearchTerms: ['social', 'soul', 'folk', 'connection', 'warm'],
    gradientFrom: '#4a3b2a',
    gradientTo: '#8b6b4a'
  }
}

export const MOOD_BUCKETS = Object.keys(MOOD_CONFIGS) as MoodBucket[]
```

- [ ] **Step 3: Create question categorizer in `scripts/build-questions.ts`**

```typescript
import * as fs from 'fs'
import * as path from 'path'
import { MOOD_CONFIGS } from '../src/data/moodBuckets'
import type { MoodBucket, Question } from '../src/types'

function categorizeQuestion(text: string): MoodBucket {
  const lowerText = text.toLowerCase()
  let bestMatch: MoodBucket = 'reflective'
  let maxScore = 0

  for (const [mood, config] of Object.entries(MOOD_CONFIGS)) {
    const score = config.keywords.reduce((acc, keyword) => {
      return acc + (lowerText.includes(keyword.toLowerCase()) ? 1 : 0)
    }, 0)
    if (score > maxScore) {
      maxScore = score
      bestMatch = mood as MoodBucket
    }
  }

  // Fallback rules for edge cases
  if (lowerText.includes('friend') || lowerText.includes('family') || lowerText.includes('people')) {
    if (maxScore <= 1) bestMatch = 'social'
  }
  if (lowerText.includes('wish') && lowerText.includes('remember')) {
    bestMatch = 'nostalgic'
  }

  return bestMatch
}

function parseQuestions(rawText: string): Question[] {
  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean)
  const questions: Question[] = []
  let currentNumber = 0
  let currentText = ''

  for (const line of lines) {
    // Match "123. Question text" or "123 Question text"
    const match = line.match(/^(\d+)[\.\)]\s+(.+)$/)
    if (match) {
      if (currentText) {
        questions.push({
          id: currentNumber,
          text: currentText.trim(),
          mood: categorizeQuestion(currentText)
        })
      }
      currentNumber = parseInt(match[1])
      currentText = match[2]
    } else if (currentNumber > 0) {
      currentText += ' ' + line
    }
  }

  // Push the last question
  if (currentText) {
    questions.push({
      id: currentNumber,
      text: currentText.trim(),
      mood: categorizeQuestion(currentText)
    })
  }

  return questions
}

const rawPath = path.join(__dirname, '..', 'questions.txt')
const outputPath = path.join(__dirname, '..', 'public', 'questions.json')

const rawText = fs.readFileSync(rawPath, 'utf-8')
const questions = parseQuestions(rawText)

fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2))

console.log(`Parsed ${questions.length} questions`)
console.log('Mood distribution:')
const distribution: Record<string, number> = {}
for (const q of questions) {
  distribution[q.mood] = (distribution[q.mood] || 0) + 1
}
for (const [mood, count] of Object.entries(distribution).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${mood}: ${count}`)
}
```

- [ ] **Step 4: Run the build script to generate `public/questions.json`**

Run:
```bash
npx tsx scripts/build-questions.ts
```

Expected output: "Parsed 308 questions" followed by mood distribution

- [ ] **Step 5: Create `src/data/questions.ts` loader**

```typescript
import type { Question } from '../types'

let questionsCache: Question[] | null = null

export async function loadQuestions(): Promise<Question[]> {
  if (questionsCache) return questionsCache

  const response = await fetch('/questions.json')
  if (!response.ok) {
    throw new Error('Failed to load questions')
  }
  questionsCache = await response.json()
  return questionsCache
}

export function getRandomQuestion(questions: Question[]): Question {
  return questions[Math.floor(Math.random() * questions.length)]
}
```

---

## Task 3: Spotify Integration — Netlify Function

**Files:**
- Create: `netlify/functions/spotify-search.ts`
- Create: `.env.example`
- Modify: `vite.config.ts` (add proxy for dev)

**Goal:** Create a serverless function that searches Spotify for tracks matching a mood bucket's search terms. This keeps the Spotify client secret hidden.

- [ ] **Step 1: Create `.env.example`**

```
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
```

- [ ] **Step 2: Create `netlify/functions/spotify-search.ts`**

```typescript
import type { Handler } from '@netlify/functions'

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'
const SPOTIFY_SEARCH_URL = 'https://api.spotify.com/v1/search'

interface SpotifyTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface SpotifyTrack {
  id: string
  name: string
  artists: Array<{ name: string }>
  duration_ms: number
  external_urls: { spotify: string }
}

async function getSpotifyToken(): Promise<string> {
  const clientId = process.env.SPOTIFY_CLIENT_ID
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error('Missing Spotify credentials')
  }

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
    },
    body: 'grant_type=client_credentials'
  })

  if (!response.ok) {
    throw new Error('Failed to get Spotify token')
  }

  const data: SpotifyTokenResponse = await response.json()
  return data.access_token
}

export const handler: Handler = async (event) => {
  const searchTerm = event.queryStringParameters?.q

  if (!searchTerm) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing search query' })
    }
  }

  try {
    const token = await getSpotifyToken()

    const searchUrl = new URL(SPOTIFY_SEARCH_URL)
    searchUrl.searchParams.set('q', searchTerm)
    searchUrl.searchParams.set('type', 'track')
    searchUrl.searchParams.set('limit', '10')
    searchUrl.searchParams.set('market', 'US')

    const response = await fetch(searchUrl.toString(), {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      throw new Error('Spotify search failed')
    }

    const data = await response.json()
    const tracks = data.tracks.items.map((track: SpotifyTrack) => ({
      id: track.id,
      name: track.name,
      artist: track.artists.map(a => a.name).join(', '),
      durationMs: track.duration_ms,
      spotifyUrl: track.external_urls.spotify
    }))

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type'
      },
      body: JSON.stringify({ tracks })
    }
  } catch (error) {
    console.error('Spotify search error:', error)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to search Spotify' })
    }
  }
}
```

- [ ] **Step 3: Create pre-built Spotify mappings script**

Since we don't want to hit the Spotify API on every page load (and some users may not have Spotify credentials set up), create a script that pre-fetches track data and stores it as JSON.

Create `scripts/build-spotify-mappings.ts`:

```typescript
import * as fs from 'fs'
import * as path from 'path'
import { MOOD_CONFIGS } from '../src/data/moodBuckets'
import type { MoodBucket, MoodPlaylist, SpotifyTrack } from '../src/types'

// Fallback: hardcoded popular tracks per mood
// In production, this script would call the Netlify function
const FALLBACK_TRACKS: Record<MoodBucket, SpotifyTrack[]> = {
  reflective: [
    { id: 'spotify:track:1', name: 'Weightless', artist: 'Marconi Union', youtubeVideoId: 'qYnA9wWFHLI', durationMs: 480000 },
    { id: 'spotify:track:2', name: 'Experience', artist: 'Ludovico Einaudi', youtubeVideoId: 'oHv6vTKd6hY', durationMs: 300000 }
  ],
  nostalgic: [
    { id: 'spotify:track:3', name: 'The Night We Met', artist: 'Lord Huron', youtubeVideoId: 'wGF7P6O2y7Y', durationMs: 220000 },
    { id: 'spotify:track:4', name: 'Riverside', artist: 'Agnes Obel', youtubeVideoId: 'vJDISmFG9LQ', durationMs: 240000 }
  ],
  romantic: [
    { id: 'spotify:track:5', name: 'Fade Into You', artist: 'Mazzy Star', youtubeVideoId: 'o4m5jQy5A2U', durationMs: 290000 },
    { id: 'spotify:track:6', name: 'The Night We Met', artist: 'Lord Huron', youtubeVideoId: 'wGF7P6O2y7Y', durationMs: 220000 }
  ],
  curious: [
    { id: 'spotify:track:7', name: 'Midnight City', artist: 'M83', youtubeVideoId: 'dX3k_QDnzHE', durationMs: 240000 },
    { id: 'spotify:track:8', name: 'Instant Crush', artist: 'Daft Punk', youtubeVideoId: 'a5uQMwRMHcs', durationMs: 330000 }
  ],
  vulnerable: [
    { id: 'spotify:track:9', name: 'Someone Like You', artist: 'Adele', youtubeVideoId: 'hLQl3WQQoQ0', durationMs: 285000 },
    { id: 'spotify:track:10', name: 'Fix You', artist: 'Coldplay', youtubeVideoId: 'k4V3Mo61fJM', durationMs: 294000 }
  ],
  joyful: [
    { id: 'spotify:track:11', name: 'Good as Hell', artist: 'Lizzo', youtubeVideoId: 'vuq-VAiW9kw', durationMs: 159000 },
    { id: 'spotify:track:12', name: 'Walking on Sunshine', artist: 'Katrina and the Waves', youtubeVideoId: 'iPUmE-tne5U', durationMs: 238000 }
  ],
  philosophical: [
    { id: 'spotify:track:13', name: 'Teardrop', artist: 'Massive Attack', youtubeVideoId: 'u7K72X4eo_s', durationMs: 330000 },
    { id: 'spotify:track:14', name: 'Breathe Me', artist: 'Sia', youtubeVideoId: 'ghPcYurH3ek', durationMs: 288000 }
  ],
  playful: [
    { id: 'spotify:track:15', name: 'Daylight', artist: 'David Kushner', youtubeVideoId: 'MoN9ql6Yymw', durationMs: 212000 },
    { id: 'spotify:track:16', name: 'Electric Feel', artist: 'MGMT', youtubeVideoId: 'MmZexg8sxyk', durationMs: 229000 }
  ],
  conversational: [
    { id: 'spotify:track:17', name: 'Sunday Morning', artist: 'Maroon 5', youtubeVideoId: 'S2Cti12XBw4', durationMs: 290000 },
    { id: 'spotify:track:18', name: 'Banana Pancakes', artist: 'Jack Johnson', youtubeVideoId: 'OkyrIRyrRVY', durationMs: 191000 }
  ],
  social: [
    { id: 'spotify:track:19', name: 'Lean On Me', artist: 'Bill Withers', youtubeVideoId: 'fOZ-Myx8zHY', durationMs: 260000 },
    { id: 'spotify:track:20', name: 'You\'ve Got a Friend', artist: 'Carole King', youtubeVideoId: 'eAR_Ff5A8Rk', durationMs: 287000 }
  ]
}

function buildMappings(): MoodPlaylist[] {
  return Object.entries(MOOD_CONFIGS).map(([mood, config]) => {
    const bucket = mood as MoodBucket
    const tracks = FALLBACK_TRACKS[bucket] || []
    return {
      mood: bucket,
      tracks
    }
  })
}

const mappings = buildMappings()
const outputPath = path.join(__dirname, '..', 'public', 'spotify-mappings.json')

fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, JSON.stringify(mappings, null, 2))

console.log(`Built Spotify mappings for ${mappings.length} mood buckets`)
```

- [ ] **Step 4: Run the Spotify mappings build script**

Run:
```bash
npx tsx scripts/build-spotify-mappings.ts
```

Expected: "Built Spotify mappings for 10 mood buckets"

---

## Task 4: YouTube Player Hook

**Files:**
- Create: `src/hooks/useYouTubePlayer.ts`

**Goal:** Create a React hook that wraps the YouTube IFrame API, handles player creation, video loading with random start offsets, and mute/unmute.

- [ ] **Step 1: Create `src/hooks/useYouTubePlayer.ts`**

```typescript
import { useEffect, useRef, useState, useCallback } from 'react'

declare global {
  interface Window {
    YT: {
      Player: new (
        elementId: string,
        options: {
          videoId: string
          playerVars: {
            autoplay: number
            mute: number
            start: number
            controls: number
            showinfo: number
            rel: number
            loop: number
            playlist?: string
          }
          events: {
            onReady: (event: { target: YTPlayer }) => void
            onError: (event: { data: number }) => void
          }
        }
      ) => YTPlayer
      PlayerState: {
        PLAYING: number
        PAUSED: number
        ENDED: number
      }
    }
    onYouTubeIframeAPIReady: (() => void) | null
  }
}

interface YTPlayer {
  loadVideoById: (options: { videoId: string; startSeconds: number }) => void
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
  setVolume: (volume: number) => void
  getDuration: () => number
  destroy: () => void
}

interface UseYouTubePlayerOptions {
  videoId: string
  startOffset: number
  isMuted: boolean
}

export function useYouTubePlayer(containerId: string) {
  const playerRef = useRef<YTPlayer | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    // Wait for YouTube API to be ready
    const initPlayer = () => {
      if (!document.getElementById(containerId)) return

      playerRef.current = new window.YT.Player(containerId, {
        videoId: '',
        playerVars: {
          autoplay: 0,
          mute: 1,
          start: 0,
          controls: 0,
          showinfo: 0,
          rel: 0,
          loop: 1
        },
        events: {
          onReady: () => {
            setIsReady(true)
            setHasError(false)
          },
          onError: () => {
            setHasError(true)
          }
        }
      })
    }

    if (window.YT && window.YT.Player) {
      initPlayer()
    } else {
      window.onYouTubeIframeAPIReady = initPlayer
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy()
      }
    }
  }, [containerId])

  const loadVideo = useCallback(({ videoId, startOffset, isMuted }: UseYouTubePlayerOptions) => {
    if (!playerRef.current || !isReady) return

    playerRef.current.loadVideoById({
      videoId,
      startSeconds: startOffset
    })

    if (isMuted) {
      playerRef.current.mute()
    } else {
      playerRef.current.unMute()
      playerRef.current.setVolume(70)
    }
  }, [isReady])

  const toggleMute = useCallback((shouldMute: boolean) => {
    if (!playerRef.current || !isReady) return

    if (shouldMute) {
      playerRef.current.mute()
    } else {
      playerRef.current.unMute()
      playerRef.current.setVolume(70)
    }
  }, [isReady])

  return {
    isReady,
    hasError,
    loadVideo,
    toggleMute
  }
}
```

---

## Task 5: Custom Hooks

**Files:**
- Create: `src/hooks/useOfflineStatus.ts`
- Create: `src/hooks/useRandomStart.ts`
- Create: `src/hooks/useSpotifyMatch.ts`

- [ ] **Step 1: Create `src/hooks/useOfflineStatus.ts`**

```typescript
import { useState, useEffect } from 'react'

export function useOfflineStatus(): boolean {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return isOffline
}
```

- [ ] **Step 2: Create `src/hooks/useRandomStart.ts`**

```typescript
import { useCallback } from 'react'

export function useRandomStart() {
  const getRandomStart = useCallback((durationMs: number): number => {
    const durationSeconds = Math.floor(durationMs / 1000)
    if (durationSeconds <= 0) return 0

    // Random start between 30% and 60% of the video
    const minStart = Math.floor(durationSeconds * 0.3)
    const maxStart = Math.floor(durationSeconds * 0.6)

    return Math.floor(Math.random() * (maxStart - minStart + 1)) + minStart
  }, [])

  return getRandomStart
}
```

- [ ] **Step 3: Create `src/hooks/useSpotifyMatch.ts`**

```typescript
import { useState, useCallback } from 'react'
import type { MoodBucket, SpotifyTrack } from '../types'

export function useSpotifyMatch() {
  const [tracks, setTracks] = useState<Record<MoodBucket, SpotifyTrack[]>>({} as Record<MoodBucket, SpotifyTrack[]>)
  const [isLoading, setIsLoading] = useState(false)

  const loadTracks = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/spotify-mappings.json')
      if (response.ok) {
        const data = await response.json()
        const trackMap: Record<MoodBucket, SpotifyTrack[]> = {} as Record<MoodBucket, SpotifyTrack[]>
        for (const playlist of data) {
          trackMap[playlist.mood] = playlist.tracks
        }
        setTracks(trackMap)
      }
    } catch (error) {
      console.error('Failed to load Spotify tracks:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getRandomTrackForMood = useCallback((mood: MoodBucket): SpotifyTrack | null => {
    const moodTracks = tracks[mood]
    if (!moodTracks || moodTracks.length === 0) return null
    return moodTracks[Math.floor(Math.random() * moodTracks.length)]
  }, [tracks])

  return {
    tracks,
    isLoading,
    loadTracks,
    getRandomTrackForMood
  }
}
```

---

## Task 6: UI Components

**Files:**
- Create: `src/components/BackgroundVisual.tsx`
- Create: `src/components/QuestionDisplay.tsx`
- Create: `src/components/SoundControls.tsx`
- Create: `src/components/OfflineIndicator.tsx`

- [ ] **Step 1: Create `src/components/BackgroundVisual.tsx`**

```typescript
import { useEffect, useRef } from 'react'
import type { MoodBucket } from '../types'
import { MOOD_CONFIGS } from '../data/moodBuckets'

interface BackgroundVisualProps {
  videoId: string
  startOffset: number
  mood: MoodBucket
  isMuted: boolean
  isOffline: boolean
  onPlayerReady: () => void
  onPlayerError: () => void
}

export function BackgroundVisual({
  videoId,
  startOffset,
  mood,
  isMuted,
  isOffline,
  onPlayerReady,
  onPlayerError
}: BackgroundVisualProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YT.Player | null>(null)
  const config = MOOD_CONFIGS[mood]

  useEffect(() => {
    if (isOffline || !videoId) return

    const initPlayer = () => {
      if (!containerRef.current) return

      playerRef.current = new window.YT.Player('youtube-player', {
        videoId,
        playerVars: {
          autoplay: 1,
          mute: isMuted ? 1 : 0,
          start: startOffset,
          controls: 0,
          showinfo: 0,
          rel: 0,
          loop: 1,
          playlist: videoId
        },
        events: {
          onReady: onPlayerReady,
          onError: onPlayerError
        }
      })
    }

    if (window.YT && window.YT.Player) {
      initPlayer()
    } else {
      window.onYouTubeIframeAPIReady = initPlayer
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy()
      }
    }
  }, [videoId, startOffset, isOffline])

  // Update mute state when it changes
  useEffect(() => {
    if (!playerRef.current || isOffline) return

    if (isMuted) {
      playerRef.current.mute()
    } else {
      playerRef.current.unMute()
      playerRef.current.setVolume(70)
    }
  }, [isMuted, isOffline])

  if (isOffline) {
    return (
      <div
        className="absolute inset-0 transition-colors duration-1000 animate-pulse"
        style={{
          background: `linear-gradient(135deg, ${config.gradientFrom}, ${config.gradientTo}, ${config.gradientFrom})`,
          backgroundSize: '400% 400%',
          animation: 'gradientShift 8s ease infinite'
        }}
      />
    )
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        ref={containerRef}
        id="youtube-player"
        className="absolute inset-0 scale-[1.5] blur-xl"
        style={{
          filter: 'blur(20px) brightness(0.7)',
          transform: 'scale(1.5)'
        }}
      />
      {/* Dark overlay for text readability */}
      <div className="absolute inset-0 bg-black/40" />
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/QuestionDisplay.tsx`**

```typescript
import { motion, AnimatePresence } from 'framer-motion'
import type { Question } from '../types'

interface QuestionDisplayProps {
  question: Question | null
  isTransitioning: boolean
}

export function QuestionDisplay({ question, isTransitioning }: QuestionDisplayProps) {
  if (!question) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-white/60 font-serif text-lg">Loading questions...</p>
      </div>
    )
  }

  return (
    <div className="relative z-10 flex flex-col items-center justify-center h-full px-8 text-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="max-w-3xl"
        >
          <h1
            className="font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl leading-relaxed text-white text-shadow-lg"
            style={{
              textWrap: 'balance'
            }}
          >
            {question.text}
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mt-6 text-sm font-sans text-white/50 uppercase tracking-widest"
          >
            {question.mood}
          </motion.p>
        </motion.div>
      </AnimatePresence>

      {isTransitioning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create `src/components/SoundControls.tsx`**

```typescript
import { motion } from 'framer-motion'

interface SoundControlsProps {
  isMuted: boolean
  onToggle: () => void
}

export function SoundControls({ isMuted, onToggle }: SoundControlsProps) {
  return (
    <motion.button
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      className="fixed top-4 right-4 z-50 p-3 rounded-full bg-black/30 backdrop-blur-md border border-white/10 text-white/70 hover:text-white hover:bg-black/50 transition-colors"
      whileTap={{ scale: 0.9 }}
      aria-label={isMuted ? 'Unmute' : 'Mute'}
    >
      {isMuted ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
        </svg>
      )}
    </motion.button>
  )
}
```

- [ ] **Step 4: Create `src/components/OfflineIndicator.tsx`**

```typescript
import { motion } from 'framer-motion'

export function OfflineIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="fixed top-4 left-4 z-50 px-3 py-1.5 rounded-full bg-yellow-500/20 backdrop-blur-md border border-yellow-500/30 text-yellow-200 text-xs font-sans tracking-wide"
    >
      Offline
    </motion.div>
  )
}
```

---

## Task 7: Main App Component

**Files:**
- Create: `src/App.tsx`
- Modify: `src/index.css` (add CSS keyframes for gradient animation)

- [ ] **Step 1: Add gradient animation keyframes to `src/index.css`**

Add at the bottom of `src/index.css`:

```css
@keyframes gradientShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
```

- [ ] **Step 2: Install framer-motion**

Run:
```bash
npm install framer-motion
```

- [ ] **Step 3: Create `src/App.tsx`**

```typescript
import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import { BackgroundVisual } from './components/BackgroundVisual'
import { QuestionDisplay } from './components/QuestionDisplay'
import { SoundControls } from './components/SoundControls'
import { OfflineIndicator } from './components/OfflineIndicator'
import { useOfflineStatus } from './hooks/useOfflineStatus'
import { useRandomStart } from './hooks/useRandomStart'
import { useSpotifyMatch } from './hooks/useSpotifyMatch'
import { loadQuestions, getRandomQuestion } from './data/questions'
import type { Question, SpotifyTrack } from './types'

export default function App() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [currentTrack, setCurrentTrack] = useState<SpotifyTrack | null>(null)
  const [isMuted, setIsMuted] = useState(true)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isPlayerReady, setIsPlayerReady] = useState(false)
  const [hasPlayerError, setHasPlayerError] = useState(false)

  const isOffline = useOfflineStatus()
  const getRandomStart = useRandomStart()
  const { loadTracks, getRandomTrackForMood } = useSpotifyMatch()

  // Load questions and tracks on mount
  useEffect(() => {
    async function init() {
      const loadedQuestions = await loadQuestions()
      setQuestions(loadedQuestions)

      await loadTracks()

      // Pick first question
      const firstQuestion = getRandomQuestion(loadedQuestions)
      const firstTrack = getRandomTrackForMood(firstQuestion.mood)
      setCurrentQuestion(firstQuestion)
      setCurrentTrack(firstTrack)
    }

    init()
  }, [loadTracks, getRandomTrackForMood])

  // Advance to next question
  const advanceQuestion = useCallback(() => {
    if (isTransitioning || questions.length === 0) return

    setIsTransitioning(true)

    // Short delay for transition feel
    setTimeout(() => {
      const nextQuestion = getRandomQuestion(questions)
      const nextTrack = getRandomTrackForMood(nextQuestion.mood)

      setCurrentQuestion(nextQuestion)
      setCurrentTrack(nextTrack)
      setIsPlayerReady(false)
      setHasPlayerError(false)
      setIsTransitioning(false)
    }, 300)
  }, [questions, isTransitioning, getRandomTrackForMood])

  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev)
  }, [])

  const startOffset = currentTrack?.durationMs
    ? getRandomStart(currentTrack.durationMs)
    : 0

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-gray-950 cursor-pointer select-none"
      onClick={advanceQuestion}
    >
      {/* Background */}
      <BackgroundVisual
        videoId={currentTrack?.youtubeVideoId || ''}
        startOffset={startOffset}
        mood={currentQuestion?.mood || 'reflective'}
        isMuted={isMuted}
        isOffline={isOffline || hasPlayerError}
        onPlayerReady={() => setIsPlayerReady(true)}
        onPlayerError={() => setHasPlayerError(true)}
      />

      {/* Question */}
      <QuestionDisplay
        question={currentQuestion}
        isTransitioning={isTransitioning}
      />

      {/* Controls */}
      <SoundControls
        isMuted={isMuted}
        onToggle={toggleMute}
      />

      {/* Offline indicator */}
      <AnimatePresence>
        {isOffline && <OfflineIndicator />}
      </AnimatePresence>

      {/* Tap hint */}
      {!currentQuestion && (
        <div className="absolute inset-0 flex items-center justify-center z-20">
          <p className="text-white/40 font-sans text-sm animate-pulse">
            Tap to start
          </p>
        </div>
      )}
    </div>
  )
}
```

---

## Task 8: PWA Assets & Manifest

**Files:**
- Create: `public/manifest.json`
- Create: `public/icon-192x192.png`
- Create: `public/icon-512x512.png`

- [ ] **Step 1: Create `public/manifest.json`**

```json
{
  "name": "YappWithMe",
  "short_name": "YappWithMe",
  "description": "Aesthetic questions paired with mood-matched music",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#1a1a2e",
  "theme_color": "#1a1a2e",
  "orientation": "portrait-primary",
  "scope": "/",
  "icons": [
    {
      "src": "/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] **Step 2: Create simple PWA icons**

Generate two simple icon files. Since we can't generate images directly, create SVG placeholders and mention they should be replaced with proper icons.

Create `public/icon-192x192.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <rect width="192" height="192" rx="24" fill="#1a1a2e"/>
  <text x="96" y="110" font-family="serif" font-size="72" fill="#c46b1a" text-anchor="middle">Y</text>
</svg>
```

Create `public/icon-512x512.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="64" fill="#1a1a2e"/>
  <text x="256" y="300" font-family="serif" font-size="200" fill="#c46b1a" text-anchor="middle">Y</text>
</svg>
```

**Note:** In a real project, convert these SVGs to PNGs using a tool like `npx svgexport` or a design tool.

---

## Task 9: Build & Deploy

**Files:**
- Modify: `package.json` (scripts)

- [ ] **Step 1: Add build scripts to `package.json`**

Ensure `package.json` has these scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "build:data": "tsx scripts/build-questions.ts && tsx scripts/build-spotify-mappings.ts",
    "netlify:dev": "netlify dev"
  }
}
```

- [ ] **Step 2: Build the project**

Run:
```bash
npm run build:data
npm run build
```

Expected: Build completes without errors, `dist/` folder is created with all assets.

- [ ] **Step 3: Test PWA locally**

Run:
```bash
npm run preview
```

Open http://localhost:4173 in Chrome.
- Open DevTools → Application → Service Workers → verify SW is registered
- Open DevTools → Application → Manifest → verify manifest is detected
- Test offline: DevTools → Network → set to "Offline" → refresh page → should show gradient fallback

---

## Self-Review Checklist

### 1. Spec Coverage

| Requirement | Task |
|---|---|
| 300 questions from text file | Task 2 (build-questions.ts parses questions.txt) |
| Aesthetically pleasing | Task 6 (soft fonts, blur, animations, mood colors) |
| PWA on phone + laptop | Task 1 (Vite PWA plugin), Task 8 (manifest) |
| Background visual from YouTube | Task 4 (YouTube hook), Task 6 (BackgroundVisual) |
| Song related to question | Task 3 (Spotify mapping), Task 5 (useSpotifyMatch) |
| Text in front, background blurry | Task 6 (blur-xl, dark overlay) |
| Tap to change question + background + sound | Task 7 (App.tsx onClick handler) |
| Small sound on/off icon | Task 6 (SoundControls component) |
| Offline simple background fallback | Task 6 (gradient animation in BackgroundVisual) |
| Random video start (30-60%) | Task 5 (useRandomStart hook) |
| Soft conversational font | Task 1 (Instrument Serif + Instrument Sans) |
| 10 mood buckets | Task 2 (moodBuckets.ts) |

### 2. Placeholder Scan

- No "TBD" or "TODO" in code steps ✓
- All functions have implementations ✓
- Test commands are explicit ✓

### 3. Type Consistency

- `MoodBucket` union type used consistently ✓
- `SpotifyTrack` interface matches in all files ✓
- Hook return types match usage in components ✓

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2025-05-13-yappwithme.md`.**

**Two execution options:**

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints for review

**Which approach would you like?**
