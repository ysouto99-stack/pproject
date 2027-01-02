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

  var PP = { h: h, store: store, uid: uid, hoje: hoje, esc: esc, L: L, views: {}, grupos: { prod: [], vida: [], musica: [], mais: [] } };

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
  PP.tela = function (id, def) { def.id = id; PP.views[id] = def; if (PP.grupos[def.grupo]) PP.grupos[def.grupo].push(id); };

  var abaAtual = 'inicio', fechando = null;
  var NOMES = { inicio: 'Início', prod: 'Produtividade', vida: 'Vida', musica: 'Música', arquivos: 'Arquivos', mais: 'Mais' };
  var ICONE_ABA = { inicio: 'inicio', prod: 'prod', vida: 'vida', musica: 'musica', arquivos: 'arquivos', mais: 'mais' };
  var FAV_PADRAO = ['afinador', 'metronomo', 'tarefas'];

  PP.favoritos = function () { var f = store.get('favs', null); f = Array.isArray(f) ? f : FAV_PADRAO.slice(); return f.filter(function (id) { return PP.views[id]; }); };
  PP.alternarFav = function (id) {
    var f = PP.favoritos(), i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.push(id); store.set('favs', f); return i < 0;
  };

  function cartao(id, abaDaLista) {
    var v = PP.views[id], sub = '';
    try { sub = v.resumo ? v.resumo() : ''; } catch (e) {}
    var fav = PP.favoritos().indexOf(id) >= 0;
    var est = h('button', { class: 'estrela' + (fav ? ' on' : ''), 'aria-label': 'Favorito', onclick: function (e) {
      e.stopPropagation(); var on = PP.alternarFav(id); est.classList.toggle('on', on); if (abaDaLista === 'inicio') desenharAba();
    } }, PPT.icone('estrela', 18));
    return h('div', { class: 'cartao', role: 'button', tabindex: 0, onclick: function () { location.hash = '#/' + id; } }, est, PPT.icone(v.icone, 30), v.titulo, h('small', {}, sub || ''));
  }

  function buscaGeral(q) {
    q = q.trim().toLowerCase(); var out = h('div');
    if (!q) return out;
    var ach = [];
    Object.keys(PP.views).forEach(function (id) { var v = PP.views[id]; if (v.titulo.toLowerCase().indexOf(q) >= 0) ach.push({ ic: v.icone, tx: v.titulo, sub: 'ferramenta', hash: '#/' + id }); });
    store.get('cifras', []).forEach(function (c) { if ((c.titulo + ' ' + c.artista + ' ' + (c.tags || '')).toLowerCase().indexOf(q) >= 0) ach.push({ ic: 'cifras', tx: c.titulo, sub: 'cifra' + (c.artista ? ' · ' + c.artista : ''), hash: '#/cifras/' + c.id }); });
    store.get('tarefas', []).forEach(function (t) { if (t.texto.toLowerCase().indexOf(q) >= 0) ach.push({ ic: 'tarefas', tx: t.texto, sub: 'tarefa' + (t.feita ? ' (concluída)' : ''), hash: '#/tarefas' }); });
    store.get('notas', []).forEach(function (n) { if (n.texto.toLowerCase().indexOf(q) >= 0) ach.push({ ic: 'notas', tx: n.texto.slice(0, 70), sub: 'nota', hash: '#/notas' }); });
    store.get('agenda', []).forEach(function (e) { if ((e.titulo + ' ' + (e.local || '')).toLowerCase().indexOf(q) >= 0) ach.push({ ic: 'agenda', tx: e.titulo, sub: 'agenda · ' + e.data, hash: '#/agenda' }); });
    store.get('lugares', []).forEach(function (x) { if ((x.nome + ' ' + (x.cidade || '') + ' ' + (x.tipo || '')).toLowerCase().indexOf(q) >= 0) ach.push({ ic: 'roles', tx: x.nome, sub: 'rolê' + (x.cidade ? ' · ' + x.cidade : ''), hash: '#/roles' }); });
    store.get('viagens', []).forEach(function (x) { if (x.destino.toLowerCase().indexOf(q) >= 0) ach.push({ ic: 'viagem', tx: x.destino, sub: 'viagem', hash: '#/viagem/' + x.id }); });
    try {
      var ra = L.arqBuscar(PP.arq ? PP.arq.dados() : L.arqPadrao(), q);
      ra.pastas.forEach(function (x) { ach.push({ ic: 'arquivos', tx: x.pasta.nome, sub: 'pasta' + (x.caminho ? ' · ' + x.caminho : ''), hash: '#/arq/' + x.pasta.id }); });
      ra.itens.forEach(function (x) { ach.push({ ic: x.item.tipo === 'link' ? 'link' : 'doc', tx: x.item.nome, sub: (x.item.tipo === 'link' ? 'link' : 'arquivo') + ' · ' + x.caminho, hash: '#/arq/' + x.item.pasta }); });
    } catch (e) {}
    if (!ach.length) out.appendChild(h('div', { class: 'vazio' }, 'Nada encontrado para "' + q + '".'));
    ach.slice(0, 30).forEach(function (r) {
      out.appendChild(h('div', { class: 'item', onclick: function () { location.hash = r.hash; } }, PPT.icone(r.ic, 22), h('div', { class: 'tx' }, h('b', {}, r.tx), h('div', { class: 'sub' }, r.sub))));
    });
    return out;
  }


  // ---------- lembrete de backup ----------
  var SEM_DADOS = ['tema', 'aba', 'favs', 'ocultos', 'backup-ultimo', 'backup-adiar', 'backup-lembrar', 'nota-fonte', 'cidade-padrao'];
  PP.avisoBackup = function () {
    var dias = store.get('backup-lembrar', 14); if (!dias) return null;
    var hj = PP.hoje(), adiar = store.get('backup-adiar', ''); if (adiar && adiar > hj) return null;
    var temDados = Object.keys(store.todas()).some(function (k) { return SEM_DADOS.indexOf(k) < 0 && !/^(calc-hist|tempo)/.test(k); }); if (!temDados) return null;
    var u = store.get('backup-ultimo', '');
    if (!u) return { texto: 'Você ainda não fez backup. Se limpar os dados do app ou trocar de celular, perde tudo.' };
    var n = L.diasEntre(L.paraData(u), new Date()); return n >= dias ? { texto: 'Faz ' + n + ' dias desde o último backup.' } : null;
  };
  PP.adiarBackup = function (dias) { var d = new Date(); d.setDate(d.getDate() + dias); store.set('backup-adiar', L.dia(d)); };

  // ---------- inicio (estilo launcher) ----------
  function desenharInicio(tela) {
    var d = new Date(), dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    var rel = h('div', { class: 'relogio' }), dt = h('div', { class: 'data-ini' }, dias[d.getDay()] + ', ' + d.getDate() + ' ' + meses[d.getMonth()]);
    function tic() { var n = new Date(); rel.textContent = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); }
    tic(); PP._relogio = setInterval(function () { if (!document.body.contains(rel)) { clearInterval(PP._relogio); return; } tic(); }, 5000);
    tela.appendChild(rel); tela.appendChild(dt);
    var resultados = h('div'), busca = h('input', { type: 'search', placeholder: 'buscar…', enterkeyhint: 'search' }), corpo = h('div');
    busca.addEventListener('input', function () { var q = busca.value; corpo.hidden = !!q.trim(); resultados.replaceWith(resultados = buscaGeral(q)); });
    tela.appendChild(h('div', { class: 'lin busca-lin' }, h('div', { class: 'busca', style: 'margin:0' }, PPT.icone('busca', 18), busca), PP.views.terminal ? h('button', { class: 'b fixo', 'aria-label': 'Terminal', onclick: function () { location.hash = '#/terminal'; } }, PPT.icone('terminal', 20)) : null));
    tela.appendChild(resultados); tela.appendChild(corpo);

    // captura rapida
    var cap = h('input', { placeholder: 'anotar rápido…', enterkeyhint: 'done', 'aria-label': 'Anotar rápido' });
    function capNota() {
      var t = cap.value.trim(); if (!t) return; var l = store.get('notas', []);
      l.push({ id: uid(), data: hoje(), titulo: '', texto: t, tipo: 'texto', itens: [], fixa: false, audios: [], tags: ['rápida'] }); store.set('notas', l); cap.value = ''; PP.aviso('Anotado.');
    }
    function capTarefa() {
      var t = cap.value.trim(); if (!t) return; var l = store.get('tarefas', []);
      l.push({ id: uid(), texto: t, prazo: '', feita: false, criada: hoje() }); store.set('tarefas', l); cap.value = ''; PP.aviso('Tarefa criada.'); desenharTarefas();
    }
    cap.addEventListener('keydown', function (e) { if (e.key === 'Enter') capNota(); });
    corpo.appendChild(h('div', { class: 'lin cap-rapida', style: 'gap:6px;margin-bottom:12px' }, cap, h('button', { class: 'b peq fixo', onclick: capNota }, 'nota'), h('button', { class: 'b peq fixo', onclick: capTarefa }, 'tarefa')));

    // lembrete de backup
    var av = PP.avisoBackup && PP.avisoBackup();
    if (av) corpo.appendChild(h('div', { class: 'painel aviso-backup' }, h('div', {}, av.texto),
      h('div', { class: 'lin', style: 'margin-top:8px;gap:8px' }, h('button', { class: 'b pri peq', onclick: function () { location.hash = '#/backup'; } }, 'fazer agora'),
        h('button', { class: 'b peq', onclick: function () { PP.adiarBackup(3); PP.recarregar(); } }, 'depois'))));

    // tarefas pendentes
    var boxT = h('div');
    function desenharTarefas() {
      boxT.textContent = '';
      var l = store.get('tarefas', []), pend = l.filter(function (t) { return !t.feita; }).sort(function (a, b) { return (a.prazo || '9999') < (b.prazo || '9999') ? -1 : (a.prazo || '9999') > (b.prazo || '9999') ? 1 : 0; });
      boxT.appendChild(h('div', { class: 'cab-sec' }, 'tarefas', h('b', {}, pend.length), h('a', { href: '#/tarefas' }, 'abrir →')));
      pend.slice(0, 6).forEach(function (t) {
        var atrasada = t.prazo && L.diasEntre(new Date(), L.paraData(t.prazo)) < 0;
        boxT.appendChild(h('div', { class: 'tarefa-lin' },
          h('input', { type: 'checkbox', 'aria-label': 'Concluir', onchange: function () { t.feita = true; store.set('tarefas', l); desenharTarefas(); } }),
          h('div', { class: 'tx' }, t.texto), atrasada ? h('span', { class: 'al', title: 'atrasada' }, '!') : null,
          h('button', { class: 'x', 'aria-label': 'Apagar', onclick: function () { store.set('tarefas', l.filter(function (x) { return x.id !== t.id; })); desenharTarefas(); } }, '×')));
      });
      if (pend.length > 6) boxT.appendChild(h('div', { class: 'mut peq', style: 'padding:8px 2px' }, '+ ' + (pend.length - 6) + ' na lista completa'));
      var campo = h('input', { placeholder: 'adicionar tarefa…', enterkeyhint: 'done' });
      function add() { var t = campo.value.trim(); if (!t) return; var l2 = store.get('tarefas', []); l2.push({ id: uid(), texto: t, prazo: '', feita: false, criada: hoje() }); store.set('tarefas', l2); desenharTarefas(); }
      campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      boxT.appendChild(h('div', { class: 'lin', style: 'margin-top:10px' }, campo, h('button', { class: 'b fixo', 'aria-label': 'Adicionar', onclick: add }, '+')));
    }
    desenharTarefas(); corpo.appendChild(boxT);

    // hoje
    var hj = PP.hoje(), marcas = store.get('habitos-marcas', {}), habs = store.get('habitos', []).filter(function (x) { return x.tipo !== 'evitar'; });
    var cIt = (PP.calItens ? PP.calItens(hj) : []).filter(function (x) { return x.t !== 'tarefa'; }), prox = [];
    if (PP.calItens) for (var di = 1; di <= 3; di++) { var dd = new Date(); dd.setDate(dd.getDate() + di); PP.calItens(L.dia(dd)).forEach(function (x) { if (x.t === 'conta') prox.push({ x: x, n: di }); }); }
    var boxH = h('div');
    function desenharHoje() {
      boxH.textContent = '';
      var feitosH = habs.filter(function (x) { return (marcas[x.id] || []).indexOf(hj) >= 0; }).length;
      boxH.appendChild(h('div', { class: 'cab-sec' }, 'hoje', h('b', {}, cIt.length + (habs.length ? ' · ' + feitosH + '/' + habs.length + ' hábitos' : '')), h('a', { href: '#/calendario' }, 'calendário →')));
      if (!cIt.length && !prox.length && !habs.length) boxH.appendChild(h('div', { class: 'mut peq', style: 'padding:6px 2px' }, 'nada marcado para hoje.'));
      cIt.forEach(function (x) { boxH.appendChild(h('div', { class: 'tarefa-lin', onclick: x.hash ? function () { location.hash = x.hash; } : null }, PPT.icone(x.t === 'conta' ? 'financas' : x.t === 'viagem' ? 'viagem' : 'agenda', 16), h('div', { class: 'tx' }, (x.hora ? x.hora + '  ' : '') + x.tx + (x.t !== 'evento' ? ' · ' + (x.t === 'conta' ? 'conta vence hoje' : x.sub || x.t) : '')))); });
      prox.forEach(function (p) { boxH.appendChild(h('div', { class: 'tarefa-lin' }, PPT.icone('financas', 16), h('div', { class: 'tx mut' }, p.x.tx + ' · vence ' + (p.n === 1 ? 'amanhã' : 'em ' + p.n + ' dias')))); });
      habs.forEach(function (hb) {
        var on = (marcas[hb.id] || []).indexOf(hj) >= 0;
        boxH.appendChild(h('div', { class: 'tarefa-lin' + (on ? ' feito' : '') }, h('input', { type: 'checkbox', checked: on, 'aria-label': hb.nome, onchange: function (e) {
          var ms = marcas[hb.id] = marcas[hb.id] || [], j = ms.indexOf(hj); if (e.target.checked && j < 0) ms.push(hj); else if (!e.target.checked && j >= 0) ms.splice(j, 1); store.set('habitos-marcas', marcas); desenharHoje(); } }),
          h('div', { class: 'tx' }, hb.nome), h('span', { class: 'mut peq' }, 'hábito')));
      });
    }
    desenharHoje(); corpo.appendChild(boxH);

    // favoritos
    var fv = PP.favoritos().filter(function (id) { return PP.views[id]; });
    corpo.appendChild(h('div', { class: 'cab-sec' }, 'favoritos', h('b', {}, fv.length)));
    if (fv.length) { var g = h('div', { class: 'grade lista' }); fv.forEach(function (id) { g.appendChild(cartao(id, 'inicio')); }); corpo.appendChild(g); }
    else corpo.appendChild(h('div', { class: 'vazio' }, 'toque na estrela de uma ferramenta para fixar aqui.'));
  }

  function desenharAba() {
    var tela = document.getElementById('tela'); tela.textContent = '';
    Array.prototype.forEach.call(document.querySelectorAll('#abas button'), function (b) { b.classList.toggle('on', b.getAttribute('data-aba') === abaAtual); });
    var d = new Date(), dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    clearInterval(PP._relogio);
    if (abaAtual === 'inicio') { /* o inicio tem o proprio cabecalho */ } else tela.appendChild(h('div', { class: 'topo' }, h('img', { src: 'icons/icon-192.png', alt: '' }), h('div', {}, h('b', {}, 'P PROJECT'), h('small', {}, NOMES[abaAtual]))));
    if (abaAtual === 'arquivos') { PP.abaArquivos(tela); return; }
    if (abaAtual === 'inicio') { desenharInicio(tela); return; }
    var aba = abaAtual, podeOcultar = aba !== 'mais', editar = false, ocultos = store.get('ocultos', []), favs = PP.favoritos();
    var busca = h('input', { type: 'search', placeholder: 'buscar nesta aba…', 'aria-label': 'Buscar nesta aba', class: 'busca-aba' }), gr = h('div', { class: 'grade lista' }), rodape = h('div', { class: 'cab-sec' });
    function pintar() {
      var q = L.semAcento(busca.value.trim()), ids = PP.grupos[aba].slice(), nOc = 0;
      ids.sort(function (a, b) { return (favs.indexOf(a) >= 0 ? 0 : 1) - (favs.indexOf(b) >= 0 ? 0 : 1); });
      gr.textContent = ''; rodape.textContent = '';
      ids.forEach(function (id) {
        var oc = podeOcultar && ocultos.indexOf(id) >= 0; if (oc) nOc++;
        if (oc && !editar && !q) return;
        if (q && L.semAcento(PP.views[id].titulo).indexOf(q) < 0) return;
        var c = cartao(id, aba);
        if (editar) {
          c.onclick = null; c.classList.toggle('oculto', oc);
          var st = c.querySelector('.estrela'); if (st) st.remove();
          c.appendChild(h('button', { class: 'b peq', onclick: function (e) { e.stopPropagation(); var i = ocultos.indexOf(id); if (i >= 0) ocultos.splice(i, 1); else ocultos.push(id); store.set('ocultos', ocultos); pintar(); } }, oc ? 'mostrar' : 'ocultar'));
        }
        gr.appendChild(c);
      });
      if (!gr.children.length) gr.appendChild(h('div', { class: 'vazio' }, q ? 'nada encontrado.' : 'tudo oculto.'));
      if (podeOcultar && (nOc || editar)) rodape.appendChild(h('span', {}, editar ? 'editando a lista' : nOc + ' oculto(s)'));
      if (podeOcultar) rodape.appendChild(h('a', { href: '#', onclick: function (e) { e.preventDefault(); editar = !editar; pintar(); } }, editar ? 'concluir' : 'editar lista'));
    }
    busca.addEventListener('input', pintar); tela.appendChild(busca); tela.appendChild(gr); tela.appendChild(rodape); pintar();
  }

  // ---------- avisos ----------
  // Um app instalado pelo navegador nao toca alarme sozinho com o app fechado e, neste celular, os atalhos
  // para o Relogio nao abrem. O aviso e entregue ao calendario (Google Agenda ou arquivo .ics).
  PP.abrirAgenda = function (titulo, data, hora, dur) {
    try { window.open(L.linkAgenda(titulo, data, hora, dur || 15, 'Criado no P Project'), '_blank'); PP.aviso('abrindo o Google Agenda…'); } catch (e) { PP.aviso('Não consegui abrir.'); }
  };
  PP.baixarIcs = function (titulo, data, hora, dur, alarmeMin) {
    PP.baixar('p-project-aviso.ics', L.icsEvento(titulo, data, hora, dur || 15, alarmeMin || 0), 'text/calendar');
    PP.aviso('arquivo .ics salvo: abra-o para colocar no calendário');
  };
  PP.avisarEm = function (segundos, titulo) { var q = L.depoisDe(segundos); PP.abrirAgenda(titulo, q.data, q.hora, 15); };
  PP.lembrar = function (o) {   // { titulo, data, hora }
    var data = o.data || PP.hoje(), hora = h('input', { type: 'time', value: o.hora || '09:00' });
    var bAg = h('button', { class: 'b pri', onclick: function () { PP.abrirAgenda(o.titulo, data, hora.value, o.duracao || 30); } }, 'lembrete no Google Agenda');
    var bIcs = h('button', { class: 'b', onclick: function () { PP.baixarIcs(o.titulo, data, hora.value, o.duracao || 30, 0); } }, 'baixar arquivo .ics (aviso na hora)');
    var m = PP.modal([h('h2', { class: 'sec' }, 'Avisar-me'), h('div', {}, h('b', {}, o.titulo), h('div', { class: 'mut peq' }, data.split('-').reverse().join('/'))), h('label', { class: 'l' }, 'Horário'), hora,
      h('div', { class: 'col', style: 'margin-top:12px' }, bAg, bIcs, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Fechar')),
      h('div', { class: 'mut peq', style: 'margin-top:8px' }, 'É um aviso no calendário, não um despertador. O quanto antes ele toca depende da configuração da sua Agenda.')]);
  };
  // dialogo de escolha (estilo launcher): lista de opcoes com bolinha
  PP.escolher = function (titulo, opcoes, atual, ok) {
    var col = h('div'), m = PP.modal([h('div', { class: 'mut', style: 'margin-bottom:6px' }, titulo), col, h('div', { class: 'lin', style: 'margin-top:10px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'))]);
    opcoes.forEach(function (o) { col.appendChild(h('button', { class: 'dlg-op' + (o[0] === atual ? ' on' : ''), onclick: function () { m.fechar(); ok(o[0]); } }, h('i'), o[1])); });
    return m;
  };
  PP.linhaConfig = function (nome, valor, onclick) { return h('button', { class: 'cfg-lin', onclick: onclick }, h('span', {}, nome), h('span', { class: 'pt' }), h('span', { class: 'vl' }, valor)); };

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
  PP.irAba = function (k) { if (!NOMES[k]) return; abaAtual = k; store.set('aba', k); if (location.hash) location.hash = ''; else desenharAba(); };

  PP.iniciar = function () {
    var ultima = store.get('aba', 'inicio'); if (NOMES[ultima]) abaAtual = ultima;
    var nav = document.getElementById('abas'); nav.textContent = '';
    Object.keys(NOMES).forEach(function (k) { nav.appendChild(h('button', { 'data-aba': k, 'aria-label': NOMES[k] }, PPT.icone(ICONE_ABA[k], 24), NOMES[k])); });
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
