/* 작은 DOM 도우미. 글자는 textContent 로만 넣는다. */
(function (root) {
  'use strict';

  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value == null || value === false) return;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
      else if (key === 'dataset') Object.assign(node.dataset, value);
      else node.setAttribute(key, value === true ? '' : value);
    });
    children.flat().forEach((child) => {
      if (child == null || child === false) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function paragraphs(text, className) {
    return String(text).split(/\n{2,}/).map((block) => {
      const p = el('p', { class: className });
      block.split('\n').forEach((line, i) => {
        if (i > 0) p.appendChild(document.createElement('br'));
        p.appendChild(document.createTextNode(line));
      });
      return p;
    });
  }

  function stars(difficulty) {
    const wrap = el('span', { class: 'stars', 'aria-label': `난이도 ${difficulty}` });
    for (let i = 1; i <= 5; i += 1) {
      wrap.appendChild(el('span', { class: i <= difficulty ? 'star on' : 'star', 'aria-hidden': 'true', text: '★' }));
    }
    return wrap;
  }

  /* 빌드된 문제 데이터에서 온 그림만 넣는다 (사용자 입력 아님). */
  function figure(svgMarkup, variant) {
    const wrap = el('figure', { class: variant ? `figure figure-${variant}` : 'figure' });
    wrap.innerHTML = svgMarkup;
    return wrap;
  }

  const ICONS = {
    coin: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="10" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="1" opacity=".6"/></svg>',
    lock: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    pen: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16l1-4 8-8 3 3-8 8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    bulb: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 14h6M8 17h4M10 3a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  };

  function icon(name) {
    const span = el('span', { class: `icon icon-${name}` });
    span.innerHTML = ICONS[name] || '';
    return span;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  root.RiddleDom = { el, paragraphs, stars, figure, icon, clear };
})(window);
