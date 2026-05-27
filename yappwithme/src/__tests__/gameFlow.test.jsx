import { describe, it, expect } from 'vitest';
import { gameReducer } from '../context/GameContext';

const mockQuestions = [];
for (let i = 1; i <= 10; i++) {
  mockQuestions.push({
    id: i,
    text: `Question ${i}`,
    mood: i <= 3 ? 'playful' : i <= 6 ? 'reflective' : 'vulnerable',
    tier: i <= 3 ? 1 : i <= 6 ? 2 : 3,
    tierNumber: i <= 3 ? i : i <= 6 ? i - 3 : i - 6,
  });
}

const baseState = {
  mode: null, phase: 'landing', players: [],
  currentAnswererId: null, lastAnswererId: null, currentQuestionId: null,
  tier: 1, tierUnlocked: { 1: true, 2: false, 3: false },
  questions: [], questionsRemaining: { 1: [], 2: [], 3: [] },
  questionIndex: { 1: 1, 2: 1, 3: 1 },
  isOnline: true, isLoading: true, roomCode: null,
  isHost: false, connected: false, disconnected: false,
};

function createInitialState() {
  const loaded = gameReducer(baseState, { type: 'LOAD_QUESTIONS', payload: { questions: mockQuestions } });
  const withMode = gameReducer(loaded, { type: 'SET_MODE', payload: 'local' });
  const withPlayers = [1, 2, 3].reduce((state, i) =>
    gameReducer(state, { type: 'ADD_PLAYER', payload: { id: `p${i}`, name: `Player ${i}` } }),
    withMode
  );
  return withPlayers;
}

describe('Full Pass & Play game flow', () => {
  it('starts at landing and transitions through full game lifecycle', () => {
    let state = { ...baseState };
    expect(state.phase).toBe('landing');

    state = gameReducer(state, { type: 'SET_MODE', payload: 'local' });
    expect(state.mode).toBe('local');

    state = gameReducer(state, { type: 'SET_PHASE', payload: 'names' });
    expect(state.phase).toBe('names');

    state = gameReducer(state, { type: 'ADD_PLAYER', payload: { id: 'p1', name: 'Alice' } });
    state = gameReducer(state, { type: 'ADD_PLAYER', payload: { id: 'p2', name: 'Bob' } });
    expect(state.players).toHaveLength(2);

    state = gameReducer(state, { type: 'LOAD_QUESTIONS', payload: { questions: mockQuestions } });
    expect(state.questionsRemaining[1]).toHaveLength(3);
    expect(state.questionsRemaining[2]).toHaveLength(3);
    expect(state.questionsRemaining[3]).toHaveLength(4);

    state = gameReducer(state, { type: 'SET_PHASE', payload: 'number_pick' });
    expect(state.phase).toBe('number_pick');
  });

  it('handles a complete round (select → answer)', () => {
    let state = createInitialState();

    state = gameReducer(state, { type: 'SELECT_NUMBER', payload: { questionId: 1, tier: 1 } });
    expect(state.currentQuestionId).toBe(1);
    expect(state.questionsRemaining[1]).not.toContain(1);

    state = gameReducer(state, { type: 'SET_CURRENT_ANSWERER', payload: 'p1' });
    expect(state.currentAnswererId).toBe('p1');

    state = gameReducer(state, { type: 'SET_PHASE', payload: 'question' });
    expect(state.phase).toBe('question');

    state = gameReducer(state, { type: 'RECORD_ANSWER', payload: { playerId: 'p1', questionId: 1, tier: 1 } });
    expect(state.players[0].answersPerTier[1]).toBe(1);
    expect(state.players[0].questionsAnswered).toHaveLength(1);
  });

  it('handles pass correctly', () => {
    let state = createInitialState();

    state = gameReducer(state, { type: 'SELECT_NUMBER', payload: { questionId: 1, tier: 1 } });
    state = gameReducer(state, { type: 'SET_CURRENT_ANSWERER', payload: 'p1' });

    const remainingBefore = state.questionsRemaining[1].length;
    state = gameReducer(state, {
      type: 'USE_PASS',
      payload: { playerId: 'p1', questionId: 1, tier: 1 },
    });
    expect(state.players[0].passesRemaining).toBe(2);
    expect(state.questionsRemaining[1]).toHaveLength(remainingBefore + 1);
    expect(state.questionsRemaining[1]).toContain(1);
  });

  it('tracks passes independently per player', () => {
    let state = createInitialState();

    state = gameReducer(state, {
      type: 'USE_PASS',
      payload: { playerId: 'p1', questionId: 2, tier: 1 },
    });
    state = gameReducer(state, {
      type: 'USE_PASS',
      payload: { playerId: 'p1', questionId: 3, tier: 1 },
    });
    state = gameReducer(state, {
      type: 'USE_PASS',
      payload: { playerId: 'p2', questionId: 1, tier: 1 },
    });

    expect(state.players[0].passesRemaining).toBe(1);
    expect(state.players[1].passesRemaining).toBe(2);
  });

  it('tracks answersPerTier per player', () => {
    let state = createInitialState();

    state = gameReducer(state, { type: 'RECORD_ANSWER', payload: { playerId: 'p1', questionId: 1, tier: 1 } });
    state = gameReducer(state, { type: 'RECORD_ANSWER', payload: { playerId: 'p1', questionId: 2, tier: 1 } });
    state = gameReducer(state, { type: 'RECORD_ANSWER', payload: { playerId: 'p1', questionId: 4, tier: 2 } });

    expect(state.players[0].answersPerTier[1]).toBe(2);
    expect(state.players[0].answersPerTier[2]).toBe(1);
    expect(state.players[0].answersPerTier[3]).toBe(0);
  });

  it('supports NEW_GAME after completion', () => {
    let state = createInitialState();
    state = gameReducer(state, { type: 'SET_PHASE', payload: 'summary' });

    state = gameReducer(state, { type: 'NEW_GAME' });
    expect(state.phase).toBe('number_pick');
    expect(state.players).toHaveLength(3);
    expect(state.tier).toBe(1);
    expect(state.questionsRemaining[1]).toHaveLength(3);
    expect(state.isLoading).toBe(false);
  });

  it('supports RESET_GAME to landing', () => {
    let state = createInitialState();
    state = gameReducer(state, { type: 'SET_PHASE', payload: 'summary' });

    state = gameReducer(state, { type: 'RESET_GAME' });
    expect(state.phase).toBe('landing');
    expect(state.players).toEqual([]);
    expect(state.mode).toBeNull();
    expect(state.questions).toHaveLength(10);
  });
});
