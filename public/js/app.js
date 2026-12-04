import { getCardArtSvg, getCardBackSvg } from './art.js';
import { sfx } from './sound.js';

const socket = window.io();

const AVATARS = ['🧼', '🪒', '⛓️', '🦆', '🪠', '🚬', '👨‍⚖️', '🚨', '🧽', '🐀'];

const STATIC_CATALOG = [
  { type: 'soap', name: 'Savonnette', category: 'danger', badge: 'DANGER FATAL', effectText: 'Jouable uniquement en dernier recours. Si tu la poses, tu perds immédiatement !', quote: '« Houston, on a glissé. »' },
  { type: 'lawyer', name: 'Avocat', category: 'special', badge: 'COUP DE MAÎTRE', effectText: 'Cible un joueur « En sécurité » : il revient en jeu et pioche 5 cartes !', quote: '« Vice de procédure ! Retour en cellule. »' },
  { type: 'snitch', name: 'Balance', category: 'exchange', badge: 'TRAHISON', effectText: 'Glisse secrètement 1 carte de ta main à un adversaire.', quote: '« C’est pas à moi chef, c’est à lui ! »' },
  { type: 'easy_prey', name: 'Proie facile', category: 'attack', badge: 'COUP BAS', effectText: 'Choisis un adversaire : il pioche 2 cartes.', quote: '« Tiens le bleu, porte mes plateaux. »' },
  { type: 'smokes', name: 'Clopes', category: 'exchange', badge: 'TROC LOUCHE', effectText: 'Donne 1 carte de ta main à un adversaire contre 1 carte au hasard de la sienne.', quote: '« Deux mentholées contre ta carte… »' },
  { type: 'gun', name: 'Flingue', category: 'attack', badge: 'BRAQUAGE', effectText: 'Échange toute ta main avec celle d’un adversaire (sans effet si ta main est vide).', quote: '« Tes cartes ou ton flan au caramel ! »' },
  { type: 'sewage', name: "Remontée d'égouts", category: 'chaos', badge: 'PANIQUE', effectText: 'Tous les joueurs en lice passent 1 carte de leur choix à leur voisin.', quote: '« Alerte marée brune au bloc D ! »' },
  { type: 'maton', name: 'Maton corrompu', category: 'tactic', badge: 'CONTRE-SENS', effectText: 'Inverse le sens du jeu et le joueur suivant pioche 1 carte.', quote: '« Vingt balles et je change le sens de la ronde. »' },
  { type: 'tunnel', name: "Tunnel d'évasion", category: 'tactic', badge: 'CAVALE', effectText: 'Défausse gratuitement 1 autre carte de ta main (hors Savonnette !).', quote: '« Six ans avec une cuillère en plastique… »' },
  { type: 'shank', name: 'Coup de surin', category: 'attack', badge: 'EMBUSCADE', effectText: 'Choisis un adversaire : il pioche 1 carte et c’est immédiatement à lui de jouer !', quote: '« À toi l’honneur, mon ami ! »' },
  { type: 'parloir', name: 'Parloir', category: 'exchange', badge: 'ESPIONNAGE', effectText: 'Regarde la main d’un adversaire et échange, si tu veux, 1 carte précise avec lui.', quote: '« Cinq minutes derrière la vitre… »' },
  { type: 'alibi', name: 'Alibi béton', category: 'tactic', badge: 'PROFIL BAS', effectText: 'Pose cette carte tranquillement sans faire de vagues.', quote: '« J’étais à l’atelier macramé, chef ! »' },
  { type: 'strip_search', name: 'Fouille au corps', category: 'attack', badge: 'COULOIR DE LA MORT', effectText: 'Révèle la main d’un adversaire à tous ! Il pioche 1 carte par Savonnette trouvée (min. 1).', quote: '« Toussez deux fois et videz vos poches ! »' },
  { type: 'last_meal', name: 'Dernier repas', category: 'attack', badge: 'COULOIR DE LA MORT', effectText: 'Choisis un adversaire : il pioche 3 cartes d’un coup !', quote: '« Double ration de fayots ! »' },
  { type: 'electric_chair', name: 'La chaise électrique', category: 'chaos', badge: 'COULOIR DE LA MORT', effectText: 'Toutes les mains des joueurs en lice sont mélangées et redistribuées.', quote: '« BZZZZT ! Vous avez oublié de mouiller l’éponge ! »' },
  { type: 'solitary', name: 'Au trou', category: 'attack', badge: 'COULOIR DE LA MORT', effectText: 'Un adversaire passe son prochain tour et reçoit 1 carte au hasard de ta main.', quote: '« Trente jours à l’ombre ! »' },
  { type: 'director', name: 'Le Directeur', category: 'special', badge: 'CARTE PROMO', effectText: 'Tous les autres joueurs en lice piochent 2 cartes chacun !', quote: '« Silence dans les rangs, tout le monde trinque ! »' },
];

const state = {
  token: localStorage.getItem('savon_token') || '',
  name: localStorage.getItem('savon_name') || '',
  avatar: localStorage.getItem('savon_avatar') || '🧼',
  room: null,
  draft: null,
  parloirPick: { giveCardId: null, takeCardId: null },
  lastSeenRevealId: null,
  lastTurnKey: null,
  lastGameStatus: null,
  gameoverHidden: false,
  tauntTimers: {},
};

const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const wrap = $('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(screenId).classList.add('active');
}

function saveProfile() {
  const rawName = $('input-name').value.trim();
  if (rawName) {
    state.name = rawName;
    localStorage.setItem('savon_name', rawName);
  }
  localStorage.setItem('savon_avatar', state.avatar);
}

function initBubbles() {
  const wrap = $('bg-bubbles');
  for (let i = 0; i < 18; i++) {
    const b = document.createElement('span');
    b.className = 'bubble-dot';
    const size = 14 + Math.random() * 34;
    b.style.width = `${size}px`;
    b.style.height = `${size}px`;
    b.style.left = `${Math.random() * 100}%`;
    b.style.animationDuration = `${9 + Math.random() * 12}s`;
    b.style.animationDelay = `${Math.random() * 10}s`;
    wrap.appendChild(b);
  }
}

function initAvatarPicker() {
  const picker = $('avatar-picker');
  picker.innerHTML = AVATARS.map(
    (av) =>
      `<button type="button" class="avatar-choice ${av === state.avatar ? 'selected' : ''}" data-avatar="${av}">${av}</button>`
  ).join('');

  picker.addEventListener('click', (e) => {
    const btn = e.target.closest('.avatar-choice');
    if (!btn) return;
    state.avatar = btn.dataset.avatar;
    sfx.pop();
    picker.querySelectorAll('.avatar-choice').forEach((el) => {
      el.classList.toggle('selected', el.dataset.avatar === state.avatar);
    });
  });
}

function renderCardHtml(card, extraClasses = '', lockRibbon = '') {
  return `
    <div class="game-card cat-${esc(card.category)} ${extraClasses}" data-card-id="${esc(card.id || '')}">
      <div class="card-header">
        <span class="card-badge">${esc(card.badge || '')}</span>
        <span class="card-title">${esc(card.name)}</span>
      </div>
      <div class="card-art">
        ${getCardArtSvg(card.type, card.variant || 0)}
      </div>
      ${lockRibbon ? `<span class="card-lock-ribbon">${esc(lockRibbon)}</span>` : ''}
      <div class="card-body">
        <div class="card-effect">${esc(card.effectText)}</div>
        ${card.quote ? `<div class="card-quote">${esc(card.quote)}</div>` : ''}
      </div>
    </div>
  `;
}

function populateRulesGallery() {
  const gallery = $('rules-card-gallery');
  gallery.innerHTML = STATIC_CATALOG.map((c, idx) => renderCardHtml({ ...c, id: `gal_${idx}`, variant: 0 })).join('');
}

// calculates what extra input a clicked card actually needs right now
function buildDraftForCard(card, game, meId) {
  const myHand = game.myHand || [];
  const remaining = myHand.filter((c) => c.id !== card.id);
  const otherActive = game.players.filter((p) => p.id !== meId && p.cardCount > 0);
  const safeOpponents = game.players.filter((p) => p.id !== meId && p.isSafe);

  const draft = {
    cardId: card.id,
    card,
    needsTarget: false,
    validTargets: [],
    needsOwnCard: false,
    optionalOwnCard: false,
    validOwnCards: [],
    targetId: null,
    chosenCardId: null,
    effectIgnored: false,
  };

  if (card.type === 'lawyer') {
    if (safeOpponents.length > 0) {
      draft.needsTarget = true;
      draft.validTargets = safeOpponents;
      if (safeOpponents.length === 1) draft.targetId = safeOpponents[0].id;
    } else {
      draft.effectIgnored = true;
    }
  } else if (['easy_prey', 'shank', 'strip_search', 'last_meal', 'solitary'].includes(card.type)) {
    if (otherActive.length > 0) {
      draft.needsTarget = true;
      draft.validTargets = otherActive;
      if (otherActive.length === 1) draft.targetId = otherActive[0].id;
    } else {
      draft.effectIgnored = true;
    }
  } else if (['gun', 'parloir'].includes(card.type)) {
    if (remaining.length > 0 && otherActive.length > 0) {
      draft.needsTarget = true;
      draft.validTargets = otherActive;
      if (otherActive.length === 1) draft.targetId = otherActive[0].id;
    } else {
      draft.effectIgnored = true;
    }
  } else if (['snitch', 'smokes'].includes(card.type)) {
    if (remaining.length > 0 && otherActive.length > 0) {
      draft.needsTarget = true;
      draft.validTargets = otherActive;
      draft.needsOwnCard = true;
      draft.validOwnCards = remaining;
      if (otherActive.length === 1) draft.targetId = otherActive[0].id;
      if (remaining.length === 1) draft.chosenCardId = remaining[0].id;
    } else {
      draft.effectIgnored = true;
    }
  } else if (card.type === 'tunnel') {
    const nonSoaps = remaining.filter((c) => c.type !== 'soap');
    if (nonSoaps.length > 0) {
      draft.optionalOwnCard = true;
      draft.validOwnCards = nonSoaps;
    }
  }

  return draft;
}

function isDraftReady(draft) {
  if (!draft) return false;
  if (draft.needsTarget && !draft.targetId) return false;
  if (draft.needsOwnCard && !draft.chosenCardId) return false;
  return true;
}

function sendPlayDraft() {
  if (!state.draft || !isDraftReady(state.draft)) return;
  const payload = {
    cardId: state.draft.cardId,
    targetId: state.draft.targetId || undefined,
    chosenCardId: state.draft.chosenCardId || undefined,
  };
  socket.emit('play_card', payload, (res) => {
    if (res && !res.ok) {
      showToast(res.error || 'Action impossible.');
    } else {
      state.draft = null;
    }
  });
}

function renderLobby() {
  const { room } = state;
  if (!room) return;

  const isHost = room.hostId === room.meId;
  $('lobby-code').textContent = room.code;
  $('lobby-count').textContent = String(room.lobbyPlayers.length);

  $('lobby-players').innerHTML = room.lobbyPlayers
    .map((p) => {
      const crown = p.id === room.hostId ? '👑 ' : '';
      const meTag = p.id === room.meId ? ' <span class="mini-badge badge-cards">Toi</span>' : '';
      const botTag = p.isBot ? ' <span class="mini-badge badge-cards">Bot</span>' : '';
      const lossTag = p.losses > 0 ? ` <span class="mini-badge badge-loss">🧼 ${p.losses}</span>` : '';
      const offlineTag = !p.connected && !p.isBot ? ' <span class="mini-badge badge-offline">Hors-ligne</span>' : '';
      const canRemove = isHost && p.id !== room.meId;

      return `
        <div class="lobby-player-row">
          <div class="lobby-player-left">
            <span class="lobby-avatar">${esc(p.avatar)}</span>
            <span>${crown}${esc(p.name)}${meTag}${botTag}${lossTag}${offlineTag}</span>
          </div>
          ${
            canRemove
              ? `<button class="btn btn-ghost btn-sm js-kick" data-id="${esc(p.id)}">Retirer</button>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  $('host-bot-row').classList.toggle('hidden', !isHost || room.lobbyPlayers.length >= 8);

  const deathRowChk = $('opt-deathrow');
  const directorChk = $('opt-director');
  deathRowChk.checked = !!room.settings.includeDeathRow;
  directorChk.checked = !!room.settings.includeDirector;
  deathRowChk.disabled = !isHost;
  directorChk.disabled = !isHost;

  const startBtn = $('btn-start-game');
  startBtn.classList.toggle('hidden', !isHost);
  startBtn.disabled = room.lobbyPlayers.length < 2;
  startBtn.textContent =
    room.lobbyPlayers.length < 2
      ? 'Il faut au moins 2 joueurs (ou ajoute un Bot)'
      : `🚿 OUVRIR LES DOUCHES (${room.lobbyPlayers.length} joueurs)`;

  $('guest-waiting-msg').classList.toggle('hidden', isHost);
}

function renderOpponents(room, game) {
  const bar = $('opponents-bar');
  const players = game.players;
  const myIdx = players.findIndex((p) => p.id === room.meId);

  // arrange seats clockwise starting from the player on my left
  const orderedOpponents = [];
  if (myIdx === -1) {
    orderedOpponents.push(...players);
  } else {
    for (let i = 1; i < players.length; i++) {
      orderedOpponents.push(players[(myIdx + i) % players.length]);
    }
  }

  const isHost = room.hostId === room.meId;

  bar.innerHTML = orderedOpponents
    .map((p) => {
      const lobbyMeta = room.lobbyPlayers.find((lp) => lp.id === p.id);
      const connected = lobbyMeta ? lobbyMeta.connected : true;
      const losses = lobbyMeta ? lobbyMeta.losses : 0;
      const isTurn = game.status === 'playing' && game.turnPlayerId === p.id;
      const starterTag = game.starterId === p.id ? '<span class="mini-badge badge-loss" title="1er joueur">🍑</span>' : '';

      const fanCount = Math.min(p.cardCount, 7);
      const fanHtml = Array.from({ length: fanCount }, () => '<span class="mini-back"></span>').join('');

      return `
        <div class="opponent-card ${isTurn ? 'active-turn' : ''} ${p.isSafe ? 'is-safe' : ''}" data-player-box="${esc(p.id)}">
          <div class="opp-top">
            <span class="opp-avatar">${esc(p.avatar)}</span>
            <span class="opp-name">${esc(p.name)}</span>
          </div>
          <div class="opp-badges">
            ${
              p.isSafe
                ? '<span class="mini-badge badge-safe">🛡️ EN SÉCURITÉ</span>'
                : `<span class="mini-badge badge-cards">🃏 ${p.cardCount} carte${p.cardCount > 1 ? 's' : ''}</span>`
            }
            ${isTurn ? '<span class="mini-badge badge-turn">À SON TOUR</span>' : ''}
            ${p.skipped ? '<span class="mini-badge badge-skip">⛓️ AU TROU</span>' : ''}
            ${starterTag}
            ${losses > 0 ? `<span class="mini-badge badge-loss">🧼 ${losses}</span>` : ''}
            ${!connected && !p.isBot ? '<span class="mini-badge badge-offline">⚡ Déco</span>' : ''}
            ${
              isHost && !connected && !p.isBot
                ? `<button class="btn btn-ghost btn-sm js-bot-takeover" data-id="${esc(p.id)}" style="padding:2px 7px;font-size:0.7rem;">🤖 Bot</button>`
                : ''
            }
          </div>
          ${!p.isSafe ? `<div class="mini-fan">${fanHtml}</div>` : ''}
        </div>
      `;
    })
    .join('');
}

function renderPilesAndLogs(game) {
  const deckEl = $('draw-pile-visual');
  if (game.deckCount > 0) {
    const layers = Math.min(3, game.deckCount);
    deckEl.innerHTML = Array.from(
      { length: layers },
      (_, i) =>
        `<div class="back-card-layer" style="transform: translate(${i * 3}px, ${-i * 3}px);">${getCardBackSvg()}</div>`
    ).join('');
    $('deck-count').textContent = `${game.deckCount} carte${game.deckCount > 1 ? 's' : ''}`;
  } else {
    deckEl.innerHTML = `<div class="empty-pile-box">Pioche vide<br/>(pas de remélange)</div>`;
    $('deck-count').textContent = '0 carte';
  }

  const discardEl = $('discard-pile-visual');
  if (game.topDiscard) {
    discardEl.innerHTML = renderCardHtml(game.topDiscard);
  } else {
    discardEl.innerHTML = `<div class="empty-pile-box" style="width:186px;height:266px;">Aucune carte jouée<br/>🚿</div>`;
  }

  const logList = $('log-list');
  logList.innerHTML = game.logs
    .slice()
    .reverse()
    .map((l) => `<div class="log-entry ${esc(l.kind)}">${esc(l.text)}</div>`)
    .join('');
}

function renderActionPanel(room, game) {
  const panel = $('action-panel');
  panel.className = 'action-panel';

  const meInGame = game.players.find((p) => p.id === room.meId);
  if (!meInGame) {
    panel.innerHTML = `<div class="prompt-text">👀 Manche en cours — Tu entreras dans la douche dès la prochaine manche !</div>`;
    return;
  }

  if (game.status === 'finished') {
    const loser = game.players.find((p) => p.id === game.loserId);
    panel.innerHTML = `
      <div class="prompt-text">💀 Manche terminée ! ${loser ? esc(loser.name) : ''} a perdu !</div>
      <button id="btn-reopen-gameover" class="btn btn-pink btn-sm">Voir le bilan</button>
    `;
    const reopen = $('btn-reopen-gameover');
    if (reopen) {
      reopen.onclick = () => {
        state.gameoverHidden = false;
        renderGameOverModal(room, game);
      };
    }
    return;
  }

  // simultaneous sewage pass
  if (game.pending && game.pending.type === 'sewage') {
    panel.classList.add('sewage-glow');
    const { neededIds, readyIds, hasChosen, recipientName } = game.pending;
    if (!neededIds.includes(room.meId)) {
      panel.innerHTML = `<div class="prompt-text">🛡️ Tu es au sec pendant la remontée d'égouts (${readyIds.length}/${neededIds.length} prêts)…</div>`;
    } else if (hasChosen) {
      panel.innerHTML = `<div class="prompt-text">🚽 Carte prête ! En attente des autres détenus (${readyIds.length}/${neededIds.length})…</div>`;
    } else {
      panel.innerHTML = `<div class="prompt-text">🚽 REMONTÉE D'ÉGOUTS ! Clique sur 1 carte de ta main pour la refiler à <strong>${esc(recipientName)}</strong> !</div>`;
    }
    return;
  }

  // parloir in progress
  if (game.pending && game.pending.type === 'parloir') {
    panel.innerHTML = `<div class="prompt-text">☎️ ${esc(game.pending.actorName)} inspecte la main de ${esc(game.pending.targetName)} au Parloir…</div>`;
    return;
  }

  if (meInGame.isSafe) {
    panel.innerHTML = `<div class="prompt-text" style="color:#4ade80;">🛡️ TU ES EN SÉCURITÉ ! Plus personne ne peut te toucher… sauf un Avocat !</div>`;
    return;
  }

  const isMyTurn = game.turnPlayerId === room.meId;
  if (!isMyTurn) {
    const current = game.players.find((p) => p.id === game.turnPlayerId);
    panel.innerHTML = `<div class="prompt-text">⏳ Au tour de <strong>${current ? esc(current.name) : '…'}</strong></div>`;
    return;
  }

  panel.classList.add('my-turn-glow');

  if (!state.draft) {
    const onlySoaps = game.myHand.every((c) => c.type === 'soap');
    panel.innerHTML = `
      <div class="prompt-text">
        ${
          onlySoaps
            ? '😱 DERNIER RECOURS… Tu n’as plus que des Savonnettes en main !'
            : '🟢 C’EST TON TOUR ! Sélectionne une carte à jouer.'
        }
      </div>
    `;
    return;
  }

  const d = state.draft;
  const targetButtons = d.needsTarget
    ? `<div class="target-pills">
        <span style="font-size:0.82rem;font-weight:700;color:#bae6fd;">Cible :</span>
        ${d.validTargets
          .map(
            (t) =>
              `<button type="button" class="target-pill ${d.targetId === t.id ? 'selected' : ''}" data-pick-target="${esc(t.id)}">${esc(t.avatar)} ${esc(t.name)}</button>`
          )
          .join('')}
      </div>`
    : '';

  let hint = `Carte choisie : <strong>${esc(d.card.name)}</strong>`;
  if (d.effectIgnored) {
    hint += ` <span style="color:#fde047;">(Aucune cible valide — sera jouée sans effet)</span>`;
  } else if (d.needsOwnCard && !d.chosenCardId) {
    hint += ` — <span style="color:#fde047;">Clique maintenant sur la 2ᵉ carte de ta main à utiliser !</span>`;
  } else if (d.optionalOwnCard) {
    const extraCard = game.myHand.find((c) => c.id === d.chosenCardId);
    hint += extraCard
      ? ` + défausse bonus : <strong>${esc(extraCard.name)}</strong>`
      : ` <span style="color:#bae6fd;">(Optionnel : clique une autre carte non-Savonnette pour la jeter aussi)</span>`;
  }

  panel.innerHTML = `
    <div>
      <div class="prompt-text">${hint}</div>
      ${targetButtons}
    </div>
    <div class="target-pills">
      <button id="btn-confirm-play" class="btn btn-pink btn-sm" ${isDraftReady(d) ? '' : 'disabled'}>
        ${d.card.type === 'soap' ? '🧼 Lâcher la Savonnette…' : '🔥 Jouer la carte'}
      </button>
      <button id="btn-cancel-draft" class="btn btn-ghost btn-sm">Annuler</button>
    </div>
  `;

  panel.querySelectorAll('[data-pick-target]').forEach((btn) => {
    btn.onclick = () => {
      state.draft.targetId = btn.dataset.pickTarget;
      sfx.pop();
      renderActionPanel(room, game);
    };
  });

  $('btn-confirm-play').onclick = () => sendPlayDraft();
  $('btn-cancel-draft').onclick = () => {
    state.draft = null;
    renderGame();
  };
}

function renderMyZone(room, game) {
  const me = game.players.find((p) => p.id === room.meId);
  const lobbyMe = room.lobbyPlayers.find((p) => p.id === room.meId);
  const statusEl = $('my-status-bar');

  if (!me) {
    statusEl.innerHTML = `<span>${esc(state.avatar)} ${esc(state.name)} (Spectateur jusqu'à la prochaine manche)</span>`;
    $('my-hand').innerHTML = '';
    return;
  }

  const losses = lobbyMe ? lobbyMe.losses : 0;
  statusEl.setAttribute('data-player-box', me.id);
  statusEl.innerHTML = `
    <span>${esc(me.avatar)} ${esc(me.name)}</span>
    ${me.isSafe ? '<span class="mini-badge badge-safe">🛡️ EN SÉCURITÉ</span>' : ''}
    ${me.skipped ? '<span class="mini-badge badge-skip">⛓️ AU TROU</span>' : ''}
    ${game.starterId === me.id ? '<span class="mini-badge badge-loss">🍑 Plus belles fesses</span>' : ''}
    ${losses > 0 ? `<span class="mini-badge badge-loss">🧼 ${losses} défaite${losses > 1 ? 's' : ''}</span>` : ''}
  `;

  const handEl = $('my-hand');
  const isMyTurn = game.status === 'playing' && game.turnPlayerId === room.meId && !game.pending;
  const inSewagePick =
    game.status === 'playing' &&
    game.pending &&
    game.pending.type === 'sewage' &&
    game.pending.neededIds.includes(room.meId) &&
    !game.pending.hasChosen;

  const hasNonSoap = game.myHand.some((c) => c.type !== 'soap');

  if (game.myHand.length === 0) {
    handEl.innerHTML = `<div class="waiting-note" style="margin:auto;border:2px solid #22c55e;color:#86efac;background:rgba(34,197,94,0.12);">🚿 Mains vides ! Tu es tranquille au sec… tant qu’aucun Avocat ne débarque !</div>`;
    return;
  }

  handEl.innerHTML = game.myHand
    .map((card) => {
      const classes = [];
      let ribbon = '';

      if (isMyTurn || inSewagePick) classes.push('interactive');

      if (card.type === 'soap') {
        if (hasNonSoap && !inSewagePick && !(state.draft && state.draft.needsOwnCard)) {
          classes.push('soap-locked');
          ribbon = '🔒 Dernier recours';
        } else if (isMyTurn && !hasNonSoap) {
          classes.push('soap-panic');
          ribbon = '😱 DERNIER RECOURS';
        }
      }

      if (state.draft) {
        if (state.draft.cardId === card.id) classes.push('selected-main');
        if (state.draft.chosenCardId === card.id) classes.push('selected-secondary');
      }
      if (game.pending && game.pending.chosenCardId === card.id) {
        classes.push('selected-main');
      }

      return renderCardHtml(card, classes.join(' '), ribbon);
    })
    .join('');
}

function renderParloirModal(room, game) {
  const modal = $('modal-parloir');
  const isActor =
    game.status === 'playing' &&
    game.pending &&
    game.pending.type === 'parloir' &&
    game.pending.actorId === room.meId &&
    Array.isArray(game.pending.targetHand);

  if (!isActor) {
    modal.classList.add('hidden');
    state.parloirPick = { giveCardId: null, takeCardId: null };
    return;
  }

  modal.classList.remove('hidden');
  $('parloir-target-name').textContent = game.pending.targetName;

  $('parloir-target-cards').innerHTML = game.pending.targetHand
    .map((c) =>
      renderCardHtml(
        c,
        `interactive ${state.parloirPick.takeCardId === c.id ? 'selected-main' : ''}`
      )
    )
    .join('');

  $('parloir-my-cards').innerHTML = game.myHand
    .map((c) =>
      renderCardHtml(
        c,
        `interactive ${state.parloirPick.giveCardId === c.id ? 'selected-secondary' : ''}`
      )
    )
    .join('');

  $('btn-parloir-swap').disabled = !(state.parloirPick.giveCardId && state.parloirPick.takeCardId);
}

function renderRevealModal(game) {
  const rev = game.revealEvent;
  if (!rev || rev.id === state.lastSeenRevealId) return;
  state.lastSeenRevealId = rev.id;
  sfx.zap();

  $('reveal-target-name').textContent = rev.targetName;
  $('reveal-summary-text').textContent =
    rev.soapsFound > 0
      ? `🚨 ${rev.actorName} a trouvé ${rev.soapsFound} Savonnette(s) cachée(s) !`
      : `${rev.actorName} a fouillé ${rev.targetName} : aucune Savonnette trouvée (1 carte de pénalité quand même).`;

  $('reveal-cards-list').innerHTML = rev.cards
    .map(
      (c) =>
        `<span class="reveal-card-pill ${c.type === 'soap' ? 'is-soap' : ''}">${
          c.type === 'soap' ? '🧼 ' : ''
        }${esc(c.name)}</span>`
    )
    .join('');

  $('modal-reveal').classList.remove('hidden');
}

function renderGameOverModal(room, game) {
  const modal = $('modal-gameover');
  if (game.status !== 'finished' || state.gameoverHidden) {
    modal.classList.add('hidden');
    return;
  }

  modal.classList.remove('hidden');
  const loser = game.players.find((p) => p.id === game.loserId);
  const isHost = room.hostId === room.meId;

  $('gameover-headline').textContent =
    game.loseReason === 'dropped_soap' ? '🧼 SAVONNETTE LÂCHÉE !' : '🚿 DERNIER SOUS LA DOUCHE !';

  $('gameover-loser-box').innerHTML = loser
    ? `${esc(loser.avatar)} <strong>${esc(loser.name)}</strong> ${
        game.loseReason === 'dropped_soap'
          ? 'a été forcé de lâcher sa Savonnette et PERD la manche !'
          : 'est le dernier détenu à ne pas s’être mis en sécurité et PERD la manche !'
      }`
    : 'Manche terminée !';

  $('gameover-dropped-card').innerHTML = game.droppedSoapCard ? renderCardHtml(game.droppedSoapCard) : '';

  $('gameover-standings').innerHTML = game.players
    .map((p) => {
      const lobbyP = room.lobbyPlayers.find((lp) => lp.id === p.id);
      const losses = lobbyP ? lobbyP.losses : 0;
      const isLoser = p.id === game.loserId;
      const endCards = (p.revealedEndHand || [])
        .map((c) => (c.type === 'soap' ? '🧼 Savonnette' : c.name))
        .join(', ');

      return `
        <div class="standing-row ${isLoser ? 'loser' : ''}">
          <div>
            <strong>${esc(p.avatar)} ${esc(p.name)}</strong>
            ${isLoser ? ' <span class="mini-badge badge-offline">💀 PERDANT</span>' : ' <span class="mini-badge badge-safe">😎 SURVIVANT</span>'}
            <div style="font-size:0.78rem;color:#9fb6c3;margin-top:2px;">
              ${endCards ? `En main : ${esc(endCards)}` : 'Mains vides (En sécurité)'}
            </div>
          </div>
          <span class="mini-badge badge-loss">🧼 Total défaites : ${losses}</span>
        </div>
      `;
    })
    .join('');

  $('btn-rematch').classList.toggle('hidden', !isHost);
  $('btn-back-lobby').classList.toggle('hidden', !isHost);
}

function renderGame() {
  const { room } = state;
  if (!room || !room.game) return;
  const game = room.game;

  $('game-code-text').textContent = room.code;
  $('direction-badge').textContent = game.direction === 1 ? '↻ Sens horaire' : '↺ Anti-horaire';
  $('btn-mute').textContent = sfx.muted ? '🔇' : '🔊';

  // clear draft if turn passed or card disappeared
  if (
    state.draft &&
    (game.turnPlayerId !== room.meId ||
      game.pending ||
      !game.myHand.some((c) => c.id === state.draft.cardId))
  ) {
    state.draft = null;
  }

  renderOpponents(room, game);
  renderPilesAndLogs(game);
  renderActionPanel(room, game);
  renderMyZone(room, game);
  renderParloirModal(room, game);
  renderRevealModal(game);
  renderGameOverModal(room, game);
}

function handleSoundTransitions(room) {
  const game = room.game;
  if (!game) {
    state.lastGameStatus = null;
    state.lastTurnKey = null;
    return;
  }

  if (game.status === 'finished' && state.lastGameStatus !== 'finished') {
    state.gameoverHidden = false;
    sfx.soapDrop();
  } else if (game.status === 'playing') {
    const turnKey = `${game.turnNumber}_${game.turnPlayerId}`;
    if (state.lastTurnKey && state.lastTurnKey !== turnKey) {
      if (game.lastEvent && game.lastEvent.type === 'lawyer') {
        sfx.lawyer();
      } else if (game.turnPlayerId === room.meId) {
        sfx.yourTurn();
      } else {
        sfx.cardPlay();
      }
    }
    state.lastTurnKey = turnKey;
  }
  state.lastGameStatus = game.status;
}

// SOCKET EVENTS
socket.on('room_state', (room) => {
  state.room = room;
  sessionStorage.setItem('savon_room_code', room.code);
  history.replaceState(null, '', `/?code=${room.code}`);

  handleSoundTransitions(room);

  if (!room.game) {
    switchScreen('screen-lobby');
    renderLobby();
  } else {
    switchScreen('screen-game');
    renderGame();
  }
});

socket.on('private_notice', ({ text }) => {
  showToast(text);
});

socket.on('taunt', ({ playerId, text }) => {
  sfx.pop();
  const box = document.querySelector(`[data-player-box="${CSS.escape(playerId)}"]`);
  if (!box) return;

  const existing = box.querySelector('.taunt-bubble');
  if (existing) existing.remove();

  const bubble = document.createElement('div');
  bubble.className = 'taunt-bubble';
  bubble.textContent = text;
  box.appendChild(bubble);

  clearTimeout(state.tauntTimers[playerId]);
  state.tauntTimers[playerId] = setTimeout(() => bubble.remove(), 3400);
});

socket.on('kicked', () => {
  state.room = null;
  sessionStorage.removeItem('savon_room_code');
  history.replaceState(null, '', '/');
  switchScreen('screen-home');
  showToast('Tu as été retiré du salon.');
});

// DOM LISTENERS
function bindEvents() {
  $('input-name').value = state.name;

  const params = new URLSearchParams(window.location.search);
  const urlCode = (params.get('code') || '').trim().toUpperCase();
  if (urlCode) $('input-code').value = urlCode.slice(0, 4);

  $('btn-create').onclick = () => {
    saveProfile();
    socket.emit('create_room', { name: state.name, avatar: state.avatar, token: state.token }, (res) => {
      if (!res || !res.ok) {
        showToast((res && res.error) || 'Impossible de créer le salon.');
        return;
      }
      state.token = res.token;
      localStorage.setItem('savon_token', res.token);
      sfx.pop();
    });
  };

  const doJoin = () => {
    saveProfile();
    const code = $('input-code').value.trim().toUpperCase();
    if (code.length < 3) {
      showToast('Entre le code de session à 4 caractères.');
      return;
    }
    socket.emit('join_room', { code, name: state.name, avatar: state.avatar, token: state.token }, (res) => {
      if (!res || !res.ok) {
        showToast((res && res.error) || 'Salon introuvable.');
        return;
      }
      state.token = res.token;
      localStorage.setItem('savon_token', res.token);
      sfx.pop();
      if (res.joinedMidGame) {
        showToast('Manche en cours : tu joueras dès la manche suivante !');
      }
    });
  };

  $('btn-join').onclick = doJoin;
  $('input-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doJoin();
  });

  const copyInviteLink = () => {
    if (!state.room) return;
    const url = `${window.location.origin}/?code=${state.room.code}`;
    navigator.clipboard.writeText(url);
    showToast(`Lien copié ! Envoie-le à tes amis (${state.room.code})`);
  };

  $('btn-copy-code').onclick = () => {
    if (!state.room) return;
    navigator.clipboard.writeText(state.room.code);
    showToast(`Code ${state.room.code} copié !`);
  };
  $('btn-copy-link').onclick = copyInviteLink;
  $('game-code-chip').onclick = copyInviteLink;

  const leaveCurrentRoom = () => {
    socket.emit('leave_room');
    state.room = null;
    state.draft = null;
    sessionStorage.removeItem('savon_room_code');
    history.replaceState(null, '', '/');
    switchScreen('screen-home');
  };

  $('btn-leave-lobby').onclick = leaveCurrentRoom;
  $('btn-leave-game').onclick = leaveCurrentRoom;

  $('opt-deathrow').onchange = (e) => {
    socket.emit('update_settings', { includeDeathRow: e.target.checked });
  };
  $('opt-director').onchange = (e) => {
    socket.emit('update_settings', { includeDirector: e.target.checked });
  };

  $('btn-add-bot').onclick = () => {
    socket.emit('add_bot', {}, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  };

  $('lobby-players').addEventListener('click', (e) => {
    const kickBtn = e.target.closest('.js-kick');
    if (kickBtn) {
      socket.emit('remove_player', { targetId: kickBtn.dataset.id });
    }
  });

  $('opponents-bar').addEventListener('click', (e) => {
    const botBtn = e.target.closest('.js-bot-takeover');
    if (botBtn) {
      socket.emit('remove_player', { targetId: botBtn.dataset.id });
    }
  });

  $('btn-start-game').onclick = () => {
    socket.emit('start_game', {}, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  };

  $('btn-rematch').onclick = () => {
    state.gameoverHidden = false;
    socket.emit('start_game');
  };

  $('btn-back-lobby').onclick = () => {
    socket.emit('back_to_lobby');
  };

  $('btn-hide-gameover').onclick = () => {
    state.gameoverHidden = true;
    $('modal-gameover').classList.add('hidden');
  };

  $('btn-mute').onclick = () => {
    const muted = sfx.toggleMute();
    $('btn-mute').textContent = muted ? '🔇' : '🔊';
  };

  // clicking cards in my hand
  $('my-hand').addEventListener('click', (e) => {
    const cardEl = e.target.closest('.game-card');
    if (!cardEl || !state.room || !state.room.game) return;

    const game = state.room.game;
    const cardId = cardEl.dataset.cardId;
    const card = game.myHand.find((c) => c.id === cardId);
    if (!card) return;

    // simultaneous sewage card selection
    if (
      game.status === 'playing' &&
      game.pending &&
      game.pending.type === 'sewage' &&
      game.pending.neededIds.includes(state.room.meId) &&
      !game.pending.hasChosen
    ) {
      sfx.cardPlay();
      socket.emit('sewage_choice', { cardId: card.id }, (res) => {
        if (res && !res.ok) showToast(res.error);
      });
      return;
    }

    if (game.status !== 'playing' || game.pending || game.turnPlayerId !== state.room.meId) return;

    // picking secondary card for snitch / smokes / tunnel
    if (state.draft && state.draft.cardId !== card.id && (state.draft.needsOwnCard || state.draft.optionalOwnCard)) {
      if (state.draft.optionalOwnCard && card.type === 'soap') {
        showToast('Impossible de jeter une Savonnette dans le Tunnel d’évasion !');
        return;
      }
      state.draft.chosenCardId = state.draft.chosenCardId === card.id ? null : card.id;
      sfx.pop();
      renderGame();
      return;
    }

    // clicking the already-selected card again confirms if ready
    if (state.draft && state.draft.cardId === card.id) {
      if (isDraftReady(state.draft)) {
        sendPlayDraft();
      } else {
        state.draft = null;
        renderGame();
      }
      return;
    }

    const hasNonSoap = game.myHand.some((c) => c.type !== 'soap');
    if (card.type === 'soap' && hasNonSoap) {
      showToast('Interdit de lâcher une Savonnette tant qu’il te reste une autre carte en main !');
      return;
    }

    state.draft = buildDraftForCard(card, game, state.room.meId);
    sfx.pop();
    renderGame();
  });

  // parloir card selection
  $('parloir-target-cards').addEventListener('click', (e) => {
    const el = e.target.closest('.game-card');
    if (!el) return;
    state.parloirPick.takeCardId = el.dataset.cardId;
    sfx.pop();
    renderParloirModal(state.room, state.room.game);
  });

  $('parloir-my-cards').addEventListener('click', (e) => {
    const el = e.target.closest('.game-card');
    if (!el) return;
    state.parloirPick.giveCardId = el.dataset.cardId;
    sfx.pop();
    renderParloirModal(state.room, state.room.game);
  });

  $('btn-parloir-swap').onclick = () => {
    socket.emit('parloir_action', state.parloirPick, (res) => {
      if (res && !res.ok) showToast(res.error);
      state.parloirPick = { giveCardId: null, takeCardId: null };
    });
  };

  $('btn-parloir-skip').onclick = () => {
    socket.emit('parloir_action', { skipSwap: true }, (res) => {
      if (res && !res.ok) showToast(res.error);
      state.parloirPick = { giveCardId: null, takeCardId: null };
    });
  };

  $('btn-close-reveal').onclick = () => {
    $('modal-reveal').classList.add('hidden');
  };

  // taunts
  document.querySelectorAll('.taunt-btn').forEach((btn) => {
    btn.onclick = () => {
      socket.emit('send_taunt', { text: btn.dataset.taunt });
    };
  });

  // rules modal
  const openRules = () => $('modal-rules').classList.remove('hidden');
  $('btn-open-rules-home').onclick = openRules;
  $('btn-open-rules-lobby').onclick = openRules;
  $('btn-open-rules-game').onclick = openRules;
  $('btn-close-rules').onclick = () => $('modal-rules').classList.add('hidden');

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.toggle('active', c.id === btn.dataset.tab));
    };
  });

  // auto-rejoin on refresh
  const savedCode = sessionStorage.getItem('savon_room_code');
  if (savedCode && state.token && (!urlCode || urlCode === savedCode)) {
    socket.emit('rejoin_room', { code: savedCode, token: state.token });
  }
}

initBubbles();
initAvatarPicker();
populateRulesGallery();
bindEvents();
