/* Aparencia (temas, cores, fonte, efeito CRT) e icones. Carrega antes do app para nao piscar. */
(function () {
  'use strict';
  var L = window.PPL;
  function mix(a, b, t) {
    var x = L.hexParaRgb(a), y = L.hexParaRgb(b); if (!x || !y) return a;
    var r = x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); });
    return '#' + r.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  var FONTES = {
    sans: { corpo: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', tit: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', maius: false },
    mono: { corpo: 'ui-monospace,"Cascadia Mono",Menlo,Consolas,"DejaVu Sans Mono","Courier New",monospace', tit: 'ui-monospace,"Cascadia Mono",Menlo,Consolas,"DejaVu Sans Mono","Courier New",monospace', maius: true },
    rock: { corpo: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', tit: '"Bebas Neue","Oswald",Impact,Haettenschweiler,"Arial Narrow Bold","Roboto Condensed",sans-serif-condensed,sans-serif', maius: true }
  };
  function padrao() { return Object.assign({ preset: 'laranja', escala: 100 }, L.TEMAS.laranja); }
  function ler() {
    var c = padrao();
    try { var s = JSON.parse(localStorage.getItem('pp:tema') || 'null'); if (s && typeof s === 'object') Object.assign(c, s); } catch (e) {}
    if (!L.hexParaRgb(c.acento)) c.acento = '#ff7a00'; if (!L.hexParaRgb(c.fundo)) c.fundo = '#151515';
    return c;
  }
  function aplicar(c) {
    var r = document.documentElement, claro = L.luminancia(c.fundo) > 0.4, f = FONTES[c.fonte] || FONTES.sans;
    var set = function (k, v) { r.style.setProperty(k, v); };
    var or2 = mix(c.acento, '#000000', 0.25);
    set('--bg', c.fundo); set('--or', c.acento); set('--or2', or2);
    set('--on-or2', L.luminancia(or2) > 0.35 ? '#000' : '#fff');
    set('--card', claro ? mix(c.fundo, '#000000', 0.05) : mix(c.fundo, '#ffffff', 0.07));
    set('--hov', claro ? mix(c.fundo, '#000000', 0.11) : mix(c.fundo, '#ffffff', 0.14));
    set('--barra', claro ? mix(c.fundo, '#000000', 0.03) : mix(c.fundo, '#ffffff', 0.035));
    set('--borda', mix(c.fundo, c.acento, claro ? 0.4 : 0.3));
    set('--campo', claro ? '#ffffff' : mix(c.fundo, '#000000', 0.25));
    set('--txt', claro ? '#141414' : '#f2f2f2'); set('--mut', claro ? '#555555' : '#a3a3a3');
    set('--raio', Math.max(0, Math.min(28, +c.raio || 0)) + 'px');
    set('--fonte', f.corpo); set('--fonte-tit', f.tit); set('--tit-caixa', f.maius ? 'uppercase' : 'none'); set('--tit-esp', c.fonte === 'rock' ? '.09em' : (f.maius ? '.06em' : '.02em'));
    r.style.fontSize = (16 * (+c.escala || 100) / 100) + 'px';
    if (document.body) document.body.classList.toggle('crt', !!c.crt);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', c.fundo);
  }
  // ---------- icones (tracos simples, herdam a cor do texto) ----------
  var P = {
    inicio: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    prod: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
    musica: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    mais: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    tarefas: 'M9 6h11M9 12h11M9 18h11M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5',
    agenda: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
    habitos: 'M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z',
    treino: 'M6 7v10M3 10v4M18 7v10M21 10v4M6 12h12',
    diario: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14',
    pomodoro: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 1.5M9 2h6',
    contagem: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9',
    notas: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h6M9 16h6',
    calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
    metronomo: 'M8 21h8l-2.5-17h-3zM12 16l4-8M10 11h4',
    afinador: 'M3 17a9 9 0 0 1 18 0M12 17l4-7M12 17h.01M5 17h2M17 17h2',
    cifras: 'M5 3h10l4 4v14H5zM15 3v4h4M9 12h6M9 16h4',
    backup: 'M12 3v12M7 10l5 5 5-5M4 20h16',
    instalar: 'M7 2h10v20H7zM11 18h2',
    sobre: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8h.01M12 11v5',
    aparencia: 'M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.5-2-.6-1.3.3-2.5 1.7-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3zM7.5 11h.01M10 7h.01M14 7h.01M17 10h.01',
    estrela: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    alarme: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M3 6l3-3M21 6l-3-3',
    busca: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3'
  };
  function icone(nome, tam) {
    var s = document.createElement('span'); s.className = 'ic'; s.setAttribute('aria-hidden', 'true'); tam = tam || 28;
    s.innerHTML = '<svg viewBox="0 0 24 24" width="' + tam + '" height="' + tam + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + (P[nome] || P.sobre) + '"/></svg>';
    return s;
  }
  window.PPT = { ler: ler, aplicar: aplicar, icone: icone, padrao: padrao, mix: mix, FONTES: FONTES };
  aplicar(ler());
})();
