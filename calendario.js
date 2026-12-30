/* Calendario: agenda, tarefas, viagens, contas fixas e contagens num so lugar */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid, hoje = PP.hoje;
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(a, m, d) { return a + '-' + p2(m + 1) + '-' + p2(d); }

  // tudo o que cai em um dia (data ISO)
  function itensDoDia(d) {
    var out = [], dia = +d.slice(8, 10), mes = d.slice(0, 7);
    store.get('agenda', []).forEach(function (e) { if (e.data === d) out.push({ t: 'evento', hora: e.hora || '', tx: e.titulo, sub: e.local || '', ev: e }); });
    store.get('tarefas', []).forEach(function (t) { if (t.prazo === d && !t.feita) out.push({ t: 'tarefa', hora: '', tx: t.texto, sub: 'prazo da tarefa' }); });
    store.get('viagens', []).forEach(function (v) { if (v.ini && v.ini <= d && (v.fim || v.ini) >= d) out.push({ t: 'viagem', hora: '', tx: v.destino || 'viagem', sub: v.ini === d ? 'ida' : ((v.fim || v.ini) === d ? 'volta' : 'viagem'), hash: '#/viagem/' + v.id }); });
    store.get('fin-fixos', []).forEach(function (f) {
      if (f.ativa === false) return; var ult = new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate();
      if (Math.min(f.dia || 1, ult) === dia) out.push({ t: 'conta', hora: '', tx: f.nome, sub: 'vence · ' + L.fmtBRL(f.valor) });
    });
    store.get('contagens', []).forEach(function (c) { if (c.data === d) out.push({ t: 'contagem', hora: '', tx: c.nome, sub: 'data marcada' }); });
    out.sort(function (a, b) { return (a.hora || '99') < (b.hora || '99') ? -1 : 1; });
    return out;
  }
  PP.calItens = itensDoDia;

  PP.tela('calendario', {
    grupo: 'prod', icone: 'calendario', titulo: 'Calendário',
    resumo: function () { var n = itensDoDia(hoje()).length; return n ? n + ' hoje' : ''; },
    abrir: function (el) {
      var h0 = hoje(), ano = +h0.slice(0, 4), mes = +h0.slice(5, 7) - 1, sel = h0;
      var cab = h('div', { class: 'nav-mes' }), grade = h('div', { class: 'cal-grade' }), det = h('div');
      function novoEvento() {
        var t = h('input', { placeholder: 'Título' }), d = h('input', { type: 'date', value: sel }), hr = h('input', { type: 'time' }), lo = h('input', { placeholder: 'Local (opcional)' });
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, 'novo compromisso'), h('div', { class: 'col' }, t, d, hr, lo,
          h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'), h('button', { class: 'b pri', onclick: function () {
            if (!t.value.trim() || !d.value) { PP.aviso('Preencha título e data.'); return; }
            var ev = store.get('agenda', []); ev.push({ id: uid(), titulo: t.value.trim(), data: d.value, hora: hr.value, local: lo.value.trim() }); store.set('agenda', ev);
            sel = d.value; ano = +sel.slice(0, 4); mes = +sel.slice(5, 7) - 1; m.fechar(); desenhar();
          } }, 'Salvar')))]);
      }
      function desenhar() {
        cab.textContent = ''; grade.textContent = ''; det.textContent = '';
        cab.appendChild(h('button', { class: 'b peq', 'aria-label': 'Mês anterior', onclick: function () { mes--; if (mes < 0) { mes = 11; ano--; } desenhar(); } }, '‹'));
        cab.appendChild(h('b', { style: 'flex:1;text-align:center' }, MESES[mes] + ' ' + ano));
        cab.appendChild(h('button', { class: 'b peq', 'aria-label': 'Próximo mês', onclick: function () { mes++; if (mes > 11) { mes = 0; ano++; } desenhar(); } }, '›'));
        DSEM.forEach(function (d) { grade.appendChild(h('div', { class: 'cal-dsem' }, d)); });
        L.calGrade(ano, mes).forEach(function (sem) {
          sem.forEach(function (d) {
            if (!d) { grade.appendChild(h('div', { class: 'cal-vazio' })); return; }
            var data = iso(ano, mes, d), n = itensDoDia(data).length;
            grade.appendChild(h('button', { class: 'cal-dia' + (data === h0 ? ' hoje' : '') + (data === sel ? ' sel' : ''), 'aria-label': d + ' de ' + MESES[mes] + (n ? ', ' + n + ' itens' : ''), onclick: function () { sel = data; desenhar(); } },
              h('span', {}, d), n ? h('i', { class: 'cal-pt' }) : null));
          });
        });
        var its = itensDoDia(sel), dt = L.paraData(sel);
        det.appendChild(h('div', { class: 'cab-sec' }, DSEM[dt.getDay()] + ', ' + dt.getDate() + ' de ' + MESES[dt.getMonth()], h('a', { href: '#', onclick: function (e) { e.preventDefault(); novoEvento(); } }, '+ compromisso')));
        if (!its.length) det.appendChild(h('div', { class: 'vazio' }, 'Nada neste dia.'));
        its.forEach(function (x) {
          det.appendChild(h('div', { class: 'item', onclick: x.hash ? function () { location.hash = x.hash; } : null },
            h('div', { class: 'tx' }, h('b', {}, (x.hora ? x.hora + ' · ' : '') + x.tx), h('div', { class: 'sub' }, x.t + (x.sub ? ' · ' + x.sub : ''))),
            x.ev ? h('button', { class: 'b peq perigo', 'aria-label': 'Apagar', onclick: function (e) { e.stopPropagation(); store.set('agenda', store.get('agenda', []).filter(function (y) { return y.id !== x.ev.id; })); desenhar(); } }, '×') : null));
        });
      }
      el.appendChild(cab); el.appendChild(grade); el.appendChild(det); desenhar();
    }
  });
})();
