/**
 * Illustrations vectorielles locales pour la page d'accueil.
 * Style plat, sobre et contextuel : commerce, calendrier fiscal, justificatifs.
 */

import type { ReactNode } from "react";

const C = {
  green: "#0f6b45",
  greenDark: "#0a4f33",
  greenSoft: "#e7f2ec",
  gold: "#c79a2e",
  goldSoft: "#f8f0da",
  ink: "#13241c",
  muted: "#5f6d63",
  line: "#d7ded5",
  white: "#ffffff",
  canvas: "#f5f6f2",
};

function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 520 420"
      fill="none"
      className="h-auto w-full"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function EstimationIllustration() {
  return (
    <SceneFrame>
      <circle cx="268" cy="208" r="190" fill={C.greenSoft} />
      <circle cx="405" cy="92" r="34" fill={C.goldSoft} />
      <circle cx="103" cy="300" r="18" fill={C.goldSoft} />

      {/* Boutique */}
      <rect x="78" y="138" width="250" height="204" rx="14" fill={C.white} />
      <rect x="78" y="138" width="250" height="204" rx="14" stroke={C.line} />
      <rect x="96" y="112" width="214" height="42" rx="8" fill={C.green} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={101 + i * 42}
          y="112"
          width="21"
          height="42"
          rx="4"
          fill={C.greenDark}
          opacity={i % 2 === 0 ? 0.55 : 0.15}
        />
      ))}
      <rect x="100" y="176" width="206" height="12" rx="6" fill={C.greenSoft} />
      <rect x="103" y="208" width="84" height="62" rx="8" fill={C.greenSoft} />
      <rect x="110" y="216" width="70" height="46" rx="5" fill={C.white} />
      <path d="M112 252l16-16 13 11 15-17 14 14" stroke={C.green} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="212" y="192" width="94" height="104" rx="10" fill={C.canvas} />
      <rect x="226" y="208" width="66" height="20" rx="5" fill={C.white} />
      <rect x="226" y="236" width="66" height="10" rx="5" fill={C.line} />
      <rect x="226" y="254" width="46" height="10" rx="5" fill={C.line} />
      <rect x="226" y="276" width="66" height="12" rx="6" fill={C.gold} opacity=".8" />

      {/* Commerçant */}
      <circle cx="172" cy="268" r="24" fill={C.ink} opacity=".85" />
      <path d="M132 350c0-26 18-44 40-44s40 18 40 44" fill={C.green} />
      <path d="M158 306l14 16 14-16" stroke={C.white} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Téléphone avec estimation */}
      <rect x="300" y="150" width="142" height="232" rx="26" fill={C.ink} />
      <rect x="309" y="162" width="124" height="208" rx="18" fill={C.white} />
      <rect x="352" y="172" width="38" height="6" rx="3" fill={C.line} />
      <rect x="324" y="196" width="94" height="56" rx="10" fill={C.greenSoft} />
      <rect x="336" y="210" width="40" height="8" rx="4" fill={C.green} opacity=".45" />
      <rect x="336" y="226" width="66" height="12" rx="6" fill={C.green} />
      <rect x="324" y="266" width="94" height="8" rx="4" fill={C.line} />
      <rect x="324" y="282" width="70" height="8" rx="4" fill={C.line} />
      <rect x="324" y="306" width="94" height="30" rx="9" fill={C.green} />
      <rect x="352" y="318" width="38" height="6" rx="3" fill={C.white} opacity=".9" />
      <rect x="324" y="346" width="94" height="8" rx="4" fill={C.line} />

      {/* Badge confiance */}
      <rect x="64" y="330" width="132" height="52" rx="14" fill={C.white} />
      <rect x="64" y="330" width="132" height="52" rx="14" stroke={C.line} />
      <circle cx="90" cy="356" r="15" fill={C.greenSoft} />
      <path d="m84 356 4 4 8-9" stroke={C.green} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="114" y="344" width="64" height="8" rx="4" fill={C.ink} opacity=".7" />
      <rect x="114" y="360" width="44" height="7" rx="3.5" fill={C.line} />

      {/* Plante */}
      <path d="M62 352c-12-18-8-38 8-52 4 20 0 38-8 52z" fill={C.green} opacity=".75" />
      <path d="M64 352c10-16 26-22 40-18-8 14-24 22-40 18z" fill={C.green} opacity=".45" />
    </SceneFrame>
  );
}

export function CalendarIllustration() {
  return (
    <SceneFrame>
      <circle cx="258" cy="210" r="188" fill={C.goldSoft} />
      <circle cx="412" cy="330" r="40" fill={C.greenSoft} />
      <circle cx="96" cy="88" r="20" fill={C.greenSoft} />

      {/* Calendrier */}
      <rect x="116" y="86" width="270" height="270" rx="18" fill={C.white} stroke={C.line} />
      <rect x="116" y="86" width="270" height="64" rx="18" fill={C.green} />
      <rect x="116" y="132" width="270" height="18" fill={C.green} />
      <circle cx="152" cy="118" r="7" fill={C.white} opacity=".85" />
      <rect x="176" y="110" width="90" height="14" rx="7" fill={C.white} opacity=".9" />
      <circle cx="346" cy="118" r="7" fill={C.white} opacity=".85" />

      {Array.from({ length: 5 }).map((_, row) =>
        Array.from({ length: 5 }).map((__, col) => {
          const index = row * 5 + col;
          const done = [2, 3, 7, 8, 12, 16].includes(index);
          const current = index === 17;
          return (
            <rect
              key={`${row}-${col}`}
              x={138 + col * 46}
              y={178 + row * 33}
              width="34"
              height="22"
              rx="6"
              fill={current ? C.gold : done ? C.greenSoft : C.canvas}
            />
          );
        }),
      )}
      <path d="m146 188 5 5 9-10" stroke={C.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m238 254 5 5 9-10" stroke={C.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m330 188 5 5 9-10" stroke={C.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Rappel */}
      <rect x="300" y="196" width="170" height="100" rx="16" fill={C.white} stroke={C.line} />
      <circle cx="334" cy="232" r="18" fill={C.goldSoft} />
      <path d="M334 220v12l7 5" stroke={C.gold} strokeWidth="3.5" strokeLinecap="round" />
      <rect x="362" y="218" width="82" height="9" rx="4.5" fill={C.ink} opacity=".75" />
      <rect x="362" y="236" width="58" height="8" rx="4" fill={C.line} />
      <rect x="318" y="264" width="126" height="18" rx="9" fill={C.greenSoft} />
      <rect x="338" y="270" width="86" height="6" rx="3" fill={C.green} opacity=".6" />
      <circle cx="452" cy="206" r="11" fill={C.gold} />
      <circle cx="452" cy="206" r="4" fill={C.white} />

      {/* Frise de validation */}
      <rect x="46" y="250" width="84" height="140" rx="14" fill={C.white} stroke={C.line} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx="88" cy={278 + i * 40} r="13" fill={i < 2 ? C.green : C.canvas} />
          {i < 2 ? (
            <path
              d={`m${82} ${278 + i * 40} 4 4 7-8`}
              stroke={C.white}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <circle cx="88" cy={278 + i * 40} r="3.5" fill={C.muted} />
          )}
          {i < 2 ? (
            <rect x="58" y={300 + i * 40} width="44" height="0" fill="none" />
          ) : null}
          {i < 2 ? (
            <line x1="88" y1={291 + i * 40} x2="88" y2={304 + i * 40} stroke={C.line} strokeWidth="2" />
          ) : null}
        </g>
      ))}
    </SceneFrame>
  );
}

export function DocumentsIllustration() {
  return (
    <SceneFrame>
      <circle cx="262" cy="208" r="188" fill={C.greenSoft} />
      <circle cx="92" cy="96" r="24" fill={C.goldSoft} />
      <circle cx="438" cy="112" r="16" fill={C.goldSoft} />

      {/* Dossier */}
      <path d="M82 154a14 14 0 0 1 14-14h86l22 24h180a14 14 0 0 1 14 14v144a14 14 0 0 1-14 14H96a14 14 0 0 1-14-14z" fill={C.green} />
      <path d="M82 194h300v128a14 14 0 0 1-14 14H96a14 14 0 0 1-14-14z" fill={C.greenDark} opacity=".35" />

      {/* Facture */}
      <rect x="130" y="150" width="190" height="214" rx="12" fill={C.white} stroke={C.line} />
      <rect x="150" y="172" width="54" height="10" rx="5" fill={C.ink} />
      <rect x="150" y="190" width="106" height="7" rx="3.5" fill={C.line} />
      <rect x="150" y="204" width="76" height="7" rx="3.5" fill={C.line} />
      <line x1="150" y1="226" x2="300" y2="226" stroke={C.line} strokeWidth="2" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="150" y={240 + i * 24} width="88" height="8" rx="4" fill={C.line} />
          <rect x="262" y={240 + i * 24} width="38" height="8" rx="4" fill={C.ink} opacity=".35" />
        </g>
      ))}
      <rect x="150" y="318" width="150" height="1.5" fill={C.line} />
      <rect x="150" y="330" width="62" height="9" rx="4.5" fill={C.ink} opacity=".75" />
      <rect x="252" y="328" width="48" height="13" rx="6" fill={C.gold} opacity=".85" />

      {/* Reçu */}
      <path d="M358 220h96v130l-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8z" fill={C.white} stroke={C.line} />
      <rect x="374" y="244" width="64" height="10" rx="5" fill={C.green} />
      <rect x="374" y="264" width="48" height="7" rx="3.5" fill={C.line} />
      <rect x="374" y="280" width="64" height="7" rx="3.5" fill={C.line} />
      <rect x="374" y="296" width="38" height="7" rx="3.5" fill={C.line} />
      <circle cx="406" cy="326" r="14" fill={C.greenSoft} />
      <path d="m400 326 4 4 8-9" stroke={C.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Bouclier */}
      <rect x="70" y="262" width="104" height="104" rx="22" fill={C.white} stroke={C.line} />
      <path d="M122 280 98 289v19c0 16 10 29 24 35 14-6 24-19 24-35v-19z" fill={C.greenSoft} />
      <path d="m111 309 8 8 15-16" stroke={C.green} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Trombone */}
      <path d="M326 178c0-10 8-18 18-18s18 8 18 18v54c0 6-5 11-11 11s-11-5-11-11v-48c0-3 2-5 5-5s5 2 5 5v40" stroke={C.gold} strokeWidth="4" strokeLinecap="round" />
    </SceneFrame>
  );
}
