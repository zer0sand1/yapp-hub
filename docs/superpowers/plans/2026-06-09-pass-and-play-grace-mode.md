# Pass & Play Grace Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Disable Play Online only in production builds, show a full-screen grace message with Back, and keep Pass & Play fully available.

**Architecture:** Add a small feature-flag helper based on `import.meta.env.PROD`, render a reusable Grace screen when online is disabled, and guard the `?join=` deep-link entry in `App.jsx`.

**Tech Stack:** React 19, Vite, CSS Modules, Vitest + Testing Library.

---

## File Structure (Planned)

- Create: `yappwithme/src/config/featureFlags.js` — centralized feature flags.
- Create: `yappwithme/src/components/GraceScreen.jsx` — full-screen grace message UI.
- Create: `yappwithme/src/components/GraceScreen.module.css` — Grace screen styling.
- Modify: `yappwithme/src/components/LandingScreen.jsx` — disable Play Remotely in prod and route to Grace.
- Modify: `yappwithme/src/components/LandingScreen.module.css` — disabled button styling.
- Modify: `yappwithme/src/App.jsx` — render Grace screen and guard `?join=` in prod.
- Create: `yappwithme/src/__tests__/landingScreenGrace.test.jsx` — LandingScreen behavior tests.
- Create: `yappwithme/src/__tests__/onlineGraceGuard.test.jsx` — App deep-link guard test.

---

### Task 1: LandingScreen grace gating (prod only)

**Files:**
- Create: `yappwithme/src/config/featureFlags.js`
- Create: `yappwithme/src/__tests__/landingScreenGrace.test.jsx`
- Modify: `yappwithme/src/components/LandingScreen.jsx`
- Modify: `yappwithme/src/components/LandingScreen.module.css`

- [ ] **Step 1: Write failing tests for LandingScreen behavior**

```jsx
// yappwithme/src/__tests__/landingScreenGrace.test.jsx
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LandingScreen from '../components/LandingScreen';
import { isOnlineDisabledInProd } from '../config/featureFlags';

const dispatch = vi.fn();

vi.mock('../context/GameContext', () => ({
  useGameContext: () => ({ dispatch }),
}));

vi.mock('../config/featureFlags', () => ({
  isOnlineDisabledInProd: vi.fn(),
}));

describe('LandingScreen online gating', () => {
  beforeEach(() => {
    dispatch.mockClear();
    sessionStorage.clear();
  });

  it('shows grace screen when online is disabled in prod', async () => {
    vi.mocked(isOnlineDisabledInProd).mockReturnValue(true);
    const user = userEvent.setup();
    render(<LandingScreen />);

    const onlineButton = screen.getByRole('button', { name: /play remotely/i });
    expect(onlineButton).toHaveAttribute('aria-disabled', 'true');

    await user.click(onlineButton);
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PHASE', payload: 'grace' });
  });

  it('starts remote flow when online is enabled', async () => {
    vi.mocked(isOnlineDisabledInProd).mockReturnValue(false);
    const user = userEvent.setup();
    render(<LandingScreen />);

    const onlineButton = screen.getByRole('button', { name: /play remotely/i });
    expect(onlineButton).not.toHaveAttribute('aria-disabled', 'true');

    await user.click(onlineButton);
    expect(dispatch).toHaveBeenCalledWith({ type: 'RESET_GAME' });
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_MODE', payload: 'remote' });
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PHASE', payload: 'lobby' });
  });
});
```

- [ ] **Step 2: Run tests to confirm failure**

Run: `npm test -- landingScreenGrace.test.jsx`

Expected: FAIL (missing `featureFlags` module and new behavior).

- [ ] **Step 3: Add feature flag helper**

```js
// yappwithme/src/config/featureFlags.js
export function isOnlineDisabledInProd() {
  return import.meta.env.PROD;
}
```

- [ ] **Step 4: Wire LandingScreen to Grace when disabled**

```jsx
// yappwithme/src/components/LandingScreen.jsx
import { useGameContext } from '../context/GameContext';
import { isOnlineDisabledInProd } from '../config/featureFlags';
import styles from './LandingScreen.module.css';

function LandingScreen() {
  const { dispatch } = useGameContext();
  const onlineDisabled = isOnlineDisabledInProd();

  const handlePassAndPlay = () => {
    dispatch({ type: 'SET_MODE', payload: 'local' });
    dispatch({ type: 'SET_PHASE', payload: 'names' });
  };

  const handlePlayRemotely = () => {
    if (onlineDisabled) {
      dispatch({ type: 'SET_PHASE', payload: 'grace' });
      return;
    }
    sessionStorage.removeItem('yaproom_room');
    dispatch({ type: 'RESET_GAME' });
    dispatch({ type: 'SET_MODE', payload: 'remote' });
    dispatch({ type: 'SET_PHASE', payload: 'lobby' });
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>
        yapp
        <br />
        <em>with me</em>
      </h1>
      <p className={styles.subtitle}>
        Questions worth passing the phone for. No small talk. Just words that open people up.
      </p>
      <div className={styles.actions}>
        <button className={styles.primaryBtn} onClick={handlePassAndPlay}>
          Pass &amp; Play
        </button>
        <button
          className={`${styles.secondaryBtn} ${onlineDisabled ? styles.secondaryBtnDisabled : ''}`}
          onClick={handlePlayRemotely}
          aria-disabled={onlineDisabled ? 'true' : 'false'}
        >
          Play Remotely
        </button>
      </div>
    </div>
  );
}

export default LandingScreen;
```

- [ ] **Step 5: Style disabled button state**

```css
/* yappwithme/src/components/LandingScreen.module.css */
.secondaryBtnDisabled {
  color: rgba(122, 112, 104, 0.45);
  cursor: default;
}

.secondaryBtnDisabled:hover {
  color: rgba(122, 112, 104, 0.45);
}
```

- [ ] **Step 6: Run tests to verify pass**

Run: `npm test -- landingScreenGrace.test.jsx`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add yappwithme/src/config/featureFlags.js \
  yappwithme/src/__tests__/landingScreenGrace.test.jsx \
  yappwithme/src/components/LandingScreen.jsx \
  yappwithme/src/components/LandingScreen.module.css
git commit -m "feat: gate online mode in production"
```

---

### Task 2: Grace screen + deep-link guard

**Files:**
- Create: `yappwithme/src/components/GraceScreen.jsx`
- Create: `yappwithme/src/components/GraceScreen.module.css`
- Create: `yappwithme/src/__tests__/onlineGraceGuard.test.jsx`
- Modify: `yappwithme/src/App.jsx`

- [ ] **Step 1: Write failing test for join link guard**

```jsx
// yappwithme/src/__tests__/onlineGraceGuard.test.jsx
import { describe, it, beforeEach, expect, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import App from '../App';
import { isOnlineDisabledInProd } from '../config/featureFlags';

const dispatch = vi.fn();
const baseState = {
  mode: null,
  phase: 'landing',
  players: [],
  currentAnswererId: null,
  currentQuestionId: null,
  tier: 1,
  tierUnlocked: { 1: true, 2: false, 3: false },
  questions: [],
  questionsRemaining: { 1: [], 2: [], 3: [] },
  isOnline: true,
  isLoading: false,
  roomCode: null,
  isHost: false,
  connected: false,
  disconnected: false,
};

vi.mock('../context/GameContext', () => ({
  GameProvider: ({ children }) => children,
  useGameContext: () => ({ state: baseState, dispatch }),
}));

vi.mock('../hooks/useDatabase', () => ({
  useDatabase: () => ({
    db: null,
    isReady: false,
    error: null,
    isRetrying: false,
    query: vi.fn(),
    retry: vi.fn(),
  }),
}));

vi.mock('../hooks/useWebSocket', () => ({
  useWebSocket: () => ({ send: vi.fn() }),
}));

vi.mock('../config/featureFlags', () => ({
  isOnlineDisabledInProd: vi.fn(),
}));

describe('App join guard', () => {
  beforeEach(() => {
    dispatch.mockClear();
    window.history.pushState({}, '', '/?join=ABC123');
  });

  it('shows grace phase when online is disabled in prod', async () => {
    vi.mocked(isOnlineDisabledInProd).mockReturnValue(true);
    render(<App />);

    await waitFor(() => {
      expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PHASE', payload: 'grace' });
    });
  });
});
```

- [ ] **Step 2: Run tests to confirm failure**

Run: `npm test -- onlineGraceGuard.test.jsx`

Expected: FAIL (grace phase not implemented).

- [ ] **Step 3: Create GraceScreen component and styles**

```jsx
// yappwithme/src/components/GraceScreen.jsx
import styles from './GraceScreen.module.css';

function GraceScreen({ onBack }) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Play Online is still unfolding</h1>
      <p className={styles.message}>
        We are shaping the remote experience. For now, pass the phone and stay close.
      </p>
      <button className={styles.backBtn} onClick={onBack}>
        Back
      </button>
    </div>
  );
}

export default GraceScreen;
```

```css
/* yappwithme/src/components/GraceScreen.module.css */
.container {
  position: fixed;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
}

.title {
  font-family: var(--font-serif);
  font-size: clamp(1.75rem, 6vw, 3rem);
  color: var(--charcoal);
  font-weight: 400;
  margin-bottom: 0.75rem;
}

.message {
  font-family: var(--font-sans);
  font-size: clamp(0.85rem, 2vw, 1.05rem);
  color: var(--warm-gray);
  font-weight: 300;
  line-height: 1.6;
  max-width: 320px;
  margin-bottom: 2rem;
}

.backBtn {
  font-family: var(--font-sans);
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--charcoal);
  background: transparent;
  border: 1px solid rgba(58, 50, 40, 0.25);
  padding: 12px 32px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.backBtn:hover {
  background: rgba(58, 50, 40, 0.06);
  border-color: rgba(58, 50, 40, 0.5);
}
```

- [ ] **Step 4: Guard join links + render Grace in App**

```jsx
// yappwithme/src/App.jsx
import { useState, useEffect, useCallback } from 'react';
import { GameProvider, useGameContext } from './context/GameContext';
import { useDatabase } from './hooks/useDatabase';
import ErrorBoundary from './components/ErrorBoundary';
import GrainOverlay from './components/GrainOverlay';
import BackgroundGradient from './components/BackgroundGradient';
import OfflineFallback from './components/OfflineFallback';
import LandingScreen from './components/LandingScreen';
import GraceScreen from './components/GraceScreen';
import NameEntry from './components/NameEntry';
import HandoffScreen from './components/HandoffScreen';
import PlayerStrip from './components/PlayerStrip';
import QuestionCard from './components/QuestionCard';
import TierProgression from './components/TierProgression';
import SessionSummary from './components/SessionSummary';
import Lobby from './components/Lobby';
import ConfirmModal from './components/ConfirmModal';
import { useWebSocket } from './hooks/useWebSocket';
import { isOnlineDisabledInProd } from './config/featureFlags';

function AppContent() {
  const { db, isReady, error: dbError, isRetrying, query, retry } = useDatabase();
  const { state, dispatch } = useGameContext();
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const onlineDisabled = isOnlineDisabledInProd();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('join')) {
      if (onlineDisabled) {
        dispatch({ type: 'SET_PHASE', payload: 'grace' });
        return;
      }
      dispatch({ type: 'SET_MODE', payload: 'remote' });
      dispatch({ type: 'SET_PHASE', payload: 'lobby' });
    }
  }, [dispatch, onlineDisabled]);

  // ...existing AppContent logic...

  return (
    <>
      {!state.isOnline && <OfflineFallback />}
      <BackgroundGradient tier={state.tier} />
      <GrainOverlay />

      {state.phase === 'landing' && <LandingScreen />}
      {state.phase === 'grace' && (
        <GraceScreen onBack={() => dispatch({ type: 'RESET_GAME' })} />
      )}
      {state.phase === 'names' && <NameEntry />}
      {state.phase === 'lobby' && <Lobby send={send} />}

      {/* rest of render logic unchanged */}
    </>
  );
}
```

- [ ] **Step 5: Run tests to verify pass**

Run: `npm test -- onlineGraceGuard.test.jsx`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add yappwithme/src/components/GraceScreen.jsx \
  yappwithme/src/components/GraceScreen.module.css \
  yappwithme/src/__tests__/onlineGraceGuard.test.jsx \
  yappwithme/src/App.jsx
git commit -m "feat: add grace screen and join guard"
```

---

## Self-Review Checklist

- **Spec coverage:**
  - Mode selector disables Play Online in prod and routes to Grace (Task 1).
  - Full-screen Grace screen with Back (Task 2).
  - Deep-link guard for `?join=` in prod (Task 2).
- **Placeholder scan:** No TBD/TODO entries.
- **Type/behavior consistency:** `grace` phase is handled in `App.jsx` and referenced in `LandingScreen`.

---

Plan complete and saved to `docs/superpowers/plans/2026-06-09-pass-and-play-grace-mode.md`. Two execution options:

1. Subagent-Driven (recommended) - I dispatch a fresh subagent per task, review between tasks, fast iteration
2. Inline Execution - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
