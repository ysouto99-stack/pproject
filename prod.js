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
        l.forEach(function (t) {
          var q = t.prazo && !t.feita ? L.quandoPrazo(t.prazo, h0) : '', cls = /atras/.test(q) ? 'atraso' : (q === 'hoje' ? 'hoje' : 'mut');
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
            h('button', { class: 'b peq fixo', 'aria-label': 'Opções', onclick: function () { opcoes(hb); } }, '⋯')), grade));
        });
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

  // ================= POMODORO =================
  var foco = { modo: 'foco', fim: 0, rodando: false, resta: 0, cfg: null, ciclos: 0 };
  function cfgPomo() { return Object.assign({ foco: 25, pausa: 5, longa: 15 }, store.get('pomodoro-cfg', {})); }
  PP.tela('pomodoro', {
    grupo: 'prod', icone: 'pomodoro', titulo: 'Pomodoro',
    resumo: function () { return foco.rodando ? 'rodando' : ''; },
    abrir: function (el) {
      var corpo = h('div'), t = null, cfg = cfgPomo(), vis = {};
      foco.cfg = cfg;
      if (!foco.resta && !foco.rodando) foco.resta = cfg.foco * 60000;
      function fmt(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000), m = Math.floor(s / 60), hh = Math.floor(m / 60); return (hh ? hh + ':' : '') + String(m % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
      function duracao(m) { return (m === 'foco' ? cfg.foco : m === 'pausa' ? cfg.pausa : cfg.longa) * 60000; }
      function trocar(m, auto) { foco.modo = m; foco.rodando = false; foco.resta = duracao(m); if (auto) iniciar(); }
      function iniciar() { foco.fim = Date.now() + foco.resta; foco.rodando = true; PP.manterTela(true); try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
      function tique() {
        if (foco.rodando) {
          foco.resta = foco.fim - Date.now();
          if (foco.resta <= 0) {
            PP.bip(foco.modo === 'foco' ? 880 : 660, 0.6);
            var anterior = foco.modo;
            try { if (window.Notification && Notification.permission === 'granted') new Notification(anterior === 'foco' ? 'Foco concluído! Hora da pausa.' : 'Pausa acabou. Vamos voltar?'); } catch (e) {}
            if (anterior === 'foco') { foco.ciclos++; var cont = store.get('pomodoro-conta', {}); cont[hoje()] = (cont[hoje()] || 0) + 1; store.set('pomodoro-conta', cont); trocar(foco.ciclos % 4 === 0 ? 'longa' : 'pausa'); desenhar(); }
            else { trocar('foco'); desenhar(); }
          }
        }
        mostrar();
      }
      function mostrar() {
        if (!vis.tempo) return;
        vis.tempo.textContent = fmt(foco.rodando ? foco.fim - Date.now() : foco.resta); vis.modo.textContent = { foco: 'Foco', pausa: 'Pausa curta', longa: 'Pausa longa' }[foco.modo]; vis.go.textContent = foco.rodando ? 'Pausar' : 'Iniciar';
      }
      function desenhar() {
        corpo.textContent = ''; vis = {};
        vis.modo = h('div', { class: 'centro mut' }); vis.tempo = h('div', { class: 'grande centro', style: 'margin:14px 0;font-variant-numeric:tabular-nums' }); vis.go = h('button', { class: 'b pri', style: 'flex:2' });
        var cont = store.get('pomodoro-conta', {})[hoje()] || 0;
        vis.go.onclick = function () { if (foco.rodando) { foco.resta = foco.fim - Date.now(); foco.rodando = false; } else iniciar(); mostrar(); };
        corpo.appendChild(h('div', { class: 'painel' }, vis.modo, vis.tempo, h('div', { class: 'lin' }, vis.go, h('button', { class: 'b', onclick: function () { trocar(foco.modo); mostrar(); } }, 'Zerar'), h('button', { class: 'b', onclick: function () { trocar(foco.modo === 'foco' ? 'pausa' : 'foco'); desenhar(); } }, 'Pular')),
          h('button', { class: 'b', style: 'width:100%;margin-top:8px', onclick: function () { var seg = Math.round((foco.rodando ? foco.fim - Date.now() : foco.resta) / 1000); if (seg < 60) { PP.aviso('Inicie o foco primeiro.'); return; } PP.avisarEm(seg, foco.modo === 'foco' ? 'Foco concluído' : 'Pausa acabou'); } }, 'avisar no Google Agenda quando acabar'),
          h('div', { class: 'centro mut peq', style: 'margin-top:10px' }, '' + cont + ' foco(s) concluído(s) hoje')));
        var f = h('input', { type: 'number', min: 1, max: 180, value: cfg.foco }), p = h('input', { type: 'number', min: 1, max: 60, value: cfg.pausa }), lg = h('input', { type: 'number', min: 1, max: 90, value: cfg.longa });
        corpo.appendChild(h('div', { class: 'painel' }, h('h2', { class: 'sec' }, 'Minutos'), h('div', { class: 'lin' }, h('div', {}, h('label', { class: 'l' }, 'Foco'), f), h('div', {}, h('label', { class: 'l' }, 'Pausa'), p), h('div', {}, h('label', { class: 'l' }, 'Longa'), lg)),
          h('button', { class: 'b', style: 'margin-top:10px;width:100%', onclick: function () { cfg = { foco: Math.max(1, +f.value || 25), pausa: Math.max(1, +p.value || 5), longa: Math.max(1, +lg.value || 15) }; store.set('pomodoro-cfg', cfg); foco.cfg = cfg; trocar(foco.modo); mostrar(); PP.aviso('Salvo'); } }, 'Salvar tempos')));
        corpo.appendChild(h('p', { class: 'mut peq centro' }, 'Mantenha esta tela aberta: o navegador pode pausar a contagem quando a tela apaga. Alarme, cronômetro e timer livres ficam em "Tempo".'));
        mostrar();
      }
      el.appendChild(corpo); desenhar(); t = setInterval(tique, 200);
      return function () { clearInterval(t); };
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
  PP.tela('notas', {
    grupo: 'prod', icone: 'notas', titulo: 'Anotações rápidas',
    resumo: function () { var n = store.get('notas', []).length; return n ? n + (n === 1 ? ' nota' : ' notas') : ''; },
    abrir: function (el) {
      var txt = h('textarea', { placeholder: 'Escreva e salve…' }), lista = h('div');
      function desenhar() {
        var l = store.get('notas', []); lista.textContent = ''; if (!l.length) lista.appendChild(vazio('Sem notas ainda.'));
        l.slice().reverse().forEach(function (n) {
          var ta = h('textarea', { value: n.texto, style: 'min-height:70px', onchange: function () { n.texto = ta.value; store.set('notas', l); } });
          lista.appendChild(h('div', { class: 'painel' }, h('div', { class: 'sub mut peq' }, bonita(n.data)), ta, h('button', { class: 'b peq perigo', style: 'margin-top:8px', onclick: function () { PP.confirmar('Apagar esta nota?', function () { store.set('notas', l.filter(function (x) { return x.id !== n.id; })); desenhar(); }, 'Apagar'); } }, 'Apagar')));
        });
      }
      el.appendChild(txt); el.appendChild(h('button', { class: 'b pri', style: 'margin:8px 0 16px;width:100%', onclick: function () { if (!txt.value.trim()) return; var l = store.get('notas', []); l.push({ id: uid(), data: hoje(), texto: txt.value.trim() }); store.set('notas', l); txt.value = ''; desenhar(); } }, 'Salvar nota'));
      el.appendChild(lista); desenhar();
    }
  });

  // ================= CALCULADORA / CONVERSOR =================
  PP.tela('calc', {
    grupo: 'prod', icone: 'calc', titulo: 'Calculadora e conversor', resumo: function () { return ''; },
    abrir: function (el) {
      function fmt(n) { return isFinite(n) ? (Math.round(n * 1e8) / 1e8).toLocaleString('pt-BR', { maximumFractionDigits: 8 }) : '—'; }
      var ex = h('input', { placeholder: 'ex.: 20% de 350 · 350 + 10% · (2+3)*4', inputmode: 'text', autocapitalize: 'off' }), res = h('div', { class: 'grande centro', style: 'font-size:44px;margin:12px 0;overflow-wrap:anywhere' }, '');
      ex.addEventListener('input', function () { var v = L.calcular(ex.value); res.textContent = ex.value.trim() ? (isNaN(v) ? '…' : fmt(v)) : ''; });
      var cats = Object.keys(L.UNIDADES).concat(['Temperatura']), cat = h('select', {}, cats.map(function (c) { return h('option', {}, c); })), de = h('select'), para = h('select'), val = h('input', { type: 'number', inputmode: 'decimal', value: '1' }), out = h('div', { class: 'grande centro', style: 'font-size:38px;margin:10px 0;overflow-wrap:anywhere' });
      function un() { return cat.value === 'Temperatura' ? ['°C', '°F', 'K'] : Object.keys(L.UNIDADES[cat.value]); }
      function popular() { [de, para].forEach(function (s, i) { s.textContent = ''; un().forEach(function (u) { s.appendChild(h('option', {}, u)); }); s.selectedIndex = Math.min(i, un().length - 1); }); conv(); }
      function conv() { var v = parseFloat(String(val.value).replace(',', '.')); out.textContent = isNaN(v) ? '' : fmt(L.converter(cat.value, v, de.value, para.value)) + ' ' + para.value; }
      cat.addEventListener('change', popular); [de, para, val].forEach(function (x) { x.addEventListener('input', conv); });
      el.appendChild(h('div', { class: 'painel' }, h('h2', { class: 'sec' }, 'Calculadora'), ex, res));
      el.appendChild(h('div', { class: 'painel' }, h('h2', { class: 'sec' }, 'Conversor'), cat, h('div', { style: 'height:8px' }), val, h('div', { style: 'height:8px' }), h('div', { class: 'lin' }, de, h('span', { class: 'fixo' }, '→'), para), out));
      popular();
    }
  });

  // ================= PORCENTAGEM =================
  PP.tela('percent', {
    grupo: 'prod', icone: 'percent', titulo: 'Porcentagem', resumo: function () { return 'acertos · x% de y · variação'; },
    abrir: function (el) {
      function fmt(n, casas) { return isFinite(n) ? (Math.round(n * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: casas == null ? 2 : casas }) : ''; }
      function num(v) { v = String(v).trim().replace(/\s/g, ''); if (!v) return NaN; if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.'); var n = Number(v); return isNaN(n) ? NaN : n; }
      function campo(rotulo, extra) { var i = h('input', Object.assign({ type: 'text', inputmode: 'decimal', autocomplete: 'off' }, extra || {})); return { i: i, bloco: h('div', { style: 'flex:1;min-width:0' }, h('label', { class: 'l', style: 'margin-top:0' }, rotulo), i) }; }
      function bloco(titulo, campos, calcular, extra) {
        var res = h('div', { class: 'resultado' }, '—'), q = h('div', { class: 'painel' }, h('h2', { class: 'sec', style: 'margin-top:0' }, titulo));
        if (extra) q.appendChild(extra.el);
        q.appendChild(h('div', { class: 'lin', style: 'align-items:flex-start' }, campos.map(function (c) { return c.bloco; })));
        q.appendChild(res);
        function atualizar() { var vs = campos.map(function (c) { return num(c.i.value); }), t = vs.some(isNaN) ? '' : calcular(vs); res.textContent = t || '—'; }
        campos.forEach(function (c) { c.i.addEventListener('input', atualizar); }); if (extra) extra.mudou = atualizar;
        el.appendChild(q); return q;
      }
      // acertos
      var cp = campo('Perguntas', { placeholder: '40' }), ca = campo('Acertos', { placeholder: '34' });
      bloco('acertos', [cp, ca], function (v) { var p = L.acertosPerc(v[0], v[1]); return isNaN(p) ? 'confira os números' : fmt(p, 1) + '%'; });
      // x% de y
      var c1 = [campo('X (%)', { placeholder: '20' }), campo('Y', { placeholder: '350' })];
      bloco('x% de y', c1, function (v) { return fmt(L.percentual('de', v[0], v[1])); });
      var c2 = [campo('X', { placeholder: '45' }), campo('Y', { placeholder: '60' })];
      bloco('x é quantos % de y', c2, function (v) { var p = L.percentual('quanto', v[0], v[1]); return isNaN(p) ? '' : fmt(p) + '%'; });
      // aumentar / diminuir
      var modo = 'aumento', c3 = [campo('X (%)', { placeholder: '10' }), campo('Valor', { placeholder: '200' })], seletor = h('div', { class: 'tab2' }), ex = { el: seletor };
      [['aumento', 'aumentar'], ['desconto', 'diminuir']].forEach(function (o) { seletor.appendChild(h('button', { class: 'b' + (o[0] === modo ? ' on' : ''), onclick: function (e) { modo = o[0]; Array.prototype.forEach.call(seletor.children, function (x) { x.classList.toggle('on', x === e.currentTarget); }); ex.mudou(); } }, o[1])); });
      bloco('aumentar ou diminuir y em x%', c3, function (v) { return fmt(L.percentual(modo, v[0], v[1])); }, ex);
      // variacao
      var c4 = [campo('De', { placeholder: '80' }), campo('Para', { placeholder: '100' })];
      bloco('variação entre dois valores', c4, function (v) { var p = L.percentual('variacao', v[0], v[1]); return isNaN(p) ? '' : (p > 0 ? '+' : '') + fmt(p) + '%'; });
    }
  });

})();