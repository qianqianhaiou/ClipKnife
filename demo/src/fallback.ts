import { getLanguage } from "./language";
import copy from "./fallback-copy.json";

// Kept separate from React and the sample library so narrow screens stay lightweight.
export const fallbackCopy: Readonly<Record<string, readonly string[]>> = copy;

export function updateFallback(failed: boolean) {
  const language = getLanguage() === "en" ? 1 : 0;
  document.querySelectorAll<HTMLElement>("[data-demo-copy]").forEach(node => {
    const key = node.dataset.demoCopy;
    const copy = key ? fallbackCopy[key === "loading" && failed ? "failed" : key]?.[language] : undefined;
    if (!copy) return;
    if (node.tagName === "META") node.setAttribute("content", copy);
    else if (node.tagName === "IMG") node.setAttribute("alt", copy);
    else node.textContent = copy;
  });
}
