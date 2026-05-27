const rooms = new Map();
const connectionToRoom = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

function createRoom(hostConnectionId, hostName) {
  const code = generateCode();
  const host = hostName
    ? { id: hostConnectionId, name: hostName.trim(), passesRemaining: 3, answersPerTier: { 1: 0, 2: 0, 3: 0 }, questionsAnswered: [] }
    : null;
  const room = {
    code,
    hostConnectionId,
    players: host ? [host] : [],
    gameState: {
      phase: 'lobby',
      tier: 1,
      tierUnlocked: { 1: true, 2: false, 3: false },
      currentAnswererId: null,
      lastAnswererId: null,
      currentQuestionId: null,
      questionsRemaining: { 1: [], 2: [], 3: [] },
      questionIndex: { 1: 1, 2: 1, 3: 1 },
    },
    connectionIds: [hostConnectionId],
  };
  rooms.set(code, room);
  connectionToRoom.set(hostConnectionId, code);
  return room;
}

function joinRoom(code, connectionId, name) {
  const room = rooms.get(code);
  if (!room) return null;

  const player = {
    id: connectionId,
    name: name.trim(),
    passesRemaining: 3,
    answersPerTier: { 1: 0, 2: 0, 3: 0 },
    questionsAnswered: [],
  };

  room.players.push(player);
  room.connectionIds.push(connectionId);
  connectionToRoom.set(connectionId, code);
  return room;
}

function getRoomByCode(code) {
  return rooms.get(code) || null;
}

function getRoomByConnectionId(connectionId) {
  const code = connectionToRoom.get(connectionId);
  if (!code) return null;
  return rooms.get(code) || null;
}

function removePlayer(connectionId) {
  const code = connectionToRoom.get(connectionId);
  if (!code) return null;
  const room = rooms.get(code);
  if (!room) return null;

  room.players = room.players.filter((p) => p.id !== connectionId);
  room.connectionIds = room.connectionIds.filter((id) => id !== connectionId);
  connectionToRoom.delete(connectionId);

  if (room.hostConnectionId === connectionId && room.connectionIds.length > 0) {
    room.hostConnectionId = room.connectionIds[0];
  }

  return room;
}

function removeConnection(connectionId) {
  const code = connectionToRoom.get(connectionId);
  if (!code) return;
  const room = rooms.get(code);
  connectionToRoom.delete(connectionId);

  if (room) {
    room.players = room.players.filter((p) => p.id !== connectionId);
    room.connectionIds = room.connectionIds.filter((id) => id !== connectionId);

    if (room.hostConnectionId === connectionId && room.connectionIds.length > 0) {
      room.hostConnectionId = room.connectionIds[0];
    }

    if (room.connectionIds.length === 0) {
      setTimeout(() => {
        if (room.connectionIds.length === 0) {
          rooms.delete(code);
        }
      }, 60000);
    }
  }
}

function updateGameState(code, partial) {
  const room = rooms.get(code);
  if (!room) return;
  room.gameState = { ...room.gameState, ...partial };
}

function deleteRoom(code) {
  const room = rooms.get(code);
  if (room) {
    for (const id of room.connectionIds) {
      connectionToRoom.delete(id);
    }
  }
  rooms.delete(code);
}

function getActiveRoomCount() {
  return rooms.size;
}

export {
  createRoom,
  joinRoom,
  getRoomByCode,
  getRoomByConnectionId,
  removePlayer,
  removeConnection,
  updateGameState,
  deleteRoom,
  getActiveRoomCount,
};
