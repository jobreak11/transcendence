export type Language = "en" | "th" | "cn";

export function isLanguage(
  value: string | null | undefined,
): value is Language {
  return value === "en" || value === "th" || value === "cn";
}

export function getLocale(language: Language) {
  return language === "cn" ? "zh-CN" : language;
}
