/* =====================================================================
   utils.js — utilidades compartidas por todas las calculadoras.
   Se expone un único objeto global `RT` (Risk Tools) para no
   contaminar el ámbito global y mantener las dependencias claras.
   Este archivo debe cargarse ANTES que el resto de módulos.
   ===================================================================== */
(function (global) {
  'use strict';

  const RT = global.RT || {};

  /* ---------- Formateadores de cifras ---------- */
  RT.fmt = {
    money(x) {
      return '$' + Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    units(x) {
      const dec = x !== 0 && Math.abs(x) < 1 ? 6 : 4;
      return Number(x).toLocaleString('en-US', { maximumFractionDigits: dec });
    },
    pct(x) { return x.toFixed(2) + '%'; },
    numX(x) { return (x >= 10 ? x.toFixed(0) : x.toFixed(1)) + 'x'; }
  };

  /* ---------- Helpers de DOM ---------- */
  RT.$ = id => document.getElementById(id);

  // Lee el valor numérico de un input; devuelve 0 si no es válido.
  RT.val = el => {
    const n = parseFloat(el.value);
    return isNaN(n) ? 0 : n;
  };

  // Escribe texto en un elemento y aplica un breve "flash" si cambió.
  // `store` es un objeto donde se recuerda el último valor por id.
  RT.setFlash = (el, txt, store) => {
    if (store[el.id] !== undefined && store[el.id] !== txt) {
      el.classList.remove('flash');
      void el.offsetWidth; // fuerza reflow para reiniciar la animación
      el.classList.add('flash');
    }
    store[el.id] = txt;
    el.textContent = txt;
  };

  // Pinta un banner de estado (ok | caution | danger) con HTML.
  RT.banner = (el, type, html) => {
    el.className = 'banner ' + type;
    el.querySelector('.ico').textContent = type === 'ok' ? 'i' : '!';
    el.querySelector('[data-banner-text]').innerHTML = html;
  };

  // Dibuja la escala vertical de precios con marcadores proporcionales.
  // points = [{ price, cls, tag }]
  RT.ladder = (container, points) => {
    const prices = points.map(p => p.price);
    let min = Math.min(...prices), max = Math.max(...prices);
    if (max === min) { max += 1; min -= 1; }
    const pad = (max - min) * 0.14;
    min -= pad; max += pad;
    container.innerHTML = points.map(p => {
      const top = (1 - (p.price - min) / (max - min)) * 100;
      return `<div class="mark ${p.cls}" style="top:${top}%">
        <div class="bar"></div>
        <div class="tag">${p.tag}</div>
        <div class="price">${RT.fmt.money(p.price)}</div>
      </div>`;
    }).join('');
  };

  /* ---------- Núcleo de dimensionamiento (position sizing) ----------
     Recibe los parámetros de la operación y devuelve todas las métricas
     derivadas más un estado de riesgo. Lo usan la calculadora de
     posición (stop manual) y la de volatilidad (stop por ATR), de modo
     que la matemática vive en un solo sitio.
  ------------------------------------------------------------------ */
  RT.size = params => {
    const { capital, riskPct, entry, dir } = params;
    let { stop, lev, tp } = params;
    if (lev < 1) lev = 1;

    // Validación de datos mínimos.
    if (!(capital > 0) || !(riskPct > 0) || !(entry > 0) || !(stop > 0)) {
      return { ok: false, reason: 'inputs' };
    }
    // El stop debe estar en el lado correcto según la dirección.
    if (dir === 'long' && stop >= entry) return { ok: false, reason: 'stopLong' };
    if (dir === 'short' && stop <= entry) return { ok: false, reason: 'stopShort' };

    const dist = Math.abs(entry - stop) / entry;      // fracción (0–1)
    const riskAmount = capital * riskPct / 100;        // $ en riesgo
    const position = riskAmount / dist;                // tamaño de la posición ($)
    const qty = position / entry;                      // unidades del activo
    const margin = position / lev;                     // capital propio ($)
    const free = capital - margin;                     // capital libre ($)
    const lossAtStop = position * dist;                // = riskAmount
    const accAfter = capital - lossAtStop;             // cuenta tras la pérdida
    const exposure = position / capital * 100;         // exposición s/ capital (%)
    const maxLev = 1 / dist;                           // apalancamiento donde liq == stop
    const liq = dir === 'long'
      ? entry * (1 - 1 / lev)
      : entry * (1 + 1 / lev);                         // precio de liquidación aprox.

    // Toma de beneficios (opcional).
    let tpValid = false, profit = 0, rr = 0;
    if (tp != null && tp > 0) {
      if (dir === 'long' && tp > entry) { profit = position * (tp - entry) / entry; tpValid = true; }
      if (dir === 'short' && tp < entry) { profit = position * (entry - tp) / entry; tpValid = true; }
      if (tpValid) rr = profit / riskAmount;
    }

    // Estado de riesgo frente a la liquidación.
    const liqBeforeStop = dir === 'long' ? liq >= stop : liq <= stop;
    let status, message;
    const m = RT.fmt;
    if (margin > capital) {
      status = 'danger';
      message = `El margen requerido (<b>${m.money(margin)}</b>) supera tu capital total. ` +
                `Reduce el tamaño de la operación o sube el apalancamiento.`;
    } else if (liqBeforeStop) {
      status = 'danger';
      message = `Apalancamiento demasiado alto: la liquidación (~<b>${m.money(liq)}</b>) ocurriría ` +
                `<b>antes</b> de tu stop. Bájalo a ${m.numX(Math.floor(maxLev))} o menos.`;
    } else if (lev >= maxLev * 0.75) {
      status = 'caution';
      message = `La liquidación (~<b>${m.money(liq)}</b>) queda cerca de tu stop. Con comisiones y ` +
                `funding podrías liquidarte antes. Considera bajar a ~${m.numX(Math.floor(maxLev * 0.6))}.`;
    } else {
      status = 'ok';
      message = `Riesgo controlado: si el stop se ejecuta pierdes <b>${m.money(lossAtStop)}</b> ` +
                `(${m.pct(riskPct)} del capital) y tu cuenta queda en <b>${m.money(accAfter)}</b>. ` +
                `La liquidación (~${m.money(liq)}) está por detrás del stop.`;
    }

    return {
      ok: true, lev, dist, riskAmount, position, qty, margin, free,
      lossAtStop, accAfter, exposure, maxLev, liq, stop,
      tpValid, profit, rr, status, message
    };
  };

  global.RT = RT;
})(window);
