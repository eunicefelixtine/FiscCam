"use client";

import { cloneElement, type ReactElement, type SVGProps } from "react";

type IllustrationKey =
  | "home"
  | "homeHero"
  | "simulateur"
  | "declaration"
  | "operations"
  | "factures"
  | "scan"
  | "aide"
  | "assistant"
  | "annuaire"
  | "calendrier"
  | "obligations"
  | "paiements"
  | "documents"
  | "fiches"
  | "profil"
  | "connexion"
  | "inscription"
  | "admin"
  | "empty";

const svgHome = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <path d="M40 160 L100 110 L160 160 Z" fill="#0b7a4b" />
    <path d="M40 160 L160 160 L160 190 L40 190 Z" fill="#075a37" />
    <path d="M80 130 L120 130 L120 160 L80 160 Z" fill="#f2c200" />
    <circle cx="70" cy="170" r="6" fill="#e3f3ea" />
    <circle cx="130" cy="170" r="6" fill="#e3f3ea" />
    <text x="100" y="40" font-family="sans-serif" font-size="14" fill="#10251d" text-anchor="middle">FiscCam</text>
  </svg>
);

const svgHomeHero = (
  <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0b7a4b" />
        <stop offset="100%" stop-color="#075a37" />
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#heroGrad)" />
    <circle cx="340" cy="60" r="40" fill="#f2c200" opacity="0.3" />
    <circle cx="60" cy="340" r="30" fill="#f2c200" opacity="0.2" />
    <circle cx="300" cy="320" r="20" fill="#f2c200" opacity="0.2" />
    <rect x="20" y="20" width="360" height="60" rx="30" fill="#ffffff" opacity="0.15" />
    <text x="200" y="55" font-family="sans-serif" font-size="18" font-weight="bold" fill="#ffffff" text-anchor="middle">FiscCam</text>
    <circle cx="220" cy="200" r="55" fill="#e3f3ea" />
    <circle cx="220" cy="185" r="22" fill="#d4edda" />
    <path d="M200 190 Q220 175 240 190" stroke="#2d5a3d" stroke-width="3" fill="none" stroke-linecap="round" />
    <circle cx="210" cy="178" r="3" fill="#2d5a3d" />
    <circle cx="230" cy="178" r="3" fill="#2d5a3d" />
    <circle cx="220" cy="165" r="4" fill="#2d5a3d" />
    <path d="M220 205 L220 260" stroke="#8b4513" stroke-width="6" stroke-linecap="round" />
    <path d="M200 260 Q220 275 240 260" stroke="#8b4513" stroke-width="4" fill="none" stroke-linecap="round" />
    <circle cx="200" cy="270" r="2" fill="#8b4513" />
    <circle cx="240" cy="270" r="2" fill="#8b4513" />
    <rect x="120" y="240" width="40" height="30" fill="#f2c200" rx="4" />
    <rect x="120" y="240" width="15" height="30" fill="#e3f3ea" />
    <rect x="135" y="245" width="10" height="20" fill="#ffffff" />
    <rect x="100" y="270" width="80" height="20" fill="#e3f3ea" rx="10" />
    <rect x="100" y="275" width="40" height="12" fill="#f2c200" rx="6" />
    <rect x="100" y="290" width="60" height="12" fill="#d4edda" rx="6" />
    <path d="M40 300 Q100 310 160 300" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.5" />
    <path d="M40 315 Q100 325 160 315" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.5" />
    <rect x="30" y="330" width="100" height="50" fill="#ffffff" opacity="0.2" rx="10" />
    <text x="80" y="355" font-family="sans-serif" font-size="12" fill="#ffffff" text-anchor="middle">Marchandise</text>
    <rect x="260" y="250" width="100" height="80" fill="#ffffff" rx="15" opacity="0.15" />
    <path d="M270 270 L290 285 L310 270 L330 285 L350 270" stroke="#f2c200" stroke-width="3" fill="none" />
    <path d="M270 290 L290 305 L310 290 L330 305 L350 290" stroke="#f2c200" stroke-width="3" fill="none" />
    <circle cx="300" cy="310" r="4" fill="#f2c200" />
    <text x="300" y="345" font-family="sans-serif" font-size="11" fill="#ffffff" text-anchor="middle" opacity="0.8">Tél. +237</text>
    <rect x="200" y="160" width="10" height="10" fill="#f2c200" />
    <rect x="240" y="150" width="10" height="10" fill="#f2c200" />
    <rect x="200" y="210" width="10" height="10" fill="#f2c200" />
    <rect x="240" y="220" width="10" height="10" fill="#f2c200" />
  </svg>
);

const svgSimulateur = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="60" width="100" height="80" rx="12" fill="#ffffff" stroke="#dfe6df" />
    <rect x="60" y="80" width="40" height="20" fill="#0b7a4b" />
    <rect x="100" y="80" width="40" height="20" fill="#0b7a4b" />
    <rect x="60" y="110" width="80" height="4" fill="#6b7d73" />
    <rect x="60" y="120" width="60" height="4" fill="#6b7d73" />
    <circle cx="150" cy="160" r="12" fill="#e3f3ea" />
    <text x="150" y="164" fontFamily="sans-serif" fontSize="10" fill="#0b7a4b" textAnchor="middle">%</text>
  </svg>
);

const svgDeclaration = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="50" width="80" height="110" rx="8" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="70" width="60" height="6" fill="#0b7a4b" />
    <rect x="70" y="82" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="94" width="50" height="6" fill="#6b7d73" />
    <rect x="70" y="106" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="118" width="60" height="6" fill="#0b7a4b" />
    <path d="M100 140 L120 160 L100 160 Z" fill="#f2c200" />
  </svg>
);

const svgOperations = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="40" y="70" width="50" height="70" rx="6" fill="#ffffff" stroke="#dfe6df" />
    <rect x="110" y="70" width="50" height="70" rx="6" fill="#ffffff" stroke="#dfe6df" />
    <rect x="55" y="90" width="20" height="4" fill="#0b7a4b" />
    <rect x="55" y="100" width="30" height="4" fill="#6b7d73" />
    <rect x="125" y="90" width="20" height="4" fill="#0b7a4b" />
    <rect x="125" y="100" width="30" height="4" fill="#6b7d73" />
    <path d="M90 130 L110 150 L70 150 Z" fill="#f2c200" />
    <circle cx="60" cy="170" r="4" fill="#e3f3ea" />
    <circle cx="140" cy="170" r="4" fill="#e3f3ea" />
  </svg>
);

const svgFactures = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="60" width="80" height="100" rx="8" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="80" width="60" height="6" fill="#0b7a4b" />
    <rect x="70" y="92" width="50" height="6" fill="#6b7d73" />
    <rect x="70" y="104" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="116" width="60" height="4" fill="#6b7d73" />
    <text x="100" y="140" fontFamily="sans-serif" fontSize="10" fill="#0b7a4b" textAnchor="middle">TVA</text>
    <text x="100" y="150" fontFamily="sans-serif" fontSize="10" fill="#0b7a4b" textAnchor="middle">19,25%</text>
  </svg>
);

const svgScan = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="60" width="100" height="90" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <rect x="60" y="80" width="20" height="6" fill="#0b7a4b" />
    <rect x="90" y="80" width="50" height="6" fill="#6b7d73" />
    <rect x="60" y="92" width="30" height="6" fill="#6b7d73" />
    <rect x="100" y="92" width="40" height="6" fill="#6b7d73" />
    <path d="M80 130 L100 150 L80 150 Z" fill="#f2c200" />
    <path d="M120 130 L140 150 L120 150 Z" fill="#e3f3ea" />
  </svg>
);

const svgAide = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="60" width="80" height="90" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <circle cx="70" cy="80" r="10" fill="#0b7a4b" />
    <path d="M70 75 L70 85 M65 80 L75 80" stroke="#ffffff" strokeWidth="2" />
    <rect x="90" y="70" width="40" height="6" fill="#6b7d73" />
    <rect x="90" y="82" width="30" height="6" fill="#6b7d73" />
    <rect x="90" y="94" width="40" height="6" fill="#6b7d73" />
  </svg>
);

const svgAssistant = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <circle cx="100" cy="80" r="25" fill="#0b7a4b" />
    <circle cx="92" cy="72" r="4" fill="#ffffff" />
    <circle cx="108" cy="72" r="4" fill="#ffffff" />
    <path d="M92 90 Q100 98 108 90" stroke="#ffffff" strokeWidth="3" fill="none" />
    <rect x="70" y="120" width="60" height="6" fill="#ffffff" />
    <rect x="70" y="132" width="40" height="6" fill="#ffffff" />
    <rect x="70" y="144" width="60" height="6" fill="#ffffff" />
  </svg>
);

const svgAnnuaire = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <circle cx="60" cy="80" r="8" fill="#0b7a4b" />
    <circle cx="140" cy="80" r="8" fill="#0b7a4b" />
    <circle cx="60" cy="140" r="8" fill="#0b7a4b" />
    <circle cx="140" cy="140" r="8" fill="#0b7a4b" />
    <rect x="30" y="50" width="140" height="120" rx="12" fill="#ffffff" stroke="#dfe6df" />
    <rect x="50" y="70" width="100" height="6" fill="#6b7d73" />
    <rect x="50" y="84" width="80" height="6" fill="#6b7d73" />
    <rect x="50" y="98" width="100" height="6" fill="#6b7d73" />
    <rect x="50" y="112" width="60" height="6" fill="#6b7d73" />
  </svg>
);

const svgCalendrier = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="50" width="100" height="110" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <rect x="60" y="70" width="80" height="6" fill="#0b7a4b" />
    <rect x="70" y="84" width="20" height="20" fill="#f2c200" />
    <rect x="110" y="84" width="20" height="20" fill="#6b7d73" />
    <rect x="70" y="112" width="20" height="20" fill="#6b7d73" />
    <rect x="110" y="112" width="20" height="20" fill="#6b7d73" />
    <rect x="70" y="140" width="20" height="20" fill="#6b7d73" />
    <rect x="110" y="140" width="20" height="20" fill="#6b7d73" />
  </svg>
);

const svgObligations = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="60" width="40" height="90" rx="6" fill="#ffffff" stroke="#dfe6df" />
    <rect x="100" y="60" width="40" height="90" rx="6" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="80" width="20" height="6" fill="#0b7a4b" />
    <rect x="110" y="80" width="20" height="6" fill="#6b7d73" />
    <rect x="70" y="94" width="20" height="6" fill="#6b7d73" />
    <rect x="110" y="94" width="20" height="6" fill="#6b7d73" />
    <path d="M90 150 L110 170 L70 170 Z" fill="#0b7a4b" />
  </svg>
);

const svgPaiements = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="60" width="80" height="90" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <circle cx="80" cy="85" r="10" fill="#0b7a4b" />
    <path d="M77 82 L80 85 L83 82" stroke="#ffffff" strokeWidth="2" fill="none" />
    <rect x="100" y="75" width="40" height="6" fill="#6b7d73" />
    <rect x="100" y="87" width="30" height="6" fill="#6b7d73" />
    <rect x="70" y="105" width="60" height="6" fill="#f2c200" />
    <rect x="70" y="117" width="60" height="6" fill="#e3f3ea" />
  </svg>
);

const svgDocuments = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="60" width="50" height="80" rx="6" fill="#ffffff" stroke="#dfe6df" />
    <rect x="100" y="60" width="50" height="80" rx="6" fill="#ffffff" stroke="#dfe6df" />
    <rect x="60" y="80" width="30" height="6" fill="#0b7a4b" />
    <rect x="110" y="80" width="30" height="6" fill="#0b7a4b" />
    <rect x="60" y="94" width="30" height="4" fill="#6b7d73" />
    <rect x="110" y="94" width="30" height="4" fill="#6b7d73" />
    <path d="M75 150 L125 150 L125 190 L75 190 Z" fill="#ffffff" stroke="#dfe6df" />
  </svg>
);

const svgFiches = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="50" width="80" height="110" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="70" width="60" height="6" fill="#0b7a4b" />
    <rect x="70" y="84" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="98" width="50" height="6" fill="#6b7d73" />
    <rect x="70" y="112" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="126" width="60" height="6" fill="#0b7a4b" />
  </svg>
);

const svgProfil = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <circle cx="100" cy="60" r="22" fill="#0b7a4b" />
    <path d="M80 100 Q100 120 120 100" stroke="#0b7a4b" strokeWidth="4" fill="none" />
    <rect x="70" y="140" width="60" height="6" fill="#6b7d73" />
    <rect x="70" y="152" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="164" width="60" height="6" fill="#6b7d73" />
  </svg>
);

const svgConnexion = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="60" width="100" height="100" rx="12" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="80" width="60" height="6" fill="#0b7a4b" />
    <rect x="70" y="94" width="40" height="6" fill="#6b7d73" />
    <rect x="110" y="94" width="20" height="6" fill="#6b7d73" />
    <path d="M80 120 L100 140 L120 120" stroke="#0b7a4b" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const svgInscription = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="60" y="50" width="80" height="110" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="70" width="60" height="6" fill="#0b7a4b" />
    <rect x="70" y="84" width="50" height="6" fill="#6b7d73" />
    <rect x="70" y="98" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="112" width="60" height="6" fill="#0b7a4b" />
    <circle cx="140" cy="160" r="10" fill="#e3f3ea" />
    <text x="140" y="164" fontFamily="sans-serif" fontSize="10" fill="#0b7a4b" textAnchor="middle">NIU</text>
  </svg>
);

const svgAdmin = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="50" width="100" height="110" rx="10" fill="#ffffff" stroke="#dfe6df" />
    <rect x="70" y="70" width="60" height="6" fill="#0b7a4b" />
    <rect x="70" y="84" width="50" height="6" fill="#6b7d73" />
    <rect x="70" y="98" width="40" height="6" fill="#6b7d73" />
    <rect x="70" y="112" width="60" height="6" fill="#0b7a4b" />
    <path d="M100 140 L120 160 L80 160 Z" fill="#f2c200" />
  </svg>
);

const svgEmpty = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <circle cx="100" cy="100" r="30" fill="#dfe6df" />
    <path d="M90 120 Q100 130 110 120" stroke="#6b7d73" strokeWidth="3" fill="none" />
    <circle cx="95" cy="90" r="4" fill="#6b7d73" />
    <circle cx="105" cy="90" r="4" fill="#6b7d73" />
  </svg>
);

const ILLUSTRATIONS: Record<IllustrationKey, ReactElement<SVGProps<SVGSVGElement>>> = {
  home: svgHome,
  homeHero: svgHomeHero,
  simulateur: svgSimulateur,
  declaration: svgDeclaration,
  operations: svgOperations,
  factures: svgFactures,
  scan: svgScan,
  aide: svgAide,
  assistant: svgAssistant,
  annuaire: svgAnnuaire,
  calendrier: svgCalendrier,
  obligations: svgObligations,
  paiements: svgPaiements,
  documents: svgDocuments,
  fiches: svgFiches,
  profil: svgProfil,
  connexion: svgConnexion,
  inscription: svgInscription,
  admin: svgAdmin,
  empty: svgEmpty,
};

export function Illustration({
  illustration,
  className = "mx-auto size-64 rounded-3xl border-2 border-primary bg-primary-soft p-8 shadow-lg sm:size-72",
}: {
  illustration: IllustrationKey;
  className?: string;
}) {
  const element = cloneElement(ILLUSTRATIONS[illustration], { width: "100%", height: "100%" });
  return (
    <div className={className}>
      <div className="w-full h-full flex items-center justify-center">
        {element}
      </div>
    </div>
  );
}

export function EmptyIllustration({
  className = "mx-auto size-64 rounded-3xl border-2 border-line bg-canvas p-6 shadow-sm",
}: { className?: string }) {
  const element = cloneElement(ILLUSTRATIONS.empty, { width: "100%", height: "100%" });
  return (
    <div className={className}>
      <div className="w-full h-full flex items-center justify-center">
        {element}
      </div>
    </div>
  );
}
