/* =====================================================================
   position.js — Calculadora de tamaño de posición con stop manual.
   Registra RT.position.init(), que se llama desde app.js.
   ===================================================================== */
(function (global) {
  'use strict';
  const RT = global.RT;

  RT.position = {
    init() {
      const root = RT.$('panel-position');
      if (!root) return;

      const $ = id => RT.$(id);
      const els = {
        capital: $('p_capital'), riskPct: $('p_riskPct'), entry: $('p_entry'),
        stop: $('p_stop'), lev: $('p_lev'), tp: $('p_tp'),
        levVal: $('p_levVal'), riskAmt: $('p_riskAmt'), stopHint: $('p_stopHint'),
        maxLevHint: $('p_maxLevHint'), seg: $('p_seg'),
        oPos: $('p_oPos'), oMargin: $('p_oMargin'), oUnits: $('p_oUnits'),
        oFree: $('p_oFree'), oDist: $('p_oDist'), oExp: $('p_oExp'),
        oLoss: $('p_oLoss'), oAcc: $('p_oAcc'), oProfit: $('p_oProfit'),
        oRR: $('p_oRR'), tpBlock: $('p_tpBlock'), ladder: $('p_ladder'),
        banner: $('p_banner')
      };
      let dir = 'long';
      const store = {};
      const set = (el, txt) => RT.setFlash(el, txt, store);
      const dash = () => {
        ['oPos', 'oMargin', 'oUnits', 'oFree', 'oDist', 'oExp', 'oLoss', 'oAcc', 'oProfit', 'oRR']
          .forEach(k => { els[k].textContent = '—'; delete store[els[k].id]; });
        els.ladder.innerHTML = '';
      };

      function compute() {
        let lev = RT.val(els.lev); if (lev < 1) lev = 1;
        els.levVal.textContent = RT.fmt.numX(lev);
        els.lev.style.setProperty('--fill', ((lev - 1) / 99 * 100) + '%');

        const capital = RT.val(els.capital), riskPct = RT.val(els.riskPct);
        const entry = RT.val(els.entry), stop = RT.val(els.stop);
        const tpRaw = els.tp.value.trim();
        const tp = tpRaw === '' ? null : parseFloat(tpRaw);

        els.riskAmt.innerHTML = capital > 0 && riskPct > 0
          ? `= <b>${RT.fmt.money(capital * riskPct / 100)}</b> en riesgo` : '';

        const r = RT.size({ capital, riskPct, entry, stop, lev, dir, tp });

        // Mensajes de validación del stop.
        els.stop.classList.remove('err');
        els.stopHint.className = 'subhint'; els.stopHint.textContent = '';
        if (!r.ok && r.reason === 'stopLong') {
          els.stop.classList.add('err'); els.stopHint.className = 'subhint warn';
          els.stopHint.textContent = 'En largo, el stop debe estar por debajo de la entrada.';
        }
        if (!r.ok && r.reason === 'stopShort') {
          els.stop.classList.add('err'); els.stopHint.className = 'subhint warn';
          els.stopHint.textContent = 'En corto, el stop debe estar por encima de la entrada.';
        }

        if (!r.ok) {
          dash(); els.maxLevHint.textContent = '';
          RT.banner(els.banner, 'caution', 'Introduce capital, riesgo, entrada y stop válidos para calcular.');
          return;
        }

        set(els.oPos, RT.fmt.money(r.position));
        set(els.oMargin, RT.fmt.money(r.margin));
        set(els.oUnits, RT.fmt.units(r.qty));
        set(els.oFree, RT.fmt.money(r.free));
        set(els.oDist, RT.fmt.pct(r.dist * 100));
        set(els.oExp, RT.fmt.pct(r.exposure));
        set(els.oLoss, '−' + RT.fmt.money(r.lossAtStop));
        set(els.oAcc, RT.fmt.money(r.accAfter));
        els.maxLevHint.innerHTML = `Máx. antes de liquidación ≈ <b>${RT.fmt.numX(r.maxLev)}</b>`;

        if (r.tpValid) {
          els.tpBlock.style.display = 'block';
          set(els.oProfit, '+' + RT.fmt.money(r.profit));
          set(els.oRR, '1 : ' + r.rr.toFixed(2));
        } else {
          els.tpBlock.style.display = 'none';
        }

        const pts = [
          { price: entry, cls: 'entry', tag: 'Entrada' },
          { price: r.stop, cls: 'stop', tag: 'Stop' },
          { price: r.liq, cls: 'liq', tag: 'Liquidación' }
        ];
        if (r.tpValid) pts.push({ price: tp, cls: 'tp', tag: 'Objetivo' });
        RT.ladder(els.ladder, pts);

        RT.banner(els.banner, r.status, r.message);
      }

      ['capital', 'riskPct', 'entry', 'stop', 'lev', 'tp']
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
