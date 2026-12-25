import { getCardArtHtml, getCardBackSvg, getAvatarSvg, getAvatarLabel } from './art.js';
import { sfx } from './sound.js';

const socket = window.io();

const AVATARS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];

const STATIC_CATALOG = [
  { type: 'soap', name: 'Savonnette (×7 base / +4 ext.)', category: 'soap', soapStamp: 'RAMASSE-MOI', effectText: 'Jouable uniquement en dernier recours. Si tu es forcé de la poser, tu perds immédiatement !', quote: '« Houston, on a glissé. »' },
  { type: 'easy_prey', name: 'Proie facile (×6)', category: 'plum', effectText: 'Piochez une carte.', quote: '« Un joli p’tit blanc comme toi dans une prison d’État… »' },
  { type: 'chain_gang', name: 'Chain Gang (×4)', category: 'plum', effectText: 'Piochez 2 cartes puis regardez-les, gardez-en une et donnez l’autre à un joueur.', quote: '« Tu seras toujours mon frère. »' },
  { type: 'sanitary_inspection', name: 'Inspection sanitaire (×2)', category: 'plum', effectText: 'Cherchez une carte Savonnette dans la pioche. Révélez-la et ajoutez-la à votre main. Puis, mélangez la pioche.', quote: '« On est venus, on a vu… »' },
  { type: 'jackhammer', name: 'Le Marteau-piqueur (×1)', category: 'plum', effectText: 'Piochez 3 cartes.', quote: '« Dieu aurait pitié, lui non ! »' },
  { type: 'oops', name: 'Oups ! (×1)', category: 'plum', effectText: 'Lorsque vous jouez cette carte, vous pouvez défausser une carte Savonnette de votre main sans perdre ni mettre fin au jeu.', quote: '« Oups, elle a glissé dans le siphon ! »' },
  { type: 'shank', name: 'Surin (×4)', category: 'red', effectText: 'Ciblez un autre joueur : ce dernier pioche 1 carte.', quote: '« Ça s’enfonce comme dans du beurre. »' },
  { type: 'gun', name: 'Flingue (×2)', category: 'red', effectText: 'Ciblez un autre joueur : ce dernier pioche 2 cartes.', quote: '« Une balle dit toujours la vérité. »' },
  { type: 'shotgun', name: 'Fusil à pompe (×1)', category: 'red', effectText: 'Ciblez un autre joueur : ce dernier pioche 3 cartes.', quote: '« Moi je ne vous reconnais aucune autorité ! »' },
  { type: 'snitch', name: 'Balance (×5)', category: 'blue', effectText: 'Donnez 1 carte de votre main à un autre joueur.', quote: '« Moi je suis le gars qui fait son boulot. »' },
  { type: 'double_agent', name: 'Agent double (×3)', category: 'blue', effectText: 'Donnez 1 ou 2 cartes de votre main à un autre joueur.', quote: '« Le FBI c’est comme les champignons… »' },
  { type: 'close_protection', name: 'Protection rapprochée (×1)', category: 'blue', effectText: 'Choisissez 1 à 3 cartes de votre main. Répartissez-les comme bon vous semble entre les autres joueurs.', quote: '« Protège cette entrée ! »' },
  { type: 'smokes', name: 'Clopes (×5)', category: 'khaki', effectText: 'Choisissez 1 carte de votre main : échangez-la avec une carte prise au hasard dans la main d’un autre joueur.', quote: '« Qu’allez-vous faire, m’inculper pour fumage ? »' },
  { type: 'drugs', name: 'Drogue (×4)', category: 'khaki', effectText: 'Choisissez 1 à 3 cartes de votre main. Échangez-les avec un autre joueur, en piochant le même nombre de cartes au hasard dans sa main.', quote: '« Il ne faut jamais tourner le dos à un drogué. »' },
  { type: 'big_boss', name: 'Big Boss (×1)', category: 'boss', effectText: 'Échangez toute votre main avec celle d’un autre joueur, quel que soit le nombre de cartes.', quote: '« C’est vous qui êtes enfermés avec moi ! »' },
  { type: 'cop', name: 'Flic (×4)', category: 'yellow', effectText: 'Choisissez un joueur (vous compris) : ce dernier passera son prochain tour.', quote: '« Vas-y, fais-moi plaisir ! »' },
  { type: 'lawyer', name: 'Avocat (×3 base / +1 ext.)', category: 'yellow', effectText: 'Ciblez un autre joueur qui n’a plus de cartes. Ce dernier pioche 5 nouvelles cartes et revient dans le jeu.', quote: '« La culpabilité, c’est un lourd fardeau. »' },
  { type: 'judge', name: 'Juge (×1)', category: 'yellow', effectText: 'Choisissez une carte dans la pioche et mélangez la pioche. Puis jouez immédiatement la carte choisie.', quote: '« Qu’est-il arrivé à votre nez ? — Je l’ai jugé. »' },
  { type: 'sewage', name: "Remontée d'égouts (×1)", category: 'indigo', effectText: 'Choisissez une carte dans la défausse et jouez-la immédiatement.', quote: '« J’ai des mains faites pour l’or… »' },
  { type: 'magic_ball', name: 'Boule magique (×1)', category: 'indigo', effectText: 'Choisissez un joueur (vous compris) : ce dernier mélange sa main dans la pioche. Puis, il pioche 5 cartes.', quote: '« Je ne lui prédis pas un grand avenir. »' },
  { type: 'death_row_guy', name: 'Condamné à mort (vivant) (×1)', category: 'indigo', effectText: 'Choisissez un joueur (vous compris) : tout le monde lui donne ses cartes Savonnette.', quote: '« T’as pas une gueule de porte-bonheur ! »' },
  { type: 'not_a_soap', name: 'Protection (×1)', category: 'indigo', effectText: 'Ceci n’est pas une savonnette. Placez une carte Savonnette de votre main face cachée sur le sommet de la pioche.', quote: '« Je n’ai confiance qu’en deux hommes… »' },
  { type: 'strip_search', name: 'Fouille au corps (×4 ext.)', category: 'teal', effectText: 'Volez une carte au hasard dans la main d’un autre joueur.', quote: '« Vous voulez un whisky ? — Juste un doigt. »' },
  { type: 'robin_fingers', name: 'Robin des Doigts (×1 ext.)', category: 'teal', effectText: 'Regardez la main d’un autre joueur et volez-lui une carte de votre choix.', quote: '« Des doigts de fée derrière les barreaux. »' },
  { type: 'last_meal', name: 'Dernier Repas (×1 ext.)', category: 'indigo', effectText: 'Annoncez une carte du jeu. Tous les joueurs ayant cette carte en main doivent vous en donner un exemplaire.', quote: '« Ce soir nous dînerons en enfer ! »' },
  { type: 'solitary', name: 'Au trou ! (×4 ext.)', category: 'red', effectText: 'Annulez l’effet d’une carte ! (y compris une Savonnette). Jouable immédiatement après une autre carte, même hors tour.', quote: '« Trente jours de mitard ! »' },
  { type: 'electric_chair', name: 'La Chaise électrique (×1 ext.)', category: 'hazard', effectText: 'Chaque joueur choisit un autre joueur et lui donne toutes ses Savonnettes (sauf celles reçues ce tour).', quote: '« Il a oublié de mouiller l’éponge… »' },
  { type: 'swiss_shank', name: 'Surin Suisse (×1 ext.)', category: 'indigo', effectText: 'Tout le monde pioche une carte.', quote: '« Deux fois plus de rapidité ! »' },
  { type: 'director', name: 'Le Directeur (×1 ext.)', category: 'yellow', effectText: 'Choisissez une carte dans la pioche et donnez-la à un autre joueur. Puis mélangez la pioche.', quote: '« Mettez votre confiance en Dieu… »' },
];

// sort by card family, soaps always last
const SORT_ORDER = { yellow: 1, blue: 2, khaki: 3, boss: 4, red: 5, plum: 6, teal: 7, indigo: 8, hazard: 8, soap: 9 };
const SPEED_CYCLE = ['slow', 'normal', 'fast'];
const SPEED_LABELS = { slow: 'Lent', normal: 'Normal', fast: 'Rapide' };

const state = {
  token: localStorage.getItem('savon_token') || '',
  name: localStorage.getItem('savon_name') || '',
  avatar: AVATARS.includes(localStorage.getItem('savon_avatar')) ? localStorage.getItem('savon_avatar') : 'p1',
  sortHand: localStorage.getItem('savon_sort') === '1',
  room: null,
  draft: null,
  hideHand: localStorage.getItem('savon_hide_hand') === '1',
  deckTrapped: false,
  lastTurnKey: null,
  lastGameStatus: null,
  lastAnimatedSeq: null,
  lastClickedCardPoint: null,
  trackedRound: null,
  knownHandIds: new Set(),
  freshCardIds: new Set(),
  calloutTimer: null,
  recapSeqShown: null,
  dismissedRecapSeq: null,
  recapOpenTimer: null,
  recapTickTimer: null,
  recapUnlockAt: 0,
  voteDeadlineLocal: 0,
  voteTickTimer: null,
  rouletteTimer: null,
  voteResolvedRound: null,
  gameoverHidden: false,
  gameOverUnlockAt: 0,
  gameOverTickTimer: null,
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
  setTimeout(() => el.remove(), 3800);
}

function closeAllGameModals() {
  clearRecapTimers();
  clearVoteTimers();
  state.recapSeqShown = null;
  state.dismissedRecapSeq = null;
  state.voteResolvedRound = null;
  state.gameoverHidden = false;
  $('modal-gameover').classList.add('hidden');
  $('modal-turn-recap').classList.add('hidden');
  $('modal-picker').classList.add('hidden');
  $('modal-butt-vote').classList.add('hidden');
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

function initAvatarPicker() {
  const picker = $('avatar-picker');
  picker.innerHTML = AVATARS.map(
    (av) =>
      `<button type="button" class="avatar-choice ${av === state.avatar ? 'selected' : ''}" data-avatar="${av}">${getAvatarSvg(av)}</button>`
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

function renderCardHtml(card, extraClasses = '', lockRibbon = '', freshLabel = '', inlineStyle = '') {
  const isSoap = card.type === 'soap';
  const category = isSoap ? 'soap' : card.category;
  const styleAttr = inlineStyle ? `style="${inlineStyle}"` : '';
  const ribbons = `
    ${freshLabel ? `<span class="card-fresh-ribbon ${isSoap ? 'fresh-soap' : ''}">${esc(freshLabel)}</span>` : ''}
    ${lockRibbon ? `<span class="card-lock-ribbon">${esc(lockRibbon)}</span>` : ''}`;

  // soap cards are full-bleed pink with the variant name stamped on the bar
  if (isSoap) {
    return `
      <div class="game-card cat-soap ${extraClasses}" data-card-id="${esc(card.id || '')}" title="${esc(card.effectText)}" ${styleAttr}>
        <div class="soap-full-bleed">
          ${getCardArtHtml('soap')}
          <span class="soap-top-pill">SAVONNETTE</span>
          <span class="soap-bar-stamp">${esc(card.soapStamp || 'SAVONNETTE')}</span>
          <span class="soap-bottom-rule">Dernier recours : si tu la poses, tu perds !</span>
        </div>
        ${ribbons}
      </div>
    `;
  }

  return `
    <div class="game-card cat-${esc(category)} ${extraClasses}" data-card-id="${esc(card.id || '')}" ${styleAttr}>
      <span class="card-title-tab" title="${esc(card.name)}">${esc(card.name)}</span>
      <div class="card-art">${getCardArtHtml(card.type)}</div>
      ${ribbons}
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

// UNO Animations
function getAnchorPoint(key) {
  let el = null;
  if (key === 'deck') el = $('draw-pile-visual');
  else if (key === 'discard') el = $('discard-pile-visual');
  else if (state.room && key === state.room.meId) el = $('my-hand');
  else if (key) el = document.querySelector(`[data-player-box="${CSS.escape(key)}"]`);

  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function spawnShockwave(point, color = '#ff5ca1') {
  const ring = document.createElement('div');
  ring.className = 'shockwave-ring';
  ring.style.left = `${point.x}px`;
  ring.style.top = `${point.y}px`;
  ring.style.borderColor = color;
  $('fx-layer').appendChild(ring);
  setTimeout(() => ring.remove(), 550);
}

function spawnFloatingDelta(point, label, cls = 'delta-draw') {
  const badge = document.createElement('div');
  badge.className = `floating-delta ${cls}`;
  badge.style.left = `${point.x}px`;
  badge.style.top = `${point.y}px`;
  badge.textContent = label;
  $('fx-layer').appendChild(badge);
  setTimeout(() => badge.remove(), 1400);
}

function showUnoCallout(text) {
  if (!text) return;
  const el = $('uno-callout');
  el.textContent = text;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';

  clearTimeout(state.calloutTimer);
  state.calloutTimer = setTimeout(() => el.classList.add('hidden'), 1450);
}

function pulsePlayerBox(playerId) {
  if (!playerId) return;
  const el = document.querySelector(`[data-player-box="${CSS.escape(playerId)}"]`);
  if (!el) return;
  el.classList.remove('target-pulse');
  void el.offsetWidth;
  el.classList.add('target-pulse');
}

function spawnFlyingCard({ from, to, faceCard = null, delay = 0, duration = 500, onArrive = null }) {
  setTimeout(() => {
    const node = document.createElement('div');
    node.className = 'flying-card';
    node.innerHTML = faceCard ? renderCardHtml(faceCard) : `<div class="flying-card-back">${getCardBackSvg()}</div>`;

    const sx = from.x - 56;
    const sy = from.y - 80;
    const ex = to.x - 56;
    const ey = to.y - 80;
    const mx = (sx + ex) / 2;
    const my = Math.min(sy, ey) - 48;

    $('fx-layer').appendChild(node);
    const anim = node.animate(
      [
        { transform: `translate(${sx}px, ${sy}px) scale(0.75) rotate(-14deg)`, opacity: 0.95 },
        { transform: `translate(${mx}px, ${my}px) scale(1.08) rotate(6deg)`, opacity: 1, offset: 0.52 },
        { transform: `translate(${ex}px, ${ey}px) scale(0.9) rotate(-2deg)`, opacity: 0.98 },
      ],
      { duration, easing: 'cubic-bezier(0.2, 0.88, 0.25, 1)', fill: 'forwards' }
    );

    anim.onfinish = () => {
      node.remove();
      if (typeof onArrive === 'function') onArrive();
    };
  }, delay);
}

function animateEventTransfers(room, ev) {
  if (!ev) return;
  if (ev.callout) showUnoCallout(ev.callout);
  if (ev.type === 'trap_deck') state.deckTrapped = true;
  if (ev.type === 'draw' || ev.type === 'judge_picked' || ev.type === 'director_done') state.deckTrapped = false;

  if (ev.type === 'skip' && ev.targetId) {
    setTimeout(() => {
      pulsePlayerBox(ev.targetId);
      spawnFloatingDelta(getAnchorPoint(ev.targetId), 'STOP !', 'delta-skip');
    }, 350);
  }

  if (!Array.isArray(ev.transfers)) return;
  let extraIdx = 0;

  for (const tr of ev.transfers) {
    if (tr.kind === 'play') {
      const fromPt =
        tr.from === room.meId && state.lastClickedCardPoint
          ? state.lastClickedCardPoint
          : getAnchorPoint(tr.from);
      const toPt = getAnchorPoint('discard');

      spawnFlyingCard({
        from: fromPt,
        to: toPt,
        faceCard: tr.card || null,
        delay: 0,
        duration: 440,
        onArrive: () => {
          sfx.cardPlay();
          spawnShockwave(toPt, '#ff5ca1');
          const stage = $('discard-pile-visual');
          stage.classList.remove('discard-impact');
          void stage.offsetWidth;
          stage.classList.add('discard-impact');
        },
      });
    } else if (tr.kind === 'to_deck') {
      const fromPt = getAnchorPoint(tr.from);
      const toPt = getAnchorPoint('deck');
      spawnFlyingCard({
        from: fromPt,
        to: toPt,
        faceCard: null,
        delay: 360,
        duration: 500,
        onArrive: () => {
          sfx.cardGive();
          spawnShockwave(toPt, '#facc15');
          spawnFloatingDelta(toPt, 'PIÉGÉE !', 'delta-skip');
        },
      });
    } else if (tr.kind === 'draw') {
      const count = Math.min(tr.count || 1, 5);
      const fromKey = tr.from === 'discard' ? 'discard' : 'deck';
      for (let i = 0; i < count; i++) {
        spawnFlyingCard({
          from: getAnchorPoint(fromKey),
          to: getAnchorPoint(tr.to),
          faceCard: null,
          delay: 360 + (extraIdx + i) * 120,
          duration: 480,
          onArrive: () => {
            sfx.cardDraw();
            pulsePlayerBox(tr.to);
            if (i === count - 1) {
              spawnFloatingDelta(getAnchorPoint(tr.to), `+${tr.count} carte${tr.count > 1 ? 's' : ''}`, 'delta-draw');
            }
          },
        });
      }
      extraIdx += count;
    } else if (tr.kind === 'give') {
      const count = Math.min(tr.count || 1, 4);
      for (let i = 0; i < count; i++) {
        spawnFlyingCard({
          from: getAnchorPoint(tr.from),
          to: getAnchorPoint(tr.to),
          faceCard: null,
          delay: 380 + (extraIdx + i) * 130,
          duration: 520,
          onArrive: () => {
            sfx.cardGive();
            pulsePlayerBox(tr.to);
            if (i === count - 1) {
              spawnFloatingDelta(
                getAnchorPoint(tr.to),
                `+${tr.count || 1} reçue${(tr.count || 1) > 1 ? 's' : ''}`,
                'delta-give'
              );
            }
          },
        });
      }
      extraIdx += count;
    }
  }

  state.lastClickedCardPoint = null;
}

// Draft builder for all authentic card types
function buildDraftForCard(card, game, meId) {
  const myHand = game.myHand || [];
  const remaining = myHand.filter((c) => c.id !== card.id);
  const otherActive = game.players.filter((p) => p.id !== meId && p.cardCount > 0);
  const safeOpponents = game.players.filter((p) => p.id !== meId && p.isSafe);
  const allActiveIfPlayed = game.players.filter((p) =>
    p.id === meId ? remaining.length > 0 : p.cardCount > 0
  );

  const draft = {
    cardId: card.id,
    card,
    needsTarget: false,
    validTargets: [],
    targetId: null,
    minOwnCards: 0,
    maxOwnCards: 0,
    onlySoaps: false,
    chosenCardIds: [],
    pickingOwnCards: false,
    isDistribute: false,
    distributeTargets: {},
    needsNamedType: false,
    namedType: null,
    effectIgnored: false,
  };

  switch (card.type) {
    case 'lawyer':
      if (safeOpponents.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = safeOpponents;
        if (safeOpponents.length === 1) draft.targetId = safeOpponents[0].id;
      } else draft.effectIgnored = true;
      break;

    case 'easy_prey':
    case 'jackhammer':
    case 'sanitary_inspection':
      if (game.deckCount === 0) draft.effectIgnored = true;
      break;

    case 'chain_gang':
      if (game.deckCount === 0) draft.effectIgnored = true;
      break;

    case 'shank':
    case 'gun':
    case 'shotgun':
    case 'strip_search':
    case 'robin_fingers':
    case 'director':
      if (otherActive.length > 0 && (card.type !== 'director' || game.deckCount > 0)) {
        draft.needsTarget = true;
        draft.validTargets = otherActive;
        if (otherActive.length === 1) draft.targetId = otherActive[0].id;
      } else draft.effectIgnored = true;
      break;

    case 'magic_ball':
    case 'death_row_guy': {
      const selfOrActive = game.players.filter((p) => p.id === meId || p.cardCount > 0);
      if (selfOrActive.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = selfOrActive;
        if (card.type === 'death_row_guy' && otherActive.length === 1) {
          draft.targetId = otherActive[0].id;
        } else if (selfOrActive.length === 1) {
          draft.targetId = selfOrActive[0].id;
        }
      } else draft.effectIgnored = true;
      break;
    }

    case 'big_boss':
      if (remaining.length > 0 && otherActive.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = otherActive;
        if (otherActive.length === 1) draft.targetId = otherActive[0].id;
      } else draft.effectIgnored = true;
      break;

    case 'cop':
      if (allActiveIfPlayed.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = allActiveIfPlayed;
        if (allActiveIfPlayed.length === 1) draft.targetId = allActiveIfPlayed[0].id;
      } else draft.effectIgnored = true;
      break;

    case 'snitch':
    case 'smokes':
      if (remaining.length > 0 && otherActive.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = otherActive;
        draft.minOwnCards = 1;
        draft.maxOwnCards = 1;
        if (otherActive.length === 1) draft.targetId = otherActive[0].id;
      } else draft.effectIgnored = true;
      break;

    case 'double_agent':
      if (remaining.length > 0 && otherActive.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = otherActive;
        draft.minOwnCards = 1;
        draft.maxOwnCards = Math.min(2, remaining.length);
        if (otherActive.length === 1) draft.targetId = otherActive[0].id;
      } else draft.effectIgnored = true;
      break;

    case 'drugs':
      if (remaining.length > 0 && otherActive.length > 0) {
        draft.needsTarget = true;
        draft.validTargets = otherActive;
        draft.minOwnCards = 1;
        const firstTarget = otherActive[0];
        draft.targetId = otherActive.length === 1 ? firstTarget.id : null;
        draft.maxOwnCards = Math.min(3, remaining.length);
      } else draft.effectIgnored = true;
      break;

    case 'close_protection':
      if (remaining.length > 0 && otherActive.length > 0) {
        draft.isDistribute = true;
        draft.validTargets = otherActive;
        draft.minOwnCards = 1;
        draft.maxOwnCards = Math.min(3, remaining.length);
      } else draft.effectIgnored = true;
      break;

    case 'oops':
    case 'not_a_soap': {
      const soaps = remaining.filter((c) => c.type === 'soap');
      if (soaps.length > 0) {
        draft.chosenCardIds = [soaps[0].id];
      } else draft.effectIgnored = true;
      break;
    }

    case 'last_meal':
      if (otherActive.length > 0) {
        draft.needsNamedType = true;
        draft.namedType = 'snitch';
      } else draft.effectIgnored = true;
      break;

    case 'judge':
      if (game.deckCount === 0) draft.effectIgnored = true;
      break;
  }

  return draft;
}

function getEffectiveMaxOwnCards(draft, game) {
  if (!draft) return 0;
  if (draft.card.type === 'drugs' && draft.targetId) {
    const t = game.players.find((p) => p.id === draft.targetId);
    if (t) return Math.min(draft.maxOwnCards, t.cardCount);
  }
  return draft.maxOwnCards;
}

function isStep1Ready(draft) {
  if (!draft) return false;
  if (draft.effectIgnored) return true;
  if (draft.needsTarget && !draft.targetId) return false;
  if (draft.needsNamedType && !draft.namedType) return false;
  return true;
}

function isDraftReady(draft, game) {
  if (!isStep1Ready(draft)) return false;
  if (draft.effectIgnored) return true;
  const maxAllowed = getEffectiveMaxOwnCards(draft, game);
  if (draft.minOwnCards > 0) {
    if (draft.chosenCardIds.length < draft.minOwnCards || draft.chosenCardIds.length > maxAllowed) {
      return false;
    }
  }
  if (draft.isDistribute && !draft.effectIgnored) {
    const validIds = new Set(draft.validTargets.map((t) => t.id));
    if (!draft.chosenCardIds.every((cid) => validIds.has(draft.distributeTargets[cid]))) {
      return false;
    }
  }
  return true;
}

function sendPlayDraft() {
  if (!state.draft || !state.room || !state.room.game) return;
  const game = state.room.game;
  if (!isDraftReady(state.draft, game)) {
    showToast('Sélection incomplète.');
    return;
  }
  if (!socket.connected) {
    showToast('Connexion perdue, reconnexion en cours…');
    return;
  }

  const confirmBtn = $('btn-picker-confirm');
  if (confirmBtn) confirmBtn.disabled = true;

  const d = state.draft;
  const cardNode = document.querySelector(`#my-hand [data-card-id="${CSS.escape(d.cardId)}"]`);
  if (cardNode) {
    const r = cardNode.getBoundingClientRect();
    state.lastClickedCardPoint = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  const payload = { cardId: d.cardId };
  if (d.targetId) payload.targetId = d.targetId;
  if (d.chosenCardIds.length === 1) payload.chosenCardId = d.chosenCardIds[0];
  if (d.chosenCardIds.length > 0) payload.chosenCardIds = d.chosenCardIds;
  if (d.needsNamedType) payload.namedType = d.namedType;

  if (d.card.type === 'close_protection' && d.chosenCardIds.length > 0) {
    payload.assignments = d.chosenCardIds.map((cid) => ({
      cardId: cid,
      targetId: d.distributeTargets[cid],
    }));
  }

  state.freshCardIds.clear();
  socket.emit('play_card', payload, (res) => {
    if (res && !res.ok) {
      const btn = $('btn-picker-confirm');
      if (btn) btn.disabled = false;
      showToast(res.error || 'Action impossible.');
    } else {
      state.draft = null;
      if (state.room?.game) renderPickerModal(state.room, state.room.game);
    }
  });
}

function syncHandSlidebar(cardCount) {
  const handEl = $('my-hand');
  const sliderRow = $('hand-slider-row');
  const slider = $('hand-slider');
  const leftBtn = $('btn-hand-left');
  const rightBtn = $('btn-hand-right');

  requestAnimationFrame(() => {
    const maxScroll = Math.max(0, handEl.scrollWidth - handEl.clientWidth);
    const hasOverflow = maxScroll > 12;

    sliderRow.classList.toggle('hidden', !hasOverflow);
    leftBtn.classList.toggle('hidden', !hasOverflow);
    rightBtn.classList.toggle('hidden', !hasOverflow);

    if (hasOverflow) {
      $('hand-count-label').textContent = `${cardCount} cartes ▶`;
      slider.value = String(Math.round((handEl.scrollLeft / maxScroll) * 100));
    }
  });
}

function renderLobby() {
  const { room } = state;
  if (!room) return;
  const isHost = room.hostId === room.meId;

  const maxPlayers = room.settings.includeDeathRow ? 10 : 8;
  $('lobby-code').textContent = room.code;
  $('lobby-count').textContent = String(room.lobbyPlayers.length);
  $('lobby-max').textContent = String(maxPlayers);

  $('lobby-players').innerHTML = room.lobbyPlayers
    .map((p) => {
      const crown = p.id === room.hostId ? '<span class="mini-badge badge-loss">Chef</span> ' : '';
      const meTag = p.id === room.meId ? ' <span class="mini-badge badge-cards">Toi</span>' : '';
      const botTag = p.isBot ? ' <span class="mini-badge badge-cards">Bot</span>' : '';
      const lossTag = p.losses > 0 ? ` <span class="mini-badge badge-loss">${p.losses} défaite(s)</span>` : '';
      const offlineTag = !p.connected && !p.isBot ? ' <span class="mini-badge badge-offline">Déco</span>' : '';
      const canRemove = isHost && p.id !== room.meId;

      return `
        <div class="lobby-player-row">
          <div class="lobby-player-left">
            <span class="lobby-avatar">${getAvatarSvg(p.avatar)}</span>
            <span>${crown}${esc(p.name)}${meTag}${botTag}${lossTag}${offlineTag}</span>
          </div>
          ${canRemove ? `<button class="btn btn-paper btn-sm js-kick" data-id="${esc(p.id)}">Retirer</button>` : ''}
        </div>
      `;
    })
    .join('');

  $('host-bot-row').classList.toggle('hidden', !isHost || room.lobbyPlayers.length >= maxPlayers);
  $('opt-deathrow').checked = !!room.settings.includeDeathRow;
  $('opt-deathrow').disabled = !isHost || room.lobbyPlayers.length > 8;

  const startBtn = $('btn-start-game');
  startBtn.classList.toggle('hidden', !isHost);
  startBtn.disabled = room.lobbyPlayers.length < 2;
  startBtn.textContent =
    room.lobbyPlayers.length < 2
      ? 'Il faut au moins 2 joueurs (ou ajoute un Bot)'
      : `OUVRIR LES DOUCHES (${room.lobbyPlayers.length} joueurs)`;
  $('guest-waiting-msg').classList.toggle('hidden', isHost);
}

function renderSeatPod(p, room, game) {
  const lobbyMeta = room.lobbyPlayers.find((lp) => lp.id === p.id);
  const connected = lobbyMeta ? lobbyMeta.connected : true;
  const losses = lobbyMeta ? lobbyMeta.losses : 0;
  const isTurn = game.status === 'playing' && game.turnPlayerId === p.id;
  const isHost = room.hostId === room.meId;

  const fanCount = Math.min(p.cardCount, 5);
  const fanHtml = Array.from({ length: fanCount }, () => '<span class="seat-mini-card"></span>').join('');

  let statusBadge = '';
  if (p.isSafe) statusBadge = '<span class="mini-badge badge-safe">SAUVÉ</span>';
  else if (p.cardCount === 1) statusBadge = '<span class="mini-badge badge-uno-alert">1 CARTE !</span>';
  else statusBadge = `<span class="mini-badge badge-cards">${p.cardCount} cartes</span>`;

  return `
    <div class="uno-seat ${isTurn ? 'active-turn' : ''} ${p.isSafe ? 'is-safe' : ''}" data-player-box="${esc(p.id)}">
      <div class="seat-medallion">${getAvatarSvg(p.avatar)}</div>
      <div class="seat-info">
        <div class="seat-name">${esc(p.name)}</div>
        <div class="seat-meta">
          ${statusBadge}
          ${p.skipped ? '<span class="mini-badge badge-skip">PASSE</span>' : ''}
          ${losses > 0 ? `<span class="mini-badge badge-loss">${losses}✗</span>` : ''}
          ${!p.isSafe ? `<span class="seat-fan">${fanHtml}</span>` : ''}
          ${
            isHost && !connected && !p.isBot
              ? `<button class="btn btn-paper btn-sm js-bot-takeover" data-id="${esc(p.id)}" style="padding:1px 5px;font-size:0.62rem;">BOT</button>`
              : ''
          }
          ${
            isHost && p.id !== room.meId && game.status !== 'finished'
              ? `<button class="btn-seat-kick js-kick-afk" data-id="${esc(p.id)}" title="Exclure cet AFK et remettre ses cartes dans la pioche">Kick</button>`
              : ''
          }
        </div>
      </div>
    </div>
  `;
}

// distributes opponents around Left, Top, Right of the UNO oval table clockwise
function renderOpponentsAroundTable(room, game) {
  const players = game.players;
  const myIdx = players.findIndex((p) => p.id === room.meId);
  const opps = [];

  if (myIdx === -1) opps.push(...players);
  else {
    for (let i = 1; i < players.length; i++) {
      opps.push(players[(myIdx + i) % players.length]);
    }
  }

  let left = [];
  let top = [];
  let right = [];

  if (opps.length === 1) {
    top = [opps[0]];
  } else if (opps.length === 2) {
    left = [opps[0]];
    right = [opps[1]];
  } else if (opps.length === 3) {
    left = [opps[0]];
    top = [opps[1]];
    right = [opps[2]];
  } else if (opps.length === 4) {
    left = [opps[0]];
    top = [opps[1], opps[2]];
    right = [opps[3]];
  } else {
    // clockwise from bottom: bottom-left -> top-left -> top -> top-right -> bottom-right
    left = [opps[1], opps[0]];
    top = opps.slice(2, opps.length - 2);
    right = opps.slice(opps.length - 2);
  }

  $('seats-left').innerHTML = left.map((p) => renderSeatPod(p, room, game)).join('');
  $('seats-top').innerHTML = top.map((p) => renderSeatPod(p, room, game)).join('');
  $('seats-right').innerHTML = right.map((p) => renderSeatPod(p, room, game)).join('');
}

function renderPilesAndLogs(game) {
  const ring = $('uno-dir-ring');
  ring.classList.toggle('ccw', game.direction === -1);

  const deckEl = $('draw-pile-visual');
  deckEl.classList.toggle('trapped-glow', state.deckTrapped && game.deckCount > 0);
  if (game.deckCount > 0) {
    const layers = Math.min(3, game.deckCount);
    deckEl.innerHTML = Array.from(
      { length: layers },
      (_, i) =>
        `<div class="back-card-layer" style="transform: translate(${i * 3}px, ${-i * 3}px);">${getCardBackSvg()}</div>`
    ).join('');
    $('deck-count').textContent = `${game.deckCount} cartes${state.deckTrapped ? ' ⚠️' : ''}`;
  } else {
    deckEl.innerHTML = `<div class="empty-pile-box">Pioche vide</div>`;
    $('deck-count').textContent = '0 carte';
  }

  const discardEl = $('discard-pile-visual');
  const recent = game.recentDiscards || (game.topDiscard ? [game.topDiscard] : []);
  if (recent.length > 0) {
    const angles = [-8, 6, -3, 0];
    discardEl.innerHTML = recent
      .map((c, idx) => {
        const isLast = idx === recent.length - 1;
        const rot = isLast ? 0 : angles[idx % angles.length];
        return `<div class="discard-layer" style="transform: rotate(${rot}deg);">${renderCardHtml(c)}</div>`;
      })
      .join('');
  } else {
    discardEl.innerHTML = `<div class="empty-fosse-note">FOSSE VIDE</div>`;
  }

  $('log-list').innerHTML = game.logs
    .slice()
    .reverse()
    .map((l) => `<div class="log-entry ${esc(l.kind)}">${esc(l.text)}</div>`)
    .join('');
}

function renderActionPanel(room, game) {
  const panel = $('action-panel');
  panel.className = 'uno-action-bar';

  const meInGame = game.players.find((p) => p.id === room.meId);
  if (!meInGame) {
    panel.innerHTML = `<div class="prompt-text">Manche en cours — tu joueras dès la prochaine manche.</div>`;
    return;
  }

  if (game.status === 'voting') {
    panel.innerHTML = `<div class="prompt-text">Inspection d'entrée : votez tous pour désigner qui a les plus belles fesses !</div>`;
    return;
  }

  if (game.status === 'finished') {
    const loser = game.players.find((p) => p.id === game.loserId);
    panel.innerHTML = `
      <div class="prompt-text">Manche terminée ! ${loser ? esc(loser.name) : ''} a perdu.</div>
      <button id="btn-reopen-gameover" class="btn btn-crimson btn-sm">Voir le bilan</button>
    `;
    const btn = $('btn-reopen-gameover');
    if (btn) {
      btn.onclick = () => {
        state.gameoverHidden = false;
        renderGameOverModal(room, game);
      };
    }
    return;
  }

  if (game.pending) {
    const p = game.pending;
    if (p.type === 'electric_chair') {
      if (p.mustChoose) {
        panel.classList.add('my-turn-glow');
        panel.innerHTML = `
          <div class="prompt-text">CHAISE ÉLECTRIQUE ! Choisis à qui refiler toutes tes Savonnettes :</div>
          <div class="target-pills">
            ${p.validTargets
              .map(
                (t) =>
                  `<button type="button" class="target-pill js-chair-target" data-id="${esc(t.id)}">${esc(t.name)}</button>`
              )
              .join('')}
          </div>
        `;
        panel.querySelectorAll('.js-chair-target').forEach((btn) => {
          btn.onclick = () => {
            sfx.pop();
            socket.emit('chair_choice', { targetId: btn.dataset.id });
          };
        });
      } else {
        panel.innerHTML = `<div class="prompt-text">Chaise électrique : les porteurs de Savonnettes choisissent leur cible (${p.readyIds.length}/${p.holderIds.length})…</div>`;
      }
      return;
    }

    panel.innerHTML = `<div class="prompt-text">${esc(p.actorName || 'Un joueur')} choisit une carte…</div>`;
    return;
  }

  if (meInGame.isSafe) {
    panel.innerHTML = `<div class="prompt-text" style="color:#7fd69b;">TU ES EN SÉCURITÉ ! Intouchable… sauf par un Avocat.</div>`;
    return;
  }

  const isMyTurn = game.turnPlayerId === room.meId;
  if (!isMyTurn) {
    const current = game.players.find((p) => p.id === game.turnPlayerId);
    panel.innerHTML = `
      <div class="prompt-text">Au tour de <strong>${current ? esc(current.name) : '…'}</strong></div>
      ${
        game.canReactAuTrou
          ? `<button id="btn-bar-autrou" class="btn btn-crimson btn-sm">JOUER « AU TROU ! »</button>`
          : ''
      }
    `;
    const barAuTrou = $('btn-bar-autrou');
    if (barAuTrou) {
      barAuTrou.onclick = () => {
        sfx.zap();
        socket.emit('react_au_trou', {}, (res) => {
          if (res && !res.ok) showToast(res.error);
        });
      };
    }
    return;
  }

  panel.classList.add('my-turn-glow');

  // auto-select forced chained card from Juge / Remontée d'égouts
  if (game.chainedCardId && (!state.draft || state.draft.cardId !== game.chainedCardId)) {
    const chained = game.myHand.find((c) => c.id === game.chainedCardId);
    if (chained) state.draft = buildDraftForCard(chained, game, room.meId);
  }

  if (!state.draft) {
    const onlySoaps = game.myHand.every((c) => c.type === 'soap');
    panel.innerHTML = `
      <div class="prompt-text">
        ${onlySoaps ? 'DERNIER RECOURS… Tu n’as plus que des Savonnettes !' : 'C’EST TON TOUR ! Clique sur une carte de ta main.'}
      </div>
    `;
    return;
  }

  const d = state.draft;
  const maxOwn = getEffectiveMaxOwnCards(d, game);
  let controlsHtml = '';

  if (d.needsTarget && !d.effectIgnored) {
    controlsHtml += `
      <div class="target-pills">
        <span class="target-label">Cible :</span>
        ${d.validTargets
          .map(
            (t) =>
              `<button type="button" class="target-pill ${d.targetId === t.id ? 'selected' : ''}" data-pick-target="${esc(t.id)}">${
                t.id === room.meId ? 'Moi-même' : esc(t.name)
              }</button>`
          )
          .join('')}
      </div>
    `;
  }

  if (d.needsNamedType && !d.effectIgnored) {
    const extOnly = new Set(['strip_search', 'robin_fingers', 'last_meal', 'solitary', 'electric_chair', 'swiss_shank', 'director']);
    const includeExp = game.settings?.includeDeathRow !== false;
    const allTypes = Object.keys(game.cardCatalog || {}).filter((tp) => includeExp || !extOnly.has(tp));
    controlsHtml += `
      <div class="target-pills">
        <label class="target-label" for="select-named-type">Carte annoncée :</label>
        <select id="select-named-type" class="named-type-select">
          ${allTypes
            .map((tp) => {
              const label = game.cardCatalog[tp]?.name || tp;
              return `<option value="${esc(tp)}" ${d.namedType === tp ? 'selected' : ''}>${esc(label)}</option>`;
            })
            .join('')}
        </select>
      </div>
    `;
  }

  let hint = `<strong>${esc(d.card.name)}</strong>`;
  if (d.effectIgnored) {
    hint += ` <span style="color:#961732;">(sans effet applicable — elle sera juste défaussée)</span>`;
  } else if (d.minOwnCards > 0) {
    hint += ` — <span style="color:#961732;">clique sur « Jouer » puis choisis ${maxOwn === 1 ? 'la carte' : `1 à ${maxOwn} carte(s)`}</span>`;
  }

  panel.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:4px;">
      <div class="prompt-text">${hint}</div>
      ${controlsHtml}
    </div>
    <div class="target-pills">
      <button id="btn-confirm-play" class="btn btn-crimson btn-sm" ${isStep1Ready(d) ? '' : 'disabled'}>
        ${d.card.type === 'soap' ? 'Lâcher la Savonnette…' : 'Jouer'}
      </button>
      ${
        game.chainedCardId
          ? ''
          : '<button id="btn-cancel-draft" class="btn btn-paper btn-sm">Annuler</button>'
      }
    </div>
  `;

  panel.querySelectorAll('[data-pick-target]').forEach((btn) => {
    btn.onclick = () => {
      state.draft.targetId = btn.dataset.pickTarget;
      const newMax = getEffectiveMaxOwnCards(state.draft, game);
      if (state.draft.chosenCardIds.length > newMax) {
        state.draft.chosenCardIds = state.draft.chosenCardIds.slice(0, newMax);
      }
      sfx.pop();
      renderGame();
    };
  });

  panel.querySelectorAll('[data-dist-card]').forEach((btn) => {
    btn.onclick = () => {
      state.draft.distributeTargets[btn.dataset.distCard] = btn.dataset.distTarget;
      sfx.pop();
      renderGame();
    };
  });

  const selectNamed = $('select-named-type');
  if (selectNamed) {
    selectNamed.onchange = (e) => {
      state.draft.namedType = e.target.value;
      sfx.pop();
    };
  }

  $('btn-confirm-play').onclick = () => {
    if (state.draft && state.draft.minOwnCards > 0 && !state.draft.effectIgnored) {
      state.draft.pickingOwnCards = true;
      sfx.pop();
      renderGame();
    } else {
      sendPlayDraft();
    }
  };
  const cancelBtn = $('btn-cancel-draft');
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      state.draft = null;
      renderGame();
    };
  }
}

function trackFreshHandCards(room, game) {
  const currentIds = new Set((game.myHand || []).map((c) => c.id));
  if (state.trackedRound !== room.roundCount) {
    state.trackedRound = room.roundCount;
    state.knownHandIds = currentIds;
    state.freshCardIds.clear();
    state.deckTrapped = false;
    return null;
  }

  let newestId = null;
  for (const id of currentIds) {
    if (!state.knownHandIds.has(id)) {
      state.freshCardIds.add(id);
      if (!newestId) newestId = id;
    }
  }
  for (const oldId of Array.from(state.freshCardIds)) {
    if (!currentIds.has(oldId)) state.freshCardIds.delete(oldId);
  }
  state.knownHandIds = currentIds;
  return newestId;
}

function renderMyZone(room, game, newestArrivedCardId = null) {
  const me = game.players.find((p) => p.id === room.meId);
  const lobbyMe = room.lobbyPlayers.find((p) => p.id === room.meId);
  const statusEl = $('my-status-bar');
  const trackEl = $('my-hand-track');

  $('btn-sort-hand').textContent = state.sortHand ? 'TRIÉ' : 'TRIER';
  $('btn-hide-hand').textContent = state.hideHand ? 'AFFICHER' : 'MASQUER';
  $('btn-hide-hand').classList.toggle('is-active', state.hideHand);

  if (!me) {
    statusEl.innerHTML = `<span class="my-mini-mugshot">${getAvatarSvg(state.avatar)}</span><span>${esc(state.name)} (spectateur)</span>`;
    trackEl.innerHTML = '';
    syncHandSlidebar(0);
    return;
  }

  const losses = lobbyMe ? lobbyMe.losses : 0;
  statusEl.setAttribute('data-player-box', me.id);
  statusEl.innerHTML = `
    <span class="my-mini-mugshot">${getAvatarSvg(me.avatar)}</span>
    <span>${esc(me.name)}</span>
    <span class="mini-badge badge-cards">${game.myHand.length} cartes</span>
    ${me.isSafe ? '<span class="mini-badge badge-safe">SAUVÉ</span>' : ''}
    ${me.skipped ? '<span class="mini-badge badge-skip">TOUR SAUTÉ</span>' : ''}
    ${game.starterId === me.id ? '<span class="mini-badge badge-loss">1er joueur</span>' : ''}
    ${losses > 0 ? `<span class="mini-badge badge-loss">${losses} défaite(s)</span>` : ''}
  `;

  if (game.myHand.length === 0) {
    trackEl.innerHTML = `<div class="waiting-note" style="margin:auto;padding:8px 18px;">Mains vides ! Tu es en sécurité.</div>`;
    syncHandSlidebar(0);
    return;
  }

  const isMyTurn = game.status === 'playing' && game.turnPlayerId === room.meId && !game.pending;
  const hasNonSoap = game.myHand.some((c) => c.type !== 'soap');

  const displayCards = [...game.myHand];
  if (state.sortHand) {
    displayCards.sort((a, b) => {
      const diff = (SORT_ORDER[a.category] || 5) - (SORT_ORDER[b.category] || 5);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }

  const useCurvedFan = displayCards.length <= 7 && window.innerWidth > 820;
  const mid = (displayCards.length - 1) / 2;

  trackEl.innerHTML = displayCards
    .map((card, idx) => {
      const classes = [];
      let ribbon = '';
      let freshLabel = '';
      let inlineStyle = '';

      if (useCurvedFan) {
        const offset = idx - mid;
        const rot = offset * 2.4;
        const drop = Math.abs(offset) * Math.abs(offset) * 1.6;
        inlineStyle = `transform: translateY(${drop.toFixed(1)}px) rotate(${rot.toFixed(1)}deg);`;
      }

      if (state.hideHand) {
        return `<div class="game-card card-masked" style="${inlineStyle}" title="Cartes masquées">${getCardBackSvg()}</div>`;
      }

      if (isMyTurn) classes.push('interactive');

      if (state.freshCardIds.has(card.id)) {
        classes.push('card-fresh');
        freshLabel = card.type === 'soap' ? 'REÇUE !' : 'NOUVELLE';
      }

      if (card.type === 'soap') {
        if (hasNonSoap && !(state.draft && state.draft.minOwnCards > 0)) {
          classes.push('soap-locked');
          ribbon = 'Dernier recours';
        } else if (isMyTurn && !hasNonSoap) {
          classes.push('soap-panic');
          ribbon = 'À JOUER…';
        }
      }

      if (state.draft) {
        if (state.draft.cardId === card.id) {
          classes.push('selected-main');
          ribbon = 'À JOUER';
        } else {
          classes.push('card-dimmed');
        }
      }

      return renderCardHtml(card, classes.join(' '), ribbon, freshLabel, inlineStyle);
    })
    .join('');

  syncHandSlidebar(displayCards.length);

  if (newestArrivedCardId) {
    requestAnimationFrame(() => {
      const targetEl = trackEl.querySelector(`[data-card-id="${CSS.escape(newestArrivedCardId)}"]`);
      if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    });
  }
}

function clearVoteTimers() {
  clearInterval(state.voteTickTimer);
  clearInterval(state.rouletteTimer);
  state.voteTickTimer = null;
  state.rouletteTimer = null;
}

function renderButtVoteModal(room, game) {
  const modal = $('modal-butt-vote');
  const bv = game.buttVote;

  if (game.status !== 'voting' || !bv) {
    clearVoteTimers();
    state.voteResolvedRound = null;
    modal.classList.add('hidden');
    return;
  }

  modal.classList.remove('hidden');
  const grid = $('butt-vote-grid');
  const banner = $('butt-vote-banner');
  const bar = $('butt-vote-bar');
  const statusEl = $('butt-vote-status');
  const locked = bv.phase !== 'collecting';

  grid.innerHTML = game.players
    .map((p) => {
      const votes = bv.tally?.[p.id] || 0;
      const isMine = bv.myChoice === p.id;
      const isFinalWinner = bv.result && !bv.result.wasTie && bv.result.winnerId === p.id;
      return `
        <button
          type="button"
          class="butt-candidate ${isMine ? 'my-vote' : ''} ${isFinalWinner ? 'vote-winner' : ''}"
          data-vote-id="${esc(p.id)}"
          ${locked ? 'disabled' : ''}
        >
          ${isMine ? '<span class="butt-my-stamp">TON VOTE</span>' : ''}
          <span class="butt-candidate-mug">${getAvatarSvg(p.avatar)}</span>
          <span class="butt-candidate-name">${esc(p.name)}</span>
          <span class="butt-candidate-tally">${votes} voix</span>
        </button>
      `;
    })
    .join('');

  if (bv.phase === 'collecting') {
    banner.classList.add('hidden');
    banner.classList.remove('tie-Final');
    state.voteDeadlineLocal = Date.now() + (bv.remainingMs || 0);

    const waitingHumans = room.lobbyPlayers
      .filter((lp) => !lp.isBot && lp.connected && !bv.votedIds.includes(lp.id))
      .map((lp) => lp.name);

    const tick = () => {
      const rem = Math.max(0, state.voteDeadlineLocal - Date.now());
      bar.style.transform = `scaleX(${Math.min(1, rem / 15000)})`;
      const secs = Math.ceil(rem / 1000);
      statusEl.textContent = bv.myChoice
        ? waitingHumans.length > 0
          ? `Vote enregistré ! En attente de : ${waitingHumans.join(', ')} (${secs}s)`
          : 'Dépouillement…'
        : `Clique sur un joueur pour voter (${secs}s restantes)`;
    };
    tick();
    clearInterval(state.voteTickTimer);
    state.voteTickTimer = setInterval(tick, 200);
    return;
  }

  // phase === 'resolved'
  clearInterval(state.voteTickTimer);
  state.voteTickTimer = null;
  bar.style.transform = 'scaleX(0)';
  const res = bv.result;
  if (!res) return;

  if (state.voteResolvedRound !== room.roundCount) {
    state.voteResolvedRound = room.roundCount;
    clearInterval(state.rouletteTimer);

    if (res.wasTie) {
      banner.classList.remove('hidden', 'tie-Final');
      banner.textContent = `ÉGALITÉ (${res.tiedNames.join(' vs ')}) ! LA ROULETTE DU MATON TRANCHE…`;
      statusEl.textContent = 'Inspection du rebond en cours…';

      let step = 0;
      const totalSteps = 12;
      state.rouletteTimer = setInterval(() => {
        const cards = grid.querySelectorAll('.butt-candidate');
        cards.forEach((c) => c.classList.remove('roulette-spin', 'vote-winner'));
        const pickId = res.tiedIds[step % res.tiedIds.length];
        const el = grid.querySelector(`[data-vote-id="${CSS.escape(pickId)}"]`);
        if (el) el.classList.add('roulette-spin');
        sfx.pop();
        step++;

        if (step >= totalSteps) {
          clearInterval(state.rouletteTimer);
          state.rouletteTimer = null;
          cards.forEach((c) => c.classList.remove('roulette-spin'));
          const winEl = grid.querySelector(`[data-vote-id="${CSS.escape(res.winnerId)}"]`);
          if (winEl) winEl.classList.add('vote-winner');
          banner.classList.add('tie-Final');
          banner.textContent = `LE MATON A TRANCHÉ : ${res.winnerName.toUpperCase()} PREND LA SAVONNETTE ET COMMENCE !`;
          statusEl.textContent = 'Distribution de la Savonnette bonus…';
          sfx.yourTurn();
        }
      }, 115);
    } else {
      banner.classList.remove('hidden');
      banner.classList.add('tie-Final');
      banner.textContent = `ÉLU AVEC ${res.maxVotes} VOIX : ${res.winnerName.toUpperCase()} PREND LA SAVONNETTE ET COMMENCE !`;
      statusEl.textContent = 'Distribution de la Savonnette bonus…';
      sfx.yourTurn();
    }
  } else if (!state.rouletteTimer) {
    const winEl = grid.querySelector(`[data-vote-id="${CSS.escape(res.winnerId)}"]`);
    if (winEl) winEl.classList.add('vote-winner');
  }
}

function renderPickerModal(room, game) {
  const modal = $('modal-picker');
  const targetsRow = $('picker-targets-row');
  const actionsRow = $('picker-actions-row');
  const p = game.pending;

  if (state.draft && state.draft.pickingOwnCards && !p) {
    const d = state.draft;
    const remaining = game.myHand.filter((c) => c.id !== d.cardId && (!d.onlySoaps || c.type === 'soap'));
    const maxOwn = getEffectiveMaxOwnCards(d, game);
    const targetObj = d.targetId ? game.players.find((pl) => pl.id === d.targetId) : null;

    targetsRow.classList.add('hidden');
    targetsRow.innerHTML = '';

    if (d.isDistribute) {
      $('picker-title').textContent = `Protection rapprochée — choisis 1 à ${maxOwn} carte(s)`;
      $('picker-subtitle').textContent = 'Clique sur tes cartes ci-dessous puis choisis à qui donner chacune.';
      if (d.chosenCardIds.length > 0) {
        targetsRow.classList.remove('hidden');
        targetsRow.innerHTML = `
          <div class="distribute-list">
            ${d.chosenCardIds
              .map((cid) => {
                const c = remaining.find((x) => x.id === cid);
                const assignedId = d.distributeTargets[cid] || '';
                return `
                  <div class="distribute-row">
                    <span class="distribute-card-name">${esc(c ? c.name : 'Carte')} →</span>
                    <div class="target-pills">
                      ${d.validTargets
                        .map(
                          (t) =>
                            `<button type="button" class="target-pill ${assignedId === t.id ? 'selected' : ''}" data-dist-card="${esc(cid)}" data-dist-target="${esc(t.id)}">${esc(t.name)}</button>`
                        )
                        .join('')}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
        targetsRow.querySelectorAll('[data-dist-card]').forEach((btn) => {
          btn.onclick = () => {
            d.distributeTargets[btn.dataset.distCard] = btn.dataset.distTarget;
            sfx.pop();
            renderPickerModal(room, game);
          };
        });
      }
    } else if (d.onlySoaps) {
      $('picker-title').textContent = `${d.card.name} — choisis une Savonnette`;
      $('picker-subtitle').textContent = 'Clique sur la Savonnette à défausser sans perdre.';
    } else if (maxOwn === 1) {
      $('picker-title').textContent = `${d.card.name} — choisis 1 carte${targetObj ? ` pour ${targetObj.name}` : ''}`;
      $('picker-subtitle').textContent = 'Clique sur la carte de ta main que tu veux donner.';
    } else {
      $('picker-title').textContent = `${d.card.name} — choisis 1 à ${maxOwn} carte(s)${targetObj ? ` pour ${targetObj.name}` : ''}`;
      $('picker-subtitle').textContent = `Sélectionne les cartes à ${d.card.type === 'drugs' ? 'échanger' : 'donner'} puis clique sur Valider.`;
    }

    $('picker-cards-grid').innerHTML = remaining
      .map((c) => renderCardHtml(c, d.chosenCardIds.includes(c.id) ? 'interactive selected-main' : 'interactive'))
      .join('');

    actionsRow.classList.remove('hidden');
    actionsRow.innerHTML = `
      ${
        maxOwn > 1 || d.isDistribute
          ? `<button id="btn-picker-confirm" type="button" class="btn btn-crimson" ${isDraftReady(d, game) ? '' : 'disabled'}>Valider (${d.chosenCardIds.length}/${maxOwn})</button>`
          : ''
      }
      <button id="btn-picker-cancel" type="button" class="btn btn-paper">Annuler</button>
    `;

    modal.classList.remove('hidden');
    return;
  }

  actionsRow.classList.add('hidden');
  actionsRow.innerHTML = '';

  if (!p || p.actorId !== room.meId || !['robin', 'judge', 'sewage_pick', 'director', 'chain_gang'].includes(p.type)) {
    state.chainKeepCardId = null;
    state.chainTargetId = null;
    targetsRow.classList.add('hidden');
    targetsRow.innerHTML = '';
    modal.classList.add('hidden');
    return;
  }

  let cards = [];
  targetsRow.classList.add('hidden');
  targetsRow.innerHTML = '';

  if (p.type === 'robin') {
    $('picker-title').textContent = `Robin des Doigts — main de ${p.targetName}`;
    $('picker-subtitle').textContent = 'Clique sur la carte précise que tu veux lui voler !';
    cards = p.targetHand || [];
  } else if (p.type === 'judge') {
    $('picker-title').textContent = 'Le Juge — choisis dans la pioche';
    $('picker-subtitle').textContent = 'Clique sur 1 carte : la pioche sera mélangée et tu joueras cette carte immédiatement !';
    cards = p.deckOptions || [];
  } else if (p.type === 'sewage_pick') {
    $('picker-title').textContent = "Remontée d'égouts — la fosse";
    $('picker-subtitle').textContent = 'Clique sur 1 carte de la défausse pour la jouer immédiatement !';
    cards = p.discardOptions || [];
  } else if (p.type === 'director') {
    $('picker-title').textContent = `Le Directeur — cadeau pour ${p.targetName}`;
    $('picker-subtitle').textContent = `Clique sur 1 carte de la pioche à donner directement à ${p.targetName} !`;
    cards = p.deckOptions || [];
  } else if (p.type === 'chain_gang') {
    const targets = p.validTargets || [];
    if (targets.length === 1 && !state.chainTargetId) {
      state.chainTargetId = targets[0].id;
    } else if (state.chainTargetId && !targets.some((t) => t.id === state.chainTargetId)) {
      state.chainTargetId = null;
    }

    $('picker-title').textContent = 'Chain Gang — 2 cartes piochées';
    $('picker-subtitle').textContent =
      'Choisis la carte que tu GARDES et le joueur à qui donner l’autre !';
    cards = p.deckOptions || [];

    targetsRow.classList.remove('hidden');
    targetsRow.innerHTML = `
      <span class="target-label">Donner l'autre carte à :</span>
      <div class="target-pills">
        ${targets
          .map(
            (t) =>
              `<button type="button" class="target-pill ${state.chainTargetId === t.id ? 'selected' : ''}" data-chain-target="${esc(t.id)}">${esc(t.name)}</button>`
          )
          .join('')}
      </div>
    `;
    targetsRow.querySelectorAll('[data-chain-target]').forEach((btn) => {
      btn.onclick = () => {
        state.chainTargetId = btn.dataset.chainTarget;
        sfx.pop();
        if (state.chainKeepCardId) {
          socket.emit('pile_pick_action', { chosenCardId: state.chainKeepCardId, targetId: state.chainTargetId }, (res) => {
            if (res && !res.ok) showToast(res.error);
          });
        } else {
          renderPickerModal(room, game);
        }
      };
    });
  }

  $('picker-cards-grid').innerHTML = cards
    .map((c) => {
      const extra = p.type === 'chain_gang' && state.chainKeepCardId === c.id ? 'interactive selected-main' : 'interactive';
      return renderCardHtml(c, extra);
    })
    .join('');
  modal.classList.remove('hidden');
}

function clearRecapTimers() {
  clearTimeout(state.recapOpenTimer);
  clearInterval(state.recapTickTimer);
  state.recapOpenTimer = null;
  state.recapTickTimer = null;
}

function updateRecapButtonState() {
  const okBtn = $('btn-recap-ok');
  const waitEl = $('recap-waiting-text');
  const bar = $('recap-lock-bar');
  const auTrouBtn = $('btn-react-autrou');

  const canAuTrou = !!(state.room && state.room.game && state.room.game.canReactAuTrou);
  auTrouBtn.classList.toggle('hidden', !canAuTrou);

  const remainingMs = Math.max(0, state.recapUnlockAt - Date.now());
  const pct = Math.max(0, Math.min(100, (remainingMs / 1000) * 100));
  bar.style.transform = `scaleX(${pct / 100})`;

  if (remainingMs > 0) {
    okBtn.disabled = true;
    okBtn.textContent = `OK (${Math.ceil(remainingMs / 1000)}s)`;
    waitEl.textContent = 'Résumé du tour (1s)…';
  } else {
    okBtn.disabled = false;
    okBtn.textContent = 'OK';
    waitEl.textContent = 'Clique sur OK pour fermer';
  }
}

function highlightPlayerNamesHtml(text, room) {
  const raw = String(text || '');
  if (!raw || !room) return esc(raw);
  const names = [];
  const seen = new Set();
  for (const list of [room.game?.players, room.lobbyPlayers]) {
    if (!Array.isArray(list)) continue;
    for (const p of list) {
      if (p?.name && !seen.has(p.name)) {
        seen.add(p.name);
        names.push(p.name);
      }
    }
  }
  if (names.length === 0) return esc(raw);
  names.sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'g'
  );
  return raw
    .split(pattern)
    .map((part, idx) => (idx % 2 === 1 ? `<span class="recap-player-name">${esc(part)}</span>` : esc(part)))
    .join('');
}

function renderTurnRecapModal(room) {
  const modal = $('modal-turn-recap');
  const recap = room.turnRecap;

  if (!recap || !room.game || state.dismissedRecapSeq === recap.seq) {
    clearRecapTimers();
    if (!recap) state.recapSeqShown = null;
    modal.classList.add('hidden');
    return;
  }

  if (state.recapSeqShown !== recap.seq) {
    clearRecapTimers();
    state.recapSeqShown = recap.seq;
    // let flying card animations play briefly before opening the 1s recap
    const openDelay = 650;

    const openPopup = () => {
      if (!state.room || !state.room.turnRecap || state.dismissedRecapSeq === recap.seq) return;
      const ev = recap.event || {};
      $('recap-tag').textContent = 'RAPPORT DU MATON — FIN DU TOUR';
      $('recap-headline').innerHTML = highlightPlayerNamesHtml(ev.headline || 'Tour terminé !', state.room);
      $('recap-subtext').innerHTML = highlightPlayerNamesHtml(ev.subtext || '', state.room);
      $('recap-card-slot').innerHTML = ev.card ? renderCardHtml(ev.card) : '';

      const extraBox = $('recap-extra-box');
      if (recap.myPrivate && recap.myPrivate.cards && recap.myPrivate.cards.length > 0) {
        const pills = recap.myPrivate.cards
          .map(
            (c) =>
              `<span class="received-chip ${c.type === 'soap' ? 'is-soap' : ''}">${esc(c.name)}</span>`
          )
          .join('');
        extraBox.innerHTML = `
          <div class="recap-extra-title">${highlightPlayerNamesHtml(recap.myPrivate.text, state.room)}</div>
          <div class="received-chips">${pills}</div>
        `;
        extraBox.classList.remove('hidden');
      } else {
        extraBox.innerHTML = '';
        extraBox.classList.add('hidden');
      }

      state.recapUnlockAt = Date.now() + 1000;
      modal.classList.remove('hidden');
      updateRecapButtonState();

      state.recapTickTimer = setInterval(() => {
        if (!state.room || !state.room.turnRecap || state.dismissedRecapSeq === recap.seq) {
          clearRecapTimers();
          return;
        }
        updateRecapButtonState();
        if (Date.now() >= state.recapUnlockAt) {
          clearInterval(state.recapTickTimer);
          state.recapTickTimer = null;
        }
      }, 100);
    };

    state.recapOpenTimer = setTimeout(openPopup, openDelay);
  } else {
    updateRecapButtonState();
  }
}

function clearGameOverTimer() {
  if (state.gameOverTickTimer) {
    clearInterval(state.gameOverTickTimer);
    state.gameOverTickTimer = null;
  }
}

function updateGameOverButtonsState() {
  const remainingMs = Math.max(0, state.gameOverUnlockAt - Date.now());
  const secs = Math.ceil(remainingMs / 1000);
  const locked = remainingMs > 0;

  const rematchBtn = $('btn-rematch');
  const voteBtn = $('btn-rematch-vote');
  const lobbyBtn = $('btn-back-lobby');

  rematchBtn.disabled = locked;
  voteBtn.disabled = locked;
  lobbyBtn.disabled = locked;

  rematchBtn.textContent = locked
    ? `NOUVELLE MANCHE (${secs}s)`
    : 'NOUVELLE MANCHE (LE PERDANT COMMENCE)';
  voteBtn.textContent = locked ? `REVOTER LES FESSES (${secs}s)` : 'REVOTER LES FESSES';
  lobbyBtn.textContent = locked ? `RETOUR AU SALON (${secs}s)` : 'RETOUR AU SALON';
}

function renderGameOverModal(room, game) {
  const modal = $('modal-gameover');
  const recapOpen = !!(room.turnRecap && state.dismissedRecapSeq !== room.turnRecap.seq);
  if (game.status !== 'finished' || recapOpen || state.gameoverHidden) {
    clearGameOverTimer();
    modal.classList.add('hidden');
    return;
  }

  modal.classList.remove('hidden');
  const loser = game.players.find((p) => p.id === game.loserId);
  const isHost = room.hostId === room.meId;

  $('gameover-headline').textContent =
    game.loseReason === 'dropped_soap' ? 'SAVONNETTE LÂCHÉE !' : 'DERNIER SOUS LA DOUCHE !';

  $('gameover-loser-box').innerHTML = loser
    ? `<strong>${esc(loser.name)}</strong> ${
        game.loseReason === 'dropped_soap'
          ? 'a été forcé de lâcher sa Savonnette et PERD la manche !'
          : 'est le dernier détenu encore en jeu et PERD la manche !'
      }`
    : 'Manche terminée !';

  $('gameover-dropped-card').innerHTML = game.droppedSoapCard ? renderCardHtml(game.droppedSoapCard) : '';

  $('gameover-standings').innerHTML = game.players
    .map((p) => {
      const lobbyP = room.lobbyPlayers.find((lp) => lp.id === p.id);
      const losses = lobbyP ? lobbyP.losses : 0;
      const isLoser = p.id === game.loserId;
      const endCards = (p.revealedEndHand || []).map((c) => c.name).join(', ');

      return `
        <div class="standing-row ${isLoser ? 'loser' : ''}">
          <div>
            <strong>${esc(p.name)}</strong>
            ${isLoser ? ' <span class="mini-badge badge-skip">PERDANT</span>' : ' <span class="mini-badge badge-safe">SURVIVANT</span>'}
            <div style="font-size:0.8rem;color:#4a443c;font-weight:600;margin-top:2px;">
              ${endCards ? `En main : ${esc(endCards)}` : 'Mains vides (En sécurité)'}
            </div>
          </div>
          <span class="mini-badge badge-loss">Total défaites : ${losses}</span>
        </div>
      `;
    })
    .join('');

  $('btn-gameover-autrou').classList.toggle('hidden', !game.canReactAuTrou);
  $('btn-rematch').classList.toggle('hidden', !isHost);
  $('btn-rematch-vote').classList.toggle('hidden', !isHost);
  $('btn-back-lobby').classList.toggle('hidden', !isHost);

  updateGameOverButtonsState();
  if (isHost && state.gameOverUnlockAt > Date.now() && !state.gameOverTickTimer) {
    state.gameOverTickTimer = setInterval(() => {
      if (!state.room?.game || state.room.game.status !== 'finished' || Date.now() >= state.gameOverUnlockAt) {
        clearGameOverTimer();
      }
      updateGameOverButtonsState();
    }, 150);
  }
}

function syncTauntTargets(room, game) {
  const sel = $('taunt-target');
  const prev = sel.value;
  const opps = game.players.filter((p) => p.id !== room.meId);
  const opts = ['<option value="ALL">Tout le bloc</option>'].concat(
    opps.map((p) => `<option value="${esc(p.name)}">${esc(p.name)}</option>`)
  );
  sel.innerHTML = opts.join('');
  if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
    sel.value = prev;
  }
}

function renderGame(newestArrivedCardId = null) {
  const { room } = state;
  if (!room || !room.game) return;
  const game = room.game;
  const isHost = room.hostId === room.meId;
  const hasBots = game.players.some((p) => p.isBot);

  $('game-code-text').textContent = room.code;
  $('btn-mute').textContent = sfx.muted ? 'SON OFF' : 'SON ON';
  $('btn-bot-speed').classList.toggle('hidden', !isHost || !hasBots);
  $('bot-speed-label').textContent = SPEED_LABELS[room.settings.botSpeed] || SPEED_LABELS.normal;

  if (
    state.draft &&
    (game.turnPlayerId !== room.meId ||
      game.pending ||
      !game.myHand.some((c) => c.id === state.draft.cardId))
  ) {
    state.draft = null;
  }

  renderOpponentsAroundTable(room, game);
  renderPilesAndLogs(game);
  renderActionPanel(room, game);
  renderMyZone(room, game, newestArrivedCardId);
  syncTauntTargets(room, game);
  renderButtVoteModal(room, game);
  renderPickerModal(room, game);
  renderTurnRecapModal(room);
  renderGameOverModal(room, game);
}

function handleTransitionsAndAnimations(room) {
  const game = room.game;
  if (!game) {
    state.lastGameStatus = null;
    state.lastTurnKey = null;
    state.lastAnimatedSeq = null;
    return;
  }

  const ev = game.lastEvent;
  if (ev && ev.seq && ev.seq !== state.lastAnimatedSeq) {
    const isInitialMidGameLoad = state.lastAnimatedSeq === null && ev.seq > 1;
    state.lastAnimatedSeq = ev.seq;
    if (!isInitialMidGameLoad) animateEventTransfers(room, ev);
  }

  if (game.status === 'finished') {
    state.gameOverUnlockAt = Date.now() + (room.gameOverLockRemainingMs || 0);
  } else {
    state.gameOverUnlockAt = 0;
    clearGameOverTimer();
  }

  if (game.status === 'finished' && state.lastGameStatus !== 'finished') {
    state.gameoverHidden = false;
    sfx.soapDrop();
  } else if (game.status === 'playing' && !room.turnRecap) {
    const turnKey = `${game.turnNumber}_${game.turnPlayerId}`;
    if (state.lastTurnKey !== turnKey) {
      if (game.turnPlayerId === room.meId) setTimeout(() => sfx.yourTurn(), 250);
    }
    state.lastTurnKey = turnKey;
  }
  state.lastGameStatus = game.status;
}

// SOCKET LISTENERS
socket.on('room_state', (room) => {
  state.room = room;
  sessionStorage.setItem('savon_room_code', room.code);
  history.replaceState(null, '', `/?code=${room.code}`);

  if (!room.game) {
    closeAllGameModals();
    handleTransitionsAndAnimations(room);
    switchScreen('screen-lobby');
    renderLobby();
  } else {
    const newestCardId = trackFreshHandCards(room, room.game);
    switchScreen('screen-game');
    renderGame(newestCardId);
    handleTransitionsAndAnimations(room);
  }
});

socket.on('private_notice', ({ text }) => {
  if (!state.room?.turnRecap) showToast(text);
});

socket.on('taunt', ({ playerId, playerName, text }) => {
  sfx.pop();
  showToast(`${playerName} : « ${text} »`);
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
  closeAllGameModals();
  state.room = null;
  sessionStorage.removeItem('savon_room_code');
  history.replaceState(null, '', '/');
  switchScreen('screen-home');
  showToast('Tu as été retiré du salon.');
});

// UI EVENTS
function bindEvents() {
  $('input-name').value = state.name;
  const params = new URLSearchParams(window.location.search);
  const urlCode = (params.get('code') || '').trim().toUpperCase();
  if (urlCode) $('input-code').value = urlCode.slice(0, 4);

  $('btn-create').onclick = () => {
    saveProfile();
    socket.emit('create_room', { name: state.name, avatar: state.avatar, token: state.token }, (res) => {
      if (!res?.ok) return showToast(res?.error || 'Impossible de créer le salon.');
      state.token = res.token;
      localStorage.setItem('savon_token', res.token);
      sfx.pop();
    });
  };

  const doJoin = () => {
    saveProfile();
    const code = $('input-code').value.trim().toUpperCase();
    if (code.length < 3) return showToast('Entre le code à 4 caractères.');
    socket.emit('join_room', { code, name: state.name, avatar: state.avatar, token: state.token }, (res) => {
      if (!res?.ok) return showToast(res?.error || 'Salon introuvable.');
      state.token = res.token;
      localStorage.setItem('savon_token', res.token);
      sfx.pop();
    });
  };

  $('btn-join').onclick = doJoin;
  $('input-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doJoin();
  });

  const copyInviteLink = () => {
    if (!state.room) return;
    navigator.clipboard.writeText(`${window.location.origin}/?code=${state.room.code}`);
    showToast(`Lien d'invit' copié (${state.room.code}) !`);
  };

  $('btn-copy-code').onclick = () => {
    if (!state.room) return;
    navigator.clipboard.writeText(state.room.code);
    showToast(`Code ${state.room.code} copié !`);
  };
  $('btn-copy-link').onclick = copyInviteLink;
  $('game-code-chip').onclick = copyInviteLink;

  $('btn-bot-speed').onclick = () => {
    if (!state.room) return;
    const cur = state.room.settings.botSpeed || 'normal';
    const next = SPEED_CYCLE[(SPEED_CYCLE.indexOf(cur) + 1) % SPEED_CYCLE.length];
    socket.emit('update_settings', { botSpeed: next });
    sfx.pop();
  };

  $('btn-toggle-log').onclick = () => $('log-drawer').classList.toggle('hidden');
  $('btn-close-log').onclick = () => $('log-drawer').classList.add('hidden');

  $('btn-hide-hand').onclick = () => {
    state.hideHand = !state.hideHand;
    localStorage.setItem('savon_hide_hand', state.hideHand ? '1' : '0');
    sfx.pop();
    renderGame();
  };

  $('btn-sort-hand').onclick = () => {
    state.sortHand = !state.sortHand;
    localStorage.setItem('savon_sort', state.sortHand ? '1' : '0');
    sfx.pop();
    renderGame();
  };

  // hand scroll & slidebar
  const handEl = $('my-hand');
  const sliderEl = $('hand-slider');

  handEl.addEventListener('scroll', () => {
    const maxScroll = handEl.scrollWidth - handEl.clientWidth;
    if (maxScroll > 0) sliderEl.value = String(Math.round((handEl.scrollLeft / maxScroll) * 100));
  });

  handEl.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && handEl.scrollWidth > handEl.clientWidth) {
        e.preventDefault();
        handEl.scrollLeft += e.deltaY * 1.25;
      }
    },
    { passive: false }
  );

  sliderEl.addEventListener('input', () => {
    const maxScroll = handEl.scrollWidth - handEl.clientWidth;
    handEl.scrollLeft = (Number(sliderEl.value) / 100) * maxScroll;
  });

  $('btn-hand-left').onclick = () => handEl.scrollBy({ left: -300, behavior: 'smooth' });
  $('btn-hand-right').onclick = () => handEl.scrollBy({ left: 300, behavior: 'smooth' });
  window.addEventListener('resize', () => {
    if (state.room?.game) syncHandSlidebar(state.room.game.myHand.length);
  });

  const leaveCurrentRoom = () => {
    closeAllGameModals();
    socket.emit('leave_room');
    state.room = null;
    state.draft = null;
    sessionStorage.removeItem('savon_room_code');
    history.replaceState(null, '', '/');
    switchScreen('screen-home');
  };

  $('btn-leave-lobby').onclick = leaveCurrentRoom;
  $('btn-leave-game').onclick = leaveCurrentRoom;

  $('opt-deathrow').onchange = (e) => socket.emit('update_settings', { includeDeathRow: e.target.checked });

  $('btn-add-bot').onclick = () => {
    socket.emit('add_bot', {}, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  };

  $('lobby-players').addEventListener('click', (e) => {
    const kickBtn = e.target.closest('.js-kick');
    if (kickBtn) socket.emit('remove_player', { targetId: kickBtn.dataset.id });
  });

  document.querySelector('.uno-arena').addEventListener('click', (e) => {
    const botBtn = e.target.closest('.js-bot-takeover');
    if (botBtn) socket.emit('remove_player', { targetId: botBtn.dataset.id });

    const kickAfkBtn = e.target.closest('.js-kick-afk');
    if (kickAfkBtn) {
      socket.emit('kick_afk', { targetId: kickAfkBtn.dataset.id }, (res) => {
        if (res && !res.ok) showToast(res.error);
      });
    }
  });

  $('btn-start-game').onclick = () => {
    state.lastAnimatedSeq = null;
    socket.emit('start_game', {}, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  };

  $('btn-rematch').onclick = () => {
    state.gameoverHidden = false;
    state.lastAnimatedSeq = null;
    socket.emit('start_game', { withVote: false });
  };

  $('btn-rematch-vote').onclick = () => {
    state.gameoverHidden = false;
    state.lastAnimatedSeq = null;
    socket.emit('start_game', { withVote: true });
  };

  $('butt-vote-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-vote-id]');
    if (!btn || btn.disabled) return;
    sfx.pop();
    socket.emit('cast_butt_vote', { candidateId: btn.dataset.voteId }, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  });

  $('btn-back-lobby').onclick = () => {
    closeAllGameModals();
    socket.emit('back_to_lobby');
  };
  $('btn-hide-gameover').onclick = () => {
    state.gameoverHidden = true;
    $('modal-gameover').classList.add('hidden');
  };

  $('btn-mute').onclick = () => {
    const muted = sfx.toggleMute();
    $('btn-mute').textContent = muted ? 'SON OFF' : 'SON ON';
  };

  // clicking cards in my hand
  $('my-hand').addEventListener('click', (e) => {
    if (state.hideHand) {
      if (e.target.closest('.game-card')) {
        showToast('Tes cartes sont masquées — clique sur AFFICHER pour jouer.');
      }
      return;
    }
    const cardEl = e.target.closest('.game-card');
    if (!cardEl || !state.room?.game) return;
    const game = state.room.game;
    if (game.status !== 'playing' || game.pending || game.turnPlayerId !== state.room.meId) return;

    const card = game.myHand.find((c) => c.id === cardEl.dataset.cardId);
    if (!card) return;

    if (game.chainedCardId && card.id !== game.chainedCardId) {
      return showToast('Tu dois jouer la carte que tu viens de récupérer !');
    }

    // click selected card again to confirm
    if (state.draft && state.draft.cardId === card.id) {
      if (isStep1Ready(state.draft)) {
        if (state.draft.minOwnCards > 0 && !state.draft.effectIgnored) {
          state.draft.pickingOwnCards = true;
          sfx.pop();
          renderGame();
        } else {
          sendPlayDraft();
        }
      } else if (!game.chainedCardId) {
        state.draft = null;
        renderGame();
      }
      return;
    }

    const hasNonSoap = game.myHand.some((c) => c.type !== 'soap');
    if (card.type === 'soap' && hasNonSoap && game.chainedCardId !== card.id) {
      return showToast('Interdit de lâcher une Savonnette tant qu’il te reste une autre carte !');
    }

    state.draft = buildDraftForCard(card, game, state.room.meId);
    sfx.pop();
    renderGame();
  });

  // picker actions (Valider / Annuler) via delegation so room_state re-renders never drop taps
  $('picker-actions-row').addEventListener('click', (e) => {
    if (e.target.closest('#btn-picker-confirm')) {
      if (state.draft && state.draft.pickingOwnCards && !state.room?.game?.pending) {
        sendPlayDraft();
      }
      return;
    }
    if (e.target.closest('#btn-picker-cancel') && state.draft) {
      state.draft.pickingOwnCards = false;
      state.draft.chosenCardIds = [];
      state.draft.distributeTargets = {};
      sfx.pop();
      renderGame();
    }
  });

  // picker modal clicks (own-card step 2 or Juge / Remontée d'égouts / Directeur / Robin / Chain Gang)
  $('picker-cards-grid').addEventListener('click', (e) => {
    const el = e.target.closest('.game-card');
    if (!el || !state.room?.game) return;
    const cid = el.dataset.cardId;

    if (state.draft && state.draft.pickingOwnCards && !state.room.game.pending) {
      const d = state.draft;
      const maxOwn = getEffectiveMaxOwnCards(d, state.room.game);
      if (maxOwn === 1 && !d.isDistribute) {
        d.chosenCardIds = [cid];
        sfx.cardPlay();
        sendPlayDraft();
        return;
      }
      const idx = d.chosenCardIds.indexOf(cid);
      if (idx !== -1) {
        d.chosenCardIds.splice(idx, 1);
        delete d.distributeTargets[cid];
      } else if (d.chosenCardIds.length < maxOwn) {
        d.chosenCardIds.push(cid);
        if (d.isDistribute && d.validTargets.length === 1) {
          d.distributeTargets[cid] = d.validTargets[0].id;
        }
      } else {
        return showToast(`Maximum ${maxOwn} carte(s) pour cet effet.`);
      }
      sfx.pop();
      renderPickerModal(state.room, state.room.game);
      return;
    }

    if (!state.room.game.pending) return;
    const pType = state.room.game.pending.type;
    sfx.cardPlay();

    if (pType === 'robin') {
      socket.emit('robin_action', { takeCardId: cid }, (res) => {
        if (res && !res.ok) showToast(res.error);
      });
    } else if (pType === 'chain_gang') {
      state.chainKeepCardId = cid;
      if (state.chainTargetId) {
        socket.emit('pile_pick_action', { chosenCardId: cid, targetId: state.chainTargetId }, (res) => {
          if (res && !res.ok) showToast(res.error);
        });
      } else {
        showToast('Maintenant choisis le joueur à qui donner l’autre carte !');
        renderPickerModal(state.room, state.room.game);
      }
    } else {
      socket.emit('pile_pick_action', { chosenCardId: cid }, (res) => {
        if (res && !res.ok) showToast(res.error);
      });
    }
  });

  $('btn-recap-ok').onclick = () => {
    if (Date.now() < state.recapUnlockAt) return;
    sfx.pop();
    if (state.room?.turnRecap) state.dismissedRecapSeq = state.room.turnRecap.seq;
    clearRecapTimers();
    $('modal-turn-recap').classList.add('hidden');
    if (state.room?.game) renderGameOverModal(state.room, state.room.game);
  };

  const triggerAuTrou = () => {
    sfx.zap();
    socket.emit('react_au_trou', {}, (res) => {
      if (res && !res.ok) showToast(res.error);
    });
  };
  $('btn-react-autrou').onclick = triggerAuTrou;
  $('btn-gameover-autrou').onclick = triggerAuTrou;

  document.querySelectorAll('.taunt-btn').forEach((btn) => {
    btn.onclick = () => {
      let msg = btn.dataset.taunt || '';
      if (!msg && btn.dataset.tauntTpl) {
        const targetVal = $('taunt-target').value;
        const targetLabel = targetVal === 'ALL' ? 'tout le bloc' : targetVal;
        msg = btn.dataset.tauntTpl.replace('{target}', targetLabel);
      }
      if (msg) socket.emit('send_taunt', { text: msg });
    };
  });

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

  const savedCode = sessionStorage.getItem('savon_room_code');
  if (savedCode && state.token && (!urlCode || urlCode === savedCode)) {
    socket.emit('rejoin_room', { code: savedCode, token: state.token });
  }
}

initAvatarPicker();
populateRulesGallery();
bindEvents();
