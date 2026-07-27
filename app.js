/* =====================================================================
   app.js — inicializa las calculadoras y gestiona las pestañas.
   Debe cargarse en último lugar. Cada init() es defensivo: si su panel
   no existe en la página actual, no hace nada.
   ===================================================================== */
(function (global) {
  'use strict';
  const RT = global.RT;

  function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    if (!tabs.length) return;
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.panel').forEach(p =>
          p.classList.toggle('active', p.id === 'panel-' + target));
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    if (RT.position) RT.position.init();
    if (RT.atr) RT.atr.init();
    if (RT.kelly) RT.kelly.init();
  });
})(window);
