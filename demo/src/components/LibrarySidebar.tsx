import { useId, useState, type Dispatch, type RefObject } from "react";
import { ChevronRight, FolderOpen, PanelLeftClose, Plus, Search, X } from "lucide-react";
import { folders, mediaTypes } from "../data";
import { groupLabel, translate, useTranslation } from "../i18n";
import { inFolder, type Action } from "../model";
import type { DemoAsset, DemoState, MediaFilter } from "../types";
import { MaterialLibraryIcon } from "./MaterialLibraryIcon";

interface Props {
  state: DemoState;
  items: DemoAsset[];
  kind: MediaFilter;
  roaming: boolean;
  dispatch: Dispatch<Action>;
  onToggle: () => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
  onCreate: (trigger: HTMLElement) => void;
}

export function LibrarySidebar({ state, items, kind, roaming, dispatch, onToggle, toggleRef, onCreate }: Props) {
  const t = useTranslation();
  const foldersId = useId();
  const groupsId = useId();
  const [query, setQuery] = useState("");
  const [foldersOpen, setFoldersOpen] = useState(true);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [expanded, setExpanded] = useState(new Set(["travel"]));
  const availableFolders = folders.filter(folder => folder.id !== "imported" || state.imported);
  const term = query.trim().toLowerCase();
  const visibleFolders = availableFolders.filter(folder => term
    ? `${folder.name} ${translate(folder.name, "en")}`.toLowerCase().includes(term)
    : !folder.parent || expanded.has(folder.parent));
  const selectFolder = (folder: string) => dispatch({ type: "library-filter", value: { folder } });
  function toggleBranch(id: string) {
    setExpanded(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  return <aside className="material-sidebar" aria-label={t("筛选与目录")} hidden={!state.sidebarOpen}>
    <section className="type-section" aria-label={t("素材类型")}>
      <div className="sidebar-section-title"><h2>{t("素材类型")}</h2>
        <button type="button" className="icon-button" ref={toggleRef} aria-label={t("收起筛选与目录")} aria-expanded="true" onClick={onToggle}><PanelLeftClose /></button>
      </div>
      <div className="type-grid">{mediaTypes.map(type => <button type="button" key={type.kind}
        disabled={roaming && type.kind === "audio"} aria-pressed={kind === type.kind} className={kind === type.kind ? "selected" : ""}
        onClick={() => dispatch({ type: "library-filter", value: { kind: type.kind } })}>
        <MaterialLibraryIcon kind={type.kind} /><span>{t(type.label)}</span>
      </button>)}</div>
    </section>
    <section className="folder-section">
      <h2 className="sidebar-disclosure"><button type="button" aria-expanded={foldersOpen} aria-controls={foldersId} onClick={() => setFoldersOpen(!foldersOpen)}>
        <span>{t("文件夹")}</span><ChevronRight />
      </button></h2>
      <div id={foldersId} hidden={!foldersOpen}>
        <div className="search-field folder-query"><Search /><input type="search" aria-label={t("查找文件夹")} placeholder={t("查找文件夹")}
          value={query} maxLength={60} onChange={event => setQuery(event.target.value)} />
          {query && <button type="button" className="icon-button" aria-label={t("清除目录查询")} onClick={() => setQuery("")}><X /></button>}
        </div>
        <button type="button" className="folder-row all-folders" aria-pressed={!state.library.folder} onClick={() => selectFolder("")}>
          <FolderOpen /><span>{t("全部素材")}</span><small>{items.length}</small>
        </button>
        <div className="folder-tree" aria-label={t("示例文件夹")}>{visibleFolders.map(folder => {
          const branch = !term && availableFolders.some(item => item.parent === folder.id);
          return <div key={folder.id} className={`tree-row${state.library.folder === folder.id ? " selected" : ""}`} style={{ paddingLeft: folder.parent && !term ? 16 : 0 }}>
            {branch ? <button type="button" className="tree-toggle" aria-label={t("{action}{name}", { action: t(expanded.has(folder.id) ? "收起" : "展开"), name: t(folder.name) })}
              aria-expanded={expanded.has(folder.id)} onClick={() => toggleBranch(folder.id)}><ChevronRight className={expanded.has(folder.id) ? "expanded" : ""} /></button> : <span className="tree-spacer" />}
            <button type="button" className="folder-row" aria-pressed={state.library.folder === folder.id}
              onClick={() => { selectFolder(folder.id); if (branch) toggleBranch(folder.id); }}><MaterialLibraryIcon kind="folder" />
              <span title={t(folder.name)}>{t(folder.name)}</span><small>{items.filter(asset => inFolder(asset, folder.id)).length}</small>
            </button>
          </div>;
        })}{!visibleFolders.length && <p className="folder-empty">{t("没有匹配的文件夹")}</p>}</div>
      </div>
    </section>
    <section className="classification-section">
      <div className="classification-heading">
        <h2 className="sidebar-disclosure"><button type="button" aria-expanded={groupsOpen} aria-controls={groupsId} onClick={() => setGroupsOpen(!groupsOpen)}>
          <span>{t("我的分类")}</span><small>{state.groups.length}</small><ChevronRight />
        </button></h2>
        <button type="button" className="icon-button" aria-label={t("新建分类")} onClick={event => onCreate(event.currentTarget)}><Plus /></button>
      </div>
      <div id={groupsId} className="classification-list" hidden={!groupsOpen}>
        <button type="button" className="folder-row" aria-pressed={!state.groupId} onClick={() => dispatch({ type: "select-group", id: "" })}><FolderOpen /><span>{t("全部分类")}</span></button>
        {state.groups.map(group => <button type="button" key={group.id} className="folder-row" aria-pressed={state.groupId === group.id}
          onClick={() => dispatch({ type: "select-group", id: group.id })}><MaterialLibraryIcon kind="organization" />
          <span title={groupLabel(group, t)}>{groupLabel(group, t)}</span><small>{group.members.length}</small>
        </button>)}
      </div>
    </section>
  </aside>;
}
