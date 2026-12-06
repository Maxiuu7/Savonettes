const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const { CARD_TYPES } = require('./game/cards');
const {
  createGame,
  submitButtVote,
  finalizeButtVote,
  startAfterButtVote,
  playCard,
  resolveRobin,
  resolvePilePick,
  submitChairChoice,
  playAuTrouReaction,
  serializeGameForPlayer,
  computeBotMove,
} = require('./game/engine');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingTimeout: 25000,
  pingInterval: 10000,
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_PRESETS = [
  { name: 'Dédé le Surin', avatar: '🪒' },
  { name: 'Gros Tony', avatar: '⛓️' },
  { name: 'Maître Vautour', avatar: '👨‍⚖️' },
  { name: 'Jojo Labulle', avatar: '🦆' },
  { name: 'Boris du Bloc B', avatar: '🪠' },
  { name: 'La Fouine', avatar: '🚬' },
];

function generateCode() {
  for (let tries = 0; tries < 50; tries++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 4);
}

function cleanName(raw) {
  const trimmed = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 18);
  return trimmed || 'Détenu Anonyme';
}

function cleanAvatar(raw) {
  const allowed = ['🧼', '🪒', '⛓️', '🦆', '🪠', '🚬', '👨‍⚖️', '🚨', '🧽', '🐀'];
  return allowed.includes(raw) ? raw : '🧼';
}

function emitRoomState(room) {
  room.updatedAt = Date.now();

  const baseRoom = {
    code: room.code,
    hostId: room.hostId,
    settings: room.settings,
    roundCount: room.roundCount,
    lastLoserId: room.lastLoserId,
    lobbyPlayers: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isBot: p.isBot,
      connected: p.connected,
      losses: p.losses,
    })),
    cardCatalog: CARD_TYPES,
  };

  for (const p of room.players) {
    if (p.isBot || !p.socketId) continue;
    const sock = io.sockets.sockets.get(p.socketId);
    if (!sock) continue;

    let turnRecapView = null;
    if (room.turnRecap) {
      const connectedHumans = room.players.filter((pl) => !pl.isBot && pl.connected);
      const waitingNames = connectedHumans
        .filter((pl) => !room.turnRecap.ackedIds.has(pl.id))
        .map((pl) => pl.name);

      turnRecapView = {
        seq: room.turnRecap.seq,
        remainingMs: Math.max(0, room.turnRecap.unlockAt - Date.now()),
        event: room.turnRecap.event,
        myPrivate: room.turnRecap.privateByPlayer[p.id] || null,
        acked: room.turnRecap.ackedIds.has(p.id),
        waitingNames,
      };
    }

    sock.emit('room_state', {
      ...baseRoom,
      meId: p.id,
      turnRecap: turnRecapView,
      game: room.game ? serializeGameForPlayer(room.game, p.id) : null,
    });
  }
}

function dispatchNotices(room, notices = []) {
  for (const n of notices) {
    const target = room.players.find((p) => p.id === n.playerId);
    if (!target || target.isBot || !target.socketId) continue;
    const sock = io.sockets.sockets.get(target.socketId);
    if (sock) {
      sock.emit('private_notice', {
        text: n.text,
        kind: n.kind || 'info',
        cards: n.cards || [],
      });
    }
  }
}

function someoneHumanHasAuTrou(room) {
  if (!room.game || !room.game.undoSnapshot) return false;
  return room.players.some((rp) => {
    if (rp.isBot || !rp.connected) return false;
    const gp = room.game.players.find((x) => x.id === rp.id);
    return gp && gp.hand.some((c) => c.type === 'solitary');
  });
}

function openTurnRecapIfNeeded(room, notices = []) {
  if (!room.game || room.game.pending || room.game.chainedCardId || !room.game.lastEvent) {
    room.turnRecap = null;
    return;
  }

  // if game finished, only pause on recap if a connected human holds "Au trou" to potentially save the loser!
  if (room.game.status === 'finished' && !someoneHumanHasAuTrou(room)) {
    room.turnRecap = null;
    recordLossIfFinished(room);
    return;
  }

  const connectedHumans = room.players.filter((p) => !p.isBot && p.connected);
  if (connectedHumans.length === 0) {
    room.turnRecap = null;
    recordLossIfFinished(room);
    return;
  }

  const privateByPlayer = {};
  for (const n of notices) {
    if (!privateByPlayer[n.playerId]) {
      privateByPlayer[n.playerId] = { text: n.text, cards: [...(n.cards || [])] };
    } else {
      privateByPlayer[n.playerId].cards.push(...(n.cards || []));
    }
  }

  room.turnRecap = {
    seq: room.game.lastEvent.seq,
    startedAt: Date.now(),
    unlockAt: Date.now() + 1000,
    event: room.game.lastEvent,
    ackedIds: new Set(),
    privateByPlayer,
  };
}

function checkTurnRecapComplete(room) {
  if (!room.turnRecap) return false;
  const connectedHumans = room.players.filter((p) => !p.isBot && p.connected);
  const allDone = connectedHumans.every((p) => room.turnRecap.ackedIds.has(p.id));
  if (!allDone) return false;

  room.turnRecap = null;
  recordLossIfFinished(room);
  emitRoomState(room);
  scheduleBotIfNeeded(room, true);
  return true;
}

function getBotDelays(speed) {
  if (speed === 'slow') return { turn: 3800, step: 1800 };
  if (speed === 'fast') return { turn: 1600, step: 1000 };
  return { turn: 2600, step: 1400 };
}

function recordLossIfFinished(room) {
  if (!room.game || room.game.status !== 'finished' || room.lossRecorded) return;
  room.lossRecorded = true;
  room.lastLoserId = room.game.loserId;
  const loser = room.players.find((p) => p.id === room.game.loserId);
  if (loser) loser.losses++;
}

function clearRoomTimers(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.voteTimer) {
    clearTimeout(room.voteTimer);
    room.voteTimer = null;
  }
}

function checkButtVoteProgress(room, forceFinalize = false) {
  if (!room.game || room.game.status !== 'voting' || !room.game.buttVote) return false;
  if (room.game.buttVote.phase !== 'collecting') return false;

  const activeHumans = room.players.filter(
    (rp) => !rp.isBot && rp.connected && room.game.players.some((gp) => gp.id === rp.id)
  );
  const everyoneVoted = activeHumans.every((hp) => !!room.game.buttVote.votes[hp.id]);

  if (!everyoneVoted && !forceFinalize) return false;

  if (room.voteTimer) {
    clearTimeout(room.voteTimer);
    room.voteTimer = null;
  }

  const res = finalizeButtVote(room.game);
  emitRoomState(room);

  // let clients watch the tie-breaker roulette (2.7s) or direct election banner (1.7s)
  const revealMs = res && res.wasTie ? 2700 : 1700;
  room.voteTimer = setTimeout(() => {
    room.voteTimer = null;
    if (!room.game || room.game.status !== 'voting') return;
    const started = startAfterButtVote(room.game);
    if (started && started.soapCard) {
      dispatchNotices(room, [
        {
          playerId: started.winner.id,
          kind: 'received',
          text: `Élu « Plus belles fesses » : tu reçois « ${started.soapCard.name} » et tu commences !`,
          cards: [started.soapCard],
        },
      ]);
    }
    emitRoomState(room);
    scheduleBotIfNeeded(room);
  }, revealMs);

  return true;
}

function scheduleBotIfNeeded(room, afterRecap = false) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (!room.game || room.game.status !== 'playing' || room.turnRecap) return;

  const move = computeBotMove(room.game);
  if (!move) return;

  const delays = getBotDelays(room.settings.botSpeed);
  let delay = move.action === 'play' ? delays.turn : delays.step;
  if (afterRecap && move.action === 'play') delay = 850;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!room.game || room.game.status !== 'playing' || room.turnRecap) return;

    const freshMove = computeBotMove(room.game);
    if (!freshMove) return;

    let res = null;
    if (freshMove.action === 'play') {
      res = playCard(room.game, freshMove.playerId, freshMove.payload);
    } else if (freshMove.action === 'robin') {
      res = resolveRobin(room.game, freshMove.playerId, freshMove.takeCardId);
    } else if (freshMove.action === 'pile_pick') {
      res = resolvePilePick(room.game, freshMove.playerId, freshMove.chosenCardId);
    } else if (freshMove.action === 'chair') {
      res = submitChairChoice(room.game, freshMove.playerId, freshMove.targetId);
    }

    if (res && res.ok) {
      dispatchNotices(room, res.privateNotices);
      openTurnRecapIfNeeded(room, res.privateNotices);
      emitRoomState(room);
      scheduleBotIfNeeded(room);
    }
  }, delay);
}

function findRoomAndPlayerBySocket(socketId) {
  for (const room of rooms.values()) {
    const player = room.players.find((p) => p.socketId === socketId);
    if (player) return { room, player };
  }
  return { room: null, player: null };
}

io.on('connection', (socket) => {
  socket.on('create_room', (data = {}, ack) => {
    const code = generateCode();
    const token = data.token || crypto.randomUUID();
    const playerId = `p_${crypto.randomBytes(4).toString('hex')}`;

    const host = {
      id: playerId,
      token,
      socketId: socket.id,
      name: cleanName(data.name),
      avatar: cleanAvatar(data.avatar),
      isBot: false,
      connected: true,
      losses: 0,
    };

    const room = {
      code,
      hostId: playerId,
      players: [host],
      settings: {
        includeDeathRow: true,
        botSpeed: 'normal',
      },
      roundCount: 0,
      lastLoserId: null,
      lossRecorded: false,
      game: null,
      turnRecap: null,
      botTimer: null,
      voteTimer: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    rooms.set(code, room);
    socket.join(code);
    emitRoomState(room);
    if (typeof ack === 'function') ack({ ok: true, code, playerId, token });
  });

  socket.on('join_room', (data = {}, ack) => {
    const code = String(data.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Code de session introuvable.' });
      return;
    }

    const existing = data.token && room.players.find((p) => p.token === data.token && !p.isBot);
    if (existing) {
      existing.socketId = socket.id;
      existing.connected = true;
      if (data.name) existing.name = cleanName(data.name);
      if (data.avatar) existing.avatar = cleanAvatar(data.avatar);
      if (room.game) {
        const gp = room.game.players.find((p) => p.id === existing.id);
        if (gp) {
          gp.name = existing.name;
          gp.avatar = existing.avatar;
        }
      }
      socket.join(code);
      emitRoomState(room);
      if (typeof ack === 'function') ack({ ok: true, code, playerId: existing.id, token: existing.token });
      return;
    }

    if (room.players.length >= 8) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Ce salon est complet (8 joueurs max).' });
      return;
    }

    const token = data.token || crypto.randomUUID();
    const playerId = `p_${crypto.randomBytes(4).toString('hex')}`;
    const newcomer = {
      id: playerId,
      token,
      socketId: socket.id,
      name: cleanName(data.name),
      avatar: cleanAvatar(data.avatar),
      isBot: false,
      connected: true,
      losses: 0,
    };

    room.players.push(newcomer);
    socket.join(code);
    emitRoomState(room);
    if (typeof ack === 'function') {
      ack({
        ok: true,
        code,
        playerId,
        token,
        joinedMidGame: !!(room.game && (room.game.status === 'playing' || room.game.status === 'voting')),
      });
    }
  });

  socket.on('rejoin_room', (data = {}, ack) => {
    const code = String(data.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room || !data.token) {
      if (typeof ack === 'function') ack({ ok: false });
      return;
    }
    const existing = room.players.find((p) => p.token === data.token && !p.isBot);
    if (!existing) {
      if (typeof ack === 'function') ack({ ok: false });
      return;
    }
    existing.socketId = socket.id;
    existing.connected = true;
    socket.join(code);
    emitRoomState(room);
    if (typeof ack === 'function') ack({ ok: true, code, playerId: existing.id });
  });

  socket.on('leave_room', () => {
    const { room, player } = findRoomAndPlayerBySocket(socket.id);
    if (!room || !player) return;

    socket.leave(room.code);
      if (!room.game || (room.game.status !== 'playing' && room.game.status !== 'voting')) {
        room.players = room.players.filter((p) => p.id !== player.id);
        if (room.hostId === player.id) {
          const nextHuman = room.players.find((p) => !p.isBot && p.connected) || room.players.find((p) => !p.isBot);
          if (nextHuman) room.hostId = nextHuman.id;
        }
        if (!room.players.some((p) => !p.isBot)) {
          clearRoomTimers(room);
          rooms.delete(room.code);
          return;
        }
        emitRoomState(room);
      } else {
        player.isBot = true;
        player.connected = false;
        player.socketId = null;
        player.name = `${player.name} (Bot)`;
        const gp = room.game.players.find((p) => p.id === player.id);
        if (gp) {
          gp.isBot = true;
          gp.name = player.name;
        }
        if (room.hostId === player.id) {
          const nextHuman = room.players.find((p) => !p.isBot && p.connected) || room.players.find((p) => !p.isBot);
          if (nextHuman) room.hostId = nextHuman.id;
        }
          if (room.game.status === 'voting') {
            if (!checkButtVoteProgress(room)) emitRoomState(room);
          } else if (!checkTurnRecapComplete(room)) {
            emitRoomState(room);
            scheduleBotIfNeeded(room);
          }
        }
      });

  socket.on('update_settings', (data = {}) => {
    const { room, player } = findRoomAndPlayerBySocket(socket.id);
    if (!room || !player || room.hostId !== player.id) return;

    if (['slow', 'normal', 'fast'].includes(data.botSpeed)) {
      room.settings.botSpeed = data.botSpeed;
    }

    if (!room.game || room.game.status !== 'playing') {
      if (typeof data.includeDeathRow === 'boolean') room.settings.includeDeathRow = data.includeDeathRow;
    }
    emitRoomState(room);
  });

  socket.on('add_bot', (_data, ack) => {
    const { room, player } = findRoomAndPlayerBySocket(socket.id);
    if (!room || !player || room.hostId !== player.id) return;
    if (room.game && room.game.status === 'playing') return;
    if (room.players.length >= 8) {
      if (typeof ack === 'function') ack({ ok: false, error: 'Salon complet (8 max).' });
      return;
    }

    const usedNames = new Set(room.players.map((p) => p.name));
    const preset = BOT_PRESETS.find((b) => !usedNames.has(b.name)) || {
      name: `Détenu #${Math.floor(100 + Math.random() * 900)}`,
      avatar: '🧼',
    };

    room.players.push({
      id: `bot_${crypto.randomBytes(4).toString('hex')}`,
      token: null,
      socketId: null,
      name: preset.name,
      avatar: preset.avatar,
      isBot: true,
      connected: true,
      losses: 0,
    });

    emitRoomState(room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('remove_player', (data = {}) => {
    const { room, player } = findRoomAndPlayerBySocket(socket.id);
    if (!room || !player || room.hostId !== player.id) return;
    const target = room.players.find((p) => p.id === data.targetId);
    if (!target || target.id === player.id) return;

    if (!room.game || room.game.status !== 'playing') {
      if (target.socketId) {
        const sock = io.sockets.sockets.get(target.socketId);
        if (sock) {
          sock.emit('kicked');
          sock.leave(room.code);
        }
      }
      room.players = room.players.filter((p) => p.id !== target.id);
      emitRoomState(room);
    } else if (!target.connected && !target.isBot) {
      target.isBot = true;
      target.name = `${target.name} (Bot)`;
      const gp = room.game.players.find((p) => p.id === target.id);
      if (gp) {
        gp.isBot = true;
        gp.name = target.name;
      }
      if (!checkTurnRecapComplete(room)) {
        emitRoomState(room);
        scheduleBotIfNeeded(room);
      }
    }
  });

    socket.on('start_game', (data = {}, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || room.hostId !== player.id) return;
      if (room.players.length < 2) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Il faut au moins 2 joueurs pour lancer la partie.' });
        return;
      }

      clearRoomTimers(room);
      const fromLobby = !room.game;
      if (fromLobby || data?.withVote) {
        room.lastLoserId = null;
      }

      room.roundCount++;
      room.lossRecorded = false;
      room.turnRecap = null;
      room.game = createGame(
        room.players,
        { ...room.settings, withButtVote: !room.lastLoserId },
        room.lastLoserId
      );
      emitRoomState(room);

      if (room.game.status === 'voting') {
        if (!checkButtVoteProgress(room)) {
          room.voteTimer = setTimeout(() => {
            checkButtVoteProgress(room, true);
          }, 15000);
        }
      } else {
        scheduleBotIfNeeded(room);
      }
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('cast_butt_vote', (data = {}, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.game) return;
      const res = submitButtVote(room.game, player.id, data.candidateId);
      if (!res.ok) {
        if (typeof ack === 'function') ack(res);
        return;
      }
      if (!checkButtVoteProgress(room)) {
        emitRoomState(room);
      }
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('back_to_lobby', () => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || room.hostId !== player.id) return;
      clearRoomTimers(room);
      room.turnRecap = null;
      room.lastLoserId = null;
      room.game = null;
      emitRoomState(room);
    });

    socket.on('play_card', (payload = {}, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.game) return;
      if (room.turnRecap) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Clique sur OK sur le résumé du tour avant de jouer.' });
        return;
      }

      const res = playCard(room.game, player.id, payload);
      if (!res.ok) {
        if (typeof ack === 'function') ack(res);
        return;
      }

      dispatchNotices(room, res.privateNotices);
      openTurnRecapIfNeeded(room, res.privateNotices);
      emitRoomState(room);
      scheduleBotIfNeeded(room);
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('robin_action', (payload = {}, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.game) return;

      const res = resolveRobin(room.game, player.id, payload.takeCardId);
      if (!res.ok) {
        if (typeof ack === 'function') ack(res);
        return;
      }

      dispatchNotices(room, res.privateNotices);
      openTurnRecapIfNeeded(room, res.privateNotices);
      emitRoomState(room);
      scheduleBotIfNeeded(room);
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('pile_pick_action', (payload = {}, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.game) return;

      const res = resolvePilePick(room.game, player.id, payload.chosenCardId);
      if (!res.ok) {
        if (typeof ack === 'function') ack(res);
        return;
      }

      dispatchNotices(room, res.privateNotices);
      openTurnRecapIfNeeded(room, res.privateNotices);
      emitRoomState(room);
      scheduleBotIfNeeded(room);
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('chair_choice', (payload = {}, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.game) return;

      const res = submitChairChoice(room.game, player.id, payload.targetId);
      if (!res.ok) {
        if (typeof ack === 'function') ack(res);
        return;
      }

      dispatchNotices(room, res.privateNotices);
      openTurnRecapIfNeeded(room, res.privateNotices);
      emitRoomState(room);
      scheduleBotIfNeeded(room);
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('react_au_trou', (_data, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.game) return;

      // if cancelling a dropped soap, revert any recorded loss
      room.lossRecorded = false;
      const res = playAuTrouReaction(room.game, player.id);
      if (!res.ok) {
        if (typeof ack === 'function') ack(res);
        return;
      }

      openTurnRecapIfNeeded(room, []);
      emitRoomState(room);
      scheduleBotIfNeeded(room);
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('ack_turn_recap', (_data, ack) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player || !room.turnRecap) return;

      if (Date.now() < room.turnRecap.unlockAt - 250) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Attends la fin du compte à rebours.' });
        return;
      }

      room.turnRecap.ackedIds.add(player.id);
        if (room.game && room.game.status === 'voting') {
          if (!checkButtVoteProgress(room)) emitRoomState(room);
        } else if (!checkTurnRecapComplete(room)) {
          emitRoomState(room);
        }
        if (typeof ack === 'function') ack({ ok: true });
      });

    socket.on('send_taunt', (data = {}) => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player) return;

      const now = Date.now();
      if (player.lastTauntAt && now - player.lastTauntAt < 1200) return;
      player.lastTauntAt = now;

      const text = String(data.text || '').trim().slice(0, 48);
      if (!text) return;

      io.to(room.code).emit('taunt', {
        playerId: player.id,
        playerName: player.name,
        avatar: player.avatar,
        text,
      });
    });

    socket.on('disconnect', () => {
      const { room, player } = findRoomAndPlayerBySocket(socket.id);
      if (!room || !player) return;

      player.connected = false;
      player.socketId = null;

      if (room.hostId === player.id) {
        const nextHost = room.players.find((p) => !p.isBot && p.connected);
        if (nextHost) room.hostId = nextHost.id;
      }

        if (room.game && room.game.status === 'voting') {
          if (!checkButtVoteProgress(room)) emitRoomState(room);
        } else if (!checkTurnRecapComplete(room)) {
          emitRoomState(room);
        }
      });
  });

  setInterval(() => {
    const cutoff = Date.now() - 4 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      const anyoneOnline = room.players.some((p) => !p.isBot && p.connected);
      if (!anyoneOnline && room.updatedAt < cutoff) {
        clearRoomTimers(room);
        rooms.delete(code);
      }
    }
  }, 30 * 60 * 1000).unref();

  const PORT = process.env.PORT || 3000;
  if (require.main === module) {
    server.listen(PORT, () => {
      console.log(`Serveur Lâche pas la savonnette lancé sur http://localhost:${PORT}`);
    });
  }

  module.exports = { app, server, io, rooms };
