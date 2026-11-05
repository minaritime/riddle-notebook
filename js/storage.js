/* 진행 상황 저장. 저장소를 못 쓰는 환경에서도 게임은 계속 돌아가야 한다. */
(function (root) {
  'use strict';

  const KEY = 'riddle-notebook-v1';

  function load() {
    try {
      const raw = root.localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function save(state) {
    try {
      root.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  }

  function clear() {
    try {
      root.localStorage.removeItem(KEY);
      return true;
    } catch (err) {
      return false;
    }
  }

  root.RiddleStorage = { load, save, clear };
})(window);
