// renders all 29 authentic comic card illustrations + mustard-yellow card back + mugshot badges

const JPG_CARDS = new Set([
  'soap',
  'easy_prey',
  'chain_gang',
  'sanitary_inspection',
  'jackhammer',
  'oops',
  'gun',
  'shotgun',
  'shank',
  'snitch',
  'double_agent',
  'close_protection',
  'smokes',
  'drugs',
  'big_boss',
  'cop',
  'lawyer',
  'judge',
  'sewage',
  'magic_ball',
  'death_row_guy',
  'not_a_soap',
  'strip_search',
  'robin_fingers',
  'last_meal',
  'solitary',
  'electric_chair',
  'swiss_shank',
  'director',
]);

export function getCardArtHtml(type) {
  const safeType = JPG_CARDS.has(type) ? type : 'soap';
  return `<img src="/img/cards/${encodeURIComponent(safeType)}.jpg" alt="" loading="eager" draggable="false" />`;
}

export const getCardArtSvg = getCardArtHtml;

// warm mustard-yellow card back with central crimson-pink soap crest
export function getCardBackSvg() {
  return `
  <svg viewBox="0 0 140 198" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="2" width="136" height="194" rx="9" fill="#dec041" stroke="#141312" stroke-width="4.5"/>
    <rect x="10" y="10" width="120" height="178" rx="5" fill="none" stroke="#a68b20" stroke-width="2"/>
    <circle cx="70" cy="99" r="39" fill="#c82354" stroke="#141312" stroke-width="3.6"/>
    <circle cx="70" cy="99" r="33" fill="none" stroke="#ff9ec0" stroke-width="1.6" stroke-dasharray="4 3"/>
    <g transform="rotate(-20 70 99)">
      <rect x="46" y="83" width="48" height="32" rx="9" fill="#f76ca5" stroke="#141312" stroke-width="3.2"/>
      <rect x="53" y="88" width="34" height="22" rx="5" fill="#e04987" stroke="#141312" stroke-width="1.8"/>
      <path d="M54 88 Q69 84 82 88" stroke="#ffd6e7" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    </g>
    <circle cx="46" cy="74" r="5.5" fill="#ffffff" stroke="#141312" stroke-width="2"/>
    <circle cx="94" cy="123" r="6" fill="#ffffff" stroke="#141312" stroke-width="2"/>
    <circle cx="91" cy="73" r="3.8" fill="#ffffff" stroke="#141312" stroke-width="1.8"/>
  </svg>`;
}

const MUGSHOT_PORTRAITS = {
  '🧼': { bg: '#c82354', skin: '#fad0b4', hair: '#6b4428', acc: 'soap', label: 'Le Bleu' },
  '🪒': { bg: '#991b1b', skin: '#e8b496', hair: '#18181b', acc: 'scar', label: 'Le Surin' },
  '⛓️': { bg: '#772d6b', skin: '#d58e67', hair: '#1e2024', acc: 'bandana', label: 'Le Costaud' },
  '🦆': { bg: '#687454', skin: '#858a91', hair: '#686d73', acc: 'wolf', label: 'Big Wolf' },
  '🪠': { bg: '#352950', skin: '#f1c2a5', hair: '#7c2d12', acc: 'beanie', label: 'Le Plombier' },
  '🚬': { bg: '#5c6b48', skin: '#d6a182', hair: '#27272a', acc: 'cigar', label: 'Le Trafiquant' },
  '👨‍⚖️': { bg: '#c7a429', skin: '#ebd0ba', hair: '#ece8dc', acc: 'wig', label: 'Le Juge' },
  '🚨': { bg: '#b45309', skin: '#9c613d', hair: '#18181b', acc: 'shades', label: 'Le Maton' },
  '🧽': { bg: '#287d65', skin: '#f7cfb6', hair: '#18191e', acc: 'glasses', label: "L'Avocate" },
  '🐀': { bg: '#335c85', skin: '#9499a1', hair: '#71717a', acc: 'rat', label: 'La Balance' },
};

export const AVATAR_PHOTOS = {
  p1: '/img/avatars/p1.jpg',
  p2: '/img/avatars/p2.jpg',
  p3: '/img/avatars/p3.jpg',
  p4: '/img/avatars/p4.jpg',
  p5: '/img/avatars/p5.jpg',
  p6: '/img/avatars/p6.png',
  p7: '/img/avatars/p7.png',
  p8: '/img/avatars/p8.jpg',
};

export function getAvatarSvg(key) {
  if (AVATAR_PHOTOS[key]) {
    return `<img class="avatar-photo" src="${AVATAR_PHOTOS[key]}" alt="" loading="eager" draggable="false" />`;
  }
  const m = MUGSHOT_PORTRAITS[key] || MUGSHOT_PORTRAITS['🧼'];

  if (m.acc === 'wolf') {
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="8" fill="${m.bg}"/>
      <polygon points="14,24 10,6 26,18" fill="#7d8288" stroke="#111" stroke-width="2.6"/>
      <polygon points="50,24 54,6 38,18" fill="#7d8288" stroke="#111" stroke-width="2.6"/>
      <path d="M12 64 C14 48 24 44 32 44 C40 44 50 48 52 64 Z" fill="#18191d" stroke="#111" stroke-width="2.6"/>
      <polygon points="27,44 37,44 32,58" fill="#f5f2e8"/>
      <path d="M15 24 C18 14 46 14 49 24 L52 36 L42 46 L22 46 L12 36 Z" fill="#858a91" stroke="#111" stroke-width="2.6"/>
      <rect x="16" y="24" width="14" height="8" rx="2" fill="#ef5b8d" stroke="#111" stroke-width="2.2"/>
      <rect x="34" y="24" width="14" height="8" rx="2" fill="#ef5b8d" stroke="#111" stroke-width="2.2"/>
      <circle cx="32" cy="36" r="3.5" fill="#111"/>
    </svg>`;
  }

  if (m.acc === 'rat') {
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="8" fill="${m.bg}"/>
      <circle cx="14" cy="18" r="9" fill="#9ca3af" stroke="#111" stroke-width="2.6"/>
      <circle cx="14" cy="18" r="5" fill="#f4afba"/>
      <circle cx="50" cy="18" r="9" fill="#9ca3af" stroke="#111" stroke-width="2.6"/>
      <circle cx="50" cy="18" r="5" fill="#f4afba"/>
      <path d="M12 64 C14 48 24 44 32 44 C40 44 50 48 52 64 Z" fill="#ea6a15" stroke="#111" stroke-width="2.6"/>
      <path d="M17 24 C20 14 44 14 47 24 L45 42 C42 48 22 48 19 42 Z" fill="#9ca3af" stroke="#111" stroke-width="2.6"/>
      <circle cx="26" cy="29" r="3" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="27" cy="29" r="1.3" fill="#111"/>
      <circle cx="38" cy="29" r="3" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="37" cy="29" r="1.3" fill="#111"/>
      <circle cx="32" cy="37" r="3.5" fill="#f472b6" stroke="#111" stroke-width="2"/>
      <rect x="29" y="42" width="6" height="4" fill="#fff" stroke="#111" stroke-width="1.6"/>
    </svg>`;
  }

  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <rect width="64" height="64" rx="8" fill="${m.bg}"/>
    <line x1="0" y1="18" x2="64" y2="18" stroke="rgba(0,0,0,0.18)" stroke-width="1.5"/>
    <line x1="0" y1="34" x2="64" y2="34" stroke="rgba(0,0,0,0.18)" stroke-width="1.5"/>
    <path d="M10 64 C13 48 22 44 32 44 C42 44 51 48 54 64 Z" fill="${m.acc === 'wig' ? '#18191d' : m.acc === 'glasses' ? '#2d7a47' : '#ea6a15'}" stroke="#111" stroke-width="2.6"/>
    ${m.acc === 'wig' ? `<circle cx="17" cy="28" r="8" fill="#ece8dc" stroke="#111" stroke-width="2.4"/><circle cx="47" cy="28" r="8" fill="#ece8dc" stroke="#111" stroke-width="2.4"/>` : ''}
    <path d="M19 23 C19 12 45 12 45 23 L43 39 C41 47 23 47 21 39 Z" fill="${m.skin}" stroke="#111" stroke-width="2.6"/>
    <path d="M18 24 C18 11 46 11 46 24 C38 19 26 19 18 24 Z" fill="${m.hair}" stroke="#111" stroke-width="2.5"/>
    ${
      m.acc === 'shades'
        ? `<rect x="21" y="25" width="10" height="7" rx="2" fill="#111"/><rect x="33" y="25" width="10" height="7" rx="2" fill="#111"/><line x1="31" y1="27" x2="33" y2="27" stroke="#facc15" stroke-width="2"/>`
        : m.acc === 'glasses'
        ? `<rect x="20" y="25" width="10" height="6" rx="1" fill="#e0f2fe" stroke="#111" stroke-width="2"/><rect x="34" y="25" width="10" height="6" rx="1" fill="#e0f2fe" stroke="#111" stroke-width="2"/>`
        : `<circle cx="26" cy="28" r="2.3" fill="#111"/><circle cx="38" cy="28" r="2.3" fill="#111"/>`
    }
    ${m.acc === 'scar' ? `<line x1="36" y1="22" x2="41" y2="34" stroke="#991b1b" stroke-width="2.2"/>` : ''}
    ${m.acc === 'cigar' ? `<rect x="33" y="37" width="16" height="4" rx="1.5" fill="#7c3f1d" stroke="#111" stroke-width="1.8"/>` : `<path d="M26 38 Q32 41 38 37" fill="none" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>`}
  </svg>`;
}

export function getAvatarLabel(key) {
  if (AVATAR_PHOTOS[key]) return `Détenu #${key.slice(1)}`;
  return MUGSHOT_PORTRAITS[key]?.label || 'Détenu';
}
