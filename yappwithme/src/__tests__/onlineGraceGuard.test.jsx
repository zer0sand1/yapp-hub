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
