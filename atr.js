/* =====================================================================
   atr.js — Calculadora de stop por volatilidad.
   Deriva el precio de stop a partir del ATR (Average True Range) y un
   multiplicador, y luego reutiliza RT.size() para dimensionar igual que
   la calculadora principal.
   ===================================================================== */
(function (global) {
  'use strict';
  const RT = global.RT;

  RT.atr = {
    init() {
      const root = RT.$('panel-atr');
      if (!root) return;

      const $ = id => RT.$(id);
      const els = {
        capital: $('a_capital'), riskPct: $('a_riskPct'), entry: $('a_entry'),
        atr: $('a_atr'), mult: $('a_mult'), lev: $('a_lev'),
        levVal: $('a_levVal'), riskAmt: $('a_riskAmt'), maxLevHint: $('a_maxLevHint'),
        seg: $('a_seg'),
        oStop: $('a_oStop'), oPos: $('a_oPos'), oMargin: $('a_oMargin'),
        oUnits: $('a_oUnits'), oFree: $('a_oFree'), oDist: $('a_oDist'),
        oLoss: $('a_oLoss'), oAcc: $('a_oAcc'), ladder: $('a_ladder'), banner: $('a_banner')
      };
      let dir = 'long';
      const store = {};
      const set = (el, txt) => RT.setFlash(el, txt, store);
      const dash = () => {
        ['oStop', 'oPos', 'oMargin', 'oUnits', 'oFree', 'oDist', 'oLoss', 'oAcc']
          .forEach(k => { els[k].textContent = '—'; delete store[els[k].id]; });
        els.ladder.innerHTML = '';
      };

      function compute() {
        let lev = RT.val(els.lev); if (lev < 1) lev = 1;
        els.levVal.textContent = RT.fmt.numX(lev);
        els.lev.style.setProperty('--fill', ((lev - 1) / 99 * 100) + '%');

        const capital = RT.val(els.capital), riskPct = RT.val(els.riskPct);
        const entry = RT.val(els.entry), atr = RT.val(els.atr), mult = RT.val(els.mult);

        els.riskAmt.innerHTML = capital > 0 && riskPct > 0
          ? `= <b>${RT.fmt.money(capital * riskPct / 100)}</b> en riesgo` : '';

        // El stop se calcula desde la volatilidad.
        const distPrice = mult * atr;
        const stop = dir === 'long' ? entry - distPrice : entry + distPrice;

        if (!(entry > 0) || !(atr > 0) || !(mult > 0)) {
          dash(); els.maxLevHint.textContent = '';
          RT.banner(els.banner, 'caution', 'Introduce entrada, ATR y multiplicador válidos para calcular el stop.');
          return;
        }

        const r = RT.size({ capital, riskPct, entry, stop, lev, dir, tp: null });
        if (!r.ok) {
          dash(); els.maxLevHint.textContent = '';
          RT.banner(els.banner, 'danger',
            'El stop calculado no es válido (¿el multiplicador × ATR supera el precio de entrada?).');
          return;
        }

        set(els.oStop, RT.fmt.money(r.stop));
        set(els.oPos, RT.fmt.money(r.position));
        set(els.oMargin, RT.fmt.money(r.margin));
        set(els.oUnits, RT.fmt.units(r.qty));
        set(els.oFree, RT.fmt.money(r.free));
        set(els.oDist, RT.fmt.pct(r.dist * 100));
        set(els.oLoss, '−' + RT.fmt.money(r.lossAtStop));
        set(els.oAcc, RT.fmt.money(r.accAfter));
        els.maxLevHint.innerHTML = `Máx. antes de liquidación ≈ <b>${RT.fmt.numX(r.maxLev)}</b>`;

        RT.ladder(els.ladder, [
          { price: entry, cls: 'entry', tag: 'Entrada' },
          { price: r.stop, cls: 'stop', tag: 'Stop (ATR)' },
          { price: r.liq, cls: 'liq', tag: 'Liquidación' }
        ]);

        RT.banner(els.banner, r.status, r.message);
      }

      ['capital', 'riskPct', 'entry', 'atr', 'mult', 'lev']
        .forEach(k => els[k].addEventListener('input', compute));
      els.seg.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        dir = b.dataset.dir;
        els.seg.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
        compute();
      });

      compute();
    }
  };
})(window);
