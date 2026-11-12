import { afterEach, describe, expect, it, vi } from "vitest";
import { getLanguage, initializeLanguage, LANGUAGE_EVENT, languageFromMessage, resolveLanguage, setLanguage, subscribeLanguage } from "./language";

afterEach(() => vi.unstubAllGlobals());

function environment({ stored = "zh-CN", denied = false, embedded = false, search = "", hostname = "localhost", edition = "" } = {}) {
  const document = Object.assign(new EventTarget(), { documentElement: { lang: "zh-CN", dataset: { edition } } });
  const window = Object.assign(new EventTarget(), { location: { search, hostname, protocol: "https:", origin: "https://" + hostname }, parent: {} });
  if (!embedded) window.parent = window;
  vi.stubGlobal("document", document);
  vi.stubGlobal("window", window);
  vi.stubGlobal("localStorage", { getItem() { if (denied) throw new Error("denied"); return stored; } });
  const storage = (key: string | null, newValue: string | null) => window.dispatchEvent(Object.assign(new Event("storage"), { key, newValue }));
  return { document, window, storage };
}

describe("演示语言按站点固定", () => {
  it.each([
    ["?lang=zh-CN", "clipknife.net", "", "en"],
    ["?lang=zh-CN", "www.clipknife.net", "cn", "en"],
    ["?lang=en", "clipknife.cn", "", "zh-CN"],
    ["?lang=en", "www.clipknife.cn", "global", "zh-CN"],
    ["", "CLIPKNIFE.NET.", "", "en"],
    ["?lang=zh-CN", "localhost", "global", "en"],
    ["?lang=en", "localhost", "cn", "zh-CN"],
    ["?lang=en", "localhost", "", "en"],
    ["?lang=invalid", "localhost", "", "zh-CN"],
    ["", "clipknife.net.evil.test", "", "zh-CN"],
  ])("域名优先于构建元数据，语言参数仅用于未指定地区的本地预览", (query, hostname, edition, expected) => {
    expect(resolveLanguage(query, hostname, edition)).toBe(expected);
  });
  it.each(["clipknife.net", "clipknife.cn"])("旧偏好、存储事件和父窗口消息不能改变 %s 的语言", hostname => {
    const expected = hostname.endsWith(".net") ? "en" : "zh-CN";
    const opposite = expected === "en" ? "zh-CN" : "en";
    const context = environment({ hostname, stored: opposite, embedded: true, search: "?lang=" + opposite });
    initializeLanguage();
    expect(getLanguage()).toBe(expected);
    context.storage("clipknife-home-language", opposite);
    context.storage(null, null);
    context.window.dispatchEvent(Object.assign(new Event("message"), { source: context.window.parent, origin: context.window.location.origin, data: { type: "clipknife-demo-language", language: opposite } }));
    expect(getLanguage()).toBe(expected);
  });
  it("存储被禁用仍可初始化；本地预览重复语言不触发额外渲染", () => {
    environment({ denied: true, search: "?lang=en" });
    initializeLanguage();
    expect(getLanguage()).toBe("en");
    const listener = vi.fn();
    const unsubscribe = subscribeLanguage(listener);
    setLanguage("en"); setLanguage("invalid"); expect(listener).not.toHaveBeenCalled();
    setLanguage("zh-CN"); expect(listener).toHaveBeenCalledOnce();
    unsubscribe(); setLanguage("en"); expect(listener).toHaveBeenCalledOnce();
  });
  it("本地预览仅接受同源父窗口发来的有效语言", () => {
    const parent = {} as Window;
    const valid = { source: parent, origin: "https://demo.test", data: { type: "clipknife-demo-language", language: "en" } };
    expect(languageFromMessage(valid, parent, valid.origin)).toBe("en");
    for (const invalid of [{ ...valid, source: null }, { ...valid, origin: "https://elsewhere.test" },
      ...[null, "en", {}, { type: "clipknife-demo-language", language: "en-US" }, { type: "unrelated", language: "en" }].map(data => ({ ...valid, data }))]) {
      expect(languageFromMessage(invalid, parent, valid.origin)).toBeNull();
    }
    expect(languageFromMessage({ ...valid, origin: "null" }, parent, "null")).toBe("en");
    const embedded = environment({ embedded: true }); initializeLanguage();
    const changed = vi.fn(); embedded.document.addEventListener(LANGUAGE_EVENT, changed);
    embedded.window.dispatchEvent(Object.assign(new Event("message"), { source: embedded.window.parent, origin: embedded.window.location.origin, data: { type: "clipknife-demo-language", language: "en" } }));
    expect(getLanguage()).toBe("en"); expect(changed).toHaveBeenCalledOnce();
  });
  it("独立预览忽略旧偏好及存储变化", () => {
    const standalone = environment({ stored: "en" }); initializeLanguage();
    standalone.storage("clipknife-home-language", "en");
    standalone.storage(null, null);
    expect(getLanguage()).toBe("zh-CN");
  });
});
