import { createContext, useContext, useReducer } from 'react';

const GameContext = createContext(null);

const initialState = {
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

function gameReducer(state, action) {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.payload };

    case 'SET_PHASE':
      return { ...state, phase: action.payload };

    case 'ADD_PLAYER': {
      const newPlayer = {
        id: action.payload.id,
        name: action.payload.name.trim(),
        passesRemaining: 3,
        answersPerTier: { 1: 0, 2: 0, 3: 0 },
        questionsAnswered: [],
      };
      return { ...state, players: [...state.players, newPlayer] };
    }

    case 'REMOVE_PLAYER':
      return {
        ...state,
        players: state.players.filter((p) => p.id !== action.payload),
      };

    case 'SET_PLAYERS':
      return { ...state, players: action.payload };

    case 'SET_CURRENT_QUESTION':
      return { ...state, currentQuestionId: action.payload };

    case 'LOAD_QUESTIONS': {
      const questions = action.payload.questions;
      const remaining = { 1: [], 2: [], 3: [] };
      for (const q of questions) {
        const t = q.tier || 1;
        if (remaining[t]) {
          remaining[t].push(q.id);
        }
      }
      return {
        ...state,
        questions,
        questionsRemaining: remaining,
        isLoading: false,
      };
    }

    case 'SET_CURRENT_ANSWERER':
      return { ...state, currentAnswererId: action.payload };

    case 'SET_LAST_ANSWERER':
      return { ...state, lastAnswererId: action.payload };

    case 'SELECT_NUMBER': {
      const { questionId, tier } = action.payload;
      const remaining = { ...state.questionsRemaining };
      remaining[tier] = remaining[tier].filter((id) => id !== questionId);
      return {
        ...state,
        currentQuestionId: questionId,
        questionsRemaining: remaining,
      };
    }

    case 'RECORD_ANSWER': {
      const { playerId, questionId, tier } = action.payload;
      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        return {
          ...p,
          answersPerTier: {
            ...p.answersPerTier,
            [tier]: p.answersPerTier[tier] + 1,
          },
          questionsAnswered: [...p.questionsAnswered, questionId],
        };
      });
      return { ...state, players };
    }

    case 'USE_PASS': {
      const { playerId, questionId, tier } = action.payload;
      const players = state.players.map((p) => {
        if (p.id !== playerId) return p;
        return {
          ...p,
          passesRemaining: Math.max(0, p.passesRemaining - 1),
        };
      });
      const remaining = { ...state.questionsRemaining };
      remaining[tier] = [...remaining[tier], questionId];
      return { ...state, players, questionsRemaining: remaining };
    }

    case 'RETURN_QUESTION': {
      const { questionId, tier } = action.payload;
      const remaining = { ...state.questionsRemaining };
      remaining[tier] = [...remaining[tier], questionId];
      return { ...state, questionsRemaining: remaining };
    }

    case 'UNLOCK_TIER':
      return {
        ...state,
        tierUnlocked: { ...state.tierUnlocked, [action.payload]: true },
      };

    case 'SET_TIER':
      return { ...state, tier: action.payload };

    case 'SET_ROOM_CODE':
      return { ...state, roomCode: action.payload };

    case 'SET_IS_HOST':
      return { ...state, isHost: action.payload };

    case 'SET_CONNECTED':
      return { ...state, connected: action.payload };

    case 'SET_DISCONNECTED':
      return { ...state, disconnected: action.payload };

    case 'SET_ONLINE':
      return { ...state, isOnline: action.payload };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_QUESTION_INDEX':
      return {
        ...state,
        questionIndex: { ...state.questionIndex, ...action.payload },
      };

    case 'RESET_GAME':
      return {
        ...initialState,
        isLoading: false,
        questions: state.questions,
        questionsRemaining: {
          1: state.questions.filter((q) => q.tier === 1).map((q) => q.id),
          2: state.questions.filter((q) => q.tier === 2).map((q) => q.id),
          3: state.questions.filter((q) => q.tier === 3).map((q) => q.id),
        },
        isOnline: state.isOnline,
      };

    case 'NEW_GAME':
      return {
        ...initialState,
        mode: state.mode,
        phase: 'number_pick',
        isLoading: false,
        players: state.players,
        questions: state.questions,
        questionsRemaining: {
          1: state.questions.filter((q) => q.tier === 1).map((q) => q.id),
          2: state.questions.filter((q) => q.tier === 2).map((q) => q.id),
          3: state.questions.filter((q) => q.tier === 3).map((q) => q.id),
        },
        isOnline: state.isOnline,
      };

    default:
      return state;
  }
}

function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

function useGameContext() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGameContext must be used within a GameProvider');
  }
  return context;
}

export { GameContext, GameProvider, useGameContext, gameReducer };
