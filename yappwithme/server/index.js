import { WebSocketServer } from 'ws';
import http from 'http';
import crypto from 'crypto';
import {
  createRoom,
  joinRoom,
  getRoomByCode,
  getRoomByConnectionId,
  removePlayer,
  removeConnection,
  updateGameState,
  getActiveRoomCount,
} from './roomStore.js';

const PORT = process.env.PORT || 3001;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', rooms: getActiveRoomCount() }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server });

const connections = new Map();

function broadcast(roomCode, message, excludeId) {
  const room = getRoomByCode(roomCode);
  if (!room) return;
  const data = JSON.stringify(message);
  for (const connId of room.connectionIds) {
    if (connId === excludeId) continue;
    const ws = connections.get(connId);
    if (ws && ws.readyState === 1) {
      ws.send(data);
    }
  }
}

function sendTo(connectionId, message) {
  const ws = connections.get(connectionId);
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(message));
  }
}

wss.on('connection', (ws) => {
  const connectionId = crypto.randomUUID();
  connections.set(connectionId, ws);

  let pingInterval = setInterval(() => {
    if (ws.readyState === 1) {
      ws.ping();
    }
  }, 25000);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    const { type, payload } = msg;

    switch (type) {
      case 'create_room': {
        const { name: hostName } = payload || {};
        const room = createRoom(connectionId, hostName);
        sendTo(connectionId, { type: 'room_created', payload: { code: room.code, connectionId, players: room.players } });
        break;
      }

      case 'join_room': {
        const { code, name } = payload;
        if (!name || !name.trim()) {
          sendTo(connectionId, { type: 'error', payload: { message: 'Name is required' } });
          return;
        }
        const room = joinRoom(code, connectionId, name);
        if (!room) {
          sendTo(connectionId, { type: 'error', payload: { message: 'Room not found' } });
          return;
        }
        const isHost = room.hostConnectionId === connectionId;
        sendTo(connectionId, {
          type: 'room_joined',
          payload: { players: room.players, isHost, gameState: room.gameState },
        });
        broadcast(code, {
          type: 'player_joined',
          payload: { players: room.players },
        }, connectionId);
        break;
      }

      case 'start_game': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        room.gameState.phase = 'number_pick';
        broadcast(room.code, {
          type: 'game_started',
          payload: { gameState: room.gameState, players: room.players },
        });
        break;
      }

      case 'select_number': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        const { questionId, tier } = payload;
        const remaining = { ...room.gameState.questionsRemaining };
        remaining[tier] = remaining[tier].filter((id) => id !== questionId);
        room.gameState.currentQuestionId = questionId;
        room.gameState.questionsRemaining = remaining;
        room.gameState.lastAnswererId = room.gameState.currentAnswererId;

        if (room.players.length === 2) {
          const otherPlayer = room.players.find((p) => p.id !== room.gameState.lastAnswererId);
          const answerer = otherPlayer || room.players[0];
          room.gameState.currentAnswererId = answerer.id;
          room.gameState.lastAnswererId = answerer.id;
          room.gameState.phase = 'question';
          broadcast(room.code, { type: 'number_selected', payload: { gameState: room.gameState } });
        } else {
          room.gameState.currentAnswererId = null;
          room.gameState.phase = 'bottle_spin';
          broadcast(room.code, { type: 'number_selected', payload: { gameState: room.gameState } });
        }
        break;
      }

      case 'bottle_spin_done': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        const { selectedPlayerId } = payload;
        room.gameState.currentAnswererId = selectedPlayerId;
        room.gameState.phase = 'question';
        broadcast(room.code, { type: 'bottle_spin_result', payload: { gameState: room.gameState } });
        break;
      }

      case 'answer_given': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        const { playerId, questionId, tier } = payload;
        const player = room.players.find((p) => p.id === playerId);
        if (player) {
          player.answersPerTier[tier] += 1;
          player.questionsAnswered.push(questionId);
        }
        const allAboveThreshold = room.players.every(
          (p) => p.answersPerTier[tier] >= 2
        );
        if (allAboveThreshold && tier < 3) {
          room.gameState.phase = 'tier_prompt';
        } else {
          room.gameState.phase = 'number_pick';
        }
        broadcast(room.code, { type: 'answer_confirmed', payload: { gameState: room.gameState, players: room.players } });
        break;
      }

      case 'pass_question': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        const { playerId, questionId: passQId, tier: passTier } = payload;
        const player = room.players.find((p) => p.id === playerId);
        if (player) {
          player.passesRemaining = Math.max(0, player.passesRemaining - 1);
        }
        const remaining = { ...room.gameState.questionsRemaining };
        remaining[passTier] = [...remaining[passTier], passQId];
        room.gameState.questionsRemaining = remaining;
        room.gameState.phase = 'number_pick';
        broadcast(room.code, { type: 'question_passed', payload: { gameState: room.gameState, players: room.players } });
        break;
      }

      case 'tier_decision': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        const { decision } = payload;
        if (decision === 'deeper') {
          const nextTier = room.gameState.tier + 1;
          room.gameState.tierUnlocked[nextTier] = true;
          room.gameState.tier = nextTier;
          room.gameState.phase = 'number_pick';
        } else {
          room.gameState.phase = 'number_pick';
        }
        broadcast(room.code, { type: 'tier_result', payload: { gameState: room.gameState, decision } });
        break;
      }

      case 'reconnect': {
        const { code, name } = payload;
        const room = getRoomByCode(code);
        if (!room) {
          sendTo(connectionId, { type: 'error', payload: { message: 'Room no longer exists' } });
          return;
        }
        const existingPlayer = room.players.find((p) => p.name === name);
        if (existingPlayer) {
          existingPlayer.id = connectionId;
          room.connectionIds.push(connectionId);
          room.connectionIds = [...new Set(room.connectionIds)];
        } else if (room.hostConnectionId === null || room.players.length === 0) {
          const player = {
            id: connectionId,
            name: name || 'Host',
            passesRemaining: 3,
            answersPerTier: { 1: 0, 2: 0, 3: 0 },
            questionsAnswered: [],
          };
          room.players.push(player);
          room.connectionIds.push(connectionId);
          room.hostConnectionId = connectionId;
        }
        sendTo(connectionId, {
          type: 'state_update',
          payload: { players: room.players, gameState: room.gameState },
        });
        broadcast(room.code, { type: 'player_joined', payload: { players: room.players } }, connectionId);
        break;
      }

      case 'end_session': {
        const room = getRoomByConnectionId(connectionId);
        if (!room) return;
        room.gameState.phase = 'summary';
        broadcast(room.code, { type: 'session_ended', payload: { gameState: room.gameState, players: room.players } });
        break;
      }

      default:
        sendTo(connectionId, { type: 'error', payload: { message: `Unknown message type: ${type}` } });
    }
  });

  ws.on('close', () => {
    clearInterval(pingInterval);
    const room = getRoomByConnectionId(connectionId);
    removeConnection(connectionId);
    if (room) {
      const updated = getRoomByCode(room.code);
      if (updated) {
        broadcast(room.code, { type: 'player_left', payload: { players: updated.players } });
      }
    }
    connections.delete(connectionId);
  });

  ws.on('pong', () => {});
});

server.listen(PORT, () => {
  console.log(`yappwithme server running on port ${PORT}`);
});
