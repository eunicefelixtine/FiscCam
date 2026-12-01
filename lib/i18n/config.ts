export const locales = ["fr", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function formatDateLocale(locale: Locale): string {
  return locale === "fr" ? "fr-FR" : "en-GB";
}
