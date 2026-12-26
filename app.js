/* P Project (celular) - nucleo: dados, telas e navegacao */
(function () {
  'use strict';
  var L = window.PPL;

  // ---------- construtor de elementos ----------
  function h(tag, a) {
    var e = document.createElement(tag), val;
    a = a || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k === 'value') val = v;
      else if (k === 'checked') e.checked = !!v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (function add(l) {
      for (var i = 0; i < l.length; i++) {
        var c = l[i]; if (c == null || c === false) continue;
        if (Array.isArray(c)) add(c); else e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      }
    })(Array.prototype.slice.call(arguments, 2));
    if (val !== undefined) e.value = val;
    return e;
  }

  // ---------- armazenamento ----------
  var mem = {}, PRE = 'pp:';
  var store = {
    get: function (k, def) {
      try { var s = localStorage.getItem(PRE + k); if (s != null) return JSON.parse(s); } catch (e) { if (k in mem) return mem[k]; }
      return k in mem ? mem[k] : (def === undefined ? null : def);
    },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem(PRE + k, JSON.stringify(v)); return true; } catch (e) { PP.aviso('Não consegui salvar neste aparelho. Faça um backup.'); return false; } },
    todas: function () {
      var o = {};
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PRE) === 0) o[k.slice(PRE.length)] = JSON.parse(localStorage.getItem(k)); } } catch (e) { return mem; }
      return o;
    },
    limpar: function () { try { Object.keys(store.todas()).forEach(function (k) { localStorage.removeItem(PRE + k); }); } catch (e) {} mem = {}; }
  };
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var hoje = function () { return L.dia(new Date()); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var PP = { h: h, store: store, uid: uid, hoje: hoje, esc: esc, L: L, views: {}, grupos: { prod: [], musica: [], mais: [] } };

  PP.aviso = function (t) {
    var el = document.getElementById('toast'); el.textContent = t; el.hidden = false;
    clearTimeout(PP._t); PP._t = setTimeout(function () { el.hidden = true; }, 2800);
  };
  PP.modal = function (conteudo) {
    var m = h('div', { class: 'modal', onclick: function (e) { if (e.target === m) fechar(); } }, h('div', {}, conteudo));
    function fechar() { if (m.parentNode) m.parentNode.removeChild(m); }
    document.getElementById('app').appendChild(m); m.fechar = fechar; return m;
  };
  PP.confirmar = function (texto, ok, rotulo) {
    var m = PP.modal([h('p', {}, texto), h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'),
      h('button', { class: 'b pri', onclick: function () { m.fechar(); ok(); } }, rotulo || 'Confirmar'))]);
  };
  PP.pedir = function (titulo, inicial, ok, multi) {
    var campo = multi ? h('textarea', { value: inicial || '' }) : h('input', { value: inicial || '' });
    var m = PP.modal([h('label', { class: 'l' }, titulo), campo, h('div', { class: 'lin', style: 'margin-top:12px' },
      h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'),
      h('button', { class: 'b pri', onclick: function () { var v = campo.value.trim(); m.fechar(); ok(v); } }, 'OK'))]);
    setTimeout(function () { campo.focus(); }, 50);
  };
  PP.baixar = function (nome, texto, tipo) {
    var url = URL.createObjectURL(new Blob([texto], { type: tipo || 'application/json' }));
    var a = h('a', { href: url, download: nome }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  };
  PP.lerArquivos = function (aceita, multiplos, cb) {
    var inp = h('input', { type: 'file', accept: aceita, multiple: !!multiplos, style: 'display:none' });
    inp.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(inp.files), out = [], pend = fs.length; if (!pend) return;
      fs.forEach(function (f, i) { var r = new FileReader(); r.onload = function () { out[i] = { nome: f.name, texto: r.result }; if (--pend === 0) cb(out); }; r.readAsText(f); });
    });
    document.body.appendChild(inp); inp.click(); setTimeout(function () { inp.remove(); }, 60000);
  };
  var wake = null;
  PP.manterTela = function (ligar) {
    try {
      if (ligar && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {});
      else if (!ligar && wake) { wake.release(); wake = null; }
    } catch (e) {}
  };
  PP.bip = function (freq, seg) {
    try {
      var c = PP._ac || (PP._ac = new (window.AudioContext || window.webkitAudioContext)()), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = freq || 880; g.gain.value = 0.25; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + (seg || 0.4));
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  };

  // ---------- registro de telas ----------
  // PP.tela(id, { titulo, icone, grupo, resumo(): texto curto, abrir(corpo, acoes) -> fechar() opcional })
  PP.tela = function (id, def) { def.id = id; PP.views[id] = def; PP.grupos[def.grupo].push(id); };

  var abaAtual = 'prod', fechando = null;
  var NOMES = { prod: 'Produtividade', musica: 'Música', mais: 'Mais' };

  function desenharAba() {
    var tela = document.getElementById('tela'); tela.textContent = '';
    Array.prototype.forEach.call(document.querySelectorAll('#abas button'), function (b) { b.classList.toggle('on', b.getAttribute('data-aba') === abaAtual); });
    tela.appendChild(h('div', { class: 'titulo-app' }, h('b', {}, 'P PROJECT'), h('small', {}, NOMES[abaAtual])));
    var g = h('div', { class: 'grade' });
    PP.grupos[abaAtual].forEach(function (id) {
      var v = PP.views[id], sub = '';
      try { sub = v.resumo ? v.resumo() : ''; } catch (e) {}
      g.appendChild(h('button', { class: 'cartao', onclick: function () { location.hash = '#/' + id; } }, h('span', { class: 'ic' }, v.icone), v.titulo, h('small', {}, sub || '')));
    });
    tela.appendChild(g);
    if (abaAtual === 'prod') { var ag = PP.painelHoje && PP.painelHoje(); if (ag) tela.appendChild(ag); }
  }

  function fecharVista() {
    var f = fechando; fechando = null; if (f) { try { f(); } catch (e) {} }
    PP.manterTela(false);
    document.getElementById('vista').hidden = true;
    document.getElementById('vista-acoes').textContent = ''; document.getElementById('vista-corpo').textContent = '';
  }
  function rota() {
    var m = /^#\/([a-z0-9-]+)(?:\/([^?]+))?/.exec(location.hash), id = m && m[1]; PP.arg = m && m[2] ? decodeURIComponent(m[2]) : '';
    if (document.getElementById('vista').hidden === false) fecharVista();
    if (id && PP.views[id]) {
      var v = PP.views[id], corpo = document.getElementById('vista-corpo'), acoes = document.getElementById('vista-acoes');
      document.getElementById('vista-titulo').textContent = v.titulo; document.getElementById('vista').hidden = false;
      try { var r = v.abrir(corpo, acoes); if (typeof r === 'function') fechando = r; } catch (e) { corpo.textContent = 'Erro ao abrir: ' + e.message; }
    } else desenharAba();
  }
  PP.recarregar = function () { rota(); };   // refaz a tela atual (depois de importar backup, por exemplo)
  PP.voltar = function () { if (location.hash) history.back(); };

  PP.iniciar = function () {
    var ultima = store.get('aba', 'prod'); if (NOMES[ultima]) abaAtual = ultima;
    Array.prototype.forEach.call(document.querySelectorAll('#abas button'), function (b) {
      b.addEventListener('click', function () { abaAtual = b.getAttribute('data-aba'); store.set('aba', abaAtual); if (location.hash) { location.hash = ''; } else desenharAba(); });
    });
    document.getElementById('voltar').addEventListener('click', function () { if (history.length > 1 && location.hash) history.back(); else location.hash = ''; });
    window.addEventListener('hashchange', rota);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && PP._visivel) PP._visivel(); });
    rota();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    try { if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js'); } catch (e) {}
  };

  window.PP = PP;
})();
