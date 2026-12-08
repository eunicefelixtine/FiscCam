import type { Locale, Money } from "./types";

/** Le franc CFA n'a pas de sous-unité : tout montant est un entier. */
export function toMoney(value: number): Money {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
}

export function formatMoney(value: Money | null, locale: Locale = "fr"): string {
  if (value === null) return "—";
  return new Intl.NumberFormat(locale === "fr" ? "fr-CM" : "en-CM", {
    style: "decimal",
    maximumFractionDigits: 0,
  }).format(value) + " FCFA";
}

export function formatPercent(rate: number, locale: Locale = "fr"): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(rate);
}

export function formatDate(iso: string, locale: Locale = "fr"): string {
  const date = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Montant en toutes lettres utile pour les reçus (approximation XAF). */
export function amountInWords(value: Money, locale: Locale = "fr"): string {
  const unitsFr = [
    "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
    "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf",
  ];
  const tensFr = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante-dix", "quatre-vingt", "quatre-vingt-dix"];

  function below100(n: number): string {
    if (n < 20) return unitsFr[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (t === 7 || t === 9) return `${tensFr[t - 1]}-${below100(10 + u)}`;
    return u === 0 ? tensFr[t] : u === 1 ? `${tensFr[t]} et un` : `${tensFr[t]}-${unitsFr[u]}`;
  }

  function below1000(n: number): string {
    if (n < 100) return below100(n);
    const h = Math.floor(n / 100);
    const rest = n % 100;
    const head = h === 1 ? "cent" : `${unitsFr[h]} cent`;
    return rest === 0 ? head : `${head} ${below100(rest)}`;
  }

  function fr(n: number): string {
    if (n === 0) return "zéro";
    const parts: string[] = [];
    const scales: [number, string, string][] = [
      [1_000_000_000, "milliard", "milliards"],
      [1_000_000, "million", "millions"],
      [1_000, "mille", "mille"],
    ];
    let rest = n;
    for (const [value, singular, plural] of scales) {
      const count = Math.floor(rest / value);
      if (count > 0) {
        parts.push(
          value === 1_000 && count === 1
            ? "mille"
            : `${below1000(count)} ${count > 1 ? plural : singular}`,
        );
        rest %= value;
      }
    }
    if (rest > 0) parts.push(below1000(rest));
    return parts.join(" ");
  }

  if (locale === "fr") {
    return `${fr(value)} francs CFA`;
  }
  return `${value.toLocaleString("en-GB")} CFA francs`;
}
