/* Financas: lancamentos, orcamento, contas fixas, metas e relatorio. Tudo fica so no aparelho. */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid, hoje = PP.hoje;
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var CATS_G = ['Mercado', 'Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Lazer', 'Estudos', 'Assinaturas', 'Roupas', 'Viagem', 'Presentes', 'Outros'];
  var CATS_E = ['Salário', 'Estágio/bolsa', 'Mesada', 'Extra', 'Outros'];
  var NECESSIDADES = ['Moradia', 'Mercado', 'Transporte', 'Saúde', 'Estudos'];
  var PAGS = [['pix', 'Pix'], ['debito', 'Débito'], ['credito', 'Crédito'], ['dinheiro', 'Dinheiro']];
  var R = L.fmtBRL;

  function lancs() { return store.get('fin-lancs', []); }
  function gravar(l) { store.set('fin-lancs', l); }
  function cats(tipo) { var ex = store.get('fin-cats', { g: [], e: [] }), base = tipo === 'entrada' ? CATS_E : CATS_G, extra = (tipo === 'entrada' ? ex.e : ex.g) || []; return base.concat(extra.filter(function (c) { return base.indexOf(c) < 0; })); }
  function novaCat(tipo, nome) { var ex = store.get('fin-cats', { g: [], e: [] }); (tipo === 'entrada' ? ex.e : ex.g).push(nome); store.set('fin-cats', ex); }
  function nomeMes(m) { return MESES[+m.slice(5) - 1] + ' ' + m.slice(0, 4); }
  function dm(d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }
  function mesAtual() { return hoje().slice(0, 7); }
  function mesMais(m, n) { return L.mesAnterior(m, -n); }
  function barra(pct, alerta) { var b = h('div', { class: 'bar' + (alerta ? ' alerta' : '') }, h('i')); b.firstChild.style.width = Math.max(0, Math.min(100, pct)) + '%'; return b; }
  function linha(esq, dir, sub, onclick) {
    return h('div', { class: 'item', onclick: onclick }, h('div', { class: 'tx' }, h('b', {}, esq), sub ? h('div', { class: 'sub' }, sub) : null), dir);
  }

  // ---------- formulario de lancamento ----------
  function formLanc(l, ok, aposApagar) {
    var novo = !l, d = l || { id: uid(), tipo: 'gasto', valor: 0, cat: 'Mercado', desc: '', data: hoje(), pag: 'pix' };
    var tipo = d.tipo, valor = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0,00', value: d.valor ? String(d.valor).replace('.', ',') : '' }), desc = h('input', { placeholder: 'descrição (opcional)', value: d.desc || '' }),
      data = h('input', { type: 'date', value: d.data }), cat = h('select'), pag = h('select'), parc = h('input', { type: 'number', min: 1, max: 48, value: 1, inputmode: 'numeric' }), parcBox = h('div'), tabs = h('div', { class: 'tab2' });
    PAGS.forEach(function (p) { pag.appendChild(h('option', { value: p[0] }, p[1])); }); pag.value = d.pag || 'pix';
    function popCat() { cat.textContent = ''; cats(tipo).forEach(function (c) { cat.appendChild(h('option', { value: c }, c)); }); cat.appendChild(h('option', { value: '__nova' }, '+ nova categoria…')); cat.value = cats(tipo).indexOf(d.cat) >= 0 ? d.cat : cats(tipo)[0]; }
    cat.addEventListener('change', function () {
      if (cat.value !== '__nova') { d.cat = cat.value; return; }
      PP.pedir('Nome da categoria', '', function (v) { if (v) { novaCat(tipo, v); d.cat = v; } popCat(); });
      popCat();
    });
    function pintar() {
      tabs.textContent = '';
      [['gasto', 'gasto'], ['entrada', 'entrada']].forEach(function (t) { tabs.appendChild(h('button', { class: 'b' + (tipo === t[0] ? ' on' : ''), onclick: function () { tipo = t[0]; d.cat = cats(tipo)[0]; pintar(); popCat(); } }, t[1])); });
      parcBox.textContent = '';
      if (novo && tipo === 'gasto') parcBox.appendChild(h('div', {}, h('label', { class: 'l' }, 'Parcelas (1 = à vista; divide o valor total e lança uma por mês)'), parc));
    }
    var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'novo lançamento' : 'editar lançamento'), tabs, h('label', { class: 'l' }, 'Valor (R$)'), valor, h('label', { class: 'l' }, 'Descrição'), desc,
      h('label', { class: 'l' }, 'Categoria'), cat, h('label', { class: 'l' }, 'Data'), data, h('label', { class: 'l' }, 'Pago com'), pag, parcBox,
      h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'),
        h('button', { class: 'b pri', onclick: function () {
          var v = L.parseValor(valor.value); if (isNaN(v) || v <= 0) { PP.aviso('Digite um valor maior que zero.'); return; }
          if (!data.value) { PP.aviso('Escolha a data.'); return; }
          d.tipo = tipo; d.valor = v; d.desc = desc.value.trim(); d.cat = cat.value === '__nova' ? cats(tipo)[0] : cat.value; d.data = data.value; d.pag = pag.value;
          var l2 = lancs(), n = Math.max(1, Math.min(48, Math.round(+parc.value) || 1));
          if (novo) {
            if (tipo === 'gasto' && n > 1) {
              var partes = L.parcelar(v, n), g = uid();
              partes.forEach(function (pv, i) { l2.push({ id: uid(), tipo: 'gasto', valor: pv, cat: d.cat, desc: (d.desc || d.cat) + ' (' + (i + 1) + '/' + n + ')', data: L.addMeses(d.data, i), pag: d.pag, grupo: g }); });
            } else l2.push(d);
          } else l2 = l2.map(function (x) { return x.id === d.id ? d : x; });
          gravar(l2); m.fechar(); ok();
        } }, 'salvar')),
      novo ? null : h('button', { class: 'b perigo', style: 'width:100%;margin-top:8px', onclick: function () { PP.confirmar('Apagar este lançamento?', function () { gravar(lancs().filter(function (x) { return x.id !== d.id; })); m.fechar(); ok(); }, 'Apagar'); } }, 'apagar lançamento')]);
    pintar(); popCat();
    if (novo) setTimeout(function () { valor.focus(); }, 60);
  }

  function formOrcamento(ok) {
    var orc = store.get('fin-orc', {}), campos = {}, col = h('div');
    cats('gasto').forEach(function (c) { var i = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'sem limite', value: orc[c] ? String(orc[c]).replace('.', ',') : '' }); campos[c] = i; col.appendChild(h('div', {}, h('label', { class: 'l' }, c), i)); });
    var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, 'orçamento mensal por categoria'), h('div', { class: 'mut peq' }, 'Deixe em branco as categorias sem limite. O app avisa quando passar de 80%.'), col,
      h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
        var o = {}; Object.keys(campos).forEach(function (c) { var v = L.parseValor(campos[c].value); if (!isNaN(v) && v > 0) o[c] = v; }); store.set('fin-orc', o); m.fechar(); ok();
      } }, 'salvar'))]);
  }

  function formFixo(f, ok) {
    var novo = !f, d = f || { id: uid(), nome: '', valor: 0, dia: 5, cat: 'Assinaturas', ativa: true };
    var nome = h('input', { placeholder: 'ex.: aluguel, internet, Spotify', value: d.nome }), valor = h('input', { inputmode: 'decimal', placeholder: '0,00', value: d.valor ? String(d.valor).replace('.', ',') : '' }), dia = h('input', { type: 'number', min: 1, max: 31, value: d.dia, inputmode: 'numeric' }), cat = h('select');
    cats('gasto').forEach(function (c) { cat.appendChild(h('option', { value: c }, c)); }); cat.value = d.cat;
    var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'nova conta fixa' : 'editar conta fixa'), h('label', { class: 'l' }, 'Nome'), nome, h('label', { class: 'l' }, 'Valor (R$)'), valor, h('label', { class: 'l' }, 'Dia do vencimento'), dia, h('label', { class: 'l' }, 'Categoria'), cat,
      h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
        var v = L.parseValor(valor.value); if (!nome.value.trim() || isNaN(v) || v <= 0) { PP.aviso('Preencha nome e valor.'); return; }
        d.nome = nome.value.trim(); d.valor = v; d.dia = Math.max(1, Math.min(31, Math.round(+dia.value) || 1)); d.cat = cat.value;
        var l = store.get('fin-fixos', []); if (novo) l.push(d); else l = l.map(function (x) { return x.id === d.id ? d : x; }); store.set('fin-fixos', l); m.fechar(); ok();
      } }, 'salvar')),
      novo ? null : h('button', { class: 'b perigo', style: 'width:100%;margin-top:8px', onclick: function () { PP.confirmar('Apagar esta conta fixa? Os lançamentos já feitos continuam.', function () { store.set('fin-fixos', store.get('fin-fixos', []).filter(function (x) { return x.id !== d.id; })); m.fechar(); ok(); }, 'Apagar'); } }, 'apagar conta fixa')]);
  }

  function lancarFixo(f, mes) {
    var dd = Math.min(f.dia, L.diasDoMes(mes)), l = lancs();
    l.push({ id: uid(), tipo: 'gasto', valor: f.valor, cat: f.cat, desc: f.nome, data: mes + '-' + String(dd).padStart(2, '0'), pag: 'pix', fixo: f.id }); gravar(l);
  }

  PP.tela('financas', {
    grupo: 'vida', icone: 'financas', titulo: 'Finanças',
    resumo: function () { var r = L.finResumo(lancs(), mesAtual()); return r.n ? 'saldo do mês ' + R(r.saldo) : 'gastos, metas e relatório'; },
    abrir: function (el) {
      var aba = store.get('fin-aba', 'mes'), mes = mesAtual(), corpo = h('div'), tabs = h('div', { class: 'tab2' });
      [['mes', 'mês'], ['fixos', 'fixos'], ['metas', 'metas'], ['rel', 'relatório']].forEach(function (a) {
        tabs.appendChild(h('button', { class: 'b' + (aba === a[0] ? ' on' : ''), onclick: function (e) { aba = a[0]; store.set('fin-aba', aba); Array.prototype.forEach.call(tabs.children, function (x) { x.classList.toggle('on', x === e.currentTarget); }); desenhar(); } }, a[1]));
      });
      function navMes() {
        return h('div', { class: 'nav-mes' }, h('button', { class: 'b', 'aria-label': 'Mês anterior', onclick: function () { mes = L.mesAnterior(mes, 1); desenhar(); } }, '‹'), h('b', {}, nomeMes(mes)), h('button', { class: 'b', 'aria-label': 'Próximo mês', onclick: function () { mes = mesMais(mes, 1); desenhar(); } }, '›'));
      }
      function totais(r) {
        return h('div', { class: 'tot-grid' }, h('div', {}, 'entradas', h('b', { class: 'valor-ent' }, R(r.entradas))), h('div', {}, 'saídas', h('b', {}, R(r.saidas))), h('div', {}, 'saldo', h('b', { class: r.saldo < 0 ? 'atraso' : '' }, R(r.saldo))));
      }

      // ---- mes
      function abaMes() {
        var l = lancs(), r = L.finResumo(l, mes);
        corpo.appendChild(navMes()); corpo.appendChild(totais(r));
        var prev = L.finPrevisao(l, mes, hoje());
        if (prev != null && r.saidas > 0) corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-bottom:6px' }, 'No ritmo atual, o mês fecha com cerca de ' + R(prev) + ' em saídas.'));
        var pend = L.fixosPendentes(store.get('fin-fixos', []), l, mes);
        if (pend.length && mes <= mesAtual()) corpo.appendChild(h('div', { class: 'item', onclick: function () { aba = 'fixos'; store.set('fin-aba', aba); Array.prototype.forEach.call(tabs.children, function (x, i) { x.classList.toggle('on', i === 1); }); desenhar(); } }, h('div', { class: 'tx' }, pend.length + ' conta(s) fixa(s) ainda não lançada(s) neste mês'), h('span', {}, '→')));
        corpo.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin:10px 0', onclick: function () { formLanc(null, desenhar); } }, '+ lançar gasto ou entrada'));
        var orc = L.finOrcamento(r, store.get('fin-orc', {}));
        corpo.appendChild(h('h2', { class: 'sec' }, 'orçamento'));
        if (orc.length) orc.forEach(function (o) {
          corpo.appendChild(h('div', {}, h('div', { class: 'lin' }, h('span', {}, o.cat + (o.pct >= 100 ? '  !' : '')), h('span', { class: 'mut', style: 'text-align:right' }, R(o.gasto) + ' / ' + R(o.limite))), barra(o.pct, o.pct >= 80)));
        }); else corpo.appendChild(h('div', { class: 'mut peq' }, 'Sem limites definidos.'));
        corpo.appendChild(h('button', { class: 'b peq', onclick: function () { formOrcamento(desenhar); } }, 'definir orçamento'));
        corpo.appendChild(h('h2', { class: 'sec' }, 'lançamentos · ' + r.n));
        if (!r.n) corpo.appendChild(h('div', { class: 'vazio' }, 'Nada lançado em ' + nomeMes(mes) + '.'));
        r.lancs.slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; }).forEach(function (x) {
          corpo.appendChild(linha(x.desc || x.cat, h('b', { class: x.tipo === 'entrada' ? 'valor-ent' : '' }, (x.tipo === 'entrada' ? '+' : '') + R(x.valor)), dm(x.data) + ' · ' + x.cat + (x.pag ? ' · ' + x.pag : ''), function () { formLanc(x, desenhar); }));
        });
      }

      // ---- fixos
      function abaFixos() {
        var fx = store.get('fin-fixos', []), l = lancs(), total = fx.filter(function (f) { return f.ativa !== false; }).reduce(function (t, f) { return t + Math.round(f.valor * 100); }, 0) / 100;
        corpo.appendChild(navMes());
        corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-bottom:8px' }, 'Contas que se repetem todo mês (aluguel, internet, assinaturas). Total mensal: ' + R(total) + '. Toque em "lançar" para gerar o gasto do mês.'));
        var pend = L.fixosPendentes(fx, l, mes);
        if (pend.length) corpo.appendChild(h('button', { class: 'b pri', style: 'width:100%;margin-bottom:10px', onclick: function () { pend.forEach(function (f) { lancarFixo(f, mes); }); PP.aviso(pend.length + ' lançada(s)'); desenhar(); } }, 'lançar todas as pendentes (' + pend.length + ')'));
        if (!fx.length) corpo.appendChild(h('div', { class: 'vazio' }, 'Nenhuma conta fixa ainda.'));
        fx.forEach(function (f) {
          var feita = !L.fixosPendentes([f], l, mes).length;
          corpo.appendChild(h('div', { class: 'item' }, h('div', { class: 'tx', onclick: function () { formFixo(f, desenhar); } }, h('b', {}, f.nome), h('div', { class: 'sub' }, 'dia ' + f.dia + ' · ' + f.cat + ' · ' + R(f.valor))),
            feita ? h('span', { class: 'mut peq' }, 'lançada ✓') : h('button', { class: 'b peq', onclick: function () { lancarFixo(f, mes); desenhar(); } }, 'lançar')));
        });
        corpo.appendChild(h('button', { class: 'b', style: 'width:100%;margin-top:10px', onclick: function () { formFixo(null, desenhar); } }, '+ nova conta fixa'));
      }

      // ---- metas
      function abaMetas() {
        var ms = store.get('fin-metas', []);
        corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-bottom:8px' }, 'Objetivos de economia (viagem, reserva de emergência, moto…). Registre quanto já guardou e veja quanto falta.'));
        if (!ms.length) corpo.appendChild(h('div', { class: 'vazio' }, 'Nenhuma meta ainda.'));
        ms.forEach(function (m) {
          var pct = Math.round(m.guardado / m.alvo * 100), falta = Math.max(0, m.alvo - m.guardado), info = R(m.guardado) + ' de ' + R(m.alvo) + ' (' + pct + '%)', extra = '';
          if (m.prazo && falta > 0) { var meses = Math.max(1, Math.round((L.paraData(m.prazo) - new Date()) / 2629800000)); extra = 'Para chegar até ' + m.prazo.split('-').reverse().join('/') + ': cerca de ' + R(falta / meses) + ' por mês.'; }
          corpo.appendChild(h('div', { class: 'painel' }, h('div', { class: 'lin' }, h('b', {}, m.nome), h('span', { class: 'mut', style: 'text-align:right' }, info)), barra(pct), h('div', { class: 'mut peq' }, falta > 0 ? 'Faltam ' + R(falta) + '. ' + extra : 'Meta atingida.'),
            h('div', { class: 'lin', style: 'margin-top:8px' }, h('button', { class: 'b peq', onclick: function () { PP.pedir('Quanto guardou agora? (use - para retirar)', '', function (v) { var n = L.parseValor(v); if (isNaN(n) || !n) return; m.guardado = Math.max(0, Math.round((m.guardado + n) * 100) / 100); store.set('fin-metas', ms); desenhar(); }); } }, '+ guardar'),
              h('button', { class: 'b peq', onclick: function () { formMeta(m, desenhar); } }, 'editar'))));
        });
        corpo.appendChild(h('button', { class: 'b', style: 'width:100%;margin-top:6px', onclick: function () { formMeta(null, desenhar); } }, '+ nova meta'));
        var med = media3(), alvo = Math.round(med * 6 * 100) / 100;
        if (med > 0) corpo.appendChild(h('div', { class: 'painel', style: 'margin-top:14px' }, h('b', {}, 'reserva de emergência'), h('div', { class: 'mut peq' }, 'Uma referência comum é guardar de 3 a 6 meses de gastos. Pela média dos seus últimos meses (' + R(med) + '), 6 meses seriam ' + R(alvo) + '.'),
          h('button', { class: 'b peq', style: 'margin-top:8px', onclick: function () { var l = store.get('fin-metas', []); l.push({ id: uid(), nome: 'Reserva de emergência', alvo: alvo, guardado: 0, prazo: '' }); store.set('fin-metas', l); desenhar(); } }, 'criar esta meta')));
      }
      function media3() {
        var ser = L.finSeries(lancs(), L.mesAnterior(mesAtual(), 1), 3).filter(function (x) { return x.saidas > 0; });
        return ser.length ? Math.round(ser.reduce(function (t, x) { return t + x.saidas; }, 0) / ser.length * 100) / 100 : 0;
      }
      function formMeta(m0, ok) {
        var novo = !m0, d = m0 || { id: uid(), nome: '', alvo: 0, guardado: 0, prazo: '' };
        var nome = h('input', { placeholder: 'ex.: viagem, reserva', value: d.nome }), alvo = h('input', { inputmode: 'decimal', placeholder: '0,00', value: d.alvo ? String(d.alvo).replace('.', ',') : '' }), ja = h('input', { inputmode: 'decimal', placeholder: '0,00', value: d.guardado ? String(d.guardado).replace('.', ',') : '' }), prazo = h('input', { type: 'date', value: d.prazo || '' });
        var m = PP.modal([h('h2', { class: 'sec', style: 'margin-top:0' }, novo ? 'nova meta' : 'editar meta'), h('label', { class: 'l' }, 'Nome'), nome, h('label', { class: 'l' }, 'Valor da meta (R$)'), alvo, h('label', { class: 'l' }, 'Já guardado (R$)'), ja, h('label', { class: 'l' }, 'Prazo (opcional)'), prazo,
          h('div', { class: 'lin', style: 'margin-top:14px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'cancelar'), h('button', { class: 'b pri', onclick: function () {
            var a = L.parseValor(alvo.value), g = L.parseValor(ja.value); if (!nome.value.trim() || isNaN(a) || a <= 0) { PP.aviso('Preencha nome e valor da meta.'); return; }
            d.nome = nome.value.trim(); d.alvo = a; d.guardado = isNaN(g) ? 0 : Math.max(0, g); d.prazo = prazo.value || '';
            var l = store.get('fin-metas', []); if (novo) l.push(d); else l = l.map(function (x) { return x.id === d.id ? d : x; }); store.set('fin-metas', l); m.fechar(); ok();
          } }, 'salvar')),
          novo ? null : h('button', { class: 'b perigo', style: 'width:100%;margin-top:8px', onclick: function () { PP.confirmar('Apagar esta meta?', function () { store.set('fin-metas', store.get('fin-metas', []).filter(function (x) { return x.id !== d.id; })); m.fechar(); ok(); }, 'Apagar'); } }, 'apagar meta')]);
      }

      // ---- relatorio
      function abaRel() {
        var l = lancs(), r = L.finResumo(l, mes), ant = L.finResumo(l, L.mesAnterior(mes, 1));
        corpo.appendChild(navMes()); corpo.appendChild(totais(r));
        if (!r.n) { corpo.appendChild(h('div', { class: 'vazio' }, 'Sem lançamentos em ' + nomeMes(mes) + '.')); }
        else {
          var dias = mes === mesAtual() ? +hoje().slice(8) : L.diasDoMes(mes);
          corpo.appendChild(h('div', { class: 'mut peq' }, 'Média por dia: ' + R(r.saidas / dias) + ' · ' + r.lancs.filter(function (x) { return x.tipo !== 'entrada'; }).length + ' gasto(s)'));
          if (ant.saidas > 0) { var dv = (r.saidas - ant.saidas) / ant.saidas * 100; corpo.appendChild(h('div', { class: 'mut peq' }, 'Saídas vs. mês anterior: ' + (dv > 0 ? '+' : '') + dv.toFixed(0) + '% (' + R(ant.saidas) + ')')); }
          corpo.appendChild(h('h2', { class: 'sec' }, 'gastos por categoria'));
          r.porCat.forEach(function (c) { var pct = r.saidas ? c.total / r.saidas * 100 : 0; corpo.appendChild(h('div', {}, h('div', { class: 'lin' }, h('span', {}, c.cat), h('span', { class: 'mut', style: 'text-align:right' }, R(c.total) + ' · ' + pct.toFixed(0) + '%')), barra(pct))); });
          var maiores = r.lancs.filter(function (x) { return x.tipo !== 'entrada'; }).sort(function (a, b) { return b.valor - a.valor; }).slice(0, 5);
          if (maiores.length) { corpo.appendChild(h('h2', { class: 'sec' }, 'maiores gastos')); maiores.forEach(function (x) { corpo.appendChild(linha(x.desc || x.cat, h('b', {}, R(x.valor)), dm(x.data) + ' · ' + x.cat, function () { formLanc(x, desenhar); })); }); }
          var pg = {}; r.lancs.filter(function (x) { return x.tipo !== 'entrada'; }).forEach(function (x) { pg[x.pag || 'pix'] = (pg[x.pag || 'pix'] || 0) + x.valor; });
          if (Object.keys(pg).length > 1) { corpo.appendChild(h('h2', { class: 'sec' }, 'por forma de pagamento')); PAGS.forEach(function (p) { if (pg[p[0]]) corpo.appendChild(h('div', { class: 'lin' }, h('span', {}, p[1]), h('span', { class: 'mut', style: 'text-align:right' }, R(pg[p[0]])))); }); }
        }
        // ultimos 6 meses
        var ser = L.finSeries(l, mes, 6), mx = Math.max.apply(null, ser.map(function (x) { return Math.max(x.entradas, x.saidas); }).concat([1])), col = h('div', { class: 'col-barras' });
        ser.forEach(function (x) { var e = h('i', { class: 'e' }), s = h('i'); e.style.height = x.entradas / mx * 100 + '%'; s.style.height = x.saidas / mx * 100 + '%'; col.appendChild(h('div', {}, h('span', {}, e, s), x.mes.slice(5))); });
        corpo.appendChild(h('h2', { class: 'sec' }, 'últimos 6 meses'));
        corpo.appendChild(col); corpo.appendChild(h('div', { class: 'mut peq' }, 'cinza: entradas · branco: saídas'));
        // dicas
        var dicas = [];
        if (r.n) {
          if (r.saldo < 0) dicas.push('Neste mês saiu mais dinheiro do que entrou (' + R(-r.saldo) + ' a mais). Veja se algum gasto pode ser adiado.');
          if (r.entradas > 0 && r.saldo >= 0) { var tx = r.saldo / r.entradas * 100; dicas.push('Você guardou ' + tx.toFixed(0) + '% do que entrou. ' + (tx >= 20 ? 'Está na referência de 20% da regra 50/30/20.' : 'A regra 50/30/20 sugere 20%; uma meta pequena e fixa por mês já ajuda.')); }
          if (r.porCat.length && r.saidas > 0 && r.porCat[0].total / r.saidas > 0.35) dicas.push('"' + r.porCat[0].cat + '" é ' + (r.porCat[0].total / r.saidas * 100).toFixed(0) + '% das suas saídas, a maior fatia.');
          var credito = r.lancs.filter(function (x) { return x.tipo !== 'entrada' && x.pag === 'credito'; }).reduce(function (t, x) { return t + x.valor; }, 0);
          if (r.saidas > 0 && credito / r.saidas > 0.5) dicas.push('Mais da metade das saídas está no crédito. Confira a fatura para não acumular parcelas.');
          var ass = (r.porCat.filter(function (c) { return c.cat === 'Assinaturas'; })[0] || { total: 0 }).total; if (ass > 0) dicas.push('Assinaturas somam ' + R(ass) + ' no mês (' + R(ass * 12) + ' por ano). Vale revisar o que você realmente usa.');
        }
        if (dicas.length) { corpo.appendChild(h('h2', { class: 'sec' }, 'observações')); dicas.forEach(function (d) { corpo.appendChild(h('div', { class: 'tarefa-lin' }, h('div', { class: 'tx' }, d))); }); corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-top:6px' }, 'Observações automáticas a partir dos seus lançamentos, não são consultoria financeira.')); }
        // 50/30/20
        var renda = h('input', { inputmode: 'decimal', placeholder: 'renda do mês', value: r.entradas ? String(r.entradas).replace('.', ',') : '' }), out = h('div');
        function calc50() {
          out.textContent = ''; var v = L.parseValor(renda.value); if (isNaN(v) || v <= 0) return; var q = L.regra503020(v);
          var nec = 0, des = 0; r.porCat.forEach(function (c) { if (NECESSIDADES.indexOf(c.cat) >= 0) nec += c.total; else des += c.total; });
          out.appendChild(h('div', { class: 'lin' }, h('span', {}, 'necessidades (50%)'), h('span', { class: 'mut', style: 'text-align:right' }, R(q.necessidades) + ' · você: ' + R(nec))));
          out.appendChild(h('div', { class: 'lin' }, h('span', {}, 'desejos (30%)'), h('span', { class: 'mut', style: 'text-align:right' }, R(q.desejos) + ' · você: ' + R(des))));
          out.appendChild(h('div', { class: 'lin' }, h('span', {}, 'guardar (20%)'), h('span', { class: 'mut', style: 'text-align:right' }, R(q.poupar) + ' · você: ' + R(Math.max(0, v - nec - des)))));
        }
        renda.addEventListener('input', calc50);
        corpo.appendChild(h('h2', { class: 'sec' }, 'regra 50/30/20'));
        corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-bottom:6px' }, 'Referência simples: 50% da renda para necessidades (moradia, mercado, transporte, saúde, estudos), 30% para desejos e 20% para guardar.'));
        corpo.appendChild(renda); corpo.appendChild(out); calc50();
        // exportar
        corpo.appendChild(h('h2', { class: 'sec' }, 'exportar'));
        corpo.appendChild(h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { PP.baixar('financas-' + mes + '.csv', L.finCsv(r.lancs), 'text/csv'); } }, 'csv do mês'), h('button', { class: 'b', onclick: function () { PP.baixar('financas-tudo.csv', L.finCsv(l), 'text/csv'); } }, 'csv de tudo')));
        corpo.appendChild(h('div', { class: 'mut peq', style: 'margin-top:6px' }, 'O CSV abre no Excel e no Google Planilhas. Os dados ficam só neste aparelho: faça backup em Mais.'));
      }

      function desenhar() { corpo.textContent = ''; if (aba === 'mes') abaMes(); else if (aba === 'fixos') abaFixos(); else if (aba === 'metas') abaMetas(); else abaRel(); }
      el.appendChild(tabs); el.appendChild(corpo); desenhar();
    }
  });
})();
