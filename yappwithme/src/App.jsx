import { useState, useEffect } from 'react';
import { GameProvider, useGameContext } from './context/GameContext';
import { useDatabase } from './hooks/useDatabase';
import ErrorBoundary from './components/ErrorBoundary';
import BackgroundGradient from './components/BackgroundGradient';
import OfflineFallback from './components/OfflineFallback';
import LandingScreen from './components/LandingScreen';
import NameEntry from './components/NameEntry';
import NumberScroller from './components/NumberScroller';
import BottleSpin from './components/BottleSpin';
import PlayerStrip from './components/PlayerStrip';
import QuestionCard from './components/QuestionCard';
import TierProgression from './components/TierProgression';
import SessionSummary from './components/SessionSummary';
import Lobby from './components/Lobby';
import ConfirmModal from './components/ConfirmModal';
import { useWebSocket } from './hooks/useWebSocket';

function AppContent() {
  const { db, isReady, error: dbError, isRetrying, query, retry } = useDatabase();
  const { state, dispatch } = useGameContext();
  const [showEndConfirm, setShowEndConfirm] = useState(false);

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
      dispatch({ type: 'SET_MODE', payload: 'remote' });
      dispatch({ type: 'SET_PHASE', payload: 'lobby' });
    }
  }, [dispatch]);

  const isRemote = state.mode === 'remote';
  const { send } = useWebSocket(isRemote ? dispatch : null);
  const isGamePhase = ['number_pick', 'bottle_spin', 'question', 'tier_prompt'].includes(state.phase);

  const currentPlayer = state.players.find((p) => p.id === state.currentAnswererId);
  const currentQuestion = state.questions.find((q) => q.id === state.currentQuestionId);

  if (dbError && !isRetrying && !isReady) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, flexDirection: 'column', padding: '2rem' }}>
        <BackgroundGradient tier={1} />
        <h1 style={{ fontFamily: 'var(--font-family)', fontSize: '1.75rem', color: '#fff', marginBottom: '1rem', textShadow: '0 2px 8px rgba(0,0,0,0.3)', textAlign: 'center' }}>Unable to load</h1>
        <p style={{ fontFamily: 'var(--font-family)', fontSize: '1rem', color: 'rgba(255,255,255,0.7)', marginBottom: '2rem', textAlign: 'center', maxWidth: '300px' }}>Could not load the question database. Check your connection and try again.</p>
        <button onClick={retry} style={{ fontFamily: 'var(--font-family)', fontSize: '1rem', padding: '12px 32px', borderRadius: '24px', border: '2px solid rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.15)', color: '#fff', cursor: 'pointer', backdropFilter: 'blur(4px)' }}>
          Retry
        </button>
      </div>
    );
  }

  if (isRetrying) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)' }}>
        <p style={{ fontFamily: 'var(--font-family)', fontSize: '1.2rem', color: '#fff' }}>Retrying connection...</p>
      </div>
    );
  }

  if (state.isLoading || !isReady) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)' }}>
        <p style={{ fontFamily: 'var(--font-family)', fontSize: '1.2rem', color: '#fff' }}>Loading...</p>
      </div>
    );
  }

  if (state.questions.length === 0) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <BackgroundGradient tier={1} />
        <h1 style={{ fontFamily: 'var(--font-family)', fontSize: '1.5rem', color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>No questions available</h1>
      </div>
    );
  }

  return (
    <>
      {!state.isOnline && <OfflineFallback />}
      <BackgroundGradient
        tier={state.tier}
        playerColor={state.phase === 'question' && currentPlayer?.color ? currentPlayer.color : null}
      />
      {state.phase === 'landing' && <LandingScreen />}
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
      {state.phase === 'number_pick' && state.questionsRemaining[state.tier]?.length > 0 && (
        <NumberScroller
          max={state.questionsRemaining[state.tier].length}
          tier={state.tier}
          onSelect={(number) => {
            const tier = state.tier;
            const question = state.questions.find(
              (q) => q.tier === tier && q.tierNumber === number && state.questionsRemaining[tier].includes(q.id)
            );
            if (!question) return;
            if (isRemote) {
              send('select_number', { questionId: question.id, tier });
            } else if (state.players.length === 2) {
              const otherPlayer = state.players.find((p) => p.id !== state.lastAnswererId);
              const answerer = otherPlayer || state.players[0];
              dispatch({ type: 'SELECT_NUMBER', payload: { questionId: question.id, tier } });
              dispatch({ type: 'SET_LAST_ANSWERER', payload: answerer.id });
              dispatch({ type: 'SET_CURRENT_ANSWERER', payload: answerer.id });
              dispatch({ type: 'SET_PHASE', payload: 'question' });
            } else {
              dispatch({ type: 'SELECT_NUMBER', payload: { questionId: question.id, tier } });
              dispatch({ type: 'SET_PHASE', payload: 'bottle_spin' });
            }
          }}
        />
      )}
      {state.phase === 'number_pick' && state.questionsRemaining[state.tier]?.length === 0 && (
        <div style={{
          position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', zIndex: 1, padding: '2rem', gap: '1rem',
        }}>
          <p style={{ fontFamily: 'var(--font-family)', fontSize: '1.2rem', color: '#fff' }}>
            {state.tier < 3
              ? 'All questions in this tier have been answered.'
              : 'All questions have been answered!'}
          </p>
          {state.tier < 3 ? (
            <button
              onClick={() => {
                const next = state.tier + 1;
                dispatch({ type: 'UNLOCK_TIER', payload: next });
                dispatch({ type: 'SET_TIER', payload: next });
              }}
              style={{
                padding: '0.75rem 2rem', border: 'none', borderRadius: '24px',
                background: 'rgba(255,255,255,0.2)', color: '#fff',
                fontFamily: 'var(--font-family)', fontSize: '1rem', cursor: 'pointer',
              }}
            >
              Advance to Tier {state.tier + 1}
            </button>
          ) : (
            <button
              onClick={() => dispatch({ type: 'SET_PHASE', payload: 'summary' })}
              style={{
                padding: '0.75rem 2rem', border: 'none', borderRadius: '24px',
                background: 'rgba(255,255,255,0.2)', color: '#fff',
                fontFamily: 'var(--font-family)', fontSize: '1rem', cursor: 'pointer',
              }}
            >
              End Session
            </button>
          )}
        </div>
      )}
      {state.phase === 'bottle_spin' && state.players.length > 2 && (
        <BottleSpin
          players={state.players}
          excludeId={state.lastAnswererId}
          onSelected={(playerId) => {
            if (isRemote) {
              send('bottle_spin_done', { selectedPlayerId: playerId });
            } else {
              dispatch({ type: 'SET_CURRENT_ANSWERER', payload: playerId });
              dispatch({ type: 'SET_PHASE', payload: 'question' });
            }
          }}
        />
      )}
      {state.phase === 'question' && currentQuestion && currentPlayer && (
        <QuestionCard
          question={currentQuestion}
          playerName={currentPlayer.name}
          playerColor={currentPlayer.color}
          passesRemaining={currentPlayer.passesRemaining}
          isCurrentPlayer={!isRemote || state.currentAnswererId === state.roomCode || true}
          onAnswered={() => {
            if (isRemote) {
              send('answer_given', {
                playerId: currentPlayer.id,
                questionId: currentQuestion.id,
                tier: state.tier,
              });
            } else {
              dispatch({
                type: 'RECORD_ANSWER',
                payload: { playerId: currentPlayer.id, questionId: currentQuestion.id, tier: state.tier },
              });
              const allAboveThreshold = state.players.every((p) => {
                const adjusted = p.id === currentPlayer.id
                  ? { ...p, answersPerTier: { ...p.answersPerTier, [state.tier]: p.answersPerTier[state.tier] + 1 } }
                  : p;
                return adjusted.answersPerTier[state.tier] >= 2;
              });
              if (allAboveThreshold && state.tier < 3) {
                dispatch({ type: 'SET_PHASE', payload: 'tier_prompt' });
              } else {
                dispatch({ type: 'SET_PHASE', payload: 'number_pick' });
              }
            }
          }}
          onPass={() => {
            if (isRemote) {
              send('pass_question', {
                playerId: currentPlayer.id,
                questionId: currentQuestion.id,
                tier: state.tier,
              });
            } else {
              dispatch({
                type: 'USE_PASS',
                payload: { playerId: currentPlayer.id, questionId: currentQuestion.id, tier: state.tier },
              });
              dispatch({ type: 'SET_PHASE', payload: 'number_pick' });
            }
          }}
        />
      )}
      {state.phase === 'tier_prompt' && (
        <TierProgression
          currentTier={state.tier}
          nextTier={state.tier < 3 ? state.tier + 1 : null}
          players={state.players}
          onGoDeeper={() => {
            if (isRemote) {
              send('tier_decision', { decision: 'deeper' });
            } else {
              const next = state.tier + 1;
              dispatch({ type: 'UNLOCK_TIER', payload: next });
              dispatch({ type: 'SET_TIER', payload: next });
              dispatch({ type: 'SET_PHASE', payload: 'number_pick' });
            }
          }}
          onStay={() => {
            if (isRemote) {
              send('tier_decision', { decision: 'stay' });
            } else {
              dispatch({ type: 'SET_PHASE', payload: 'number_pick' });
            }
          }}
          onManualUnlock={(tier) => {
            if (isRemote) {
              send('tier_decision', { decision: 'deeper' });
            } else {
              dispatch({ type: 'UNLOCK_TIER', payload: tier });
              dispatch({ type: 'SET_TIER', payload: tier });
              dispatch({ type: 'SET_PHASE', payload: 'number_pick' });
            }
          }}
        />
      )}
      {state.phase === 'summary' && (
        <SessionSummary
          players={state.players}
          tiersReached={Math.max(...Object.entries(state.tierUnlocked).filter(([, v]) => v).map(([k]) => Number(k)), 1)}
          totalQuestions={state.players.reduce((sum, p) => sum + p.questionsAnswered.length, 0)}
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
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
        }}>
          <p style={{
            fontFamily: 'var(--font-family)', fontSize: '1.1rem',
            color: '#fff', textAlign: 'center',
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
