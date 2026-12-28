/* Terminal: linha de comando simples para abrir telas, buscar, anotar e navegar nos arquivos */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid;
  var linhas = [], hist = [], hpos = 0, cwd = null;   // cwd: id da pasta atual em Arquivos (null = inicio)
  var SA = L.semAcento;

  function out(txt, tipo, hash) { linhas.push({ t: String(txt), tipo: tipo || '', hash: hash || '' }); if (linhas.length > 300) linhas.shift(); }
  function nomePasta() { var d = PP.arq.dados(); var c = L.arqCaminho(d, cwd); return '~' + (c.length ? '/' + c.join('/') : ''); }
  function prompt() { var e = PPT.ler().estilo; return e === 'cmd' ? 'C:\\' + nomePasta().replace(/^~\/?/, '').replace(/\//g, '\\') + '>' : 'yan@pproject:' + nomePasta() + '$'; }

  function acharTela(q) {
    q = SA(q).trim(); if (!q) return null; var ids = Object.keys(PP.views).filter(function (i) { return i !== 'arq' && i !== 'terminal'; });
    var ex = ids.filter(function (i) { return i === q || SA(PP.views[i].titulo) === q; })[0];
    return ex || ids.filter(function (i) { return SA(PP.views[i].titulo).indexOf(q) === 0 || i.indexOf(q) === 0; })[0] || ids.filter(function (i) { return SA(PP.views[i].titulo).indexOf(q) >= 0; })[0] || null;
  }
  function filhos(d) { return { pastas: d.pastas.filter(function (p) { return p.pai === cwd; }), itens: d.itens.filter(function (i) { return i.pasta === cwd; }) }; }
  function acharNome(lista, nome, campo) {
    var q = SA(nome).trim().replace(/\/$/, ''); if (!q) return null;
    return lista.filter(function (x) { return SA(x[campo || 'nome']) === q; })[0] || lista.filter(function (x) { return SA(x[campo || 'nome']).indexOf(q) === 0; })[0] || lista.filter(function (x) { return SA(x[campo || 'nome']).indexOf(q) >= 0; })[0] || null;
  }
  function salvarTema(cfg) { store.set('tema', cfg); PPT.aplicar(cfg); }

  var AJUDA = [
    ['ajuda', 'mostra esta lista'],
    ['hoje', 'resumo do dia: agenda, tarefas e focos'],
    ['tarefas', 'lista as tarefas pendentes'],
    ['tarefa add <texto>', 'cria uma tarefa'],
    ['tarefa feita <n>', 'conclui a tarefa de número n'],
    ['nota <texto>', 'salva uma anotação rápida'],
    ['agenda', 'próximos compromissos (7 dias)'],
    ['buscar <texto>', 'procura em tudo (toque no resultado para abrir)'],
    ['abrir <nome>', 'abre uma ferramenta (ex.: abrir afinador) ou um arquivo da pasta atual'],
    ['timer <tempo>', 'timer no Relógio do celular (ex.: timer 25, timer 1h30)'],
    ['alarme <hora>', 'alarme no Relógio do celular (ex.: alarme 7:30)'],
    ['ls', 'lista a pasta atual de Arquivos'],
    ['cd <pasta> | cd .. | cd /', 'entra, sobe ou volta ao início dos Arquivos'],
    ['pwd', 'mostra onde você está'],
    ['mkdir <nome>', 'cria uma pasta (ou matéria, dentro de Psicologia)'],
    ['tema [nome]', 'lista ou troca o tema'],
    ['efeito [nome] [on|off|0-100]', 'lista ou muda efeitos (efeito tudo off desliga todos)'],
    ['fonte [nome]', 'lista ou troca a fonte do texto'],
    ['limpar', 'limpa a tela'],
    ['data', 'data e hora'],
    ['sair', 'fecha o terminal']
  ];

  function executar(texto) {
    var c = L.comandoAnalisar(texto), n = c.nome, a = c.args, r = c.resto, i, d;
    out(prompt() + ' ' + texto, 'cmd');
    if (n === 'ajuda' || n === 'help' || n === '?') { AJUDA.forEach(function (x) { out('  ' + x[0] + '  —  ' + x[1]); }); return; }
    if (n === 'limpar' || n === 'clear' || n === 'cls') { linhas.length = 0; return; }
    if (n === 'sair' || n === 'exit') { PP.voltar(); return; }
    if (n === 'data' || n === 'date') { out(new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })); return; }
    if (n === 'whoami') { out('yan'); return; }
    if (n === 'echo') { out(r); return; }
    if (n === 'versao' || n === 'version') { out('P Project (celular) versão 3'); return; }
    if (n === 'pwd') { out(nomePasta()); return; }
    if (n === 'hoje') {
      var hj = PP.hoje(), ev = store.get('agenda', []).filter(function (e) { return e.data === hj; }).sort(function (x, y) { return (x.hora || '') < (y.hora || '') ? -1 : 1; });
      var ta = store.get('tarefas', []).filter(function (t) { return !t.feita && t.prazo && L.diasEntre(new Date(), L.paraData(t.prazo)) <= 0; });
      var pom = store.get('pomodoro-conta', {})[hj] || 0;
      out('Compromissos hoje: ' + ev.length); ev.forEach(function (e) { out('  ' + (e.hora || '--:--') + ' ' + e.titulo); });
      out('Tarefas vencendo: ' + ta.length); ta.forEach(function (t) { out('  • ' + t.texto); });
      out('Focos hoje: ' + pom); return;
    }
    if (n === 'tarefas') {
      var l = store.get('tarefas', []).filter(function (t) { return !t.feita; });
      if (!l.length) { out('Nenhuma tarefa pendente.'); return; }
      l.forEach(function (t, k) { out('  ' + (k + 1) + '. ' + t.texto + (t.prazo ? '  [' + L.quandoPrazo(t.prazo, new Date()) + ']' : '')); }); return;
    }
    if (n === 'tarefa') {
      var sub = SA(a[0] || ''), rest = a.slice(1).join(' ');
      if (sub === 'add' || sub === 'nova') {
        if (!rest) { out('Uso: tarefa add <texto>', 'erro'); return; }
        var ts = store.get('tarefas', []); ts.push({ id: uid(), texto: rest, prazo: '', feita: false, criada: PP.hoje() }); store.set('tarefas', ts); out('Tarefa criada: ' + rest, 'ok'); return;
      }
      if (sub === 'feita' || sub === 'ok' || sub === 'done') {
        var num = parseInt(rest, 10), pend = store.get('tarefas', []).filter(function (t) { return !t.feita; });
        if (!(num >= 1 && num <= pend.length)) { out('Número inválido. Use "tarefas" para ver a lista.', 'erro'); return; }
        var alvo = pend[num - 1], todas = store.get('tarefas', []); todas.forEach(function (t) { if (t.id === alvo.id) t.feita = true; }); store.set('tarefas', todas); out('Concluída: ' + alvo.texto, 'ok'); return;
      }
      out('Uso: tarefa add <texto> | tarefa feita <n>', 'erro'); return;
    }
    if (n === 'nota') {
      if (!r) { out('Uso: nota <texto>', 'erro'); return; }
      var ns = store.get('notas', []); ns.push({ id: uid(), data: PP.hoje(), texto: r }); store.set('notas', ns); out('Nota salva.', 'ok'); return;
    }
    if (n === 'agenda') {
      var hj2 = new Date(), fim = new Date(hj2.getTime() + 7 * 86400000), ini = PP.hoje(), lim = L.dia(fim);
      var es = store.get('agenda', []).filter(function (e) { return e.data >= ini && e.data <= lim; }).sort(function (x, y) { return (x.data + (x.hora || '')) < (y.data + (y.hora || '')) ? -1 : 1; });
      if (!es.length) { out('Nada na agenda nos próximos 7 dias.'); return; }
      es.forEach(function (e) { out('  ' + e.data.split('-').reverse().slice(0, 2).join('/') + ' ' + (e.hora || '--:--') + '  ' + e.titulo); }); return;
    }
    if (n === 'buscar' || n === 'busca' || n === 'procurar' || n === 'find') {
      if (!r) { out('Uso: buscar <texto>', 'erro'); return; }
      var q = SA(r), ach = [];
      Object.keys(PP.views).forEach(function (id) { if (id !== 'arq' && SA(PP.views[id].titulo).indexOf(q) >= 0) ach.push(['ferramenta: ' + PP.views[id].titulo, '#/' + id]); });
      store.get('tarefas', []).forEach(function (t) { if (SA(t.texto).indexOf(q) >= 0) ach.push(['tarefa: ' + t.texto, '#/tarefas']); });
      store.get('notas', []).forEach(function (t) { if (SA(t.texto).indexOf(q) >= 0) ach.push(['nota: ' + t.texto.slice(0, 60), '#/notas']); });
      store.get('agenda', []).forEach(function (t) { if (SA(t.titulo).indexOf(q) >= 0) ach.push(['agenda: ' + t.titulo + ' (' + t.data + ')', '#/agenda']); });
      store.get('cifras', []).forEach(function (t) { if (SA(t.titulo + ' ' + (t.artista || '')).indexOf(q) >= 0) ach.push(['cifra: ' + t.titulo, '#/cifras/' + t.id]); });
      var ra = L.arqBuscar(PP.arq.dados(), r);
      ra.pastas.forEach(function (x) { ach.push(['pasta: ' + L.arqCaminho(PP.arq.dados(), x.pasta.id).join('/'), '#/arq/' + x.pasta.id]); });
      ra.itens.forEach(function (x) { ach.push([(x.item.tipo === 'link' ? 'link: ' : 'arquivo: ') + (x.caminho ? x.caminho + '/' : '') + x.item.nome, '#/arq/' + x.item.pasta]); });
      if (!ach.length) { out('Nada encontrado para "' + r + '".'); return; }
      ach.slice(0, 40).forEach(function (x) { out('  ' + x[0], 'link', x[1]); }); return;
    }
    if (n === 'abrir' || n === 'open' || n === 'start') {
      if (!r) { out('Uso: abrir <nome>. Ex.: abrir afinador', 'erro'); return; }
      var id = acharTela(r);
      if (id) { out('Abrindo ' + PP.views[id].titulo + '…', 'ok'); setTimeout(function () { location.hash = '#/' + id; }, 150); return; }
      d = PP.arq.dados(); var f = filhos(d), it = acharNome(f.itens, r), pa = acharNome(f.pastas, r);
      if (it) { out('Abrindo ' + it.nome + '…', 'ok'); PP.arq.abrirItem(it); return; }
      if (pa) { out('Abrindo pasta ' + pa.nome + '…', 'ok'); setTimeout(function () { location.hash = '#/arq/' + pa.id; }, 150); return; }
      out('Não achei "' + r + '". Tente "buscar ' + r + '".', 'erro'); return;
    }
    if (n === 'timer') {
      var seg = L.parseDuracao(r); if (!seg) { out('Uso: timer <tempo>. Ex.: timer 25, timer 1h30, timer 45s', 'erro'); return; }
      out('Aviso de ' + L.duracaoBonita(seg) + ' aberto no Google Agenda.', 'ok'); PP.avisarEm(seg, 'Timer do P Project'); return;
    }
    if (n === 'alarme' || n === 'alarm') {
      var hr = L.parseHora(r); if (!hr) { out('Uso: alarme <hora>. Ex.: alarme 7:30, alarme 18h', 'erro'); return; }
      var q = L.proximaOcorrencia(hr[0], hr[1]); out('Aviso das ' + q.hora + ' aberto no Google Agenda (' + q.data.split('-').reverse().join('/') + ').', 'ok'); PP.abrirAgenda('Alarme P Project', q.data, q.hora, 15); return;
    }
    if (n === 'ls' || n === 'dir') {
      d = PP.arq.dados(); var fl = filhos(d);
      if (!fl.pastas.length && !fl.itens.length) { out('(vazio)'); return; }
      fl.pastas.sort(function (x, y) { return x.nome.localeCompare(y.nome, 'pt-BR'); }).forEach(function (p) { out('  ' + p.nome + '/', 'link', '#/arq/' + p.id); });
      fl.itens.sort(function (x, y) { return x.nome.localeCompare(y.nome, 'pt-BR'); }).forEach(function (x) { out('  ' + x.nome + (x.tipo === 'link' ? '  (link)' : '  (' + L.tamanhoBonito(x.tam) + ')')); }); return;
    }
    if (n === 'cd') {
      d = PP.arq.dados();
      if (!r || r === '/' || r === '~') { cwd = null; return; }
      if (r === '..') { var pp = cwd ? L.arqPasta(d, cwd) : null; cwd = pp ? pp.pai : null; return; }
      var alvo2 = acharNome(filhos(d).pastas, r); if (!alvo2) { out('cd: pasta não encontrada: ' + r, 'erro'); return; } cwd = alvo2.id; return;
    }
    if (n === 'mkdir') {
      if (!r) { out('Uso: mkdir <nome>', 'erro'); return; }
      d = PP.arq.dados(); var nome = L.arqNomeUnico(d.pastas.filter(function (p) { return p.pai === cwd; }).map(function (p) { return p.nome; }), r.slice(0, 60));
      d.pastas.push({ id: uid(), nome: nome, pai: cwd }); PP.arq.salvar(d); out('Pasta criada: ' + nome, 'ok'); return;
    }
    if (n === 'tema' || n === 'theme') {
      var cfg = PPT.ler(), ks = Object.keys(L.TEMAS);
      if (!r) { ks.forEach(function (k) { out('  ' + k + '  —  ' + L.TEMAS[k].nome + (cfg.preset === k ? '  ← atual' : '')); }); return; }
      var q2 = SA(r), k2 = ks.filter(function (k) { return k === q2 || SA(L.TEMAS[k].nome) === q2; })[0] || ks.filter(function (k) { return k.indexOf(q2) === 0 || SA(L.TEMAS[k].nome).indexOf(q2) >= 0; })[0];
      if (!k2) { out('Tema não encontrado. Digite "tema" para ver a lista.', 'erro'); return; }
      salvarTema(PPT.dePreset(k2, cfg)); out('Tema: ' + L.TEMAS[k2].nome, 'ok'); return;
    }
    if (n === 'fonte' || n === 'font') {
      var cf = PPT.ler(), fk = Object.keys(PPT.FONTES).filter(function (k) { return !PPT.FONTES[k].soTitulo; });
      if (!r) { fk.forEach(function (k) { out('  ' + k + '  —  ' + PPT.FONTES[k].nome + (cf.fonte === k ? '  ← atual' : '')); }); return; }
      var q3 = SA(r), k3 = fk.filter(function (k) { return k === q3; })[0] || fk.filter(function (k) { return k.indexOf(q3) === 0 || SA(PPT.FONTES[k].nome).indexOf(q3) >= 0; })[0];
      if (!k3) { out('Fonte não encontrada. Digite "fonte" para ver a lista.', 'erro'); return; }
      cf.fonte = k3; cf.preset = 'custom'; salvarTema(cf); out('Fonte: ' + PPT.FONTES[k3].nome, 'ok'); return;
    }
    if (n === 'efeito' || n === 'efeitos' || n === 'fx') {
      var cx = PPT.ler(), fxs = PPFX.INFO;
      if (!a.length) { fxs.forEach(function (x) { var s = cx.fx[x.k]; out('  ' + x.k.padEnd(10) + (s.on ? 'on ' + (s.v != null ? s.v : '') : 'off') + '  —  ' + x.nome); }); return; }
      var alvoFx = SA(a[0]), val = SA(a[1] || 'on');
      var lista = alvoFx === 'tudo' || alvoFx === 'todos' ? fxs : fxs.filter(function (x) { return x.k === alvoFx || SA(x.nome).indexOf(alvoFx) >= 0; }).slice(0, 1);
      if (!lista.length) { out('Efeito não encontrado. Digite "efeito" para ver a lista.', 'erro'); return; }
      lista.forEach(function (x) {
        var s = cx.fx[x.k];
        if (val === 'off' || val === '0') s.on = false; else if (val === 'on') s.on = true; else if (/^\d+$/.test(val) && s.v != null) { s.on = true; s.v = Math.min(100, +val); } else { out('Use on, off ou um número de 0 a 100.', 'erro'); }
      });
      cx.preset = 'custom'; salvarTema(cx); out('Efeito(s) atualizado(s).', 'ok'); return;
    }
    // atalho: digitar so o nome de uma ferramenta abre a tela
    var direto = acharTela(c.nome);
    if (direto && (direto === c.nome || SA(PP.views[direto].titulo) === c.nome)) { out('Abrindo ' + PP.views[direto].titulo + '…', 'ok'); setTimeout(function () { location.hash = '#/' + direto; }, 150); return; }
    out('comando não encontrado: ' + c.nome + '. Digite "ajuda".', 'erro');
  }

  PP.tela('terminal', {
    grupo: 'mais', icone: 'terminal', titulo: 'Terminal', resumo: function () { return 'comandos'; },
    abrir: function (el) {
      var saida = h('div', { class: 'term-saida' }), entrada = h('input', { class: 'term-in', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send', 'aria-label': 'Comando' }),
        pr = h('span', { class: 'term-prompt' }), caixa = h('div', { class: 'term' });
      if (!linhas.length) { out('P Project terminal. Digite "ajuda" para ver os comandos.', 'ok'); }
      function desenhar() {
        saida.textContent = '';
        linhas.forEach(function (x) {
          var ln = h('div', { class: 'term-ln ' + x.tipo }, x.t);
          if (x.hash) { ln.setAttribute('role', 'button'); ln.addEventListener('click', function () { location.hash = x.hash; }); }
          saida.appendChild(ln);
        });
        pr.textContent = prompt(); saida.scrollTop = saida.scrollHeight;
      }
      function enviar() {
        var t = entrada.value.trim(); entrada.value = ''; if (!t) return;
        if (hist[hist.length - 1] !== t) hist.push(t); hpos = hist.length;
        try { executar(t); } catch (e) { out('erro: ' + e.message, 'erro'); }
        desenhar();
      }
      entrada.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') enviar();
        else if (e.key === 'ArrowUp' && hist.length) { hpos = Math.max(0, hpos - 1); entrada.value = hist[hpos] || ''; e.preventDefault(); }
        else if (e.key === 'ArrowDown') { hpos = Math.min(hist.length, hpos + 1); entrada.value = hist[hpos] || ''; e.preventDefault(); }
      });
      var chips = h('div', { class: 'term-chips' });
      [['ajuda', 'ajuda'], ['hoje', 'hoje'], ['tarefas', 'tarefas'], ['ls', 'ls'], ['agenda', 'agenda'], ['tema', 'tema'], ['efeito', 'efeito'], ['limpar', 'limpar']].forEach(function (c) {
        chips.appendChild(h('button', { class: 'b peq', onclick: function () { entrada.value = c[1]; enviar(); } }, c[0]));
      });
      ['tarefa add ', 'nota ', 'buscar ', 'abrir ', 'timer ', 'alarme ', 'cd '].forEach(function (c) { chips.appendChild(h('button', { class: 'b peq', onclick: function () { entrada.value = c; entrada.focus(); } }, c.trim() + '…')); });
      caixa.appendChild(saida);
      caixa.appendChild(chips);
      caixa.appendChild(h('div', { class: 'term-linha' }, pr, entrada, h('button', { class: 'b peq fixo', 'aria-label': 'Histórico anterior', onclick: function () { if (hist.length) { hpos = Math.max(0, hpos - 1); entrada.value = hist[hpos] || ''; } } }, '↑'), h('button', { class: 'b pri peq fixo', onclick: enviar }, '')));
      el.appendChild(caixa); desenhar();
    }
  });
})();
