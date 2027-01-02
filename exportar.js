/* Exportar notas e receitas em texto ou PDF */
(function () {
  'use strict';
  var PP = window.PP, L = PP.L, store = PP.store;
  function bonitaData(d) { return d ? d.split('-').reverse().join('/') : ''; }
  function arquivoSeguro(t) { return String(t || 'p-project').replace(/[^A-Za-z0-9À-ÿ _.-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'p-project'; }

  function blocoNota(n) {
    var meta = [bonitaData(n.data)].concat((n.tags || []).map(function (t) { return '#' + t; })).join('  ');
    var corpo = n.tipo === 'lista' ? (n.itens || []).map(function (i) { return (i.ok ? '[x] ' : '[ ] ') + i.t; }).join('\n') : (n.texto || '');
    return { titulo: n.titulo || (corpo.split('\n')[0] || 'Nota').slice(0, 60), meta: meta, corpo: corpo };
  }
  function blocoReceita(r) {
    var meta = [r.porcoes ? r.porcoes + ' porções' : '', r.tempo || ''].filter(Boolean).join(' · ');
    var ing = String(r.ingredientes || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '- ' + x; }).join('\n');
    var pas = String(r.passos || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n');
    return { titulo: r.nome, meta: meta, corpo: 'Ingredientes\n' + ing + '\n\nModo de preparo\n' + pas + (r.obs ? '\n\nObservações: ' + r.obs : '') };
  }
  function montarTxt(blocos) {
    return blocos.map(function (b) { return b.titulo.toUpperCase() + '\n' + (b.meta ? b.meta + '\n' : '') + '\n' + b.corpo; }).join('\n\n----------------------------------------\n\n') + '\n';
  }
  function montarPdf(blocos) {
    return blocos.map(function (b) { return '# ' + b.titulo + '\n' + (b.meta ? '## ' + b.meta + '\n' : '') + '\n' + b.corpo.split('\n').map(function (l) { return /^(Ingredientes|Modo de preparo)$/.test(l) ? '## ' + l : l; }).join('\n'); }).join('\n\n\n');
  }
  // blocos: [{titulo, meta, corpo}]; nome: base do arquivo
  function exportar(blocos, nome) {
    if (!blocos.length) { PP.aviso('Nada para exportar.'); return; }
    PP.escolher('Exportar ' + blocos.length + (blocos.length === 1 ? ' item' : ' itens') + ' como', [['pdf', 'PDF'], ['txt', 'Texto (.txt)']], 'pdf', function (f) {
      var base = arquivoSeguro(nome) + '-' + PP.hoje();
      try {
        if (f === 'txt') PP.baixar(base + '.txt', montarTxt(blocos), 'text/plain');
        else PP.arq.baixarBlob(base + '.pdf', new Blob([L.pdfTexto(montarPdf(blocos))], { type: 'application/pdf' }));
        PP.aviso('Arquivo salvo na pasta de downloads');
      } catch (e) { PP.aviso('Erro ao exportar: ' + e.message); }
    });
  }
  PP.exportar = {
    notas: function (lista, nome) { exportar(lista.map(blocoNota), nome || 'notas'); },
    receitas: function (lista, nome) { exportar(lista.map(blocoReceita), nome || 'receitas'); },
    _txt: function (b) { return montarTxt(b); }, _blocoNota: blocoNota, _blocoReceita: blocoReceita
  };
})();
