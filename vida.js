/* Vida: roles (lugares para ir, sorteador) e viagens (roteiro, mala, custos) */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid, hoje = PP.hoje, R = L.fmtBRL;
  var DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var TIPOS = ['Restaurante', 'Bar', 'Café', 'Passeio', 'Cinema ou teatro', 'Show ou evento', 'Parque ou natureza', 'Viagem curta', 'Outro'];
  function br(d) { return d ? d.split('-').reverse().join('/') : ''; }
  function mapaUrl(x) { return x.link && L.ehLinkWeb(x.link) ? x.link : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((x.nome || '') + ' ' + (x.cidade || '')); }
  function abrir(url) { try { window.open(url, '_blank'); } catch (e) { PP.aviso('Não consegui abrir.'); } }

  // ================= ROLES =================
  function lugares() { return store.get('lugares', []); }
  function formLugar(x0, ok) {
    var novo = !x0, d = x0 || { id: uid(), nome: '', tipo: 'Restaurante', cidade: store.get('cidade-padrao', ''), link: '', obs: '', status: 'quero', nota: 0 };
    var nome = h('input', { placeholder: 'ex.: pizzaria, mirante, cinema…', value: d.nome }), tipo = h('select'), cidade = h('input', { placeholder: 'cidade ou bairro', value: d.cidade || '' }), link = h('input', { placeholder: 'link do Maps ou do site (opcional)', value: d.link || '', inputmode: 'url', autocapitalize: 'off' }), obs = h('textarea', { placeholder: 'anotações: preço, horário, quem indicou…', value: d.obs || '' });
    TIPOS.forEach(function (t) { tipo.appendChild(h('option', { value: t }, t)); }); tipo.value = TIPOS.indexOf(d.tipo) >= 0 ? d.tipo : 'Outro';
    var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'novo lugar' : 'editar lugar'), h('label', { class: 'l' }, 'Nome'), nome, h('label', { class: 'l' }, 'Tipo'), tipo, h('label', { class: 'l' }, 'Cidade'), cidade, h('label', { class: 'l' }, 'Link'), link, h('label', { class: 'l' }, 'Anotações'), obs,
      h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
        if (!nome.value.trim()) { PP.aviso('Dê um nome ao lugar.'); return; }
        d.nome = nome.value.trim(); d.tipo = tipo.value; d.cidade = cidade.value.trim(); d.link = link.value.trim(); d.obs = obs.value.trim(); if (d.cidade) store.set('cidade-padrao', d.cidade);
        var l = lugares(); if (novo) l.push(d); else l = l.map(function (x) { return x.id === d.id ? d : x; }); store.set('lugares', l); m.fechar(); ok();
      } }, 'salvar')),
      novo ? null : h('button', { class: 'b perigo', style: 'width:100%;margin-top:8px', onclick: function () { PP.confirmar('Apagar "' + d.nome + '"?', function () { store.set('lugares', lugares().filter(function (x) { return x.id !== d.id; })); m.fechar(); ok(); }, 'Apagar'); } }, 'apagar lugar')]);
  }
  function marcarFui(x, ok) {
    var nota = x.nota || 0, caixa = h('div', { class: 'bolas', style: 'margin:8px 0' });
    function pint() { caixa.textContent = ''; [1, 2, 3, 4, 5].forEach(function (n) { caixa.appendChild(h('button', { class: 'bola' + (nota === n ? ' on' : ''), onclick: function () { nota = n; pint(); } }, String(n))); }); }
    var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, 'já fomos: ' + x.nome), h('div', { class: 'mut' }, 'Que nota dá (1 a 5)?'), caixa,
      h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () { x.status = 'fui'; x.nota = nota; x.dataFui = hoje(); store.set('lugares', lugares().map(function (y) { return y.id === x.id ? x : y; })); m.fechar(); ok(); } }, 'salvar'))]);
    pint();
  }
  PP.tela('roles', {
    grupo: 'vida', icone: 'roles', titulo: 'Rolês',
    resumo: function () { var n = lugares().filter(function (x) { return x.status !== 'fui'; }).length; return n ? n + ' lugar(es) para ir' : 'lugares para ir a dois'; },
    abrir: function (el) {
      var aba = store.get('roles-aba', 'quero'), filtro = '', tipoF = '', corpo = h('div'), tabs = h('div', { class: 'tab2' }), sorteado = null;
      [['quero', 'quero ir'], ['fui', 'já fomos'], ['sorte', 'sortear']].forEach(function (a) {
        tabs.appendChild(h('button', { class: 'b' + (aba === a[0] ? ' on' : ''), onclick: function (e) { aba = a[0]; store.set('roles-aba', aba); Array.prototype.forEach.call(tabs.children, function (x) { x.classList.toggle('on', x === e.currentTarget); }); desenhar(); } }, a[1]));
      });
      function seletorTipo() { var s = h('select'); s.appendChild(h('option', { value: '' }, 'todos os tipos')); TIPOS.forEach(function (t) { s.appendChild(h('option', { value: t }, t)); }); s.value = tipoF; s.addEventListener('change', function () { tipoF = s.value; sorteado = null; desenhar(); }); return s; }
      function linhaLugar(x) {
        var sub = [x.tipo, x.cidade].filter(Boolean).join(' · ') + (x.status === 'fui' && x.nota ? ' · nota ' + x.nota + '/5' : '');
        return h('div', { class: 'item' }, h('div', { class: 'tx', onclick: function () { formLugar(x, desenhar); } }, h('b', {}, x.nome), h('div', { class: 'sub' }, sub), x.obs ? h('div', { class: 'sub' }, x.obs) : null),
          h('button', { class: 'b peq', onclick: function () { abrir(mapaUrl(x)); } }, 'mapa'),
          x.status === 'fui' ? h('button', { class: 'b peq', onclick: function () { x.status = 'quero'; store.set('lugares', lugares().map(function (y) { return y.id === x.id ? x : y; })); desenhar(); } }, 'de novo') : h('button', { class: 'b peq', onclick: function () { marcarFui(x, desenhar); } }, 'fomos'));
      }
      function desenhar() {
        corpo.textContent = '';
        var todos = lugares();
        if (aba === 'sorte') {
          var pool = todos.filter(function (x) { return x.status !== 'fui' && (!tipoF || x.tipo === tipoF); });
          corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-bottom:8px' }, 'Sorteia um lugar da sua lista "quero ir". Sem decisão, sem briga.')); corpo.appendChild(seletorTipo());
          corpo.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin:10px 0', onclick: function () { if (!pool.length) { PP.aviso('Nenhum lugar na lista para sortear.'); return; } sorteado = L.sortear(pool); desenhar(); } }, pool.length ? 'sortear (' + pool.length + ' opções)' : 'sem lugares para sortear'));
          if (sorteado && pool.some(function (x) { return x.id === sorteado.id; })) {
            var s = sorteado;
            corpo.appendChild(h('div', { class: 'painel centro' }, h('div', { class: 'mut peq' }, 'hoje vocês vão em'), h('div', { class: 'resultado' }, s.nome), h('div', { class: 'mut' }, [s.tipo, s.cidade].filter(Boolean).join(' · ')), s.obs ? h('div', { class: 'mut peq', style: 'margin-top:6px' }, s.obs) : null,
              h('div', { class: 'lin', style: 'margin-top:12px' }, h('button', { class: 'b', onclick: function () { abrir(mapaUrl(s)); } }, 'abrir no mapa'), h('button', { class: 'b', onclick: function () { marcarFui(s, function () { sorteado = null; desenhar(); }); } }, 'fomos'))));
          }
          return;
        }
        var q = L.semAcento(filtro).trim(), lista = todos.filter(function (x) {
          return (aba === 'fui' ? x.status === 'fui' : x.status !== 'fui') && (!tipoF || x.tipo === tipoF) && (!q || L.semAcento(x.nome + ' ' + (x.cidade || '') + ' ' + (x.obs || '')).indexOf(q) >= 0);
        });
        var busca = h('input', { type: 'search', placeholder: 'buscar lugar…', value: filtro }); busca.addEventListener('input', function () { filtro = busca.value; var pos = busca.selectionStart; desenhar(); var nb = corpo.querySelector('input[type=search]'); if (nb) { nb.focus(); try { nb.setSelectionRange(pos, pos); } catch (e) {} } });
        corpo.appendChild(h('div', { class: 'lin' }, busca, h('div', {}, seletorTipo())));
        corpo.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin:10px 0', onclick: function () { formLugar(null, desenhar); } }, '+ novo lugar'));
        if (!lista.length) corpo.appendChild(h('div', { class: 'vazio' }, aba === 'fui' ? 'Nenhum lugar marcado como visitado ainda.' : (todos.length ? 'Nada encontrado.' : 'Adicione os lugares que vocês querem conhecer.')));
        lista.forEach(function (x) { corpo.appendChild(linhaLugar(x)); });
      }
      el.appendChild(tabs); el.appendChild(corpo); desenhar();
    }
  });

  // ================= VIAGENS =================
  function viagens() { return store.get('viagens', []); }
  function salvarViagem(v) { store.set('viagens', viagens().map(function (x) { return x.id === v.id ? v : x; })); }
  function situacao(v) {
    if (!v.ini) return 'sem data'; var n = L.diasEntre(new Date(), L.paraData(v.ini)), fim = v.fim ? L.diasEntre(new Date(), L.paraData(v.fim)) : n;
    if (fim < 0) return 'concluída'; if (n <= 0) return 'em andamento'; return n === 1 ? 'amanhã' : 'em ' + n + ' dias';
  }
  function formViagem(v0, ok) {
    var novo = !v0, d = v0 || { id: uid(), destino: '', ini: '', fim: '', hosp: '', orc: 0, roteiro: {}, mala: [], custos: [], obs: '' };
    var destino = h('input', { placeholder: 'ex.: Gramado', value: d.destino }), ini = h('input', { type: 'date', value: d.ini }), fim = h('input', { type: 'date', value: d.fim }), hosp = h('input', { placeholder: 'hotel, Airbnb… (opcional)', value: d.hosp || '' }), orc = h('input', { inputmode: 'decimal', placeholder: 'orçamento total (opcional)', value: d.orc ? String(d.orc).replace('.', ',') : '' });
    var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'nova viagem' : 'dados da viagem'), h('label', { class: 'l' }, 'Destino'), destino, h('label', { class: 'l' }, 'Ida'), ini, h('label', { class: 'l' }, 'Volta'), fim, h('label', { class: 'l' }, 'Hospedagem'), hosp, h('label', { class: 'l' }, 'Orçamento (R$)'), orc,
      h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
        if (!destino.value.trim()) { PP.aviso('Escolha o destino.'); return; } if (ini.value && fim.value && fim.value < ini.value) { PP.aviso('A volta é antes da ida.'); return; }
        if (ini.value && !fim.value) fim.value = ini.value;
        d.destino = destino.value.trim(); d.ini = ini.value; d.fim = fim.value; d.hosp = hosp.value.trim(); var o = L.parseValor(orc.value); d.orc = isNaN(o) ? 0 : Math.max(0, o);
        if (novo) store.set('viagens', viagens().concat([d])); else salvarViagem(d); m.fechar(); ok(d);
      } }, 'salvar'))]);
  }
  PP.tela('viagens', {
    grupo: 'vida', icone: 'viagem', titulo: 'Viagens',
    resumo: function () { var f = viagens().filter(function (v) { return situacao(v) !== 'concluída'; }).sort(function (a, b) { return (a.ini || '9') < (b.ini || '9') ? -1 : 1; })[0]; return f ? f.destino + ' · ' + situacao(f) : 'roteiro, mala e custos'; },
    abrir: function (el) {
      var lista = h('div');
      function desenhar() {
        lista.textContent = ''; var vs = viagens().slice().sort(function (a, b) { return (a.ini || '9') < (b.ini || '9') ? -1 : 1; });
        if (!vs.length) lista.appendChild(h('div', { class: 'vazio' }, 'Nenhuma viagem planejada.'));
        vs.forEach(function (v) {
          lista.appendChild(h('div', { class: 'item', onclick: function () { location.hash = '#/viagem/' + v.id; } }, PPT.icone('viagem', 18), h('div', { class: 'tx' }, h('b', {}, v.destino), h('div', { class: 'sub' }, (v.ini ? br(v.ini) + (v.fim && v.fim !== v.ini ? ' a ' + br(v.fim) : '') : 'sem data') + ' · ' + situacao(v))), h('span', {}, '→')));
        });
      }
      el.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin-bottom:10px', onclick: function () { formViagem(null, function (v) { location.hash = '#/viagem/' + v.id; }); } }, '+ nova viagem'));
      el.appendChild(lista); desenhar();
    }
  });

  PP.tela('viagem', {
    grupo: null, icone: 'viagem', titulo: 'Viagem',
    abrir: function (el) {
      var v = viagens().filter(function (x) { return x.id === PP.arg; })[0];
      if (!v) { el.appendChild(h('div', { class: 'vazio' }, 'Viagem não encontrada.')); return; }
      document.getElementById('vista-titulo').textContent = v.destino;
      v.roteiro = v.roteiro || {}; v.mala = v.mala || []; v.custos = v.custos || [];
      var aba = store.get('viagem-aba', 'roteiro'), corpo = h('div'), tabs = h('div', { class: 'tab2' });
      [['roteiro', 'roteiro'], ['mala', 'mala'], ['custos', 'custos'], ['info', 'info']].forEach(function (a) {
        tabs.appendChild(h('button', { class: 'b' + (aba === a[0] ? ' on' : ''), onclick: function (e) { aba = a[0]; store.set('viagem-aba', aba); Array.prototype.forEach.call(tabs.children, function (x) { x.classList.toggle('on', x === e.currentTarget); }); desenhar(); } }, a[1]));
      });
      function gravar() { salvarViagem(v); }

      function formItem(dia, it0) {
        var novo = !it0, d = it0 || { id: uid(), hora: '', texto: '', link: '' };
        var hora = h('input', { type: 'time', value: d.hora || '' }), texto = h('input', { placeholder: 'o que fazer / onde ir', value: d.texto }), link = h('input', { placeholder: 'link ou mapa (opcional)', value: d.link || '', inputmode: 'url', autocapitalize: 'off' });
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, dia === 'sem-dia' ? 'ideia sem dia' : 'dia ' + br(dia)), h('label', { class: 'l' }, 'Horário (opcional)'), hora, h('label', { class: 'l' }, 'Atividade'), texto, h('label', { class: 'l' }, 'Link'), link,
          h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
            if (!texto.value.trim()) { PP.aviso('Escreva a atividade.'); return; }
            d.hora = hora.value; d.texto = texto.value.trim(); d.link = link.value.trim(); var l = v.roteiro[dia] || []; if (novo) l.push(d); else l = l.map(function (x) { return x.id === d.id ? d : x; }); v.roteiro[dia] = l; gravar(); m.fechar(); desenhar();
          } }, 'salvar')),
          novo ? null : h('div', { class: 'col', style: 'margin-top:8px' }, dia !== 'sem-dia' ? null : h('div', { class: 'mut peq' }, 'Para encaixar em um dia, apague e crie no dia escolhido.'), h('button', { class: 'b perigo', onclick: function () { v.roteiro[dia] = (v.roteiro[dia] || []).filter(function (x) { return x.id !== d.id; }); gravar(); m.fechar(); desenhar(); } }, 'apagar item'))]);
      }
      function bloco(dia, titulo) {
        var its = (v.roteiro[dia] || []).slice().sort(function (a, b) { return (a.hora || '99') < (b.hora || '99') ? -1 : (a.hora || '99') > (b.hora || '99') ? 1 : 0; });
        corpo.appendChild(h('div', { class: 'cab-sec' }, titulo, h('a', { href: 'javascript:void(0)', onclick: function (e) { e.preventDefault(); formItem(dia, null); } }, '+ item')));
        if (!its.length) corpo.appendChild(h('div', { class: 'mut peq', style: 'padding:4px 2px' }, 'livre'));
        its.forEach(function (it) {
          corpo.appendChild(h('div', { class: 'tarefa-lin' }, h('div', { class: 'tx', onclick: function () { formItem(dia, it); } }, (it.hora ? it.hora + '  ' : '') + it.texto), it.link && L.ehLinkWeb(it.link) ? h('button', { class: 'b peq', onclick: function () { abrir(it.link); } }, 'abrir') : null));
        });
      }
      function abaRoteiro() {
        var dias = L.viagemDias(v.ini, v.fim);
        if (!dias.length) corpo.appendChild(h('div', { class: 'vazio' }, 'Defina as datas em "info" para montar o roteiro dia a dia.'));
        dias.forEach(function (dia, i) { var d = L.paraData(dia); bloco(dia, 'dia ' + (i + 1) + ' · ' + DSEM[d.getDay()] + ' ' + br(dia).slice(0, 5)); });
        bloco('sem-dia', 'ideias sem dia');
        var fora = Object.keys(v.roteiro).filter(function (k) { return k !== 'sem-dia' && dias.indexOf(k) < 0 && (v.roteiro[k] || []).length; });
        if (fora.length) { corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-top:12px' }, 'Itens de datas fora da viagem atual (as datas mudaram):')); fora.forEach(function (k) { bloco(k, br(k)); }); }
      }
      function abaMala() {
        var ok = v.mala.filter(function (x) { return x.ok; }).length, campo = h('input', { placeholder: 'adicionar item…', enterkeyhint: 'done' });
        function add() { var t = campo.value.trim(); if (!t) return; v.mala.push({ id: uid(), t: t, ok: false }); gravar(); desenhar(); }
        campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
        corpo.appendChild(h('div', { class: 'cab-sec' }, 'mala', h('b', {}, ok + '/' + v.mala.length)));
        if (v.mala.length) corpo.appendChild(h('div', { class: 'progresso' }, (function () { var b = h('div'); b.style.width = (ok / v.mala.length * 100) + '%'; return b; })()));
        v.mala.forEach(function (x) {
          corpo.appendChild(h('div', { class: 'tarefa-lin' + (x.ok ? ' feito' : '') }, h('input', { type: 'checkbox', checked: x.ok, onchange: function (e) { x.ok = e.target.checked; gravar(); desenhar(); } }), h('div', { class: 'tx', style: x.ok ? 'text-decoration:line-through;color:var(--mut)' : '' }, x.t),
            h('button', { class: 'x', 'aria-label': 'Apagar', onclick: function () { v.mala = v.mala.filter(function (y) { return y.id !== x.id; }); gravar(); desenhar(); } }, '×')));
        });
        corpo.appendChild(h('div', { class: 'lin', style: 'margin-top:10px' }, campo, h('button', { class: 'b fixo', 'aria-label': 'Adicionar', onclick: add }, '+')));
        var bs = h('div', { class: 'lin', style: 'margin-top:10px' });
        if (!v.mala.length) bs.appendChild(h('button', { class: 'b', onclick: function () { v.mala = L.MALA_PADRAO.map(function (t) { return { id: uid(), t: t, ok: false }; }); gravar(); desenhar(); } }, 'usar lista básica'));
        if (ok) bs.appendChild(h('button', { class: 'b', onclick: function () { v.mala.forEach(function (x) { x.ok = false; }); gravar(); desenhar(); } }, 'desmarcar tudo'));
        corpo.appendChild(bs);
      }
      function abaCustos() {
        var prev = v.custos.reduce(function (t, c) { return t + Math.round(c.valor * 100); }, 0) / 100, pago = v.custos.filter(function (c) { return c.pago; }).reduce(function (t, c) { return t + Math.round(c.valor * 100); }, 0) / 100;
        corpo.appendChild(h('div', { class: 'tot-grid' }, h('div', {}, 'previsto', h('b', {}, R(prev))), h('div', {}, 'pago', h('b', {}, R(pago))), h('div', {}, v.orc ? 'orçamento' : 'falta pagar', h('b', {}, v.orc ? R(v.orc) : R(prev - pago)))));
        if (v.orc) { var pct = prev / v.orc * 100; corpo.appendChild(barra(pct, pct > 100)); corpo.appendChild(h('div', { class: 'mut peq' }, pct > 100 ? 'Passou do orçamento em ' + R(prev - v.orc) + '.' : 'Ainda cabem ' + R(v.orc - prev) + ' no orçamento.')); }
        v.custos.forEach(function (c) {
          corpo.appendChild(h('div', { class: 'item' }, h('input', { type: 'checkbox', checked: c.pago, 'aria-label': 'Pago', onchange: function (e) { c.pago = e.target.checked; gravar(); desenhar(); } }),
            h('div', { class: 'tx', onclick: function () { formCusto(c); } }, h('b', {}, c.nome), h('div', { class: 'sub' }, R(c.valor) + (c.pago ? ' · pago' : ''))),
            c.pago && !c.lancado ? h('button', { class: 'b peq', onclick: function () { var l = store.get('fin-lancs', []); l.push({ id: uid(), tipo: 'gasto', valor: c.valor, cat: 'Viagem', desc: v.destino + ': ' + c.nome, data: hoje(), pag: 'pix' }); store.set('fin-lancs', l); c.lancado = true; gravar(); PP.aviso('Lançado em Finanças'); desenhar(); } }, 'lançar em finanças') : (c.lancado ? h('span', { class: 'mut peq' }, 'em finanças') : null)));
        });
        corpo.appendChild(h('button', { class: 'b', style: 'width:100%;margin-top:10px', onclick: function () { formCusto(null); } }, '+ novo custo'));
        corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-top:6px' }, 'Marque como pago e use "lançar em finanças" para o gasto entrar no relatório do mês (categoria Viagem).'));
      }
      function barra(pct, alerta) { var b = h('div', { class: 'bar' + (alerta ? ' alerta' : '') }, h('i')); b.firstChild.style.width = Math.max(0, Math.min(100, pct)) + '%'; return b; }
      function formCusto(c0) {
        var novo = !c0, d = c0 || { id: uid(), nome: '', valor: 0, pago: false };
        var nome = h('input', { placeholder: 'ex.: passagem, hotel, comida', value: d.nome }), valor = h('input', { inputmode: 'decimal', placeholder: '0,00', value: d.valor ? String(d.valor).replace('.', ',') : '' });
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'novo custo' : 'editar custo'), h('label', { class: 'l' }, 'Descrição'), nome, h('label', { class: 'l' }, 'Valor (R$)'), valor,
          h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
            var n = L.parseValor(valor.value); if (!nome.value.trim() || isNaN(n) || n <= 0) { PP.aviso('Preencha descrição e valor.'); return; }
            d.nome = nome.value.trim(); d.valor = n; if (novo) v.custos.push(d); gravar(); m.fechar(); desenhar();
          } }, 'salvar')),
          novo ? null : h('button', { class: 'b perigo', style: 'width:100%;margin-top:8px', onclick: function () { v.custos = v.custos.filter(function (x) { return x.id !== d.id; }); gravar(); m.fechar(); desenhar(); } }, 'apagar custo')]);
      }
      function abaInfo() {
        corpo.appendChild(h('div', { class: 'painel' }, h('b', {}, v.destino), h('div', { class: 'mut' }, v.ini ? br(v.ini) + (v.fim && v.fim !== v.ini ? ' a ' + br(v.fim) : '') + ' · ' + situacao(v) : 'sem data'), v.hosp ? h('div', { class: 'mut' }, 'hospedagem: ' + v.hosp) : null, v.orc ? h('div', { class: 'mut' }, 'orçamento: ' + R(v.orc)) : null));
        corpo.appendChild(h('div', { class: 'col' }, h('button', { class: 'b', onclick: function () { formViagem(v, function () { PP.recarregar(); }); } }, 'editar dados'),
          v.ini ? h('button', { class: 'b', onclick: function () { PP.abrirAgenda('Viagem: ' + v.destino, v.ini, '', 30); } }, 'colocar a ida no Google Agenda') : null));
        var obs = h('textarea', { placeholder: 'reservas, códigos, telefones, endereços…', value: v.obs || '' }); obs.addEventListener('change', function () { v.obs = obs.value; gravar(); PP.aviso('Anotações salvas'); });
        corpo.appendChild(h('label', { class: 'l' }, 'Anotações da viagem')); corpo.appendChild(obs);
        corpo.appendChild(h('button', { class: 'b perigo', style: 'width:100%;margin-top:16px', onclick: function () { PP.confirmar('Apagar a viagem "' + v.destino + '" com roteiro, mala e custos?', function () { store.set('viagens', viagens().filter(function (x) { return x.id !== v.id; })); location.hash = '#/viagens'; }, 'Apagar'); } }, 'apagar viagem'));
      }
      function desenhar() { corpo.textContent = ''; if (aba === 'roteiro') abaRoteiro(); else if (aba === 'mala') abaMala(); else if (aba === 'custos') abaCustos(); else abaInfo(); }
      var dica = L.paraData(v.ini) ? h('div', { class: 'mut peq', style: 'margin-bottom:8px' }, situacao(v)) : null;
      if (dica) el.appendChild(dica);
      el.appendChild(tabs); el.appendChild(corpo); desenhar();
    }
  });
})();
