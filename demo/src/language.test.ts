import { afterEach, describe, expect, it, vi } from "vitest";
import { getLanguage, initializeLanguage, LANGUAGE_EVENT, LANGUAGE_KEY, languageFromMessage, resolveLanguage, setLanguage, subscribeLanguage } from "./language";

afterEach(() => vi.unstubAllGlobals());

function environment({ stored = "zh-CN", denied = false, embedded = false, search = "" } = {}) {
  const document = Object.assign(new EventTarget(), { documentElement: { lang: "zh-CN" } });
  const window = Object.assign(new EventTarget(), { location: { search, protocol: "https:", origin: "https://demo.test" }, parent: {} });
  if (!embedded) window.parent = window;
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", window);
  vi.stubGlobal("localStorage", { getItem() { if (denied) throw new Error("denied"); return stored; } });
  const storage = (key: string | null, newValue: string | null) => window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue }));
  return { document, window, storage };
}

describe("演示语言选择与通信边界", () => {
  it.each([
    ["?lang=en", "zh-CN", "en"], ["?embed=1&lang=zh-CN", "en", "zh-CN"],
    ["?lang=invalid", "en", "en"], ["", "en-US", "zh-CN"], ["?lang=%3Cscript%3E", null, "zh-CN"],
  ])("明确语言参数优先，其余回退到有效的首页偏好", (query, stored, expected) => {
    expect(resolveLanguage(query!, stored)).toBe(expected);
  });
  it("存储不可用时仍可初始化并切换，重复值不触发额外渲染", () => {
    environment({ denied: true, search: "?lang=en" });
    initializeLanguage();
    expect(getLanguage()).toBe("en");
    const listener = vi.fn();
    const unsubscribe = subscribeLanguage(listener);
    setLanguage("en"); setLanguage("invalid"); expect(listener).not.toHaveBeenCalled();
    setLanguage("zh-CN"); expect(listener).toHaveBeenCalledOnce();
    unsubscribe(); setLanguage("en"); expect(listener).toHaveBeenCalledOnce();
  });
  it("仅接受同源父窗口发来的有效语言，不接受其他帧、来源或消息形状", () => {
    const parent = {} as Window;
    const valid = { source: parent, origin: "https://demo.test", data: { type: "clipknife-demo-language", language: "en" } };
    expect(languageFromMessage(valid, parent, valid.origin)).toBe("en");
    for (const invalid of [{ ...valid, source: null }, { ...valid, origin: "https://elsewhere.test" },
      ...[null, "en", {}, { type: "clipknife-demo-language", language: "en-US" }, { type: "unrelated", language: "en" }].map(data => ({ ...valid, data }))]) {
      expect(languageFromMessage(invalid, parent, valid.origin)).toBeNull();
    }
    expect(languageFromMessage({ ...valid, origin: "null" }, parent, "null")).toBe("en");
  });
  it("独立页跟随首页存储变化，嵌入页以父窗口的当前语言为准", () => {
    const standalone = environment(); initializeLanguage();
    standalone.storage("unrelated", "en"); expect(getLanguage()).toBe("zh-CN");
    standalone.storage(LANGUAGE_KEY, "en"); expect(getLanguage()).toBe("en");
    standalone.storage(LANGUAGE_KEY, "invalid"); expect(getLanguage()).toBe("en");
    standalone.storage(null, null); expect(getLanguage()).toBe("zh-CN");
    const embedded = environment({ embedded: true }); initializeLanguage();
    embedded.storage(LANGUAGE_KEY, "en"); expect(getLanguage()).toBe("zh-CN");
    const changed = vi.fn(); embedded.document.addEventListener(LANGUAGE_EVENT, changed);
    embedded.window.dispatchEvent(Object.assign(new Event("message"), { source: embedded.window.parent, origin: "https://demo.test", data: { type: "clipknife-demo-language", language: "en" } }));
    expect(getLanguage()).toBe("en"); expect(changed).toHaveBeenCalledOnce();
  });
});
