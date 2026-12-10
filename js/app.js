/* app.js – bootstrap */
(function () {
  'use strict';
  function start() {
    window.VD.Nav.init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
