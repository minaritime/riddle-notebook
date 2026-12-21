/* 첫 화면(묶음 목록)과 묶음 화면(문제 목록). */
(function (root) {
  'use strict';

  const { el, stars, icon } = root.RiddleDom;
  const G = root.RiddleGame;

  const HUB_URL = 'https://minaritime.github.io/';

  function statBlock(label, value, iconName) {
    return el('div', { class: 'stat' },
      el('span', { class: 'stat-label', text: label }),
      el('span', { class: 'stat-value' }, iconName ? icon(iconName) : null, String(value)));
  }

  function masthead(ctx) {
    const state = ctx.getState();
    const total = Object.keys(ctx.data.puzzles).length;
    return el('header', { class: 'masthead' },
      el('a', { class: 'back', href: HUB_URL, text: '← 메인화면' }),
      el('h1', { class: 'title' }, '수수께끼 수첩', el('span', { class: 'tentative', text: '가제' })),
      el('div', { class: 'stats' },
        statBlock('푼 문제', `${G.solvedCount(state)} / ${total}`),
        statBlock('점수', G.totalScore(state)),
        statBlock('코인', state.coins, 'coin')));
  }

  function bundleProgress(bundle, state) {
    const solved = bundle.puzzleIds.filter((id) => G.progressOf(state, id).solved).length;
    return { solved, total: bundle.puzzleIds.length };
  }

  function openCard(ctx, bundle, index) {
    const { solved, total } = bundleProgress(bundle, ctx.getState());
    const pct = total ? Math.round((solved / total) * 100) : 0;
    return el('a', { class: 'bundle-card is-open', href: `#/b/${bundle.id}`, style: `--tilt:${(index % 3) - 1}` },
      el('span', { class: 'bundle-index', text: `${index + 1}장` }),
      el('span', { class: 'bundle-name', text: bundle.name }),
      el('span', { class: 'bundle-sub', text: bundle.sub }),
      el('span', { class: 'bundle-meter', style: `--pct:${pct}%`, 'aria-hidden': 'true' }),
      el('span', { class: 'bundle-count', text: `${solved} / ${total}` }));
  }

  function lockedCard(ctx, bundle, index, tokens) {
    const ready = bundle.puzzleIds.length > 0;
    const card = el('div', { class: `bundle-card is-locked${ready ? '' : ' is-empty'}` },
      el('span', { class: 'bundle-index', text: `${index + 1}장` }),
      el('span', { class: 'bundle-name' }, icon('lock'), bundle.name),
      el('span', { class: 'bundle-sub', text: bundle.sub }));
    if (!ready) {
      card.appendChild(el('span', { class: 'bundle-note', text: '준비 중' }));
    } else if (tokens > 0) {
      card.appendChild(el('button', {
        class: 'btn btn-small', type: 'button', text: '열기',
        onclick: () => ctx.update((s) => G.unlockBundle(s, bundle.id, ctx.startOpenCount)),
      }));
    } else {
      card.appendChild(el('span', { class: 'bundle-note', text: `${bundle.puzzleIds.length}문제` }));
    }
    return card;
  }

  function unlockStatus(ctx) {
    const state = ctx.getState();
    const tokens = G.unlockTokens(state, ctx.startOpenCount);
    const lockedReady = ctx.data.bundles.some((b) => !state.unlocked.includes(b.id) && b.puzzleIds.length);
    if (!lockedReady) return null;
    if (tokens > 0) return el('p', { class: 'unlock-note is-ready', text: `묶음을 ${tokens}개 열 수 있습니다` });
    return el('p', { class: 'unlock-note', text: `다음 묶음까지 ${G.solvesUntilNextToken(state)}문제` });
  }

  function resetControl(ctx) {
    const box = el('div', { class: 'reset' });
    const ask = el('button', { class: 'btn-link', type: 'button', text: '기록 지우기' });
    ask.addEventListener('click', () => {
      box.replaceChildren(
        el('span', { text: '모든 기록을 지울까요? ' }),
        el('button', { class: 'btn-link danger', type: 'button', text: '지우기', onclick: () => ctx.reset() }),
        el('button', { class: 'btn-link', type: 'button', text: '취소', onclick: () => box.replaceChildren(ask) }));
    });
    box.appendChild(ask);
    return box;
  }

  function renderHome(app, ctx) {
    const state = ctx.getState();
    const tokens = G.unlockTokens(state, ctx.startOpenCount);
    const grid = el('div', { class: 'bundle-grid' }, ctx.data.bundles.map((b, i) => (
      state.unlocked.includes(b.id) ? openCard(ctx, b, i) : lockedCard(ctx, b, i, tokens))));
    app.replaceChildren(masthead(ctx), unlockStatus(ctx) || '', grid, el('footer', { class: 'page-foot' }, resetControl(ctx)));
  }

  function puzzleRow(ctx, puzzle) {
    const p = G.progressOf(ctx.getState(), puzzle.id);
    const points = p.solved ? p.earned : G.currentPoints(puzzle.difficulty, p.wrong);
    return el('li', null, el('a', { class: `puzzle-row${p.solved ? ' is-solved' : ''}`, href: `#/p/${puzzle.id}` },
      el('span', { class: 'puzzle-no', text: `No.${String(puzzle.no).padStart(2, '0')}` }),
      el('span', { class: 'puzzle-title', text: puzzle.title }),
      stars(puzzle.difficulty),
      el('span', { class: 'puzzle-points', text: `${points}점` }),
      p.solved ? el('span', { class: 'mini-stamp', text: '풀었음' }) : null));
  }

  function renderBundle(app, ctx, bundleId) {
    const bundle = ctx.data.bundles.find((b) => b.id === bundleId);
    if (!bundle || !ctx.getState().unlocked.includes(bundleId)) {
      ctx.go('#/');
      return;
    }
    const { solved, total } = bundleProgress(bundle, ctx.getState());
    app.replaceChildren(
      el('nav', { class: 'crumbs' }, el('a', { href: '#/', class: 'back', text: '‹ 수첩' })),
      el('header', { class: 'bundle-head' },
        el('h1', { class: 'bundle-title', text: bundle.name }),
        el('p', { class: 'bundle-head-sub', text: `${bundle.sub} · ${solved} / ${total}` })),
      el('ol', { class: 'puzzle-list' }, bundle.puzzleIds.map((id) => puzzleRow(ctx, ctx.data.puzzles[id]))));
  }

  root.RiddleViews = { ...(root.RiddleViews || {}), renderHome, renderBundle };
})(window);
