// full card catalog for base game, couloir de la mort expansion, and promo card

const CARD_TYPES = {
  soap: {
    type: 'soap',
    name: 'Savonnette',
    category: 'danger',
    badge: 'DANGER FATAL',
    targetMode: 'none',
    effectText: 'Jouable uniquement en dernier recours. Si tu es forcé de la jouer, tu fais tomber la savonnette et tu perds immédiatement !',
  },
  lawyer: {
    type: 'lawyer',
    name: 'Avocat',
    category: 'special',
    badge: 'COUP DE MAÎTRE',
    targetMode: 'safe_opponent',
    effectText: 'Cible un joueur « En sécurité » : son appel est rejeté, il revient sous la douche et pioche 5 cartes !',
  },
  snitch: {
    type: 'snitch',
    name: 'Balance',
    category: 'exchange',
    badge: 'TRAHISON',
    targetMode: 'active_opponent_give_card',
    effectText: 'Choisis 1 carte de ta main (même une Savonnette) et glisse-la secrètement à un adversaire.',
  },
  easy_prey: {
    type: 'easy_prey',
    name: 'Proie facile',
    category: 'attack',
    badge: 'COUP BAS',
    targetMode: 'active_opponent',
    effectText: 'Choisis un adversaire en jeu : il doit piocher 2 cartes.',
  },
  smokes: {
    type: 'smokes',
    name: 'Clopes',
    category: 'exchange',
    badge: 'TROC LOUCHE',
    targetMode: 'active_opponent_give_card',
    effectText: 'Donne 1 carte de ta main à un adversaire et prends 1 carte au hasard dans la sienne.',
  },
  gun: {
    type: 'gun',
    name: 'Flingue',
    category: 'attack',
    badge: 'BRAQUAGE',
    targetMode: 'active_opponent_need_hand',
    effectText: 'Braque un adversaire : échange toute ta main avec la sienne ! (Sans effet si ta main est vide.)',
  },
  sewage: {
    type: 'sewage',
    name: "Remontée d'égouts",
    category: 'chaos',
    badge: 'PANIQUE',
    targetMode: 'none',
    effectText: 'Refoulement dans les douches ! Chaque joueur en lice choisit 1 carte et la passe à son voisin.',
  },
  maton: {
    type: 'maton',
    name: 'Maton corrompu',
    category: 'tactic',
    badge: 'CONTRE-SENS',
    targetMode: 'none',
    effectText: 'Inverse le sens du jeu, et le prochain joueur en lice pioche 1 carte.',
  },
  tunnel: {
    type: 'tunnel',
    name: "Tunnel d'évasion",
    category: 'tactic',
    badge: 'CAVALE',
    targetMode: 'self_optional_non_soap',
    effectText: 'Tu peux te défausser gratuitement d’1 autre carte de ta main (interdit d’y jeter une Savonnette !).',
  },
  shank: {
    type: 'shank',
    name: 'Coup de surin',
    category: 'attack',
    badge: 'EMBUSCADE',
    targetMode: 'active_opponent',
    effectText: 'Choisis un adversaire : il pioche 1 carte et c’est immédiatement à lui de jouer !',
  },
  parloir: {
    type: 'parloir',
    name: 'Parloir',
    category: 'exchange',
    badge: 'ESPIONNAGE',
    targetMode: 'active_opponent_need_hand',
    effectText: 'Regarde la main d’un adversaire et échange, si tu veux, 1 de tes cartes contre 1 carte précise de sa main.',
  },
  alibi: {
    type: 'alibi',
    name: 'Alibi béton',
    category: 'tactic',
    badge: 'PROFIL BAS',
    targetMode: 'none',
    effectText: 'Reste collé au mur carrelé : pose cette carte sans vague et passe tranquillement au joueur suivant.',
  },

  // extension couloir de la mort
  strip_search: {
    type: 'strip_search',
    name: 'Fouille au corps',
    category: 'attack',
    badge: 'COULOIR DE LA MORT',
    targetMode: 'active_opponent',
    effectText: 'Révèle la main d’un adversaire à toute la table ! Il pioche 1 carte par Savonnette trouvée (minimum 1).',
  },
  last_meal: {
    type: 'last_meal',
    name: 'Dernier repas',
    category: 'attack',
    badge: 'COULOIR DE LA MORT',
    targetMode: 'active_opponent',
    effectText: 'Double ration de fayots : choisis un adversaire, il pioche 3 cartes d’un coup !',
  },
  electric_chair: {
    type: 'electric_chair',
    name: 'La chaise électrique',
    category: 'chaos',
    badge: 'COULOIR DE LA MORT',
    targetMode: 'none',
    effectText: '20 000 volts ! Toutes les mains des joueurs en lice sont mélangées ensemble puis redistribuées équitablement.',
  },
  solitary: {
    type: 'solitary',
    name: 'Au trou',
    category: 'attack',
    badge: 'COULOIR DE LA MORT',
    targetMode: 'active_opponent',
    effectText: 'Envoie un adversaire au mitard : il passe son prochain tour et reçoit 1 carte au hasard de ta main.',
  },

  // promo
  director: {
    type: 'director',
    name: 'Le Directeur',
    category: 'special',
    badge: 'CARTE PROMO',
    targetMode: 'none',
    effectText: 'Inspection générale du bloc : tous les autres joueurs encore en lice piochent 2 cartes chacun !',
  },
};

const QUOTES = {
  soap: [
    '« Houston, on a glissé. » — Apollo Douche 13',
    '« Je reviendrai… mais pas pour la ramasser. » — Savonator',
    '« J’adore l’odeur du savon rose au petit matin. » — Apocalypse Douche',
    '« Fuyez, pauvres fous ! Elle glisse ! » — Le Seigneur des Tuyaux',
    '« La vie c’est comme une boîte à savon, on sait jamais qui va se baisser. » — Forrest Bloc',
    '« Dis bonjour à ma petite savonnette ! » — Scar-fesse',
    '« Personne ne laisse Bébé au fond du bac à douche. » — Dirty Lavage',
    '« Que la mousse soit avec toi. » — Savon Wars',
    '« Il ne peut en rester qu’un… debout. » — High-glisseur',
    '« C’était pas ma douche, mon colonel ! » — Rambo Lavabo',
  ],
  lawyer: [
    '« Objection, Votre Honneur ! Il avait encore du gel douche derrière les oreilles ! »',
    '« Tu croyais sortir pour bonne conduite ? Signe en bas, mon pigeon. »',
    '« Appelez Maître Vautour : je vous obtiens 5 ans fermes au lieu d’un acquittement. »',
    '« Vice de procédure ! Retour immédiat en cellule 204. »',
  ],
  snitch: [
    '« C’est pas à moi chef, j’vous jure, c’est dans la poche du voisin ! »',
    '« Les balances finissent sous la douche… ou s’en sortent les mains vides. »',
    '« Hé psst… garde-moi ce petit paquet deux minutes, les matons arrivent. »',
    '« J’ai rien vu, rien entendu, mais c’est lui qui l’avait. »',
    '« Un ami, c’est quelqu’un à qui on peut tout refiler. »',
    '« Cadeau de bienvenue du bloc B, ouvre-le plus tard. »',
  ],
  easy_prey: [
    '« Regardez-moi cette tête de premier jour au quartier haute sécurité. »',
    '« Tiens le bleu, porte mes plateaux à la cantine. »',
    '« Dans la jungle du bloc C, y’a ceux qui distribuent et ceux qui ramassent. »',
    '« Il a demandé où était le peignoir en satin… »',
    '« Trop tendre pour le mitard, parfait pour la corvée. »',
    '« Bienvenue à Alcatraz, prends donc deux souvenirs. »',
  ],
  smokes: [
    '« Deux mentholées contre ce que tu caches dans ta manche, marché conclu ? »',
    '« Ici le tabac vaut de l’or… ou une très mauvaise surprise. »',
    '« T’as du feu l’ami ? Non, mais j’ai un échange honnête. »',
    '« Jamais regarder dans le paquet avant d’avoir tapé dans la main. »',
    '« Commerce équitable certifié par la cour de promenade. »',
    '« Une taffe de liberté, une carte empoisonnée. »',
  ],
  gun: [
    '« Le monde se divise en deux catégories : ceux qui tiennent le calibre et ceux qui donnent leur jeu. »',
    '« Haut les mains, baisse pas ta serviette et pose tes cartes ! »',
    '« Fabriqué avec trois brosses à dents et beaucoup de mauvaise foi. »',
    '« Tes cartes ou ta ration de flan au caramel. J’ai choisi tes cartes. »',
  ],
  sewage: [
    '« Qui a encore jeté son drap dans les canalisations du bloc D ?! »',
    '« Ça remonte par le siphon, chacun refile sa crasse au voisin ! »',
    '« Alerte marée brune dans les douches communes ! »',
    '« Plomberie d’époque, solidarité zéro. »',
  ],
  maton: [
    '« Changement de ronde ! Demi-tour droite, et plus vite que ça ! »',
    '« Vingt balles sous la porte et je fais tourner la file dans l’autre sens. »',
    '« Circulez, on reprend par l’autre bout du couloir ! »',
    '« Couvre-feu avancé, le suivant prend une corvée bonus. »',
    '« Ici c’est moi le règlement, et le règlement vient de tourner. »',
  ],
  tunnel: [
    '« Six ans à gratter le béton avec une petite cuillère en plastique… »',
    '« Derrière le poster de Rita, y’avait la sortie vers la buanderie. »',
    '« Jette le lest dans le conduit, mais le savon passe pas la grille ! »',
    '« Rendez-vous de l’autre côté du grillage, sans bagages. »',
    '« Plan d’évasion tatoué sur le ventre… dommage j’ai pris trois kilos. »',
  ],
  shank: [
    '« Surprise à la cantine ! C’est ton tour de passer à la caisse. »',
    '« Une fourchette limée sur le radiateur, ça fait toujours son petit effet. »',
    '« Pardon, je voulais juste te tapoter l’épaule… à toi de jouer ! »',
    '« Pas le temps de souffler, le projecteur est braqué sur toi ! »',
    '« Les salutations distinguées de la cellule d’en face. »',
  ],
  parloir: [
    '« Décroche le combiné derrière la vitre, montre-moi ce que tu caches. »',
    '« Mon cousin de l’extérieur m’a tout raconté sur ton jeu… »',
    '« Cinq minutes de parloir, pas une de plus : faisons affaire. »',
    '« Souriez, la vitre sans tain n’a aucun secret pour moi. »',
  ],
  alibi: [
    '« J’étais à l’atelier macramé toute la soirée, demandez à l’aumônier ! »',
    '« Dos au carrelage, regard au plafond, respiration calme… »',
    '« Siffle l’air de rien, personne te remarquera sous la vapeur. »',
    '« Moi ? J’ai même pas les pieds mouillés, chef. »',
  ],
  strip_search: [
    '« Écartez les bras, toussez deux fois et videz vos poches sur la table ! »',
    '« Tiens tiens… qu’est-ce qui brille en rose sous cette serviette ? »',
    '« Contrôle surprise de la brigade des douches ! »',
    '« Rien n’échappe au gant en latex réglementaire. »',
  ],
  last_meal: [
    '« Steak-frites, double dessert et trois cartes bien lourdes sur l’estomac. »',
    '« Mange tant que c’est chaud, après ça va piquer. »',
    '« Le chef recommande le supplément angoisse. »',
    '« Bon appétit au condamné de la cabine n°3 ! »',
  ],
  electric_chair: [
    '« Heu chef… vous avez oublié de mouiller l’éponge, ça va secouer tout le bloc ! »',
    '« BZZZZT ! Plus personne ne sait quelles cartes il tenait ! »',
    '« Coupure de courant au pénitencier, tout vole en l’air ! »',
  ],
  solitary: [
    '« Trente jours de trou dans le noir, avec un petit cadeau sous la porte ! »',
    '« Du calme au fond, direction l’isolement ! »',
    '« Pas de promenade aujourd’hui, médite bien sur ce que je te laisse. »',
  ],
  director: [
    '« Silence dans les rangs ! Tant qu’on ne trouve pas le coupable, tout le monde trinque ! »',
  ],
};

// base game = 59 playable cards (+ 1 rules card in physical box = 60)
const BASE_COUNTS = [
  ['soap', 6],
  ['lawyer', 4],
  ['snitch', 6],
  ['easy_prey', 6],
  ['smokes', 6],
  ['gun', 4],
  ['sewage', 4],
  ['maton', 5],
  ['tunnel', 5],
  ['shank', 5],
  ['parloir', 4],
  ['alibi', 4],
];

// couloir de la mort = 18 cards (including 4 extra soaps)
const DEATHROW_COUNTS = [
  ['soap', 4],
  ['strip_search', 4],
  ['last_meal', 4],
  ['electric_chair', 3],
  ['solitary', 3],
];

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck(options = {}) {
  const { includeDeathRow = true, includeDirector = true } = options;
  const deck = [];
  let seq = 1;
  const quoteCursor = {};

  const pushCards = (type, count, expansion) => {
    const meta = CARD_TYPES[type];
    const quotes = QUOTES[type] || [''];
    if (quoteCursor[type] === undefined) quoteCursor[type] = 0;

    for (let i = 0; i < count; i++) {
      const idx = quoteCursor[type]++;
      deck.push({
        id: `card_${seq++}`,
        type: meta.type,
        name: meta.name,
        category: meta.category,
        badge: meta.badge,
        targetMode: meta.targetMode,
        effectText: meta.effectText,
        quote: quotes[idx % quotes.length],
        variant: idx,
        expansion,
      });
    }
  };

  for (const [type, count] of BASE_COUNTS) {
    pushCards(type, count, 'base');
  }

  if (includeDeathRow) {
    for (const [type, count] of DEATHROW_COUNTS) {
      pushCards(type, count, 'deathrow');
    }
  }

  if (includeDirector) {
    pushCards('director', 1, 'promo');
  }

  return shuffle(deck);
}

module.exports = {
  CARD_TYPES,
  QUOTES,
  buildDeck,
  shuffle,
};
