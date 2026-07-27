/* =====================================================================
   kelly.js — Criterio de Kelly.
   f* = W − (1 − W) / R
     W = probabilidad de acierto (0–1)
     R = ratio de pago (ganancia media ÷ pérdida media)
   Devuelve la fracción óptima del capital a arriesgar y sus versiones
   fraccionadas (medio y cuarto Kelly), más el valor esperado en R.
   ===================================================================== */
(function (global) {
  'use strict';
  const RT = global.RT;

  RT.kelly = {
    init() {
      const root = RT.$('panel-kelly');
      if (!root) return;

      const $ = id => RT.$(id);
      const els = {
        win: $('k_win'), payoff: $('k_payoff'), capital: $('k_capital'), seg: $('k_seg'),
        oFrac: $('k_oFrac'), oFracLabel: $('k_oFracLabel'), oRisk: $('k_oRisk'),
        oFull: $('k_oFull'), oHalf: $('k_oHalf'), oQuarter: $('k_oQuarter'), oEV: $('k_oEV'),
        banner: $('k_banner')
      };
      let frac = 0.5;                     // fracción por defecto: medio Kelly
      const labels = { '1': 'Kelly completo', '0.5': 'Medio Kelly', '0.25': 'Cuarto Kelly' };
      const store = {};
      const set = (el, txt) => RT.setFlash(el, txt, store);
      const signPct = x => (x > 0 ? '' : x < 0 ? '−' : '') + Math.abs(x).toFixed(2) + '%';

      function compute() {
        const W = RT.val(els.win) / 100;      // a decimal
        const R = RT.val(els.payoff);          // ratio de pago
        const capital = RT.val(els.capital);

        els.oFracLabel.textContent = labels[String(frac)];

        if (!(W > 0) || !(R > 0) || RT.val(els.win) >= 100) {
          ['oFrac', 'oRisk', 'oFull', 'oHalf', 'oQuarter', 'oEV']
            .forEach(k => { els[k].textContent = '—'; delete store[els[k].id]; });
          RT.banner(els.banner, 'caution', 'Introduce un porcentaje de acierto (0–100) y un ratio de pago válidos.');
          return;
        }

        const fFull = W - (1 - W) / R;         // fracción de Kelly completa
        const ev = W * R - (1 - W);            // valor esperado por operación (en R)
        const chosen = fFull * frac;           // fracción elegida (medio, cuarto...)

        set(els.oFull, signPct(fFull * 100));
        set(els.oHalf, signPct(fFull * 50));
        set(els.oQuarter, signPct(fFull * 25));
        set(els.oEV, (ev >= 0 ? '+' : '−') + Math.abs(ev).toFixed(2) + ' R');

        if (fFull <= 0) {
          set(els.oFrac, '0.00%');
          set(els.oRisk, capital > 0 ? RT.fmt.money(0) : '—');
          RT.banner(els.banner, 'danger',
            `Sin ventaja: con ${RT.fmt.pct(W * 100)} de acierto y un pago de ${R.toFixed(2)}:1, ` +
            `la esperanza es negativa. Kelly recomienda <b>no operar</b> este sistema.`);
          return;
        }

        set(els.oFrac, signPct(chosen * 100));
        set(els.oRisk, capital > 0 ? RT.fmt.money(capital * chosen) : '—');

        // Aviso sobre lo agresivo que es Kelly.
        if (fFull * 100 > 5) {
          RT.banner(els.banner, 'caution',
            `Kelly completo sugiere arriesgar <b>${(fFull * 100).toFixed(1)}%</b> por operación, ` +
            `muchísimo para la práctica real. Casi nadie usa Kelly completo: usa medio o cuarto Kelly, ` +
            `y aun así muchos topan el riesgo en 1–2%.`);
        } else {
          RT.banner(els.banner, 'ok',
            `Ventaja positiva (esperanza +${ev.toFixed(2)} R por operación). ` +
            `Puedes usar el <b>${signPct(chosen * 100)}</b> como tu "Riesgo por operación" en la pestaña Tamaño de posición.`);
        }
      }

      ['win', 'payoff', 'capital'].forEach(k => els[k].addEventListener('input', compute));
      els.seg.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        frac = parseFloat(b.dataset.frac);
        els.seg.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
        compute();
      });

      compute();
    }
  };
})(window);
