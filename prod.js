/* Produtividade */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid, hoje = PP.hoje;
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function bonita(s) { var d = L.paraData(s); return d ? DSEM[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] : s; }
  function vazio(t) { return h('div', { class: 'vazio' }, t); }

  // ================= TAREFAS =================
  function tarefasPendentes() { return store.get('tarefas', []).filter(function (t) { return !t.feita; }); }
  PP.tela('tarefas', {
    grupo: 'prod', icone: 'tarefas', titulo: 'Tarefas',
    resumo: function () {
      var p = tarefasPendentes(), h0 = new Date(), v = p.filter(function (t) { return t.prazo && L.diasEntre(h0, L.paraData(t.prazo)) <= 1; }).length;
      return v ? v + ' vencendo' : (p.length ? p.length + ' pendentes' : '');
    },
    abrir: function (el) {
      var txt = h('input', { placeholder: 'Nova tarefa…', enterkeyhint: 'done' }), prazo = h('input', { type: 'date' }), lista = h('div');
      function add() {
        var t = txt.value.trim(); if (!t) return;
        var l = store.get('tarefas', []); l.push({ id: uid(), texto: t, prazo: prazo.value || '', feita: false, criada: hoje() }); store.set('tarefas', l);
        txt.value = ''; prazo.value = ''; desenhar();
      }
      txt.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      function desenhar() {
        var l = store.get('tarefas', []), h0 = new Date(); lista.textContent = '';
        l.sort(function (a, b) { return (a.feita - b.feita) || ((a.prazo || '9999') < (b.prazo || '9999') ? -1 : 1); });
        if (!l.length) lista.appendChild(vazio('Nenhuma tarefa. Que tal começar por uma?'));
        var ROT = { atrasadas: 'atrasadas', hoje: 'hoje', semana: 'próximos 7 dias', depois: 'mais adiante', sem: 'sem prazo' }, ultimo = '';
        l.forEach(function (t) {
          var gp = t.feita ? 'feitas' : L.grupoPrazo(t.prazo, h0); if (gp !== ultimo) { ultimo = gp; lista.appendChild(h('div', { class: 'cab-sec' }, gp === 'feitas' ? 'concluídas' : ROT[gp])); }
          var q = t.prazo && !t.feita ? L.faltam(t.prazo, h0) : '', cls = /atras/.test(q) ? 'atraso' : (q === 'vence hoje' ? 'hoje' : 'mut');
          lista.appendChild(h('div', { class: 'item' + (t.feita ? ' feito' : '') },
            h('input', { type: 'checkbox', checked: t.feita, onchange: function (e) { t.feita = e.target.checked; store.set('tarefas', l); desenhar(); } }),
            h('div', { class: 'tx' }, h('b', {}, t.texto), t.prazo ? h('div', { class: 'sub ' + cls }, bonita(t.prazo) + (q ? ' · ' + q : '')) : null),
            t.prazo && !t.feita ? h('button', { class: 'b peq', 'aria-label': 'Avisar-me', onclick: function () { PP.lembrar({ titulo: t.texto, data: t.prazo, hora: '' }); } }, 'avisar') : null,
            h('button', { class: 'b peq perigo', 'aria-label': 'Apagar', onclick: function () { store.set('tarefas', l.filter(function (x) { return x.id !== t.id; })); desenhar(); } }, '×')));
        });
        var feitas = l.filter(function (t) { return t.feita; }).length;
        if (feitas) lista.appendChild(h('button', { class: 'b peq', onclick: function () { store.set('tarefas', l.filter(function (t) { return !t.feita; })); desenhar(); } }, 'Limpar ' + feitas + ' concluída(s)'));
      }
      el.appendChild(h('div', { class: 'col' }, txt, h('div', { class: 'lin' }, h('label', { class: 'l fixo', style: 'margin:0' }, 'Prazo (opcional)'), prazo), h('button', { class: 'b pri', onclick: add }, 'Adicionar')));
      el.appendChild(h('div', { style: 'height:14px' })); el.appendChild(lista); desenhar();
    }
  });

  // ================= AGENDA =================
  PP.tela('agenda', {
    grupo: 'prod', icone: 'agenda', titulo: 'Agenda',
    resumo: function () { var n = store.get('agenda', []).filter(function (e) { return e.data === hoje(); }).length; return n ? n + ' hoje' : ''; },
    abrir: function (el, acoes) {
      var lista = h('div');
      function desenhar() {
        var ev = store.get('agenda', []), h0 = hoje(); lista.textContent = '';
        var fut = ev.filter(function (e) { return e.data >= h0; }).sort(function (a, b) { return (a.data + (a.hora || '')) < (b.data + (b.hora || '')) ? -1 : 1; });
        if (!fut.length) lista.appendChild(vazio('Nada marcado daqui para frente.'));
        var ult = '';
        fut.forEach(function (e) {
          if (e.data !== ult) { ult = e.data; lista.appendChild(h('h2', { class: 'sec' }, e.data === h0 ? 'Hoje · ' + bonita(e.data) : bonita(e.data))); }
          lista.appendChild(h('div', { class: 'item' }, h('div', { class: 'tx' }, h('b', {}, (e.hora ? e.hora + ' · ' : '') + e.titulo), e.local ? h('div', { class: 'sub' }, '' + e.local) : null),
            h('button', { class: 'b peq', 'aria-label': 'Avisar-me', onclick: function () { PP.lembrar({ titulo: e.titulo, data: e.data, hora: e.hora }); } }, 'avisar'),
            h('button', { class: 'b peq perigo', onclick: function () { store.set('agenda', store.get('agenda', []).filter(function (x) { return x.id !== e.id; })); desenhar(); } }, '×')));
        });
        var passados = ev.length - fut.length;
        if (passados > 0) lista.appendChild(h('button', { class: 'b peq', onclick: function () { PP.confirmar('Apagar ' + passados + ' compromisso(s) que já passaram?', function () { store.set('agenda', store.get('agenda', []).filter(function (e) { return e.data >= hoje(); })); desenhar(); }, 'Apagar'); } }, 'Limpar passados (' + passados + ')'));
      }
      function novo() {
        var t = h('input', { placeholder: 'Título' }), d = h('input', { type: 'date', value: hoje() }), hr = h('input', { type: 'time' }), lo = h('input', { placeholder: 'Local (opcional)' });
        var m = PP.modal([h('h2', { class: 'sec' }, 'Novo compromisso'), h('div', { class: 'col' }, t, d, hr, lo,
          h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'), h('button', { class: 'b pri', onclick: function () {
            if (!t.value.trim() || !d.value) { PP.aviso('Preencha título e data.'); return; }
            var ev = store.get('agenda', []); ev.push({ id: uid(), titulo: t.value.trim(), data: d.value, hora: hr.value, local: lo.value.trim() }); store.set('agenda', ev); m.fechar(); desenhar();
          } }, 'Salvar')))]);
      }
      function importar() {
        PP.lerArquivos('.ics,text/calendar', false, function (arq) {
          var r = L.lerIcs(arq[0].texto), ev = store.get('agenda', []), n = 0;
          r.eventos.forEach(function (e) {
            if (!ev.some(function (x) { return x.titulo === e.titulo && x.data === e.data && x.hora === e.hora; })) { e.id = uid(); ev.push(e); n++; }
          });
          store.set('agenda', ev); desenhar();
          PP.aviso(n + ' compromisso(s) importado(s)' + (r.repetidos ? ' · ' + r.repetidos + ' repetido(s) ignorado(s)' : ''));
        });
      }
      acoes.appendChild(h('button', { class: 'b peq', onclick: importar }, '.ics')); acoes.appendChild(h('button', { class: 'b pri peq', onclick: novo }, '+ Novo'));
      el.appendChild(lista); desenhar();
    }
  });

  // ================= HABITOS =================
  PP.tela('habitos', {
    grupo: 'prod', icone: 'habitos', titulo: 'Hábitos',
    resumo: function () {
      var hs = store.get('habitos', []), m = store.get('habitos-marcas', {}), h0 = hoje();
      if (!hs.length) return '';
      var fe = hs.filter(function (x) { return x.tipo !== 'evitar' && (m[x.id] || []).indexOf(h0) >= 0; }).length, tot = hs.filter(function (x) { return x.tipo !== 'evitar'; }).length;
      return tot ? fe + '/' + tot + ' hoje' : '';
    },
    abrir: function (el, acoes) {
      var lista = h('div');
      function semanaAtual(marcas) {
        var d = new Date(), dow = (d.getDay() + 6) % 7, n = 0;   // semana comeca na segunda
        for (var i = 0; i <= dow; i++) { var x = new Date(d.getTime()); x.setDate(d.getDate() - i); if (marcas.indexOf(L.dia(x)) >= 0) n++; }
        return n;
      }
      function desenhar() {
        var hs = store.get('habitos', []), marcas = store.get('habitos-marcas', {}); lista.textContent = '';
        if (!hs.length) lista.appendChild(vazio('Crie o primeiro hábito (ex.: beber água, estudar 1h, ficar sem fumar).'));
        hs.forEach(function (hb) {
          var ms = marcas[hb.id] = marcas[hb.id] || [], evitar = hb.tipo === 'evitar', info;
          if (evitar) {
            var ult = ms.slice().sort().pop(), base = ult || hb.criado || hoje();
            info = L.diasEntre(L.paraData(base), new Date()) + ' dias limpos';
          } else {
            var seq = L.sequencia(ms, new Date()), meta = hb.meta || 7;
            info = meta < 7 ? '' + semanaAtual(ms) + '/' + meta + ' esta semana' : '' + seq + ' dia(s) seguidos';
          }
          var grade = h('div', { class: 'grade-hab' });
          for (var i = 6; i >= 0; i--) {
            (function (i) {
              var d = new Date(); d.setDate(d.getDate() - i); var k = L.dia(d), on = ms.indexOf(k) >= 0;
              grade.appendChild(h('button', { class: 'dia' + (on ? (evitar ? ' slip' : ' on') : '') + (i === 0 ? ' hj' : ''), onclick: function () {
                var j = ms.indexOf(k); if (j >= 0) ms.splice(j, 1); else ms.push(k); store.set('habitos-marcas', marcas); desenhar();
              } }, DSEM[d.getDay()], h('br'), d.getDate()));
            })(i);
          }
          lista.appendChild(h('div', { class: 'painel' }, h('div', { class: 'lin' }, h('div', {}, h('b', {}, (evitar ? '[evitar] ' : '') + hb.nome), h('div', { class: 'sub mut peq' }, info + (evitar ? ' · toque no dia que escorregou' : ''))),
            h('div', { class: 'lin', style: 'gap:6px;flex:none' }, h('button', { class: 'b peq fixo', onclick: function () { historico(hb); } }, 'histórico'), h('button', { class: 'b peq fixo', 'aria-label': 'Opções', onclick: function () { opcoes(hb); } }, '⋯'))), grade));
        });
      }
      function historico(hb0) {
        var evitar = hb0.tipo === 'evitar', MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        var hj = hoje(), ano = +hj.slice(0, 4), mes = +hj.slice(5, 7) - 1, corpo = h('div'), ov = h('div', { class: 'leitor' });
        function p2(n) { return (n < 10 ? '0' : '') + n; }
        function pintar() {
          var marcas = store.get('habitos-marcas', {}), ms = marcas[hb0.id] = marcas[hb0.id] || [], pre = ano + '-' + p2(mes + 1) + '-', noMes = ms.filter(function (d) { return d.indexOf(pre) === 0; }).length;
          corpo.textContent = '';
          corpo.appendChild(h('div', { class: 'nav-mes' }, h('button', { class: 'b peq', 'aria-label': 'Mês anterior', onclick: function () { mes--; if (mes < 0) { mes = 11; ano--; } pintar(); } }, '‹'), h('b', { style: 'flex:1;text-align:center' }, MES[mes] + ' ' + ano),
            h('button', { class: 'b peq', 'aria-label': 'Próximo mês', onclick: function () { mes++; if (mes > 11) { mes = 0; ano++; } pintar(); } }, '›')));
          var g = h('div', { class: 'cal-grade' }); ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach(function (d) { g.appendChild(h('div', { class: 'cal-dsem' }, d)); });
          L.calGrade(ano, mes).forEach(function (sem) { sem.forEach(function (d) {
            if (!d) { g.appendChild(h('div', { class: 'cal-vazio' })); return; }
            var data = pre + p2(d), on = ms.indexOf(data) >= 0, fut = data > hj;
            g.appendChild(h('button', { class: 'cal-dia' + (on ? (evitar ? ' slip-dia' : ' feito-dia') : '') + (data === hj ? ' hoje' : ''), disabled: fut, 'aria-label': d + (on ? (evitar ? ', escorregou' : ', feito') : ''), onclick: function () {
              var j = ms.indexOf(data); if (j >= 0) ms.splice(j, 1); else ms.push(data); store.set('habitos-marcas', marcas); pintar(); } }, h('span', {}, d)));
          }); });
          corpo.appendChild(g);
          corpo.appendChild(h('div', { class: 'tot-grid' }, h('div', {}, h('b', {}, noMes), h('span', {}, evitar ? 'escorregões no mês' : 'dias feitos no mês')),
            h('div', {}, h('b', {}, evitar ? L.diasEntre(L.paraData(ms.length ? ms.slice().sort().pop() : (hb0.criado || hoje())), new Date()) : L.sequencia(ms, new Date())), h('span', {}, evitar ? 'dias limpos' : 'dias seguidos')),
            h('div', {}, h('b', {}, evitar ? ms.length : L.melhorSequencia(ms)), h('span', {}, evitar ? 'escorregões no total' : 'melhor sequência')), h('div', {}, h('b', {}, ms.length), h('span', {}, 'total de dias'))));
          corpo.appendChild(h('div', { class: 'sub mut peq', style: 'margin-top:10px' }, 'Toque em um dia para marcar ou desmarcar.'));
        }
        ov.appendChild(h('div', { class: 'lin', style: 'margin-bottom:8px' }, h('button', { class: 'b peq', onclick: function () { ov.remove(); desenhar(); } }, '← voltar'))); ov.appendChild(h('h2', { class: 'sec', style: 'margin-top:0' }, (evitar ? '[evitar] ' : '') + hb0.nome)); ov.appendChild(corpo);
        document.getElementById('app').appendChild(ov); pintar();
      }
      function opcoes(hb) {
        var m = PP.modal([h('h2', { class: 'sec' }, hb.nome), h('div', { class: 'col' },
          h('button', { class: 'b', onclick: function () { m.fechar(); PP.pedir('Novo nome', hb.nome, function (v) { if (v) { hb.nome = v; salvar(); } }); } }, 'Renomear'),
          h('button', { class: 'b perigo', onclick: function () { m.fechar(); PP.confirmar('Apagar o hábito "' + hb.nome + '" e todo o histórico dele?', function () { store.set('habitos', store.get('habitos', []).filter(function (x) { return x.id !== hb.id; })); desenhar(); }, 'Apagar'); } }, 'Apagar'))]);
        function salvar() { var hs = store.get('habitos', []); hs.forEach(function (x) { if (x.id === hb.id) x.nome = hb.nome; }); store.set('habitos', hs); desenhar(); }
      }
      function novo() {
        var nome = h('input', { placeholder: 'Nome do hábito' }), tipo = h('select', {}, h('option', { value: 'fazer' }, 'Quero fazer'), h('option', { value: 'evitar' }, 'Quero evitar')),
          meta = h('select', {}, [7, 6, 5, 4, 3, 2, 1].map(function (n) { return h('option', { value: n }, n === 7 ? 'Todos os dias' : n + ' dias por semana'); }));
        var m = PP.modal([h('h2', { class: 'sec' }, 'Novo hábito'), h('div', { class: 'col' }, nome, tipo, h('label', { class: 'l' }, 'Meta (só para "fazer")'), meta,
          h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'), h('button', { class: 'b pri', onclick: function () {
            if (!nome.value.trim()) { PP.aviso('Dê um nome ao hábito.'); return; }
            var hs = store.get('habitos', []); hs.push({ id: uid(), nome: nome.value.trim(), tipo: tipo.value, meta: +meta.value, criado: hoje() }); store.set('habitos', hs); m.fechar(); desenhar();
          } }, 'Criar')))]);
      }
      acoes.appendChild(h('button', { class: 'b pri peq', onclick: novo }, '+ Novo')); el.appendChild(lista); desenhar();
    }
  });

  // ================= TREINO =================
  PP.tela('treino', {
    grupo: 'prod', icone: 'treino', titulo: 'Treino',
    resumo: function () { var l = store.get('treino', []); return l.length ? 'último: ' + bonita(l[l.length - 1].data).split(',')[1].trim() : ''; },
    abrir: function (el) {
      var ex = h('input', { placeholder: 'Exercício (ex.: supino reto)', list: 'lista-ex' }), carga = h('input', { type: 'number', inputmode: 'decimal', placeholder: 'kg', step: '0.5' }),
        ser = h('input', { type: 'number', inputmode: 'numeric', placeholder: 'séries' }), rep = h('input', { type: 'number', inputmode: 'numeric', placeholder: 'reps' }),
        dl = h('datalist', { id: 'lista-ex' }), sel = h('select'), graf = h('canvas', { class: 'graf' }), hist = h('div');
      function nomes() { var s = {}; store.get('treino', []).forEach(function (t) { s[t.exercicio] = 1; }); return Object.keys(s).sort(); }
      function grafico() {
        var l = store.get('treino', []).filter(function (t) { return t.exercicio === sel.value; }), por = {};
        l.forEach(function (t) { por[t.data] = Math.max(por[t.data] || 0, t.carga); });
        var ds = Object.keys(por).sort(), c = graf, w = c.width = c.clientWidth * 2 || 600, hh = c.height = 340, g = c.getContext('2d');
        g.clearRect(0, 0, w, hh);
        if (ds.length < 2) { g.fillStyle = '#a3a3a3'; g.font = '26px system-ui'; g.textAlign = 'center'; g.fillText(ds.length ? 'Registre outro dia para ver a evolução' : 'Sem dados', w / 2, hh / 2); return; }
        var vs = ds.map(function (d) { return por[d]; }), mn = Math.min.apply(0, vs), mx = Math.max.apply(0, vs); if (mx === mn) { mx += 1; mn -= 1; }
        var X = function (i) { return 60 + i * (w - 90) / (ds.length - 1); }, Y = function (v) { return hh - 50 - (v - mn) / (mx - mn) * (hh - 100); };
        var AC = getComputedStyle(document.documentElement).getPropertyValue('--or').trim() || '#ff7a00'; g.strokeStyle = AC; g.lineWidth = 5; g.beginPath(); vs.forEach(function (v, i) { if (i) g.lineTo(X(i), Y(v)); else g.moveTo(X(i), Y(v)); }); g.stroke();
        g.fillStyle = AC; g.font = '24px system-ui'; g.textAlign = 'center';
        vs.forEach(function (v, i) { g.beginPath(); g.arc(X(i), Y(v), 8, 0, 7); g.fill(); if (ds.length <= 8 || i % Math.ceil(ds.length / 8) === 0) { g.fillStyle = '#f2f2f2'; g.fillText(v + '', X(i), Y(v) - 16); g.fillStyle = '#a3a3a3'; g.fillText(ds[i].slice(8) + '/' + ds[i].slice(5, 7), X(i), hh - 14); g.fillStyle = AC; } });
      }
      function desenhar() {
        var l = store.get('treino', []), ns = nomes(); dl.textContent = ''; ns.forEach(function (n) { dl.appendChild(h('option', { value: n })); });
        var atual = sel.value; sel.textContent = ''; ns.forEach(function (n) { sel.appendChild(h('option', { value: n }, n)); }); if (ns.indexOf(atual) >= 0) sel.value = atual;
        hist.textContent = ''; if (!l.length) { hist.appendChild(vazio('Nenhum treino registrado.')); }
        var ult = '';
        l.slice().reverse().slice(0, 60).forEach(function (t) {
          if (t.data !== ult) { ult = t.data; hist.appendChild(h('h2', { class: 'sec' }, bonita(t.data))); }
          hist.appendChild(h('div', { class: 'item' }, h('div', { class: 'tx' }, h('b', {}, t.exercicio), h('div', { class: 'sub' }, t.carga + ' kg · ' + t.series + '×' + t.reps)),
            h('button', { class: 'b peq perigo', onclick: function () { store.set('treino', store.get('treino', []).filter(function (x) { return x.id !== t.id; })); desenhar(); } }, '×')));
        });
        grafico();
      }
      sel.addEventListener('change', grafico);
      function add() {
        if (!ex.value.trim() || !(parseFloat(carga.value) >= 0) || !(+ser.value > 0) || !(+rep.value > 0)) { PP.aviso('Preencha exercício, carga, séries e reps.'); return; }
        var l = store.get('treino', []); l.push({ id: uid(), data: hoje(), exercicio: ex.value.trim(), carga: parseFloat(carga.value), series: +ser.value, reps: +rep.value }); store.set('treino', l);
        var nome = ex.value.trim(); desenhar(); sel.value = nome; grafico(); PP.aviso('Salvo!');
      }
      el.appendChild(h('div', { class: 'col' }, ex, dl, h('div', { class: 'lin' }, carga, ser, rep), h('button', { class: 'b pri', onclick: add }, 'Registrar série')));
      el.appendChild(h('h2', { class: 'sec', style: 'margin-top:18px' }, 'Evolução da carga máxima')); el.appendChild(sel); el.appendChild(h('div', { style: 'height:8px' })); el.appendChild(graf);
      el.appendChild(h('div', { style: 'height:12px' })); el.appendChild(hist); desenhar();
    }
  });

  // ================= DIARIO =================
  var HUMORES = ['1', '2', '3', '4', '5'];
  PP.tela('diario', {
    grupo: 'prod', icone: 'diario', titulo: 'Diário rápido',
    resumo: function () { return store.get('diario', {})[hoje()] ? 'hoje ✓' : ''; },
    abrir: function (el) {
      var d = store.get('diario', {}), hj = d[hoje()] || { humor: 3, texto: '' }, humor = hj.humor, txt = h('textarea', { placeholder: 'Uma linha sobre o dia…', value: hj.texto }), bs = h('div', { class: 'bolas' }), hist = h('div');
      function bolas() { bs.textContent = ''; HUMORES.forEach(function (e, i) { bs.appendChild(h('button', { class: 'bola' + (humor === i + 1 ? ' on' : ''), onclick: function () { humor = i + 1; bolas(); } }, e)); }); }
      function lista() {
        hist.textContent = ''; var ds = Object.keys(d).sort().reverse().slice(0, 30);
        var mes = hoje().slice(0, 7), mm = Object.keys(d).filter(function (k) { return k.indexOf(mes) === 0; }).map(function (k) { return d[k].humor; });
        if (mm.length) hist.appendChild(h('div', { class: 'painel centro' }, 'Humor médio de ' + MESES[+mes.slice(5) - 1] + ': ', h('b', {}, (mm.reduce(function (a, b) { return a + b; }, 0) / mm.length).toFixed(1) + ' / 5'), ' · ' + mm.length + ' dia(s)'));
        ds.forEach(function (k) { hist.appendChild(h('div', { class: 'item' }, h('div', { style: 'min-width:30px;font-size:1.1rem' }, d[k].humor + '/5'), h('div', { class: 'tx' }, h('div', { class: 'sub' }, bonita(k)), d[k].texto))); });
      }
      el.appendChild(h('label', { class: 'l' }, 'Como foi hoje? (1 ruim, 5 ótimo)')); el.appendChild(bs); el.appendChild(txt);
      el.appendChild(h('button', { class: 'b pri', style: 'margin-top:10px;width:100%', onclick: function () { d[hoje()] = { humor: humor, texto: txt.value.trim() }; store.set('diario', d); lista(); PP.aviso('Salvo!'); } }, 'Salvar hoje'));
      el.appendChild(h('div', { style: 'height:16px' })); el.appendChild(hist); bolas(); lista();
    }
  });

  // ================= CONTAGEM REGRESSIVA =================
  PP.tela('contagem', {
    grupo: 'prod', icone: 'contagem', titulo: 'Contagem regressiva',
    resumo: function () {
      var l = store.get('contagens', []).filter(function (c) { return c.data >= hoje(); }).sort(function (a, b) { return a.data < b.data ? -1 : 1; });
      return l.length ? l[0].nome + ': ' + L.diasEntre(new Date(), L.paraData(l[0].data)) + 'd' : '';
    },
    abrir: function (el, acoes) {
      var lista = h('div');
      function desenhar() {
        var l = store.get('contagens', []).sort(function (a, b) { return a.data < b.data ? -1 : 1; }); lista.textContent = '';
        if (!l.length) lista.appendChild(vazio('Adicione uma data importante (entrega do TCC, prova, viagem…).'));
        l.forEach(function (c) {
          var d = L.diasEntre(new Date(), L.paraData(c.data));
          lista.appendChild(h('div', { class: 'item' }, h('div', { class: 'tx' }, h('b', {}, c.nome), h('div', { class: 'sub' }, bonita(c.data))),
            h('div', { class: 'centro' }, h('div', { style: 'font-size:26px;font-weight:800', class: d < 0 ? 'mut' : 'hoje' }, d === 0 ? 'hoje' : Math.abs(d)), h('div', { class: 'sub' }, d === 0 ? '' : (d > 0 ? 'dia(s)' : 'dia(s) atrás'))),
            h('button', { class: 'b peq', 'aria-label': 'Avisar-me', onclick: function () { PP.lembrar({ titulo: c.nome, data: c.data, hora: '' }); } }, 'avisar'),
            h('button', { class: 'b peq perigo', onclick: function () { store.set('contagens', store.get('contagens', []).filter(function (x) { return x.id !== c.id; })); desenhar(); } }, '×')));
        });
      }
      function novo() {
        var n = h('input', { placeholder: 'Nome' }), d = h('input', { type: 'date' });
        var m = PP.modal([h('h2', { class: 'sec' }, 'Nova contagem'), h('div', { class: 'col' }, n, d, h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'),
          h('button', { class: 'b pri', onclick: function () { if (!n.value.trim() || !d.value) { PP.aviso('Preencha nome e data.'); return; } var l = store.get('contagens', []); l.push({ id: uid(), nome: n.value.trim(), data: d.value }); store.set('contagens', l); m.fechar(); desenhar(); } }, 'Salvar')))]);
      }
      acoes.appendChild(h('button', { class: 'b pri peq', onclick: novo }, '+ Nova')); el.appendChild(lista); desenhar();
    }
  });

  // ================= NOTAS =================
  function fonteNota() { var n = +store.get('nota-fonte', 18); return n >= 12 && n <= 40 ? n : 18; }
  function linhasTxt(t) { return String(t || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  PP.tela('notas', {
    grupo: 'prod', icone: 'notas', titulo: 'Anotações',
    resumo: function () { var n = store.get('notas', []).length; return n ? n + (n === 1 ? ' nota' : ' notas') : ''; },
    abrir: function (el) {
      var lista = h('div'), busca = h('input', { type: 'search', placeholder: 'Buscar nas notas…', 'aria-label': 'Buscar nas notas' }), filtroTag = '', chips = h('div', { class: 'lin', style: 'gap:6px;flex-wrap:wrap;margin:8px 0' }), visiveis = [];
      function guardaAudio(nota, blob) {
        nota.audios = nota.audios || []; var id = 'aud-' + nota.id + '-' + uid();
        return PP.arq.blobPut(id, blob).then(function () { nota.audios.push(id); });
      }
      function vazia(n) { return !(n.titulo || '').trim() && !(n.texto || '').trim() && !(n.itens || []).length && !(n.audios || []).length; }
      // abre a nota em tela cheia; novo = nota ainda nao salva
      function leitor(n0, novo, tipoInicial) {
        var l = store.get('notas', []), nota = novo ? { id: uid(), data: hoje(), titulo: '', texto: '', tipo: tipoInicial || 'texto', itens: [], fixa: false, audios: [], tags: [] } : l.filter(function (x) { return x.id === n0.id; })[0];
        if (!nota) return; if (!nota.tipo) nota.tipo = 'texto'; nota.itens = nota.itens || []; nota.tags = nota.tags || [];
        var tam = fonteNota(), jaSalva = !novo;
        var tit = h('input', { class: 'nota-titulo', placeholder: 'Título', value: nota.titulo || '' }), ta = h('textarea', { class: 'nota-area', placeholder: 'Escreva, dite ou grave…', style: 'font-size:' + tam + 'px;line-height:1.5;min-height:60vh;width:100%' }),
            corpoL = h('div'), audios = h('div'), rot = h('span', { class: 'fixo', style: 'min-width:28px;text-align:center' }, tam);
        ta.value = nota.texto || '';
        function salvar() {
          nota.titulo = tit.value.trim(); if (nota.tipo === 'texto') nota.texto = ta.value;
          var l2 = store.get('notas', []);
          if (vazia(nota)) { l2 = l2.filter(function (x) { return x.id !== nota.id; }); jaSalva = false; }
          else if (l2.some(function (x) { return x.id === nota.id; })) l2 = l2.map(function (x) { return x.id === nota.id ? nota : x; });
          else { l2.push(nota); jaSalva = true; }
          store.set('notas', l2);
        }
        tit.addEventListener('input', salvar); ta.addEventListener('input', salvar); ta.addEventListener('change', salvar);
        function desenharLista() {
          corpoL.textContent = '';
          nota.itens.forEach(function (it) {
            var inp = h('input', { value: it.t, style: 'font-size:' + tam + 'px;flex:1;min-width:0' + (it.ok ? ';text-decoration:line-through;opacity:.6' : ''), 'aria-label': 'Item' });
            inp.addEventListener('input', function () { it.t = inp.value; salvar(); });
            corpoL.appendChild(h('div', { class: 'lin', style: 'align-items:center;gap:10px;margin:6px 0' },
              h('input', { type: 'checkbox', checked: it.ok, 'aria-label': 'Concluir item', onchange: function (e) { it.ok = e.target.checked; salvar(); desenharLista(); } }), inp,
              h('button', { class: 'b peq perigo', 'aria-label': 'Remover item', onclick: function () { nota.itens = nota.itens.filter(function (x) { return x !== it; }); salvar(); desenharLista(); } }, '×')));
          });
          var novoI = h('input', { placeholder: '+ novo item', style: 'font-size:' + tam + 'px', enterkeyhint: 'next' });
          function add() { var t = novoI.value.trim(); novoI.value = ''; if (!t) return; nota.itens.push({ t: t, ok: false }); salvar(); desenharLista(); var c = corpoL.querySelector('input[placeholder="+ novo item"]'); if (c) c.focus(); }
          novoI.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } }); novoI.addEventListener('blur', add);
          corpoL.appendChild(novoI);
          var feitos = nota.itens.filter(function (x) { return x.ok; }).length;
          if (feitos) corpoL.appendChild(h('button', { class: 'b peq', style: 'margin-top:8px', onclick: function () { nota.itens = nota.itens.filter(function (x) { return !x.ok; }); salvar(); desenharLista(); } }, 'limpar ' + feitos + ' concluído(s)'));
        }
        function mostrar() {
          var lista_ = nota.tipo === 'lista'; ta.style.display = lista_ ? 'none' : ''; corpoL.style.display = lista_ ? '' : 'none';
          btTipo.textContent = lista_ ? 'virar texto' : 'virar lista'; if (lista_) desenharLista();
        }
        function desenharAudios() {
          audios.textContent = ''; (nota.audios || []).forEach(function (id) {
            audios.appendChild(h('div', { class: 'lin', style: 'margin:6px 0' }, h('div', { style: 'flex:1;min-width:0' }, PP.midia.elemento(id, 'audio')),
              h('button', { class: 'b peq perigo', onclick: function () { PP.confirmar('Apagar esta gravação?', function () { nota.audios = nota.audios.filter(function (x) { return x !== id; }); PP.arq.blobDel(id); salvar(); desenharAudios(); }, 'Apagar'); } }, '×')));
          });
        }
        function mudaTam(d) { tam = Math.max(12, Math.min(40, tam + d)); store.set('nota-fonte', tam); ta.style.fontSize = tam + 'px'; rot.textContent = tam; if (nota.tipo === 'lista') desenharLista(); }
        var tagsBox = h('div', { class: 'lin', style: 'gap:6px;flex-wrap:wrap;margin-bottom:8px;align-items:center' });
        function todasTags() { var u = {}; store.get('notas', []).forEach(function (x) { (x.tags || []).forEach(function (t) { u[t] = 1; }); }); return Object.keys(u).sort(); }
        function addTag(t) {
          t = String(t || '').trim().replace(/^#/, '').slice(0, 20); if (!t) return;
          if (nota.tags.some(function (x) { return x.toLowerCase() === t.toLowerCase(); })) return;
          var ex = todasTags().filter(function (x) { return x.toLowerCase() === t.toLowerCase(); })[0]; nota.tags.push(ex || t); salvar(); pintaTags();
        }
        function pintaTags() {
          tagsBox.textContent = '';
          nota.tags.forEach(function (t) { tagsBox.appendChild(h('button', { class: 'b peq on', 'aria-label': 'Remover etiqueta ' + t, onclick: function () { nota.tags = nota.tags.filter(function (x) { return x !== t; }); salvar(); pintaTags(); } }, '#' + t + ' ×')); });
          todasTags().filter(function (t) { return nota.tags.indexOf(t) < 0; }).slice(0, 6).forEach(function (t) { tagsBox.appendChild(h('button', { class: 'b peq', onclick: function () { addTag(t); } }, '+ ' + t)); });
          tagsBox.appendChild(h('button', { class: 'b peq', onclick: function () { PP.pedir('Nova etiqueta (ex.: Estágio, TCC)', '', function (v) { addTag(v); }); } }, '+ etiqueta'));
        }
        pintaTags();
        var btTipo = h('button', { class: 'b peq', onclick: function () {
          if (nota.tipo === 'texto') { nota.itens = linhasTxt(ta.value).map(function (t) { return { t: t, ok: false }; }); nota.texto = ''; ta.value = ''; nota.tipo = 'lista'; }
          else { nota.texto = nota.itens.map(function (x) { return x.t; }).join('\n'); ta.value = nota.texto; nota.itens = []; nota.tipo = 'texto'; }
          salvar(); mostrar();
        } }, '');
        var btFixa = h('button', { class: 'b peq', onclick: function () { nota.fixa = !nota.fixa; btFixa.textContent = nota.fixa ? 'desafixar' : 'fixar no topo'; salvar(); } }, nota.fixa ? 'desafixar' : 'fixar no topo');
        var ov = h('div', { class: 'leitor' },
          h('div', { class: 'lin', style: 'align-items:center;gap:8px;margin-bottom:8px' },
            h('button', { class: 'b peq', onclick: function () { salvar(); ov.remove(); desenhar(); } }, '← voltar'),
            h('span', { class: 'fixo mut peq' }, bonita(nota.data)), h('span', { style: 'flex:1' }),
            h('button', { class: 'b peq', 'aria-label': 'Diminuir letra', onclick: function () { mudaTam(-2); } }, 'A−'), rot,
            h('button', { class: 'b peq', 'aria-label': 'Aumentar letra', onclick: function () { mudaTam(2); } }, 'A+')),
          h('div', { class: 'lin', style: 'gap:8px;flex-wrap:wrap;margin-bottom:8px' }, btFixa, btTipo,
            h('button', { class: 'b peq perigo', onclick: function () { PP.confirmar('Apagar esta nota?', function () { (nota.audios || []).forEach(function (id) { PP.arq.blobDel(id); }); store.set('notas', store.get('notas', []).filter(function (x) { return x.id !== nota.id; })); ov.remove(); desenhar(); }, 'Apagar'); } }, 'apagar'),
            h('button', { class: 'b peq', onclick: function () { salvar(); PP.exportar.notas([nota], nota.titulo || 'nota'); } }, 'exportar')),
          tit, tagsBox, ta, corpoL,
          h('div', { style: 'margin-top:10px' }, PP.voz.botoes(ta, function (blob) { guardaAudio(nota, blob).then(function () { salvar(); desenharAudios(); PP.aviso('Gravação salva na nota.'); }); })),
          audios);
        mostrar(); desenharAudios(); document.getElementById('app').appendChild(ov);
        if (novo) setTimeout(function () { (nota.tipo === 'lista' ? corpoL.querySelector('input[placeholder="+ novo item"]') : tit).focus(); }, 60);
      }
      function desenhar() {
        var q = L.semAcento(busca.value.trim()), l = store.get('notas', []).filter(function (n) {
          if (filtroTag && (n.tags || []).indexOf(filtroTag) < 0) return false;
          if (!q) return true; return L.semAcento((n.titulo || '') + ' ' + (n.texto || '') + ' ' + (n.tags || []).join(' ') + ' ' + (n.itens || []).map(function (x) { return x.t; }).join(' ')).indexOf(q) >= 0;
        });
        l.sort(function (a, b) { return (b.fixa ? 1 : 0) - (a.fixa ? 1 : 0) || (a.data < b.data ? 1 : a.data > b.data ? -1 : 0); });
        visiveis = l; pintaChips();
        lista.textContent = ''; if (!l.length) lista.appendChild(vazio(q || filtroTag ? 'Nada encontrado.' : 'Sem notas ainda. Toque em "nova nota".'));
        l.slice().forEach(function (n) {
          var na = (n.audios || []).length, its = n.itens || [], feitos = its.filter(function (x) { return x.ok; }).length, corpo;
          if (n.tipo === 'lista') corpo = h('div', { class: 'nota-previa' }, its.slice(0, 6).map(function (x) { return h('div', {}, (x.ok ? '☑ ' : '☐ ') + x.t); }), its.length > 6 ? h('div', { class: 'mut' }, '+ ' + (its.length - 6) + ' itens') : null);
          else corpo = h('div', { class: 'nota-previa' }, n.texto || (n.titulo ? '' : '(vazia)'));
          lista.appendChild(h('div', { class: 'painel nota-cartao', onclick: function () { leitor(n, false); } },
            h('div', { class: 'sub mut peq' }, (n.fixa ? 'fixada · ' : '') + bonita(n.data) + (n.tags && n.tags.length ? ' · ' + n.tags.map(function (t) { return '#' + t; }).join(' ') : '') + (n.tipo === 'lista' ? ' · ' + feitos + '/' + its.length : '') + (na ? ' · ' + na + ' áudio' + (na > 1 ? 's' : '') : '')),
            n.titulo ? h('b', { style: 'display:block;font-size:1.1em;margin:4px 0' }, n.titulo) : null, corpo));
        });
      }
      function pintaChips() {
        var cont = {}; store.get('notas', []).forEach(function (n) { (n.tags || []).forEach(function (t) { cont[t] = (cont[t] || 0) + 1; }); });
        var ts = Object.keys(cont).sort(); if (filtroTag && !cont[filtroTag]) filtroTag = '';
        chips.textContent = ''; chips.hidden = !ts.length; if (!ts.length) return;
        chips.appendChild(h('button', { class: 'b peq' + (!filtroTag ? ' on' : ''), onclick: function () { filtroTag = ''; desenhar(); } }, 'todas'));
        ts.forEach(function (t) { chips.appendChild(h('button', { class: 'b peq' + (filtroTag === t ? ' on' : ''), onclick: function () { filtroTag = filtroTag === t ? '' : t; desenhar(); } }, '#' + t + ' ' + cont[t])); });
      }
      busca.addEventListener('input', desenhar);
      el.appendChild(h('div', { class: 'lin', style: 'gap:8px;margin-bottom:10px' }, h('button', { class: 'b pri', style: 'flex:1', onclick: function () { leitor(null, true, 'texto'); } }, 'nova nota'), h('button', { class: 'b', style: 'flex:1', onclick: function () { leitor(null, true, 'lista'); } }, 'nova lista')));
      el.appendChild(busca); el.appendChild(chips); el.appendChild(h('div', { class: 'lin', style: 'justify-content:flex-end;margin:4px 0 8px' }, h('button', { class: 'b peq', onclick: function () { PP.exportar.notas(visiveis, filtroTag ? 'notas-' + filtroTag : 'notas'); } }, 'exportar estas notas'))); el.appendChild(lista); desenhar();
    }
  });

  // ================= CALCULADORA =================
  PP.tela('calc', {
    grupo: 'prod', icone: 'calc', titulo: 'Calculadora', resumo: function () { return ''; },
    abrir: function (el) {
      function fmt(n) { return (Math.round(n * 1e10) / 1e10).toLocaleString('pt-BR', { maximumFractionDigits: 10, useGrouping: false }); }
      var expr = '', hist = store.get('calc-hist', []);
      var tela = h('div', { class: 'cifra', style: 'font-size:26px;text-align:right;min-height:34px;overflow-wrap:anywhere' }, ''), res = h('div', { class: 'cifra', style: 'font-size:46px;text-align:right;min-height:56px;overflow-wrap:anywhere' }, '0'), listaH = h('div');
      function atualizar() {
        tela.textContent = expr;
        if (!expr) { res.textContent = '0'; return; }
        var v = L.calcSimples(expr); res.textContent = isNaN(v) ? (/\/\s*0(?![\d.,])/.test(expr.replace(/÷/g, '/')) ? 'erro' : '…') : fmt(v);
      }
      function igual() {
        if (!expr) return; var v = L.calcSimples(expr);
        if (isNaN(v)) { res.textContent = 'erro'; return; }
        hist.unshift({ e: expr, r: fmt(v) }); hist = hist.slice(0, 20); store.set('calc-hist', hist); expr = fmt(v); atualizar(); histo();
      }
      function histo() {
        listaH.textContent = ''; if (!hist.length) return;
        listaH.appendChild(h('div', { class: 'cab-sec' }, 'histórico', h('a', { href: '#', onclick: function (e) { e.preventDefault(); hist = []; store.set('calc-hist', hist); histo(); } }, 'limpar')));
        hist.forEach(function (x) { listaH.appendChild(h('div', { class: 'item', onclick: function () { expr = x.r; atualizar(); } }, h('div', { class: 'tx' }, h('div', { class: 'sub' }, x.e), h('b', {}, '= ' + x.r)))); });
      }
      function tecla(t) {
        if (t === 'C') expr = ''; else if (t === '⌫') expr = expr.slice(0, -1); else if (t === '=') { igual(); return; }
        else if (t === ',') { var ult = expr.split(/[+\-×÷()%]/).pop(); if (ult.indexOf(',') >= 0) return; expr += ult === '' ? '0,' : ','; }
        else expr += t;
        atualizar();
      }
      var teclas = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '(', '0', ',', ')'];
      var grade = h('div', { class: 'teclado' }, teclas.map(function (t) { return h('button', { class: 'b' + ('÷×-+'.indexOf(t) >= 0 ? ' op' : ''), onclick: function () { tecla(t); }, 'aria-label': t === '⌫' ? 'Apagar' : t }, t); }));
      el.appendChild(h('div', { class: 'painel' }, tela, res));
      el.appendChild(grade); el.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin-top:8px;font-size:22px', onclick: igual }, '='));
      el.appendChild(h('div', { class: 'sub mut peq', style: 'margin:8px 0' }, 'Porcentagem como no celular: 200 + 10% = 220.'));
      el.appendChild(listaH); atualizar(); histo();
    }
  });

  // ================= PORCENTAGEM (acertos) =================
  PP.tela('percent', {
    grupo: 'prod', icone: 'percent', titulo: 'Porcentagem', resumo: function () { return 'acertos'; },
    abrir: function (el) {
      function num(v) { v = String(v).trim().replace(/\s/g, ''); if (!v) return NaN; if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.'); var n = Number(v); return isNaN(n) ? NaN : n; }
      function fmt(n) { return (Math.round(n * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 }); }
      var ip = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '40', 'aria-label': 'Perguntas' }),
          ia = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '34', 'aria-label': 'Acertos' }),
          res = h('div', { class: 'resultado' }, '—');
      function atualizar() { var p = num(ip.value), a = num(ia.value); if (isNaN(p) || isNaN(a)) { res.textContent = '—'; return; } var r = L.acertosPerc(p, a); res.textContent = isNaN(r) ? 'confira os números' : fmt(r) + '%'; }
      ip.addEventListener('input', function (e) {
        var ins = !/^delete/.test(e.inputType || '');
        if (ins && ip.value.replace(/\D/g, '').length === 2) ia.focus();
        atualizar();
      });
      ia.addEventListener('input', atualizar);
      el.appendChild(h('div', { class: 'painel' },
        h('div', { class: 'lin', style: 'align-items:flex-start' },
          h('div', { style: 'flex:1;min-width:0' }, h('label', { class: 'l', style: 'margin-top:0' }, 'Perguntas'), ip),
          h('div', { style: 'flex:1;min-width:0' }, h('label', { class: 'l', style: 'margin-top:0' }, 'Acertos'), ia)), res));
      setTimeout(function () { ip.focus(); }, 60);
    }
  });

})();