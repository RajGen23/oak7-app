import React, { createContext, useContext, useEffect, useState } from "react";
import { storage } from "@/src/utils/storage";
import de from "./locales/de.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import it from "./locales/it.json";
import nl from "./locales/nl.json";
import sq from "./locales/sq.json";

export type Lang = "en" | "fr" | "sq" | "de" | "es" | "it" | "nl";

type Dict = { ui: Record<string, string>; ob: Record<string, string> };

export const DICTS: Record<Lang, Dict> = { en, fr, sq, de, es, it, nl };

/** Languages the interface is available in, in picker order. */
export const LANGUAGES: { code: Lang; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "sq", label: "Shqip", flag: "🇦🇱" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "nl", label: "Nederlands", flag: "🇳🇱" },
];

export const LANG_CODES = LANGUAGES.map((l) => l.code);

const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANG_CODES as string[]).includes(v);

type I18nCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  pick: (obj?: Record<string, string> | null) => string;
};

const Ctx = createContext<I18nCtx>({ lang: "en", setLang: () => {}, t: (k) => k, pick: () => "" });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    storage.getItem("oak7_lang", "en").then((l) => {
      if (isLang(l)) setLangState(l);
    });
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    storage.setItem("oak7_lang", l);
  };

  const t = (key: string) => DICTS[lang].ui[key] ?? DICTS.en.ui[key] ?? key;
  // Studio content (video titles, recipes, products) is translated in the CMS —
  // fall back to English whenever a language is missing.
  const pick = (obj?: Record<string, string> | null) => (obj ? obj[lang] || obj.en || "" : "");

  return <Ctx.Provider value={{ lang, setLang, t, pick }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
