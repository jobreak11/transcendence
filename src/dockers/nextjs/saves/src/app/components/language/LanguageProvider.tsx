"use client";

import {
  useEffect,
  useState,
} from "react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import englishDictionary from "../../../dictionaries/en.json";
import thaiDictionary from "../../../dictionaries/th.json";
import chineseDictionary from "../../../dictionaries/cn.json";
import { getLocale, isLanguage } from "./types";

import type { Language } from "./types";

type Dictionary = typeof englishDictionary;

const dictionaries = {
  en: englishDictionary,
  th: thaiDictionary,
  cn: chineseDictionary,
} satisfies Record<Language, Dictionary>;

export default function LanguageProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem(
      "transcend-language",
    );

    if (isLanguage(savedLanguage)) {
      setLanguageState(savedLanguage);
      document.documentElement.lang = getLocale(savedLanguage);
    }
  }, []);

  const locale = getLocale(language);

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={dictionaries[language]}
      timeZone="Asia/Bangkok"
    >
      {children}
    </NextIntlClientProvider>
  );
}
