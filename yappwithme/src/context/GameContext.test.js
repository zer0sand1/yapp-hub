import { describe, it, expect } from 'vitest';
import { gameReducer } from './GameContext';

const baseState = {
  mode: null,
  phase: 'landing',
  players: [],
  currentAnswererId: null,
  lastAnswererId: null,
  currentQuestionId: null,
  tier: 1,
  tierUnlocked: { 1: true, 2: false, 3: false },
  questions: [],
  questionsRemaining: { 1: [], 2: [], 3: [] },
  questionIndex: { 1: 1, 2: 1, 3: 1 },
  isOnline: true,
  isLoading: true,
  roomCode: null,
  isHost: false,
  connected: false,
  disconnected: false,
};

function state(overrides) {
  return { ...baseState, ...overrides };
}

const mockQuestions = [
  { id: 1, text: 'Q1', mood: 'playful', tier: 1, tierNumber: 1 },
  { id: 2, text: 'Q2', mood: 'reflective', tier: 2, tierNumber: 1 },
  { id: 3, text: 'Q3', mood: 'vulnerable', tier: 3, tierNumber: 1 },
];

const mockPlayer = { id: 'p1', name: 'Alice', passesRemaining: 3, answersPerTier: { 1: 0, 2: 0, 3: 0 }, questionsAnswered: [] };
const mockPlayer2 = { id: 'p2', name: 'Bob', passesRemaining: 3, answersPerTier: { 1: 0, 2: 0, 3: 0 }, questionsAnswered: [] };

describe('GameContext reducer', () => {
  describe('SET_MODE', () => {
    it('sets mode to local', () => {
      const result = gameReducer(baseState, { type: 'SET_MODE', payload: 'local' });
      expect(result.mode).toBe('local');
    });

    it('sets mode to remote', () => {
      const result = gameReducer(baseState, { type: 'SET_MODE', payload: 'remote' });
      expect(result.mode).toBe('remote');
    });
  });

  describe('SET_PHASE', () => {
    it('transitions phase', () => {
      const result = gameReducer(baseState, { type: 'SET_PHASE', payload: 'number_pick' });
      expect(result.phase).toBe('number_pick');
    });
  });

  describe('ADD_PLAYER', () => {
    it('adds a player with defaults', () => {
      const result = gameReducer(baseState, {
        type: 'ADD_PLAYER',
        payload: { id: 'p1', name: 'Alice' },
      });
      expect(result.players).toHaveLength(1);
      expect(result.players[0].name).toBe('Alice');
      expect(result.players[0].passesRemaining).toBe(3);
      expect(result.players[0].answersPerTier).toEqual({ 1: 0, 2: 0, 3: 0 });
      expect(result.players[0].questionsAnswered).toEqual([]);
    });

    it('trims whitespace from name', () => {
      const result = gameReducer(baseState, {
        type: 'ADD_PLAYER',
        payload: { id: 'p1', name: '  Bob  ' },
      });
      expect(result.players[0].name).toBe('Bob');
    });
  });

  describe('REMOVE_PLAYER', () => {
    it('removes a player by id', () => {
      const s = state({ players: [mockPlayer, mockPlayer2] });
      const result = gameReducer(s, { type: 'REMOVE_PLAYER', payload: 'p1' });
      expect(result.players).toHaveLength(1);
      expect(result.players[0].id).toBe('p2');
    });
  });

  describe('LOAD_QUESTIONS', () => {
    it('populates questions and questionsRemaining per tier', () => {
      const result = gameReducer(baseState, {
        type: 'LOAD_QUESTIONS',
        payload: { questions: mockQuestions },
      });
      expect(result.questions).toHaveLength(3);
      expect(result.questionsRemaining[1]).toEqual([1]);
      expect(result.questionsRemaining[2]).toEqual([2]);
      expect(result.questionsRemaining[3]).toEqual([3]);
      expect(result.isLoading).toBe(false);
    });
  });

  describe('SELECT_NUMBER', () => {
    it('sets currentQuestionId and removes from remaining', () => {
      const s = state({ questionsRemaining: { 1: [1, 4, 5], 2: [], 3: [] } });
      const result = gameReducer(s, { type: 'SELECT_NUMBER', payload: { questionId: 1, tier: 1 } });
      expect(result.currentQuestionId).toBe(1);
      expect(result.questionsRemaining[1]).toEqual([4, 5]);
    });
  });

  describe('RECORD_ANSWER', () => {
    it('increments player answer count and adds to answered list', () => {
      const s = state({ players: [mockPlayer], tier: 1 });
      const result = gameReducer(s, {
        type: 'RECORD_ANSWER',
        payload: { playerId: 'p1', questionId: 1, tier: 1 },
      });
      expect(result.players[0].answersPerTier[1]).toBe(1);
      expect(result.players[0].questionsAnswered).toEqual([1]);
    });

    it('does not remove from questionsRemaining', () => {
      const s = state({
        players: [mockPlayer],
        questionsRemaining: { 1: [1, 2], 2: [], 3: [] },
      });
      const result = gameReducer(s, {
        type: 'RECORD_ANSWER',
        payload: { playerId: 'p1', questionId: 1, tier: 1 },
      });
      expect(result.questionsRemaining[1]).toEqual([1, 2]);
    });
  });

  describe('USE_PASS', () => {
    it('decrements passes and returns question to pool', () => {
      const s = state({
        players: [{ ...mockPlayer, passesRemaining: 3 }],
        questionsRemaining: { 1: [2, 3], 2: [], 3: [] },
      });
      const result = gameReducer(s, {
        type: 'USE_PASS',
        payload: { playerId: 'p1', questionId: 1, tier: 1 },
      });
      expect(result.players[0].passesRemaining).toBe(2);
      expect(result.questionsRemaining[1]).toEqual([2, 3, 1]);
    });

    it('clamps passes to 0', () => {
      const s = state({ players: [{ ...mockPlayer, passesRemaining: 0 }] });
      const result = gameReducer(s, {
        type: 'USE_PASS',
        payload: { playerId: 'p1', questionId: 1, tier: 1 },
      });
      expect(result.players[0].passesRemaining).toBe(0);
    });
  });

  describe('UNLOCK_TIER', () => {
    it('unlocks the specified tier', () => {
      const result = gameReducer(baseState, { type: 'UNLOCK_TIER', payload: 2 });
      expect(result.tierUnlocked[2]).toBe(true);
      expect(result.tierUnlocked[3]).toBe(false);
    });
  });

  describe('SET_TIER', () => {
    it('sets the current tier', () => {
      const result = gameReducer(baseState, { type: 'SET_TIER', payload: 2 });
      expect(result.tier).toBe(2);
    });
  });

  describe('RESET_GAME', () => {
    it('resets to initial state but keeps questions and isOnline', () => {
      const s = state({
        questions: mockQuestions,
        players: [mockPlayer],
        phase: 'question',
        mode: 'local',
        isOnline: false,
      });
      const result = gameReducer(s, { type: 'RESET_GAME' });
      expect(result.phase).toBe('landing');
      expect(result.players).toEqual([]);
      expect(result.mode).toBeNull();
      expect(result.questions).toEqual(mockQuestions);
      expect(result.isOnline).toBe(false);
      expect(result.isLoading).toBe(false);
    });
  });

  describe('NEW_GAME', () => {
    it('resets game but keeps players, mode, and questions', () => {
      const s = state({
        questions: mockQuestions,
        players: [mockPlayer, mockPlayer2],
        mode: 'local',
        phase: 'summary',
        tier: 3,
        questionsRemaining: { 1: [], 2: [], 3: [] },
      });
      const result = gameReducer(s, { type: 'NEW_GAME' });
      expect(result.phase).toBe('number_pick');
      expect(result.mode).toBe('local');
      expect(result.players).toHaveLength(2);
      expect(result.tier).toBe(1);
      expect(result.questionsRemaining[1]).toEqual([1]);
      expect(result.questionsRemaining[2]).toEqual([2]);
      expect(result.questionsRemaining[3]).toEqual([3]);
      expect(result.isLoading).toBe(false);
    });
  });

  describe('SET_ONLINE', () => {
    it('updates online status', () => {
      const result = gameReducer(baseState, { type: 'SET_ONLINE', payload: false });
      expect(result.isOnline).toBe(false);
    });
  });

  describe('SET_ROOM_CODE / SET_IS_HOST / SET_CONNECTED / SET_DISCONNECTED', () => {
    it('sets room code', () => {
      const r = gameReducer(baseState, { type: 'SET_ROOM_CODE', payload: 'ABC123' });
      expect(r.roomCode).toBe('ABC123');
    });

    it('sets isHost', () => {
      const r = gameReducer(baseState, { type: 'SET_IS_HOST', payload: true });
      expect(r.isHost).toBe(true);
    });

    it('sets connected', () => {
      const r = gameReducer(baseState, { type: 'SET_CONNECTED', payload: true });
      expect(r.connected).toBe(true);
    });

    it('sets disconnected', () => {
      const r = gameReducer(baseState, { type: 'SET_DISCONNECTED', payload: true });
      expect(r.disconnected).toBe(true);
    });
  });

  describe('SET_PLAYERS', () => {
    it('replaces players array', () => {
      const result = gameReducer(baseState, { type: 'SET_PLAYERS', payload: [mockPlayer] });
      expect(result.players).toEqual([mockPlayer]);
    });
  });

  describe('SET_CURRENT_QUESTION', () => {
    it('sets currentQuestionId', () => {
      const result = gameReducer(baseState, { type: 'SET_CURRENT_QUESTION', payload: 42 });
      expect(result.currentQuestionId).toBe(42);
    });
  });

  describe('default', () => {
    it('returns state unchanged for unknown action', () => {
      const result = gameReducer(baseState, { type: 'UNKNOWN' });
      expect(result).toBe(baseState);
    });
  });
});
