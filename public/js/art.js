// original cartoon svg illustrations for all 17 card types + card back

export function getCardArtSvg(type, variant = 0) {
  switch (type) {
    case 'soap': {
      const faces = [
        // cheeky grin
        `<circle cx="88" cy="76" r="5" fill="#18181b"/><circle cx="116" cy="72" r="5" fill="#18181b"/>
         <path d="M88 90 Q104 104 120 86" stroke="#18181b" stroke-width="4" fill="none" stroke-linecap="round"/>
         <path d="M108 94 Q113 105 118 93" fill="#ef4444" stroke="#18181b" stroke-width="2"/>`,
        // evil wink
        `<path d="M82 74 L95 78 L83 82" stroke="#18181b" stroke-width="4" fill="none" stroke-linecap="round"/>
         <circle cx="116" cy="73" r="5.5" fill="#18181b"/>
         <path d="M87 92 Q105 82 121 92" stroke="#18181b" stroke-width="4" fill="none" stroke-linecap="round"/>`,
        // skull soap (death row vibe)
        `<circle cx="90" cy="75" r="6" fill="#18181b"/><circle cx="114" cy="72" r="6" fill="#18181b"/>
         <polygon points="102,80 98,87 106,87" fill="#18181b"/>
         <path d="M90 94 L116 91 M95 90 L96 98 M103 89 L104 97 M111 88 L112 96" stroke="#18181b" stroke-width="2.5"/>`,
        // innocent whistle
        `<circle cx="89" cy="74" r="4.5" fill="#18181b"/><circle cx="114" cy="71" r="4.5" fill="#18181b"/>
         <circle cx="106" cy="90" r="5" fill="#18181b"/>`,
      ];
      const face = faces[variant % faces.length];
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#ffe4f0"/>
        <path d="M0 118 Q50 108 100 118 T200 118 L200 150 L0 150 Z" fill="#bae6fd" stroke="#18181b" stroke-width="3"/>
        <path d="M18 128 Q45 120 75 130" stroke="#38bdf8" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M125 132 Q155 124 182 133" stroke="#38bdf8" stroke-width="3" fill="none" stroke-linecap="round"/>
        <!-- slip motion lines -->
        <path d="M22 86 Q12 68 28 52" stroke="#ec4899" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <path d="M175 62 Q188 78 172 95" stroke="#ec4899" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <!-- tilted glossy soap bar -->
        <g transform="rotate(-11 102 80)">
          <rect x="46" y="48" width="112" height="68" rx="24" fill="#db2777" stroke="#18181b" stroke-width="4"/>
          <rect x="46" y="42" width="112" height="64" rx="22" fill="#ff6ea8" stroke="#18181b" stroke-width="4"/>
          <rect x="58" y="51" width="88" height="46" rx="14" fill="#ff85b8" stroke="#be185d" stroke-width="2" stroke-dasharray="5 3"/>
          <path d="M62 56 Q85 48 112 54" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.85"/>
        </g>
        ${face}
        <!-- foam bubbles -->
        <circle cx="48" cy="40" r="11" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <circle cx="64" cy="30" r="7" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="154" cy="38" r="13" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <circle cx="140" cy="25" r="6" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="164" cy="108" r="9" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
        <polygon points="154,18 157,25 164,28 157,31 154,38 151,31 144,28 151,25" fill="#facc15" stroke="#18181b" stroke-width="1.5"/>
      </svg>`;
    }

    case 'lawyer':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#ede9fe"/>
        <circle cx="100" cy="78" r="56" fill="#ddd6fe"/>
        <!-- suit shoulders -->
        <path d="M40 148 L56 98 L144 98 L160 148 Z" fill="#312e81" stroke="#18181b" stroke-width="4"/>
        <polygon points="100,98 84,135 116,135" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <polygon points="100,104 94,132 100,142 106,132" fill="#e11d48" stroke="#18181b" stroke-width="2.5"/>
        <!-- head -->
        <circle cx="100" cy="64" r="30" fill="#fed7aa" stroke="#18181b" stroke-width="4"/>
        <!-- slick hair -->
        <path d="M70 58 Q74 28 108 32 Q132 34 130 58 Q115 44 70 58 Z" fill="#1e1b4b" stroke="#18181b" stroke-width="3.5"/>
        <!-- glasses & shark grin -->
        <rect x="78" y="54" width="18" height="12" rx="3" fill="#bae6fd" stroke="#18181b" stroke-width="3"/>
        <rect x="104" y="54" width="18" height="12" rx="3" fill="#bae6fd" stroke="#18181b" stroke-width="3"/>
        <line x1="96" y1="60" x2="104" y2="60" stroke="#18181b" stroke-width="3"/>
        <path d="M84 76 L116 76 Q100 92 84 76 Z" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <!-- contract paper +5 -->
        <g transform="rotate(12 156 76)">
          <rect x="134" y="46" width="44" height="56" rx="4" fill="#fef9c3" stroke="#18181b" stroke-width="3.5"/>
          <text x="156" y="76" text-anchor="middle" font-family="Impact, sans-serif" font-size="22" fill="#dc2626">+5</text>
          <line x1="141" y1="86" x2="171" y2="86" stroke="#18181b" stroke-width="2.5"/>
          <line x1="141" y1="93" x2="165" y2="93" stroke="#18181b" stroke-width="2.5"/>
        </g>
        <!-- gavel -->
        <g transform="rotate(-28 42 74)">
          <rect x="24" y="54" width="34" height="16" rx="4" fill="#92400e" stroke="#18181b" stroke-width="3"/>
          <rect x="37" y="70" width="8" height="34" rx="2" fill="#b45309" stroke="#18181b" stroke-width="3"/>
        </g>
      </svg>`;

    case 'snitch':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#fef3c7"/>
        <!-- prison bars background -->
        <line x1="35" y1="0" x2="35" y2="150" stroke="#d97706" stroke-width="4" opacity="0.35"/>
        <line x1="75" y1="0" x2="75" y2="150" stroke="#d97706" stroke-width="4" opacity="0.35"/>
        <line x1="125" y1="0" x2="125" y2="150" stroke="#d97706" stroke-width="4" opacity="0.35"/>
        <line x1="165" y1="0" x2="165" y2="150" stroke="#d97706" stroke-width="4" opacity="0.35"/>
        <!-- sneaky rat/inmate -->
        <path d="M44 148 Q54 98 98 100 Q138 102 146 148 Z" fill="#fb923c" stroke="#18181b" stroke-width="4"/>
        <circle cx="95" cy="68" r="28" fill="#fed7aa" stroke="#18181b" stroke-width="4"/>
        <!-- striped beanie -->
        <path d="M67 58 Q95 24 123 58 Z" fill="#facc15" stroke="#18181b" stroke-width="3.5"/>
        <path d="M72 48 L118 48" stroke="#18181b" stroke-width="5"/>
        <!-- shifty eyes -->
        <ellipse cx="86" cy="66" rx="7" ry="5" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="90" cy="66" r="3" fill="#18181b"/>
        <ellipse cx="108" cy="66" rx="7" ry="5" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="112" cy="66" r="3" fill="#18181b"/>
        <path d="M88 82 Q102 88 112 79" stroke="#18181b" stroke-width="3" fill="none" stroke-linecap="round"/>
        <!-- hand sliding secret card -->
        <g transform="rotate(16 154 96)">
          <rect x="134" y="68" width="38" height="52" rx="6" fill="#ff6ea8" stroke="#18181b" stroke-width="3.5"/>
          <text x="153" y="101" text-anchor="middle" font-family="Impact, sans-serif" font-size="24" fill="#18181b">?</text>
        </g>
        <path d="M122 108 L142 102" stroke="#18181b" stroke-width="5" stroke-linecap="round"/>
      </svg>`;

    case 'easy_prey':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#ffedd5"/>
        <!-- crosshair -->
        <circle cx="100" cy="75" r="52" fill="#fed7aa" stroke="#ea580c" stroke-width="4" stroke-dasharray="8 5"/>
        <line x1="100" y1="12" x2="100" y2="34" stroke="#dc2626" stroke-width="4"/>
        <line x1="100" y1="116" x2="100" y2="138" stroke="#dc2626" stroke-width="4"/>
        <line x1="36" y1="75" x2="58" y2="75" stroke="#dc2626" stroke-width="4"/>
        <line x1="142" y1="75" x2="164" y2="75" stroke="#dc2626" stroke-width="4"/>
        <!-- scared rubber ducky in prison stripes -->
        <ellipse cx="100" cy="96" rx="38" ry="26" fill="#facc15" stroke="#18181b" stroke-width="4"/>
        <circle cx="96" cy="58" r="22" fill="#facc15" stroke="#18181b" stroke-width="4"/>
        <path d="M112 56 L132 62 L112 69 Z" fill="#f97316" stroke="#18181b" stroke-width="3.5"/>
        <circle cx="92" cy="54" r="6" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="93" cy="54" r="2.5" fill="#18181b"/>
        <!-- sweat drop -->
        <path d="M72 42 Q66 54 72 58 Q78 54 72 42 Z" fill="#38bdf8" stroke="#18181b" stroke-width="2"/>
        <!-- +2 badge -->
        <circle cx="156" cy="38" r="20" fill="#dc2626" stroke="#18181b" stroke-width="3.5"/>
        <text x="156" y="45" text-anchor="middle" font-family="Impact, sans-serif" font-size="20" fill="#ffffff">+2</text>
      </svg>`;

    case 'smokes':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#fef9c3"/>
        <!-- smoke curls -->
        <path d="M62 42 Q52 24 68 14" stroke="#94a3b8" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M142 38 Q154 20 138 10" stroke="#94a3b8" stroke-width="4" fill="none" stroke-linecap="round"/>
        <!-- protruding cigarettes -->
        <rect x="76" y="28" width="12" height="40" rx="3" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <rect x="76" y="28" width="12" height="10" fill="#f97316" stroke="#18181b" stroke-width="2"/>
        <rect x="94" y="22" width="12" height="44" rx="3" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <rect x="94" y="22" width="12" height="10" fill="#f97316" stroke="#18181b" stroke-width="2"/>
        <rect x="112" y="30" width="12" height="38" rx="3" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <rect x="112" y="30" width="12" height="10" fill="#f97316" stroke="#18181b" stroke-width="2"/>
        <!-- cigarette pack -->
        <rect x="64" y="54" width="72" height="82" rx="8" fill="#dc2626" stroke="#18181b" stroke-width="4"/>
        <polygon points="64,80 100,104 136,80 136,136 64,136" fill="#ffffff" stroke="#18181b" stroke-width="3.5"/>
        <circle cx="100" cy="112" r="11" fill="#facc15" stroke="#18181b" stroke-width="3"/>
        <!-- swap arrows -->
        <path d="M26 84 Q42 66 54 78" stroke="#18181b" stroke-width="4" fill="none" stroke-linecap="round"/>
        <polygon points="56,82 46,82 54,70" fill="#18181b"/>
        <path d="M174 96 Q158 114 146 102" stroke="#18181b" stroke-width="4" fill="none" stroke-linecap="round"/>
        <polygon points="144,98 154,98 146,110" fill="#18181b"/>
      </svg>`;

    case 'gun':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#fee2e2"/>
        <!-- comic burst -->
        <polygon points="100,10 118,38 152,22 140,56 178,66 146,88 168,120 130,114 118,142 96,116 62,136 68,100 30,96 58,72 36,40 74,46" fill="#facc15" stroke="#18181b" stroke-width="3"/>
        <!-- cartoon makeshift pistol + duct tape -->
        <g transform="rotate(-10 98 78)">
          <rect x="48" y="52" width="96" height="28" rx="6" fill="#475569" stroke="#18181b" stroke-width="4"/>
          <rect x="138" y="57" width="14" height="18" rx="3" fill="#1e293b" stroke="#18181b" stroke-width="3.5"/>
          <path d="M56 80 L44 122 L74 122 L84 80 Z" fill="#78350f" stroke="#18181b" stroke-width="4"/>
          <!-- orange tape wrap -->
          <rect x="78" y="50" width="18" height="32" fill="#f97316" stroke="#18181b" stroke-width="3"/>
          <path d="M84 80 Q96 96 102 80" stroke="#18181b" stroke-width="3.5" fill="none"/>
        </g>
      </svg>`;

    case 'sewage':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#ecfccb"/>
        <!-- toxic geyser -->
        <path d="M74 96 Q58 46 38 38 Q78 22 100 44 Q124 18 162 38 Q138 50 126 96 Z" fill="#84cc16" stroke="#18181b" stroke-width="3.5"/>
        <!-- shower floor drain / pipe -->
        <ellipse cx="100" cy="108" rx="58" ry="20" fill="#64748b" stroke="#18181b" stroke-width="4"/>
        <ellipse cx="100" cy="108" rx="42" ry="12" fill="#4d7c0f" stroke="#18181b" stroke-width="3"/>
        <!-- slime bubbles -->
        <circle cx="62" cy="56" r="9" fill="#bef264" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="138" cy="52" r="11" fill="#bef264" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="102" cy="26" r="8" fill="#bef264" stroke="#18181b" stroke-width="2.5"/>
        <!-- plunger -->
        <g transform="rotate(22 152 92)">
          <rect x="148" y="34" width="8" height="58" rx="3" fill="#b45309" stroke="#18181b" stroke-width="3"/>
          <path d="M132 92 Q152 72 172 92 Z" fill="#e11d48" stroke="#18181b" stroke-width="3.5"/>
        </g>
      </svg>`;

    case 'maton':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#dbeafe"/>
        <!-- circular reverse arrows -->
        <path d="M42 94 A58 58 0 0 1 154 58" stroke="#2563eb" stroke-width="6" fill="none" stroke-linecap="round"/>
        <polygon points="160,68 144,62 158,48" fill="#2563eb"/>
        <path d="M158 96 A58 58 0 0 1 46 116" stroke="#2563eb" stroke-width="6" fill="none" stroke-linecap="round"/>
        <polygon points="40,106 56,112 42,126" fill="#2563eb"/>
        <!-- guard head & cap -->
        <circle cx="100" cy="84" r="28" fill="#fed7aa" stroke="#18181b" stroke-width="4"/>
        <path d="M64 64 L136 64 L126 38 L74 38 Z" fill="#1e3a8a" stroke="#18181b" stroke-width="4"/>
        <path d="M62 64 Q100 76 138 64" fill="#0f172a" stroke="#18181b" stroke-width="4"/>
        <circle cx="100" cy="50" r="6" fill="#facc15" stroke="#18181b" stroke-width="2"/>
        <!-- aviator sunglasses & mustache -->
        <rect x="78" y="72" width="19" height="12" rx="4" fill="#0f172a" stroke="#18181b" stroke-width="2.5"/>
        <rect x="103" y="72" width="19" height="12" rx="4" fill="#0f172a" stroke="#18181b" stroke-width="2.5"/>
        <path d="M82 96 Q100 88 118 96 Q100 104 82 96 Z" fill="#451a03" stroke="#18181b" stroke-width="2.5"/>
      </svg>`;

    case 'tunnel':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#cbd5e1"/>
        <!-- brick lines -->
        <line x1="0" y1="40" x2="200" y2="40" stroke="#94a3b8" stroke-width="3"/>
        <line x1="0" y1="80" x2="200" y2="80" stroke="#94a3b8" stroke-width="3"/>
        <line x1="0" y1="120" x2="200" y2="120" stroke="#94a3b8" stroke-width="3"/>
        <!-- jagged hole in wall -->
        <polygon points="56,34 86,20 128,28 148,58 142,106 108,128 64,122 44,86" fill="#0f172a" stroke="#18181b" stroke-width="4"/>
        <circle cx="98" cy="76" r="24" fill="#1e293b"/>
        <!-- spoon -->
        <g transform="rotate(-32 132 94)">
          <rect x="104" y="90" width="56" height="8" rx="4" fill="#e2e8f0" stroke="#18181b" stroke-width="3"/>
          <ellipse cx="96" cy="94" rx="16" ry="11" fill="#f8fafc" stroke="#18181b" stroke-width="3"/>
        </g>
        <!-- peeled poster corner -->
        <polygon points="36,18 78,18 52,58 36,58" fill="#fda4af" stroke="#18181b" stroke-width="3"/>
      </svg>`;

    case 'shank':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#ffe4e6"/>
        <circle cx="100" cy="75" r="54" fill="#fecdd3"/>
        <!-- toothbrush shank -->
        <g transform="rotate(-28 100 76)">
          <polygon points="108,66 168,76 108,86" fill="#e2e8f0" stroke="#18181b" stroke-width="4"/>
          <rect x="36" y="67" width="76" height="18" rx="6" fill="#f97316" stroke="#18181b" stroke-width="4"/>
          <line x1="56" y1="67" x2="52" y2="85" stroke="#18181b" stroke-width="3"/>
          <line x1="72" y1="67" x2="68" y2="85" stroke="#18181b" stroke-width="3"/>
          <line x1="88" y1="67" x2="84" y2="85" stroke="#18181b" stroke-width="3"/>
        </g>
        <!-- glint star -->
        <polygon points="154,32 158,44 170,48 158,52 154,64 150,52 138,48 150,44" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/>
      </svg>`;

    case 'parloir':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#e0f2fe"/>
        <!-- glass partition -->
        <rect x="28" y="18" width="144" height="114" rx="10" fill="#bae6fd" stroke="#18181b" stroke-width="4"/>
        <line x1="42" y1="112" x2="94" y2="30" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.7"/>
        <!-- speaker grille -->
        <circle cx="100" cy="86" r="18" fill="#94a3b8" stroke="#18181b" stroke-width="3.5"/>
        <circle cx="100" cy="86" r="3" fill="#18181b"/>
        <circle cx="92" cy="80" r="2.5" fill="#18181b"/><circle cx="108" cy="80" r="2.5" fill="#18181b"/>
        <circle cx="92" cy="92" r="2.5" fill="#18181b"/><circle cx="108" cy="92" r="2.5" fill="#18181b"/>
        <!-- spying eyes -->
        <ellipse cx="82" cy="48" rx="12" ry="8" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <circle cx="84" cy="48" r="4" fill="#18181b"/>
        <ellipse cx="118" cy="48" rx="12" ry="8" fill="#ffffff" stroke="#18181b" stroke-width="3"/>
        <circle cx="120" cy="48" r="4" fill="#18181b"/>
        <!-- handset -->
        <path d="M44 42 Q28 76 44 110" stroke="#1e293b" stroke-width="11" fill="none" stroke-linecap="round"/>
        <circle cx="46" cy="42" r="10" fill="#334155" stroke="#18181b" stroke-width="3"/>
        <circle cx="46" cy="110" r="10" fill="#334155" stroke="#18181b" stroke-width="3"/>
      </svg>`;

    case 'alibi':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#dcfce7"/>
        <!-- shower tiles -->
        <line x1="50" y1="0" x2="50" y2="150" stroke="#86efac" stroke-width="2"/>
        <line x1="100" y1="0" x2="100" y2="150" stroke="#86efac" stroke-width="2"/>
        <line x1="150" y1="0" x2="150" y2="150" stroke="#86efac" stroke-width="2"/>
        <line x1="0" y1="50" x2="200" y2="50" stroke="#86efac" stroke-width="2"/>
        <line x1="0" y1="100" x2="200" y2="100" stroke="#86efac" stroke-width="2"/>
        <!-- halo -->
        <ellipse cx="100" cy="30" rx="28" ry="8" fill="none" stroke="#eab308" stroke-width="5"/>
        <!-- whistling inmate -->
        <circle cx="100" cy="78" r="30" fill="#fed7aa" stroke="#18181b" stroke-width="4"/>
        <path d="M84 70 Q90 64 96 70" stroke="#18181b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <path d="M106 70 Q112 64 118 70" stroke="#18181b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <circle cx="110" cy="88" r="4.5" fill="#18181b"/>
        <!-- musical notes -->
        <text x="142" y="64" font-size="26" font-weight="bold" fill="#15803d">♪</text>
        <text x="160" y="48" font-size="22" font-weight="bold" fill="#15803d">♫</text>
      </svg>`;

    case 'strip_search':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#fae8ff"/>
        <!-- spotlight cone -->
        <polygon points="20,25 180,10 180,140 20,95" fill="#fef08a" opacity="0.75"/>
        <!-- magnifying glass / latex glove -->
        <circle cx="112" cy="74" r="36" fill="#ffffff" stroke="#18181b" stroke-width="5"/>
        <rect x="94" y="62" width="36" height="24" rx="10" fill="#ff6ea8" stroke="#18181b" stroke-width="3"/>
        <line x1="84" y1="98" x2="48" y2="130" stroke="#1e293b" stroke-width="10" stroke-linecap="round"/>
        <!-- exclamation -->
        <text x="162" y="54" font-family="Impact, sans-serif" font-size="34" fill="#dc2626">!</text>
      </svg>`;

    case 'last_meal':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#ffedd5"/>
        <!-- metal tray -->
        <rect x="28" y="44" width="144" height="84" rx="14" fill="#94a3b8" stroke="#18181b" stroke-width="4"/>
        <rect x="38" y="54" width="76" height="64" rx="8" fill="#cbd5e1" stroke="#18181b" stroke-width="2.5"/>
        <rect x="122" y="54" width="40" height="64" rx="8" fill="#cbd5e1" stroke="#18181b" stroke-width="2.5"/>
        <!-- drumstick / steak -->
        <ellipse cx="76" cy="86" rx="26" ry="18" fill="#9a3412" stroke="#18181b" stroke-width="3.5"/>
        <circle cx="70" cy="84" r="6" fill="#fed7aa" stroke="#18181b" stroke-width="2.5"/>
        <!-- +3 badge -->
        <circle cx="142" cy="86" r="18" fill="#dc2626" stroke="#18181b" stroke-width="3.5"/>
        <text x="142" y="93" text-anchor="middle" font-family="Impact, sans-serif" font-size="20" fill="#ffffff">+3</text>
      </svg>`;

    case 'electric_chair':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#fef08a"/>
        <!-- lightning bolts -->
        <polygon points="36,18 62,56 46,60 70,98 38,68 52,64" fill="#facc15" stroke="#18181b" stroke-width="2.5"/>
        <polygon points="164,18 138,56 154,60 130,98 162,68 148,64" fill="#facc15" stroke="#18181b" stroke-width="2.5"/>
        <!-- chair -->
        <rect x="76" y="38" width="48" height="58" rx="4" fill="#92400e" stroke="#18181b" stroke-width="4"/>
        <rect x="66" y="92" width="68" height="14" rx="3" fill="#78350f" stroke="#18181b" stroke-width="4"/>
        <line x1="76" y1="106" x2="72" y2="138" stroke="#18181b" stroke-width="6"/>
        <line x1="124" y1="106" x2="128" y2="138" stroke="#18181b" stroke-width="6"/>
        <!-- metal helmet -->
        <path d="M80 34 Q100 12 120 34 Z" fill="#64748b" stroke="#18181b" stroke-width="3.5"/>
        <line x1="100" y1="6" x2="100" y2="20" stroke="#18181b" stroke-width="4"/>
      </svg>`;

    case 'solitary':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#334155"/>
        <!-- heavy steel door -->
        <rect x="54" y="14" width="92" height="124" rx="6" fill="#64748b" stroke="#0f172a" stroke-width="5"/>
        <!-- barred window -->
        <rect x="74" y="34" width="52" height="34" rx="3" fill="#0f172a" stroke="#18181b" stroke-width="3"/>
        <line x1="91" y1="34" x2="91" y2="68" stroke="#94a3b8" stroke-width="4"/>
        <line x1="109" y1="34" x2="109" y2="68" stroke="#94a3b8" stroke-width="4"/>
        <!-- peering eyes in dark -->
        <circle cx="84" cy="52" r="3" fill="#facc15"/>
        <circle cx="100" cy="52" r="3" fill="#facc15"/>
        <!-- food slot with card -->
        <rect x="76" y="102" width="48" height="10" fill="#0f172a" stroke="#18181b" stroke-width="2.5"/>
        <polygon points="88,107 114,107 120,124 84,124" fill="#ff6ea8" stroke="#18181b" stroke-width="2.5"/>
      </svg>`;

    case 'director':
      return `
      <svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="150" fill="#fef3c7"/>
        <circle cx="100" cy="76" r="56" fill="#fde68a" stroke="#b45309" stroke-width="3"/>
        <!-- uniform -->
        <path d="M44 148 L58 100 L142 100 L156 148 Z" fill="#1e293b" stroke="#18181b" stroke-width="4"/>
        <polygon points="62,98 82,98 78,108 58,108" fill="#facc15" stroke="#18181b" stroke-width="2.5"/>
        <polygon points="118,98 138,98 142,108 122,108" fill="#facc15" stroke="#18181b" stroke-width="2.5"/>
        <!-- stern face + cigar -->
        <circle cx="100" cy="66" r="28" fill="#fed7aa" stroke="#18181b" stroke-width="4"/>
        <rect x="76" y="54" width="48" height="12" rx="4" fill="#0f172a"/>
        <path d="M88 84 L122 84" stroke="#18181b" stroke-width="4" stroke-linecap="round"/>
        <rect x="112" y="80" width="28" height="8" rx="2" fill="#78350f" stroke="#18181b" stroke-width="2.5"/>
        <circle cx="141" cy="84" r="4" fill="#ef4444"/>
        <!-- warden hat -->
        <path d="M62 46 L138 46 L124 22 L76 22 Z" fill="#0f172a" stroke="#18181b" stroke-width="4"/>
        <polygon points="100,26 103,34 111,34 105,39 107,46 100,41 93,46 95,39 89,34 97,34" fill="#facc15"/>
      </svg>`;

    default:
      return `<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="150" fill="#e2e8f0"/></svg>`;
  }
}

export function getCardBackSvg() {
  return `
  <svg viewBox="0 0 140 200" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="132" height="192" rx="14" fill="#172a34" stroke="#0d181e" stroke-width="4"/>
    <rect x="12" y="12" width="116" height="176" rx="10" fill="none" stroke="#ff6ea8" stroke-width="2.5" stroke-dasharray="6 4"/>
    <g transform="rotate(-18 70 100)">
      <rect x="32" y="76" width="76" height="48" rx="16" fill="#ff6ea8" stroke="#18181b" stroke-width="3.5"/>
      <path d="M44 86 Q65 80 86 85" stroke="#ffffff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    </g>
    <circle cx="42" cy="58" r="7" fill="#ffffff" opacity="0.85"/>
    <circle cx="98" cy="142" r="9" fill="#ffffff" opacity="0.85"/>
    <circle cx="104" cy="64" r="5" fill="#ffffff" opacity="0.7"/>
  </svg>`;
}
