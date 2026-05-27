import { createContext, useContext, useReducer, useEffect } from 'react';
import { shuffleArray } from '../utils/shuffleArray';
import { computeRecommendations } from '../utils/computeRecommendations';

const AppContext = createContext(null);

const STORAGE_KEY = 'yappwithme-state';

const PERSISTED_FIELDS = ['hasInteracted', 'currentMode', 'swipeHistory'];

function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.warn('Failed to load state from localStorage:', error);
  }
  return null;
}

function saveToStorage(state) {
  try {
    const toPersist = {};
    for (const field of PERSISTED_FIELDS) {
      toPersist[field] = state[field];
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
  } catch (error) {
    console.warn('Failed to save state to localStorage:', error);
  }
}

const initialState = {
  questions: [],
  embeddings: {},
  currentIndex: 0,
  currentMode: 'flow',
  isMuted: true,
  isOnline: true,
  hasInteracted: false,
  isLoading: true,
  queue: [],
  swipeHistory: {},
};

function getInitialState() {
  const stored = loadFromStorage();
  if (stored) {
    return {
      ...initialState,
      ...stored,
      isLoading: true,
      questions: [],
      currentIndex: 0,
      isMuted: true,
      isOnline: true,
      queue: [],
    };
  }
  return initialState;
}

function appReducer(state, action) {
  switch (action.type) {
    case 'LOAD_QUESTIONS': {
      const { questions, embeddings } = action.payload;
      const queue = shuffleArray(questions.map((_, index) => index));
      return {
        ...state,
        questions,
        embeddings: embeddings || {},
        queue,
        currentIndex: 0,
        isLoading: false,
      };
    }

    case 'NEXT_QUESTION': {
      const nextIndex = (state.currentIndex + 1) % state.queue.length;
      return {
        ...state,
        currentIndex: nextIndex,
      };
    }

    case 'RESET_QUEUE': {
      const freshQueue = shuffleArray(state.questions.map((_, index) => index));
      const reordered = computeRecommendations({
        questions: state.questions,
        embeddings: state.embeddings,
        swipeHistory: state.swipeHistory,
        queue: freshQueue,
        currentIndex: 0,
      });
      return {
        ...state,
        queue: reordered,
        currentIndex: 0,
      };
    }

    case 'SET_MODE': {
      return {
        ...state,
        currentMode: action.payload,
      };
    }

    case 'TOGGLE_MUTE': {
      return {
        ...state,
        isMuted: !state.isMuted,
      };
    }

    case 'SET_ONLINE': {
      return {
        ...state,
        isOnline: action.payload,
      };
    }

    case 'SET_INTERACTED': {
      return {
        ...state,
        hasInteracted: true,
      };
    }

    case 'SET_LOADING': {
      return {
        ...state,
        isLoading: action.payload,
      };
    }

    case 'RECORD_SWIPE': {
      const { questionId, direction } = action.payload;
      const newSwipeHistory = {
        ...state.swipeHistory,
        [questionId]: direction,
      };
      return {
        ...state,
        swipeHistory: newSwipeHistory,
      };
    }

    case 'REORDER_QUEUE': {
      const newQueue = computeRecommendations({
        questions: state.questions,
        embeddings: state.embeddings,
        swipeHistory: state.swipeHistory,
        queue: state.queue,
        currentIndex: state.currentIndex,
      });
      return {
        ...state,
        queue: newQueue,
      };
    }

    default:
      return state;
  }
}

function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, undefined, getInitialState);

  useEffect(() => {
    saveToStorage(state);
  }, [state.hasInteracted, state.currentMode, state.swipeHistory]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}

export { AppContext, AppProvider, useAppContext, appReducer };
