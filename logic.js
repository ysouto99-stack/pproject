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

  // ---------- calculadora simples (sem eval; % estilo celular: 200 + 10% = 220) ----------
  function calcSimples(expr) {
    var s = String(expr == null ? '' : expr).replace(/,/g, '.').replace(/×|x|X/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
    if (!s) return NaN;
    var toks = [], i = 0, m;
    while (i < s.length) {
      m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (m) { toks.push({ n: parseFloat(m[1]) }); i += m[1].length; continue; }
      if ('+-*/()%'.indexOf(s[i]) >= 0) { toks.push({ o: s[i] }); i++; continue; }
      return NaN;
    }
    var p = 0, bad = false;
    function pk() { return toks[p]; }
    function op(c) { var t = toks[p]; if (t && t.o === c) { p++; return true; } return false; }
    function fator() {
      if (op('-')) { var u = fator(); return { v: -u.v, pct: false }; }
      if (op('+')) return fator();
      var r, t = pk();
      if (!t) { bad = true; return { v: NaN, pct: false }; }
      if (t.n !== undefined) { p++; r = { v: t.n, pct: false }; }
      else if (op('(')) { r = expr2(); if (!op(')')) bad = true; r = { v: r.v, pct: false }; }
      else { bad = true; p++; return { v: NaN, pct: false }; }
      while (op('%')) r = { v: r.v / 100, pct: true };
      return r;
    }
    function termo() {
      var a = fator(), n = 1;
      for (;;) {
        var t = pk();
        if (t && (t.o === '*' || t.o === '/')) {
          p++; var b = fator(); n++;
          a = { v: t.o === '*' ? a.v * b.v : (b.v === 0 ? NaN : a.v / b.v), pct: false };
        } else break;
      }
      return a;
    }
    function expr2() {
      var a = termo();
      for (;;) {
        var t = pk();
        if (t && (t.o === '+' || t.o === '-')) {
          p++; var b = termo(), bv = b.pct ? a.v * b.v : b.v;
          a = { v: t.o === '+' ? a.v + bv : a.v - bv, pct: false };
        } else break;
      }
      return a;
    }
    var r = expr2();
    if (bad || p < toks.length) return NaN;
    return isFinite(r.v) ? r.v : NaN;
  }
  // grade do mes: 6 semanas x 7 dias (domingo primeiro); null fora do mes
  function calGrade(ano, mes) {
    var primeiro = new Date(ano, mes, 1).getDay(), n = new Date(ano, mes + 1, 0).getDate(), g = [], sem = [], d;
    for (d = 0; d < primeiro; d++) sem.push(null);
    for (d = 1; d <= n; d++) { sem.push(d); if (sem.length === 7) { g.push(sem); sem = []; } }
    if (sem.length) { while (sem.length < 7) sem.push(null); g.push(sem); }
    return g;
  }

  // ---------- hobbys ----------
  function _iso(d) { return d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1) + '-' + (d.getDate() < 10 ? '0' : '') + d.getDate(); }
  function inicioSemana(data) { var d = new Date(data + 'T12:00:00'), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return _iso(d); }   // segunda-feira
  // valor de uma sessao na medida: 'tempo' (min), 'qtd' ou 'sessoes'
  function _val(x, medida) { return medida === 'tempo' ? (+x.min || 0) : medida === 'qtd' ? (+x.qtd || 0) : 1; }
  function hobbySemanas(sessoes, n, medida, hojeIso) {
    var ini = inicioSemana(hojeIso), out = [], i;
    for (i = n - 1; i >= 0; i--) { var d = new Date(ini + 'T12:00:00'); d.setDate(d.getDate() - 7 * i); out.push({ ini: _iso(d), v: 0 }); }
    (sessoes || []).forEach(function (x) { var w = inicioSemana(x.data); out.forEach(function (o) { if (o.ini === w) o.v += _val(x, medida); }); });
    return out;
  }
  function sequenciaDias(datas, hojeIso) {
    var set = {}, n = 0, d = new Date(hojeIso + 'T12:00:00'); (datas || []).forEach(function (x) { set[x] = 1; });
    if (!set[_iso(d)]) d.setDate(d.getDate() - 1);
    while (set[_iso(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- v3.4: prazos, sequencia, PDF simples ----------
  function faltam(prazo, hojeDt) {
    var d = diasEntre(hojeDt, paraData(prazo));
    if (d < -1) return 'atrasada ' + (-d) + ' dias'; if (d === -1) return 'atrasada 1 dia';
    if (d === 0) return 'vence hoje'; if (d === 1) return 'falta 1 dia'; return 'faltam ' + d + ' dias';
  }
  function grupoPrazo(prazo, hojeDt) {   // para agrupar tarefas
    if (!prazo) return 'sem'; var d = diasEntre(hojeDt, paraData(prazo));
    return d < 0 ? 'atrasadas' : d === 0 ? 'hoje' : d <= 7 ? 'semana' : 'depois';
  }
  function melhorSequencia(dias) {
    var u = {}, k; (dias || []).forEach(function (d) { u[d] = 1; }); var ord = Object.keys(u).sort(), best = 0, cur = 0, prev = null;
    for (k = 0; k < ord.length; k++) { cur = (prev && diasEntre(paraData(prev), paraData(ord[k])) === 1) ? cur + 1 : 1; if (cur > best) best = cur; prev = ord[k]; }
    return best;
  }
  var _W = { 32: 278, 33: 278, 34: 355, 35: 556, 36: 556, 37: 889, 38: 667, 39: 191, 40: 333, 41: 333, 42: 389, 43: 584, 44: 278, 45: 333, 46: 278, 47: 278, 58: 278, 59: 278, 60: 584, 61: 584, 62: 584, 63: 556, 64: 1015, 91: 278, 92: 278, 93: 278, 94: 469, 95: 556, 96: 333, 123: 334, 124: 260, 125: 334, 126: 584 };
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (c, i) { _W[65 + i] = [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611][i]; });
  'abcdefghijklmnopqrstuvwxyz'.split('').forEach(function (c, i) { _W[97 + i] = [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500][i]; });
  for (var _d = 48; _d <= 57; _d++) _W[_d] = 556;
  function _latin1(t) {
    var mapa = { '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2026': '...', '\u2022': '-', '\u2610': '[ ]', '\u2611': '[x]', '\u2212': '-', '\u00d7': 'x', '\t': '    ' };
    var o = ''; for (var i = 0; i < t.length; i++) { var c = t[i], cc = t.charCodeAt(i); if (mapa[c] !== undefined) o += mapa[c]; else if (cc === 10 || (cc >= 32 && cc <= 126) || (cc >= 160 && cc <= 255)) o += c; else if (cc >= 0xD800 && cc <= 0xDFFF) { /* emoji: ignora */ } else o += '?'; }
    return o;
  }
  function _larg(t, tam) {
    var w = 0; for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i), base = _W[c]; if (base === undefined) { var n = t[i].normalize('NFD').charCodeAt(0); base = _W[n] || 556; } w += base; } return w * tam / 1000;
  }
  function _quebrar(t, tam, max) {
    if (!t) return ['']; var pal = t.split(' '), lin = [], at = '';
    pal.forEach(function (p) {
      var teste = at ? at + ' ' + p : p;
      if (_larg(teste, tam) <= max) { at = teste; return; }
      if (at) { lin.push(at); at = ''; }
      while (_larg(p, tam) > max) { var k = p.length; while (k > 1 && _larg(p.slice(0, k), tam) > max) k--; lin.push(p.slice(0, k)); p = p.slice(k); }
      at = p;
    });
    lin.push(at); return lin;
  }
  // texto: linhas; "# " = titulo grande, "## " = subtitulo em negrito, resto = corpo. Devolve Uint8Array de um PDF A4.
  function pdfTexto(texto) {
    var M = 56, W = 595, H = 842, util = W - 2 * M, paginas = [[]], y = H - M, ent = _latin1(String(texto)).split('\n');
    ent.forEach(function (ln) {
      var est = 'p', tam = 11, lead = 15, f = 'F1';
      if (ln.indexOf('# ') === 0) { est = 'h1'; tam = 17; lead = 24; f = 'F2'; ln = ln.slice(2); } else if (ln.indexOf('## ') === 0) { est = 'h2'; tam = 12; lead = 17; f = 'F2'; ln = ln.slice(3); }
      var sangria = 0, m = /^(\s+)/.exec(ln); if (m) { sangria = Math.min(6, m[1].length) * 5; ln = ln.trim(); }
      var partes = _quebrar(ln, tam, util - sangria);
      if (est === 'h1' && paginas[paginas.length - 1].length && y < H - M - 60) y -= 8;
      partes.forEach(function (p) {
        if (y - lead < M) { paginas.push([]); y = H - M; }
        y -= lead; if (p) paginas[paginas.length - 1].push({ f: f, tam: tam, x: M + sangria, y: y, t: p });
      });
    });
    var objs = [], off = [], pos = 0, out = '';
    function add(s) { objs.push(s); }
    var n = paginas.length, idPag = function (i) { return 5 + i * 2; }, idCont = function (i) { return 6 + i * 2; };
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add('<< /Type /Pages /Kids [' + paginas.map(function (_, i) { return idPag(i) + ' 0 R'; }).join(' ') + '] /Count ' + n + ' >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    paginas.forEach(function (pg, i) {
      var c = pg.map(function (l) { return 'BT /' + l.f + ' ' + l.tam + ' Tf ' + l.x + ' ' + l.y.toFixed(1) + ' Td (' + l.t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ') Tj ET'; }).join('\n');
      add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + idCont(i) + ' 0 R >>');
      add('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream');
    });
    out = '%PDF-1.4\n'; pos = out.length;
    objs.forEach(function (o, i) { off.push(pos); var b = (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; out += b; pos += b.length; });
    var xr = pos; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join('');
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    var u = new Uint8Array(out.length); for (var k = 0; k < out.length; k++) u[k] = out.charCodeAt(k) & 255; return u;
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
  // ---------- temas e efeitos ----------
  var FX_CHAVES = ['crt', 'matrix', 'glitch', 'flicker', 'grain', 'vinheta', 'neon', 'varredura', 'cursor', 'boot'];
  var FX_VALOR = { crt: 60, matrix: 40, glitch: 50, flicker: 30, grain: 35, vinheta: 50, neon: 50, varredura: 40 };   // cursor e boot so liga/desliga
  function fxNormalizar(fx) {
    var o = {};
    FX_CHAVES.forEach(function (k) {
      var s = (fx && fx[k]) || {}; o[k] = { on: !!s.on };
      if (k in FX_VALOR) o[k].v = (typeof s.v === 'number' && isFinite(s.v)) ? Math.max(0, Math.min(100, Math.round(s.v))) : FX_VALOR[k];
    });
    return o;
  }
  function lig(v) { return { on: true, v: v }; }
  var TEMAS = {
    minimal: { nome: 'Minimal', acento: '#ffffff', fundo: '#000000', fonte: 'sistema', raio: 0, estilo: 'minimal', fx: {} },
    laranja: { nome: 'Laranja', acento: '#ff7a00', fundo: '#151515', fonte: 'sans', raio: 14, estilo: '', fx: {} },
    hacker: { nome: 'Hacker', acento: '#00ff66', fundo: '#050a06', fonte: 'mono', raio: 3, estilo: '', fx: { crt: lig(60) } },
    rock: { nome: 'Rock', acento: '#e11d2e', fundo: '#0b0b0b', fonte: 'sans', fonteTit: 'bebas', raio: 4, estilo: '', fx: {} },
    neon: { nome: 'Neon', acento: '#22e5ff', fundo: '#0a0a18', fonte: 'sans', raio: 10, estilo: '', fx: {} },
    matrix: { nome: 'Matrix', acento: '#00ff41', fundo: '#000000', fonte: 'jetbrains', raio: 2, estilo: '', fx: { matrix: lig(35), crt: lig(40), cursor: { on: true } } },
    ambar: { nome: 'Âmbar (monitor antigo)', acento: '#ffb000', fundo: '#0d0800', fonte: 'vt323', raio: 2, estilo: '', fx: { crt: lig(55), vinheta: lig(40), flicker: lig(20), cursor: { on: true } } },
    linux: { nome: 'Terminal Linux', acento: '#4af626', fundo: '#0b0b0b', fonte: 'jetbrains', raio: 0, estilo: 'linux', fx: { cursor: { on: true } } },
    cmd: { nome: 'Prompt de comando', acento: '#cccccc', fundo: '#0c0c0c', fonte: 'plex', raio: 0, estilo: 'cmd', fx: { cursor: { on: true } } },
    synthwave: { nome: 'Synthwave', acento: '#ff2bd6', fundo: '#120726', fonte: 'sans', fonteTit: 'orbitron', raio: 8, estilo: '', fx: { neon: lig(60), vinheta: lig(35) } },
    papel: { nome: 'Papel (claro)', acento: '#b3261e', fundo: '#f4efe6', fonte: 'sans', raio: 10, estilo: '', fx: {} }
  };

  // ---------- arquivos (pastas e itens; so a parte de dados) ----------
  function semAcento(s) { s = String(s == null ? '' : s).toLowerCase(); try { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return s; } }
  function arqPadrao() {
    return { pastas: [{ id: 'psicologia', nome: 'Psicologia', pai: null }, { id: 'documentos', nome: 'Documentos', pai: null }, { id: 'geral', nome: 'Geral', pai: null }], itens: [] };
  }
  function arqPasta(d, id) { for (var i = 0; i < d.pastas.length; i++) if (d.pastas[i].id === id) return d.pastas[i]; return null; }
  function arqCaminho(d, id) {
    var nomes = [], guarda = 0, p;
    while (id && guarda++ < 60) { p = arqPasta(d, id); if (!p) break; nomes.unshift(p.nome); id = p.pai; }
    return nomes;
  }
  function arqDescendentes(d, id) {
    var out = [id], i = 0;
    while (i < out.length) { d.pastas.forEach(function (p) { if (p.pai === out[i] && out.indexOf(p.id) < 0) out.push(p.id); }); i++; }
    return out;
  }
  function arqPodeMover(d, id, destino) {   // pasta so vai para fora de si mesma e de suas filhas
    if (id === destino) return false;
    return arqDescendentes(d, id).indexOf(destino) < 0;
  }
  function arqBuscar(d, q, raiz) {
    q = semAcento(q).trim(); var r = { pastas: [], itens: [] }; if (!q) return r;
    var ids = raiz ? arqDescendentes(d, raiz) : null;
    d.pastas.forEach(function (p) { if (p.id !== raiz && (!ids || ids.indexOf(p.id) >= 0) && semAcento(p.nome).indexOf(q) >= 0) r.pastas.push({ pasta: p, caminho: arqCaminho(d, p.pai).join(' › ') }); });
    d.itens.forEach(function (it) {
      if (ids && ids.indexOf(it.pasta) < 0) return;
      if (semAcento(it.nome + ' ' + (it.url || '')).indexOf(q) >= 0) r.itens.push({ item: it, caminho: arqCaminho(d, it.pasta).join(' › ') });
    });
    return r;
  }
  function arqNomeSeguro(s) { return String(s || '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').trim() || 'arquivo'; }
  function arqNomeUnico(nomes, nome) {   // 'a.pdf' -> 'a (2).pdf' se ja existir
    var usados = nomes.map(semAcento); if (usados.indexOf(semAcento(nome)) < 0) return nome;
    var m = /^(.*?)(\.[^.]*)?$/.exec(nome), base = m[1], ext = m[2] || '', n = 2;
    while (usados.indexOf(semAcento(base + ' (' + n + ')' + ext)) >= 0) n++;
    return base + ' (' + n + ')' + ext;
  }
  function tamanhoBonito(b) { b = +b || 0; return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB'; }
  function ehLinkWeb(s) { return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(String(s || '').trim()); }

  // ---------- zip (sem compressao) para o backup dos arquivos ----------
  var _crc = null;
  function crc32(u8) {
    if (!_crc) { _crc = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c0 = n; for (var k = 0; k < 8; k++) c0 = c0 & 1 ? (0xEDB88320 ^ (c0 >>> 1)) : (c0 >>> 1); _crc[n] = c0 >>> 0; } }
    var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = _crc[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  // arqs: [{nome:'pasta/arquivo.txt', dados:Uint8Array}] -> lista de pedacos (junte com new Blob(partes))
  function zipMontar(arqs, agora) {
    var enc = new TextEncoder(), partes = [], central = [], desl = 0, d = agora || new Date();
    var dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
    if (arqs.length > 65000) throw new Error('Arquivos demais para um zip.');
    arqs.forEach(function (a) {
      var nome = enc.encode(a.nome), dados = a.dados, crc = crc32(dados), n = dados.length;
      if (n > 0xFFFFFFF0 || desl > 0xFFFFFFF0) throw new Error('Zip grande demais (limite de 4 GB).');
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, n, true); lh.setUint32(22, n, true); lh.setUint16(26, nome.length, true); lh.setUint16(28, 0, true);
      partes.push(new Uint8Array(lh.buffer), nome, dados);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, n, true); ch.setUint32(24, n, true); ch.setUint16(28, nome.length, true); ch.setUint32(42, desl, true);
      central.push(new Uint8Array(ch.buffer), nome);
      desl += 30 + nome.length + n;
    });
    var tam = 0; central.forEach(function (p) { tam += p.length; });
    var fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arqs.length, true); fim.setUint16(10, arqs.length, true); fim.setUint32(12, tam, true); fim.setUint32(16, desl, true);
    return partes.concat(central, [new Uint8Array(fim.buffer)]);
  }
  function zipLer(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), fim = -1, i;
    for (i = u8.length - 22; i >= Math.max(0, u8.length - 22 - 65535); i--) if (dv.getUint32(i, true) === 0x06054b50) { fim = i; break; }
    if (fim < 0) throw new Error('Isso não parece ser um arquivo zip.');
    var total = dv.getUint16(fim + 10, true), pos = dv.getUint32(fim + 16, true), dec = new TextDecoder('utf-8'), out = [];
    for (i = 0; i < total; i++) {
      if (pos + 46 > u8.length || dv.getUint32(pos, true) !== 0x02014b50) throw new Error('Zip danificado.');
      var metodo = dv.getUint16(pos + 10, true), crc = dv.getUint32(pos + 16, true), tc = dv.getUint32(pos + 20, true), nn = dv.getUint16(pos + 28, true), mm = dv.getUint16(pos + 30, true), kk = dv.getUint16(pos + 32, true), lo = dv.getUint32(pos + 42, true);
      var nome = dec.decode(u8.subarray(pos + 46, pos + 46 + nn));
      pos += 46 + nn + mm + kk;
      if (nome.charAt(nome.length - 1) === '/') continue;
      if (metodo !== 0) throw new Error('Este zip usa compressão. Use o zip gerado pelo próprio P Project.');
      var ln = dv.getUint16(lo + 26, true), lm = dv.getUint16(lo + 28, true), ini = lo + 30 + ln + lm, dados = u8.subarray(ini, ini + tc);
      if (dados.length !== tc || crc32(dados) !== crc) throw new Error('Zip danificado (conferência falhou em ' + nome + ').');
      out.push({ nome: nome, dados: dados });
    }
    return out;
  }

  // ---------- linha de comando ----------
  function comandoAnalisar(t) {
    t = String(t || '').trim(); if (!t) return null;
    var m = /^(\S+)\s*([\s\S]*)$/.exec(t), resto = m[2].trim();
    return { nome: semAcento(m[1]), resto: resto, args: resto ? resto.split(/\s+/) : [] };
  }
  function parseHora(s) {   // '7', '7h', '7:05', '07h30' -> [h, m]
    var m = /^(\d{1,2})(?:[:h](\d{2})?)?$/.exec(String(s || '').trim().toLowerCase()); if (!m) return null;
    var hh = +m[1], mm = m[2] ? +m[2] : 0; return hh > 23 || mm > 59 ? null : [hh, mm];
  }
  function parseDuracao(s) {   // '25' (min), '25m', '1h30', '90min', '45s', '2m30s' -> segundos
    s = String(s || '').trim().toLowerCase().replace(/\s+/g, ''); if (!s) return null;
    if (/^\d+$/.test(s)) return +s > 0 ? +s * 60 : null;
    var seg = 0, m;
    if ((m = /^(\d+)h/.exec(s))) { seg += +m[1] * 3600; s = s.slice(m[0].length); if (/^\d+$/.test(s)) { seg += +s * 60; s = ''; } }
    if (s && (m = /^(\d+)(?:min|m)/.exec(s))) { seg += +m[1] * 60; s = s.slice(m[0].length); }
    if (s && (m = /^(\d+)s$/.exec(s))) { seg += +m[1]; s = ''; }
    return s || seg <= 0 ? null : seg;
  }
  function duracaoBonita(seg) {
    seg = Math.round(seg); var h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60, p = [];
    if (h) p.push(h + 'h'); if (m) p.push(m + 'min'); if (s || !p.length) p.push(s + 's'); return p.join(' ');
  }

  // ---------- porcentagem ----------
  // op: 'de' (a% de b) | 'quanto' (a e quantos % de b) | 'aumento' (b + a%) | 'desconto' (b - a%) | 'variacao' (de a para b)
  function percentual(op, a, b) {
    a = +a; b = +b; if (!isFinite(a) || !isFinite(b)) return NaN;
    if (op === 'de') return a * b / 100;
    if (op === 'quanto') return b === 0 ? NaN : a / b * 100;
    if (op === 'aumento') return b * (1 + a / 100);
    if (op === 'desconto') return b * (1 - a / 100);
    if (op === 'variacao') return a === 0 ? NaN : (b - a) / Math.abs(a) * 100;
    return NaN;
  }
  function acertosPerc(total, acertos) {
    total = +total; acertos = +acertos;
    if (!isFinite(total) || !isFinite(acertos) || total <= 0 || acertos < 0 || acertos > total) return NaN;
    return acertos / total * 100;
  }

  // ---------- aviso por calendario (.ics e proximo horario) ----------
  function proximaOcorrencia(hh, mm, agora) {
    agora = agora || new Date();
    var d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), hh | 0, mm | 0, 0);
    if (d.getTime() <= agora.getTime()) d.setDate(d.getDate() + 1);
    return { data: dia(d), hora: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
  }
  function depoisDe(segundos, agora) {
    var d = new Date((agora || new Date()).getTime() + Math.max(60, Math.round(segundos)) * 1000);
    return { data: dia(d), hora: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
  }
  function icsEsc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  // alarmeMin: minutos ANTES do inicio em que o aviso dispara (0 = na hora)
  function icsEvento(titulo, data, hora, duracaoMin, alarmeMin, agora) {
    var ini = new Date(+data.slice(0, 4), +data.slice(5, 7) - 1, +data.slice(8, 10), +(hora || '09:00').slice(0, 2), +(hora || '09:00').slice(3, 5)), fim = new Date(ini.getTime() + (duracaoMin || 15) * 60000);
    var f = function (x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00'; };
    var a = agora || new Date(), carimbo = a.getUTCFullYear() + pad(a.getUTCMonth() + 1) + pad(a.getUTCDate()) + 'T' + pad(a.getUTCHours()) + pad(a.getUTCMinutes()) + pad(a.getUTCSeconds()) + 'Z';
    var uid = 'pp-' + f(ini) + '-' + Math.abs(String(titulo).split('').reduce(function (h0, c) { return (h0 * 31 + c.charCodeAt(0)) | 0; }, 7)) + '@pproject';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//P Project//PT-BR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + carimbo,
      'DTSTART:' + f(ini), 'DTEND:' + f(fim), 'SUMMARY:' + icsEsc(titulo), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(titulo),
      'TRIGGER:-PT' + Math.max(0, alarmeMin | 0) + 'M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  // ---------- financas ----------
  function parseValor(s) {
    s = String(s == null ? '' : s).replace(/[^\d.,-]/g, ''); if (!/\d/.test(s)) return NaN;
    var neg = s.charAt(0) === '-'; s = s.replace(/-/g, '');
    var lc = s.lastIndexOf(','), lp = s.lastIndexOf('.');
    if (lc >= 0 && lp >= 0) { if (lc > lp) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
    else if (lc >= 0) s = s.replace(',', '.');
    else if (lp >= 0) { var ps = s.split('.'); if (ps.length > 2 || ps[ps.length - 1].length === 3) s = ps.join(''); }
    var n = parseFloat(s); if (!isFinite(n)) return NaN;
    return Math.round((neg ? -n : n) * 100) / 100;
  }
  function fmtBRL(n) {
    n = Math.round((+n || 0) * 100); var neg = n < 0; n = Math.abs(n);
    var inteiro = String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), cent = pad(n % 100);
    return (neg ? '-' : '') + 'R$ ' + inteiro + ',' + cent;
  }
  function addMeses(data, n) {
    var d = paraData(data); if (!d) return data;
    var dd = d.getDate(), r = new Date(d.getFullYear(), d.getMonth() + n, 1), ult = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    r.setDate(Math.min(dd, ult)); return dia(r);
  }
  function parcelar(total, n) {   // divide em centavos exatos; a ultima parcela absorve o resto
    var c = Math.round(total * 100), base = Math.floor(c / n), out = [], i;
    for (i = 0; i < n; i++) out.push(base); out[n - 1] += c - base * n;
    return out.map(function (x) { return x / 100; });
  }
  function somaC(lista, f) { return lista.reduce(function (t, x) { return t + Math.round((f(x) || 0) * 100); }, 0) / 100; }
  function finResumo(lancs, mes) {
    var doMes = lancs.filter(function (l) { return String(l.data).slice(0, 7) === mes; });
    var ent = doMes.filter(function (l) { return l.tipo === 'entrada'; }), sai = doMes.filter(function (l) { return l.tipo !== 'entrada'; });
    var cats = {}; sai.forEach(function (l) { cats[l.cat || 'Outros'] = (cats[l.cat || 'Outros'] || 0) + Math.round(l.valor * 100); });
    var porCat = Object.keys(cats).map(function (k) { return { cat: k, total: cats[k] / 100 }; }).sort(function (a, b) { return b.total - a.total; });
    var e = somaC(ent, function (l) { return l.valor; }), s = somaC(sai, function (l) { return l.valor; });
    return { entradas: e, saidas: s, saldo: Math.round((e - s) * 100) / 100, porCat: porCat, n: doMes.length, lancs: doMes };
  }
  function mesAnterior(mes, n) { if (n === undefined) n = 1; var d = new Date(+mes.slice(0, 4), +mes.slice(5, 7) - 1 - n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function finSeries(lancs, mesFim, n) {
    var out = []; for (var i = n - 1; i >= 0; i--) { var m = mesAnterior(mesFim, i), r = finResumo(lancs, m); out.push({ mes: m, entradas: r.entradas, saidas: r.saidas }); } return out;
  }
  function finOrcamento(resumo, orc) {
    var gasto = {}; resumo.porCat.forEach(function (c) { gasto[c.cat] = c.total; });
    return Object.keys(orc || {}).filter(function (k) { return orc[k] > 0; }).map(function (k) {
      var g = gasto[k] || 0; return { cat: k, gasto: g, limite: orc[k], pct: Math.round(g / orc[k] * 100) };
    }).sort(function (a, b) { return b.pct - a.pct; });
  }
  function diasDoMes(mes) { return new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate(); }
  function finPrevisao(lancs, mes, hojeData) {   // so faz sentido no mes corrente
    if (String(hojeData).slice(0, 7) !== mes) return null;
    var r = finResumo(lancs, mes), d = +String(hojeData).slice(8, 10), t = diasDoMes(mes);
    return Math.round(r.saidas / d * t * 100) / 100;
  }
  function fixosPendentes(fixos, lancs, mes) {
    return fixos.filter(function (f) { return f.ativa !== false && !lancs.some(function (l) { return l.fixo === f.id && String(l.data).slice(0, 7) === mes; }); });
  }
  function regra503020(renda) { renda = +renda || 0; return { necessidades: Math.round(renda * 50) / 100, desejos: Math.round(renda * 30) / 100, poupar: Math.round(renda * 20) / 100 }; }
  function finCsv(lancs) {
    var q = function (s) { s = String(s == null ? '' : s); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return 'data;tipo;categoria;descricao;valor;pagamento\r\n' + lancs.slice().sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }).map(function (l) {
      return [l.data, l.tipo, q(l.cat), q(l.desc), String(l.valor).replace('.', ','), q(l.pag)].join(';');
    }).join('\r\n') + '\r\n';
  }

  // ---------- roles e viagens ----------
  function sortear(lista, rnd) {
    if (!lista || !lista.length) return null;
    var r = typeof rnd === 'function' ? rnd() : Math.random(); return lista[Math.min(lista.length - 1, Math.floor(r * lista.length))];
  }
  function viagemDias(ini, fim) {
    var a = paraData(ini), b = paraData(fim), out = []; if (!a || !b || b < a) return out;
    for (var d = new Date(a.getTime()); d <= b && out.length < 60; d.setDate(d.getDate() + 1)) out.push(dia(d));
    return out;
  }
  var MALA_PADRAO = ['Documentos (RG/CNH)', 'Carteira e cartões', 'Carregador e cabo', 'Power bank', 'Fone de ouvido', 'Remédios de uso contínuo', 'Escova e pasta de dente', 'Desodorante', 'Roupas (1 por dia + extras)', 'Roupa de dormir', 'Calçado confortável', 'Protetor solar', 'Casaco ou capa de chuva'];

  var api = { Notas: Notas, AFINACOES: AFINACOES, parseAfinacao: A, resolver: resolver, rms: rms, detectar: detectar,
    ehAcorde: ehAcorde, linhaDeAcordes: linhaDeAcordes, transpor: transpor, transporAcorde: transporAcorde, Tap: Tap,
    dia: dia, paraData: paraData, diasEntre: diasEntre, quandoPrazo: quandoPrazo, sequencia: sequencia, lerIcs: lerIcs,
    calcular: calcular, converter: converter, UNIDADES: UNIDADES,
    Guia: Guia, numeroCorda: numeroCorda, intentAlarme: intentAlarme, intentTimer: intentTimer, intentMostrarAlarmes: intentMostrarAlarmes, linkAgenda: linkAgenda,
    hexParaRgb: hexParaRgb, luminancia: luminancia, contraste: contraste, TEMAS: TEMAS, FX_CHAVES: FX_CHAVES, FX_VALOR: FX_VALOR, fxNormalizar: fxNormalizar,
    semAcento: semAcento, arqPadrao: arqPadrao, arqPasta: arqPasta, arqCaminho: arqCaminho, arqDescendentes: arqDescendentes, arqPodeMover: arqPodeMover, arqBuscar: arqBuscar,
    arqNomeSeguro: arqNomeSeguro, arqNomeUnico: arqNomeUnico, tamanhoBonito: tamanhoBonito, ehLinkWeb: ehLinkWeb,
    crc32: crc32, zipMontar: zipMontar, zipLer: zipLer, comandoAnalisar: comandoAnalisar, parseHora: parseHora, parseDuracao: parseDuracao, duracaoBonita: duracaoBonita,
    hobbySemanas: hobbySemanas, sequenciaDias: sequenciaDias, inicioSemana: inicioSemana, faltam: faltam, grupoPrazo: grupoPrazo, melhorSequencia: melhorSequencia, pdfTexto: pdfTexto, calcSimples: calcSimples, calGrade: calGrade, percentual: percentual, acertosPerc: acertosPerc, proximaOcorrencia: proximaOcorrencia, depoisDe: depoisDe, icsEvento: icsEvento,
    parseValor: parseValor, fmtBRL: fmtBRL, addMeses: addMeses, parcelar: parcelar, finResumo: finResumo, mesAnterior: mesAnterior, finSeries: finSeries, finOrcamento: finOrcamento, diasDoMes: diasDoMes, finPrevisao: finPrevisao, fixosPendentes: fixosPendentes, regra503020: regra503020, finCsv: finCsv,
    sortear: sortear, viagemDias: viagemDias, MALA_PADRAO: MALA_PADRAO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PPL = api;
})(typeof self !== 'undefined' ? self : this);
