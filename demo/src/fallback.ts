import { getLanguage } from "./language";
import copy from "./fallback-copy.json";
import previewZh from "./assets/preview.webp";
import previewEn from "./assets/preview-en.webp";

// Kept separate from React and the sample library so narrow screens stay lightweight.
export const fallbackCopy: Readonly<Record<string, readonly string[]>> = copy;

export const searchDemoNotice = () => copy.note[getLanguage() === "en" ? 1 : 0]!;
export const demoPreviewUrl = () => getLanguage() === "en" ? previewEn : previewZh;

export function updateFallback(failed: boolean) {
  const language = getLanguage() === "en" ? 1 : 0;
  document.querySelectorAll<HTMLElement>("[data-demo-copy]").forEach(node => {
    const key = node.dataset.demoCopy;
    const copy = key ? fallbackCopy[key === "loading" && failed ? "failed" : key]?.[language] : undefined;
    if (!copy) return;
    if (node.tagName === "META") node.setAttribute("content", copy);
    else if (node.tagName === "IMG") {
      node.setAttribute("alt", copy);
      if (key === "preview") node.setAttribute("src", demoPreviewUrl());
    }
    else node.textContent = copy;
  });
}
