/* Gerçek ürün fotoğrafı yokken gösterilen temsili çizimler (200×200 viewBox). "Temsili çizim" ibaresiyle kullanılır. */
export const ART_IDS = ["pint", "straws", "kit", "shaker", "jigger", "glass"] as const;
export type ArtId = (typeof ART_IDS)[number];
export const hasArt = (a: string): a is ArtId => (ART_IDS as readonly string[]).includes(a);

export default function ProductArt({ art, className = "" }: { art: ArtId; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`pa-copper-${art}`} x1="0" x2="1">
          <stop offset="0" stopColor="#5a2a14" /><stop offset=".38" stopColor="#e39a62" /><stop offset=".55" stopColor="#ffd8b4" /><stop offset="1" stopColor="#6b3418" />
        </linearGradient>
        <linearGradient id={`pa-steel-${art}`} x1="0" x2="1">
          <stop offset="0" stopColor="#5d646b" /><stop offset=".5" stopColor="#eef2f5" /><stop offset="1" stopColor="#5d646b" />
        </linearGradient>
        <linearGradient id={`pa-brass-${art}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1d595" /><stop offset=".5" stopColor="#b38a45" /><stop offset="1" stopColor="#5d4320" />
        </linearGradient>
        <linearGradient id={`pa-oak-${art}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9a6a3a" /><stop offset="1" stopColor="#4a2c14" />
        </linearGradient>
        <linearGradient id={`pa-stout-${art}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a250e" /><stop offset="1" stopColor="#120804" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="178" rx="70" ry="9" fill="#000" opacity=".5" />
      {art === "pint" && (
        <g>
          <path d="M68,176 L58,40 Q57,30 68,30 L132,30 Q143,30 142,40 L132,176 Z" fill={`url(#pa-stout-${art})`} />
          <path d="M59,58 Q57,30 68,30 L132,30 Q143,30 141,58 Q100,64 59,58 Z" fill="#f1e2c0" />
          <path d="M68,176 L58,40 Q57,30 68,30 L132,30 Q143,30 142,40 L132,176 Z" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="2" />
          <path d="M63,72 L71,166" stroke="#fff" strokeOpacity=".25" strokeWidth="5" strokeLinecap="round" />
          <circle cx="100" cy="115" r="20" fill="none" stroke="#c9a25a" strokeWidth="2" />
          <text x="100" y="119" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fill="#c9a25a">OB</text>
        </g>
      )}
      {art === "straws" && (
        <g>
          <rect x="30" y="140" width="140" height="26" rx="8" fill="#bfae8c" />
          <text x="100" y="158" textAnchor="middle" fontFamily="Georgia, serif" fontSize="10" letterSpacing="3" fill="#3a2414">THE OLD BELFAST</text>
          {[0, 1].map((i) => <line key={i} x1={48 + i * 16} y1={135} x2={110 + i * 16} y2={30} stroke={`url(#pa-steel-${art})`} strokeWidth="7" strokeLinecap="round" />)}
          {[0, 1].map((i) => <path key={i} d={`M${100 + i * 18},135 L${136 + i * 14},55 Q${142 + i * 14},42 ${156 + i * 12},44`} fill="none" stroke={`url(#pa-steel-${art})`} strokeWidth="7" strokeLinecap="round" />)}
          <line x1="150" y1="135" x2="176" y2="70" stroke="#5a3216" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="177" cy="66" rx="5" ry="9" fill="#d8c9a8" transform="rotate(22 177 66)" />
        </g>
      )}
      {art === "kit" && (
        <g>
          <path d="M28,176 L28,96 L172,96 L172,176 Z" fill={`url(#pa-oak-${art})`} />
          <path d="M22,96 L36,78 L164,78 L178,96 Z" fill="#a8763e" />
          <rect x="70" y="122" width="60" height="26" rx="3" fill={`url(#pa-brass-${art})`} />
          <text x="100" y="139" textAnchor="middle" fontFamily="Georgia, serif" fontSize="9" fill="#2a180a">DARK & SKYE</text>
          <rect x="44" y="26" width="26" height="56" rx="5" fill="#3a1d0b" /><rect x="51" y="10" width="12" height="20" fill="#3a1d0b" />
          <rect x="50" y="44" width="14" height="18" fill="#e9dcc0" opacity=".7" />
          <path d="M84,82 L88,46 L108,46 L112,82 Z" fill={`url(#pa-copper-${art})`} />
          <path d="M88,46 L84,30 L112,30 L108,46 Z" fill={`url(#pa-copper-${art})`} />
          <line x1="132" y1="82" x2="156" y2="14" stroke={`url(#pa-steel-${art})`} strokeWidth="5" strokeLinecap="round" />
          <circle cx="150" cy="60" r="10" fill="#e8b34a" opacity=".85" /><circle cx="150" cy="60" r="6" fill="none" stroke="#fff4cf" opacity=".6" />
        </g>
      )}
      {art === "shaker" && (
        <g>
          <path d="M64,176 L72,82 L128,82 L136,176 Z" fill={`url(#pa-copper-${art})`} />
          <path d="M74,82 L80,44 L120,44 L126,82 Z" fill={`url(#pa-copper-${art})`} />
          <rect x="88" y="20" width="24" height="26" rx="7" fill={`url(#pa-copper-${art})`} />
          <rect x="70" y="78" width="60" height="6" fill="#3a1a0b" opacity=".5" />
          <rect x="80" y="92" width="7" height="76" rx="3" fill="#fff" opacity=".3" />
        </g>
      )}
      {art === "jigger" && (
        <g>
          {[
            { x: 52, h: 1, fill: `url(#pa-steel-${art})` },
            { x: 100, h: 1.2, fill: `url(#pa-copper-${art})` },
            { x: 148, h: 0.9, fill: `url(#pa-steel-${art})` },
          ].map((j) => {
            const top = 176 - 120 * j.h, mid = 176 - 60 * j.h;
            return (
              <g key={j.x}>
                <path d={`M${j.x - 22},${top} L${j.x + 22},${top} L${j.x + 5},${mid} L${j.x - 5},${mid} Z`} fill={j.fill} />
                <path d={`M${j.x - 5},${mid} L${j.x + 5},${mid} L${j.x + 18},176 L${j.x - 18},176 Z`} fill={j.fill} />
                <rect x={j.x - 7} y={mid - 3} width="14" height="6" rx="2" fill="#3a3f44" opacity=".6" />
                <rect x={j.x - 15} y={top + 6} width="4" height={(mid - top) * 0.7} fill="#fff" opacity=".3" />
              </g>
            );
          })}
        </g>
      )}
      {art === "glass" && (
        <g>
          {[70, 132].map((x, i) => (
            <g key={x} transform={i ? "translate(0 8)" : undefined}>
              <path d={`M${x - 34},60 L${x + 34},60 L${x + 30},168 L${x - 30},168 Z`} fill="#dfe8ee" opacity=".22" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
              {Array.from({ length: 6 }, (_, k) => (
                <path key={k} d={`M${x - 30 + k * 11},100 l6,10 l-6,10 l-6,-10z`} fill="none" stroke="#fff" strokeOpacity=".45" />
              ))}
              <rect x={x - 30} y="150" width="60" height="18" fill="#fff" opacity=".18" />
              <path d={`M${x - 26},74 L${x - 22},146`} stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
