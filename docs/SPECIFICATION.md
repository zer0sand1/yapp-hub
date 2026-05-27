# yappwithme — Developer Specification

## Project Overview

**yappwithme** is a progressive web app (PWA) that displays thought-provoking questions with immersive background visuals and music. Inspired by [TheSoundOf.Love](https://thesoundof.love/), it creates a meditative, full-screen experience where each question is paired with a blurred YouTube video background and a matching song. Users tap to advance through questions, with the option to toggle sound on/off.

**App Name:** yappwithme
**Tech Stack:** React + Vite
**Target Platforms:** Mobile (PWA), Desktop (PWA)
**Offline Support:** Graceful degradation with animated CSS gradients

---

## Functional Requirements

### Core Experience
1. **Full-screen immersive display** — Each question occupies the entire viewport with a blurred video background
2. **Tap/click to advance** — Single-tap anywhere (except controls) changes to the next question
3. **Question display** — Large, centered text with soft, conversational typography
4. **Background video** — Blurred YouTube video related to the current question's mood
5. **Audio playback** — The YouTube video's audio plays (starting from a random midpoint)
6. **Mute toggle** — Small, unobtrusive icon to toggle sound on/off
7. **Offline fallback** — When no internet: animated CSS gradient background, no audio, questions still advance
8. **Offline indicator** — Very small, subtle indicator showing offline status

### Mood-Driven Experience
- Each question belongs to one of 10 mood buckets
- Background color palette shifts based on the current mood
- Music/visuals correlate with the mood category
- Video start time is randomized between 30-60% of duration

### PWA Requirements
- Installable on mobile and desktop
- Service Worker for offline question access
- Web App Manifest with proper icons
- Responsive design (works on all screen sizes)

---

## Architecture

### High-Level Design
```
┌─────────────────────────────────────┐
│         yappwithme PWA              │
├─────────────────────────────────────┤
│  Presentation Layer (React)         │
│  ├─ App (state container)           │
│  ├─ QuestionDisplay (fullscreen)    │
│  ├─ VideoBackground (YouTube iframe)│
│  ├─ Controls (mute, offline)        │
│  └─ OfflineFallback (CSS gradient)  │
├─────────────────────────────────────┤
│  Logic Layer                        │
│  ├─ QuestionManager (shuffle, next) │
│  ├─ MoodEngine (bucket assignment)  │
│  ├─ YouTubePlayer (iframe API)      │
│  └─ SpotifyMatcher (song selection) │
├─────────────────────────────────────┤
│  Data Layer                         │
│  ├─ questions.json (308 questions)  │
│  ├─ moodConfig.json (bucket defs)   │
│  └─ songPool.json (curated tracks)  │
├─────────────────────────────────────┤
│  Infrastructure                     │
│  ├─ Service Worker (offline cache)  │
│  ├─ Web App Manifest                │
│  └─ Vite build system               │
└─────────────────────────────────────┘
```

### Tech Stack Details
- **Framework:** React 18+ (functional components + hooks)
- **Build Tool:** Vite
- **Styling:** CSS Modules (scoped styles per component)
- **PWA:** vite-plugin-pwa (or manual service worker)
- **YouTube:** YouTube IFrame Player API
- **Spotify:** Spotify Web API (for song metadata/search)
- **State Management:** React Context (simple, no Redux needed)
- **Font:** Google Fonts — Comfortaa, Nunito, or Quicksand (soft, rounded, conversational)

---

## Data Model

### Question Object
```typescript
interface Question {
  id: number;              // 1-308
  text: string;            // The question text
  mood: MoodBucket;        // Assigned mood category
}
```

### Mood Bucket Enum
```typescript
type MoodBucket = 
  | 'reflective'     // 65 questions (21.2%) — introspective, about meaning, gratitude
  | 'playful'        // 66 questions (21.5%) — quirky, fun, lighthearted hypotheticals
  | 'vulnerable'     // 55 questions (17.9%) — fears, regrets, raw emotions
  | 'joyful'         // 42 questions (13.7%) — happiness, dreams, positive aspirations
  | 'nostalgic'      // 27 questions (8.8%) — memories, past, childhood
  | 'curious'        // 23 questions (7.5%) — what-ifs, imagination, adventure
  | 'philosophical'  // 22 questions (7.2%) — meaning of life, existence
  | 'conversational' // ~8-10 questions — low-stakes icebreakers
  | 'social'         // ~12 questions — relationships, people dynamics
  | 'romantic';      // 5 questions (1.6%) — love, relationships (to be expanded)
```

### Mood Configuration
```typescript
interface MoodConfig {
  bucket: MoodBucket;
  label: string;           // Display label
  primaryColor: string;    // Main gradient color
  secondaryColor: string;  // Secondary gradient color
  accentColor: string;     // Text accent
  musicVibe: string;       // Description for song matching
  gradientKeyframes: string; // CSS animation keyframes name
}
```

### Song Pool Entry
```typescript
interface SongEntry {
  id: string;              // Unique ID
  title: string;
  artist: string;
  youtubeId: string;       // YouTube video ID
  spotifyUri?: string;     // Spotify URI (optional)
  mood: MoodBucket;        // Which mood this matches
  duration: number;        // Duration in seconds
  tags: string[];          // Additional tags for matching
}
```

---

## Component Specification

### 1. App Component (`App.jsx`)
**Responsibility:** Root state container, orchestrates all child components.

**State:**
```typescript
interface AppState {
  questions: Question[];           // All questions, shuffled
  currentIndex: number;            // Current question index
  isMuted: boolean;                // Global mute state
  isOnline: boolean;               // Network status
  currentMood: MoodBucket;         // Current question's mood
  isLoading: boolean;              // Video loading state
  hasInteracted: boolean;          // Has user tapped yet? (for autoplay policy)
}
```

**Key Methods:**
- `nextQuestion()` — Advance to next question, trigger video/song change
- `toggleMute()` — Toggle global audio state
- `handleInteraction()` — Mark first user interaction (required for autoplay)

### 2. QuestionDisplay Component (`QuestionDisplay.jsx`)
**Responsibility:** Render the current question text with mood-appropriate styling.

**Props:**
```typescript
interface QuestionDisplayProps {
  question: Question;
  moodConfig: MoodConfig;
  onTap: () => void;
}
```

**Styling Requirements:**
- Centered both vertically and horizontally
- Large font size (responsive: `clamp(1.5rem, 5vw, 3rem)`)
- Soft, rounded font family
- Text shadow for readability over video
- Subtle fade-in animation on question change
- Max width: 80vw (desktop), 90vw (mobile)
- Padding: 2rem

### 3. VideoBackground Component (`VideoBackground.jsx`)
**Responsibility:** YouTube video player as blurred background.

**Props:**
```typescript
interface VideoBackgroundProps {
  videoId: string;
  startTime: number;      // Start time in seconds (randomized)
  isMuted: boolean;
  onReady: () => void;
  onError: () => void;
}
```

**Implementation:**
- Uses YouTube IFrame Player API
- Video fills viewport (`position: fixed; inset: 0`)
- Heavy blur filter: `filter: blur(20px) brightness(0.6)`
- Scale up to cover edges: `transform: scale(1.2)`
- Z-index: -1 (behind everything)
- Autoplay on load (after user interaction)
- Loop enabled
- Mute state synced with global state

**YouTube Player Parameters:**
```javascript
{
  autoplay: 1,
  mute: isMuted ? 1 : 0,
  start: startTime,
  loop: 1,
  playlist: videoId,  // Required for loop to work
  controls: 0,
  showinfo: 0,
  rel: 0,
  modestbranding: 1,
  playsinline: 1  // Critical for mobile
}
```

### 4. OfflineFallback Component (`OfflineFallback.jsx`)
**Responsibility:** Animated CSS gradient background when offline.

**Props:**
```typescript
interface OfflineFallbackProps {
  moodConfig: MoodConfig;
}
```

**Implementation:**
- Full-screen div with CSS gradient background
- Animated gradient shift (CSS `@keyframes`)
- Colors pulled from mood configuration
- Subtle, slow animation (15-20s cycle)
- No blur needed (it's the main visual)

### 5. Controls Component (`Controls.jsx`)
**Responsibility:** Mute toggle and offline indicator.

**Props:**
```typescript
interface ControlsProps {
  isMuted: boolean;
  isOnline: boolean;
  onToggleMute: () => void;
}
```

**Styling Requirements:**
- Position: `absolute; bottom: 2rem; right: 2rem`
- Very small icons (24px)
- Low opacity by default (0.5), full opacity on hover
- Mute icon: Speaker with slash when muted
- Offline icon: Small wifi-off icon when offline
- Z-index: 10

### 6. MoodEngine (Utility Module)
**Responsibility:** Question categorization and mood assignment.

**Key Methods:**
- `categorizeQuestion(questionText: string): MoodBucket` — Auto-assign mood based on keywords
- `getMoodConfig(bucket: MoodBucket): MoodConfig` — Return config for bucket
- `getSongForMood(bucket: MoodBucket): SongEntry` — Select random song from pool

**Keyword Mapping Rules:**
```javascript
const moodKeywords = {
  reflective: ['grateful', 'gratitude', 'impact', 'advice', 'lesson', 'proud', 'remember', 'reflect', 'meaning', 'purpose'],
  nostalgic: ['childhood', 'memory', 'remember', 'grew up', 'past', 'used to', 'again', 'revisit'],
  romantic: ['love', 'kiss', 'relationship', 'partner', 'soulmate', 'crush', 'heart'],
  curious: ['time machine', 'if you could', 'imagine', 'superpower', 'future', 'what if', 'choose'],
  vulnerable: ['cry', 'fear', 'regret', 'death', 'die', 'secret', 'pain', 'ashamed', 'embarrassing', 'worst'],
  joyful: ['happy', 'happiest', 'excited', 'accomplishment', 'proud', 'dream', 'smile', 'fun', 'celebrate'],
  philosophical: ['believe', 'meaning', 'purpose', 'fate', 'god', 'success', 'die', 'afterlife', 'extinct'],
  playful: ['animal', 'superhero', 'mythical', 'joke', 'funny', 'weird', 'quirky', 'silly'],
  conversational: ['recent', 'last time', 'currently', 'year', 'talk about'],
  social: ['friend', 'family', 'people', 'someone', 'person', 'meet', 'relationship', 'others']
};
```

---

## State Management

### Context API Structure
```typescript
// AppContext.js
const AppContext = createContext();

const initialState = {
  questions: [],
  currentIndex: 0,
  isMuted: true,        // Start muted (browser autoplay policy)
  isOnline: navigator.onLine,
  currentMood: 'reflective',
  isLoading: true,
  hasInteracted: false
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_QUESTIONS':
      return { ...state, questions: action.payload };
    case 'NEXT_QUESTION':
      return { 
        ...state, 
        currentIndex: (state.currentIndex + 1) % state.questions.length,
        currentMood: state.questions[(state.currentIndex + 1) % state.questions.length].mood,
        isLoading: true
      };
    case 'TOGGLE_MUTE':
      return { ...state, isMuted: !state.isMuted };
    case 'SET_ONLINE':
      return { ...state, isOnline: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_INTERACTED':
      return { ...state, hasInteracted: true };
    default:
      return state;
  }
}
```

---

## API Integration

### YouTube IFrame Player API
**Purpose:** Background video playback.

**Setup:**
```javascript
// Load YouTube IFrame API script dynamically
const loadYouTubeAPI = () => {
  return new Promise((resolve) => {
    if (window.YT) {
      resolve(window.YT);
      return;
    }
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    document.head.appendChild(tag);
  });
};
```

**Player Initialization:**
```javascript
const player = new YT.Player('player', {
  videoId: currentVideoId,
  playerVars: {
    autoplay: 1,
    mute: isMuted ? 1 : 0,
    start: startTime,
    loop: 1,
    playlist: currentVideoId,
    controls: 0,
    showinfo: 0,
    rel: 0,
    modestbranding: 1,
    playsinline: 1
  },
  events: {
    onReady: () => setLoading(false),
    onError: () => handleVideoError()
  }
});
```

### Spotify Web API (Song Matching)
**Purpose:** Intelligent song selection per mood.

**API Flow:**
1. No user authentication needed for basic features
2. Use Client Credentials flow for server-side (if building a tiny backend)
3. OR: Use pre-curated song pool (recommended for simplicity)

**Recommendation:** Skip live Spotify API integration for MVP. Instead, pre-curate a song pool per mood bucket with YouTube video IDs. This eliminates:
- API keys and rate limits
- OAuth complexity
- Network dependency for song selection

**Future Enhancement:** Add Spotify API for richer song discovery.

---

## Data Files

### 1. `src/data/questions.json`
```json
[
  {
    "id": 1,
    "text": "What is the smallest thing for which you are grateful?",
    "mood": "reflective"
  },
  {
    "id": 2,
    "text": "Who has had the most positive impact on your life?",
    "mood": "social"
  }
]
```

### 2. `src/data/moodConfig.json`
```json
{
  "reflective": {
    "label": "Reflective",
    "primaryColor": "#2c3e50",
    "secondaryColor": "#3498db",
    "accentColor": "#ecf0f1",
    "gradientKeyframes": "reflectiveGradient"
  },
  "playful": {
    "label": "Playful",
    "primaryColor": "#e74c3c",
    "secondaryColor": "#f39c12",
    "accentColor": "#fff",
    "gradientKeyframes": "playfulGradient"
  }
  // ... etc for all 10 moods
}
```

### 3. `src/data/songPool.json`
```json
[
  {
    "id": "reflective-1",
    "title": "Gymnopédie No. 1",
    "artist": "Erik Satie",
    "youtubeId": "S-Xm7s9eGxU",
    "mood": "reflective",
    "duration": 186,
    "tags": ["piano", "ambient", "slow"]
  }
]
```

---

## Styling Architecture

### CSS Variables (Global)
```css
:root {
  --font-primary: 'Comfortaa', cursive;  /* Soft, rounded, conversational */
  --text-color: #ffffff;
  --text-shadow: 0 2px 10px rgba(0,0,0,0.8);
  --control-opacity: 0.5;
  --control-hover-opacity: 1;
  --transition-fast: 0.2s ease;
  --transition-medium: 0.5s ease;
}
```

### Keyframe Animations
```css
/* Offline gradient animations per mood */
@keyframes reflectiveGradient {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

@keyframes playfulGradient {
  0% { background-position: 0% 0%; }
  50% { background-position: 100% 100%; }
  100% { background-position: 0% 0%; }
}
```

### Question Text Styling
```css
.question-text {
  font-family: var(--font-primary);
  font-size: clamp(1.5rem, 5vw, 3rem);
  color: var(--text-color);
  text-shadow: var(--text-shadow);
  text-align: center;
  max-width: 80vw;
  line-height: 1.6;
  padding: 2rem;
  user-select: none;  /* Prevent text selection on tap */
  animation: fadeIn 0.6s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
```

### Video Background Styling
```css
.video-background {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
}

.video-background iframe {
  width: 120%;
  height: 120%;
  position: absolute;
  top: -10%;
  left: -10%;
  filter: blur(20px) brightness(0.6);
  transform: scale(1.1);
}
```

---

## Offline Support

### Service Worker Strategy
**Cache-First for static assets:**
- `index.html`
- JS/CSS bundles
- Font files
- `questions.json`
- `moodConfig.json`

**Network-First for API calls:**
- YouTube API (fallback to offline mode)

### Implementation (vite-plugin-pwa)
```javascript
// vite.config.js
import { VitePWA } from 'vite-plugin-pwa';

export default {
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'yappwithme',
        short_name: 'yappwithme',
        description: 'Thought-provoking questions with immersive music and visuals',
        theme_color: '#2c3e50',
        background_color: '#1a1a2e',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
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
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/www\.youtube\.com\/iframe_api/,
            handler: 'NetworkOnly'
          }
        ]
      }
    })
  ]
};
```

### Online/Offline Detection
```javascript
const [isOnline, setIsOnline] = useState(navigator.onLine);

useEffect(() => {
  const handleOnline = () => setIsOnline(true);
  const handleOffline = () => setIsOnline(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}, []);
```

---

## Error Handling

### Video Load Errors
```javascript
const handleVideoError = (error) => {
  console.error('Video failed to load:', error);
  // Fall back to next song in pool
  const nextSong = getNextSongForMood(currentMood);
  setCurrentVideoId(nextSong.youtubeId);
};
```

### Network Errors
- If YouTube API fails: Switch to offline gradient mode
- If Spotify API fails (if implemented): Use fallback song pool
- If questions.json fails: Show error message with retry button

### General Error Boundary
```javascript
class ErrorBoundary extends React.Component {
  state = { hasError: false };
  
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  
  componentDidCatch(error, info) {
    console.error('App error:', error, info);
  }
  
  render() {
    if (this.state.hasError) {
      return <div className="error-fallback">Something went wrong. Refresh to try again.</div>;
    }
    return this.props.children;
  }
}
```

---

## File Structure

```
yappwithme/
├── public/
│   ├── icon-192x192.png
│   ├── icon-512x512.png
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── App.jsx
│   │   ├── QuestionDisplay.jsx
│   │   ├── QuestionDisplay.module.css
│   │   ├── VideoBackground.jsx
│   │   ├── VideoBackground.module.css
│   │   ├── OfflineFallback.jsx
│   │   ├── OfflineFallback.module.css
│   │   ├── Controls.jsx
│   │   ├── Controls.module.css
│   │   └── ErrorBoundary.jsx
│   ├── context/
│   │   └── AppContext.js
│   ├── data/
│   │   ├── questions.json
│   │   ├── moodConfig.json
│   │   └── songPool.json
│   ├── utils/
│   │   ├── moodEngine.js
│   │   ├── shuffleArray.js
│   │   └── youtubeAPI.js
│   ├── styles/
│   │   ├── global.css
│   │   └── variables.css
│   ├── main.jsx
│   └── index.html
├── docs/
│   └── superpowers/
│       └── plans/
│           └── 2024-01-15-yappwithme.md
├── vite.config.js
├── package.json
└── README.md
```

---

## Testing Plan

### Unit Tests (Jest + React Testing Library)

**1. MoodEngine Tests**
```javascript
describe('MoodEngine', () => {
  test('categorizes gratitude question as reflective', () => {
    const result = categorizeQuestion('What are you grateful for?');
    expect(result).toBe('reflective');
  });
  
  test('categorizes childhood question as nostalgic', () => {
    const result = categorizeQuestion('What is your favorite childhood memory?');
    expect(result).toBe('nostalgic');
  });
  
  test('returns valid mood for all 308 questions', () => {
    questions.forEach(q => {
      const mood = categorizeQuestion(q.text);
      expect(Object.keys(moodConfig)).toContain(mood);
    });
  });
});
```

**2. QuestionDisplay Tests**
```javascript
describe('QuestionDisplay', () => {
  test('renders question text', () => {
    render(<QuestionDisplay question={mockQuestion} moodConfig={mockConfig} onTap={jest.fn()} />);
    expect(screen.getByText(mockQuestion.text)).toBeInTheDocument();
  });
  
  test('calls onTap when clicked', () => {
    const onTap = jest.fn();
    render(<QuestionDisplay question={mockQuestion} moodConfig={mockConfig} onTap={onTap} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onTap).toHaveBeenCalled();
  });
});
```

**3. App State Tests**
```javascript
describe('App Reducer', () => {
  test('advances to next question', () => {
    const state = { currentIndex: 0, questions: mockQuestions };
    const newState = appReducer(state, { type: 'NEXT_QUESTION' });
    expect(newState.currentIndex).toBe(1);
  });
  
  test('toggles mute state', () => {
    const state = { isMuted: false };
    const newState = appReducer(state, { type: 'TOGGLE_MUTE' });
    expect(newState.isMuted).toBe(true);
  });
});
```

### Integration Tests

**1. Full User Flow**
```javascript
test('user can tap through questions', async () => {
  render(<App />);
  
  // Wait for initial load
  await waitFor(() => screen.getByRole('button'));
  
  const firstQuestion = screen.getByRole('button').textContent;
  
  // Tap to next
  fireEvent.click(screen.getByRole('button'));
  
  // Should show different question
  await waitFor(() => {
    expect(screen.getByRole('button').textContent).not.toBe(firstQuestion);
  });
});
```

**2. Offline Mode**
```javascript
test('switches to offline view when network is lost', async () => {
  render(<App />);
  
  // Simulate offline
  window.dispatchEvent(new Event('offline'));
  
  await waitFor(() => {
    expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
  });
});
```

### E2E Tests (Playwright)

**1. Basic Interaction**
```javascript
test('tap advances question', async ({ page }) => {
  await page.goto('http://localhost:5173');
  
  const firstQuestion = await page.textContent('[data-testid="question-text"]');
  await page.click('body');
  const secondQuestion = await page.textContent('[data-testid="question-text"]');
  
  expect(secondQuestion).not.toBe(firstQuestion);
});
```

**2. Mute Toggle**
```javascript
test('mute button toggles audio', async ({ page }) => {
  await page.goto('http://localhost:5173');
  
  await page.click('[data-testid="mute-toggle"]');
  const videoMuted = await page.evaluate(() => {
    return document.querySelector('iframe').src.includes('mute=1');
  });
  
  expect(videoMuted).toBe(true);
});
```

### Manual Testing Checklist
- [ ] Install as PWA on iOS Safari
- [ ] Install as PWA on Android Chrome
- [ ] Install as PWA on Desktop Chrome
- [ ] Test offline mode (airplane mode)
- [ ] Test mute/unmute
- [ ] Test 50+ question transitions
- [ ] Verify random video start points
- [ ] Check color changes per mood
- [ ] Test responsiveness (320px to 2560px width)

---

## Performance Considerations

1. **Lazy load YouTube API** — Only load when needed
2. **Preload next video** — After current loads, prepare next in background
3. **Debounce taps** — 500ms minimum between question changes
4. **Optimize bundle** — Code split with dynamic imports
5. **Font loading** — Use `font-display: swap` to prevent FOIT
6. **Image optimization** — Use WebP for icons, proper sizing
7. **Service Worker** — Cache all static assets aggressively

---

## Security

1. **YouTube iframe** — Use `sandbox` attribute if possible
2. **CSP headers** — Restrict to necessary domains only
3. **No sensitive data** — No user accounts, passwords, or PII
4. **HTTPS required** — For PWA installation and Service Worker

---

## Deployment

**Recommended:** Netlify, Vercel, or GitHub Pages (all support HTTPS and SPAs).

**Build command:** `npm run build`
**Output directory:** `dist/`

---

## Future Enhancements (Post-MVP)

1. **Live Spotify API** — Richer song matching with audio features
2. **Question favorites** — Let users save questions locally
3. **Share question** — Generate shareable links for specific questions
4. **Custom question lists** — Allow users to upload their own questions
5. **Dark/light mode toggle** — Beyond mood-based colors
6. **Transition animations** — Smooth crossfade between questions
7. **Statistics** — Track which questions you've seen

---

## Mood Bucket Color Palette (Initial)

| Mood | Primary | Secondary | Accent | Vibe |
|------|---------|-----------|--------|------|
| Reflective | #2c3e50 | #3498db | #ecf0f1 | Deep blue, calm |
| Playful | #e74c3c | #f39c12 | #fff | Warm, energetic |
| Vulnerable | #8e44ad | #2c3e50 | #ecf0f1 | Purple, intimate |
| Joyful | #f39c12 | #e74c3c | #fff | Bright, warm |
| Nostalgic | #d35400 | #e67e22 | #fff | Amber, sunset |
| Curious | #1abc9c | #16a085 | #fff | Teal, adventurous |
| Philosophical | #34495e | #7f8c8d | #ecf0f1 | Gray, contemplative |
| Conversational | #27ae60 | #2ecc71 | #fff | Green, easy |
| Social | #c0392b | #e74c3c | #fff | Red, connected |
| Romantic | #e91e63 | #f06292 | #fff | Pink, warm |

---

## Open Questions for Development

1. **Font choice:** Comfortaa, Nunito, or Quicksand? (All Google Fonts, soft and rounded)
2. **Icon set:** Lucide React (lightweight, tree-shakeable) or Phosphor Icons
3. **Song pool size:** Start with 3-5 songs per mood (30-50 total), expand later
4. **YouTube playlist source:** Manually curated or algorithmic?
5. **Question shuffle:** Random or sequential? (Recommendation: Shuffle on first load, remember position)

---

## Implementation Order (Recommended)

1. **Phase 1:** Project setup (Vite + React + PWA config)
2. **Phase 2:** Data layer (questions.json, moodConfig.json, songPool.json)
3. **Phase 3:** Core components (App, QuestionDisplay, Controls)
4. **Phase 4:** YouTube integration (VideoBackground, player API)
5. **Phase 5:** Offline support (Service Worker, OfflineFallback)
6. **Phase 6:** Mood engine (auto-categorization, color switching)
7. **Phase 7:** Polish (animations, transitions, responsive)
8. **Phase 8:** Testing (unit, integration, E2E)
9. **Phase 9:** PWA testing and deployment

---

**Document Version:** 1.0
**Last Updated:** 2024-01-15
**Status:** Ready for implementation
