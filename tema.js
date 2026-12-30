/* Aparencia (temas, cores, fontes, estilo terminal, efeitos) e icones. Carrega antes do app para nao piscar. */
(function () {
  'use strict';
  var L = window.PPL;
  function mix(a, b, t) {
    var x = L.hexParaRgb(a), y = L.hexParaRgb(b); if (!x || !y) return a;
    var r = x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); });
    return '#' + r.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  var SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  var MONO = 'ui-monospace,"Cascadia Mono",Menlo,Consolas,"DejaVu Sans Mono","Courier New",monospace';
  // maius: titulos em caixa alta por padrao; soTitulo: larga demais para o texto corrido
  var FONTES = {
    sistema: { nome: 'Monoespaçada do sistema (como o launcher)', css: "ui-monospace,SFMono-Regular,Menlo,monospace,monospace", maius: false },
    sans: { nome: 'Moderna (sistema)', css: SANS, maius: false },
    mono: { nome: 'Monoespaçada (sistema)', css: MONO, maius: true },
    jetbrains: { nome: 'JetBrains Mono', css: '"JetBrains Mono",' + MONO, maius: true },
    fira: { nome: 'Fira Code', css: '"Fira Code",' + MONO, maius: true },
    plex: { nome: 'IBM Plex Mono', css: '"IBM Plex Mono",' + MONO, maius: true },
    sharetech: { nome: 'Share Tech Mono', css: '"Share Tech Mono",' + MONO, maius: true },
    vt323: { nome: 'VT323 (terminal antigo)', css: '"VT323",' + MONO, maius: true },
    typewriter: { nome: 'Special Elite (máquina de escrever)', css: '"Special Elite","Courier New",serif', maius: false },
    orbitron: { nome: 'Orbitron (futurista)', css: '"Orbitron",' + SANS, maius: true },
    bebas: { nome: 'Bebas Neue (rock)', css: '"Bebas Neue","Oswald",Impact,"Arial Narrow",sans-serif', maius: true, esp: '.09em' },
    pixel: { nome: 'Press Start 2P (pixel)', css: '"Press Start 2P",' + MONO, maius: true, soTitulo: true }
  };
  var PROMPTS = {
    linux: { p1: 'yan@pproject:~$', p2: '$ ', p3: '~/' },
    cmd: { p1: 'C:\\PProject>', p2: 'C:\\> ', p3: 'C:\\' }
  };
  function copiar(o) { return JSON.parse(JSON.stringify(o)); }
  function dePreset(k, base) {
    var t = L.TEMAS[k] || L.TEMAS.laranja;
    var c = Object.assign({}, base || {}, { preset: k, acento: t.acento, fundo: t.fundo, fonte: t.fonte, fonteTit: t.fonteTit || '', raio: t.raio, estilo: t.estilo || '', caixa: 'auto' });
    c.fx = L.fxNormalizar(copiar(t.fx || {})); delete c.crt; return c;
  }
  function padrao() { return dePreset('minimal', { escala: 100, neg: false, v: 4 }); }
  function ler() {
    var c = padrao(), s = null;
    try { s = JSON.parse(localStorage.getItem('pp:tema') || 'null'); } catch (e) {}
    if (s && typeof s === 'object' && s.v === 4) {   // tema salvo antes da v3.1 e substituido pelo Minimal
      var fx = s.fx; Object.assign(c, s);
      if (s.crt === true && !fx) { c.fx = L.fxNormalizar({}); c.fx.crt.on = true; }   // tema salvo na v2
      else c.fx = L.fxNormalizar(fx);
      delete c.crt;
    }
    if (c.fonte === 'rock') { c.fonte = 'sans'; c.fonteTit = 'bebas'; }              // nome antigo da v2
    if (!FONTES[c.fonte] || FONTES[c.fonte].soTitulo) c.fonte = 'sans';
    if (c.fonteTit && !FONTES[c.fonteTit]) c.fonteTit = '';
    if (['linux', 'cmd', 'minimal'].indexOf(c.estilo) < 0) c.estilo = '';
    c.v = 4; c.neg = !!c.neg;
    if (['auto', 'sim', 'nao'].indexOf(c.caixa) < 0) c.caixa = 'auto';
    if (!L.hexParaRgb(c.acento)) c.acento = '#ff7a00'; if (!L.hexParaRgb(c.fundo)) c.fundo = '#151515';
    return c;
  }
  function aplicar(c) {
    var r = document.documentElement, claro = L.luminancia(c.fundo) > 0.4, fc = FONTES[c.fonte] || FONTES.sans, ft = FONTES[c.fonteTit || c.fonte] || fc;
    var set = function (k, v) { r.style.setProperty(k, v); };
    var or2 = mix(c.acento, '#000000', 0.25), maius = c.caixa === 'sim' ? true : c.caixa === 'nao' ? false : !!ft.maius;
    set('--bg', c.fundo); set('--or', c.acento); set('--or2', or2);
    set('--on-or2', L.luminancia(or2) > 0.35 ? '#000' : '#fff');
    set('--card', claro ? mix(c.fundo, '#000000', 0.05) : mix(c.fundo, '#ffffff', 0.07));
    set('--hov', claro ? mix(c.fundo, '#000000', 0.11) : mix(c.fundo, '#ffffff', 0.14));
    set('--barra', claro ? mix(c.fundo, '#000000', 0.03) : mix(c.fundo, '#ffffff', 0.035));
    set('--borda', mix(c.fundo, c.acento, claro ? 0.4 : 0.3));
    set('--campo', claro ? '#ffffff' : mix(c.fundo, '#000000', 0.25));
    set('--txt', claro ? '#141414' : '#f2f2f2'); set('--mut', claro ? '#555555' : '#a3a3a3');
    set('--raio', Math.max(0, Math.min(28, +c.raio || 0)) + 'px');
    set('--fonte', fc.css); set('--fonte-tit', ft.css); set('--tit-caixa', maius ? 'uppercase' : 'none'); set('--tit-esp', ft.esp || (maius ? '.06em' : '.02em'));
    var pr = PROMPTS[c.estilo] || { p1: '', p2: '', p3: '' };
    set('--p1', JSON.stringify(pr.p1)); set('--p2', JSON.stringify(pr.p2)); set('--p3', JSON.stringify(pr.p3));
    r.style.fontSize = (16 * (+c.escala || 100) / 100) + 'px';
    if (document.body) {
      document.body.classList.toggle('est-term', c.estilo === 'linux' || c.estilo === 'cmd');
      document.body.classList.toggle('est-min', c.estilo === 'minimal');
      document.body.classList.toggle('neg', !!c.neg);
      document.body.classList.toggle('est-linux', c.estilo === 'linux');
      document.body.classList.toggle('est-cmd', c.estilo === 'cmd');
    }
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', c.fundo);
    if (window.PPFX) window.PPFX.aplicar(c);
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
    calendario: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
    receitas: 'M6 3v8a3 3 0 0 0 3 3v7M9 3v6M12 3v8a3 3 0 0 1-3 3M17 3c-2 2-2 6 0 8v10',
    hobbys: 'M3 20h18M6 20v-6M11 20V8M16 20v-9M21 20V4',
    estudar: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
    compras: 'M3 4h2l2.5 11h10L20 7H6.5M9 20h.01M17 20h.01',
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
    busca: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3',
    tempo: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M3 6l3-3M21 6l-3-3',
    arquivos: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    doc: 'M6 3h9l4 4v14H6zM15 3v4h4',
    imagem: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',
    efeitos: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    terminal: 'M4 5h16v14H4zM7 10l3 2-3 2M12 15h5',
    sinal: 'M12 5v14M5 12h14',
    percent: 'M19 5L5 19M8 7.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM21 16.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
    vida: 'M12 20s-7-4.4-8.5-9A4.8 4.8 0 0 1 12 7.5 4.8 4.8 0 0 1 20.5 11C19 15.6 12 20 12 20z',
    financas: 'M3 6h18v13H3zM3 10h18M15 15h3',
    roles: 'M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10zM12 11.5h.01',
    viagem: 'M3 20l18-8L3 4v6l11 2-11 2z',
    dado: 'M4 4h16v16H4zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
    mais3: 'M12 6h.01M12 12h.01M12 18h.01'
  };
  function icone(nome, tam) {
    var s = document.createElement('span'); s.className = 'ic'; s.setAttribute('aria-hidden', 'true'); tam = tam || 28;
    s.innerHTML = '<svg viewBox="0 0 24 24" width="' + tam + '" height="' + tam + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + (P[nome] || P.sobre) + '"/></svg>';
    return s;
  }
  window.PPT = { ler: ler, aplicar: aplicar, icone: icone, padrao: padrao, dePreset: dePreset, mix: mix, FONTES: FONTES, PROMPTS: PROMPTS, copiar: copiar };
  aplicar(ler());
})();
