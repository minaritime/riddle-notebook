/* 시작점: 상태를 불러오고, 주소(#)에 따라 화면을 그린다. */
(function (root) {
  'use strict';

  const G = root.RiddleGame;
  const S = root.RiddleStorage;
  const V = root.RiddleViews;
  const app = document.getElementById('app');
  const data = root.RIDDLE_DATA;

  if (!data || !Array.isArray(data.bundles)) {
    app.textContent = '문제 데이터를 불러오지 못했습니다.';
    return;
  }

  const openIds = data.bundles.filter((b) => b.open).map((b) => b.id);
  let state = G.sanitizeState(S.load(), openIds);
  let saveWarned = false;

  function toast(message) {
    const box = document.getElementById('toast');
    box.textContent = message;
    box.classList.add('is-on');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => box.classList.remove('is-on'), 2600);
  }

  function persist() {
    if (!S.save(state) && !saveWarned) {
      saveWarned = true;
      toast('이 브라우저에서는 기록이 저장되지 않습니다');
    }
  }

  const ctx = {
    data,
    startOpenCount: openIds.length,
    getState: () => state,
    update(fn, opts = {}) {
      const next = fn(state);
      if (next === state) return;
      state = next;
      persist();
      render();
      if (opts.afterRender) opts.afterRender();
    },
    go(hash) {
      if (location.hash === hash) render();
      else location.hash = hash;
    },
    reset() {
      S.clear();
      state = G.createState(openIds);
      ctx.go('#/');
      render();
    },
  };

  function render() {
    const [, kind, id] = (location.hash || '#/').split('/');
    if (kind === 'b' && id) V.renderBundle(app, ctx, decodeURIComponent(id));
    else if (kind === 'p' && id) V.renderPuzzle(app, ctx, decodeURIComponent(id));
    else V.renderHome(app, ctx);
  }

  root.addEventListener('hashchange', () => {
    render();
    root.scrollTo(0, 0);
  });
  render();
})(window);
