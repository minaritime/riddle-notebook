/* 답 판정용 해시와 힌트·해설 감추기. 브라우저와 Node(빌드·테스트)에서 함께 쓴다. */
(function (root) {
  'use strict';

  const FULL_WIDTH_DIGIT = /[０-９]/g;

  function cyrb53(str, seed = 0) {
    let h1 = 0xdeadbeef ^ seed;
    let h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i += 1) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }

  function normalize(raw, kind) {
    const base = String(raw == null ? '' : raw)
      .normalize('NFC')
      .replace(FULL_WIDTH_DIGIT, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
      .trim();
    if (kind === 'number') {
      const match = base.replace(/,/g, '').match(/\d+/);
      return match ? String(Number(match[0])) : '';
    }
    return base.replace(/\s+/g, '').replace(/[.!?~]+$/g, '');
  }

  function answerKey(puzzleId, raw, kind) {
    return cyrb53(`${puzzleId}|${normalize(raw, kind)}`).toString(36);
  }

  function isCorrect(puzzle, raw) {
    if (normalize(raw, puzzle.kind) === '') return false;
    return puzzle.keys.includes(answerKey(puzzle.id, raw, puzzle.kind));
  }

  function toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function fromBase64(b64) {
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function hide(text) {
    return toBase64(text).split('').reverse().join('');
  }

  function reveal(hidden) {
    return fromBase64(hidden.split('').reverse().join(''));
  }

  const api = { normalize, answerKey, isCorrect, hide, reveal };
  root.RiddleCodec = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
