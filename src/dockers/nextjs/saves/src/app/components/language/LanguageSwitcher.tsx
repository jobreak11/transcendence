"use client";

import { useLocale, useTranslations } from "next-intl";
import { getLocale, isLanguage } from "./types";

import type { Language } from "./types";

type LanguageLabelKey = "english" | "Thai" | "chinese";

const languageOptions: Array<{
  value: Language;
  fullLabelKey: LanguageLabelKey;
  flag: string;
}> = [
  {
    value: "en",
    fullLabelKey: "english",
    flag: "🇬🇧",
  },
  {
    value: "th",
    fullLabelKey: "Thai",
    flag: "🇹🇭",
  },
  {
    value: "cn",
    fullLabelKey: "chinese",
    flag: "🇨🇳",
  },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("language");
  const language: Language =
    locale === "zh-CN"
      ? "cn"
      : isLanguage(locale)
        ? locale
        : "en";

  const selectedLanguage =
    languageOptions.find(
      (option) =>
        option.value === language,
    ) ?? languageOptions[0];

  return (
    <div className="relative inline-flex items-center gap-1.5 text-white">
      <span
        aria-hidden="true"
        className="text-lg"
      >
        {selectedLanguage.flag}
      </span>

      <label
        htmlFor="language-selector"
        className="sr-only"
      >
        {t("select")}
      </label>

      <select
        id="language-selector"
        value={language}
        aria-label={t("select")}
        onChange={(event) => {
          const nextLanguage = event.target.value;

          if (isLanguage(nextLanguage)) {
            window.localStorage.setItem(
              "transcend-language",
              nextLanguage,
            );
            document.documentElement.lang =
              getLocale(nextLanguage);
            window.location.reload();
          }
        }}
        className="
          cursor-pointer
          appearance-none
          border-0
          bg-black
          py-1
          pr-5
          text-base
          font-medium
          text-white
          outline-none
          focus:ring-2
          focus:ring-red-500
        "
      >
        {languageOptions.map(
          (option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-black text-white"
            >
              {t(option.fullLabelKey)}
            </option>
          ),
        )}
      </select>

      <span
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          right-0
          text-[10px]
          text-white
        "
      >
        ▼
      </span>
    </div>
  );
}