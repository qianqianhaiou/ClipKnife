(function () {
  'use strict';

  const scene = document.querySelector('[data-comparison-scene]');
  if (!scene || scene.dataset.enhanced === 'true') return;
  const find = selector => scene.querySelector(selector);
  const form = find('[data-compare-search]');
  const query = find('[data-compare-query]');
  const clear = find('[data-compare-clear]');
  const empty = find('[data-compare-empty]');
  const selection = find('[data-compare-selection]');
  const range = find('[data-compare-range]');
  const filmstrip = find('[data-compare-filmstrip]');
  const status = find('[data-compare-status]');
  const cards = [...scene.querySelectorAll('[data-compare-result]')];
  if (!form || !query || !clear || !empty || !selection || !range || !filmstrip || !status || cards.length !== 2) return;
  if (cards.some(card => !card.dataset.keywords || !card.dataset.title || !card.dataset.range || !card.dataset.compareResult)) return;

  const translate = (source, values = {}) => window.ClipKnifeHomeI18n
    ? window.ClipKnifeHomeI18n.translate(source, values)
    : source.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  let searched = false;

  function selectionLabel(card) {
    return translate('已选择：{title}，{range}', { title: translate(card.dataset.title), range: card.dataset.range });
  }

  function updateSearchStatus(card) {
    const visible = cards.filter(item => !item.hidden);
    status.textContent = visible.length
      ? (searched ? translate('示例匹配 {count} 项。', { count: visible.length }) : '') + selectionLabel(card)
      : translate('示例中暂无匹配画面，可前往在线体验查看更多素材。');
  }

  function select(card, moveFocus) {
    cards.forEach(item => {
      const active = item === card && !item.hidden;
      item.setAttribute('aria-pressed', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    selection.hidden = !card;
    if (!card) return;
    range.textContent = card.dataset.range;
    filmstrip.dataset.selected = card.dataset.compareResult;
    filmstrip.setAttribute('aria-label', translate('示例分镜时间条，当前选中 {range}', { range: card.dataset.range }));
    status.textContent = selectionLabel(card);
    if (moveFocus) card.focus({ preventScroll: true });
  }

  function search() {
    // This is an explicitly labelled, fixed-sample illustration, not an AI index.
    const phrase = query.value.trim().toLowerCase();
    const englishWords = phrase.match(/[a-z]+/g) || [];
    searched = true;
    cards.forEach(card => {
      card.hidden = Boolean(phrase) && !card.dataset.keywords.split(' ').some(keyword =>
        /^[a-z]+$/.test(keyword)
          ? englishWords.some(word => word === keyword || word === keyword + 's' || word === keyword + 'ing')
          : phrase.includes(keyword));
    });
    const visible = cards.filter(card => !card.hidden);
    empty.hidden = visible.length > 0;
    const selected = visible.find(card => card.getAttribute('aria-pressed') === 'true') || visible[0];
    select(selected, false);
    updateSearchStatus(selected);
    clear.hidden = !query.value;
  }

  form.addEventListener('submit', event => { event.preventDefault(); search(); });
  query.addEventListener('input', () => { clear.hidden = !query.value; });
  clear.addEventListener('click', () => {
    query.value = '';
    search();
    query.focus({ preventScroll: true });
  });
  cards.forEach(card => {
    card.disabled = false;
    card.addEventListener('click', () => select(card, false));
    card.addEventListener('keydown', event => {
      const visible = cards.filter(item => !item.hidden);
      const index = visible.indexOf(card);
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % visible.length;
      else if (event.key === 'ArrowLeft') next = (index + visible.length - 1) % visible.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = visible.length - 1;
      else return;
      event.preventDefault();
      select(visible[next], true);
    });
  });
  clear.hidden = !query.value;
  select(cards.find(card => card.getAttribute('aria-pressed') === 'true') || cards[0], false);
  scene.dataset.enhanced = 'true';
  document.addEventListener('clipknife:languagechange', () => {
    const selected = cards.find(card => !card.hidden && card.getAttribute('aria-pressed') === 'true');
    // Refresh labels only: keep the visitor's query, filtering, selection and focus.
    select(selected, false);
    updateSearchStatus(selected);
  });

  const section = document.getElementById('compare');
  if (section && 'IntersectionObserver' in window) {
    const links = [...document.querySelectorAll('.site-header a[href="#compare"]')];
    const observer = new window.IntersectionObserver(entries => {
      const active = entries.some(entry => entry.isIntersecting);
      links.forEach(link => {
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin:'-64px 0px -45% 0px', threshold:0 });
    observer.observe(section);
    window.addEventListener('pagehide', () => observer.disconnect());
    window.addEventListener('pageshow', event => { if (event.persisted) observer.observe(section); });
  }

  const audio = find('[data-compare-audio]');
  const play = find('[data-compare-play]');
  const player = find('[data-compare-player]');
  const error = find('[data-compare-audio-error]');
  if (!audio || !play || !player || !error) return;
  let request = 0;
  let pending = false;

  function showPlayback(playing) {
    player.dataset.state = playing ? 'playing' : 'idle';
    play.setAttribute('aria-pressed', String(playing));
    play.setAttribute('aria-label', translate(playing ? '暂停示例旁白' : '播放示例旁白'));
  }

  function stop() {
    request += 1;
    pending = false;
    audio.pause();
    showPlayback(false);
  }

  function showFailure() {
    stop();
    error.textContent = translate('示例旁白暂时无法播放，请重试。');
    error.hidden = false;
  }

  play.disabled = false;
  play.addEventListener('click', async () => {
    if (pending || !audio.paused) { stop(); return; }
    const current = ++request;
    pending = true;
    error.hidden = true;
    play.setAttribute('aria-label', translate('取消播放示例旁白'));
    try {
      if (audio.error) audio.load();
      await audio.play();
      if (current !== request) return;
      pending = false;
      showPlayback(true);
    } catch {
      if (current === request) showFailure();
    }
  });
  audio.addEventListener('ended', () => { pending = false; showPlayback(false); });
  audio.addEventListener('pause', () => showPlayback(false));
  audio.addEventListener('error', showFailure);
  document.addEventListener('clipknife:languagechange', () => {
    play.setAttribute('aria-label', translate(pending ? '取消播放示例旁白' : player.dataset.state === 'playing' ? '暂停示例旁白' : '播放示例旁白'));
    if (!error.hidden) error.textContent = translate('示例旁白暂时无法播放，请重试。');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
})();
