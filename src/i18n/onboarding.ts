import { DICTS, useI18n } from "@/src/i18n";

/** Onboarding copy lives in the `ob` section of each locale file. */
export function useOb() {
  const { lang } = useI18n();
  return (key: string) => DICTS[lang].ob[key] ?? DICTS.en.ob[key] ?? key;
}
