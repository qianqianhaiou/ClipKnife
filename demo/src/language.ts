export type Language = "zh-CN" | "en";
export const LANGUAGE_KEY = "clipknife-home-language";
export const LANGUAGE_EVENT = "clipknife:demo-languagechange";
export const isLanguage = (value: unknown): value is Language => value === "zh-CN" || value === "en";

export function resolveLanguage(search: string, stored: unknown): Language {
  const requested = new URLSearchParams(search).get("lang");
  return isLanguage(requested) ? requested : isLanguage(stored) ? stored : "zh-CN";
}
export function getLanguage(): Language {
  return typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "zh-CN";
}
export function setLanguage(value: unknown) {
  if (!isLanguage(value) || getLanguage() === value) return;
  document.documentElement.lang = value;
  document.dispatchEvent(new Event(LANGUAGE_EVENT));
}
export function subscribeLanguage(listener: () => void) {
  document.addEventListener(LANGUAGE_EVENT, listener);
  return () => document.removeEventListener(LANGUAGE_EVENT, listener);
}
export function languageFromMessage(event: Pick<MessageEvent, "source" | "origin" | "data">, parent: MessageEventSource, origin: string): Language | null {
  const data: unknown = event.data;
  if (event.source !== parent || event.origin !== origin || typeof data !== "object" || data === null
    || !("type" in data) || data.type !== "clipknife-demo-language" || !("language" in data) || !isLanguage(data.language)) return null;
  return data.language;
}

export function initializeLanguage() {
  let stored: string | null = null;
  try { stored = localStorage.getItem(LANGUAGE_KEY); } catch { /* The URL and parent message also work without storage. */ }
  setLanguage(resolveLanguage(window.location.search, stored));
  // These listeners live as long as this document, including back/forward restoration.
  window.addEventListener("message", event => {
    if (window.parent === window) return;
    const language = languageFromMessage(event, window.parent, window.location.protocol === "file:" ? "null" : window.location.origin);
    if (language) setLanguage(language);
  });
  window.addEventListener("storage", event => {
    if (event.key !== LANGUAGE_KEY && event.key !== null) return;
    // Embedded pages follow their parent, which can use a different in-memory preference.
    if (window.parent !== window) return;
    if (event.newValue === null) setLanguage("zh-CN");
    else if (isLanguage(event.newValue)) setLanguage(event.newValue);
  });
}
