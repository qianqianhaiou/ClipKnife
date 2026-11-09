import { english } from "./messages";
import type { Language } from "./language";
import type { DemoGroup } from "./types";

export type Values = Record<string, string | number>;
export type Translate = (source: string | undefined, values?: Values) => string;
export function translate(source: string | undefined, language: Language, values: Values = {}): string {
  const text = source ?? "";
  const key = text.replace(/\s+/g, " ").trim();
  let template = text;
  if (language === "en") {
    if (Object.hasOwn(english, key)) template = english[key] ?? text;
    else if (key.includes(" · ")) template = key.split(" · ").map(part => translate(part, language)).join(" · ");
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) => Object.hasOwn(values, name) ? String(values[name]) : match);
}
export function groupLabel(group: Pick<DemoGroup, "id" | "name"> | undefined, t: Translate): string {
  if (!group) return "";
  // Translate only built-in group names, never names entered by the visitor.
  return group.id === "travel-edit" && group.name === "旅行短片" || group.id === "city-edit" && group.name === "城市随拍"
    ? t(group.name) : group.name;
}
