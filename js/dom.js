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
  function figure(markup, variant) {
    const wrap = el('figure', { class: variant ? `figure figure-${variant}` : 'figure' });
    wrap.innerHTML = markup;
    return wrap;
  }

  function icon(name) {
    return el('span', { class: `icon icon-${name}` },
      el('img', { src: `img/icon-${name}.webp`, alt: '', width: 96, height: 96 }));
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  root.RiddleDom = { el, paragraphs, stars, figure, icon, clear };
})(window);
