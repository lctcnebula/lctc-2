// Languages the site translator can offer. Staff choose which ones appear in Admin → Settings;
// English (the language the site is written in) is always offered.

export type Language = { code: string; name: string; native: string; short: string };

// Languages most spoken at home in Lake County, Illinois, then other common ones.
export const LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English", short: "EN" },
  { code: "es", name: "Spanish", native: "Español", short: "ES" },
  { code: "pl", name: "Polish", native: "Polski", short: "PL" },
  { code: "tl", name: "Tagalog", native: "Tagalog", short: "TL" },
  { code: "zh-CN", name: "Chinese (Simplified)", native: "中文", short: "中文" },
  { code: "ko", name: "Korean", native: "한국어", short: "KO" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", short: "GU" },
  { code: "hi", name: "Hindi", native: "हिन्दी", short: "HI" },
  { code: "ur", name: "Urdu", native: "اردو", short: "UR" },
  { code: "ar", name: "Arabic", native: "العربية", short: "AR" },
  { code: "ru", name: "Russian", native: "Русский", short: "RU" },
  { code: "uk", name: "Ukrainian", native: "Українська", short: "UK" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", short: "VI" },
  { code: "fr", name: "French", native: "Français", short: "FR" },
  { code: "de", name: "German", native: "Deutsch", short: "DE" },
  { code: "it", name: "Italian", native: "Italiano", short: "IT" },
  { code: "pt", name: "Portuguese", native: "Português", short: "PT" },
  { code: "ja", name: "Japanese", native: "日本語", short: "JA" },
];

export const DEFAULT_LANGUAGES = ["en", "es"];

/** The languages to offer, in catalog order, English first. Unknown codes are dropped. */
export function siteLanguages(codes: string[] | undefined): Language[] {
  const chosen = new Set(["en", ...(Array.isArray(codes) && codes.length ? codes : DEFAULT_LANGUAGES)]);
  return LANGUAGES.filter(l => chosen.has(l.code));
}
