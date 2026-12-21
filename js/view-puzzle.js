/* 문제 화면: 지문·그림·메모·힌트·답 입력·정답 결과. */
(function (root) {
  'use strict';

  const { el, paragraphs, stars, figure, icon } = root.RiddleDom;
  const G = root.RiddleGame;
  const C = root.RiddleCodec;
  const RATINGS = [['fun', '재밌음'], ['ok', '보통'], ['forced', '억지']];

  let activeMemo = null;

  function nextPuzzleId(ctx, puzzle) {
    const ids = ctx.data.bundles.find((b) => b.id === puzzle.bundle).puzzleIds;
    const start = ids.indexOf(puzzle.id);
    const ordered = [...ids.slice(start + 1), ...ids.slice(0, start)];
    return ordered.find((id) => !G.progressOf(ctx.getState(), id).solved) || null;
  }

  function topBar(ctx, puzzle, bundle) {
    const p = G.progressOf(ctx.getState(), puzzle.id);
    const points = p.solved ? p.earned : G.currentPoints(puzzle.difficulty, p.wrong);
    return el('nav', { class: 'crumbs puzzle-crumbs' },
      el('a', { href: `#/b/${bundle.id}`, class: 'back', text: `‹ ${bundle.name}` }),
      el('span', { class: 'crumb-meta' },
        stars(puzzle.difficulty),
        el('span', { class: 'points-tag', text: `${points}점` }),
        el('span', { class: 'coin-tag' }, icon('coin'), String(ctx.getState().coins))));
  }

  function puzzleCard(puzzle) {
    return el('article', { class: 'puzzle-card' },
      el('header', { class: 'card-head' },
        el('span', { class: 'card-no', text: `No.${String(puzzle.no).padStart(2, '0')}` }),
        el('h1', { class: 'card-title', text: puzzle.title })),
      puzzle.scene ? figure(puzzle.scene, 'scene') : null,
      paragraphs(puzzle.question, 'question'),
      puzzle.figure ? figure(puzzle.figure) : null);
  }

  /** 힌트를 열면 화면을 다시 그리므로, 적던 답을 읽어 두었다가 되돌려 놓는다 */
  function openHintKeepingAnswer(ctx, puzzle) {
    const before = document.querySelector('.answer-form');
    const draft = before ? new FormData(before).get('answer') : null;
    ctx.update((s) => G.openHint(s, puzzle.id), { keepScroll: true, afterRender: () => {
      const field = document.querySelector('.answer-form')?.elements.answer;
      if (field && draft) field.value = draft;
    } });
  }

  function hintPanel(ctx, puzzle) {
    const state = ctx.getState();
    const p = G.progressOf(state, puzzle.id);
    const slips = puzzle.hints.map((hidden, i) => {
      if (i < p.hints) {
        return el('li', { class: 'hint-slip is-open' },
          el('span', { class: 'hint-label', text: `힌트 ${i + 1}` }),
          el('span', { class: 'hint-text', text: C.reveal(hidden) }));
      }
      if (i === p.hints) {
        const affordable = G.canOpenHint(state, puzzle.id);
        const costText = p.solved ? '' : ' · 코인 1';
        return el('li', { class: 'hint-slip is-next' },
          el('button', {
            class: 'btn btn-ghost', type: 'button', disabled: !affordable,
            text: `힌트 ${i + 1} 보기${costText}`,
            onclick: () => openHintKeepingAnswer(ctx, puzzle),
          }),
          affordable ? null : el('span', { class: 'hint-note', text: '코인이 없습니다' }));
      }
      return el('li', { class: 'hint-slip is-locked', text: `힌트 ${i + 1}` });
    });
    return el('ol', { class: 'hint-list', id: 'hints' }, slips);
  }

  function choiceInput(puzzle) {
    return el('div', { class: 'choices', role: 'radiogroup' }, puzzle.choices.map((c, i) => (
      el('label', { class: 'choice' },
        el('input', { type: 'radio', name: 'answer', value: c, required: i === 0 }),
        el('span', { class: 'choice-mark', text: String.fromCharCode(0x2460 + i) }),
        el('span', { class: 'choice-text', text: c })))));
  }

  function textInput(puzzle) {
    const isNumber = puzzle.kind === 'number';
    return el('div', { class: 'answer-line' },
      el('input', {
        class: 'answer-input', name: 'answer', type: 'text', autocomplete: 'off',
        inputmode: isNumber ? 'numeric' : 'text', 'aria-label': '답',
        maxlength: '30', required: true,
      }),
      puzzle.unit ? el('span', { class: 'answer-unit', text: puzzle.unit }) : null);
  }

  function answerForm(ctx, puzzle) {
    const feedback = el('p', { class: 'feedback', role: 'status' });
    const form = el('form', { class: 'answer-form', novalidate: true },
      puzzle.kind === 'choice' ? choiceInput(puzzle) : textInput(puzzle),
      el('div', { class: 'form-row' }, el('button', { class: 'btn btn-primary', type: 'submit', text: '답하기' })),
      feedback);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const value = new FormData(form).get('answer');
      if (value == null || C.normalize(value, puzzle.kind) === '') {
        feedback.textContent = puzzle.kind === 'choice' ? '보기를 골라 주세요' : '답을 적어 주세요';
        return;
      }
      if (C.isCorrect(puzzle, value)) {
        ctx.update((s) => G.applySolve(s, puzzle));
        return;
      }
      ctx.update((s) => G.applyWrong(s, puzzle.id), { keepScroll: true, afterRender: () => {
        const p = G.progressOf(ctx.getState(), puzzle.id);
        const fb = document.querySelector('.answer-form .feedback');
        const box = document.querySelector('.answer-form');
        if (fb) fb.textContent = `아닙니다. 이 문제는 이제 ${G.currentPoints(puzzle.difficulty, p.wrong)}점입니다.`;
        if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
      } });
    });
    return form;
  }

  function resultPanel(ctx, puzzle) {
    const p = G.progressOf(ctx.getState(), puzzle.id);
    const next = nextPuzzleId(ctx, puzzle);
    const ratingRow = el('div', { class: 'rating', role: 'group', 'aria-label': '이 문제 평가' },
      RATINGS.map(([key, label]) => el('button', {
        type: 'button', class: `btn-chip${p.rating === key ? ' is-on' : ''}`, 'aria-pressed': String(p.rating === key), text: label,
        onclick: () => ctx.update((s) => G.setRating(s, puzzle.id, p.rating === key ? null : key), { keepScroll: true }),
      })));
    return el('section', { class: 'result' },
      el('div', { class: 'stamp', 'aria-hidden': 'true', text: '정답' }),
      el('p', { class: 'result-points', text: `${p.earned}점 획득` }),
      el('div', { class: 'explanation' }, paragraphs(C.reveal(puzzle.explanation), 'explain')),
      ratingRow,
      el('div', { class: 'form-row' },
        next ? el('a', { class: 'btn btn-primary', href: `#/p/${next}`, text: '다음 문제' }) : null,
        el('a', { class: 'btn btn-ghost', href: `#/b/${puzzle.bundle}`, text: '목록으로' })));
  }

  function memoTools(memo) {
    const bar = el('div', { class: 'memo-tools', hidden: true });
    const setTool = (tool, btn) => {
      memo.setTool(tool);
      bar.querySelectorAll('.btn-chip').forEach((b) => b.classList.toggle('is-on', b === btn));
    };
    const pen = el('button', { type: 'button', class: 'btn-chip is-on', text: '펜' });
    const eraser = el('button', { type: 'button', class: 'btn-chip', text: '지우개' });
    pen.addEventListener('click', () => setTool('pen', pen));
    eraser.addEventListener('click', () => setTool('eraser', eraser));
    bar.append(pen, eraser, el('button', { type: 'button', class: 'btn-chip', text: '모두 지우기', onclick: () => memo.clear() }));
    return bar;
  }

  function toolbar(memo, memoOnRef) {
    const tools = memoTools(memo);
    const toggle = el('button', { type: 'button', class: 'btn btn-ghost memo-toggle', 'aria-pressed': 'false' }, icon('pen'), '메모');
    const apply = (on) => {
      memoOnRef.on = on;
      memo.setEnabled(on);
      toggle.setAttribute('aria-pressed', String(on));
      toggle.classList.toggle('is-on', on);
      tools.hidden = !on;
    };
    toggle.addEventListener('click', () => apply(!memoOnRef.on));
    apply(memoOnRef.on);
    return el('div', { class: 'toolbar' }, toggle, tools);
  }

  const memoState = { on: false, puzzleId: null };

  function renderPuzzle(app, ctx, puzzleId) {
    const puzzle = ctx.data.puzzles[puzzleId];
    if (!puzzle || !ctx.getState().unlocked.includes(puzzle.bundle)) {
      ctx.go('#/');
      return;
    }
    if (memoState.puzzleId !== puzzleId) Object.assign(memoState, { on: false, puzzleId });
    if (activeMemo) activeMemo.destroy();
    const bundle = ctx.data.bundles.find((b) => b.id === puzzle.bundle);
    const card = puzzleCard(puzzle);
    const solved = G.progressOf(ctx.getState(), puzzle.id).solved;
    app.replaceChildren(
      topBar(ctx, puzzle, bundle),
      card,
      el('div', { class: 'toolbar-slot' }),
      solved ? resultPanel(ctx, puzzle) : answerForm(ctx, puzzle),
      el('section', { class: 'hint-section', 'aria-label': '힌트' }, el('h2', { class: 'section-label' }, icon('bulb'), '힌트'), hintPanel(ctx, puzzle)));
    activeMemo = root.RiddleMemo.attach(card, puzzle.id);
    app.querySelector('.toolbar-slot').replaceWith(toolbar(activeMemo, memoState));
  }

  root.RiddleViews = { ...(root.RiddleViews || {}), renderPuzzle };
})(window);
