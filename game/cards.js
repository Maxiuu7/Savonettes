// exact card list and counts verified card-by-card from the French physical boxes:
// Base game: 59 playable cards (+ 1 rules card = 60)
// Couloir de la mort expansion: 18 playable cards (total = 77)

const CARD_TYPES = {
  // === JEU DE BASE (59 cartes, 22 types) ===
  soap: {
    type: 'soap',
    name: 'Savonnette',
    category: 'soap',
    effectText: 'Jouable uniquement en dernier recours. Si vous devez la poser, vous perdez la partie !',
  },
  easy_prey: {
    type: 'easy_prey',
    name: 'Proie facile',
    category: 'plum',
    effectText: 'Piochez une carte.',
  },
  chain_gang: {
    type: 'chain_gang',
    name: 'Chain Gang',
    category: 'plum',
    effectText: 'Piochez 2 cartes puis regardez-les, gardez-en une et donnez l’autre à un joueur.',
  },
  sanitary_inspection: {
    type: 'sanitary_inspection',
    name: 'Inspection sanitaire',
    category: 'plum',
    effectText: 'Cherchez une carte Savonnette dans la pioche. Révélez-la et ajoutez-la à votre main. Puis, mélangez la pioche.',
  },
  jackhammer: {
    type: 'jackhammer',
    name: 'Le Marteau-piqueur',
    category: 'plum',
    effectText: 'Piochez 3 cartes.',
  },
  oops: {
    type: 'oops',
    name: 'Oups !',
    category: 'plum',
    effectText: 'Lorsque vous jouez cette carte, vous pouvez défausser une carte Savonnette de votre main sans perdre ni mettre fin au jeu.',
  },
  shank: {
    type: 'shank',
    name: 'Surin',
    category: 'red',
    effectText: 'Ciblez un autre joueur : ce dernier pioche 1 carte.',
  },
  gun: {
    type: 'gun',
    name: 'Flingue',
    category: 'red',
    effectText: 'Ciblez un autre joueur : ce dernier pioche 2 cartes.',
  },
  shotgun: {
    type: 'shotgun',
    name: 'Fusil à pompe',
    category: 'red',
    effectText: 'Ciblez un autre joueur : ce dernier pioche 3 cartes.',
  },
  snitch: {
    type: 'snitch',
    name: 'Balance',
    category: 'blue',
    effectText: 'Donnez 1 carte de votre main à un autre joueur.',
  },
  double_agent: {
    type: 'double_agent',
    name: 'Agent double',
    category: 'blue',
    effectText: 'Donnez 1 ou 2 cartes de votre main à un autre joueur.',
  },
  close_protection: {
    type: 'close_protection',
    name: 'Protection rapprochée',
    category: 'blue',
    effectText: 'Choisissez 1 à 3 cartes de votre main. Répartissez-les comme bon vous semble entre les autres joueurs.',
  },
  smokes: {
    type: 'smokes',
    name: 'Clopes',
    category: 'khaki',
    effectText: 'Choisissez 1 carte de votre main : échangez-la avec une carte prise au hasard dans la main d’un autre joueur.',
  },
  drugs: {
    type: 'drugs',
    name: 'Drogue',
    category: 'khaki',
    effectText: 'Choisissez 1 à 3 cartes de votre main. Échangez-les avec un autre joueur, en piochant le même nombre de cartes au hasard dans sa main.',
  },
  big_boss: {
    type: 'big_boss',
    name: 'Big Boss',
    category: 'boss',
    effectText: 'Échangez toute votre main avec celle d’un autre joueur, quel que soit le nombre de cartes.',
  },
  cop: {
    type: 'cop',
    name: 'Flic',
    category: 'yellow',
    effectText: 'Choisissez un joueur (vous compris) : ce dernier passera son prochain tour.',
  },
  lawyer: {
    type: 'lawyer',
    name: 'Avocat',
    category: 'yellow',
    effectText: 'Ciblez un autre joueur qui n’a plus de cartes. Ce dernier pioche 5 nouvelles cartes et revient dans le jeu.',
  },
  judge: {
    type: 'judge',
    name: 'Juge',
    category: 'yellow',
    effectText: 'Choisissez une carte dans la pioche et mélangez la pioche. Puis jouez immédiatement la carte choisie.',
  },
  sewage: {
    type: 'sewage',
    name: "Remontée d'égouts",
    category: 'indigo',
    effectText: 'Choisissez une carte dans la défausse et jouez-la immédiatement.',
  },
  magic_ball: {
    type: 'magic_ball',
    name: 'Boule magique',
    category: 'indigo',
    effectText: 'Choisissez un joueur (vous compris) : ce dernier mélange sa main dans la pioche. Puis, il pioche 5 cartes.',
  },
  death_row_guy: {
    type: 'death_row_guy',
    name: 'Condamné à mort (vivant)',
    category: 'indigo',
    effectText: 'Choisissez un joueur (vous compris) : tout le monde lui donne ses cartes Savonnette.',
  },
  not_a_soap: {
    type: 'not_a_soap',
    name: 'Protection',
    category: 'indigo',
    effectText: 'Ceci n’est pas une savonnette. Placez une carte Savonnette de votre main face cachée sur le sommet de la pioche.',
  },

  // === EXTENSION COULOIR DE LA MORT (+18 cartes, +7 nouveaux types) ===
  strip_search: {
    type: 'strip_search',
    name: 'Fouille au corps',
    category: 'teal',
    effectText: 'Volez une carte au hasard dans la main d’un autre joueur.',
  },
  robin_fingers: {
    type: 'robin_fingers',
    name: 'Robin des Doigts',
    category: 'teal',
    effectText: 'Regardez la main d’un autre joueur et volez-lui une carte de votre choix.',
  },
  last_meal: {
    type: 'last_meal',
    name: 'Dernier Repas',
    category: 'indigo',
    effectText: 'Annoncez une carte du jeu. Tous les joueurs ayant cette carte en main doivent vous en donner un exemplaire.',
  },
  solitary: {
    type: 'solitary',
    name: 'Au trou !',
    category: 'red',
    effectText: 'Annulez l’effet d’une carte ! (y compris une Savonnette). Jouable immédiatement après une autre carte, même hors tour.',
  },
  electric_chair: {
    type: 'electric_chair',
    name: 'La Chaise électrique',
    category: 'hazard',
    effectText: 'Chaque joueur choisit un autre joueur et lui donne toutes ses Savonnettes (sauf celles reçues ce tour).',
  },
  swiss_shank: {
    type: 'swiss_shank',
    name: 'Surin Suisse',
    category: 'indigo',
    effectText: 'Tout le monde pioche une carte.',
  },
  director: {
    type: 'director',
    name: 'Le Directeur',
    category: 'yellow',
    effectText: 'Choisissez une carte dans la pioche et donnez-la à un autre joueur. Puis mélangez la pioche.',
  },
};

const SOAP_BASE_VARIANTS = [
  { subtitle: 'Savon ♂', quote: '« Dis bonjour à ma petite savonnette ! »' },
  { subtitle: 'Lâche-moi', quote: '« Personne ne laisse Bébé dans un coin. »' },
  { subtitle: 'Ramasse-moi', quote: '« Je reviendrai… mais pas pour la ramasser. »' },
  { subtitle: 'Laisse-toi faire', quote: '« Que la mousse soit avec toi. »' },
  { subtitle: 'Penche-toi', quote: '« La vie c’est comme une boîte à savon… »' },
  { subtitle: 'Hard Time', quote: '« Houston, on a un problème. »' },
  { subtitle: 'Laisse glisser', quote: '« J’adore l’odeur du savon rose au petit matin. »' },
];

const SOAP_DEATHROW_VARIANTS = [
  { subtitle: 'Amour Profond', quote: '« 20 000 volts d’affection pure. »' },
  { subtitle: 'Culbute', quote: '« Un petit pas dans la douche, un grand plongeon. »' },
  { subtitle: 'Coïtus Interruptus', quote: '« Coupé en plein élan ! »' },
  { subtitle: 'Game Over', quote: '« Terminus, tout le monde descend ! »' },
];

const QUOTES = {
  easy_prey: [
    '« Un joli p’tit blanc comme toi dans une prison d’État, ça va pas arranger tes hémorroïdes. »',
    '« J’ai une mauvaise nouvelle et une mauvaise nouvelle. »',
    '« Tu vas où là ? — Aux toilettes, j’ai pas le droit de porter des objets lourds. »',
    '« Bienvenue au bloc D, le bleu. »',
  ],
  chain_gang: [
    '« Que tu sois à 500 m ou à l’autre bout du monde, tu seras toujours mon frère. »',
    '« Mon esprit et mon âme ne feront qu’un. »',
    '« Un bon arbitre entre deux mecs, il y a toutes les couilles du monde ! »',
  ],
  sanitary_inspection: [
    '« On est venus, on a vu et il l’a eu dans le cul ! »',
    '« J’ai peine à croire qu’il soit en train de quêter pour la Croix-Rouge ! »',
  ],
  jackhammer: [
    '« Mais pour qui prenez-vous cet homme, pour un Dieu ? — Dieu aurait pitié, lui non ! »',
  ],
  oops: [
    '« Je vais te laisser 10 minutes pour enlever tes mains de ma queue. »',
  ],
  shank: [
    '« Une lame dans une gorge d’enfant, ça s’enfonce comme dans du beurre. »',
    '« Tu as semblé un brave gars, j’ai horreur de te tuer. »',
    '« Ce n’est qu’un couteau… »',
  ],
  gun: [
    '« Une balle dit toujours la vérité. »',
    '« C’est un 44 Magnum, le plus puissant soufflant qu’il y ait au monde… »',
  ],
  shotgun: [
    '« Moi je ne vous reconnais aucune autorité. — Tu vas reconnaître un fusil dans le cul ! »',
  ],
  snitch: [
    '« T’es qui toi ? — Moi je suis le gars qui fait son boulot. »',
    '« Quand on pisse dans son froc, on n’est pas au chaud longtemps. »',
    '« Vous avez gâché un plan bien huilé. »',
  ],
  double_agent: [
    '« Dans CIA, il y a le mot intelligence. Ça m’a toujours étonné. »',
    '« Le FBI c’est comme les champignons : laissez-les dans le noir ! »',
  ],
  close_protection: [
    '« Protège cette entrée comme si c’était le trou de ta sœur ! »',
  ],
  smokes: [
    '« Il est interdit de fumer dans cet immeuble ! Qu’allez-vous faire, m’inculper pour fumage ? »',
    '« Il y a quelque chose dans l’air et ce n’est pas de l’amour. »',
  ],
  drugs: [
    '« On se serait shooté à la vitamine C si ça avait été illégal. »',
    '« Il ne faut jamais tourner le dos à un drogué. »',
    '« Je rentre avec un bac en marijuana et j’en ressors avec un doctorat ! »',
  ],
  big_boss: [
    '« Ce n’est pas moi qui suis enfermé avec vous, c’est vous qui êtes enfermés avec moi ! »',
  ],
  cop: [
    '« J’ai une bonne et une mauvaise nouvelle : je suis suspendu et j’en ai rien à foutre ! »',
    '« Vas-y, fais-moi plaisir ! »',
    '« T’as déjà rencontré des gens que t’as pas tués ? »',
  ],
  lawyer: [
    '« La culpabilité, c’est un lourd fardeau. Tout ce que tu as à faire, c’est de t’en débarrasser. »',
    '« Tu voulais que je sois avocat, maman ? »',
    '« La justice, c’est comme la Sainte Vierge… »',
  ],
  judge: [
    '« Qu’est-il arrivé à votre nez ? — Je l’ai jugé. »',
  ],
  sewage: [
    '« Cogno regarde ça ! J’ai des mains faites pour l’or mais elles sont dans la merde ! »',
  ],
  magic_ball: [
    '« Je ne lui prédis pas un grand avenir. »',
  ],
  death_row_guy: [
    '« T’as pas une gueule de porte-bonheur ! »',
  ],
  not_a_soap: [
    '« Je n’ai confiance qu’en deux hommes : le premier c’est moi, et l’autre c’est pas vous. »',
  ],
  strip_search: [
    '« Mon Dieu ! On ne m’avait plus baisée comme ça depuis l’école primaire. »',
    '« Vous voulez un whisky ? — Juste un doigt. »',
  ],
  robin_fingers: [
    '« Où est-ce que les missiles sont localisés ? — Tout près… »',
  ],
  last_meal: [
    '« Spartiates ! Mangez vos victuailles avec appétit, car ce soir nous dînerons en enfer ! »',
  ],
  solitary: [
    '« Trente jours de mitard, coup annulé ! »',
  ],
  electric_chair: [
    '« Il a oublié de mouiller l’éponge… »',
  ],
  swiss_shank: [
    '« Deux fois plus de rapidité, deux fois plus meurtrier. »',
  ],
  director: [
    '« Mettez votre confiance en Dieu, votre cul m’appartient maintenant. »',
  ],
};

// Exact 59 playable cards in the base box:
// 7 + 6 + 4 + 2 + 1 + 1 + 4 + 2 + 1 + 5 + 3 + 1 + 5 + 4 + 1 + 4 + 3 + 1 + 1 + 1 + 1 + 1 = 59
const BASE_COUNTS = [
  ['soap', 7],
  ['easy_prey', 6],
  ['chain_gang', 4],
  ['sanitary_inspection', 2],
  ['jackhammer', 1],
  ['oops', 1],
  ['shank', 4],
  ['gun', 2],
  ['shotgun', 1],
  ['snitch', 5],
  ['double_agent', 3],
  ['close_protection', 1],
  ['smokes', 5],
  ['drugs', 4],
  ['big_boss', 1],
  ['cop', 4],
  ['lawyer', 3],
  ['judge', 1],
  ['sewage', 1],
  ['magic_ball', 1],
  ['death_row_guy', 1],
  ['not_a_soap', 1],
];

// Exact 18 cards in Couloir de la mort:
// 4 + 4 + 1 + 1 + 4 + 1 + 1 + 1 + 1 = 18 (Total = 77)
const DEATHROW_COUNTS = [
  ['soap', 4],
  ['strip_search', 4],
  ['robin_fingers', 1],
  ['last_meal', 1],
  ['solitary', 4],
  ['lawyer', 1],
  ['electric_chair', 1],
  ['swiss_shank', 1],
  ['director', 1],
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
  const { includeDeathRow = true } = options;
  const deck = [];
  let seq = 1;
  const quoteCursor = {};

  const pushCards = (type, count, expansion) => {
    const meta = CARD_TYPES[type];
    if (quoteCursor[type] === undefined) quoteCursor[type] = 0;

    for (let i = 0; i < count; i++) {
      const idx = quoteCursor[type]++;

      if (type === 'soap') {
        const soapInfo =
          expansion === 'deathrow'
            ? SOAP_DEATHROW_VARIANTS[i % SOAP_DEATHROW_VARIANTS.length]
            : SOAP_BASE_VARIANTS[i % SOAP_BASE_VARIANTS.length];
        deck.push({
          id: `card_${seq++}`,
          type: meta.type,
          name: `Savonnette • ${soapInfo.subtitle}`,
          soapStamp: soapInfo.subtitle.toUpperCase(),
          baseName: meta.name,
          category: meta.category,
          effectText: meta.effectText,
          quote: soapInfo.quote,
          variant: idx,
          expansion,
        });
        continue;
      }

      const list = QUOTES[type] || [''];
      deck.push({
        id: `card_${seq++}`,
        type: meta.type,
        name: meta.name,
        baseName: meta.name,
        category: meta.category,
        effectText: meta.effectText,
        quote: list[idx % list.length],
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

  return shuffle(deck);
}

module.exports = {
  CARD_TYPES,
  QUOTES,
  BASE_COUNTS,
  DEATHROW_COUNTS,
  buildDeck,
  shuffle,
};
