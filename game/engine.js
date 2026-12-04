const { CARD_TYPES, buildDeck, shuffle } = require('./cards');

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

function activePlayers(game) {
  return game.players.filter((p) => p.hand.length > 0);
}

function safePlayers(game) {
  return game.players.filter((p) => p.hand.length === 0);
}

function syncSafeFlags(game, announceNewSafe = true) {
  for (const p of game.players) {
    const wasSafe = p.isSafe;
    p.isSafe = p.hand.length === 0;
    if (!wasSafe && p.isSafe && announceNewSafe) {
      pushLog(game, `🛡️ ${p.name} n'a plus aucune carte et file EN SÉCURITÉ !`, 'safe');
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
      pushLog(game, `⛓️ ${candidate.name} est au trou et passe son tour !`, 'warn');
      continue;
    }
    return idx;
  }
  return fromIndex;
}

// checks if only one inmate is left holding cards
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

function finishTurn(game, forcedNextPlayerId = null) {
  game.pending = null;
  syncSafeFlags(game, true);

  if (checkEndCondition(game)) return;

  if (forcedNextPlayerId) {
    const forcedIdx = game.players.findIndex((p) => p.id === forcedNextPlayerId);
    if (forcedIdx !== -1 && game.players[forcedIdx].hand.length > 0) {
      if (game.players[forcedIdx].skipped) {
        game.players[forcedIdx].skipped = false;
        pushLog(game, `⛓️ ${game.players[forcedIdx].name} était au trou : il échappe à l'embuscade !`, 'warn');
        game.turnIndex = findNextActiveIndex(game, forcedIdx, true);
      } else {
        game.turnIndex = forcedIdx;
      }
      game.turnNumber++;
      return;
    }
  }

  game.turnIndex = findNextActiveIndex(game, game.turnIndex, true);
  game.turnNumber++;
}

function createGame(roomPlayers, settings = {}, previousLoserId = null) {
  const rawDeck = buildDeck({
    includeDeathRow: settings.includeDeathRow !== false,
    includeDirector: settings.includeDirector !== false,
  });

  // pull one soap card aside for the starting player (official rule)
  const extraSoapIdx = rawDeck.findIndex((c) => c.type === 'soap');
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

  let starterIdx = players.findIndex((p) => p.id === previousLoserId);
  const inheritedFromLoss = starterIdx !== -1;
  if (starterIdx === -1) {
    starterIdx = Math.floor(Math.random() * players.length);
  }

  players[starterIdx].hand.push(extraSoap);

  const game = {
    status: 'playing',
    deck: rawDeck,
    discardPile: [],
    players,
    starterId: players[starterIdx].id,
    turnIndex: starterIdx,
    direction: 1,
    turnNumber: 1,
    pending: null,
    revealEvent: null,
    lastEvent: null,
    loserId: null,
    loseReason: null,
    droppedSoapCard: null,
    logs: [],
    logSeq: 0,
    settings: {
      includeDeathRow: settings.includeDeathRow !== false,
      includeDirector: settings.includeDirector !== false,
    },
  };

  if (inheritedFromLoss) {
    pushLog(
      game,
      `🧼 ${players[starterIdx].name} avait perdu la manche précédente : il hérite de la Savonnette bonus et commence !`,
      'warn'
    );
  } else {
    pushLog(
      game,
      `🍑 ${players[starterIdx].name} est élu « Plus belles fesses du bloc » : il reçoit la Savonnette bonus et commence !`,
      'warn'
    );
  }

  return game;
}

function canPlayCard(game, playerId, cardId) {
  if (game.status !== 'playing' || game.pending) return { ok: false, error: 'Action en attente.' };
  const current = game.players[game.turnIndex];
  if (!current || current.id !== playerId) return { ok: false, error: "Ce n'est pas ton tour." };

  const card = current.hand.find((c) => c.id === cardId);
  if (!card) return { ok: false, error: 'Carte introuvable dans ta main.' };

  if (card.type === 'soap') {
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

function playCard(game, playerId, payload = {}) {
  const { cardId, targetId, chosenCardId } = payload;
  const check = canPlayCard(game, playerId, cardId);
  if (!check.ok) return check;

  const { card, actor } = check;
  const privateNotices = [];

  // validate interactive choices BEFORE mutating hand so invalid clicks don't consume the card
  const otherActive = game.players.filter((p) => p.id !== actor.id && p.hand.length > 0);
  const safeTargets = game.players.filter((p) => p.id !== actor.id && p.hand.length === 0);
  const remainingHand = actor.hand.filter((c) => c.id !== card.id);

  if (card.type === 'lawyer' && safeTargets.length > 0) {
    const target = safeTargets.find((p) => p.id === targetId);
    if (!target) return { ok: false, error: 'Choisis un joueur « En sécurité » à ramener en jeu.' };
  }

  if (['easy_prey', 'shank', 'strip_search', 'last_meal', 'solitary'].includes(card.type) && otherActive.length > 0) {
    const target = otherActive.find((p) => p.id === targetId);
    if (!target) return { ok: false, error: 'Choisis un adversaire encore en lice.' };
  }

  if (['gun', 'parloir'].includes(card.type) && remainingHand.length > 0 && otherActive.length > 0) {
    const target = otherActive.find((p) => p.id === targetId);
    if (!target) return { ok: false, error: 'Choisis un adversaire encore en lice.' };
  }

  if (['snitch', 'smokes'].includes(card.type) && remainingHand.length > 0 && otherActive.length > 0) {
    const target = otherActive.find((p) => p.id === targetId);
    const gift = remainingHand.find((c) => c.id === chosenCardId);
    if (!target) return { ok: false, error: 'Choisis un adversaire encore en lice.' };
    if (!gift) return { ok: false, error: 'Choisis la carte de ta main à utiliser.' };
  }

  if (card.type === 'tunnel' && chosenCardId) {
    const extra = remainingHand.find((c) => c.id === chosenCardId);
    if (!extra) return { ok: false, error: 'Carte supplémentaire introuvable.' };
    if (extra.type === 'soap') {
      return { ok: false, error: 'Impossible de jeter une Savonnette dans le tunnel !' };
    }
  }

  // remove played card from actor's hand and place on discard pile
  actor.hand = remainingHand;
  game.discardPile.push(card);
  game.revealEvent = null;

  // soap card played = immediate defeat
  if (card.type === 'soap') {
    game.status = 'finished';
    game.loserId = actor.id;
    game.loseReason = 'dropped_soap';
    game.droppedSoapCard = card;
    game.lastEvent = { type: 'soap', actorName: actor.name, cardName: card.name };
    pushLog(game, `🧼💥 CATASTROPHE ! ${actor.name} a lâché la Savonnette et PERD la partie !`, 'danger');
    return { ok: true, privateNotices };
  }

  let forcedNextId = null;

  switch (card.type) {
    case 'alibi': {
      pushLog(game, `🚿 ${actor.name} joue « Alibi béton » et rase les murs sans faire d'histoires.`);
      game.lastEvent = { type: 'alibi', actorName: actor.name };
      break;
    }

    case 'lawyer': {
      if (safeTargets.length === 0) {
        pushLog(game, `⚖️ ${actor.name} joue « Avocat », mais personne n'est en sécurité (effet ignoré).`);
        game.lastEvent = { type: 'ignored', actorName: actor.name, cardName: card.name };
        break;
      }
      const target = safeTargets.find((p) => p.id === targetId);
      const drawn = drawFromDeck(game, target, 5);
      if (drawn.length > 0) {
        pushLog(
          game,
          `⚖️ COUP DE THÉÂTRE ! ${actor.name} envoie un Avocat contre ${target.name} : retour sous la douche avec ${drawn.length} carte(s) !`,
          'danger'
        );
        privateNotices.push({
          playerId: target.id,
          text: `⚖️ L'Avocat de ${actor.name} te ramène dans la partie avec ${drawn.length} carte(s) !`,
        });
      } else {
        pushLog(
          game,
          `⚖️ ${actor.name} joue « Avocat » sur ${target.name}, mais la pioche est vide ! ${target.name} reste au sec.`,
          'warn'
        );
      }
      game.lastEvent = { type: 'lawyer', actorName: actor.name, targetName: target.name, count: drawn.length };
      break;
    }

    case 'easy_prey': {
      if (otherActive.length === 0) {
        pushLog(game, `🎯 ${actor.name} joue « Proie facile » dans le vide.`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const drawn = drawFromDeck(game, target, 2);
      if (drawn.length > 0) {
        pushLog(game, `🎯 ${actor.name} cible ${target.name} avec « Proie facile » : +${drawn.length} carte(s) !`, 'attack');
      } else {
        pushLog(game, `🎯 ${actor.name} joue « Proie facile » sur ${target.name}, mais la pioche est vide !`);
      }
      game.lastEvent = { type: 'draw', actorName: actor.name, targetName: target.name, count: drawn.length };
      break;
    }

    case 'last_meal': {
      if (otherActive.length === 0) {
        pushLog(game, `🍖 ${actor.name} joue « Dernier repas » sans cible.`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const drawn = drawFromDeck(game, target, 3);
      if (drawn.length > 0) {
        pushLog(game, `🍖 ${actor.name} sert un « Dernier repas » à ${target.name} : +${drawn.length} carte(s) !`, 'attack');
      } else {
        pushLog(game, `🍖 ${actor.name} joue « Dernier repas » sur ${target.name}, mais la pioche est à sec !`);
      }
      game.lastEvent = { type: 'draw', actorName: actor.name, targetName: target.name, count: drawn.length };
      break;
    }

    case 'snitch': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🐀 ${actor.name} pose « Balance » sans autre carte à refiler (effet ignoré).`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const giftIdx = actor.hand.findIndex((c) => c.id === chosenCardId);
      const [gift] = actor.hand.splice(giftIdx, 1);
      target.hand.push(gift);
      pushLog(game, `🐀 ${actor.name} joue « Balance » et glisse sournoisement 1 carte à ${target.name} !`, 'warn');
      privateNotices.push({
        playerId: target.id,
        text: `🐀 ${actor.name} vient de te refiler « ${gift.name} » !`,
      });
      game.lastEvent = { type: 'give', actorName: actor.name, targetName: target.name };
      break;
    }

    case 'smokes': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🚬 ${actor.name} pose « Clopes » sans carte à troquer (effet ignoré).`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const giveIdx = actor.hand.findIndex((c) => c.id === chosenCardId);
      const [given] = actor.hand.splice(giveIdx, 1);
      const takeIdx = Math.floor(Math.random() * target.hand.length);
      const [taken] = target.hand.splice(takeIdx, 1);
      target.hand.push(given);
      actor.hand.push(taken);

      pushLog(game, `🚬 ${actor.name} troque 1 carte contre 1 carte au hasard de ${target.name} !`, 'warn');
      privateNotices.push({
        playerId: actor.id,
        text: `🚬 Tu as donné « ${given.name} » et récupéré « ${taken.name} » chez ${target.name}.`,
      });
      privateNotices.push({
        playerId: target.id,
        text: `🚬 ${actor.name} t'a pris « ${taken.name} » et t'a laissé « ${given.name} » !`,
      });
      game.lastEvent = { type: 'swap_one', actorName: actor.name, targetName: target.name };
      break;
    }

    case 'gun': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `🔫 ${actor.name} brandit « Flingue » avec les mains vides (effet ignoré).`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const temp = actor.hand;
      actor.hand = target.hand;
      target.hand = temp;

      pushLog(
        game,
        `🔫 BRAQUAGE ! ${actor.name} échange toute sa main (${target.hand.length} cartes) avec ${target.name} (${actor.hand.length} cartes) !`,
        'danger'
      );
      privateNotices.push({
        playerId: target.id,
        text: `🔫 ${actor.name} a échangé toute sa main avec la tienne !`,
      });
      game.lastEvent = { type: 'swap_hands', actorName: actor.name, targetName: target.name };
      break;
    }

    case 'maton': {
      game.direction *= -1;
      const dirLabel = game.direction === 1 ? 'horaire ↻' : 'anti-horaire ↺';
      const nextIdx = findNextActiveIndex(game, game.turnIndex, false);
      const nextPlayer = game.players[nextIdx];
      if (nextPlayer && nextPlayer.id !== actor.id && nextPlayer.hand.length > 0) {
        const drawn = drawFromDeck(game, nextPlayer, 1);
        pushLog(
          game,
          `👮 ${actor.name} soudoye le « Maton corrompu » : sens ${dirLabel}${
            drawn.length ? ` et ${nextPlayer.name} pioche 1 carte !` : ' (pioche vide) !'
          }`,
          'warn'
        );
      } else {
        pushLog(game, `👮 ${actor.name} joue « Maton corrompu » : sens inversé (${dirLabel}) !`, 'warn');
      }
      game.lastEvent = { type: 'reverse', actorName: actor.name };
      break;
    }

    case 'tunnel': {
      if (chosenCardId) {
        const idx = actor.hand.findIndex((c) => c.id === chosenCardId);
        const [discarded] = actor.hand.splice(idx, 1);
        game.discardPile.push(discarded);
        pushLog(
          game,
          `🥄 ${actor.name} file par le « Tunnel d'évasion » et abandonne aussi « ${discarded.name} » !`,
          'safe'
        );
      } else {
        pushLog(game, `🥄 ${actor.name} utilise « Tunnel d'évasion » sans jeter d'autre carte.`);
      }
      game.lastEvent = { type: 'tunnel', actorName: actor.name };
      break;
    }

    case 'shank': {
      if (otherActive.length === 0) {
        pushLog(game, `🔪 ${actor.name} joue « Coup de surin » dans le vide.`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const drawn = drawFromDeck(game, target, 1);
      forcedNextId = target.id;
      pushLog(
        game,
        `🔪 ${actor.name} plante un « Coup de surin » sur ${target.name} : ${
          drawn.length ? '+1 carte et ' : ''
        }c'est immédiatement à lui de jouer !`,
        'attack'
      );
      game.lastEvent = { type: 'shank', actorName: actor.name, targetName: target.name };
      break;
    }

    case 'strip_search': {
      if (otherActive.length === 0) {
        pushLog(game, `🧤 ${actor.name} joue « Fouille au corps » sans cible.`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      const revealedCards = target.hand.map((c) => ({
        name: c.name,
        type: c.type,
        category: c.category,
      }));
      const soapsFound = target.hand.filter((c) => c.type === 'soap').length;
      const penalty = Math.max(1, soapsFound);
      const drawn = drawFromDeck(game, target, penalty);

      game.revealEvent = {
        id: `rev_${Date.now()}`,
        actorName: actor.name,
        targetName: target.name,
        soapsFound,
        cards: revealedCards,
      };

      const summary = revealedCards.map((c) => (c.type === 'soap' ? '🧼 Savonnette' : c.name)).join(', ');
      pushLog(
        game,
        `🧤 FOUILLE AU CORPS sur ${target.name} (${summary}) ! ${
          soapsFound > 0 ? `${soapsFound} Savonnette(s) repérée(s) ! ` : ''
        }${drawn.length ? `+${drawn.length} carte(s) piochée(s).` : 'Pioche vide.'}`,
        'danger'
      );
      game.lastEvent = { type: 'strip_search', actorName: actor.name, targetName: target.name };
      break;
    }

    case 'solitary': {
      if (otherActive.length === 0) {
        pushLog(game, `🚪 ${actor.name} joue « Au trou » sans cible.`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      target.skipped = true;

      if (actor.hand.length > 0) {
        const randIdx = Math.floor(Math.random() * actor.hand.length);
        const [gift] = actor.hand.splice(randIdx, 1);
        target.hand.push(gift);
        pushLog(
          game,
          `🚪 ${actor.name} envoie ${target.name} « Au trou » (tour sauté + 1 carte glissée sous la porte) !`,
          'attack'
        );
        privateNotices.push({
          playerId: target.id,
          text: `🚪 Au trou ! Tu sautes ton prochain tour et reçois « ${gift.name} » de ${actor.name}.`,
        });
      } else {
        pushLog(game, `🚪 ${actor.name} envoie ${target.name} « Au trou » : il passera son prochain tour !`, 'attack');
      }
      game.lastEvent = { type: 'solitary', actorName: actor.name, targetName: target.name };
      break;
    }

    case 'electric_chair': {
      const targets = activePlayers(game);
      if (targets.length < 2) {
        pushLog(game, `⚡ ${actor.name} active « La chaise électrique », mais il n'y a rien à redistribuer.`);
        break;
      }
      const pool = [];
      for (const p of targets) {
        pool.push(...p.hand);
        p.hand = [];
      }
      const mixed = shuffle(pool);

      // deal starting after the actor in current turn direction
      const ordered = [];
      const n = game.players.length;
      let cursor = game.turnIndex;
      for (let i = 0; i < n; i++) {
        cursor = (cursor + game.direction + n) % n;
        const p = game.players[cursor];
        if (targets.some((t) => t.id === p.id)) ordered.push(p);
      }

      mixed.forEach((c, idx) => {
        ordered[idx % ordered.length].hand.push(c);
      });

      pushLog(
        game,
        `⚡ BZZZZT ! ${actor.name} déclenche « La chaise électrique » : ${mixed.length} cartes mélangées et redistribuées entre ${ordered.length} détenus !`,
        'danger'
      );
      game.lastEvent = { type: 'electric_chair', actorName: actor.name };
      break;
    }

    case 'director': {
      let affected = 0;
      for (const p of otherActive) {
        const d = drawFromDeck(game, p, 2);
        if (d.length > 0) affected++;
      }
      pushLog(
        game,
        `🎖️ INSPECTION DU DIRECTEUR lancée par ${actor.name} : ${
          affected > 0 ? 'tous les autres détenus en lice piochent jusqu’à 2 cartes !' : 'la pioche est déjà vide !'
        }`,
        'danger'
      );
      game.lastEvent = { type: 'director', actorName: actor.name };
      break;
    }

    case 'parloir': {
      if (actor.hand.length === 0 || otherActive.length === 0) {
        pushLog(game, `☎️ ${actor.name} passe au « Parloir » les mains vides (effet ignoré).`);
        break;
      }
      const target = otherActive.find((p) => p.id === targetId);
      syncSafeFlags(game, true);
      game.pending = {
        type: 'parloir',
        actorId: actor.id,
        targetId: target.id,
        startedAt: Date.now(),
      };
      pushLog(game, `☎️ ${actor.name} convoque ${target.name} au « Parloir » et inspecte son jeu…`, 'warn');
      return { ok: true, privateNotices };
    }

    case 'sewage': {
      syncSafeFlags(game, true);
      const stillIn = activePlayers(game);
      if (stillIn.length < 2) {
        pushLog(game, `🚽 ${actor.name} déclenche « Remontée d'égouts », mais plus assez de joueurs en lice.`);
        break;
      }

      // build pass order around the table following current direction
      const orderedIds = [];
      const n = game.players.length;
      let cursor = game.turnIndex;
      for (let i = 0; i < n; i++) {
        const p = game.players[cursor];
        if (p.hand.length > 0) orderedIds.push(p.id);
        cursor = (cursor + game.direction + n) % n;
      }

      const recipientByPlayer = {};
      for (let i = 0; i < orderedIds.length; i++) {
        recipientByPlayer[orderedIds[i]] = orderedIds[(i + 1) % orderedIds.length];
      }

      game.pending = {
        type: 'sewage',
        actorId: actor.id,
        orderedIds,
        recipientByPlayer,
        choices: {},
        startedAt: Date.now(),
      };
      pushLog(
        game,
        `🚽 REMONTÉE D'ÉGOUTS ! Tous les détenus en lice doivent choisir 1 carte à refiler à leur voisin !`,
        'warn'
      );
      return { ok: true, privateNotices };
    }
  }

  finishTurn(game, forcedNextId);
  return { ok: true, privateNotices };
}

function resolveParloir(game, playerId, payload = {}) {
  if (!game.pending || game.pending.type !== 'parloir') {
    return { ok: false, error: 'Aucun parloir en cours.' };
  }
  if (game.pending.actorId !== playerId) {
    return { ok: false, error: "Ce n'est pas ton parloir." };
  }

  const actor = game.players.find((p) => p.id === game.pending.actorId);
  const target = game.players.find((p) => p.id === game.pending.targetId);
  const privateNotices = [];

  if (!payload.skipSwap && actor && target && actor.hand.length > 0 && target.hand.length > 0) {
    const giveIdx = actor.hand.findIndex((c) => c.id === payload.giveCardId);
    const takeIdx = target.hand.findIndex((c) => c.id === payload.takeCardId);
    if (giveIdx === -1 || takeIdx === -1) {
      return { ok: false, error: 'Sélectionne une de tes cartes et une carte adverse.' };
    }
    const [given] = actor.hand.splice(giveIdx, 1);
    const [taken] = target.hand.splice(takeIdx, 1);
    target.hand.push(given);
    actor.hand.push(taken);

    pushLog(game, `☎️ Échange conclu au Parloir entre ${actor.name} et ${target.name} !`, 'warn');
    privateNotices.push({
      playerId: target.id,
      text: `☎️ Au Parloir, ${actor.name} t'a pris « ${taken.name} » et t'a laissé « ${given.name} » !`,
    });
  } else if (actor && target) {
    pushLog(game, `☎️ ${actor.name} raccroche le combiné du Parloir sans rien échanger avec ${target.name}.`);
  }

  finishTurn(game);
  return { ok: true, privateNotices };
}

function submitSewageChoice(game, playerId, cardId) {
  if (!game.pending || game.pending.type !== 'sewage') {
    return { ok: false, error: "Aucune remontée d'égouts en cours." };
  }
  const { orderedIds, recipientByPlayer, choices } = game.pending;
  if (!orderedIds.includes(playerId)) {
    return { ok: false, error: 'Tu es en sécurité, tu ne passes pas de carte.' };
  }
  if (choices[playerId]) {
    return { ok: false, error: 'Tu as déjà choisi ta carte.' };
  }

  const player = game.players.find((p) => p.id === playerId);
  const card = player && player.hand.find((c) => c.id === cardId);
  if (!card) return { ok: false, error: 'Carte invalide.' };

  choices[playerId] = cardId;

  // wait until every active player picked a card
  if (Object.keys(choices).length < orderedIds.length) {
    return { ok: true, privateNotices: [], waiting: true };
  }

  return applyAllSewageTransfers(game, orderedIds, recipientByPlayer, choices);
}

function applyAllSewageTransfers(game, orderedIds, recipientByPlayer, choices) {
  const extracted = [];
  const privateNotices = [];

  for (const giverId of orderedIds) {
    const giver = game.players.find((p) => p.id === giverId);
    if (!giver || giver.hand.length === 0) continue;
    let idx = giver.hand.findIndex((c) => c.id === choices[giverId]);
    if (idx === -1) idx = 0;
    const [card] = giver.hand.splice(idx, 1);
    extracted.push({ giver, receiverId: recipientByPlayer[giverId], card });
  }

  for (const item of extracted) {
    const receiver = game.players.find((p) => p.id === item.receiverId);
    if (!receiver) continue;
    receiver.hand.push(item.card);
    privateNotices.push({
      playerId: receiver.id,
      text: `🚽 ${item.giver.name} t'a refilé « ${item.card.name} » dans les égouts !`,
    });
  }

  pushLog(game, `🚽 Toutes les cartes ont circulé dans les canalisations !`, 'warn');
  finishTurn(game);
  return { ok: true, privateNotices, waiting: false };
}

// builds a player-specific view so nobody can inspect opponents' cards in devtools
function serializeGameForPlayer(game, viewerId) {
  const topDiscard = game.discardPile[game.discardPile.length - 1] || null;
  let parloirTargetHand = null;

  if (game.pending && game.pending.type === 'parloir' && game.pending.actorId === viewerId) {
    const target = game.players.find((p) => p.id === game.pending.targetId);
    if (target) parloirTargetHand = target.hand;
  }

  let pendingView = null;
  if (game.pending) {
    if (game.pending.type === 'parloir') {
      const actor = game.players.find((p) => p.id === game.pending.actorId);
      const target = game.players.find((p) => p.id === game.pending.targetId);
      pendingView = {
        type: 'parloir',
        actorId: game.pending.actorId,
        actorName: actor ? actor.name : '',
        targetId: game.pending.targetId,
        targetName: target ? target.name : '',
        targetHand: parloirTargetHand,
      };
    } else if (game.pending.type === 'sewage') {
      const recipientId = game.pending.recipientByPlayer[viewerId] || null;
      const recipient = game.players.find((p) => p.id === recipientId);
      pendingView = {
        type: 'sewage',
        neededIds: game.pending.orderedIds,
        readyIds: Object.keys(game.pending.choices),
        hasChosen: !!game.pending.choices[viewerId],
        chosenCardId: game.pending.choices[viewerId] || null,
        recipientName: recipient ? recipient.name : null,
      };
    }
  }

  const me = game.players.find((p) => p.id === viewerId);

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
    loserId: game.loserId,
    loseReason: game.loseReason,
    droppedSoapCard: game.droppedSoapCard,
    revealEvent: game.revealEvent,
    lastEvent: game.lastEvent,
    pending: pendingView,
    logs: game.logs.slice(-25),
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
      // reveal all remaining cards once the round ends so everyone sees where the soaps were!
      revealedEndHand: game.status === 'finished' ? p.hand : null,
    })),
    cardCatalog: CARD_TYPES,
  };
}

// smart bot decision logic for solo testing or filling empty seats
function computeBotMove(game) {
  if (game.status !== 'playing') return null;

  if (game.pending && game.pending.type === 'sewage') {
    const botId = game.pending.orderedIds.find((id) => {
      const p = game.players.find((pl) => pl.id === id);
      return p && p.isBot && !game.pending.choices[id];
    });
    if (!botId) return null;
    const bot = game.players.find((p) => p.id === botId);
    const soap = bot.hand.find((c) => c.type === 'soap');
    const pick = soap || bot.hand[0];
    return { action: 'sewage', playerId: bot.id, cardId: pick.id };
  }

  if (game.pending && game.pending.type === 'parloir') {
    const bot = game.players.find((p) => p.id === game.pending.actorId);
    if (!bot || !bot.isBot) return null;
    const target = game.players.find((p) => p.id === game.pending.targetId);
    if (!target || bot.hand.length === 0 || target.hand.length === 0) {
      return { action: 'parloir', playerId: bot.id, payload: { skipSwap: true } };
    }
    const soapToGive = bot.hand.find((c) => c.type === 'soap');
    const niceToTake = target.hand.find((c) => c.type !== 'soap');
    if (soapToGive && niceToTake) {
      return {
        action: 'parloir',
        playerId: bot.id,
        payload: { giveCardId: soapToGive.id, takeCardId: niceToTake.id },
      };
    }
    return { action: 'parloir', playerId: bot.id, payload: { skipSwap: true } };
  }

  const current = game.players[game.turnIndex];
  if (!current || !current.isBot) return null;

  const nonSoaps = current.hand.filter((c) => c.type !== 'soap');
  const soaps = current.hand.filter((c) => c.type === 'soap');
  const otherActive = game.players.filter((p) => p.id !== current.id && p.hand.length > 0);
  const safeTargets = game.players.filter((p) => p.id !== current.id && p.hand.length === 0);

  if (nonSoaps.length === 0) {
    return { action: 'play', playerId: current.id, payload: { cardId: soaps[0].id } };
  }

  // prioritize dragging back a safe player if holding a lawyer
  const lawyer = nonSoaps.find((c) => c.type === 'lawyer');
  if (lawyer && safeTargets.length > 0 && game.deck.length > 0) {
    const victim = safeTargets[Math.floor(Math.random() * safeTargets.length)];
    return { action: 'play', playerId: current.id, payload: { cardId: lawyer.id, targetId: victim.id } };
  }

  // if holding a soap, prioritize dumping it via snitch, smokes, gun, or parloir
  if (soaps.length > 0 && otherActive.length > 0) {
    const passer = nonSoaps.find((c) => ['snitch', 'smokes', 'gun', 'parloir'].includes(c.type));
    if (passer) {
      const sortedTargets = [...otherActive].sort((a, b) => a.hand.length - b.hand.length);
      const victim = sortedTargets[0];
      return {
        action: 'play',
        playerId: current.id,
        payload: {
          cardId: passer.id,
          targetId: victim.id,
          chosenCardId: soaps[0].id,
        },
      };
    }
  }

  // pick a card that doesn't accidentally dump our safe hand with gun
  let chosen =
    nonSoaps.find((c) => c.type === 'tunnel') ||
    nonSoaps.find((c) => !['gun', 'lawyer'].includes(c.type)) ||
    nonSoaps[0];

  const payload = { cardId: chosen.id };
  const remaining = current.hand.filter((c) => c.id !== chosen.id);

  if (chosen.type === 'lawyer' && safeTargets.length > 0) {
    payload.targetId = safeTargets[0].id;
  } else if (otherActive.length > 0) {
    // target player closest to escaping!
    const sorted = [...otherActive].sort((a, b) => a.hand.length - b.hand.length);
    payload.targetId = sorted[0].id;
  }

  if (['snitch', 'smokes'].includes(chosen.type) && remaining.length > 0) {
    const gift = remaining.find((c) => c.type === 'soap') || remaining[0];
    payload.chosenCardId = gift.id;
  } else if (chosen.type === 'tunnel') {
    const remainingNonSoaps = remaining.filter((c) => c.type !== 'soap');
    if (soaps.length === 0 || remainingNonSoaps.length >= 2) {
      const dumpable = remainingNonSoaps[0];
      if (dumpable) payload.chosenCardId = dumpable.id;
    }
  }

  return { action: 'play', playerId: current.id, payload };
}

module.exports = {
  createGame,
  canPlayCard,
  playCard,
  resolveParloir,
  submitSewageChoice,
  serializeGameForPlayer,
  computeBotMove,
};
