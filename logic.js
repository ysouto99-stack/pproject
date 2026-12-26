/* P Project (celular) - logica pura, sem tela. Testada em Node. */
(function (root) {
  'use strict';
  var SUST = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  var BEMOL = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];

  var Notas = {
    SUST: SUST,
    freq: function (midi, a4) { return (a4 || 440) * Math.pow(2, (midi - 69) / 12); },
    midiFrac: function (f, a4) { return 69 + 12 * Math.log2(f / (a4 || 440)); },
    cents: function (f, alvo) { return 1200 * Math.log2(f / alvo); },
    nome: function (m) { return SUST[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); },
    semOitava: function (m) { return SUST[((m % 12) + 12) % 12]; },
    parse: function (s) {
      var m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec((s || '').trim());
      if (!m) return null;
      var base = { A: 9, B: 11, C: 0, D: 2, E: 4, F: 5, G: 7 }[m[1].toUpperCase()];
      if (m[2] === '#') base++; else if (m[2] === 'b') base--;
      var midi = (parseInt(m[3], 10) + 1) * 12 + base;
      return midi >= 0 && midi <= 127 ? midi : null;
    }
  };

  function A(inst, nome, notas) {
    var c = [];
    (notas || '').split(/\s+/).forEach(function (t) { if (t) { var m = Notas.parse(t); if (m !== null) c.push(m); } });
    return { inst: inst, nome: nome, cordas: c };
  }
  var V = 'Violão / Guitarra', B = 'Baixo', U = 'Ukulele', O = 'Outros';
  var AFINACOES = [
    A(V, 'Padrão', 'E2 A2 D3 G3 B3 E4'), A(V, 'Drop D', 'D2 A2 D3 G3 B3 E4'), A(V, 'Drop C', 'C2 G2 C3 F3 A3 D4'),
    A(V, 'Meio tom abaixo (Eb)', 'D#2 G#2 C#3 F#3 A#3 D#4'), A(V, 'Um tom abaixo (D)', 'D2 G2 C3 F3 A3 D4'),
    A(V, 'DADGAD', 'D2 A2 D3 G3 A3 D4'), A(V, 'Open G', 'D2 G2 D3 G3 B3 D4'), A(V, 'Open D', 'D2 A2 D3 F#3 A3 D4'),
    A(V, 'Open E', 'E2 B2 E3 G#3 B3 E4'), A(V, 'Open C', 'C2 G2 C3 G3 C4 E4'), A(V, '7 cordas', 'B1 E2 A2 D3 G3 B3 E4'),
    A(B, 'Padrão (4 cordas)', 'E1 A1 D2 G2'), A(B, 'Drop D', 'D1 A1 D2 G2'), A(B, 'Meio tom abaixo (Eb)', 'D#1 G#1 C#2 F#2'),
    A(B, '5 cordas', 'B0 E1 A1 D2 G2'), A(B, '6 cordas', 'B0 E1 A1 D2 G2 C3'),
    A(U, 'Padrão (GCEA)', 'G4 C4 E4 A4'), A(U, 'Barítono (DGBE)', 'D3 G3 B3 E4'),
    A(O, 'Cavaquinho (DGBD)', 'D3 G3 B3 D4'), A(O, 'Violino (GDAE)', 'G3 D4 A4 E5'), A(O, 'Cromático (qualquer nota)', '')
  ];

  // corda mais proxima (ou nota mais proxima no cromatico)
  function resolver(freq, afin, a4, fixa) {
    if (!(freq > 0)) return null;
    a4 = a4 || 440;
    if (!afin || !afin.cordas.length) {
      var fr = Notas.midiFrac(freq, a4), m = Math.round(fr);
      return { corda: -1, midi: m, freq: freq, alvo: Notas.freq(m, a4), cents: (fr - m) * 100 };
    }
    var melhor = -1, menor = Infinity;
    for (var i = 0; i < afin.cordas.length; i++) {
      if (fixa != null && fixa >= 0 && i !== fixa) continue;
      var c = Math.abs(Notas.cents(freq, Notas.freq(afin.cordas[i], a4)));
      if (c < menor) { menor = c; melhor = i; }
    }
    var alvo = Notas.freq(afin.cordas[melhor], a4);
    return { corda: melhor, midi: afin.cordas[melhor], freq: freq, alvo: alvo, cents: Notas.cents(freq, alvo) };
  }

  function rms(x, n) { var s = 0; n = n || x.length; for (var i = 0; i < n; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, n)); }
  // YIN
  function detectar(x, taxa, fmin, fmax) {
    var n = x.length, w = n >> 1;
    var tmax = Math.min(w - 2, Math.floor(taxa / fmin)), tmin = Math.max(2, Math.floor(taxa / fmax));
    if (tmax <= tmin + 2) return 0;
    var d = new Float64Array(tmax + 2);
    for (var tau = 1; tau <= tmax + 1 && tau < w; tau++) {
      var s = 0;
      for (var j = 0; j < w; j++) { var dif = x[j] - x[j + tau]; s += dif * dif; }
      d[tau] = s;
    }
    var dn = new Float64Array(tmax + 2); dn[0] = 1; var acum = 0;
    for (var t = 1; t <= tmax + 1; t++) { acum += d[t]; dn[t] = acum <= 0 ? 1 : d[t] * t / acum; }
    var achado = -1;
    for (var k = tmin; k <= tmax; k++) {
      if (dn[k] < 0.15) { while (k + 1 <= tmax && dn[k + 1] < dn[k]) k++; achado = k; break; }
    }
    if (achado < 0) {
      var g = tmin; for (var q = tmin; q <= tmax; q++) if (dn[q] < dn[g]) g = q;
      if (dn[g] > 0.3) return 0; achado = g;
    }
    var mt = achado;
    if (achado > 1 && achado < tmax) {
      var s0 = dn[achado - 1], s1 = dn[achado], s2 = dn[achado + 1], den = 2 * (2 * s1 - s2 - s0);
      if (Math.abs(den) > 1e-12) mt = achado + (s2 - s0) / den;
    }
    return taxa / mt;
  }

  // ---------- acordes ----------
  var TOKEN = /^([A-G][#b]?)([mMsuadijgn0-9#b+\-\(\)°ºø]*)(?:\/([A-G][#b]?))?$/;
  var NEUTROS = ['|', '||', '/', '-', 'x2', 'x3', 'x4', '2x', '3x', '4x', '(2x)', '(3x)', '(4x)', '...', '—'];
  function ehAcorde(t) { return TOKEN.test(t); }
  function linhaDeAcordes(l) {
    var ts = (l || '').split(/[ \t]+/).filter(function (t) { return t; });
    if (!ts.length) return false;
    var n = 0;
    for (var i = 0; i < ts.length; i++) {
      if (TOKEN.test(ts[i])) { n++; continue; }
      if (NEUTROS.indexOf(ts[i].toLowerCase()) >= 0) continue;
      if (i === 0 && ts.length > 1 && /:$/.test(ts[i])) continue;
      return false;
    }
    return n > 0;
  }
  function semitom(r) {
    var b = { A: 9, B: 11, C: 0, D: 2, E: 4, F: 5, G: 7 }[r[0]], n = b;
    if (r.length > 1) n += r[1] === '#' ? 1 : -1;
    return ((n % 12) + 12) % 12;
  }
  function nomeRaiz(n, orig) {
    n = ((n % 12) + 12) % 12;
    var bemol = orig.length > 1 ? orig[1] === 'b' : (n === 3 || n === 8 || n === 10);
    return bemol ? BEMOL[n] : SUST[n];
  }
  function transporAcorde(a, st) {
    var m = TOKEN.exec(a); if (!m) return a;
    var r = nomeRaiz(semitom(m[1]) + st, m[1]) + m[2];
    if (m[3]) r += '/' + nomeRaiz(semitom(m[3]) + st, m[3]);
    return r;
  }
  function transporLinha(l, st) {
    var out = '', re = /\S+/g, m;
    while ((m = re.exec(l))) {
      var t = TOKEN.test(m[0]) ? transporAcorde(m[0], st) : m[0];
      if (out.length < m.index) out += ' '.repeat(m.index - out.length);
      else if (out.length > 0 && out[out.length - 1] !== ' ') out += ' ';
      out += t;
    }
    return out;
  }
  function transpor(texto, st) {
    if (st % 12 === 0) return texto;
    var ls = texto.replace(/\r\n/g, '\n').split('\n');
    for (var i = 0; i < ls.length; i++) {
      if (/\[[^\]]+\]/.test(ls[i]))
        ls[i] = ls[i].replace(/\[([^\]]+)\]/g, function (all, c) { return TOKEN.test(c) ? '[' + transporAcorde(c, st) + ']' : all; });
      else if (linhaDeAcordes(ls[i])) ls[i] = transporLinha(ls[i], st);
    }
    return ls.join('\n');
  }

  // ---------- tap tempo ----------
  function Tap() { this.t = []; }
  Tap.prototype.add = function (ms) {
    if (this.t.length && ms - this.t[this.t.length - 1] > 2500) this.t = [];
    this.t.push(ms); if (this.t.length > 6) this.t.shift();
    if (this.t.length < 2) return 0;
    var media = (this.t[this.t.length - 1] - this.t[0]) / (this.t.length - 1) / 1000;
    return Math.max(30, Math.min(300, Math.round(60 / media)));
  };

  // ---------- datas ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dia(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function paraData(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function diasEntre(a, b) { return Math.round((paraData(dia(b)) - paraData(dia(a))) / 86400000); }
  function quandoPrazo(prazo, hoje) {
    var d = diasEntre(hoje, paraData(prazo)); if (d < -1) return 'atrasada ' + (-d) + ' dias'; if (d === -1) return 'atrasada 1 dia';
    if (d === 0) return 'hoje'; if (d === 1) return 'amanhã'; return 'em ' + d + ' dias';
  }

  // ---------- habitos ----------
  // marcas: { idHabito: ['2026-12-01', ...] }; devolve sequencia de dias seguidos terminando hoje (ou ontem)
  function sequencia(diasMarcados, hoje) {
    var set = {}; (diasMarcados || []).forEach(function (d) { set[d] = 1; });
    var d = new Date(hoje.getTime()), n = 0;
    if (!set[dia(d)]) d.setDate(d.getDate() - 1);
    while (set[dia(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- ics ----------
  function lerIcs(txt) {
    var ls = txt.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n'), ev = [], cur = null, rep = 0;
    function dt(v) {
      var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(v); if (!m) return null;
      return { d: m[1] + '-' + m[2] + '-' + m[3], h: m[4] ? m[4] + ':' + m[5] : '' };
    }
    function un(s) { return s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\'); }
    ls.forEach(function (l) {
      if (l === 'BEGIN:VEVENT') cur = { titulo: '', data: '', hora: '', local: '', rrule: false };
      else if (l === 'END:VEVENT' && cur) { if (cur.rrule) rep++; else if (cur.data && cur.titulo) ev.push({ titulo: cur.titulo, data: cur.data, hora: cur.hora, local: cur.local }); cur = null; }
      else if (cur) {
        var i = l.indexOf(':'); if (i < 0) return;
        var k = l.substring(0, i).split(';')[0].toUpperCase(), v = l.substring(i + 1);
        if (k === 'SUMMARY') cur.titulo = un(v); else if (k === 'LOCATION') cur.local = un(v);
        else if (k === 'RRULE') cur.rrule = true;
        else if (k === 'DTSTART') { var x = dt(v); if (x) { cur.data = x.d; cur.hora = x.h; } }
      }
    });
    return { eventos: ev, repetidos: rep };
  }

  // ---------- calculadora ----------
  function calcular(expr) {
    var s = (expr || '').toLowerCase().replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, ' ').trim();
    var m;
    if ((m = /^([\d.]+) ?% de ([\d.]+)$/.exec(s))) return +m[1] / 100 * +m[2];
    if ((m = /^([\d.]+) ?([+-]) ?([\d.]+) ?%$/.exec(s))) return +m[1] * (1 + (m[2] === '+' ? 1 : -1) * +m[3] / 100);
    if (!/^[\d.+\-*/() ^]+$/.test(s) || s === '') return NaN;
    try { var r = Function('"use strict";return (' + s.replace(/\^/g, '**') + ')')(); return typeof r === 'number' && isFinite(r) ? r : NaN; } catch (e) { return NaN; }
  }
  var UNIDADES = {
    'Comprimento': { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, 'in': 0.0254 },
    'Peso': { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523125, t: 1000 },
    'Volume': { l: 1, ml: 0.001, 'm³': 1000, gal: 3.785411784, 'copo (250ml)': 0.25 }
  };
  function converter(cat, v, de, para) {
    if (cat === 'Temperatura') {
      var c = de === '°C' ? v : de === '°F' ? (v - 32) * 5 / 9 : v - 273.15;
      return para === '°C' ? c : para === '°F' ? c * 9 / 5 + 32 : c + 273.15;
    }
    var t = UNIDADES[cat]; return v * t[de] / t[para];
  }


  // ---------- afinador guiado (corda a corda) ----------
  // alimenta com os cents da leitura (ou null se nao ha som); corda conta como afinada
  // depois de ficar dentro de +-tol cents por "seg" milissegundos seguidos.
  function Guia(n, tol, seg) { this.n = n; this.tol = tol == null ? 5 : tol; this.seg = seg || 1000; this.feitas = []; for (var i = 0; i < n; i++) this.feitas.push(false); this.idx = 0; this.desde = 0; }
  Guia.prototype.pronto = function () { return this.idx >= this.n; };
  Guia.prototype.reiniciar = function () { for (var i = 0; i < this.n; i++) this.feitas[i] = false; this.idx = 0; this.desde = 0; };
  Guia.prototype.pular = function () { this.desde = 0; if (this.idx < this.n) this.idx++; };
  Guia.prototype.ir = function (i) { if (i >= 0 && i < this.n) { this.idx = i; this.desde = 0; this.feitas[i] = false; } };
  // devolve 'afinada' quando a corda atual acaba de ser concluida
  Guia.prototype.alimentar = function (cents, agora) {
    if (this.pronto()) return null;
    if (cents == null || Math.abs(cents) > this.tol) { this.desde = 0; return null; }
    if (!this.desde) this.desde = agora;
    if (agora - this.desde >= this.seg) { this.feitas[this.idx] = true; this.idx++; this.desde = 0; return 'afinada'; }
    return null;
  };
  Guia.prototype.progresso = function (agora) { return this.desde ? Math.min(1, (agora - this.desde) / this.seg) : 0; };
  // numero da corda como o musico fala: a mais aguda e a 1
  function numeroCorda(i, total) { return total - i; }

  // ---------- alarme e lembretes ----------
  function enc(s) { return encodeURIComponent(s); }
  function intentAlarme(hora, min, msg) {
    return 'intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=' + (hora | 0) + ';i.android.intent.extra.alarm.MINUTES=' + (min | 0) +
      ';S.android.intent.extra.alarm.MESSAGE=' + enc(msg || 'P Project') + ';end';
  }
  function intentTimer(segundos, msg) {
    return 'intent:#Intent;action=android.intent.action.SET_TIMER;i.android.intent.extra.alarm.LENGTH=' + Math.max(1, Math.round(segundos)) +
      ';S.android.intent.extra.alarm.MESSAGE=' + enc(msg || 'P Project') + ';end';
  }
  var intentMostrarAlarmes = 'intent:#Intent;action=android.intent.action.SHOW_ALARMS;end';
  // data 'AAAA-MM-DD', hora 'HH:MM' (ou ''), duracao em minutos; sem hora vira evento de dia inteiro
  function linkAgenda(titulo, data, hora, duracaoMin, detalhes) {
    var d = String(data).replace(/-/g, ''), datas;
    if (hora) {
      var ini = new Date(+data.slice(0, 4), +data.slice(5, 7) - 1, +data.slice(8, 10), +hora.slice(0, 2), +hora.slice(3, 5)), fim = new Date(ini.getTime() + (duracaoMin || 30) * 60000);
      var f = function (x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00'; };
      datas = f(ini) + '/' + f(fim);
    } else {
      var p = paraData(data), q = new Date(p.getTime()); q.setDate(q.getDate() + 1);
      datas = d + '/' + dia(q).replace(/-/g, '');
    }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + enc(titulo) + '&dates=' + datas + (detalhes ? '&details=' + enc(detalhes) : '');
  }

  // ---------- cores (aparencia) ----------
  function hexParaRgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null; var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function luminancia(h) { var c = hexParaRgb(h); if (!c) return 0; var l = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; }
  function contraste(a, b) { var x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  var TEMAS = {
    laranja: { nome: 'Laranja', acento: '#ff7a00', fundo: '#151515', fonte: 'sans', raio: 14, crt: false },
    hacker: { nome: 'Hacker', acento: '#00ff66', fundo: '#050a06', fonte: 'mono', raio: 3, crt: true },
    rock: { nome: 'Rock', acento: '#e11d2e', fundo: '#0b0b0b', fonte: 'rock', raio: 4, crt: false },
    neon: { nome: 'Neon', acento: '#22e5ff', fundo: '#0a0a18', fonte: 'sans', raio: 10, crt: false }
  };

  var api = { Notas: Notas, AFINACOES: AFINACOES, parseAfinacao: A, resolver: resolver, rms: rms, detectar: detectar,
    ehAcorde: ehAcorde, linhaDeAcordes: linhaDeAcordes, transpor: transpor, transporAcorde: transporAcorde, Tap: Tap,
    dia: dia, paraData: paraData, diasEntre: diasEntre, quandoPrazo: quandoPrazo, sequencia: sequencia, lerIcs: lerIcs,
    calcular: calcular, converter: converter, UNIDADES: UNIDADES,
    Guia: Guia, numeroCorda: numeroCorda, intentAlarme: intentAlarme, intentTimer: intentTimer, intentMostrarAlarmes: intentMostrarAlarmes, linkAgenda: linkAgenda,
    hexParaRgb: hexParaRgb, luminancia: luminancia, contraste: contraste, TEMAS: TEMAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PPL = api;
})(typeof self !== 'undefined' ? self : this);
