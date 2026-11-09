import { useMemo, useSyncExternalStore } from "react";
import { getLanguage, subscribeLanguage } from "./language";
import { translate, type Translate, type Values } from "./copy";
export { translate, groupLabel } from "./copy";

export function useTranslation(): Translate {
  const language = useSyncExternalStore(subscribeLanguage, getLanguage, getLanguage);
  return useMemo(() => (source: string | undefined, values?: Values) => translate(source, language, values), [language]);
}
