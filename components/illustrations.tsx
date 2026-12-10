"use client";

import { cloneElement, isValidElement, type ReactNode } from "react";

type IllustrationKey =
  | "home"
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

const svgSimulateur = (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect width="200" height="200" fill="#f4f6f2" />
    <rect x="50" y="60" width="100" height="80" rx="12" fill="#ffffff" stroke="#dfe6df" />
    <rect x="60" y="80" width="40" height="20" fill="#0b7a4b" />
    <rect x="100" y="80" width="40" height="20" fill="#0b7a4b" />
    <rect x="60" y="110" width="80" height="4" fill="#6b7d73" />
    <rect x="60" y="120" width="60" height="4" fill="#6b7d73" />
    <circle cx="150" cy="160" r="12" fill="#e3f3ea" />
    <text x="150" y="164" font-family="sans-serif" font-size="10" fill="#0b7a4b" text-anchor="middle">%</text>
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
    <text x="100" y="140" font-family="sans-serif" font-size="10" fill="#0b7a4b" text-anchor="middle">TVA</text>
    <text x="100" y="150" font-family="sans-serif" font-size="10" fill="#0b7a4b" text-anchor="middle">19,25%</text>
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
    <path d="M70 75 L70 85 M65 80 L75 80" stroke="#ffffff" stroke-width="2" />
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
    <path d="M92 90 Q100 98 108 90" stroke="#ffffff" stroke-width="3" fill="none" />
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
    <path d="M77 82 L80 85 L83 82" stroke="#ffffff" stroke-width="2" fill="none" />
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
    <path d="M80 100 Q100 120 120 100" stroke="#0b7a4b" stroke-width="4" fill="none" />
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
    <path d="M80 120 L100 140 L120 120" stroke="#0b7a4b" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" />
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
    <text x="140" y="164" font-family="sans-serif" font-size="10" fill="#0b7a4b" text-anchor="middle">NIU</text>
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
    <path d="M90 120 Q100 130 110 120" stroke="#6b7d73" stroke-width="3" fill="none" />
    <circle cx="95" cy="90" r="4" fill="#6b7d73" />
    <circle cx="105" cy="90" r="4" fill="#6b7d73" />
  </svg>
);

const ILLUSTRATIONS: Record<IllustrationKey, ReactNode> = {
  home: svgHome,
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
  key,
  className = "mx-auto w-96 h-96 rounded-3xl border-2 border-primary bg-primary-soft p-8 shadow-lg",
}: {
  key: IllustrationKey;
  className?: string;
}) {
  const svg = ILLUSTRATIONS[key];
  const element = isValidElement(svg)
    ? cloneElement(svg as React.ReactElement, { width: "100%", height: "100%" } as any)
    : svg;
  return (
    <div className={className}>
      <div className="w-full h-full flex items-center justify-center">
        {element}
      </div>
    </div>
  );
}

export function EmptyIllustration({
  className = "mx-auto w-72 h-72 rounded-3xl border-2 border-line bg-canvas p-6 shadow-sm",
}: { className?: string }) {
  const svg = ILLUSTRATIONS.empty;
  const element = isValidElement(svg)
    ? cloneElement(svg as React.ReactElement, { width: "100%", height: "100%" } as any)
    : svg;
  return (
    <div className={className}>
      <div className="w-full h-full flex items-center justify-center">
        {element}
      </div>
    </div>
  );
}
