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
    if (isReady && db) {
      try {
        const qResult = query('SELECT id, text, mood, tier, tier_number FROM questions ORDER BY id');
        if (qResult.length > 0 && qResult[0].values) {
          const questions = qResult[0].values.map(([id, text, mood, tier, tierNumber]) => ({
            id, text, mood, tier, tierNumber,
          }));
          dispatch({ type: 'LOAD_QUESTIONS', payload: { questions } });
        } else {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      } catch (error) {
        console.error('Failed to load questions:', error);
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    }
  }, [isReady, db, dispatch, query]);

  useEffect(() => {
    const handleOnline = () => dispatch({ type: 'SET_ONLINE', payload: true });
    const handleOffline = () => dispatch({ type: 'SET_ONLINE', payload: false });

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    dispatch({ type: 'SET_ONLINE', payload: navigator.onLine });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [dispatch]);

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

  // Initialize first question when entering question phase with no question
  useEffect(() => {
    if (state.phase === 'question' && !state.currentQuestionId) {
      const remaining = state.questionsRemaining[state.tier];
      if (remaining && remaining.length > 0) {
        dispatch({ type: 'NEXT_QUESTION', payload: { tier: state.tier } });
        if (!state.currentAnswererId && state.players.length > 0) {
          dispatch({ type: 'SET_CURRENT_ANSWERER', payload: state.players[0].id });
        }
      }
    }
  }, [state.phase, state.currentQuestionId, state.questionsRemaining, state.tier, state.currentAnswererId, state.players, dispatch]);

  const isRemote = state.mode === 'remote';
  const { send } = useWebSocket(isRemote ? dispatch : null);
  const isGamePhase = ['question', 'handoff', 'tier_prompt', 'number_pick', 'bottle_spin'].includes(state.phase);

  const currentPlayer = state.players.find((p) => p.id === state.currentAnswererId);
  const currentQuestion = state.questions.find((q) => q.id === state.currentQuestionId);

  const getNextPlayerId = useCallback(() => {
    if (state.players.length === 0) return null;
    if (state.players.length === 1) return state.players[0].id;
    const currentIdx = state.players.findIndex((p) => p.id === state.currentAnswererId);
    const nextIdx = (currentIdx + 1) % state.players.length;
    return state.players[nextIdx].id;
  }, [state.players, state.currentAnswererId]);

  const goToHandoff = useCallback(() => {
    const nextId = getNextPlayerId();
    if (nextId) {
      dispatch({ type: 'CYCLE_NEXT_PLAYER', payload: { nextPlayerId: nextId } });
    }
    dispatch({ type: 'SET_PHASE', payload: 'handoff' });
  }, [getNextPlayerId, dispatch]);

  const continueFromHandoff = useCallback(() => {
    dispatch({ type: 'NEXT_QUESTION', payload: { tier: state.tier } });
    dispatch({ type: 'SET_PHASE', payload: 'question' });
  }, [state.tier, dispatch]);

  const handleAnswered = useCallback(() => {
    if (!currentPlayer || !currentQuestion) return;

    if (isRemote) {
      send('answer_given', {
        playerId: currentPlayer.id,
        questionId: currentQuestion.id,
        tier: state.tier,
      });
      return;
    }

    dispatch({
      type: 'RECORD_ANSWER',
      payload: { playerId: currentPlayer.id, questionId: currentQuestion.id, tier: state.tier },
    });

    const updatedPlayers = state.players.map((p) => {
      if (p.id !== currentPlayer.id) return p;
      return {
        ...p,
        answersPerTier: {
          ...p.answersPerTier,
          [state.tier]: p.answersPerTier[state.tier] + 1,
        },
      };
    });

    const allAboveThreshold = updatedPlayers.every((p) => p.answersPerTier[state.tier] >= 2);
    if (allAboveThreshold && state.tier < 3) {
      dispatch({ type: 'SET_PHASE', payload: 'tier_prompt' });
    } else {
      goToHandoff();
    }
  }, [currentPlayer, currentQuestion, isRemote, send, state.tier, state.players, dispatch, goToHandoff]);

  const handlePass = useCallback(() => {
    if (!currentPlayer || !currentQuestion) return;

    if (isRemote) {
      send('pass_question', {
        playerId: currentPlayer.id,
        questionId: currentQuestion.id,
        tier: state.tier,
      });
      return;
    }

    dispatch({
      type: 'USE_PASS',
      payload: { playerId: currentPlayer.id, questionId: currentQuestion.id, tier: state.tier },
    });
    dispatch({ type: 'NEXT_QUESTION', payload: { tier: state.tier } });
    dispatch({ type: 'SET_PHASE', payload: 'question' });
  }, [currentPlayer, currentQuestion, isRemote, send, state.tier, dispatch]);

  const handleTierGoDeeper = useCallback(() => {
    if (isRemote) {
      send('tier_decision', { decision: 'deeper' });
      return;
    }
    const next = state.tier + 1;
    dispatch({ type: 'UNLOCK_TIER', payload: next });
    dispatch({ type: 'SET_TIER', payload: next });
    dispatch({ type: 'SET_PHASE', payload: 'question' });
  }, [isRemote, send, state.tier, dispatch]);

  const handleTierStay = useCallback(() => {
    if (isRemote) {
      send('tier_decision', { decision: 'stay' });
      return;
    }
    goToHandoff();
  }, [isRemote, send, goToHandoff]);

  const handleTierManualUnlock = useCallback((tier) => {
    if (isRemote) {
      send('tier_decision', { decision: 'deeper' });
      return;
    }
    dispatch({ type: 'UNLOCK_TIER', payload: tier });
    dispatch({ type: 'SET_TIER', payload: tier });
    dispatch({ type: 'SET_PHASE', payload: 'question' });
  }, [isRemote, send, dispatch]);

  // Remote flow: auto-select random question when host enters number_pick
  useEffect(() => {
    if (isRemote && state.phase === 'number_pick' && state.isHost && state.questionsRemaining[state.tier]?.length > 0) {
      const remaining = state.questionsRemaining[state.tier];
      const randomId = remaining[Math.floor(Math.random() * remaining.length)];
      send('select_number', { questionId: randomId, tier: state.tier });
    }
  }, [isRemote, state.phase, state.isHost, state.questionsRemaining, state.tier, send]);

  // Remote flow: auto-advance past bottle_spin by selecting next player
  useEffect(() => {
    if (isRemote && state.phase === 'bottle_spin' && state.isHost) {
      const nextId = getNextPlayerId();
      if (nextId) {
        send('bottle_spin_done', { selectedPlayerId: nextId });
      }
    }
  }, [isRemote, state.phase, state.isHost, getNextPlayerId, send]);

  if (dbError && !isRetrying && !isReady) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, flexDirection: 'column', padding: '2rem', background: 'var(--stone)',
      }}>
        <GrainOverlay />
        <h1 style={{
          fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--charcoal)',
          marginBottom: '1rem', textAlign: 'center',
        }}>
          Unable to load
        </h1>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--warm-gray)',
          marginBottom: '2rem', textAlign: 'center', maxWidth: '300px', fontWeight: 300,
        }}>
          Could not load the question database. Check your connection and try again.
        </p>
        <button onClick={retry} style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.85rem', padding: '12px 32px',
          border: '1px solid rgba(58,50,40,0.25)', background: 'transparent',
          color: 'var(--charcoal)', cursor: 'pointer', letterSpacing: '0.05em',
        }}>
          Retry
        </button>
      </div>
    );
  }

  if (isRetrying) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(160deg, var(--stone) 0%, var(--terracotta) 100%)',
      }}>
        <GrainOverlay />
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', color: 'var(--charcoal)' }}>
          Retrying connection...
        </p>
      </div>
    );
  }

  if (state.isLoading || !isReady) {
    return (
      <div style={{
        position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(160deg, var(--stone) 0%, var(--terracotta) 100%)',
      }}>
        <GrainOverlay />
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', color: 'var(--charcoal)' }}>
          Loading...
        </p>
      </div>
    );
  }

  if (state.questions.length === 0) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <BackgroundGradient tier={1} />
        <GrainOverlay />
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--charcoal)' }}>
          No questions available
        </h1>
      </div>
    );
  }

  const nextPlayer = state.players.find((p) => p.id === getNextPlayerId());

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

      {isGamePhase && (
        <PlayerStrip
          players={state.players}
          currentAnswererId={state.currentAnswererId}
          tier={state.tier}
          showEndButton={!isRemote || state.isHost}
          onEndSession={() => setShowEndConfirm(true)}
        />
      )}

      {(state.phase === 'question' || state.phase === 'number_pick') && currentQuestion && currentPlayer && (
        <QuestionCard
          question={currentQuestion}
          playerName={currentPlayer.name}
          tier={state.tier}
          passesRemaining={currentPlayer.passesRemaining}
          onAnswered={handleAnswered}
          onPass={handlePass}
        />
      )}

      {state.phase === 'handoff' && currentPlayer && (
        <HandoffScreen
          playerName={currentPlayer.name}
          onContinue={continueFromHandoff}
        />
      )}

      {state.phase === 'tier_prompt' && (
        <TierProgression
          currentTier={state.tier}
          nextTier={state.tier < 3 ? state.tier + 1 : null}
          players={state.players}
          onGoDeeper={handleTierGoDeeper}
          onStay={handleTierStay}
          onManualUnlock={handleTierManualUnlock}
        />
      )}

      {state.phase === 'summary' && (
        <SessionSummary
          players={state.players}
          tiersReached={Math.max(...Object.entries(state.tierUnlocked).filter(([, v]) => v).map(([k]) => Number(k)), 1)}
          totalQuestions={state.players.reduce((sum, p) => sum + p.questionsAnswered.length, 0)}
          tier={state.tier}
          onPlayAgain={() => {
            dispatch({ type: 'NEW_GAME' });
            if (isRemote) send('start_game');
          }}
          onExit={() => {
            dispatch({ type: 'RESET_GAME' });
          }}
        />
      )}

      {showEndConfirm && (
        <ConfirmModal
          title="End the session?"
          message="Everyone's progress will be shown in the summary."
          confirmLabel="End Session"
          cancelLabel="Keep Playing"
          onConfirm={() => {
            setShowEndConfirm(false);
            if (isRemote) {
              send('end_session');
            } else {
              dispatch({ type: 'SET_PHASE', payload: 'summary' });
            }
          }}
          onCancel={() => setShowEndConfirm(false)}
        />
      )}

      {state.disconnected && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(15,12,10,0.4)', backdropFilter: 'blur(4px)',
        }}>
          <GrainOverlay />
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: '1rem',
            color: 'var(--cream)', textAlign: 'center', fontWeight: 300,
          }}>
            Reconnecting...
          </p>
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <GameProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </GameProvider>
  );
}

export default App;
