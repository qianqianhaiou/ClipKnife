import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { App } from "./App";
import { allAssets, folders, sampleQueries } from "./data";
import { groupLabel, translate } from "./copy";
import { english } from "./messages";
import { fallbackCopy } from "./fallback";
import { initialState, searchAssets } from "./model";
import type { DemoState } from "./types";

afterEach(() => vi.unstubAllGlobals());
const en = (text: string | undefined) => translate(text, "en");

describe("演示翻译与双语示例", () => {
  it("界面与示例文案具备英文翻译，中文原值保持可恢复", () => {
    const copy = [...folders.map(folder => folder.name), ...sampleQueries,
      ...allAssets.flatMap(asset => [asset.name, asset.description, ...asset.tags, ...asset.shots.map(shot => shot.description)])];
    for (const source of copy) {
      expect(en(source), source).not.toMatch(/\p{Script=Han}/u);
      expect(translate(source, "zh-CN")).toBe(source);
    }
    for (const file of ["App.tsx", "components/LibrarySidebar.tsx", "components/ui.tsx", "components/VideoPreview.tsx", "main.tsx"]) {
      const source = ts.createSourceFile(file, readFileSync(new URL(file, import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      function visit(node: ts.Node) {
        if (ts.isStringLiteral(node) && /\p{Script=Han}/u.test(node.text)) {
          expect(english, `${file}: ${node.text}`).toHaveProperty(node.text.replace(/\s+/g, " ").trim());
        }
        if (ts.isJsxText(node)) expect(node.text, `${file}: untranslated JSX`).not.toMatch(/\p{Script=Han}/u);
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
    for (const [zh, english] of Object.values(fallbackCopy)) { expect(zh).toMatch(/\p{Script=Han}/u); expect(english).not.toMatch(/\p{Script=Han}/u); }
  });
  it("数量、组合标签与无障碍模板翻译完整，自定义分组名称保持原样", () => {
    expect(translate("分镜 {index}：{description}", "en", { index: 2, description: "Coastal sunset" })).toBe("Shot 2: Coastal sunset");
    expect(en("海边 · 日落")).toBe("Coast · Sunset");
    expect(groupLabel(initialState().groups[0], en)).toBe("Travel film");
    expect(groupLabel({ id: "custom", name: "旅行短片" }, en)).toBe("旅行短片");
    expect(groupLabel({ id: "travel-edit", name: "我的旅程" }, en)).toBe("我的旅程");
    expect(translate("__proto__", "en")).toBe("__proto__");
  });
  it("英文标签与示例描述可以检索，语言变化不影响搜索条件", () => {
    for (const query of sampleQueries) expect(searchAssets(allAssets, en(query), initialState().search).length, en(query)).toBeGreaterThan(0);
    expect(searchAssets(allAssets, "research", initialState().search)).toEqual([]);
    const cityVideos = searchAssets(allAssets, "rainy city streets", { kind: "video", folder: "", orientation: "all" });
    expect(cityVideos.map(item => item.asset.id)).toContain("street-film");
    expect(cityVideos.every(item => item.asset.kind === "video")).toBe(true);
  });
});

function render(language: string, state: DemoState, width = 1440) {
  vi.stubGlobal("document", Object.assign(new EventTarget(), { documentElement: { lang: language } }));
  vi.stubGlobal("sessionStorage", { getItem: () => JSON.stringify(state) });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width") ? width <= 1160 : width >= 1024 }));
  return renderToStaticMarkup(createElement(App, { embed: false }));
}
describe("实际 React 界面的语言渲染", () => {
  it("总览、详情、搜索、分组和窄屏展示使用英文", () => {
    const state = initialState();
    for (const value of [state, { ...state, selected: { assetId: "coast-film" } },
      { ...state, page: "search" as const }, { ...state, page: "search" as const, query: "Coastal sunset" },
      { ...state, libraryTab: "groups" as const }]) expect(render("en", value)).not.toMatch(/\p{Script=Han}/u);
    expect(render("en", state, 390)).toContain("Open this page on a computer");
    expect(render("zh-CN", state)).toContain("素材库");
  });
  it("英文模式保留访客输入的中文搜索词和分组名", () => {
    const state = initialState();
    state.page = "search";
    state.query = "海边";
    expect(render("en", state)).toContain('value="海边"');
    state.page = "library";
    state.groups.push({ id: "mine", name: "我的灵感", members: [] }); state.groupId = "mine"; state.libraryTab = "groups";
    expect(render("en", state)).toContain("我的灵感");
  });
  it.each(["zh-CN", "en"])("总览保留目录查找和日期分段，搜索各状态说明网页版 AI 边界（%s）", language => {
    const state = initialState();
    const overview = render(language, state);
    expect(overview.match(/<input\b/g)).toHaveLength(1);
    expect(overview).toContain(translate("查找文件夹", language === "en" ? "en" : "zh-CN"));
    expect(overview).not.toMatch(/role="tablist"|搜索文件名|Search filenames/);
    expect(overview).toContain('dateTime="2026-10-21"');
    for (const search of [{}, { query: "Coastal sunset" }, { similarId: "traveler" }]) {
      const html = render(language, { ...state, page: "search", ...search });
      expect(html).toContain('aria-describedby="search-demo-notice"');
      expect(html).toContain(fallbackCopy.note![language === "en" ? 1 : 0]);
    }
  });
  it.each([
    ["zh-CN", "演示版仅供交互体验。不提供 AI 功能，AI功能由桌面版提供，欢迎下载桌面版试用"],
    ["en", "This is an interactive demo only. The web version does not run AI. Download the desktop app to try its AI features."],
  ])("文字、筛选和以图搜图的空结果显示桌面版试用提示（%s）", (language, message) => {
    const state = initialState();
    const emptySearches: Partial<DemoState>[] = [
      { query: "unknown1243" },
      { query: "Coastal sunset", search: { ...state.search, kind: "image", folder: "audio" } },
      { similarId: "traveler", search: { ...state.search, kind: "audio" } },
    ];
    for (const search of emptySearches) {
      const html = render(language, { ...state, page: "search", ...search });
      expect(html).toContain(message);
      expect(html).toMatch(/<a\b[^>]*href="\.\.\/index\.html#download"[^>]*target="_top"/);
      expect(html).toContain('aria-describedby="search-demo-notice"');
      expect(html.match(/id="search-demo-notice"/g)).toHaveLength(1);
      expect(html).not.toMatch(/没有找到匹配的素材|No matching media|0 条示例结果|0 sample results/i);
      expect(html).not.toContain(fallbackCopy.note![language === "en" ? 1 : 0]);
    }
    const library = render(language, { ...state, library: { kind: "image", folder: "audio" } });
    expect(library).toContain(language === "en" ? "No matching media" : "没有找到匹配的素材");
    expect(library).not.toContain(message);
  });
});
