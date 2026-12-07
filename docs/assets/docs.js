(function () {
  'use strict';

  const headingCounts = new Map();
  const imageDimensions = typeof module !== 'undefined' && module.exports && typeof require === 'function'
    ? require('./image-dimensions.json') : {};
  const documentLanguage = () => typeof document !== 'undefined' && /^en(?:-|$)/i.test(document.documentElement?.lang || '') ? 'en' : 'zh-CN';
  const messages = {
    table: ['内容表格，可横向滚动', 'Content table; scroll horizontally'],
    image: ['文档图片', 'Documentation image'],
    emptyToc: ['暂无目录', 'No sections available'],
    imageError: ['图片暂时无法加载，请刷新页面或稍后重试。', 'This image could not be loaded. Refresh the page or try again later.'],
    loadError: ['文档加载失败：', 'Unable to load document: '],
    source: ['打开 Markdown 源文件', 'Open the Markdown source'],
  };
  const message = (key, language = documentLanguage()) => messages[key][language === 'en' ? 1 : 0];
  // Preserve shared links when user-facing section titles change.
  const legacyAnchors = {
    '素刀-需要联网吗': 'clipknife-需要联网吗',
    '素刀免费吗是买断还是订阅': '素刀如何收费需要手动获取激活码吗',
    'is-clipknife-free-is-it-a-one-time-purchase-or-a-subscription': 'how-much-does-clipknife-cost-do-i-need-to-obtain-an-activation-code-manually',
    '一次性导入与单个素材移除': '一次性导入与单个素材移除（v2.6.0）',
    '从素材库移除会删除原文件吗还能在软件中删除原始素材吗': '从素材库移除与永久删除原文件有什么区别',
    '素刀使用手册': 'clipknife-使用手册',
    '分组': '分组（原项目管理）',
    '简化初始化': '简化初始化（v2.6.0）',
    '高级初始化': '高级初始化与旧版流程',
    '10.-分组管理': '10.-分组管理与旧项目迁移',
    '11.-工具箱': '13.-工具箱',
    '12.-任务中心': '14.-任务中心',
    '13.-系统设置': '15.-系统设置',
    '14.-诊断与修复': '16.-诊断与修复',
    '15.-更新通知和关于': '17.-更新通知和关于',
    '16.-隐私与本地文件边界': '18.-隐私与本地文件边界',
    '17.-已知限制': '19.-已知限制',
    '18.-建议的日常使用方式': '20.-建议的日常使用方式',
    '离线永久许可需要定期联网或续期吗': '离线永久许可需要定期联网或续期吗（待发布）',
    '初始化必须先选文件夹吗': '新版初始化必须先选文件夹吗',
    '初始化安装失败需要重新选择素材吗': '新版初始化安装失败需要重新选择素材吗',
    '素刀连接pr-插件如何安装双击-ccx-没有反应怎么办': '可以用-vbs-加载-pr-插件吗',
    '怎样创建和使用分组': 'v2.6.0-把项目改为分组后旧数据怎么办',
    '如何更新素刀': '检查更新有什么作用',
    '为什么更新下载完成后还需要安装和重启': '为什么手动更新下载完成后还需要安装和重启',
    '试用时使用哪些设备信息': '自动试用的设备去重',
    '联系与相关帮助': '当前版本与资料依据',
    '继续了解': '资料与下一步',
    '官方渠道与作者': '资料如何维护',
    '本版本发布时的价格说明': '价格说明',
    '官网与使用帮助': '新增',
    '使用提示': '已知限制',
    '使用体验改进': '本体更新',
    '下载与升级': '组件版本'
  };

  function escapeHtml(value) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugify(text) {
    const base = text
      .trim()
      .toLowerCase()
      .replace(/[`*_~()[\]{}:：，。、“”‘’!?！？]/g, '')
      .replace(/\s+/g, '-');
    const slug = base || 'section';
    const count = (headingCounts.get(slug) || 0) + 1;
    headingCounts.set(slug, count);
    return count === 1 ? slug : `${slug}-${count}`;
  }

  function safeUrl(value) {
    const url = value.trim();
    if (!url || /[\u0000-\u0020\u007f]/.test(url) || url.startsWith('//') || url.includes('\\')) return '';
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
    return scheme && !/^(https?|mailto)$/i.test(scheme[1]) ? '' : url;
  }

  function renderInline(text) {
    return escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
        const safeHref = safeUrl(href).replace(/"/g, '&quot;');
        if (!safeHref) return label;
        return `<a href="${safeHref}">${label}</a>`;
      });
  }

  function closeList(state, html) {
    if (state.listType) {
      html.push(`</${state.listType}>`);
      state.listType = '';
    }
  }

  function renderMarkdown(markdown, { language = documentLanguage(), headingIds = [] } = {}) {
    headingCounts.clear();
    const html = [];
    const toc = [];
    const state = { listType: '' };
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');

    const tableRows = new Set();
    lines.forEach(function (line, index) {
      if (tableRows.has(index)) return;
      const cells = (value) => value.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
      if (line.trim().startsWith('|') && /^\|?\s*:?-{3,}:?\s*\|/.test((lines[index + 1] || '').trim())) {
        const headers = cells(line);
        const separators = cells(lines[index + 1]);
        if (headers.length === separators.length && separators.every((cell) => /^:?-{3,}:?$/.test(cell))) {
          closeList(state, html);
          tableRows.add(index + 1);
          html.push(`<table tabindex="0" aria-label="${message('table', language)}"><thead><tr>` + headers.map((cell) => '<th scope="col">' + renderInline(cell) + '</th>').join('') + '</tr></thead><tbody>');
          for (let row = index + 2; row < lines.length && lines[row].trim().startsWith('|'); row++) {
            const values = cells(lines[row]);
            if (values.length !== headers.length) break;
            tableRows.add(row);
            html.push('<tr>' + values.map((cell) => '<td>' + renderInline(cell) + '</td>').join('') + '</tr>');
          }
          html.push('</tbody></table>');
          return;
        }
      }
      const trimmed = line.trim();

      if (!trimmed) {
        closeList(state, html);
        return;
      }

      const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed);
      if (heading) {
        closeList(state, html);
        const level = heading[1].length;
        const text = heading[2].trim();
        const id = slugify(text);
        const sourceId = headingIds[toc.length] || id;
        const aliases = new Set([sourceId, legacyAnchors[sourceId], legacyAnchors[id]].filter(alias => alias && alias !== id));
        for (const alias of aliases) html.push(`<span class="anchor-alias" aria-hidden="true" id="${escapeHtml(alias)}"></span>`);
        html.push(`<h${level} id="${escapeHtml(id)}">${renderInline(text)}</h${level}>`);
        toc.push({ level, text, id });
        return;
      }

      const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
      if (image) {
        closeList(state, html);
        const alt = escapeHtml(image[1] || message('image', language));
        const src = escapeHtml(safeUrl(image[2]));
        if (!src) {
          html.push(`<p>${alt}</p>`);
          return;
        }
        const size = imageDimensions[image[2].replace(/^(?:\.\.\/)+/, '').replace(/^\//, '')];
        const dimensions = size ? ` width="${size.width}" height="${size.height}"` : '';
        html.push(`<figure class="doc-image"><img src="${src}" alt="${alt}"${dimensions} loading="lazy" data-placeholder="${src}"><figcaption>${alt}</figcaption></figure>`);
        return;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        if (state.listType !== 'ul') {
          closeList(state, html);
          html.push('<ul>');
          state.listType = 'ul';
        }
        html.push(`<li>${renderInline(trimmed.replace(/^[-*]\s+/, ''))}</li>`);
        return;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        if (state.listType !== 'ol') {
          closeList(state, html);
          html.push('<ol>');
          state.listType = 'ol';
        }
        html.push(`<li>${renderInline(trimmed.replace(/^\d+\.\s+/, ''))}</li>`);
        return;
      }

      if (/^>\s?/.test(trimmed)) {
        closeList(state, html);
        html.push(`<blockquote>${renderInline(trimmed.replace(/^>\s?/, ''))}</blockquote>`);
        return;
      }

      closeList(state, html);
      html.push(`<p>${renderInline(trimmed)}</p>`);
    });

    closeList(state, html);
    return { html: html.join('\n'), toc };
  }

  function renderToc(toc) {
    const tocEl = document.getElementById('docToc');
    if (!tocEl) return;
    const items = toc.filter(function (entry) {
      return entry.level === 2 || entry.level === 3;
    });
    if (!items.length) {
      tocEl.innerHTML = `<p class="doc-muted">${message('emptyToc')}</p>`;
      return;
    }
    tocEl.innerHTML = items.map(function (entry) {
      return `<a class="toc-link toc-level-${entry.level}" href="#${encodeURIComponent(entry.id)}">${escapeHtml(entry.text)}</a>`;
    }).join('');
  }

  function prepareImageFallbacks(root) {
    root.querySelectorAll('img[data-placeholder]').forEach(function (img) {
      img.addEventListener('error', function () {
        const figure = img.closest('.doc-image');
        if (!figure || figure.querySelector('.doc-image-placeholder')) return;
        img.hidden = true;
        const placeholder = document.createElement('div');
        placeholder.className = 'doc-image-placeholder';
        placeholder.textContent = message('imageError');
        figure.insertBefore(placeholder, figure.firstChild);
      });
    });
  }

  function setTitleFromContent(root) {
    const title = root.querySelector('h1');
    if (title && !document.title) {
      document.title = `${title.textContent} - ClipKnife`;
    }
  }

  function scrollToLocationHash(root) {
    const rawId = window.location.hash.slice(1);
    if (!rawId) return false;

    let id = rawId;
    try {
      id = decodeURIComponent(rawId);
    } catch (_) {
      // Keep the literal fragment so a malformed escape cannot break document loading.
    }

    const target = document.getElementById(id);
    if (!target || !root.contains(target)) return false;
    target.scrollIntoView();
    return true;
  }

  function waitForImage(image) {
    if (image.complete) return Promise.resolve();

    return new Promise(function (resolve) {
      function finish() {
        image.removeEventListener('load', finish);
        image.removeEventListener('error', finish);
        resolve();
      }

      image.addEventListener('load', finish);
      image.addEventListener('error', finish);
    });
  }

  function settleLocationHash(root) {
    const rawHash = window.location.hash;
    if (!rawHash) return Promise.resolve(false);

    let id = rawHash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch (_) {
      // Keep the literal fragment so a malformed escape cannot break document loading.
    }

    const target = document.getElementById(id);
    if (!target || !root.contains(target)) return Promise.resolve(false);

    const imagesBeforeTarget = Array.from(root.querySelectorAll('img'))
      .filter(function (image) {
        return image.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING;
      });

    imagesBeforeTarget.forEach(function (image) {
      image.loading = 'eager';
    });

    const pending = imagesBeforeTarget
      .filter(function (image) {
        return !image.complete;
      })
      .map(waitForImage);

    if (document.fonts && document.fonts.status === 'loading' && document.fonts.ready) {
      pending.push(document.fonts.ready);
    }

    if (!pending.length) return Promise.resolve(false);

    return new Promise(function (resolve) {
      let finished = false;
      const timeout = window.setTimeout(finish, 2500);

      function finish() {
        if (finished) return;
        finished = true;
        window.clearTimeout(timeout);
        resolve();
      }

      Promise.allSettled(pending).then(finish);
    }).then(function () {
      return new Promise(function (resolve) {
        window.requestAnimationFrame(resolve);
      });
    }).then(function () {
      if (window.location.hash !== rawHash) return false;
      return scrollToLocationHash(root);
    });
  }

  function loadDocument() {
    const mount = document.querySelector('[data-doc-src]');
    if (!mount) return;
    const src = mount.getAttribute('data-doc-src');
    const status = document.getElementById('docStatus');

    if (mount.getAttribute('data-doc-prerendered') === 'true' && mount.querySelector('h1')) {
      const toc = Array.from(mount.querySelectorAll('h1, h2, h3')).map(function (heading) {
        return { level: Number(heading.tagName.slice(1)), text: heading.textContent, id: heading.id };
      });
      renderToc(toc);
      prepareImageFallbacks(mount);
      setTitleFromContent(mount);
      if (status) status.hidden = true;
      scrollToLocationHash(mount);
      settleLocationHash(mount);
      return;
    }

    fetch(src)
      .then(function (response) {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.text();
      })
      .then(function (markdown) {
        const headingIds = JSON.parse(mount.getAttribute('data-doc-heading-ids') || '[]');
        const rendered = renderMarkdown(markdown, { headingIds });
        mount.innerHTML = rendered.html;
        renderToc(rendered.toc);
        prepareImageFallbacks(mount);
        setTitleFromContent(mount);
        if (status) status.hidden = true;
        scrollToLocationHash(mount);
        settleLocationHash(mount);
      })
      .catch(function (error) {
        if (status) {
          status.hidden = false;
          status.innerHTML = `${message('loadError')}${escapeHtml(error.message)}. <a href="${src}">${message('source')}</a>`;
        }
      });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { renderMarkdown };
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const thisScript = document.currentScript;
  if (thisScript?.src && !document.querySelector('script[data-wechat-widget]') &&
      document.documentElement.getAttribute('data-edition') !== 'global' && !/^(?:www\.)?clipknife\.net\.?$/i.test(window.location.hostname)) {
    const support = document.createElement('script');
    support.src = new URL('wechat-support.js', thisScript.src).href;
    support.setAttribute('data-wechat-widget', '');
    document.head.append(support);
  }

  window.renderMarkdown = renderMarkdown;
  window.scrollToLocationHash = scrollToLocationHash;
  window.settleLocationHash = settleLocationHash;
  loadDocument();
})();
