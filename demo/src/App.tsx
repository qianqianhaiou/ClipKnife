import { useTranslation, groupLabel } from "./i18n";
import { getLanguage } from "./language";
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ArrowDownToLine, ArrowLeft, ArrowRight, AudioLines, Bell, Check, ChevronRight,
  ChartColumn, Compass, EllipsisVertical, Expand, Film, FolderClosed, FolderPlus, Image, Info, Maximize2,
  Music2, PanelLeftOpen, Play, Plus, RefreshCw, RotateCcw, Search, Settings, SlidersHorizontal,
  Sparkles, Tag, Trash2, X } from "lucide-react";
import { assets, folders, importAssets, mediaTypes as types, sampleQueries } from "./data";
import { assetFor, demoReducer, filterLibrary, groupLibraryByDate, initialState, libraryAssets, refKey, restoreState, searchAssets, shotFor, STORAGE_KEY, timeLabel } from "./model";
import type { DemoAsset, DemoGroup, MediaFilter, MediaRef, SearchResult } from "./types";
import { NavigationIcon } from "./components/NavigationIcon";
import { MaterialLibraryIcon } from "./components/MaterialLibraryIcon";
import { Choice, Empty, Modal, Photo } from "./components/ui";
import { LibrarySidebar } from "./components/LibrarySidebar";
import { demoPreviewUrl, searchDemoNotice } from "./fallback";
import { VideoPreview } from "./components/VideoPreview";

type ControlDialog = "import" | "reset" | "stats" | "advanced" | "create" | { title: string; text: string; kind?: "image-search" | "about" };
const kindLabel = (kind: DemoAsset["kind"]) => kind === "video" ? "视频" : kind === "audio" ? "音频" : "图片";
function loadSession() {
  try { return restoreState(sessionStorage.getItem(STORAGE_KEY)); } catch { return initialState(); }
}
function useWidth(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => { const media = matchMedia(query); const listener = () => setMatches(media.matches); media.addEventListener("change", listener); return () => media.removeEventListener("change", listener); }, [query]);
  return matches;
}

export function App({ embed }: { embed: boolean }) {
  const t = useTranslation();
  const [state, dispatch] = useReducer(demoReducer, undefined, loadSession);
  const [dialog, setDialog] = useState<ControlDialog | null>(null);
  const [preview, setPreview] = useState<MediaRef | null>(null);
  const [groupTarget, setGroupTarget] = useState<MediaRef | null>(null);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState(state.query);
  const [searching, setSearching] = useState(false);
  const [searchVersion, setSearchVersion] = useState(0);
  const [editing, setEditing] = useState(false);
  const [roaming, setRoaming] = useState(0);
  const [resetCount, setResetCount] = useState(0);
  const desktop = useWidth(embed ? "(min-width: 960px)" : "(min-width: 1024px)");
  const compactInspector = useWidth("(max-width: 1160px)");
  const dialogTrigger = useRef<HTMLElement | null>(null);
  const previewTrigger = useRef<HTMLElement | null>(null);
  const groupTrigger = useRef<HTMLElement | null>(null);
  const selectionTrigger = useRef<HTMLElement | null>(null);
  const inspectorClose = useRef<HTMLButtonElement | null>(null);
  const searchInput = useRef<HTMLInputElement | null>(null);
  const galleryScroll = useRef<HTMLDivElement | null>(null);
  const latestSearch = useRef(0);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const items = useMemo(() => libraryAssets(state), [state.imported]);
  const selectedAsset = state.selected ? assetFor(state.selected) : undefined;
  const group = state.groups.find(item => item.id === state.groupId);
  const sidebarToggle = useRef<HTMLButtonElement>(null);
  const sidebarExpand = useRef<HTMLButtonElement>(null);
  const restoreSidebarFocus = useRef(false);
  const isGroups = state.page === "library" && state.libraryTab === "groups";
  const results = useMemo(() => searchAssets(items, state.query, state.search, state.similarId), [items, state.query, state.search, state.similarId]);
  const libraryKind = roaming && state.library.kind === "audio" ? "all" : state.library.kind;
  const filtered = useMemo(() => filterLibrary(items, { kind: libraryKind, folder: state.library.folder }, group), [items, libraryKind, state.library.folder, group]);
  const timeline = state.page === "library" && !isGroups && !roaming;
  const dates = useMemo(() => groupLibraryByDate(filtered), [filtered]);
  const language = getLanguage();
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(language, { month: "long", day: "numeric", timeZone: "UTC" }), [language]);
  const hasFilters = Boolean(state.library.folder || state.library.kind !== "all" || group);
  const galleryItems = useMemo((): MediaRef[] => {
    if (state.page === "search") return results.map(result => result.ref);
    if (isGroups) return group?.members.filter(ref => filtered.some(asset => asset.id === ref.assetId)) ?? [];
    if (!roaming) return filtered.map(asset => ({ assetId: asset.id }));
    const visuals = filtered.flatMap((asset): MediaRef[] => asset.kind === "image" ? [{ assetId: asset.id }]
      : asset.shots.map(shot => ({ assetId: asset.id, shotId: shot.id })));
    const index = visuals.length ? (roaming - 1) % visuals.length : 0;
    return visuals.slice(index).concat(visuals.slice(0, index));
  }, [state.page, results, isGroups, group, filtered, roaming]);
  const explored = state.page === "search" && !state.query && !state.similarId;
  const emptySearch = state.page === "search" && !explored && !searching && results.length === 0;

  useEffect(() => {
    document.documentElement.dataset.demoReady = "true";
    // Local files have opaque origins; the parent still checks this frame's identity.
    const target = window.location.protocol === "file:" ? "*" : window.location.origin;
    if (window.parent !== window) window.parent.postMessage({ type: "clipknife-demo-ready" }, target);
  }, []);
  useEffect(() => { try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* Memory state remains fully usable when storage is denied or full. */ } }, [state]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 3500); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => () => { if (searchTimer.current) clearTimeout(searchTimer.current); latestSearch.current++; }, []);
  useEffect(() => { if (state.selected && !compactInspector) inspectorClose.current?.focus({ preventScroll: true }); }, [state.selected, compactInspector]);
  useEffect(() => { setRoaming(0); }, [state.page, state.libraryTab]);
  useEffect(() => { setEditing(false); }, [state.page, state.libraryTab, state.groupId]);
  useLayoutEffect(() => {
    if (restoreSidebarFocus.current) {
      restoreSidebarFocus.current = false;
      (state.sidebarOpen ? sidebarToggle : sidebarExpand).current?.focus();
    }
  }, [state.sidebarOpen]);
  useEffect(() => { galleryScroll.current?.scrollTo({ top: 0 }); }, [state.page, state.libraryTab, roaming, state.library.kind, state.library.folder, state.groupId, state.query, state.search]);
  useEffect(() => { if (!desktop) { setDialog(null); setPreview(null); setGroupTarget(null); } }, [desktop]);
  useEffect(() => {
    if (!state.selected || compactInspector || dialog || preview || groupTarget) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      dispatch({ type: "select", ref: null });
      selectionTrigger.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [state.selected, compactInspector, dialog, preview, groupTarget]);

  function control(value: ControlDialog, trigger?: HTMLElement) { dialogTrigger.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null); setDialog(value); }
  function showPreview(ref: MediaRef, trigger?: HTMLElement) { previewTrigger.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null); setPreview(ref); }
  function addToGroup(ref: MediaRef, trigger?: HTMLElement) { groupTrigger.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null); setGroupTarget(ref); }
  function closeInspector() { dispatch({ type: "select", ref: null }); requestAnimationFrame(() => selectionTrigger.current?.isConnected && selectionTrigger.current.focus({ preventScroll: true })); }
  function select(ref: MediaRef, trigger: HTMLElement) { selectionTrigger.current = trigger; dispatch({ type: "select", ref }); }
  function runSearch(query: string, similarId?: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    const version = ++latestSearch.current;
    setDraft(query); dispatch({ type: "search", query, similarId }); setSearching(Boolean(query.trim() || similarId));
    searchTimer.current = setTimeout(() => { if (latestSearch.current === version) { setSearching(false); setSearchVersion(value => value + 1); } }, 220);
  }
  function clearSearch() { runSearch(""); searchInput.current?.focus(); }
  function reset() {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    latestSearch.current++; setResetCount(value => value + 1); dispatch({ type: "reset" }); setDraft(""); setSearching(false); setRoaming(0); setEditing(false); setPreview(null); setGroupTarget(null); setDialog(null); setNotice("演示已重置，重新开始探索吧");
  }
  function createGroup(name: string) {
    if (!name.trim() || state.groups.length >= 20) return null;
    const id = `group-${crypto.randomUUID()}`;
    dispatch({ type: "create-group", id, name });
    return id;
  }
  const countByKind = (kind: MediaFilter) => items.filter(asset => kind === "all" || asset.kind === kind).length;
  function clearLibraryFilters() {
    dispatch({ type: "library-filter", value: { folder: "", kind: "all" } });
    dispatch({ type: "select-group", id: "" });
  }
  function browseLibrary() {
    clearLibraryFilters();
    dispatch({ type: "navigate", page: "library", tab: "overview" });
  }
  function toggleSidebar() {
    restoreSidebarFocus.current = true;
    dispatch({ type: "toggle-sidebar" });
  }
  function renderCard(ref: MediaRef, index: number) {
    const asset = assetFor(ref);
    if (!asset) return null;
    const result = state.page === "search" ? results.find(item => refKey(item.ref) === refKey(ref)) : undefined;
    return <MediaCard key={refKey(ref)} item={asset} reference={ref} result={result} overview={Boolean(timeline || roaming)} selected={Boolean(state.selected && refKey(state.selected) === refKey(ref))} index={index}
      onSelect={trigger => select(ref, trigger)} onPreview={trigger => showPreview(ref, trigger)} onAdd={trigger => addToGroup(ref, trigger)}
      onRemove={editing && isGroups && group ? () => { dispatch({ type: "remove-member", id: group.id, ref }); setNotice("已从分组移出，示例素材仍在素材库中"); } : undefined} />;
  }
  const aiNotice = searchDemoNotice();
  return <>
    <div className={`demo-app${embed ? " is-embedded" : ""}`} hidden={!desktop} data-view={state.page} data-library-tab={state.libraryTab}>
      <header className="experience-bar">
        <div>{!embed && <a className="back-home" href="../index.html#demo"><ArrowLeft />{t("返回官网")}</a>}<span className="demo-label"><span />{t("在线体验")}</span><span className="experience-note">{t("示例数据 · 不读取本机文件")}</span></div>
        <div><button type="button" className="text-button" onClick={event => control("reset", event.currentTarget)}><RotateCcw />{t("重置演示")}</button>{embed ? <a href={`./index.html?lang=${getLanguage()}`} target="_top" className="text-button"><Maximize2 />{t("展开体验")}</a> : <a className="download-link" href="../index.html#download"><ArrowDownToLine />{t("下载桌面版")}</a>}</div>
      </header>
      <section className="desktop-shell" aria-label={t("素刀示例工作区")}>
        <header className="desktop-titlebar"><nav className="desktop-nav" aria-label={t("软件主导航")}>
          {([{ id: "library", label: "素材库" }, { id: "search", label: "智能搜索" }, { id: "toolbox", label: "创作工具" }, { id: "taskcenter", label: "任务中心" }] as const).map(item => <button key={item.id} type="button" className={`desktop-nav-link${state.page === item.id ? " is-active" : ""}`} aria-current={state.page === item.id ? "page" : undefined}
            onClick={event => { if (item.id === "library" || item.id === "search") dispatch({ type: "navigate", page: item.id }); else control({ title: item.label, text: item.id === "toolbox" ? "在桌面版中使用视频分镜、图片清晰化等创作工具。本次在线体验开放素材浏览、搜索和分组整理。" : "桌面版任务中心展示扫描、索引、转写等后台任务的进度。在线示例已准备好，可以直接开始检索。" }, event.currentTarget); }}>
            <NavigationIcon name={item.id} active={state.page === item.id} />{t(item.label)}
          </button>)}
        </nav><div className="titlebar-spacer" /><span className="shell-demo-badge">{t("交互示例")}</span><button type="button" className="icon-button" aria-label={t("通知")} onClick={event => control({ title: "通知", text: "桌面版在这里显示产品通知。" }, event.currentTarget)}><Bell /></button><button type="button" className="icon-button settings-button" aria-label={t("系统设置")} onClick={event => control({ title: "系统设置", text: "在桌面版中配置本地模型、素材源、语音转写和其他运行选项。此处使用已准备好的示例素材，不需要安装或配置。" }, event.currentTarget)}><Settings /></button></header>

        <div className="workspace">
          {state.page === "library" && <LibrarySidebar key={resetCount} state={state} items={items} kind={libraryKind} roaming={Boolean(roaming)} dispatch={dispatch}
            toggleRef={sidebarToggle} onToggle={toggleSidebar} onCreate={trigger => control("create", trigger)} />}

          <main className={`main-workspace${state.selected && !compactInspector ? " has-inspector" : ""}${explored ? " is-discovery" : ""}`}>
            {state.page === "library" && <div className="library-toolbar" role="group" aria-label={t(isGroups ? "智能分类" : "素材总览工具栏")}>
              {!state.sidebarOpen && <button ref={sidebarExpand} type="button" className="icon-button sidebar-expand" aria-label={t("展开筛选与目录")} aria-expanded="false" onClick={toggleSidebar}><PanelLeftOpen /></button>}
              {isGroups && <button type="button" className="button back-overview" onClick={() => dispatch({ type: "navigate", page: "library", tab: "overview" })}><ArrowLeft />{t("返回素材总览")}</button>}
              <div className="toolbar-actions">
                {!isGroups && <button type="button" className="text-button" onClick={event => control("stats", event.currentTarget)}><ChartColumn />{t("统计")}</button>}
                <button type="button" className="text-button" onClick={() => setNotice("示例素材已是最新状态")}><RefreshCw />{t("刷新")}</button>
                {!isGroups && !roaming && <>
                  <button type="button" className="text-button" onClick={event => control({ title: "人物分组", text: "桌面版可按已建立的人物索引浏览人物与相关素材。在线体验可以先从素材总览或智能搜索探索，再添加到自己的分组。" }, event.currentTarget)}><MaterialLibraryIcon kind="people" />{t("人物分组")}</button>
                  <button type="button" className="text-button organize-trigger" onClick={() => dispatch({ type: "navigate", page: "library", tab: "groups" })}><MaterialLibraryIcon kind="organization" />{t("智能分类")}</button>
                  <button type="button" className="text-button" onClick={() => { setRoaming(1); dispatch({ type: "select", ref: null }); }}><Compass />{t("灵感漫游")}</button>
                </>}
                {isGroups && <button type="button" className="button new-group-link" onClick={event => control("create", event.currentTarget)}><Plus />{t("新建分类")}</button>}
                <button type="button" className="button primary import-trigger" onClick={event => control("import", event.currentTarget)}><Plus />{t("添加素材")}</button>
              </div>
            </div>}
            {timeline && <div className="library-summary">
              <nav aria-label={t("当前素材目录")}><button type="button" onClick={() => dispatch({ type: "library-filter", value: { folder: "" } })}>{t("全部素材")}</button>
                {state.library.folder && <><ChevronRight /><span>{t(folders.find(folder => folder.id === state.library.folder)?.name)}</span></>}
                {group && <><ChevronRight /><span>{groupLabel(group, t)}</span></>}
              </nav>
              <span role="status">{t(hasFilters ? "当前筛选 {count} 项" : "共 {count} 项", { count: galleryItems.length })}</span>
              {hasFilters && <button type="button" className="clear-filter" onClick={clearLibraryFilters}>{t("清除筛选")}</button>}
            </div>}
            {state.page === "library" && Boolean(roaming) && <div className="roaming-toolbar">
              <Compass /><strong>{t("灵感漫游")}</strong><span>{t(folders.find(folder => folder.id === state.library.folder)?.name ?? "全部素材源")}</span>
              <button type="button" className="button" onClick={() => { setRoaming(value => value + 1); dispatch({ type: "select", ref: null }); }}><RefreshCw />{t("换一组")}</button>
              <button type="button" className="text-button" onClick={() => { setRoaming(0); dispatch({ type: "select", ref: null }); }}>{t("退出漫游")}</button>
            </div>}
            {isGroups && <header className="group-header"><div><span className="eyebrow">{t("智能分类")}</span><h1>{group ? groupLabel(group, t) : t("全部分类")}</h1>
              {group && <p>{t("手动分组")} · {t("共 {count} 项", { count: galleryItems.length })}</p>}</div>
              {group && <div className="group-header-actions"><button type="button" className="button" onClick={() => { setEditing(value => !value); dispatch({ type: "select", ref: null }); }} aria-pressed={editing}>{editing ? <Check /> : <SlidersHorizontal />}{t(editing ? "完成编辑" : "编辑")}</button></div>}
            </header>}
            {state.page === "search" && <>
              {explored && <div className="search-intro"><span className="eyebrow">{t("从记得的画面，找到想用的素材")}</span><h1>{t("你的灵感，")}<span>{t("都有迹可循。")}</span></h1></div>}
              <form className={`search-command${explored ? " centered" : ""}`} onSubmit={event => { event.preventDefault(); runSearch(draft); }}>
                <div className="search-command-input"><span className="search-library-label"><FolderClosed />{t("示例素材库")}</span><Search /><input ref={searchInput} aria-describedby="search-demo-notice" aria-label={t("描述你想找的画面")} placeholder={t("描述你想找的画面，例如：海边日落")} value={draft} maxLength={160} onChange={event => setDraft(event.target.value)} />{(draft || state.similarId) && <button type="button" className="icon-button" aria-label={t("清空搜索")} onClick={clearSearch}><X /></button>}<button type="button" className="image-search-button" onClick={event => control({ kind: "image-search", title: "从一张图片开始", text: "点击下方任意示例图片，或在图片详情中选择“查找相似”，即可体验示例图片搜索。在线演示不读取或上传你的图片。" }, event.currentTarget)}><Image />{t("以图搜图")}</button></div>
                <button type="submit" className="button primary search-submit"><Search />{t("搜索")}</button>
              </form>
              {!emptySearch && <p id="search-demo-notice" className="search-demo-notice"><Info aria-hidden="true" />{aiNotice}</p>}
              {explored ? <div className="search-discovery"><div className="query-suggestions">{sampleQueries.map(query => <button type="button" key={query} onClick={() => runSearch(t(query))}>{t(query)}<ArrowRight /></button>)}</div><div className="discovery-heading"><span>{t("从一张图片开始")}</span><small>{t("点击图片，查找相似素材")}</small></div><div className="discovery-photos">{["mountain", "traveler", "city", "dog", "coffee"].map((id, i) => {
                const asset = assets.find(item => item.id === id); return asset ? <button type="button" key={id} className={`discovery-photo discovery-photo-${i}`} onClick={() => runSearch("", id)} aria-label={t("查找相似：{name}", { name: t(asset.name) })}><Photo name={asset.photo} alt={asset.description} /><span><Image />{t("查找相似")}<ArrowRight /></span></button> : null;
              })}</div><div className="discovery-footer"><span><Image />{t("图片")}</span><span><Film />{t("视频分镜")}</span><span><AudioLines />{t("语音内容示例")}</span></div></div> : <div className="search-filterbar"><div className="type-pills">{types.map(type => <button type="button" key={type.kind} aria-pressed={state.search.kind === type.kind} className={state.search.kind === type.kind ? "selected" : ""} onClick={() => dispatch({ type: "search-filter", value: { kind: type.kind } })}><MaterialLibraryIcon kind={type.kind} />{t(type.label)}</button>)}</div>
                <span className="result-count" role="status">{searching ? t("正在检索示例素材…") : !emptySearch && t("{count} 条示例结果", { count: results.length })}</span>
                <button type="button" className="button advanced-button" onClick={event => control("advanced", event.currentTarget)}><SlidersHorizontal />{t("高级检索")}{(state.search.folder || state.search.orientation !== "all") && <i />}</button></div>}
              {!explored && (state.similarId || state.search.folder || state.search.orientation !== "all") && <div className="active-filters">{state.similarId && <button type="button" onClick={clearSearch}><Image />{t("相似：")}{t(items.find(asset => asset.id === state.similarId)?.name)}<X /></button>}{state.search.folder && <button type="button" onClick={() => dispatch({ type: "search-filter", value: { folder: "" } })}>{t(folders.find(folder => folder.id === state.search.folder)?.name)}<X /></button>}{state.search.orientation !== "all" && <button type="button" onClick={() => dispatch({ type: "search-filter", value: { orientation: "all" } })}>{t(state.search.orientation === "portrait" ? "竖屏" : "横屏")}<X /></button>}</div>}
            </>}

            {isGroups && !group ? <div className="gallery-scroll"><div className="group-list">{state.groups.map(item => <button type="button" key={item.id} className="folder-row"
              onClick={() => dispatch({ type: "select-group", id: item.id })}><MaterialLibraryIcon kind="organization" /><span>{groupLabel(item, t)}</span><small>{item.members.length}</small><ChevronRight /></button>)}</div></div>
            : !explored && <div className="gallery-scroll" ref={galleryScroll} tabIndex={-1} aria-label={t(isGroups ? "分组成员" : "素材结果")} aria-busy={searching && state.page === "search"}>
              {searching && state.page === "search" ? <div className="media-grid skeleton-grid" aria-label={t("正在加载示例结果")}>{Array.from({ length: 8 }, (_, i) => <div className="skeleton-card" key={i}><div /><span /><small /></div>)}</div> : galleryItems.length ? <>
                {timeline ? dates.map(([date, refs]) => <section key={date} className="library-day">
                  <h2 className="date-heading"><time dateTime={date}>{dayFormat.format(new Date(date + "T00:00:00Z"))}</time></h2>
                  <div className="media-grid">{refs.map(renderCard)}</div>
                </section>) : <div className="media-grid" key={state.page === "search" ? `search-${searchVersion}` : "library"}>{galleryItems.map(renderCard)}</div>}
                <p className="gallery-end">{t(state.page === "search" ? "已展示全部示例结果 · 搜索仅匹配内置素材" : "已展示全部示例素材")}</p>
              </> : emptySearch ? <div className="empty-state search-empty">
                <span className="empty-symbol" aria-hidden="true"><Info /></span>
                <p id="search-demo-notice" role="status">{t("演示版仅供交互体验。不提供 AI 功能，AI功能由桌面版提供，欢迎下载桌面版试用")}</p>
                <div className="search-empty-actions">
                  <a className="button primary" href="../index.html#download" target="_top"><ArrowDownToLine />{t("下载桌面版")}</a>
                  <button type="button" className="button" onClick={() => {
                    dispatch({ type: "search-filter", value: { kind: "all", folder: "", orientation: "all" } });
                    runSearch(t("海边日落"));
                  }}>{t("试试“海边日落”")}</button>
                </div>
              </div> : <Empty title={t(isGroups && !group?.members.length ? "把第一份灵感放进来" : "没有找到匹配的素材")}
                  text={t(isGroups && !group?.members.length ? "从素材库或搜索结果中，将图片、视频或分镜添加到这个分组。" : "清除筛选后可以继续浏览素材。")}>
                <button type="button" className="button primary" onClick={() => {
                  if (isGroups && group?.members.length) dispatch({ type: "library-filter", value: { kind: "all", folder: "" } });
                  else if (isGroups) browseLibrary();
                  else clearLibraryFilters();
                }}>{t(isGroups && !group?.members.length ? "浏览素材库" : "清除筛选")}</button>
              </Empty>}
            </div>}
          </main>

          {state.selected && selectedAsset && !compactInspector && <aside className="inspector" aria-label={t("素材详情")}><Inspector reference={state.selected} asset={selectedAsset} onClose={closeInspector} closeRef={inspectorClose} onPreview={() => { if (state.selected) showPreview(state.selected); }} onAdd={() => { if (state.selected) addToGroup(state.selected); }} onSimilar={() => { runSearch("", selectedAsset.id); }} onShot={ref => showPreview(ref)} /></aside>}
        </div>
        <footer className="desktop-statusbar"><span className="status-ready"><i />{t("示例素材已就绪")}</span><span className="status-hint">{t(state.page === "search" ? "描述画面，发现相关素材" : isGroups ? "分组只整理关系，不改变素材" : "点击素材查看详情，在更多操作中添加到分组")}</span><div><span>{items.length}{t(" 项素材")}</span><span>{state.groups.length}{t(" 个分组")}</span><button type="button" onClick={event => control({ kind: "about", title: "关于在线体验", text: "这是按素刀当前开发界面制作的交互示例。所有文件名、索引、描述和搜索结果均为示例数据；视频以分镜静帧模拟动态播放，音频仅展示元信息。完整功能以下载的桌面版本为准。" }, event.currentTarget)}><Info />{t("演示说明")}</button></div></footer>
      </section>
      {notice && <div className="toast" role="status"><Check />{t(notice)}<button type="button" aria-label={t("关闭提示")} onClick={() => setNotice("")}><X /></button></div>}
    </div>

    {!desktop && <main className="demo-fallback"><a className="fallback-brand" href="../index.html">{t("素刀 ")}<span className="brand-english">ClipKnife</span></a><span className="eyebrow">{t("交互体验 · 示例数据")}</span><h1>{t("先试着，找回一帧灵感。")}</h1><p>{t("浏览素材、搜索画面、查看分镜，再把喜欢的素材放进分组。")}</p><div className="fallback-visual"><img src={demoPreviewUrl()} width="1440" height="900" alt={t("素刀素材库交互演示预览")} /></div><p>{t("请在电脑上打开此页，体验完整操作。")}</p><p className="fallback-note">{aiNotice}</p><a className="fallback-download" href="../index.html#download">{t("下载 Windows 版 ↗")}</a></main>}

    <Modal open={desktop && compactInspector && Boolean(state.selected)} title={t("素材详情")} description={state.page === "search" ? aiNotice : t("查看示例素材信息与静帧")} onClose={closeInspector} returnFocus={selectionTrigger} className="compact-inspector-dialog">
      {state.selected && selectedAsset && <Inspector reference={state.selected} asset={selectedAsset} onPreview={() => { if (state.selected) showPreview(state.selected); }} onAdd={() => { if (state.selected) addToGroup(state.selected); }} onSimilar={() => runSearch("", selectedAsset.id)} onShot={ref => showPreview(ref)} />}
    </Modal>
    <Preview searchNotice={state.page === "search" ? aiNotice : undefined} reference={preview} onClose={() => setPreview(null)} suspended={Boolean(groupTarget)} onAdd={ref => addToGroup(ref)} onSimilar={id => { setPreview(null); dispatch({ type: "select", ref: null }); runSearch("", id); }} returnFocus={previewTrigger} />
    <Modal open={Boolean(groupTarget)} title={t("添加到分组")} description={t("选择分组立即添加，重复添加不会产生重复成员。")} onClose={() => setGroupTarget(null)} returnFocus={groupTrigger}>
      {groupTarget && <GroupPicker groups={state.groups} reference={groupTarget} create={createGroup} onAdd={id => {
        const existing = state.groups.find(group => group.id === id)?.members.some(member => refKey(member) === refKey(groupTarget));
        dispatch({ type: "add-member", id, ref: groupTarget }); setNotice(existing ? "这项素材已在分组中" : "已添加到分组，可在“智能分类”中查看");
      }} />}
    </Modal>
    <Modal open={dialog !== null} title={t(dialog === "import" ? "添加示例素材" : dialog === "reset" ? "重新开始体验？" : dialog === "stats" ? "素材库统计" : dialog === "advanced" ? "高级检索" : dialog === "create" ? "新建分类" : typeof dialog === "object" ? dialog?.title ?? "" : "")}
      description={t(dialog === "import" ? "加入一组准备好的示例照片，无需选择本机文件。" : dialog === "reset" ? "恢复初始素材、搜索条件和分组，仅重置本次演示。" : dialog === "stats" ? "根据当前示例素材计算，不代表你的设备或素材库。" : dialog === "advanced" ? "条件立即应用于当前示例结果。" : dialog === "create" ? "演示支持手动分组。为新分组命名即可创建。" : typeof dialog === "object" && dialog?.kind ? aiNotice : "完整功能可在桌面版中体验。")} onClose={() => setDialog(null)} returnFocus={dialogTrigger} className={dialog === "advanced" ? "advanced-dialog" : ""}>
      {dialog === "import" && <><div className="import-samples">{importAssets.map(asset => <div key={asset.id}><Photo name={asset.photo} alt={asset.description} /><span>{t(asset.name)}</span></div>)}</div><div className="dialog-actions"><button type="button" className="button" onClick={() => setDialog(null)}>{t("取消")}</button><button type="button" className="button primary" disabled={state.imported} onClick={() => { setRoaming(0); dispatch({ type: "import" }); setDialog(null); setNotice("已加入 3 项示例素材"); }}>{t(state.imported ? "已加入示例素材" : "添加 3 项示例素材")}</button></div></>}
      {dialog === "reset" && <div className="dialog-actions"><button type="button" className="button" onClick={() => setDialog(null)}>{t("继续体验")}</button><button type="button" className="button primary" onClick={reset}>{t("重置演示")}</button></div>}
      {dialog === "stats" && <div className="stats-grid">{types.map(type => <div key={type.kind}><MaterialLibraryIcon kind={type.kind} /><span>{t(type.label === "全部" ? "全部素材" : type.label)}</span><strong>{countByKind(type.kind)}</strong></div>)}</div>}
      {dialog === "advanced" && <><div className="advanced-fields"><label>{t("素材来源")}<Choice label={t("素材来源")} value={state.search.folder} onChange={folder => dispatch({ type: "search-filter", value: { folder } })} options={[{ value: "", label: "全部来源" }, ...folders.filter(folder => !folder.parent && (folder.id !== "imported" || state.imported)).map(folder => ({ value: folder.id, label: folder.name }))]} /></label><label>{t("画面方向")}<Choice label={t("画面方向")} value={state.search.orientation} onChange={orientation => { if (orientation === "all" || orientation === "landscape" || orientation === "portrait") dispatch({ type: "search-filter", value: { orientation } }); }} options={[{ value: "all", label: "不限方向" }, { value: "landscape", label: "横屏" }, { value: "portrait", label: "竖屏" }]} /></label></div><p className="inline-note"><Info />{aiNotice}</p><div className="dialog-actions"><button type="button" className="button" onClick={() => dispatch({ type: "search-filter", value: { folder: "", orientation: "all", kind: "all" } })}>{t("清除条件")}</button><button type="button" className="button primary" onClick={() => setDialog(null)}>{t("完成")}</button></div></>}
      {dialog === "create" && <GroupForm limit={state.groups.length >= 20} onCreate={name => { const id = createGroup(name); if (id) { dispatch({ type: "navigate", page: "library", tab: "groups" }); dispatch({ type: "library-filter", value: { kind: "all", folder: "" } }); dispatch({ type: "select-group", id }); setDialog(null); setNotice("分组已创建"); } }} />}
      {typeof dialog === "object" && dialog && <><p className="info-description">{t(dialog.text)}</p>{dialog.kind === "image-search" && <div className="sample-picker">{assets.filter(asset => ["mountain", "traveler", "coffee", "dog"].includes(asset.id)).map(asset => <button type="button" key={asset.id} onClick={() => { setDialog(null); runSearch("", asset.id); }}><Photo name={asset.photo} alt={asset.name} /><span>{t(asset.name)}</span></button>)}</div>}<div className="dialog-actions"><button type="button" className="button" onClick={() => setDialog(null)}>{t("继续体验")}</button><a className="button primary" href="../index.html#download" target={embed ? "_top" : undefined}>{t("下载桌面版")}<ArrowRight /></a></div></>}
    </Modal>
  </>;
}

function MediaCard({ item, reference, selected, result, overview, index, onSelect, onPreview, onAdd, onRemove }: {
  item: DemoAsset; reference: MediaRef; selected: boolean; result?: SearchResult; overview: boolean; index: number;
  onSelect: (trigger: HTMLElement) => void; onPreview: (trigger: HTMLElement) => void; onAdd: (trigger: HTMLElement) => void; onRemove?: () => void;
}) {
  const t = useTranslation();
  const shot = shotFor(reference);
  const menuTrigger = useRef<HTMLElement>(null);
  function menuAction(action: (trigger: HTMLElement) => void) {
    const trigger = menuTrigger.current;
    if (!trigger) return;
    trigger.closest("details")?.removeAttribute("open");
    trigger.focus({ preventScroll: true });
    action(trigger);
  }
  return <article className={`media-card${selected ? " is-selected" : ""}`} data-asset={item.id} data-ref={refKey(reference)} style={{ animationDelay: `${Math.min(index, 8) * 22}ms`, "--media-ratio": item.width && item.height ? item.width / item.height : 16 / 9 } as CSSProperties}>
    <div className={`media-visual${item.height > item.width ? " portrait" : ""}${item.kind === "audio" ? " audio-visual" : ""}`}>
      {item.kind === "audio" ? <AudioArt /> : <Photo key={`${item.id}-${shot?.id ?? ""}`} name={shot?.photo ?? item.photo} alt={shot?.description ?? item.description} eager={index < 8} />}
      <button type="button" className="tile-hit" onClick={event => onSelect(event.currentTarget)} aria-label={t("查看详情：{name}", { name: t(item.name) })} aria-pressed={selected} />
      {item.kind !== "image" && <span className="duration-badge">{item.kind === "audio" ? <AudioLines /> : <Play fill="currentColor" />}{shot ? `${timeLabel(shot.start)}–${timeLabel(shot.end)}` : timeLabel(item.duration)}</span>}
      <button type="button" className="preview-button" aria-label={t("预览：{name}", { name: t(item.name) })} onClick={event => onPreview(event.currentTarget)}>{item.kind === "video" ? <Play /> : <Expand />}{t(item.kind === "video" ? "播放演示" : "预览")}</button>
      {selected && <span className="selection-check"><Check /></span>}
    </div>
    <div className="media-caption"><button type="button" className="file-title" title={t(item.name)} onClick={event => onSelect(event.currentTarget)}>{t(item.name)}</button>
      {overview ? <details className="card-menu" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
        onKeyDown={event => { if (event.key === "Escape" && event.currentTarget.open) { event.preventDefault(); event.stopPropagation(); event.currentTarget.open = false; menuTrigger.current?.focus(); } }}>
        <summary ref={menuTrigger} className="card-action" aria-label={t("更多操作：{name}", { name: t(item.name) })}><EllipsisVertical /></summary>
        <div className="card-menu-actions">
          <button type="button" onClick={() => menuAction(onSelect)}><Info />{t("素材详情")}</button>
          <button type="button" onClick={() => menuAction(onPreview)}><Expand />{t("预览")}</button>
          <button type="button" onClick={() => menuAction(onAdd)}><FolderPlus />{t("添加到分组")}</button>
        </div>
      </details> : onRemove ? <button type="button" className="card-action remove-member" aria-label={t("从分组移出：{name}", { name: t(item.name) })} onClick={onRemove}><Trash2 /></button> : <button type="button" className="card-action" aria-label={t("添加到分组：{name}", { name: t(item.name) })} onClick={event => onAdd(event.currentTarget)}><FolderPlus /></button>}</div>
    <div className="media-meta">{shot ? t("分镜 {index} · {start} – {end}", { index: item.shots.indexOf(shot) + 1, start: timeLabel(shot.start), end: timeLabel(shot.end) }) : item.kind === "audio" ? t("{size} · 音频示例", { size: item.size }) : `${item.width} × ${item.height} · ${item.size}`}</div>
    {result && <div className="match-evidence"><span>{t(result.reason)}</span><p title={t(result.evidence)}>{t(result.evidence)}</p></div>}
  </article>;
}
function AudioArt() { return <div className="audio-art"><span><Music2 /></span><svg viewBox="0 0 160 46" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => { const height = 8 + (i * 17 % 29); return <rect key={i} x={i * 4} y={(46 - height) / 2} width="2" height={height} rx="1" />; })}</svg></div>; }

function Inspector({ reference, asset, onClose, closeRef, onPreview, onAdd, onSimilar, onShot }: {
  reference: MediaRef; asset: DemoAsset; onClose?: () => void; closeRef?: RefObject<HTMLButtonElement | null>;
  onPreview: () => void; onAdd: () => void; onSimilar: () => void; onShot: (ref: MediaRef) => void;
}) {
  const t = useTranslation();
  const shot = shotFor(reference);
  return <><div className="inspector-title"><span>{t("素材详情")}</span>{onClose && <button ref={closeRef} type="button" className="icon-button" aria-label={t("关闭素材详情")} onClick={onClose}><X /></button>}</div><div className="inspector-scroll">
    <div className="inspector-preview">{asset.kind === "audio" ? <AudioArt /> : <Photo key={asset.id} name={shot?.photo ?? asset.photo} alt={asset.description} full retry />}<button type="button" onClick={onPreview} className="button preview-inspector">{asset.kind === "video" ? <Play /> : <Expand />}{t(asset.kind === "video" ? "播放视频演示" : asset.kind === "audio" ? "查看音频信息" : "放大预览")}</button></div>
    <div className="inspector-name"><h2>{t(asset.name)}</h2><span className="indexed"><Check />{t("示例已索引")}</span></div>
    <dl className="file-information"><div><dt>{t("类型")}</dt><dd>{t(kindLabel(asset.kind))}</dd></div>{asset.kind !== "audio" && <div><dt>{t("分辨率")}</dt><dd>{asset.width} × {asset.height}</dd></div>}<div><dt>{t("大小")}</dt><dd>{asset.size}</dd></div>{asset.duration > 0 && <div><dt>{t("时长")}</dt><dd>{timeLabel(asset.duration)}</dd></div>}<div><dt>{t("所在目录")}</dt><dd>{t(folders.find(folder => folder.id === asset.folder)?.name)}</dd></div></dl>
    <section className="inspector-section"><h3><Tag />{t("自定义标签")}</h3><div className="tags">{asset.tags.map(tag => <span key={tag}>{t(tag)}</span>)}</div></section>
    <section className="inspector-section"><h3><Sparkles />{t(asset.kind === "audio" ? "内容说明" : "画面描述")}<small>{t("示例")}</small></h3><p>{t(shot?.description ?? asset.description)}</p></section>
    {asset.shots.length > 0 && <section className="inspector-section"><h3><Film />{t("视频分镜")}<small>{asset.shots.length}{t(" 个 · 静帧")}</small></h3><div className="inspector-shots">{asset.shots.map((item, i) => <button type="button" key={item.id} className="inspector-shot" onClick={() => onShot({ assetId: asset.id, shotId: item.id })}><Photo name={item.photo} alt={t("分镜 {index}：{description}", { index: i + 1, description: t(item.description) })} /><span><strong>{t("分镜 ")}{String(i + 1).padStart(2, "0")}</strong><small>{timeLabel(item.start)} – {timeLabel(item.end)}</small></span><ChevronRight /></button>)}</div></section>}
    {asset.kind === "audio" && <p className="inline-note"><Info />{t("在线演示仅展示音频信息，不播放音频。")}</p>}
  </div><footer className="inspector-actions"><button type="button" className="button primary" onClick={onAdd}><FolderPlus />{t("添加到分组")}</button>{asset.kind !== "audio" && <button type="button" className="button" onClick={onSimilar}><Search />{t("查找相似")}</button>}</footer></>;
}

function Preview({ reference, suspended, onClose, onAdd, onSimilar, returnFocus, searchNotice }: {
  reference: MediaRef | null; suspended: boolean; onClose: () => void; onAdd: (ref: MediaRef) => void;
  onSimilar: (id: string) => void; returnFocus: RefObject<HTMLElement | null>; searchNotice?: string;
}) {
  const t = useTranslation();
  const asset = reference ? assetFor(reference) : undefined;
  const [zoom, setZoom] = useState(false);
  useEffect(() => setZoom(false), [reference?.assetId]);
  return <Modal open={Boolean(asset)} title={asset?.name ?? "素材预览"} description={searchNotice ?? t(asset?.kind === "video"
    ? "动态演示 · 播放、拖动进度或选择分镜" : asset?.kind === "audio" ? "音频元信息示例，不播放音频" : "示例图片预览")}
    onClose={onClose} returnFocus={returnFocus} className={`preview-dialog${asset?.kind === "audio" ? " audio-dialog" : ""}`}>
    {asset && reference && (asset.kind === "video" ? <VideoPreview key={`${asset.id}:${reference.shotId ?? ""}`} asset={asset}
      initialShotId={reference.shotId} suspended={suspended} onAdd={onAdd} onSimilar={onSimilar} /> : <>
      <div className="preview-workspace"><div className="preview-main">
        <div className={`preview-stage${zoom ? " zoomed" : ""}`}>{asset.kind === "audio" ? <AudioArt /> : <Photo key={asset.id} name={asset.photo} alt={asset.description} full eager retry />}</div>
        <div className="preview-controls">{asset.kind === "image" ? <><span>{asset.width} × {asset.height} · {asset.size}</span>
          <button type="button" className="text-button" aria-pressed={zoom} onClick={() => setZoom(value => !value)}><Maximize2 />{t(zoom ? "适应窗口" : "放大查看")}</button></>
          : <span>{timeLabel(asset.duration)} · {asset.size}{t(" · 音频示例")}</span>}</div>
        <div className="preview-description"><span>{t(asset.kind === "audio" ? "内容说明" : "画面描述")}</span><p>{t(asset.description)}</p></div>
      </div></div>
      <footer className="preview-footer"><span><Info />{t("示例素材，不读取本机文件")}</span><div>
        {asset.kind !== "audio" && <button type="button" className="button" onClick={() => onSimilar(asset.id)}><Search />{t("查找相似")}</button>}
        <button type="button" className="button primary" onClick={() => onAdd(reference)}><FolderPlus />{t("添加到分组")}</button>
      </div></footer>
    </>)}
  </Modal>;
}
function GroupPicker({ groups, reference, create, onAdd }: { groups: DemoGroup[]; reference: MediaRef; create: (name: string) => string | null; onAdd: (id: string) => void }) {
  const t = useTranslation();
  const [creating, setCreating] = useState(false);
  useEffect(() => setCreating(false), [reference]);
  return <><div className="group-picker">{groups.map(group => { const exists = group.members.some(member => refKey(member) === refKey(reference)); return <button type="button" key={group.id} onClick={() => onAdd(group.id)} aria-label={t("{action}：{name}", { action: t(exists ? "已在分组" : "添加到"), name: groupLabel(group, t) })}><MaterialLibraryIcon kind="folder" /><span><strong>{groupLabel(group, t)}</strong><small>{group.members.length}{t(" 项素材")}</small></span>{exists ? <span className="group-added"><Check />{t("已添加")}</span> : <Plus />}</button>; })}</div>{creating ? <GroupForm limit={groups.length >= 20} onCreate={name => { const id = create(name); if (id) { onAdd(id); setCreating(false); } }} /> : <button type="button" className="button new-group-picker" onClick={() => setCreating(true)}><Plus />{t("新建分组并添加")}</button>}</>;
}
function GroupForm({ onCreate, limit }: { onCreate: (name: string) => void; limit: boolean }) {
  const t = useTranslation();
  const [name, setName] = useState("");
  return <form className="group-form" onSubmit={event => { event.preventDefault(); if (name.trim() && !limit) onCreate(name.trim()); }}><label>{t("分组名称")}<input autoFocus value={name} maxLength={60} placeholder={t("例如：下一支旅行短片")} onChange={event => setName(event.target.value)} /></label>{limit && <p role="status" className="inline-note">{t("演示最多创建 20 个分组，可以重置后重新体验。")}</p>}<button type="submit" className="button primary" disabled={!name.trim() || limit}><Plus />{t("创建分组")}</button></form>;
}
