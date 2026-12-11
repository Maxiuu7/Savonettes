const { CARD_TYPES, buildDeck, shuffle } = require('./cards');

function cloneCards(list) {
  return list.map((c) => ({ ...c }));
}

function takeUndoSnapshot(game, actor, playedCard) {
  return {
    playedCard: { ...playedCard },
    actorId: actor.id,
    actorName: actor.name,
    deck: cloneCards(game.deck),
    discardPile: cloneCards(game.discardPile),
    turnIndex: game.turnIndex,
    direction: game.direction,
    turnNumber: game.turnNumber,
    players: game.players.map((p) => ({
      id: p.id,
      hand: cloneCards(p.hand),
      isSafe: p.isSafe,
      skipped: p.skipped,
    })),
  };
}

function drawFromDeck(game, player, count) {
  const drawn = [];
  for (let i = 0; i < count && game.deck.length > 0; i++) {
    const card = game.deck.pop();
    player.hand.push(card);
    drawn.push(card);
  }
  player.isSafe = player.hand.length === 0;
  return drawn;
}

function pushLog(game, text, kind = 'info') {
  game.logs.push({
    id: `log_${++game.logSeq}`,
    text,
    kind,
    ts: Date.now(),
  });
  if (game.logs.length > 60) game.logs.shift();
}

function recordEvent(game, data) {
  game.lastEvent = {
    seq: ++game.eventSeq,
    ts: Date.now(),
    transfers: [],
    ...data,
  };
}

function activePlayers(game) {
  return game.players.filter((p) => p.hand.length > 0);
}

function syncSafeFlags(game, announceNewSafe = true) {
  for (const p of game.players) {
    const wasSafe = p.isSafe;
    p.isSafe = p.hand.length === 0;
    if (p.isSafe) p.skipped = false;
    if (!wasSafe && p.isSafe && announceNewSafe) {
      pushLog(game, `🛡️ ${p.name} n'a plus aucune carte et passe EN SÉCURITÉ !`, 'safe');
    }
  }
}

function findNextActiveIndex(game, fromIndex, respectSkip = true) {
  const n = game.players.length;
  let idx = fromIndex;

  for (let steps = 0; steps < n * 2; steps++) {
    idx = (idx + game.direction + n) % n;
    const candidate = game.players[idx];
    if (candidate.hand.length === 0) continue;

    if (respectSkip && candidate.skipped) {
      candidate.skipped = false;
      pushLog(game, `👮 ${candidate.name} est bloqué par le Flic et passe son tour !`, 'warn');
      continue;
    }
    return idx;
  }
  return fromIndex;
}

function checkEndCondition(game) {
  if (game.status === 'finished') return true;

  const remaining = activePlayers(game);
  if (remaining.length === 1 && game.players.length > 1) {
    const loser = remaining[0];
    game.status = 'finished';
    game.loserId = loser.id;
    game.loseReason = 'last_standing';
    pushLog(
      game,
      `💀 Tous les autres sont en sécurité ! ${loser.name} reste seul sous la douche et PERD la manche !`,
      'danger'
    );
    return true;
  }
  return false;
}

function finishTurn(game) {
  game.pending = null;
  game.chainedCardId = null;
  syncSafeFlags(game, true);

  if (checkEndCondition(game)) return;

  game.turnIndex = findNextActiveIndex(game, game.turnIndex, true);
  game.turnNumber++;
}

function kickPlayerFromGame(game, targetId) {
  const idx = game.players.findIndex((p) => p.id === targetId);
  if (idx === -1) return { ok: false, error: 'Joueur introuvable dans la partie.' };

  const [removed] = game.players.splice(idx, 1);
  const returnedCount = removed.hand.length;
  if (returnedCount > 0) {
    game.deck.push(...removed.hand);
    game.deck = shuffle(game.deck);
    removed.hand = [];
  }

  // undo snapshot would otherwise bring the kicked player back on "Au trou !"
  game.undoSnapshot = null;

  if (game.status === 'voting' && game.buttVote) {
    delete game.buttVote.votes[targetId];
    for (const [voterId, candId] of Object.entries(game.buttVote.votes)) {
      if (candId === targetId) delete game.buttVote.votes[voterId];
    }
  }

  if (game.status === 'playing') {
    if (game.pending) {
      if (game.pending.type === 'electric_chair') {
        game.pending.holderIds = game.pending.holderIds.filter((id) => id !== targetId);
        delete game.pending.soapIdsByHolder[targetId];
        delete game.pending.choices[targetId];
        for (const [hId, cid] of Object.entries(game.pending.choices)) {
          if (cid === targetId) delete game.pending.choices[hId];
        }
        if (game.pending.holderIds.length === 0) {
          game.pending = null;
        }
      } else if (game.pending.actorId === targetId || game.pending.targetId === targetId) {
        game.pending = null;
        game.chainedCardId = null;
      }
    }

    if (game.players.length > 0) {
      if (idx < game.turnIndex) {
        game.turnIndex--;
      } else if (idx === game.turnIndex) {
        game.turnIndex = game.turnIndex % game.players.length;
        const cur = game.players[game.turnIndex];
        if (cur && (cur.hand.length === 0 || cur.skipped)) {
          const prevIdx = (game.turnIndex - game.direction + game.players.length) % game.players.length;
          game.turnIndex = findNextActiveIndex(game, prevIdx, true);
        }
      } else if (game.turnIndex >= game.players.length) {
        game.turnIndex = 0;
      }
    }

    checkEndCondition(game);
  }

  pushLog(
    game,
    `🚪 ${removed.name} a été exclu pour AFK : ses ${returnedCount} carte(s) retournent dans la pioche !`,
    'warn'
  );
  recordEvent(game, {
    type: 'kick_afk',
    tone: 'warn',
    callout: 'AFK EXCLU',
    actorId: removed.id,
    actorName: removed.name,
    actorAvatar: removed.avatar,
    headline: `${removed.name} a été exclu pour AFK !`,
    subtext: `Ses ${returnedCount} carte(s) ont été remises dans la pioche.`,
    transfers: [],
  });

  return { ok: true, removed, returnedCount };
}

function createGame(roomPlayers, settings = {}, previousLoserId = null) {
  const rawDeck = buildDeck({
    includeDeathRow: settings.includeDeathRow !== false,
  });

  // set the male-stamped Savonnette aside for the starting player
  let extraSoapIdx = rawDeck.findIndex((c) => c.soapStamp === 'SAVON ♂');
  if (extraSoapIdx === -1) extraSoapIdx = rawDeck.findIndex((c) => c.type === 'soap');
  const extraSoap = rawDeck.splice(extraSoapIdx, 1)[0];

  const dealCount = roomPlayers.length >= 6 ? 4 : 5;
  const players = roomPlayers.map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    isBot: !!p.isBot,
    hand: [],
    isSafe: false,
    skipped: false,
  }));

  for (let round = 0; round < dealCount; round++) {
    for (const p of players) {
      if (rawDeck.length > 0) p.hand.push(rawDeck.pop());
    }
  }

  const useButtVote = !!settings.withButtVote && !previousLoserId;

  let starterIdx = players.findIndex((p) => p.id === previousLoserId);
  const inheritedFromLoss = starterIdx !== -1;
  if (starterIdx === -1) {
    starterIdx = Math.floor(Math.random() * players.length);
  }

  if (!useButtVote) {
    players[starterIdx].hand.push(extraSoap);
  }

  let buttVote = null;
  if (useButtVote) {
    const votes = {};
    for (const p of players) {
      if (!p.isBot) continue;
      const others = players.filter((cand) => cand.id !== p.id);
      const pool = others.length > 0 ? others : players;
      votes[p.id] = pool[Math.floor(Math.random() * pool.length)].id;
    }
    buttVote = {
      phase: 'collecting',
      votes,
      deadlineAt: Date.now() + 15000,
      result: null,
    };
  }

  const game = {
    status: useButtVote ? 'voting' : 'playing',
    deck: rawDeck,
    discardPile: [],
    players,
    starterId: useButtVote ? null : players[starterIdx].id,
    turnIndex: starterIdx,
    direction: 1,
    turnNumber: 1,
    chainedCardId: null,
    pending: null,
    buttVote,
    pendingExtraSoap: useButtVote ? extraSoap : null,
    undoSnapshot: null,
    lastEvent: null,
    eventSeq: 0,
    loserId: null,
    loseReason: null,
    droppedSoapCard: null,
    logs: [],
    logSeq: 0,
    settings: {
      includeDeathRow: settings.includeDeathRow !== false,
    },
  };

  if (useButtVote) {
    pushLog(game, 'Inspection d’entrée : votez pour élire les « Plus belles fesses du bloc » !', 'warn');
  } else if (inheritedFromLoss) {
    pushLog(
      game,
      `${players[starterIdx].name} avait perdu la manche précédente : il hérite de la Savonnette bonus et commence !`,
      'warn'
    );
  } else {
    pushLog(
      game,
      `${players[starterIdx].name} est élu « Plus belles fesses du bloc » : il reçoit la Savonnette bonus et commence !`,
      'warn'
    );
  }

  return game;
}

function submitButtVote(game, voterId, candidateId) {
  if (game.status !== 'voting' || !game.buttVote || game.buttVote.phase !== 'collecting') {
    return { ok: false, error: 'Le vote est déjà terminé.' };
  }
  if (!game.players.some((p) => p.id === voterId)) {
    return { ok: false, error: 'Seuls les joueurs de la manche peuvent voter.' };
  }
  if (!game.players.some((p) => p.id === candidateId)) {
    return { ok: false, error: 'Candidat introuvable.' };
  }
  game.buttVote.votes[voterId] = candidateId;
  return { ok: true };
}

function finalizeButtVote(game, forcedWinnerIndex = null) {
  if (game.status !== 'voting' || !game.buttVote || game.buttVote.phase !== 'collecting') {
    return null;
  }

  // auto-cast random vote for anyone who let the timer run out
  for (const p of game.players) {
    if (!game.buttVote.votes[p.id]) {
      const others = game.players.filter((cand) => cand.id !== p.id);
      const pool = others.length > 0 ? others : game.players;
      game.buttVote.votes[p.id] = pool[Math.floor(Math.random() * pool.length)].id;
    }
  }

  const tally = {};
  for (const p of game.players) tally[p.id] = 0;
  for (const cid of Object.values(game.buttVote.votes)) {
    if (tally[cid] !== undefined) tally[cid]++;
  }

  const maxVotes = Math.max(...Object.values(tally), 0);
  const tied = game.players.filter((p) => tally[p.id] === maxVotes);
  const pickIdx =
    typeof forcedWinnerIndex === 'number'
      ? forcedWinnerIndex % tied.length
      : Math.floor(Math.random() * tied.length);
  const winner = tied[pickIdx];
  const wasTie = tied.length > 1;

  game.buttVote.phase = 'resolved';
  game.buttVote.result = {
    winnerId: winner.id,
    winnerName: winner.name,
    maxVotes,
    tally,
    wasTie,
    tiedIds: tied.map((p) => p.id),
    tiedNames: tied.map((p) => p.name),
  };

  return game.buttVote.result;
}

function startAfterButtVote(game) {
  if (game.status !== 'voting' || !game.buttVote || !game.buttVote.result) {
    return null;
  }
  const { winnerId, maxVotes, wasTie, tiedNames } = game.buttVote.result;
  const starterIdx = Math.max(0, game.players.findIndex((p) => p.id === winnerId));
  const winner = game.players[starterIdx];
  const soapCard = game.pendingExtraSoap;

  if (soapCard) winner.hand.push(soapCard);
  game.pendingExtraSoap = null;
  game.starterId = winner.id;
  game.turnIndex = starterIdx;
  game.status = 'playing';
  game.buttVote = null;

  if (wasTie) {
    pushLog(
      game,
      `Égalité au vote (${tiedNames.join(' / ')}) ! La Roulette du Maton tranche et désigne ${winner.name} « Plus belles fesses » : il prend la Savonnette et commence !`,
      'danger'
    );
  } else {
    pushLog(
      game,
      `${winner.name} est élu « Plus belles fesses du bloc » (${maxVotes} voix) : il reçoit la Savonnette bonus et commence !`,
      'warn'
    );
  }

  recordEvent(game, {
    type: 'butt_vote_done',
    tone: 'warn',
    callout: `${winner.name.toUpperCase()} COMMENCE !`,
    actorId: winner.id,
    actorName: winner.name,
    actorAvatar: winner.avatar,
    targetId: winner.id,
    targetName: winner.name,
    card: soapCard,
    headline: `${winner.name} commence avec la Savonnette !`,
    subtext: wasTie
      ? `Départagé par le Maton après égalité (${tiedNames.join(' vs ')}) !`
      : `Élu avec ${maxVotes} voix !`,
    transfers: soapCard ? [{ kind: 'draw', from: 'deck', to: winner.id, count: 1 }] : [],
  });

  return { winner, soapCard };
}

function canPlayCard(game, playerId, cardId) {
  if (game.status !== 'playing' || game.pending) return { ok: false, error: 'Action en attente.' };
  const current = game.players[game.turnIndex];
  if (!current || current.id !== playerId) return { ok: false, error: "Ce n'est pas ton tour." };

  if (game.chainedCardId && cardId !== game.chainedCardId) {
    return { ok: false, error: 'Tu dois jouer immédiatement la carte que tu viens de récupérer !' };
  }

  const card = current.hand.find((c) => c.id === cardId);
  if (!card) return { ok: false, error: 'Carte introuvable dans ta main.' };

  if (card.type === 'soap' && game.chainedCardId !== card.id) {
    const hasOtherOption = current.hand.some((c) => c.type !== 'soap');
    if (hasOtherOption) {
      return {
        ok: false,
        error: 'Interdit de lâcher une Savonnette tant qu’il te reste une autre carte jouable !',
      };
    }
  }

  return { ok: true, card, actor: current };
}

function eligibleDiscardCards(game, excludeCardId = null) {
  return game.discardPile.filter(
    (c) => c.id !== excludeCardId && c.type !== 'soap' && c.type !== 'sewage'
  );
}

function playCard(game, playerId, payload = {}) {
  const { cardId, targetId, chosenCardId, chosenCardIds, assignments, namedType } = payload;
  const check = canPlayCard(game, playerId, cardId);
  if (!check.ok) return check;

  const { card, actor } = check;
  const privateNotices = [];

  const otherActive = game.players.filter((p) => p.id !== actor.id && p.hand.length > 0);
  const safeTargets = game.players.filter((p) => p.id !== actor.id && p.hand.length === 0);
  const remainingHand = actor.hand.filter((c) => c.id !== card.id);
  const selfOrActive = game.players.filter((p) => p.id === actor.id || p.hand.length > 0);

  // normalize chosen card lists
  const pickedIds = Array.isArray(chosenCardIds)
    ? [...new Set(chosenCardIds)]
    : chosenCardId
    ? [chosenCardId]
    : [];

  // pre-validate inputs before mutating state
  if (card.type === 'lawyer' && safeTargets.length > 0) {
    if (!safeTargets.some((p) => p.id === targetId)) {
      return { ok: false, error: 'Choisis un joueur « En sécurité » à ramener en jeu.' };
    }
  }

  if (['shank', 'gun', 'shotgun', 'strip_search', 'robin_fingers', 'director'].includes(card.type)) {
    if (otherActive.length > 0 && !otherActive.some((p) => p.id === targetId)) {
      return { ok: false, error: 'Choisis un adversaire encore en lice.' };
    }
  }

  if (card.type === 'cop') {
    const copTargets = game.players.filter((p) =>
      p.id === actor.id ? remainingHand.length > 0 : p.hand.length > 0
    );
    if (copTargets.length > 0 && !copTargets.some((p) => p.id === targetId)) {
      return { ok: false, error: 'Choisis quel joueur passera son prochain tour.' };
    }
  }

  if ((card.type === 'magic_ball' || card.type === 'death_row_guy') && selfOrActive.length > 0) {
    if (!selfOrActive.some((p) => p.id === targetId)) {
      return { ok: false, error: 'Choisis un joueur cible.' };
    }
  }

  if (card.type === 'big_boss' && remainingHand.length > 0 && otherActive.length > 0) {
    if (!otherActive.some((p) => p.id === targetId)) {
      return { ok: false, error: 'Choisis avec quel adversaire échanger toute ta main.' };
    }
  }

  if (card.type === 'snitch' && remainingHand.length > 0 && otherActive.length > 0) {
    if (!otherActive.some((p) => p.id === targetId)) return { ok: false, error: 'Choisis un adversaire.' };
    if (pickedIds.length !== 1 || !remainingHand.some((c) => c.id === pickedIds[0])) {
      return { ok: false, error: 'Choisis 1 carte de ta main à donner.' };
    }
  }

  if (card.type === 'double_agent' && remainingHand.length > 0 && otherActive.length > 0) {
    if (!otherActive.some((p) => p.id === targetId)) return { ok: false, error: 'Choisis un adversaire.' };
    const maxGive = Math.min(2, remainingHand.length);
    if (pickedIds.length < 1 || pickedIds.length > maxGive || !pickedIds.every((id) => remainingHand.some((c) => c.id === id))) {
      return { ok: false, error: 'Choisis 1 ou 2 cartes de ta main à donner.' };
    }
  }

  if (card.type === 'close_protection' && remainingHand.length > 0 && otherActive.length > 0) {
    if (!Array.isArray(assignments) || assignments.length < 1 || assignments.length > Math.min(3, remainingHand.length)) {
      return { ok: false, error: 'Choisis entre 1 et 3 cartes à répartir.' };
    }
    const seen = new Set();
    for (const a of assignments) {
      if (!a || seen.has(a.cardId) || !remainingHand.some((c) => c.id === a.cardId)) {
        return { ok: false, error: 'Sélection de cartes invalide.' };
      }
      if (!otherActive.some((p) => p.id === a.targetId)) {
        return { ok: false, error: 'Cible invalide pour la répartition.' };
      }
      seen.add(a.cardId);
    }
  }

  if (card.type === 'smokes' && remainingHand.length > 0 && otherActive.length > 0) {
    if (!otherActive.some((p) => p.id === targetId)) return { ok: false, error: 'Choisis un adversaire.' };
    if (pickedIds.length !== 1 || !remainingHand.some((c) => c.id === pickedIds[0])) {
      return { ok: false, error: 'Choisis 1 carte de ta main à échanger.' };
    }
  }

  if (card.type === 'drugs' && remainingHand.length > 0 && otherActive.length > 0) {
    const target = otherActive.find((p) => p.id === targetId);
    if (!target) return { ok: false, error: 'Choisis un adversaire.' };
    const maxSwap = Math.min(3, remainingHand.length, target.hand.length);
    if (pickedIds.length < 1 || pickedIds.length > maxSwap || !pickedIds.every((id) => remainingHand.some((c) => c.id === id))) {
      return { ok: false, error: `Choisis de 1 à ${maxSwap} carte(s) à échanger.` };
    }
  }

  if (card.type === 'last_meal' && otherActive.length > 0) {
    if (!namedType || !CARD_TYPES[namedType]) {
      return { ok: false, error: 'Choisis le nom de la carte à réclamer !' };
    }
  }

  // remove card from actor's hand & place on discard pile, then snapshot for potential "Au trou" cancel
  actor.hand = remainingHand;
  game.discardPile.push(card);
  if (game.chainedCardId === card.id) game.chainedCardId = null;

  // only save undo snapshot if this isn't already "Au trou" itself
  if (card.type !== 'solitary') {
    game.undoSnapshot = takeUndoSnapshot(game, actor, card);
  } else {
    game.undoSnapshot = null;
  }

  const playTransfer = { kind: 'play', from: actor.id, to: 'discard', count: 1, card };

  // Savonnette = immediate defeat (can still be cancelled if someone reacts with Au trou!)
  if (card.type === 'soap') {
    game.status = 'finished';
    game.loserId = actor.id;
    game.loseReason = 'dropped_soap';
    game.droppedSoapCard = card;
    recordEvent(game, {
      type: 'soap',
      tone: 'danger',
      actorId: actor.id,
      actorName: actor.name,
      actorAvatar: actor.avatar,
      card,
      headline: `${actor.name} a lâché « ${card.name} » !`,
      subtext: 'Plus aucune autre carte jouable — défaite immédiate !',
      transfers: [playTransfer],
    });
    pushLog(game, `🧼💥 CATASTROPHE ! ${actor.name} a lâché la Savonnette et PERD la partie !`, 'danger');
    return { ok: true, privateNotices };
  }

  switch (card.type) {
    case 'easy_prey':
    case 'jackhammer': {
      const drawAmount = card.type === 'jackhammer' ? 3 : 1;
      const drawn = drawFromDeck(game, actor, drawAmount);
      const transfers = [playTransfer];
      if (drawn.length > 0) {
        transfers.push({ kind: 'draw', from: 'deck', to: actor.id, count: drawn.length });
        privateNotices.push({
          playerId: actor.id,
          kind: 'drawn',
          text: `Tu as pioché ${drawn.length} carte(s) avec « ${card.name} » !`,
          cards: drawn,
        });
        pushLog(game, `${actor.name} joue « ${card.name} » et pioche ${drawn.length} carte(s) !`, 'warn');
      } else {
        pushLog(game, `${actor.name} joue « ${card.name} », mais la pioche est vide !`);
      }
      recordEvent(game, {
        type: 'draw',
        tone: 'attack',
        callout: drawn.length > 0 ? `+${drawn.length} CARTE${drawn.length > 1 ? 'S' : ''}` : 'PIOCHE VIDE',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: actor.id,
        targetName: actor.name,
        card,
        headline: `${actor.name} joue « ${card.name} » et pioche ${drawn.length || 0} carte(s) !`,
        subtext:
          drawn.length > 0
            ? `${actor.name} récupère ${drawn.length} carte${drawn.length > 1 ? 's' : ''} de la pioche.`
            : 'La pioche est vide — effet ignoré.',
        transfers,
      });
      break;
    }

    case 'chain_gang': {
      if (game.deck.length === 0) {
        pushLog(game, `${actor.name} joue « Chain Gang », mais la pioche est vide (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Chain Gang »`,
          subtext: 'La pioche est vide — aucune carte piochée.',
          transfers: [playTransfer],
        });
        break;
      }

      if (game.deck.length === 1 || otherActive.length === 0) {
        const drawn = drawFromDeck(game, actor, 2);
        privateNotices.push({
          playerId: actor.id,
          kind: 'drawn',
          text: `Chain Gang : tu récupères ${drawn.length} carte(s) !`,
          cards: drawn,
        });
        pushLog(game, `${actor.name} joue « Chain Gang » et garde la seule carte restante de la pioche !`, 'warn');
        recordEvent(game, {
          type: 'draw',
          tone: 'exchange',
          callout: `+${drawn.length}`,
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Chain Gang » !`,
          subtext:
            otherActive.length === 0
              ? 'Aucun autre joueur en lice à qui donner la seconde carte.'
              : 'Il ne restait qu’une seule carte dans la pioche : il la garde.',
          transfers: [playTransfer, { kind: 'draw', from: 'deck', to: actor.id, count: drawn.length }],
        });
        break;
      }

      const drawnCards = [game.deck.pop(), game.deck.pop()];
      game.pending = {
        type: 'chain_gang',
        actorId: actor.id,
        card,
        drawnCards,
      };
      recordEvent(game, {
        type: 'chain_gang_start',
        tone: 'exchange',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} pioche 2 cartes avec « Chain Gang »…`,
        subtext: 'Il les regarde, en garde une et choisit à qui refiler l’autre !',
        transfers: [playTransfer, { kind: 'draw', from: 'deck', to: actor.id, count: 2 }],
      });
      pushLog(game, `${actor.name} pioche 2 cartes avec « Chain Gang » et choisit laquelle garder et à qui donner l’autre…`, 'warn');
      return { ok: true, privateNotices };
    }

    case 'sanitary_inspection': {
      const soapIdx = game.deck.findIndex((c) => c.type === 'soap');
      if (soapIdx === -1) {
        if (game.deck.length > 0) game.deck = shuffle(game.deck);
        pushLog(game, `${actor.name} joue « Inspection sanitaire », mais il n'y a plus aucune Savonnette dans la pioche !`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          callout: '0 SAVON EN PIOCHE',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Inspection sanitaire » !`,
          subtext: 'Aucune carte Savonnette ne se trouvait dans la pioche.',
          transfers: [playTransfer],
        });
        break;
      }

      const [foundSoap] = game.deck.splice(soapIdx, 1);
      game.deck = shuffle(game.deck);
      actor.hand.push(foundSoap);
      actor.isSafe = false;

      privateNotices.push({
        playerId: actor.id,
        kind: 'drawn',
        text: `Inspection sanitaire : tu ajoutes « ${foundSoap.name} » à ta main !`,
        cards: [foundSoap],
      });
      pushLog(
        game,
        `Inspection sanitaire ! ${actor.name} révèle « ${foundSoap.name} » dans la pioche, l'ajoute à sa main et mélange le paquet !`,
        'danger'
      );
      recordEvent(game, {
        type: 'draw',
        tone: 'danger',
        callout: 'SAVON TROUVÉ !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: actor.id,
        targetName: actor.name,
        card,
        headline: `${actor.name} récupère « ${foundSoap.name} » avec « Inspection sanitaire » !`,
        subtext: 'La carte Savonnette est révélée, ajoutée à sa main, puis la pioche est mélangée.',
        transfers: [playTransfer, { kind: 'draw', from: 'deck', to: actor.id, count: 1 }],
      });
      break;
    }

    case 'oops': {
      const soapsInHand = actor.hand.filter((c) => c.type === 'soap');
      if (soapsInHand.length === 0) {
        pushLog(game, `${actor.name} joue « Oups ! » sans Savonnette en main.`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Oups ! »`,
          subtext: 'Aucune carte Savonnette en main à défausser.',
          transfers: [playTransfer],
        });
        break;
      }

      const discardedSoap = soapsInHand.find((c) => c.id === chosenCardId) || soapsInHand[0];
      actor.hand = actor.hand.filter((c) => c.id !== discardedSoap.id);
      game.discardPile.push(discardedSoap);

      pushLog(
        game,
        `OUPS ! ${actor.name} se débarrasse de « ${discardedSoap.name} » dans la fosse sans perdre !`,
        'safe'
      );
      recordEvent(game, {
        type: 'oops_discard',
        tone: 'safe',
        callout: 'SAVON DÉFAUSSÉ !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} défausse « ${discardedSoap.name} » grâce à « Oups ! » !`,
        subtext: 'La Savonnette part directement dans la fosse sans faire perdre la partie !',
        transfers: [
          playTransfer,
          { kind: 'play', from: actor.id, to: 'discard', count: 1, card: discardedSoap },
        ],
      });
      break;
    }

    case 'magic_ball': {
      const target = selfOrActive.find((p) => p.id === targetId) || actor;
      const oldCount = target.hand.length;
      if (oldCount > 0) {
        game.deck.push(...target.hand);
        target.hand = [];
      }
      game.deck = shuffle(game.deck);
      const drawn = drawFromDeck(game, target, 5);
      const transfers = [playTransfer];
      if (oldCount > 0) transfers.push({ kind: 'to_deck', from: target.id, to: 'deck', count: 1 });
      if (drawn.length > 0) transfers.push({ kind: 'draw', from: 'deck', to: target.id, count: drawn.length });

      if (drawn.length > 0) {
        privateNotices.push({
          playerId: target.id,
          kind: 'drawn',
          text: `Boule magique : ta main a été mélangée dans la pioche et tu pioches ${drawn.length} carte(s) !`,
          cards: drawn,
        });
      }
      const selfHit = target.id === actor.id;
      pushLog(
        game,
        `Boule magique ! ${selfHit ? actor.name : `${target.name} (ciblé par ${actor.name})`} mélange sa main (${oldCount}) dans la pioche et repioche ${drawn.length} carte(s) !`,
        'warn'
      );
      recordEvent(game, {
        type: 'draw',
        tone: 'chaos',
        callout: `NOUVELLE MAIN (${drawn.length})`,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} joue « Boule magique » sur ${selfHit ? 'lui-même' : target.name} !`,
        subtext: `${target.name} remélange ${oldCount} carte(s) dans la pioche puis en pioche ${drawn.length}.`,
        transfers,
      });
      break;
    }

    case 'death_row_guy': {
      const target = selfOrActive.find((p) => p.id === targetId) || actor;
      const transfers = [playTransfer];
      const receivedSoaps = [];
      const givers = [];

      for (const p of game.players) {
        if (p.id === target.id || p.hand.length === 0) continue;
        const soaps = p.hand.filter((c) => c.type === 'soap');
        if (soaps.length > 0) {
          p.hand = p.hand.filter((c) => c.type !== 'soap');
          target.hand.push(...soaps);
          receivedSoaps.push(...soaps);
          givers.push(`${p.name} (${soaps.length})`);
          transfers.push({ kind: 'give', from: p.id, to: target.id, count: soaps.length });
        }
      }
      target.isSafe = target.hand.length === 0;

      if (receivedSoaps.length > 0) {
        privateNotices.push({
          playerId: target.id,
          kind: 'received',
          text: `Condamné à mort (vivant) : tu récupères ${receivedSoaps.length} Savonnette(s) !`,
          cards: receivedSoaps,
        });
        pushLog(
          game,
          `Condamné à mort ! Tout le monde refile ses Savonnettes (${receivedSoaps.length}) à ${target.name} !`,
          'danger'
        );
      } else {
        pushLog(
          game,
          `${actor.name} joue « Condamné à mort (vivant) » sur ${target.name}, mais personne d'autre n'avait de Savonnette !`
        );
      }

      recordEvent(game, {
        type: 'give',
        tone: 'danger',
        callout: receivedSoaps.length > 0 ? `+${receivedSoaps.length} SAVON(S) !` : '0 SAVON !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} désigne ${target.name} avec « Condamné à mort (vivant) » !`,
        subtext:
          receivedSoaps.length > 0
            ? `${target.name} reçoit toutes les Savonnettes des autres joueurs : ${givers.join(', ')} !`
            : 'Aucun autre joueur ne détenait de carte Savonnette.',
        transfers,
      });
      break;
    }

    case 'shank':
    case 'gun':
    case 'shotgun': {
      const drawAmount = card.type === 'shotgun' ? 3 : card.type === 'gun' ? 2 : 1;
      if (otherActive.length === 0) {
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « ${card.name} » sans cible`,
          subtext: 'Effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const drawn = drawFromDeck(game, target, drawAmount);
      const transfers = [playTransfer];
      if (drawn.length > 0) {
        transfers.push({ kind: 'draw', from: 'deck', to: target.id, count: drawn.length });
        privateNotices.push({
          playerId: target.id,
          kind: 'drawn',
          text: `💥 ${actor.name} te fait piocher ${drawn.length} carte(s) avec « ${card.name} » !`,
          cards: drawn,
        });
        pushLog(game, `💥 ${actor.name} attaque ${target.name} avec « ${card.name} » : +${drawn.length} carte(s) !`, 'attack');
      } else {
        pushLog(game, `💥 ${actor.name} joue « ${card.name} » sur ${target.name}, mais la pioche est vide !`);
      }
      recordEvent(game, {
        type: 'draw',
        tone: 'attack',
        callout: drawn.length > 0 ? `+${drawn.length}` : 'PIOCHE VIDE',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} fait piocher ${drawn.length || 0} carte(s) à ${target.name} grâce à « ${card.name} » !`,
        subtext:
          drawn.length > 0
            ? `${target.name} récupère ${drawn.length} carte${drawn.length > 1 ? 's' : ''} de la pioche.`
            : 'La pioche est vide — aucune carte piochée.',
        transfers,
      });
      break;
    }

    case 'snitch':
    case 'double_agent': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🐀 ${actor.name} pose « ${card.name} » sans autre carte à donner (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « ${card.name} » les mains vides`,
          subtext: 'Aucune autre carte en main à donner — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const givenCards = [];
      for (const gid of pickedIds) {
        const idx = actor.hand.findIndex((c) => c.id === gid);
        if (idx !== -1) {
          givenCards.push(actor.hand.splice(idx, 1)[0]);
        }
      }
      target.hand.push(...givenCards);

      pushLog(
        game,
        `🐀 ${actor.name} donne ${givenCards.length} carte(s) à ${target.name} grâce à « ${card.name} » !`,
        'warn'
      );
      privateNotices.push({
        playerId: target.id,
        kind: 'received',
        text: `🐀 ${actor.name} t'a donné ${givenCards.length} carte(s) grâce à « ${card.name} » !`,
        cards: givenCards,
      });
      recordEvent(game, {
        type: 'give',
        tone: 'exchange',
        callout: `DON ×${givenCards.length}`,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} donne ${givenCards.length} carte(s) à ${target.name} grâce à « ${card.name} » !`,
        subtext: `${target.name} reçoit ${givenCards.length} carte${givenCards.length > 1 ? 's' : ''} de la main de ${actor.name}.`,
        transfers: [playTransfer, { kind: 'give', from: actor.id, to: target.id, count: givenCards.length }],
      });
      break;
    }

    case 'close_protection': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🕶️ ${actor.name} pose « Protection rapprochée » les mains vides (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Protection rapprochée »`,
          subtext: 'Plus de cartes à distribuer — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }

      const byTarget = {};
      const transfers = [playTransfer];
      let totalGiven = 0;

      for (const a of assignments) {
        const idx = actor.hand.findIndex((c) => c.id === a.cardId);
        const target = otherActive.find((p) => p.id === a.targetId);
        if (idx === -1 || !target) continue;
        const [gift] = actor.hand.splice(idx, 1);
        target.hand.push(gift);
        totalGiven++;
        if (!byTarget[target.id]) byTarget[target.id] = { target, cards: [] };
        byTarget[target.id].cards.push(gift);
      }

      const summaryParts = [];
      for (const entry of Object.values(byTarget)) {
        transfers.push({ kind: 'give', from: actor.id, to: entry.target.id, count: entry.cards.length });
        summaryParts.push(`${entry.target.name} (+${entry.cards.length})`);
        privateNotices.push({
          playerId: entry.target.id,
          kind: 'received',
          text: `🕶️ ${actor.name} t'a refilé ${entry.cards.length} carte(s) avec « Protection rapprochée » !`,
          cards: entry.cards,
        });
      }

      pushLog(
        game,
        `🕶️ ${actor.name} distribue ${totalGiven} carte(s) avec « Protection rapprochée » : ${summaryParts.join(', ')} !`,
        'warn'
      );
      recordEvent(game, {
        type: 'give',
        tone: 'exchange',
        callout: `DISTRIBUTION ×${totalGiven}`,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} distribue ${totalGiven} carte(s) grâce à « Protection rapprochée » !`,
        subtext: `Répartition : ${summaryParts.join(' • ')}`,
        transfers,
      });
      break;
    }

    case 'smokes':
    case 'drugs': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🚬 ${actor.name} pose « ${card.name} » sans carte à échanger (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « ${card.name} » sans échange`,
          subtext: 'Aucune autre carte en main — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }

      const target = otherActive.find((p) => p.id === targetId);
      const given = [];
      for (const gid of pickedIds) {
        const idx = actor.hand.findIndex((c) => c.id === gid);
        if (idx !== -1) given.push(actor.hand.splice(idx, 1)[0]);
      }

      const taken = [];
      const swapCount = Math.min(given.length, target.hand.length);
      for (let i = 0; i < swapCount; i++) {
        const rIdx = Math.floor(Math.random() * target.hand.length);
        taken.push(target.hand.splice(rIdx, 1)[0]);
      }

      target.hand.push(...given);
      actor.hand.push(...taken);

      pushLog(
        game,
        `🚬 ${actor.name} échange ${swapCount} carte(s) avec ${target.name} grâce à « ${card.name} » !`,
        'warn'
      );
      privateNotices.push({
        playerId: actor.id,
        kind: 'received',
        text: `🚬 Échange « ${card.name} » avec ${target.name} : tu as reçu ${taken.length} carte(s) !`,
        cards: taken,
      });
      privateNotices.push({
        playerId: target.id,
        kind: 'received',
        text: `🚬 ${actor.name} a échangé ${given.length} carte(s) avec toi grâce à « ${card.name} » !`,
        cards: given,
      });
      recordEvent(game, {
        type: 'swap_one',
        tone: 'exchange',
        callout: `ÉCHANGE ⇄ ${swapCount}`,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} échange ${swapCount} carte(s) avec ${target.name} grâce à « ${card.name} » !`,
        subtext: `${swapCount} carte(s) choisie(s) contre ${swapCount} carte(s) prise(s) au hasard.`,
        transfers: [
          playTransfer,
          { kind: 'give', from: actor.id, to: target.id, count: given.length },
          { kind: 'give', from: target.id, to: actor.id, count: taken.length },
        ],
      });
      break;
    }

    case 'big_boss': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🎩 ${actor.name} pose « Big Boss » les mains vides (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Big Boss » les mains vides`,
          subtext: 'Effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const nActor = actor.hand.length;
      const nTarget = target.hand.length;
      const tmp = actor.hand;
      actor.hand = target.hand;
      target.hand = tmp;

      pushLog(
        game,
        `🎩 BIG BOSS ! ${actor.name} échange toute sa main (${nActor}) avec celle de ${target.name} (${nTarget}) !`,
        'danger'
      );
      privateNotices.push({
        playerId: actor.id,
        kind: 'received',
        text: `🎩 Big Boss : tu récupères toute la main de ${target.name} (${actor.hand.length} carte(s)) !`,
        cards: actor.hand,
      });
      privateNotices.push({
        playerId: target.id,
        kind: 'received',
        text: `🎩 Big Boss : ${actor.name} te refile toute sa main (${target.hand.length} carte(s)) !`,
        cards: target.hand,
      });
      recordEvent(game, {
        type: 'swap_hands',
        tone: 'danger',
        callout: 'MAINS ÉCHANGÉES !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} échange TOUTE sa main avec ${target.name} grâce à « Big Boss » !`,
        subtext: `${actor.name} donne ${nActor} carte(s) et prend les ${nTarget} carte(s) de ${target.name} !`,
        transfers: [
          playTransfer,
          { kind: 'give', from: actor.id, to: target.id, count: Math.min(nActor, 4) },
          { kind: 'give', from: target.id, to: actor.id, count: Math.min(nTarget, 4) },
        ],
      });
      break;
    }

    case 'cop': {
      const copTargets = game.players.filter((p) => p.hand.length > 0);
      const target = copTargets.find((p) => p.id === targetId);
      if (!target) {
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Flic »`,
          subtext: 'Plus aucune cible à bloquer.',
          transfers: [playTransfer],
        });
        break;
      }
      target.skipped = true;
      const selfTarget = target.id === actor.id;
      pushLog(
        game,
        `👮 ${actor.name} utilise « Flic » sur ${selfTarget ? 'lui-même' : target.name} : prochain tour sauté !`,
        'warn'
      );
      recordEvent(game, {
        type: 'skip',
        tone: 'tactic',
        callout: '🚫 TOUR PASSÉ',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: selfTarget
          ? `${actor.name} utilise « Flic » pour sauter son propre prochain tour !`
          : `${actor.name} bloque ${target.name} grâce à « Flic » !`,
        subtext: `${target.name} passera son prochain tour sans jouer de carte.`,
        transfers: [playTransfer],
      });
      break;
    }

    case 'lawyer': {
      if (safeTargets.length === 0) {
        pushLog(game, `⚖️ ${actor.name} joue « Avocat », mais personne n'est en sécurité (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Avocat » dans le vide`,
          subtext: 'Personne n’était en sécurité — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = safeTargets.find((p) => p.id === targetId);
      const drawn = drawFromDeck(game, target, 5);
      const transfers = [playTransfer];
      if (drawn.length > 0) {
        transfers.push({ kind: 'draw', from: 'deck', to: target.id, count: drawn.length });
        pushLog(
          game,
          `⚖️ COUP DE THÉÂTRE ! ${actor.name} joue « Avocat » contre ${target.name} : retour en jeu avec ${drawn.length} carte(s) !`,
          'danger'
        );
        privateNotices.push({
          playerId: target.id,
          kind: 'drawn',
          text: `⚖️ L'Avocat de ${actor.name} te ramène dans la partie avec ${drawn.length} carte(s) !`,
          cards: drawn,
        });
      }
      recordEvent(game, {
        type: 'lawyer',
        tone: 'danger',
        callout: drawn.length > 0 ? `⚖️ +${drawn.length}` : 'PIOCHE VIDE',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} ramène ${target.name} dans la douche grâce à « Avocat » !`,
        subtext:
          drawn.length > 0
            ? `${target.name} n'est plus en sécurité et pioche ${drawn.length} cartes !`
            : `La pioche est vide : ${target.name} reste en sécurité !`,
        transfers,
      });
      break;
    }

    case 'not_a_soap': {
      const soapsInHand = actor.hand.filter((c) => c.type === 'soap');
      if (soapsInHand.length === 0) {
        pushLog(game, `🎩 ${actor.name} joue « Ceci n'est pas une savonnette » sans Savonnette en main (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Ceci n'est pas une savonnette »`,
          subtext: 'Aucune Savonnette en main à piéger — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const chosenSoap = soapsInHand.find((c) => c.id === chosenCardId) || soapsInHand[0];
      actor.hand = actor.hand.filter((c) => c.id !== chosenSoap.id);
      // push puts it at the top of the draw pile (pop() draws from the top!)
      game.deck.push(chosenSoap);

      pushLog(
        game,
        `🎩 PIÈGE ! ${actor.name} pose « Ceci n'est pas une savonnette » et place 1 Savonnette tout en haut de la pioche !`,
        'danger'
      );
      recordEvent(game, {
        type: 'trap_deck',
        tone: 'danger',
        callout: '🧼 PIOCHE PIÉGÉE !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} piège le sommet de la pioche avec « Ceci n'est pas une savonnette » !`,
        subtext: '1 carte Savonnette vient d’être posée face cachée tout en haut de la pioche !',
        transfers: [playTransfer, { kind: 'to_deck', from: actor.id, to: 'deck', count: 1 }],
      });
      break;
    }

    case 'judge': {
      if (game.deck.length === 0) {
        pushLog(game, `👨‍⚖️ ${actor.name} joue « Juge », mais la pioche est vide (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Juge »`,
          subtext: 'La pioche est vide — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      game.pending = {
        type: 'judge',
        actorId: actor.id,
        card,
        previewDeck: shuffle(game.deck),
      };
      recordEvent(game, {
        type: 'judge_start',
        tone: 'special',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} fouille la pioche avec « Juge »…`,
        subtext: 'Il choisit 1 carte de la pioche pour la jouer immédiatement !',
        transfers: [playTransfer],
      });
      pushLog(game, `👨‍⚖️ ${actor.name} consulte la pioche avec « Juge »…`, 'warn');
      return { ok: true, privateNotices };
    }

    case 'sewage': {
      const options = eligibleDiscardCards(game, card.id);
      if (options.length === 0) {
        pushLog(game, `🚽 ${actor.name} joue « Remontée d'égouts », mais aucune carte récupérable dans la défausse.`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'chaos',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Remontée d'égouts »`,
          subtext: 'Aucune carte d’action récupérable dans la défausse — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      game.pending = {
        type: 'sewage_pick',
        actorId: actor.id,
        card,
      };
      recordEvent(game, {
        type: 'sewage_start',
        tone: 'chaos',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} fouille la défausse avec « Remontée d'égouts »…`,
        subtext: 'Il choisit 1 carte de la défausse pour la rejouer immédiatement !',
        transfers: [playTransfer],
      });
      pushLog(game, `🚽 ${actor.name} fouille la défausse avec « Remontée d'égouts »…`, 'warn');
      return { ok: true, privateNotices };
    }

    case 'director': {
      if (game.deck.length === 0 || otherActive.length === 0) {
        pushLog(game, `🎖️ ${actor.name} joue « Le Directeur », mais la pioche est vide (effet ignoré).`);
        recordEvent(game, {
          type: 'ignored',
          tone: 'special',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} joue « Le Directeur »`,
          subtext: 'La pioche est vide — effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      game.pending = {
        type: 'director',
        actorId: actor.id,
        targetId: target.id,
        card,
        previewDeck: shuffle(game.deck),
      };
      recordEvent(game, {
        type: 'director_start',
        tone: 'special',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} fouille la pioche avec « Le Directeur » pour ${target.name}…`,
        subtext: `Il choisit quelle carte de la pioche donner à ${target.name} !`,
        transfers: [playTransfer],
      });
      pushLog(game, `🎖️ ${actor.name} choisit dans la pioche une carte à offrir à ${target.name}…`, 'warn');
      return { ok: true, privateNotices };
    }

    case 'strip_search': {
      if (otherActive.length === 0) {
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Fouille au corps » sans cible`,
          subtext: 'Effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const rIdx = Math.floor(Math.random() * target.hand.length);
      const [stolen] = target.hand.splice(rIdx, 1);
      actor.hand.push(stolen);

      pushLog(game, `🧤 ${actor.name} vole 1 carte au hasard chez ${target.name} avec « Fouille au corps » !`, 'warn');
      privateNotices.push({
        playerId: actor.id,
        kind: 'received',
        text: `🧤 Tu as volé « ${stolen.name} » dans la main de ${target.name} !`,
        cards: [stolen],
      });
      privateNotices.push({
        playerId: target.id,
        kind: 'info',
        text: `🧤 ${actor.name} t'a volé « ${stolen.name} » avec Fouille au corps !`,
        cards: [],
      });
      recordEvent(game, {
        type: 'steal',
        tone: 'exchange',
        callout: 'VOL AU HASARD !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} vole 1 carte au hasard à ${target.name} grâce à « Fouille au corps » !`,
        subtext: `${target.name} perd 1 carte, ${actor.name} la récupère en main.`,
        transfers: [playTransfer, { kind: 'give', from: target.id, to: actor.id, count: 1 }],
      });
      break;
    }

    case 'robin_fingers': {
      if (otherActive.length === 0) {
        recordEvent(game, {
          type: 'ignored',
          tone: 'tactic',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Robin des Doigts » sans cible`,
          subtext: 'Effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      game.pending = {
        type: 'robin',
        actorId: actor.id,
        targetId: target.id,
        card,
      };
      recordEvent(game, {
        type: 'robin_start',
        tone: 'exchange',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        targetId: target.id,
        targetName: target.name,
        card,
        headline: `${actor.name} inspecte la main de ${target.name} avec « Robin des Doigts »…`,
        subtext: 'Il va lui voler la carte exacte de son choix !',
        transfers: [playTransfer],
      });
      pushLog(game, `🏹 ${actor.name} regarde la main de ${target.name} avec « Robin des Doigts »…`, 'warn');
      return { ok: true, privateNotices };
    }

    case 'last_meal': {
      if (otherActive.length === 0) {
        recordEvent(game, {
          type: 'ignored',
          tone: 'chaos',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} pose « Le Dernier Repas » sans cible`,
          subtext: 'Effet ignoré.',
          transfers: [playTransfer],
        });
        break;
      }
      const requestedMeta = CARD_TYPES[namedType];
      const collected = [];
      const transfers = [playTransfer];
      const givers = [];

      for (const opp of otherActive) {
        const idx = opp.hand.findIndex((c) => c.type === namedType);
        if (idx !== -1) {
          const [taken] = opp.hand.splice(idx, 1);
          actor.hand.push(taken);
          collected.push(taken);
          givers.push(opp.name);
          transfers.push({ kind: 'give', from: opp.id, to: actor.id, count: 1 });
        }
      }

      if (collected.length > 0) {
        privateNotices.push({
          playerId: actor.id,
          kind: 'received',
          text: `🍖 Dernier Repas : tu récupères ${collected.length} carte(s) « ${requestedMeta.name} » !`,
          cards: collected,
        });
        pushLog(
          game,
          `🍖 ${actor.name} réclame « ${requestedMeta.name} » avec Le Dernier Repas : ${givers.join(', ')} lui en donne(nt) 1 !`,
          'warn'
        );
      } else {
        pushLog(
          game,
          `🍖 ${actor.name} réclame « ${requestedMeta.name} » avec Le Dernier Repas, mais personne n'en possède !`
        );
      }

      recordEvent(game, {
        type: 'last_meal',
        tone: 'chaos',
        callout: `« ${requestedMeta.name.toUpperCase()} »`,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} réclame « ${requestedMeta.name} » grâce au « Dernier Repas » !`,
        subtext:
          collected.length > 0
            ? `${givers.join(', ')} lui donne(nt) un exemplaire (${collected.length} récupérée(s)) !`
            : `Aucun adversaire n'avait « ${requestedMeta.name} » en main !`,
        transfers,
      });
      break;
    }

    case 'swiss_shank': {
      // everyone not already Safe before this turn draws 1 card (including actor!)
      const targets = game.players.filter((p) => !p.isSafe);
      const transfers = [playTransfer];
      let drawnTotal = 0;

      for (const p of targets) {
        const d = drawFromDeck(game, p, 1);
        if (d.length > 0) {
          drawnTotal++;
          transfers.push({ kind: 'draw', from: 'deck', to: p.id, count: 1 });
          privateNotices.push({
            playerId: p.id,
            kind: 'drawn',
            text: `🇨🇭 Surin Suisse de ${actor.name} : tout le monde pioche 1 carte !`,
            cards: d,
          });
        }
      }

      pushLog(
        game,
        `🇨🇭 ${actor.name} sort « Le Surin Suisse » : ${
          drawnTotal > 0 ? `${drawnTotal} joueur(s) en lice piochent 1 carte !` : 'la pioche est vide !'
        }`,
        'danger'
      );
      recordEvent(game, {
        type: 'swiss_shank',
        tone: 'chaos',
        callout: 'TOUS +1 !',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} sort « Le Surin Suisse » !`,
        subtext:
          drawnTotal > 0
            ? `Tous les joueurs encore en lice (${drawnTotal}) piochent 1 carte !`
            : 'La pioche est vide — personne ne pioche.',
        transfers,
      });
      break;
    }

    case 'electric_chair': {
      const inPlay = game.players.filter((p) => !p.isSafe);
      const holders = inPlay.filter(
        (p) =>
          p.hand.some((c) => c.type === 'soap') &&
          inPlay.some((other) => other.id !== p.id)
      );

      if (holders.length === 0) {
        pushLog(game, `⚡ ${actor.name} active « La Chaise électrique », mais personne n'avait de Savonnette à refiler !`);
        recordEvent(game, {
          type: 'electric_chair_empty',
          tone: 'chaos',
          callout: '⚡ 0 SAVON !',
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          card,
          headline: `${actor.name} active « La Chaise électrique » !`,
          subtext: 'Aucun joueur en lice n’avait de Savonnette à transférer !',
          transfers: [playTransfer],
        });
        break;
      }

      const soapIdsByHolder = {};
      for (const h of holders) {
        soapIdsByHolder[h.id] = h.hand.filter((c) => c.type === 'soap').map((c) => c.id);
      }

      game.pending = {
        type: 'electric_chair',
        actorId: actor.id,
        card,
        holderIds: holders.map((h) => h.id),
        soapIdsByHolder,
        choices: {},
      };
      recordEvent(game, {
        type: 'electric_chair_start',
        tone: 'chaos',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `⚡ CHAISE ÉLECTRIQUE activée par ${actor.name} !`,
        subtext: 'Tous les porteurs de Savonnettes choisissent à qui tout refiler !',
        transfers: [playTransfer],
      });
      pushLog(game, `⚡ CHAISE ÉLECTRIQUE ! Chaque porteur de Savonnette choisit sa victime…`, 'danger');
      return { ok: true, privateNotices };
    }

    case 'solitary': {
      pushLog(game, `🚪 ${actor.name} se défausse de « Au trou » à son tour (aucun effet).`);
      recordEvent(game, {
        type: 'solitary_pass',
        tone: 'tactic',
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        card,
        headline: `${actor.name} pose « Au trou » à son tour`,
        subtext: 'Jouée pendant son propre tour, elle n’a pas d’effet et permet de s’alléger.',
        transfers: [playTransfer],
      });
      break;
    }
  }

  finishTurn(game);
  return { ok: true, privateNotices };
}

// resolve Robin des Doigts (steal 1 chosen card from target's hand)
function resolveRobin(game, playerId, takeCardId) {
  if (!game.pending || game.pending.type !== 'robin' || game.pending.actorId !== playerId) {
    return { ok: false, error: 'Action Robin des Doigts invalide.' };
  }
  const actor = game.players.find((p) => p.id === game.pending.actorId);
  const target = game.players.find((p) => p.id === game.pending.targetId);
  const card = game.pending.card;

  const idx = target ? target.hand.findIndex((c) => c.id === takeCardId) : -1;
  if (idx === -1) return { ok: false, error: 'Choisis une carte dans sa main.' };

  const [stolen] = target.hand.splice(idx, 1);
  actor.hand.push(stolen);

  const privateNotices = [
    {
      playerId: actor.id,
      kind: 'received',
      text: `🏹 Robin des Doigts : tu as volé « ${stolen.name} » chez ${target.name} !`,
      cards: [stolen],
    },
    {
      playerId: target.id,
      kind: 'info',
      text: `🏹 ${actor.name} t'a volé « ${stolen.name} » grâce à Robin des Doigts !`,
      cards: [],
    },
  ];

  pushLog(game, `🏹 ${actor.name} vole 1 carte choisie dans la main de ${target.name} !`, 'warn');
  recordEvent(game, {
    type: 'robin_done',
    tone: 'exchange',
    callout: '🏹 VOL CIBLÉ !',
    actorId: actor.id,
    actorName: actor.name,
    actorAvatar: actor.avatar,
    targetId: target.id,
    targetName: target.name,
    card,
    headline: `${actor.name} a volé 1 carte choisie chez ${target.name} grâce à « Robin des Doigts » !`,
    subtext: `${actor.name} a inspecté son jeu et s'est servi.`,
    transfers: [{ kind: 'give', from: target.id, to: actor.id, count: 1 }],
  });

  finishTurn(game);
  return { ok: true, privateNotices };
}

// resolve Juge (pick from deck -> shuffle -> play immediately), Remontée d'égouts (pick from discard -> play immediately), Directeur, or Chain Gang
function resolvePilePick(game, playerId, chosenCardId, targetId = null) {
  if (!game.pending || !['judge', 'sewage_pick', 'director', 'chain_gang'].includes(game.pending.type)) {
    return { ok: false, error: 'Aucune sélection en cours.' };
  }
  if (game.pending.actorId !== playerId) {
    return { ok: false, error: "Ce n'est pas à toi de choisir." };
  }

  const actor = game.players.find((p) => p.id === playerId);
  const pType = game.pending.type;
  const sourceCard = game.pending.card;

  if (pType === 'chain_gang') {
    const drawn = game.pending.drawnCards || [];
    const keepIdx = drawn.findIndex((c) => c.id === chosenCardId);
    if (keepIdx === -1) return { ok: false, error: 'Choisis laquelle des 2 cartes piochées tu gardes.' };

    const keepCard = drawn[keepIdx];
    const giveCard = drawn[1 - keepIdx];
    const otherActive = game.players.filter((p) => p.id !== actor.id && !p.isSafe);
    const resolvedTargetId = targetId || game.pending.targetId || (otherActive.length === 1 ? otherActive[0].id : null);
    const target = otherActive.find((p) => p.id === resolvedTargetId);
    if (!target) return { ok: false, error: 'Choisis à qui donner la seconde carte.' };

    actor.hand.push(keepCard);
    actor.isSafe = false;
    if (target) {
      target.hand.push(giveCard);
      target.isSafe = false;
    }

    const privateNotices = [
      {
        playerId: actor.id,
        kind: 'received',
        text: `Chain Gang : tu gardes « ${keepCard.name} » et donnes « ${giveCard.name} » à ${target ? target.name : 'ton voisin'} !`,
        cards: [keepCard],
      },
    ];
    if (target) {
      privateNotices.push({
        playerId: target.id,
        kind: 'received',
        text: `Chain Gang : ${actor.name} t'a refilé « ${giveCard.name} » !`,
        cards: [giveCard],
      });
    }

    pushLog(
      game,
      `Chain Gang : ${actor.name} garde 1 carte et donne l'autre à ${target ? target.name : 'un joueur'} !`,
      'warn'
    );
    recordEvent(game, {
      type: 'chain_gang_done',
      tone: 'exchange',
      callout: 'CHAIN GANG !',
      actorId: actor.id,
      actorName: actor.name,
      actorAvatar: actor.avatar,
      targetId: target ? target.id : null,
      targetName: target ? target.name : '',
      card: sourceCard,
      headline: `${actor.name} a partagé son « Chain Gang » avec ${target ? target.name : 'un joueur'} !`,
      subtext: `${actor.name} a gardé 1 des 2 cartes piochées et a refilé l'autre à ${target ? target.name : 'son voisin'}.`,
      transfers: target ? [{ kind: 'give', from: actor.id, to: target.id, count: 1 }] : [],
    });

    finishTurn(game);
    return { ok: true, chained: false, privateNotices };
  }

  if (pType === 'judge') {
    const idx = game.deck.findIndex((c) => c.id === chosenCardId);
    if (idx === -1) return { ok: false, error: 'Carte introuvable dans la pioche.' };
    const [picked] = game.deck.splice(idx, 1);
    game.deck = shuffle(game.deck);
    actor.hand.push(picked);
    game.pending = null;
    game.chainedCardId = picked.id;

    pushLog(game, `👨‍⚖️ ${actor.name} a choisi sa carte dans la pioche, mélangé le paquet et la joue immédiatement !`, 'warn');
    recordEvent(game, {
      type: 'judge_picked',
      tone: 'special',
      actorId: actor.id,
      actorName: actor.name,
      actorAvatar: actor.avatar,
      card: sourceCard,
      headline: `${actor.name} a choisi une carte avec « Juge » !`,
      subtext: 'La pioche est remélangée — il la joue immédiatement !',
      transfers: [{ kind: 'draw', from: 'deck', to: actor.id, count: 1 }],
    });
    return { ok: true, chained: true, privateNotices: [] };
  }

  if (pType === 'sewage_pick') {
    const valid = eligibleDiscardCards(game, sourceCard ? sourceCard.id : null);
    if (!valid.some((c) => c.id === chosenCardId)) {
      return { ok: false, error: 'Carte non récupérable dans la défausse.' };
    }
    const idx = game.discardPile.findIndex((c) => c.id === chosenCardId);
    const [picked] = game.discardPile.splice(idx, 1);
    actor.hand.push(picked);
    game.pending = null;
    game.chainedCardId = picked.id;

    pushLog(game, `🚽 ${actor.name} repêche « ${picked.name} » dans la défausse et la joue immédiatement !`, 'warn');
    recordEvent(game, {
      type: 'sewage_picked',
      tone: 'chaos',
      actorId: actor.id,
      actorName: actor.name,
      actorAvatar: actor.avatar,
      card: sourceCard,
      headline: `${actor.name} repêche « ${picked.name} » dans les égouts !`,
      subtext: 'Il doit jouer cette carte immédiatement !',
      transfers: [{ kind: 'draw', from: 'discard', to: actor.id, count: 1 }],
    });
    return { ok: true, chained: true, privateNotices: [] };
  }

  // Le Directeur
  const target = game.players.find((p) => p.id === game.pending.targetId);
  const idx = game.deck.findIndex((c) => c.id === chosenCardId);
  if (idx === -1 || !target) return { ok: false, error: 'Sélection invalide.' };

  const [picked] = game.deck.splice(idx, 1);
  game.deck = shuffle(game.deck);
  target.hand.push(picked);
  target.isSafe = false;

  const privateNotices = [
    {
      playerId: target.id,
      kind: 'received',
      text: `🎖️ Le Directeur (${actor.name}) a choisi « ${picked.name} » dans la pioche et te l'a donnée !`,
      cards: [picked],
    },
  ];

  pushLog(
    game,
    `🎖️ ${actor.name} (« Le Directeur ») choisit 1 carte dans la pioche, la donne à ${target.name} et mélange la pioche !`,
    'danger'
  );
  recordEvent(game, {
    type: 'director_done',
    tone: 'special',
    callout: '🎖️ CADEAU DU DIRECTEUR',
    actorId: actor.id,
    actorName: actor.name,
    actorAvatar: actor.avatar,
    targetId: target.id,
    targetName: target.name,
    card: sourceCard,
    headline: `${actor.name} offre 1 carte choisie dans la pioche à ${target.name} grâce au « Directeur » !`,
    subtext: 'La pioche a ensuite été mélangée.',
    transfers: [{ kind: 'draw', from: 'deck', to: target.id, count: 1 }],
  });

  finishTurn(game);
  return { ok: true, chained: false, privateNotices };
}

// resolve La Chaise électrique (each soap holder picks a target to receive all their pre-existing soaps)
function submitChairChoice(game, playerId, targetId) {
  if (!game.pending || game.pending.type !== 'electric_chair') {
    return { ok: false, error: 'Aucune Chaise électrique en cours.' };
  }
  const { holderIds, soapIdsByHolder, choices, card, actorId } = game.pending;
  if (!holderIds.includes(playerId)) {
    return { ok: false, error: "Tu n'as aucune Savonnette à donner." };
  }
  const validTargets = game.players.filter((p) => p.id !== playerId && !p.isSafe);
  if (!validTargets.some((p) => p.id === targetId)) {
    return { ok: false, error: 'Choisis un adversaire encore en lice.' };
  }

  choices[playerId] = targetId;
  if (Object.keys(choices).length < holderIds.length) {
    return { ok: true, waiting: true, privateNotices: [] };
  }

  // simultaneous transfer of all pre-existing soaps
  const batches = [];
  for (const hId of holderIds) {
    const giver = game.players.find((p) => p.id === hId);
    const idsToMove = new Set(soapIdsByHolder[hId] || []);
    const movingSoaps = giver.hand.filter((c) => idsToMove.has(c.id));
    giver.hand = giver.hand.filter((c) => !idsToMove.has(c.id));
    if (movingSoaps.length > 0) {
      batches.push({ giver, receiverId: choices[hId], soaps: movingSoaps });
    }
  }

  const transfers = [];
  const privateNotices = [];
  const summary = [];

    for (const b of batches) {
      const receiver = game.players.find((p) => p.id === b.receiverId);
      if (!receiver) continue;
      receiver.hand.push(...b.soaps);
      receiver.isSafe = false;
    transfers.push({ kind: 'give', from: b.giver.id, to: receiver.id, count: b.soaps.length });
    summary.push(`${b.giver.name} → ${receiver.name} (${b.soaps.length} 🧼)`);
    privateNotices.push({
      playerId: receiver.id,
      kind: 'received',
      text: `⚡ Chaise électrique : ${b.giver.name} t'a refilé ${b.soaps.length} Savonnette(s) !`,
      cards: b.soaps,
    });
  }

  const actor = game.players.find((p) => p.id === actorId);
  pushLog(game, `⚡ CHAISE ÉLECTRIQUE : ${summary.join(' • ')} !`, 'danger');
  recordEvent(game, {
    type: 'electric_chair_done',
    tone: 'chaos',
    callout: '⚡ PLUIE DE SAVONS !',
    actorId: actor ? actor.id : null,
    actorName: actor ? actor.name : '',
    actorAvatar: actor ? actor.avatar : '⚡',
    card,
    headline: `La Chaise électrique a expédié toutes les Savonnettes !`,
    subtext: summary.join(' • '),
    transfers,
  });

  finishTurn(game);
  return { ok: true, waiting: false, privateNotices };
}

// out-of-turn instant counter using "Au trou"
function playAuTrouReaction(game, reactorId) {
  if (!game.undoSnapshot) {
    return { ok: false, error: 'Impossible d’annuler cette action.' };
  }
  const reactorNow = game.players.find((p) => p.id === reactorId);
  if (!reactorNow) return { ok: false, error: 'Joueur introuvable.' };

  const solitaryCard = reactorNow.hand.find((c) => c.type === 'solitary');
  if (!solitaryCard) return { ok: false, error: 'Tu n’as pas de carte « Au trou » en main.' };

  const snap = game.undoSnapshot;
  game.undoSnapshot = null;

  // restore board right after the cancelled card was placed in discard, before its effect resolved
  game.status = 'playing';
  game.loserId = null;
  game.loseReason = null;
  game.droppedSoapCard = null;
  game.pending = null;
  game.chainedCardId = null;
  game.deck = cloneCards(snap.deck);
  game.discardPile = cloneCards(snap.discardPile);
  game.turnIndex = snap.turnIndex;
  game.direction = snap.direction;
  game.turnNumber = snap.turnNumber;

  for (const sp of snap.players) {
    const p = game.players.find((pl) => pl.id === sp.id);
    if (p) {
      p.hand = cloneCards(sp.hand);
      p.isSafe = sp.isSafe;
      p.skipped = sp.skipped;
    }
  }

  // now remove the solitary card from the reactor's restored hand (or if they drew it this turn, check safely)
  const reactorRestored = game.players.find((p) => p.id === reactorId);
  let solIdx = reactorRestored.hand.findIndex((c) => c.id === solitaryCard.id);
  if (solIdx === -1) solIdx = reactorRestored.hand.findIndex((c) => c.type === 'solitary');
  if (solIdx !== -1) {
    const [usedSolitary] = reactorRestored.hand.splice(solIdx, 1);
    game.discardPile.push(usedSolitary);
  } else {
    game.discardPile.push(solitaryCard);
  }

  pushLog(
    game,
    `🚨 AU TROU ! ${reactorRestored.name} surgit hors tour et ANNULE complètement « ${snap.playedCard.name} » de ${snap.actorName} !`,
    'danger'
  );
  recordEvent(game, {
    type: 'au_trou_cancel',
    tone: 'danger',
    callout: '🚨 COUP ANNULÉ !',
    actorId: reactorRestored.id,
    actorName: reactorRestored.name,
    actorAvatar: reactorRestored.avatar,
    card: solitaryCard,
    headline: `🚨 ${reactorRestored.name} joue « Au trou » et ANNULE « ${snap.playedCard.name} » !`,
    subtext: `Tout l'effet du coup de ${snap.actorName} est intégralement annulé !`,
    transfers: [{ kind: 'play', from: reactorRestored.id, to: 'discard', count: 1, card: solitaryCard }],
  });

  finishTurn(game);
  return { ok: true, privateNotices: [] };
}

function serializeGameForPlayer(game, viewerId) {
  const topDiscard = game.discardPile[game.discardPile.length - 1] || null;
  let pendingView = null;

  if (game.pending) {
    const p = game.pending;
    const actor = game.players.find((pl) => pl.id === p.actorId);
    const target = p.targetId ? game.players.find((pl) => pl.id === p.targetId) : null;

    if (p.type === 'robin') {
      pendingView = {
        type: 'robin',
        actorId: p.actorId,
        actorName: actor ? actor.name : '',
        targetId: p.targetId,
        targetName: target ? target.name : '',
        targetHand: p.actorId === viewerId && target ? target.hand : null,
      };
    } else if (p.type === 'judge' || p.type === 'director' || p.type === 'chain_gang') {
      pendingView = {
        type: p.type,
        actorId: p.actorId,
        actorName: actor ? actor.name : '',
        targetName: target ? target.name : '',
        deckOptions:
          p.actorId === viewerId
            ? p.type === 'chain_gang'
              ? p.drawnCards
              : p.previewDeck
            : null,
        validTargets:
          p.type === 'chain_gang' && p.actorId === viewerId
            ? game.players.filter((pl) => pl.id !== p.actorId && !pl.isSafe).map((pl) => ({ id: pl.id, name: pl.name }))
            : null,
      };
    } else if (p.type === 'sewage_pick') {
      const options = eligibleDiscardCards(game, p.card ? p.card.id : null);
      pendingView = {
        type: 'sewage_pick',
        actorId: p.actorId,
        actorName: actor ? actor.name : '',
        discardOptions: p.actorId === viewerId ? options : null,
      };
    } else if (p.type === 'electric_chair') {
      pendingView = {
        type: 'electric_chair',
        holderIds: p.holderIds,
        readyIds: Object.keys(p.choices),
        mustChoose: p.holderIds.includes(viewerId) && !p.choices[viewerId],
        validTargets: game.players
          .filter((pl) => pl.id !== viewerId && !pl.isSafe)
          .map((pl) => ({ id: pl.id, name: pl.name, avatar: pl.avatar })),
      };
    }
  }

  let buttVoteView = null;
  if (game.buttVote) {
    const bv = game.buttVote;
    const tally = {};
    for (const p of game.players) tally[p.id] = 0;
    for (const cid of Object.values(bv.votes)) {
      if (tally[cid] !== undefined) tally[cid]++;
    }
    buttVoteView = {
      phase: bv.phase,
      myChoice: bv.votes[viewerId] || null,
      votedIds: Object.keys(bv.votes),
      tally,
      remainingMs: Math.max(0, bv.deadlineAt - Date.now()),
      result: bv.result,
    };
  }

  const me = game.players.find((p) => p.id === viewerId);
  const canReactAuTrou =
    !!game.undoSnapshot &&
    !!me &&
    me.hand.some((c) => c.type === 'solitary');

  return {
    status: game.status,
    deckCount: game.deck.length,
    discardCount: game.discardPile.length,
    topDiscard,
    recentDiscards: game.discardPile.slice(-4),
    starterId: game.starterId,
    turnPlayerId: game.players[game.turnIndex] ? game.players[game.turnIndex].id : null,
    direction: game.direction,
    turnNumber: game.turnNumber,
    chainedCardId: game.players[game.turnIndex]?.id === viewerId ? game.chainedCardId : null,
    canReactAuTrou,
    loserId: game.loserId,
    loseReason: game.loseReason,
    droppedSoapCard: game.droppedSoapCard,
    lastEvent: game.lastEvent,
    buttVote: buttVoteView,
    pending: pendingView,
    logs: game.logs.slice(-30),
    settings: game.settings,
    myHand: me ? me.hand : [],
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isBot: p.isBot,
      cardCount: p.hand.length,
      isSafe: p.hand.length === 0,
      skipped: p.skipped,
      revealedEndHand: game.status === 'finished' ? p.hand : null,
    })),
    cardCatalog: CARD_TYPES,
  };
}

function computeBotMove(game) {
  if (game.status !== 'playing') return null;

  if (game.pending) {
    const p = game.pending;
    if (p.type === 'electric_chair') {
      const botId = p.holderIds.find((id) => {
        const pl = game.players.find((x) => x.id === id);
        return pl && pl.isBot && !p.choices[id];
      });
      if (!botId) return null;
      const targets = game.players
        .filter((x) => x.id !== botId && !x.isSafe)
        .sort((a, b) => a.hand.length - b.hand.length);
      return { action: 'chair', playerId: botId, targetId: targets[0].id };
    }

    const actor = game.players.find((x) => x.id === p.actorId);
    if (!actor || !actor.isBot) return null;

    if (p.type === 'robin') {
      const target = game.players.find((x) => x.id === p.targetId);
      const nonSoap = target.hand.find((c) => c.type !== 'soap');
      const pick = nonSoap || target.hand[0];
      return { action: 'robin', playerId: actor.id, takeCardId: pick.id };
    }

    if (p.type === 'judge') {
      const best =
        p.previewDeck.find((c) => ['snitch', 'double_agent', 'not_a_soap', 'cop'].includes(c.type)) ||
        p.previewDeck.find((c) => c.type !== 'soap') ||
        p.previewDeck[0];
      return { action: 'pile_pick', playerId: actor.id, chosenCardId: best.id };
    }

    if (p.type === 'sewage_pick') {
      const opts = eligibleDiscardCards(game, p.card ? p.card.id : null);
      const best =
        opts.find((c) => ['snitch', 'double_agent', 'not_a_soap', 'shotgun', 'gun'].includes(c.type)) || opts[0];
      return { action: 'pile_pick', playerId: actor.id, chosenCardId: best.id };
    }

    if (p.type === 'director') {
      const soap = p.previewDeck.find((c) => c.type === 'soap') || p.previewDeck[0];
      return { action: 'pile_pick', playerId: actor.id, chosenCardId: soap.id };
    }

    if (p.type === 'chain_gang') {
      const keep = p.drawnCards.find((c) => c.type !== 'soap') || p.drawnCards[0];
      const otherActive = game.players
        .filter((pl) => pl.id !== actor.id && !pl.isSafe)
        .sort((a, b) => a.hand.length - b.hand.length);
      return { action: 'pile_pick', playerId: actor.id, chosenCardId: keep.id, targetId: otherActive[0]?.id || null };
    }
  }

  const current = game.players[game.turnIndex];
  if (!current || !current.isBot) return null;

  const otherActive = game.players
    .filter((p) => p.id !== current.id && p.hand.length > 0)
    .sort((a, b) => a.hand.length - b.hand.length);
  const safeTargets = game.players.filter((p) => p.id !== current.id && p.hand.length === 0);

  let chosen = null;
  if (game.chainedCardId) {
    chosen = current.hand.find((c) => c.id === game.chainedCardId);
  } else {
    const nonSoaps = current.hand.filter((c) => c.type !== 'soap');
    const soaps = current.hand.filter((c) => c.type === 'soap');

    if (nonSoaps.length === 0) {
      return { action: 'play', playerId: current.id, payload: { cardId: soaps[0].id } };
    }

    const oops = nonSoaps.find((c) => c.type === 'oops');
    const lawyer = nonSoaps.find((c) => c.type === 'lawyer');
    const trap = nonSoaps.find((c) => c.type === 'not_a_soap');
    const deathRow = nonSoaps.find((c) => c.type === 'death_row_guy');
    const magicBall = nonSoaps.find((c) => c.type === 'magic_ball');
    const passer = nonSoaps.find((c) =>
      ['snitch', 'double_agent', 'close_protection', 'smokes', 'drugs', 'electric_chair'].includes(c.type)
    );
    const malusTypes = ['easy_prey', 'chain_gang', 'sanitary_inspection', 'jackhammer'];

    if (soaps.length > 0 && oops) {
      chosen = oops;
    } else if (lawyer && safeTargets.length > 0 && game.deck.length > 0) {
      chosen = lawyer;
    } else if (soaps.length > 0 && deathRow && otherActive.length > 0) {
      chosen = deathRow;
    } else if (soaps.length >= 2 && magicBall) {
      chosen = magicBall;
    } else if (soaps.length > 0 && trap) {
      chosen = trap;
    } else if (soaps.length > 0 && passer && otherActive.length > 0) {
      chosen = passer;
    } else {
      chosen =
        nonSoaps.find((c) => !['big_boss', 'solitary', 'lawyer', ...malusTypes].includes(c.type)) ||
        nonSoaps.find((c) => !malusTypes.includes(c.type)) ||
        nonSoaps[0];
    }
  }

  const remaining = current.hand.filter((c) => c.id !== chosen.id);
  const soapsLeft = remaining.filter((c) => c.type === 'soap');
  const victim = otherActive[0] || null;
  const payload = { cardId: chosen.id };

  switch (chosen.type) {
    case 'lawyer':
      if (safeTargets.length > 0) payload.targetId = safeTargets[0].id;
      break;
    case 'shank':
    case 'gun':
    case 'shotgun':
    case 'strip_search':
    case 'robin_fingers':
    case 'director':
    case 'big_boss':
      if (victim) payload.targetId = victim.id;
      break;
    case 'death_row_guy':
      payload.targetId = victim ? victim.id : current.id;
      break;
    case 'magic_ball':
      if (soapsLeft.length >= 2 || !victim) payload.targetId = current.id;
      else payload.targetId = victim.id;
      break;
    case 'oops':
      if (soapsLeft[0]) payload.chosenCardId = soapsLeft[0].id;
      break;
    case 'cop':
      // self-skip if holding only soaps after playing Cop!
      if (remaining.length > 0 && remaining.every((c) => c.type === 'soap')) {
        payload.targetId = current.id;
      } else if (victim) {
        payload.targetId = victim.id;
      } else if (remaining.length > 0) {
        payload.targetId = current.id;
      }
      break;
    case 'snitch':
    case 'smokes':
      if (victim && remaining.length > 0) {
        payload.targetId = victim.id;
        payload.chosenCardId = (soapsLeft[0] || remaining[0]).id;
      }
      break;
    case 'double_agent':
      if (victim && remaining.length > 0) {
        payload.targetId = victim.id;
        const count = Math.min(2, soapsLeft.length || 1, remaining.length);
        const prioritized = [...soapsLeft, ...remaining.filter((c) => c.type !== 'soap')];
        payload.chosenCardIds = prioritized.slice(0, count).map((c) => c.id);
      }
      break;
    case 'drugs':
      if (victim && remaining.length > 0) {
        payload.targetId = victim.id;
        const max = Math.min(3, remaining.length, victim.hand.length);
        const count = Math.max(1, Math.min(max, soapsLeft.length || 1));
        const prioritized = [...soapsLeft, ...remaining.filter((c) => c.type !== 'soap')];
        payload.chosenCardIds = prioritized.slice(0, count).map((c) => c.id);
      }
      break;
    case 'close_protection':
      if (victim && remaining.length > 0) {
        const count = Math.min(3, Math.max(1, soapsLeft.length || 1), remaining.length);
        const prioritized = [...soapsLeft, ...remaining.filter((c) => c.type !== 'soap')];
        payload.assignments = prioritized.slice(0, count).map((c, idx) => ({
          cardId: c.id,
          targetId: otherActive[idx % otherActive.length].id,
        }));
      }
      break;
    case 'not_a_soap':
      if (soapsLeft[0]) payload.chosenCardId = soapsLeft[0].id;
      break;
    case 'last_meal':
      payload.namedType = remaining.every((c) => c.type === 'soap') ? 'snitch' : 'lawyer';
      break;
  }

  return { action: 'play', playerId: current.id, payload };
}

module.exports = {
  createGame,
  submitButtVote,
  finalizeButtVote,
  startAfterButtVote,
  kickPlayerFromGame,
  canPlayCard,
  playCard,
  resolveRobin,
  resolvePilePick,
  submitChairChoice,
  playAuTrouReaction,
  serializeGameForPlayer,
  computeBotMove,
};
