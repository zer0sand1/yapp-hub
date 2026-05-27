import { useRef, useEffect, useCallback } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';

export function useWebSocket(dispatch) {
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const retryCountRef = useRef(0);
  const messageQueueRef = useRef([]);
  const isMountedRef = useRef(true);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      retryCountRef.current = 0;
      if (dispatch) {
        dispatch({ type: 'SET_CONNECTED', payload: true });
        dispatch({ type: 'SET_DISCONNECTED', payload: false });
      }

      const stored = sessionStorage.getItem('yappwithme_room');
      if (stored) {
        try {
          const { code, name } = JSON.parse(stored);
          if (code) {
            ws.send(JSON.stringify({ type: 'reconnect', payload: { code, name: name || '' } }));
          }
        } catch {}
      }

      while (messageQueueRef.current.length > 0) {
        const msg = messageQueueRef.current.shift();
        ws.send(JSON.stringify(msg));
      }
    };

    ws.onmessage = (event) => {
      if (!dispatch) return;
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      const { type, payload } = msg;

      switch (type) {
        case 'room_created':
          dispatch({ type: 'SET_ROOM_CODE', payload: payload.code });
          dispatch({ type: 'SET_IS_HOST', payload: true });
          if (payload.players) {
            dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          }
          sessionStorage.removeItem('yappwithme_room');
          sessionStorage.setItem('yappwithme_room', JSON.stringify({ code: payload.code, name: '' }));
          break;

        case 'room_joined':
          dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          dispatch({ type: 'SET_IS_HOST', payload: payload.isHost });
          dispatch({ type: 'SET_CONNECTED', payload: true });
          break;

        case 'player_joined':
        case 'player_left':
          dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          break;

        case 'game_started':
          if (payload.players) dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          dispatch({ type: 'SET_PHASE', payload: 'number_pick' });
          break;

        case 'number_selected':
          if (payload.gameState?.currentQuestionId) {
            dispatch({ type: 'SET_CURRENT_QUESTION', payload: payload.gameState.currentQuestionId });
          }
          if (payload.gameState?.currentAnswererId !== undefined) {
            dispatch({ type: 'SET_CURRENT_ANSWERER', payload: payload.gameState.currentAnswererId });
          }
          if (payload.gameState?.lastAnswererId !== undefined) {
            dispatch({ type: 'SET_LAST_ANSWERER', payload: payload.gameState.lastAnswererId });
          }
          dispatch({ type: 'SET_PHASE', payload: payload.gameState?.phase || 'bottle_spin' });
          break;

        case 'bottle_spin_result':
          if (payload.gameState?.currentAnswererId) {
            dispatch({ type: 'SET_CURRENT_ANSWERER', payload: payload.gameState.currentAnswererId });
          }
          dispatch({ type: 'SET_PHASE', payload: payload.gameState?.phase || 'question' });
          break;

        case 'answer_confirmed':
          if (payload.players) dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          dispatch({ type: 'SET_PHASE', payload: payload.gameState?.phase || 'number_pick' });
          break;

        case 'question_passed':
          if (payload.players) dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          dispatch({ type: 'SET_PHASE', payload: payload.gameState?.phase || 'number_pick' });
          break;

        case 'tier_result':
          if (payload.gameState?.tier) dispatch({ type: 'SET_TIER', payload: payload.gameState.tier });
          dispatch({ type: 'SET_PHASE', payload: payload.gameState?.phase || 'number_pick' });
          break;

        case 'session_ended':
          if (payload.players) dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          dispatch({ type: 'SET_PHASE', payload: 'summary' });
          sessionStorage.removeItem('yappwithme_room');
          break;

        case 'state_update':
          if (payload.players) dispatch({ type: 'SET_PLAYERS', payload: payload.players });
          if (payload.gameState?.phase) dispatch({ type: 'SET_PHASE', payload: payload.gameState.phase });
          if (payload.gameState?.tier) dispatch({ type: 'SET_TIER', payload: payload.gameState.tier });
          if (payload.gameState?.currentQuestionId) {
            dispatch({ type: 'SET_CURRENT_QUESTION', payload: payload.gameState.currentQuestionId });
          }
          if (payload.gameState?.currentAnswererId !== undefined) {
            dispatch({ type: 'SET_CURRENT_ANSWERER', payload: payload.gameState.currentAnswererId });
          }
          break;

        case 'error':
          console.error('Server error:', payload?.message);
          break;
      }
    };

    ws.onclose = () => {
      if (dispatch) dispatch({ type: 'SET_CONNECTED', payload: false });
      if (!isMountedRef.current) return;

      const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 30000);
      retryCountRef.current += 1;

      if (dispatch) dispatch({ type: 'SET_DISCONNECTED', payload: true });

      reconnectTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) connect();
      }, delay);
    };

    ws.onerror = () => {};
  }, [dispatch]);

  useEffect(() => {
    if (!dispatch) return;
    isMountedRef.current = true;
    connect();

    return () => {
      isMountedRef.current = false;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect, dispatch]);

  const send = useCallback((type, payload) => {
    const msg = { type, payload };
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    } else {
      messageQueueRef.current.push(msg);
    }
  }, []);

  return { send };
}
