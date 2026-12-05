import React from 'react';

const PALETTES = {
  'golden-honey': {
    bg: '#EFE9DA',
    light: '#E6C98B',
    mid: '#C79B4F',
    dark: '#8C662A',
    node: '#6D4B19',
    accent: '#3E5641',
  },
  'olive-amber': {
    bg: '#E8E6DA',
    light: '#B5B278',
    mid: '#848349',
    dark: '#4E5027',
    node: '#36381A',
    accent: '#A67C52',
  },
  'deep-moss': {
    bg: '#E3E8DF',
    light: '#8FA885',
    mid: '#5B7653',
    dark: '#31452C',
    node: '#1F2D1B',
    accent: '#A67C52',
  },
  'obsidian-char': {
    bg: '#E8E5DF',
    light: '#69625C',
    mid: '#3B3632',
    dark: '#1C1917',
    node: '#0F0D0C',
    accent: '#B5533C',
  },
  'straw-cane': {
    bg: '#F1ECE0',
    light: '#EDD9A3',
    mid: '#D3B46F',
    dark: '#9C7F43',
    node: '#7A5F2C',
    accent: '#3E5641',
  },
  'roasted-caramel': {
    bg: '#EAE2D6',
    light: '#C99B6B',
    mid: '#9B6B3E',
    dark: '#633F1E',
    node: '#462A12',
    accent: '#1F2A22',
  },
  'warm-ochre': {
    bg: '#EDE6D8',
    light: '#DFB678',
    mid: '#BA8848',
    dark: '#835927',
    node: '#5F3E18',
    accent: '#3E5641',
  },
  'sand-bamboo': {
    bg: '#EFECE3',
    light: '#E3D5B7',
    mid: '#C3AE85',
    dark: '#8D7A55',
    node: '#695838',
    accent: '#3E5641',
  },
};

export default function BambooSpecimen({
  colorway = 'golden-honey',
  sku = 'KLM-01',
  diameter = '80-110mm',
  variant = 'culms',
  className = '',
}) {
  const p = PALETTES[colorway] || PALETTES['golden-honey'];
  const uid = React.useId().replace(/:/g, '');

  const isPanels = colorway === 'roasted-caramel' || variant === 'panels';
  const isSlats = colorway === 'warm-ochre' || variant === 'slats';

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{ backgroundColor: p.bg }}
    >
      <svg
        viewBox="0 0 400 280"
        className="w-full h-full block"
        role="img"
        aria-label={`Architectural specimen illustration for ${sku}`}
      >
        <defs>
          <linearGradient id={`cyl-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={p.dark} />
            <stop offset="22%" stopColor={p.mid} />
            <stop offset="44%" stopColor={p.light} />
            <stop offset="72%" stopColor={p.mid} />
            <stop offset="100%" stopColor={p.dark} />
          </linearGradient>

          <linearGradient id={`cyl2-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={p.dark} stopOpacity="0.95" />
            <stop offset="30%" stopColor={p.light} />
            <stop offset="70%" stopColor={p.mid} />
            <stop offset="100%" stopColor={p.node} />
          </linearGradient>

          <linearGradient id={`shade-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#181A17" stopOpacity="0.16" />
            <stop offset="18%" stopColor="#181A17" stopOpacity="0" />
            <stop offset="82%" stopColor="#181A17" stopOpacity="0" />
            <stop offset="100%" stopColor="#181A17" stopOpacity="0.18" />
          </linearGradient>

          <pattern
            id={`weave-${uid}`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <rect width="28" height="28" fill={p.mid} />
            <rect x="0" y="0" width="14" height="14" fill={p.light} opacity="0.7" />
            <rect x="14" y="14" width="14" height="14" fill={p.dark} opacity="0.55" />
            <path
              d="M0 14 H28 M14 0 V28"
              stroke={p.node}
              strokeWidth="0.7"
              opacity="0.35"
            />
          </pattern>

          <filter id={`shadow-${uid}`} x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#181A17" floodOpacity="0.14" />
          </filter>
        </defs>

        {/* Subtle Architectural Calibration Grid */}
        <g stroke="#181A17" strokeOpacity="0.06" strokeWidth="0.75">
          <line x1="40" y1="0" x2="40" y2="280" />
          <line x1="200" y1="0" x2="200" y2="280" />
          <line x1="360" y1="0" x2="360" y2="280" />
          <line x1="0" y1="40" x2="400" y2="40" />
          <line x1="0" y1="140" x2="400" y2="140" />
          <line x1="0" y1="240" x2="400" y2="240" />
        </g>

        {/* Registration Crop Marks */}
        <g stroke="#181A17" strokeOpacity="0.28" strokeWidth="1">
          <path d="M16 22 H26 M21 17 V27" />
          <path d="M374 22 H384 M379 17 V27" />
          <path d="M16 258 H26 M21 253 V263" />
          <path d="M374 258 H384 M379 253 V263" />
        </g>

        {isPanels ? (
          /* Woven Acoustic Panels Architectural Stack */
          <g filter={`url(#shadow-${uid})`}>
            <rect
              x="76"
              y="52"
              width="224"
              height="168"
              rx="2"
              fill={p.dark}
              opacity="0.9"
            />
            <rect
              x="88"
              y="42"
              width="224"
              height="168"
              rx="2"
              fill={p.mid}
            />
            <rect
              x="100"
              y="32"
              width="224"
              height="168"
              rx="2"
              fill={`url(#weave-${uid})`}
              stroke={p.node}
              strokeWidth="1"
            />
            <rect
              x="100"
              y="32"
              width="224"
              height="168"
              rx="2"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.22"
              strokeWidth="1"
            />
            {/* Chamfered Edge Detail */}
            <path d="M100 200 L88 210 L88 42 L100 32 Z" fill={p.node} opacity="0.6" />
          </g>
        ) : isSlats ? (
          /* Precision Louver Slats Array */
          <g filter={`url(#shadow-${uid})`}>
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
              const x = 68 + idx * 38;
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={26 + (idx % 2) * 8}
                    width="24"
                    height={220 - (idx % 2) * 14}
                    rx="2"
                    fill={`url(#cyl-${uid})`}
                  />
                  {/* Subtle node mark */}
                  <rect
                    x={x}
                    y={92 + idx * 14}
                    width="24"
                    height="3"
                    fill={p.node}
                    opacity="0.55"
                  />
                  <rect
                    x={x}
                    y={184 - idx * 8}
                    width="24"
                    height="2.5"
                    fill={p.node}
                    opacity="0.45"
                  />
                </g>
              );
            })}
          </g>
        ) : (
          /* Multi-Culm Cylindrical Bamboo Bundle */
          <g filter={`url(#shadow-${uid})`}>
            {[
              { x: 90, w: 38, yOff: 12, nodes: [72, 168, 250] },
              { x: 138, w: 46, yOff: -4, nodes: [56, 146, 234] },
              { x: 194, w: 48, yOff: 4, nodes: [84, 178, 258] },
              { x: 252, w: 40, yOff: 16, nodes: [64, 154, 240] },
            ].map((culm, idx) => (
              <g key={idx}>
                <rect
                  x={culm.x}
                  y={culm.yOff}
                  width={culm.w}
                  height={280 - culm.yOff}
                  fill={idx % 2 === 0 ? `url(#cyl-${uid})` : `url(#cyl2-${uid})`}
                />
                <rect
                  x={culm.x}
                  y={culm.yOff}
                  width={culm.w}
                  height={280 - culm.yOff}
                  fill={`url(#shade-${uid})`}
                />
                {/* Vertical organic fiber lines */}
                <line
                  x1={culm.x + culm.w * 0.28}
                  y1={culm.yOff}
                  x2={culm.x + culm.w * 0.28}
                  y2={280}
                  stroke="#FFFFFF"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />
                <line
                  x1={culm.x + culm.w * 0.68}
                  y1={culm.yOff}
                  x2={culm.x + culm.w * 0.68}
                  y2={280}
                  stroke={p.node}
                  strokeOpacity="0.18"
                  strokeWidth="0.8"
                />
                {/* Sculpted Node Rings */}
                {culm.nodes.map((ny, nIdx) => (
                  <g key={nIdx}>
                    <rect
                      x={culm.x - 1.5}
                      y={ny - 2.5}
                      width={culm.w + 3}
                      height="5"
                      rx="2"
                      fill={p.node}
                      opacity="0.82"
                    />
                    <rect
                      x={culm.x - 1}
                      y={ny - 3.5}
                      width={culm.w + 2}
                      height="1.6"
                      rx="1"
                      fill={p.light}
                      opacity="0.7"
                    />
                  </g>
                ))}
              </g>
            ))}

            {/* Industrial Matte Black Strapping Band */}
            <rect x="78" y="206" width="226" height="9" rx="1.5" fill="#181A17" opacity="0.88" />
            <rect x="78" y="206" width="226" height="1.5" fill="#FFFFFF" opacity="0.15" />
            <rect x="178" y="204" width="24" height="13" rx="1" fill="#2A2D28" stroke="#52564E" strokeWidth="0.8" />
          </g>
        )}

        {/* Inset Cross-Section Culm Wall Diagram */}
        <g transform="translate(334, 218)">
          <circle cx="0" cy="0" r="28" fill="#F6F4EE" fillOpacity="0.9" stroke="#181A17" strokeOpacity="0.18" />
          <circle cx="0" cy="0" r="18" fill={p.mid} stroke={p.node} strokeWidth="1.2" />
          <circle cx="0" cy="0" r="10.5" fill="#F6F4EE" stroke={p.dark} strokeWidth="0.9" />
          <line x1="-22" y1="0" x2="22" y2="0" stroke="#181A17" strokeOpacity="0.22" strokeDasharray="2 2" strokeWidth="0.7" />
          <line x1="0" y1="-22" x2="0" y2="22" stroke="#181A17" strokeOpacity="0.22" strokeDasharray="2 2" strokeWidth="0.7" />
        </g>

        {/* Specimen Stamp */}
        <text
          x="24"
          y="264"
          fill="#181A17"
          fillOpacity="0.45"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="1.2"
        >
          {sku} · Ø {diameter}
        </text>
      </svg>
    </div>
  );
}
