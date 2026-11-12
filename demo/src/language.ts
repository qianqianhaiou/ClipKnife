export type Language = "zh-CN" | "en";
export const LANGUAGE_EVENT = "clipknife:demo-languagechange";
export const isLanguage = (value: unknown): value is Language => value === "zh-CN" || value === "en";

export function resolveSiteLanguage(hostname: string, edition?: string): Language | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host === "clipknife.net" || host === "www.clipknife.net") return "en";
  if (host === "clipknife.cn" || host === "www.clipknife.cn") return "zh-CN";
  return edition === "global" ? "en" : edition === "cn" ? "zh-CN" : null;
}
export function resolveLanguage(search: string, hostname: string, edition?: string): Language {
  const siteLanguage = resolveSiteLanguage(hostname, edition);
  if (siteLanguage) return siteLanguage;
  // Explicit language is only a local-preview aid, never a published-site override.
  const requested = new URLSearchParams(search).get("lang");
  return isLanguage(requested) ? requested : "zh-CN";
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
  const hostname = window.location.hostname || "";
  const edition = document.documentElement.dataset.edition;
  const siteLanguage = resolveSiteLanguage(hostname, edition);
  setLanguage(resolveLanguage(window.location.search, hostname, edition));
  // These listeners live as long as this document, including back/forward restoration.
  window.addEventListener("message", event => {
    if (window.parent === window || siteLanguage) return;
    const language = languageFromMessage(event, window.parent, window.location.protocol === "file:" ? "null" : window.location.origin);
    if (language) setLanguage(language);
  });
}
