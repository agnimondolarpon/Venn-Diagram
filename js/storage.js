/* storage.js – LocalStorage wrapper (falls back to memory when blocked) */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const PREFIX = 'vdlp:';
  const mem = {};

  function probe() {
    try {
      const s = globalThis.localStorage;
      if (!s) return null;
      s.setItem('__vd_probe', '1');
      s.removeItem('__vd_probe');
      return s;
    } catch (e) { return null; }
  }
  const store = probe();

  const Storage = {
    get(key, fallback) {
      try {
        const raw = store ? store.getItem(PREFIX + key) : mem[key];
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      try { if (store) store.setItem(PREFIX + key, raw); else mem[key] = raw; }
      catch (e) { mem[key] = raw; }
    },
    remove(key) {
      try { if (store) store.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
      delete mem[key];
    },
    has(key, id) { return Storage.get(key, []).includes(id); },
    /** Toggle an id inside a stored list; returns true when it is now present. */
    toggle(key, id) {
      const arr = Storage.get(key, []);
      const i = arr.indexOf(id);
      if (i >= 0) arr.splice(i, 1); else arr.push(id);
      Storage.set(key, arr);
      return i < 0;
    },
    clearProgress() {
      ['completed', 'visited', 'quizBest'].forEach(Storage.remove);
    }
  };
  VD.Storage = Storage;
})();
