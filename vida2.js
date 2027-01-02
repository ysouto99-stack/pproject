/* Vida 2: receitas com foto, hobbys, o que quero estudar, lista de compras */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid, hoje = PP.hoje;
  function vazio(t) { return h('div', { class: 'vazio' }, t); }
  function sobreposto(filhos) { var ov = h('div', { class: 'leitor' }, filhos); document.getElementById('app').appendChild(ov); return ov; }
  function linhas(t) { return String(t || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function copiar(texto, ok) {
    if (navigator.share) { navigator.share({ text: texto }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(function () { PP.aviso(ok || 'Copiado.'); }, function () { PP.aviso('Não consegui copiar.'); });
    else PP.aviso('Não consegui copiar.');
  }

  // ================= RECEITAS =================
  PP.tela('receitas', {
    grupo: 'vida', icone: 'receitas', titulo: 'Receitas',
    resumo: function () { var n = store.get('receitas', []).length; return n ? n + (n === 1 ? ' receita' : ' receitas') : ''; },
    abrir: function (el, acoes) {
      var busca = h('input', { type: 'search', placeholder: 'Buscar receita ou ingrediente…' }), lista = h('div');
      function desenhar() {
        var q = L.semAcento(busca.value.toLowerCase().trim()), l = store.get('receitas', []).filter(function (r) { return !q || L.semAcento((r.nome + ' ' + r.ingredientes).toLowerCase()).indexOf(q) >= 0; });
        lista.textContent = ''; if (!l.length) lista.appendChild(vazio(q ? 'Nada encontrado.' : 'Nenhuma receita. Toque em "nova receita".'));
        l.sort(function (a, b) { return a.nome < b.nome ? -1 : 1; }).forEach(function (r) {
          var meta = [r.porcoes ? r.porcoes + ' porções' : '', r.tempo || ''].filter(Boolean).join(' · ');
          lista.appendChild(h('div', { class: 'item', onclick: function () { ver(r.id); } },
            r.foto ? h('div', { style: 'width:64px;flex:none;overflow:hidden' }, PP.midia.elemento('rec-' + r.id, 'img')) : null,
            h('div', { class: 'tx' }, h('b', {}, r.nome), meta ? h('div', { class: 'sub' }, meta) : null)));
        });
      }
      busca.addEventListener('input', desenhar);
      function ver(id) {
        var r = store.get('receitas', []).filter(function (x) { return x.id === id; })[0]; if (!r) return;
        var ov = sobreposto([
          h('div', { class: 'lin', style: 'margin-bottom:8px' }, h('button', { class: 'b peq', onclick: function () { ov.remove(); desenhar(); } }, '← voltar'), h('span', { style: 'flex:1' }),
            h('button', { class: 'b peq', onclick: function () { copiar(r.nome + '\n\nIngredientes:\n' + r.ingredientes + '\n\nModo de preparo:\n' + r.passos, 'Receita copiada.'); } }, 'compartilhar'),
            h('button', { class: 'b peq', onclick: function () { ov.remove(); form(r); } }, 'editar')),
          h('h2', { class: 'sec', style: 'margin-top:0' }, r.nome),
          h('div', { class: 'sub mut' }, [r.porcoes ? r.porcoes + ' porções' : '', r.tempo || ''].filter(Boolean).join(' · ')),
          r.foto ? h('div', { style: 'margin:10px 0' }, PP.midia.elemento('rec-' + r.id, 'img')) : null,
          h('h2', { class: 'sec' }, 'ingredientes'), h('div', {}, linhas(r.ingredientes).map(function (x) { return h('div', { class: 'item' }, h('div', { class: 'tx' }, x)); })),
          h('h2', { class: 'sec' }, 'modo de preparo'), h('div', {}, linhas(r.passos).map(function (x, i) { return h('div', { class: 'item' }, h('b', { class: 'fixo' }, (i + 1) + '.'), h('div', { class: 'tx' }, x)); })),
          r.obs ? h('div', { class: 'sub mut', style: 'margin-top:10px' }, r.obs) : null,
          h('button', { class: 'b peq', style: 'margin:12px 8px 0 0', onclick: function () { PP.exportar.receitas([r], r.nome); } }, 'exportar (PDF ou texto)'),
          h('button', { class: 'b peq', style: 'margin-top:12px', onclick: function () {
            var ing = linhas(r.ingredientes); PP.confirmar('Enviar ' + ing.length + ' ingredientes para a lista de compras?', function () { PP.compras.adicionar(ing); PP.aviso('Adicionado à lista de compras.'); }, 'Enviar');
          } }, 'ingredientes → lista de compras')]);
      }
      function form(r0) {
        var novo = !r0, r = r0 || { id: uid(), nome: '', porcoes: '', tempo: '', ingredientes: '', passos: '', obs: '', foto: false }, fotoBlob = null, tirarFoto = false;
        var nome = h('input', { value: r.nome, placeholder: 'ex.: bolo de cenoura' }), por = h('input', { type: 'number', inputmode: 'numeric', value: r.porcoes || '', placeholder: 'porções' }), tem = h('input', { value: r.tempo || '', placeholder: 'tempo (ex.: 40 min)' });
        var ing = h('textarea', { placeholder: 'Um ingrediente por linha', style: 'min-height:110px' }, ''), pas = h('textarea', { placeholder: 'Um passo por linha', style: 'min-height:130px' }, ''), obs = h('input', { value: r.obs || '', placeholder: 'observações (opcional)' });
        ing.value = r.ingredientes || ''; pas.value = r.passos || '';
        var prev = h('div', { style: 'margin:8px 0' }); if (r.foto) prev.appendChild(PP.midia.elemento('rec-' + r.id, 'img'));
        function escolhida(e) {
          var f = e.target.files && e.target.files[0]; if (!f) return;
          PP.foto.reduzir(f, 1000, 0.75).then(function (b) { fotoBlob = b; prev.textContent = ''; var im = h('img', { style: 'width:100%;display:block' }); im.src = URL.createObjectURL(b); prev.appendChild(im); }, function () { PP.aviso('Não consegui ler essa imagem.'); });
        }
        var cam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', style: 'display:none', onchange: escolhida }), gal = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: escolhida });
        var ov = sobreposto([
          h('div', { class: 'lin', style: 'margin-bottom:8px' }, h('button', { class: 'b peq', onclick: function () { ov.remove(); desenhar(); } }, '← cancelar'), h('span', { style: 'flex:1' }),
            novo ? null : h('button', { class: 'b peq perigo', onclick: function () { PP.confirmar('Apagar esta receita?', function () { store.set('receitas', store.get('receitas', []).filter(function (x) { return x.id !== r.id; })); PP.arq.blobDel('rec-' + r.id); ov.remove(); desenhar(); }, 'Apagar'); } }, 'apagar')),
          h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'nova receita' : 'editar receita'),
          h('div', { class: 'col' }, nome, h('div', { class: 'lin' }, por, tem), h('label', { class: 'l' }, 'Ingredientes'), ing, h('label', { class: 'l' }, 'Modo de preparo'), pas, obs,
            h('label', { class: 'l' }, 'Foto'), prev, cam, gal,
            h('div', { class: 'lin' }, h('button', { class: 'b', type: 'button', onclick: function () { cam.click(); } }, 'tirar foto'), h('button', { class: 'b', type: 'button', onclick: function () { gal.click(); } }, 'da galeria'),
              r.foto ? h('button', { class: 'b perigo', type: 'button', onclick: function () { r.foto = false; fotoBlob = null; tirarFoto = true; prev.textContent = ''; } }, 'remover') : null),
            h('button', { class: 'b pri', style: 'margin-top:12px', onclick: function () {
              if (!nome.value.trim()) { PP.aviso('Dê um nome à receita.'); return; }
              r.nome = nome.value.trim(); r.porcoes = por.value; r.tempo = tem.value.trim(); r.ingredientes = ing.value.trim(); r.passos = pas.value.trim(); r.obs = obs.value.trim();
              function gravar() {
                var l = store.get('receitas', []); if (novo) l.push(r); else l = l.map(function (x) { return x.id === r.id ? r : x; });
                if (!store.set('receitas', l)) { PP.aviso('Sem espaço para salvar.'); return; }
                ov.remove(); desenhar();
              }
              if (fotoBlob) PP.arq.blobPut('rec-' + r.id, fotoBlob).then(function () { r.foto = true; gravar(); }, function () { PP.aviso('Não consegui salvar a foto.'); });
              else { if (tirarFoto && !r.foto) PP.arq.blobDel('rec-' + r.id); gravar(); }
            } }, 'Salvar'))]);
      }
      el.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin-bottom:10px', onclick: function () { form(null); } }, 'nova receita'));
      el.appendChild(busca); el.appendChild(h('div', { class: 'lin', style: 'justify-content:flex-end;margin:6px 0' }, h('button', { class: 'b peq', onclick: function () { var q = L.semAcento(busca.value.toLowerCase().trim()); PP.exportar.receitas(store.get('receitas', []).filter(function (r) { return !q || L.semAcento((r.nome + ' ' + r.ingredientes).toLowerCase()).indexOf(q) >= 0; }), 'receitas'); } }, 'exportar receitas'))); el.appendChild(lista); desenhar();
    }
  });

  // ================= HOBBYS =================
  PP.tela('hobbys', {
    grupo: 'vida', icone: 'hobbys', titulo: 'Hobbys',
    resumo: function () { var n = store.get('hobbys', []).length; return n ? n + (n === 1 ? ' hobby' : ' hobbys') : ''; },
    abrir: function (el) {
      var lista = h('div');
      function medidaPrincipal(b) { return b.tempo ? 'tempo' : (b.qtd ? 'qtd' : 'sessoes'); }
      function rotulo(b, v) { var m = medidaPrincipal(b); return m === 'tempo' ? (v >= 60 ? Math.floor(v / 60) + 'h' + (v % 60 ? ' ' + v % 60 + 'min' : '') : v + ' min') : m === 'qtd' ? v + ' ' + (b.unid || '') : v + (v === 1 ? ' sessão' : ' sessões'); }
      function semana(b) { var w = L.hobbySemanas(b.sessoes, 1, medidaPrincipal(b), hoje()); return w[0].v; }
      function desenhar() {
        var l = store.get('hobbys', []); lista.textContent = ''; if (!l.length) lista.appendChild(vazio('Nenhum hobby. Crie o seu com "novo hobby".'));
        l.forEach(function (b) {
          var v = semana(b), seq = L.sequenciaDias((b.sessoes || []).map(function (x) { return x.data; }), hoje());
          lista.appendChild(h('div', { class: 'item', onclick: function () { detalhe(b.id); } }, h('div', { class: 'tx' }, h('b', {}, b.nome),
            h('div', { class: 'sub' }, 'semana: ' + rotulo(b, v) + (b.meta ? ' / ' + rotulo(b, b.meta) : '') + (seq ? ' · ' + seq + (seq === 1 ? ' dia seguido' : ' dias seguidos') : '')),
            b.meta ? h('div', { class: 'bar' + (v >= b.meta ? '' : ''), style: 'margin-bottom:0' }, h('i', { style: 'width:' + Math.min(100, Math.round(v / b.meta * 100)) + '%' })) : null)));
        });
      }
      function formHobby(b0, ok) {
        var novo = !b0, b = b0 || { id: uid(), nome: '', tempo: true, qtd: false, unid: '', nivel: false, meta: 0, sessoes: [] };
        var nome = h('input', { value: b.nome, placeholder: 'ex.: violão, corrida, leitura' }), t = h('input', { type: 'checkbox', checked: b.tempo }), q = h('input', { type: 'checkbox', checked: b.qtd }), n = h('input', { type: 'checkbox', checked: b.nivel });
        var un = h('input', { value: b.unid || '', placeholder: 'unidade (ex.: páginas, km, músicas)' }), meta = h('input', { type: 'number', inputmode: 'numeric', value: b.meta || '', placeholder: 'meta da semana (opcional)' });
        function ck(i, tx) { return h('label', { class: 'lin', style: 'align-items:center;gap:10px;margin:6px 0' }, i, h('span', {}, tx)); }
        var dica = h('div', { class: 'sub mut peq' }, '');
        function dicaMeta() { dica.textContent = 'meta em ' + (t.checked ? 'minutos' : q.checked ? (un.value || 'unidades') : 'sessões') + ' por semana'; }
        [t, q, un].forEach(function (x) { x.addEventListener('input', dicaMeta); x.addEventListener('change', dicaMeta); }); dicaMeta();
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'novo hobby' : 'editar hobby'), h('div', { class: 'col' }, nome, h('div', { class: 'mut peq' }, 'o que acompanhar:'), ck(t, 'tempo (minutos)'), ck(q, 'quantidade'), un, ck(n, 'nível (1 a 5)'), meta, dica,
          h('div', { class: 'lin', style: 'margin-top:8px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
            if (!nome.value.trim()) { PP.aviso('Dê um nome ao hobby.'); return; }
            b.nome = nome.value.trim(); b.tempo = t.checked; b.qtd = q.checked; b.unid = un.value.trim(); b.nivel = n.checked; b.meta = Math.max(0, Math.round(+meta.value) || 0);
            var l = store.get('hobbys', []); if (novo) l.push(b); else l = l.map(function (x) { return x.id === b.id ? b : x; }); store.set('hobbys', l); m.fechar(); ok(b);
          } }, 'salvar')))]);
      }
      function novaSessao(b, ok) {
        var d = h('input', { type: 'date', value: hoje() }), min = h('input', { type: 'number', inputmode: 'numeric', placeholder: 'minutos' }), qtd = h('input', { type: 'number', inputmode: 'decimal', placeholder: b.unid || 'quantidade' }), niv = h('select', {}, [1, 2, 3, 4, 5].map(function (i) { return h('option', { value: i }, 'nível ' + i); })), obs = h('input', { placeholder: 'observação (opcional)' });
        var u = b.sessoes && b.sessoes.length ? b.sessoes[b.sessoes.length - 1] : null; if (u && u.nivel) niv.value = u.nivel;
        var campos = [d]; if (b.tempo) campos.push(min); if (b.qtd) campos.push(qtd); if (b.nivel) campos.push(niv); campos.push(obs);
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, 'sessão · ' + b.nome), h('div', { class: 'col' }, campos, h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
          if (!d.value) { PP.aviso('Escolha a data.'); return; }
          if (b.tempo && !(+min.value > 0)) { PP.aviso('Informe os minutos.'); return; }
          if (b.qtd && !(+String(qtd.value).replace(',', '.') > 0)) { PP.aviso('Informe a quantidade.'); return; }
          var s = { id: uid(), data: d.value, obs: obs.value.trim() }; if (b.tempo) s.min = Math.round(+min.value); if (b.qtd) s.qtd = +String(qtd.value).replace(',', '.'); if (b.nivel) s.nivel = +niv.value;
          var l = store.get('hobbys', []); l.forEach(function (x) { if (x.id === b.id) { x.sessoes = x.sessoes || []; x.sessoes.push(s); b.sessoes = x.sessoes; } }); store.set('hobbys', l); m.fechar(); ok();
        } }, 'salvar')))]);
      }
      function detalhe(id) {
        var ov = sobreposto([]);
        function pintar() {
          var b = store.get('hobbys', []).filter(function (x) { return x.id === id; })[0]; if (!b) { ov.remove(); desenhar(); return; }
          ov.textContent = '';
          var med = medidaPrincipal(b), sem = L.hobbySemanas(b.sessoes, 8, med, hoje()), mx = Math.max.apply(null, sem.map(function (x) { return x.v; }).concat([b.meta || 0, 1])), col = h('div', { class: 'col-barras' });
          sem.forEach(function (w) { col.appendChild(h('div', {}, h('span', {}, h('i', { style: 'height:' + Math.round(w.v / mx * 100) + '%' })), w.ini.slice(8) + '/' + w.ini.slice(5, 7))); });
          var v = sem[sem.length - 1].v, seq = L.sequenciaDias((b.sessoes || []).map(function (x) { return x.data; }), hoje());
          ov.appendChild(h('div', { class: 'lin', style: 'margin-bottom:8px' }, h('button', { class: 'b peq', onclick: function () { ov.remove(); desenhar(); } }, '← voltar'), h('span', { style: 'flex:1' }),
            h('button', { class: 'b peq', onclick: function () { formHobby(b, pintar); } }, 'editar'),
            h('button', { class: 'b peq perigo', onclick: function () { PP.confirmar('Apagar o hobby "' + b.nome + '" e todas as sessões?', function () { store.set('hobbys', store.get('hobbys', []).filter(function (x) { return x.id !== b.id; })); ov.remove(); desenhar(); }, 'Apagar'); } }, 'apagar')));
          ov.appendChild(h('h2', { class: 'sec', style: 'margin-top:0' }, b.nome));
          ov.appendChild(h('div', { class: 'tot-grid' }, h('div', {}, h('b', {}, rotulo(b, v)), h('span', {}, 'esta semana' + (b.meta ? ' (meta ' + rotulo(b, b.meta) + ')' : ''))), h('div', {}, h('b', {}, seq), h('span', {}, 'dias seguidos'))));
          if (b.meta) ov.appendChild(h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.min(100, Math.round(v / b.meta * 100)) + '%' })));
          ov.appendChild(h('div', { class: 'sub mut peq', style: 'margin-top:10px' }, 'últimas 8 semanas (início na segunda)')); ov.appendChild(col);
          ov.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin:10px 0', onclick: function () { novaSessao(b, pintar); } }, 'registrar sessão'));
          var ss = (b.sessoes || []).slice().sort(function (x, y) { return x.data < y.data ? 1 : (x.data > y.data ? -1 : 0); });
          if (!ss.length) ov.appendChild(vazio('Nenhuma sessão ainda.'));
          ss.slice(0, 40).forEach(function (s) {
            var partes = []; if (b.tempo && s.min != null) partes.push(s.min + ' min'); if (b.qtd && s.qtd != null) partes.push(s.qtd + ' ' + (b.unid || '')); if (b.nivel && s.nivel) partes.push('nível ' + s.nivel);
            ov.appendChild(h('div', { class: 'item' }, h('div', { class: 'tx' }, h('b', {}, s.data.split('-').reverse().join('/') + ' · ' + (partes.join(' · ') || 'sessão')), s.obs ? h('div', { class: 'sub' }, s.obs) : null),
              h('button', { class: 'b peq perigo', 'aria-label': 'Apagar sessão', onclick: function () { var l = store.get('hobbys', []); l.forEach(function (x) { if (x.id === b.id) x.sessoes = x.sessoes.filter(function (y) { return y.id !== s.id; }); }); store.set('hobbys', l); pintar(); } }, '×')));
          });
        }
        pintar();
      }
      el.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin-bottom:10px', onclick: function () { formHobby(null, function (b) { desenhar(); detalhe(b.id); }); } }, 'novo hobby'));
      el.appendChild(lista); desenhar();
    }
  });

  // ================= O QUE QUERO ESTUDAR =================
  var PRIO = [[1, 'alta'], [2, 'média'], [3, 'baixa']], STAT = [['quero', 'quero estudar'], ['estudando', 'estudando'], ['concluido', 'concluído']];
  PP.tela('estudar', {
    grupo: 'vida', icone: 'estudar', titulo: 'O que quero estudar',
    resumo: function () { var n = store.get('estudar', []).filter(function (x) { return x.status !== 'concluido'; }).length; return n ? n + ' em aberto' : ''; },
    abrir: function (el) {
      var filtro = 'abertos', lista = h('div'), abas = h('div', { class: 'tab2' });
      function desenhar() {
        var l = store.get('estudar', []).filter(function (x) { return filtro === 'abertos' ? x.status !== 'concluido' : x.status === 'concluido'; });
        l.sort(function (a, b) { return (a.status === 'estudando' ? 0 : 1) - (b.status === 'estudando' ? 0 : 1) || (a.prio || 2) - (b.prio || 2); });
        lista.textContent = ''; if (!l.length) lista.appendChild(vazio(filtro === 'abertos' ? 'Nada na lista. Adicione um tema.' : 'Nada concluído ainda.'));
        l.forEach(function (x) {
          lista.appendChild(h('div', { class: 'item', onclick: function () { form(x); } }, h('div', { class: 'tx' }, h('b', {}, x.tema),
            h('div', { class: 'sub' }, 'prioridade ' + PRIO.filter(function (p) { return p[0] === (x.prio || 2); })[0][1] + ' · ' + STAT.filter(function (s) { return s[0] === x.status; })[0][1] + (linhas(x.links).length ? ' · ' + linhas(x.links).length + ' link(s)' : '')))));
        });
      }
      function abasDesenhar() { abas.textContent = ''; [['abertos', 'em aberto'], ['concluidos', 'concluídos']].forEach(function (o) { abas.appendChild(h('button', { class: 'b' + (o[0] === filtro ? ' on' : ''), onclick: function () { filtro = o[0]; abasDesenhar(); desenhar(); } }, o[1])); }); }
      function form(x0) {
        var novo = !x0, x = x0 || { id: uid(), tema: '', prio: 2, status: 'quero', links: '', notas: '' };
        var tema = h('input', { value: x.tema, placeholder: 'ex.: terapia cognitivo-comportamental' }), prio = h('select', {}, PRIO.map(function (p) { return h('option', { value: p[0] }, 'prioridade ' + p[1]); })), st = h('select', {}, STAT.map(function (s) { return h('option', { value: s[0] }, s[1]); }));
        prio.value = x.prio || 2; st.value = x.status;
        var links = h('textarea', { placeholder: 'Links, um por linha', style: 'min-height:70px' }), notas = h('textarea', { placeholder: 'Anotações', style: 'min-height:90px' }); links.value = x.links || ''; notas.value = x.notas || '';
        var abrirL = h('div'); function pintaLinks() { abrirL.textContent = ''; linhas(links.value).filter(L.ehLinkWeb).forEach(function (u) { abrirL.appendChild(h('a', { class: 'b peq', href: u, target: '_blank', rel: 'noopener', style: 'display:block;margin:4px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, u)); }); } pintaLinks(); links.addEventListener('input', pintaLinks);
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'novo tema' : 'editar tema'), h('div', { class: 'col' }, tema, prio, st, links, abrirL, notas,
          h('div', { class: 'lin', style: 'margin-top:8px' }, novo ? null : h('button', { class: 'b perigo', onclick: function () { PP.confirmar('Apagar este tema?', function () { store.set('estudar', store.get('estudar', []).filter(function (y) { return y.id !== x.id; })); m.fechar(); desenhar(); }, 'Apagar'); } }, 'apagar'),
            h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
              if (!tema.value.trim()) { PP.aviso('Escreva o tema.'); return; }
              x.tema = tema.value.trim(); x.prio = +prio.value; x.status = st.value; x.links = links.value.trim(); x.notas = notas.value.trim();
              var l = store.get('estudar', []); if (novo) l.push(x); else l = l.map(function (y) { return y.id === x.id ? x : y; }); store.set('estudar', l); m.fechar(); desenhar();
            } }, 'salvar')))]);
      }
      el.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin-bottom:10px', onclick: function () { form(null); } }, 'novo tema'));
      el.appendChild(abas); el.appendChild(lista); abasDesenhar(); desenhar();
    }
  });

  // ================= LISTA DE COMPRAS =================
  function dadosCompras() {
    var d = store.get('compras', null);
    if (!d || !Array.isArray(d.listas) || !d.listas.length) { d = { ativa: 'mercado', listas: [{ id: 'mercado', nome: 'Mercado', itens: [] }, { id: 'outros', nome: 'Outros', itens: [] }], hist: [] }; }
    d.hist = d.hist || []; if (!d.listas.some(function (l) { return l.id === d.ativa; })) d.ativa = d.listas[0].id; return d;
  }
  PP.compras = {
    adicionar: function (nomes, listaId) {
      var d = dadosCompras(), l = d.listas.filter(function (x) { return x.id === (listaId || d.ativa); })[0] || d.listas[0];
      nomes.forEach(function (n) { n = String(n).trim(); if (!n) return; if (!l.itens.some(function (i) { return i.nome.toLowerCase() === n.toLowerCase() && !i.ok; })) l.itens.push({ id: uid(), nome: n, qtd: '', ok: false }); if (d.hist.indexOf(n) < 0) d.hist.push(n); });
      store.set('compras', d);
    }
  };
  PP.tela('compras', {
    grupo: 'vida', icone: 'compras', titulo: 'Lista de compras',
    resumo: function () { var d = dadosCompras(), n = 0; d.listas.forEach(function (l) { n += l.itens.filter(function (i) { return !i.ok; }).length; }); return n ? n + ' para comprar' : ''; },
    abrir: function (el) {
      var d = dadosCompras(), abas = h('div', { class: 'lin', style: 'flex-wrap:wrap;gap:6px;margin-bottom:10px' }), corpo = h('div');
      function salvar() { store.set('compras', d); }
      function atual() { return d.listas.filter(function (l) { return l.id === d.ativa; })[0]; }
      function desenhar() {
        abas.textContent = '';
        d.listas.forEach(function (l) { abas.appendChild(h('button', { class: 'b peq' + (l.id === d.ativa ? ' on' : ''), onclick: function () { d.ativa = l.id; salvar(); desenhar(); } }, l.nome + (l.itens.filter(function (i) { return !i.ok; }).length ? ' (' + l.itens.filter(function (i) { return !i.ok; }).length + ')' : ''))); });
        abas.appendChild(h('button', { class: 'b peq', 'aria-label': 'Nova lista', onclick: function () { PP.pedir('Nome da nova lista', '', function (v) { if (!v) return; var id = uid(); d.listas.push({ id: id, nome: v, itens: [] }); d.ativa = id; salvar(); desenhar(); }); } }, '+'));
        var l = atual(); corpo.textContent = '';
        var nome = h('input', { placeholder: 'Adicionar item…', list: 'sug-compras', enterkeyhint: 'done', autocomplete: 'off' }), qtd = h('input', { placeholder: 'qtd', style: 'max-width:80px', autocomplete: 'off' }), sug = h('datalist', { id: 'sug-compras' }, d.hist.slice(-60).map(function (n) { return h('option', { value: n }); }));
        function add() {
          var n = nome.value.trim(); if (!n) return;
          l.itens.push({ id: uid(), nome: n, qtd: qtd.value.trim(), ok: false }); if (d.hist.indexOf(n) < 0) d.hist.push(n); salvar(); desenhar(); setTimeout(function () { var i = corpo.querySelector('input[list]'); if (i) i.focus(); }, 30);
        }
        nome.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); }); qtd.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
        corpo.appendChild(h('div', { class: 'lin', style: 'margin-bottom:10px' }, nome, qtd, h('button', { class: 'b pri', onclick: add }, '+'), sug));
        var pend = l.itens.filter(function (i) { return !i.ok; }), feitos = l.itens.filter(function (i) { return i.ok; });
        if (!l.itens.length) corpo.appendChild(vazio('Lista vazia.'));
        pend.concat(feitos).forEach(function (i) {
          corpo.appendChild(h('div', { class: 'item' + (i.ok ? ' feito' : '') }, h('input', { type: 'checkbox', checked: i.ok, 'aria-label': i.nome, onchange: function (e) { i.ok = e.target.checked; salvar(); desenhar(); } }),
            h('div', { class: 'tx' }, h('b', {}, i.nome + (i.qtd ? ' · ' + i.qtd : ''))),
            h('button', { class: 'b peq perigo', 'aria-label': 'Remover', onclick: function () { l.itens = l.itens.filter(function (y) { return y.id !== i.id; }); salvar(); desenhar(); } }, '×')));
        });
        corpo.appendChild(h('div', { class: 'lin', style: 'margin-top:14px;flex-wrap:wrap' },
          feitos.length ? h('button', { class: 'b peq', onclick: function () { l.itens = pend; salvar(); desenhar(); } }, 'limpar ' + feitos.length + ' comprado(s)') : null,
          pend.length ? h('button', { class: 'b peq', onclick: function () { copiar(l.nome + ':\n' + pend.map(function (i) { return '- ' + i.nome + (i.qtd ? ' (' + i.qtd + ')' : ''); }).join('\n'), 'Lista copiada.'); } }, 'compartilhar') : null,
          h('button', { class: 'b peq', onclick: function () { PP.pedir('Renomear lista', l.nome, function (v) { if (v) { l.nome = v; salvar(); desenhar(); } }); } }, 'renomear'),
          d.listas.length > 1 ? h('button', { class: 'b peq perigo', onclick: function () { PP.confirmar('Apagar a lista "' + l.nome + '"?', function () { d.listas = d.listas.filter(function (y) { return y.id !== l.id; }); d.ativa = d.listas[0].id; salvar(); desenhar(); }, 'Apagar'); } }, 'apagar lista') : null));
      }
      el.appendChild(abas); el.appendChild(corpo); desenhar();
    }
  });
})();
