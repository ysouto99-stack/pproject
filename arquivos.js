/* Arquivos: pastas (Psicologia > materias...), links do Drive e arquivos pequenos guardados no aparelho */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, uid = PP.uid;
  var LIMITE_AVISO = 25 * 1048576;

  // ---------- dados (pastas e itens ficam no armazenamento normal; o conteudo dos arquivos no IndexedDB) ----------
  function dados() { var d = store.get('arq', null); if (!d || !Array.isArray(d.pastas) || !Array.isArray(d.itens)) d = L.arqPadrao(); return d; }
  function salvar(d) { return store.set('arq', d); }
  var idb = null;
  function abrirDB() {
    return new Promise(function (ok, erro) {
      if (idb) return ok(idb);
      if (!window.indexedDB) return erro(new Error('Este navegador não guarda arquivos.'));
      var rq = indexedDB.open('pp-arquivos', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('blobs'); };
      rq.onsuccess = function () { idb = rq.result; ok(idb); };
      rq.onerror = function () { erro(rq.error || new Error('Não consegui abrir o armazenamento de arquivos.')); };
    });
  }
  function tx(modo, fn) {
    return abrirDB().then(function (db) {
      return new Promise(function (ok, erro) {
        var t = db.transaction('blobs', modo), r = fn(t.objectStore('blobs'));
        t.oncomplete = function () { ok(r && r.result !== undefined ? r.result : undefined); };
        t.onerror = t.onabort = function () { erro(t.error || new Error('Falha ao gravar o arquivo.')); };
      });
    });
  }
  function blobPut(id, b) { return tx('readwrite', function (s) { return s.put(b, id); }); }
  function blobGet(id) { return tx('readonly', function (s) { return s.get(id); }); }
  function blobDel(id) { return tx('readwrite', function (s) { return s.delete(id); }); }

  // ---------- utilidades de tela ----------
  var bonita = function (iso) { return iso ? iso.slice(0, 10).split('-').reverse().join('/') : ''; };
  function iconeItem(it) { return it.tipo === 'link' ? 'link' : /^image\//.test(it.mime || '') ? 'imagem' : 'doc'; }
  function baixarBlob(nome, blob) {
    var url = URL.createObjectURL(blob), a = h('a', { href: url, download: nome }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }
  function compartilhar(it, blob) {
    var f; try { f = new File([blob], it.nome, { type: it.mime || blob.type || 'application/octet-stream' }); } catch (e) { baixarBlob(it.nome, blob); return; }
    if (navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) {
      navigator.share({ files: [f], title: it.nome }).catch(function (e) { if (e && e.name !== 'AbortError') baixarBlob(it.nome, blob); });
    } else { baixarBlob(it.nome, blob); PP.aviso('Baixado. Abra pela pasta de downloads.'); }
  }
  function abrirLink(url) { var w = null; try { w = window.open(url, '_blank', 'noopener'); } catch (e) {} if (!w) { try { location.href = url; } catch (e) { PP.aviso('Não consegui abrir o link.'); } } }
  function atualizar() { PP.recarregar(); }

  function abrirItem(it) {
    if (it.tipo === 'link') { abrirLink(it.url); return; }
    blobGet(it.id).then(function (b) {
      if (!b) { PP.aviso('Este arquivo não está neste aparelho. Restaure o backup de arquivos.'); return; }
      var mime = it.mime || b.type || '';
      if (/^image\//.test(mime)) {
        var url = URL.createObjectURL(b), m = PP.modal([h('b', {}, it.nome), h('div', { class: 'centro', style: 'margin:12px 0' }, h('img', { src: url, alt: it.nome, style: 'max-width:100%;max-height:60vh;border-radius:8px' })),
          h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { URL.revokeObjectURL(url); m.fechar(); } }, 'Fechar'), h('button', { class: 'b pri', onclick: function () { compartilhar(it, b); } }, 'Abrir com…'))]);
      } else if (/^text\//.test(mime) || /\.(txt|md|csv|json|log)$/i.test(it.nome)) {
        var r = new FileReader(); r.onload = function () {
          var txt = String(r.result), corto = txt.length > 200000; if (corto) txt = txt.slice(0, 200000);
          var m2 = PP.modal([h('b', {}, it.nome), h('div', { class: 'cifra', style: 'white-space:pre-wrap;margin:12px 0;max-height:60vh;overflow:auto' }, txt), corto ? h('div', { class: 'mut peq' }, 'Mostrando só o começo do arquivo.') : null,
            h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m2.fechar(); } }, 'Fechar'), h('button', { class: 'b pri', onclick: function () { compartilhar(it, b); } }, 'Abrir com…'))]);
        }; r.readAsText(b);
      } else compartilhar(it, b);
    }).catch(function (e) { PP.aviso('Erro: ' + e.message); });
  }

  // ---------- acoes ----------
  function novaPasta(paiId) {
    var d = dados(), mat = paiId === 'psicologia';
    PP.pedir(mat ? 'Nome da matéria' : 'Nome da pasta', '', function (nome) {
      if (!nome) return; var dd = dados();
      nome = L.arqNomeUnico(dd.pastas.filter(function (p) { return p.pai === paiId; }).map(function (p) { return p.nome; }), nome.slice(0, 60));
      dd.pastas.push({ id: uid(), nome: nome, pai: paiId || null }); salvar(dd); PP.aviso((mat ? 'Matéria' : 'Pasta') + ' criada'); atualizar();
    });
  }
  function novoLink(pastaId) {
    var nome = h('input', { placeholder: 'Nome (ex.: Slides da aula 3)' }), url = h('input', { placeholder: 'https://drive.google.com/…', inputmode: 'url', autocapitalize: 'off' });
    var m = PP.modal([h('h2', { class: 'sec' }, 'Link do Drive (ou qualquer site)'), h('label', { class: 'l', style: 'margin-top:0' }, 'Nome'), nome, h('label', { class: 'l' }, 'Link'), url,
      h('button', { class: 'b', style: 'margin-top:8px;width:100%', onclick: function () { if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { url.value = (t || '').trim(); }, function () { PP.aviso('Sem permissão para colar. Cole no campo.'); }); else PP.aviso('Cole no campo.'); } }, 'Colar do que copiei'),
      h('div', { class: 'lin', style: 'margin-top:12px' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'), h('button', { class: 'b pri', onclick: function () {
        var u = url.value.trim(); if (!L.ehLinkWeb(u)) { PP.aviso('O link precisa começar com http:// ou https://'); return; }
        var n = nome.value.trim(); if (!n) { try { n = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { n = 'Link'; } }
        var d = dados(); n = L.arqNomeUnico(d.itens.filter(function (i) { return i.pasta === pastaId; }).map(function (i) { return i.nome; }), n.slice(0, 80));
        d.itens.push({ id: uid(), pasta: pastaId, tipo: 'link', nome: n, url: u, criado: new Date().toISOString() }); salvar(d); m.fechar(); PP.aviso('Link salvo'); atualizar();
      } }, 'Salvar'))]);
    setTimeout(function () { nome.focus(); }, 60);
  }
  function lerFiles(cb) {
    var inp = h('input', { type: 'file', multiple: true, style: 'display:none' });
    inp.addEventListener('change', function () { var fs = Array.prototype.slice.call(inp.files); inp.remove(); if (fs.length) cb(fs); });
    document.body.appendChild(inp); inp.click(); setTimeout(function () { inp.remove(); }, 120000);
  }
  function guardarArquivos(pastaId, fs) {
    var grandes = fs.filter(function (f) { return f.size > LIMITE_AVISO; });
    function ir() {
      var feitos = 0, falhas = 0;
      (function prox(i) {
        if (i >= fs.length) { PP.aviso(feitos + ' arquivo(s) guardado(s)' + (falhas ? ' · ' + falhas + ' falhou' : '')); atualizar(); return; }
        var f = fs[i], id = uid();
        blobPut(id, f).then(function () {
          var d = dados(), nome = L.arqNomeUnico(d.itens.filter(function (x) { return x.pasta === pastaId; }).map(function (x) { return x.nome; }), f.name);
          d.itens.push({ id: id, pasta: pastaId, tipo: 'arquivo', nome: nome, mime: f.type || '', tam: f.size, criado: new Date().toISOString() });
          if (!salvar(d)) { falhas++; blobDel(id); } else feitos++;
        }, function () { falhas++; }).then(function () { prox(i + 1); });
      })(0);
    }
    if (grandes.length) PP.confirmar(grandes.length + ' arquivo(s) passam de 25 MB (ex.: ' + grandes[0].name + '). Arquivo grande ocupa muito espaço do app. Costuma ser melhor guardar no Drive e salvar só o link. Guardar mesmo assim?', ir, 'Guardar mesmo assim');
    else ir();
  }
  function menuMais(pasta) {
    var m = PP.modal([h('h2', { class: 'sec' }, 'Adicionar em ' + pasta.nome), h('div', { class: 'col' },
      h('button', { class: 'b', onclick: function () { m.fechar(); novaPasta(pasta.id); } }, '📁 ' + (pasta.id === 'psicologia' ? 'Nova matéria' : 'Nova pasta')),
      h('button', { class: 'b', onclick: function () { m.fechar(); lerFiles(function (fs) { guardarArquivos(pasta.id, fs); }); } }, '📄 Arquivo do celular'),
      h('button', { class: 'b', onclick: function () { m.fechar(); novoLink(pasta.id); } }, '🔗 Link do Drive'),
      h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'))]);
  }
  function escolherDestino(titulo, ehValido, ok, comRaiz) {
    var d = dados(), col = h('div', { class: 'col' }), m;
    function nivel(pai, rec) {
      d.pastas.filter(function (p) { return p.pai === pai; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }).forEach(function (p) {
        if (ehValido(p.id)) col.appendChild(h('button', { class: 'b', style: 'text-align:left;padding-left:' + (14 + rec * 18) + 'px', onclick: function () { m.fechar(); ok(p.id); } }, '📁 ' + p.nome));
        nivel(p.id, rec + 1);
      });
    }
    if (comRaiz) col.appendChild(h('button', { class: 'b', style: 'text-align:left', onclick: function () { m.fechar(); ok(null); } }, '🗂 Início (fora de qualquer pasta)'));
    nivel(null, 0);
    col.appendChild(h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'));
    m = PP.modal([h('h2', { class: 'sec' }, titulo), col]);
  }
  function menuItem(it) {
    var m = PP.modal([h('b', {}, it.nome), h('div', { class: 'mut peq', style: 'margin-bottom:10px' }, it.tipo === 'link' ? it.url : L.tamanhoBonito(it.tam) + ' · ' + bonita(it.criado)), h('div', { class: 'col' },
      h('button', { class: 'b pri', onclick: function () { m.fechar(); abrirItem(it); } }, 'Abrir'),
      it.tipo === 'arquivo' ? h('button', { class: 'b', onclick: function () { m.fechar(); blobGet(it.id).then(function (b) { if (b) compartilhar(it, b); else PP.aviso('Arquivo não está neste aparelho.'); }); } }, 'Abrir com outro app / compartilhar') : h('button', { class: 'b', onclick: function () { m.fechar(); if (navigator.clipboard) navigator.clipboard.writeText(it.url).then(function () { PP.aviso('Link copiado'); }, function () {}); } }, 'Copiar link'),
      it.tipo === 'arquivo' ? h('button', { class: 'b', onclick: function () { m.fechar(); blobGet(it.id).then(function (b) { if (b) baixarBlob(it.nome, b); else PP.aviso('Arquivo não está neste aparelho.'); }); } }, 'Baixar') : null,
      h('button', { class: 'b', onclick: function () { m.fechar(); PP.pedir('Novo nome', it.nome, function (n) { if (!n) return; var d = dados(), x = d.itens.filter(function (i) { return i.id === it.id; })[0]; if (x) { x.nome = n.slice(0, 80); salvar(d); atualizar(); } }); } }, 'Renomear'),
      h('button', { class: 'b', onclick: function () { m.fechar(); escolherDestino('Mover para…', function () { return true; }, function (dest) { var d = dados(), x = d.itens.filter(function (i) { return i.id === it.id; })[0]; if (x && dest) { x.pasta = dest; salvar(d); PP.aviso('Movido'); atualizar(); } }); } }, 'Mover para outra pasta'),
      h('button', { class: 'b perigo', onclick: function () { m.fechar(); PP.confirmar('Apagar "' + it.nome + '"?' + (it.tipo === 'arquivo' ? ' O arquivo será removido deste aparelho.' : ''), function () { var d = dados(); d.itens = d.itens.filter(function (i) { return i.id !== it.id; }); salvar(d); if (it.tipo === 'arquivo') blobDel(it.id); atualizar(); }, 'Apagar'); } }, 'Apagar'),
      h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Fechar'))]);
  }
  function menuPasta(p) {
    var m = PP.modal([h('b', {}, p.nome), h('div', { class: 'col', style: 'margin-top:10px' },
      h('button', { class: 'b', onclick: function () { m.fechar(); PP.pedir('Novo nome da pasta', p.nome, function (n) { if (!n) return; var d = dados(), x = L.arqPasta(d, p.id); if (x) { x.nome = n.slice(0, 60); salvar(d); atualizar(); } }); } }, 'Renomear'),
      h('button', { class: 'b', onclick: function () { m.fechar(); escolherDestino('Mover "' + p.nome + '" para…', function (id) { return L.arqPodeMover(dados(), p.id, id); }, function (dest) { var d = dados(), x = L.arqPasta(d, p.id); if (x) { x.pai = dest; salvar(d); PP.aviso('Movida'); atualizar(); } }, true); } }, 'Mover'),
      h('button', { class: 'b perigo', onclick: function () {
        m.fechar(); var d = dados(), ids = L.arqDescendentes(d, p.id), its = d.itens.filter(function (i) { return ids.indexOf(i.pasta) >= 0; });
        PP.confirmar('Apagar a pasta "' + p.nome + '" com ' + (ids.length - 1) + ' subpasta(s) e ' + its.length + ' item(ns)? Os arquivos guardados no aparelho serão removidos. Não dá para desfazer.', function () {
          var dd = dados(); dd.pastas = dd.pastas.filter(function (x) { return ids.indexOf(x.id) < 0; }); dd.itens = dd.itens.filter(function (i) { return ids.indexOf(i.pasta) < 0; }); salvar(dd);
          its.forEach(function (i) { if (i.tipo === 'arquivo') blobDel(i.id); });
          if (location.hash.indexOf('#/arq/') === 0 && ids.indexOf(PP.arg) >= 0) { if (p.pai) location.hash = '#/arq/' + p.pai; else PP.irAba('arquivos'); } else atualizar();   // se apagou a pasta em que estava, sobe um nivel
        }, 'Apagar');
      } }, 'Apagar pasta'),
      h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Fechar'))]);
  }

  // ---------- linhas ----------
  function linhaItem(it, caminho) {
    var sub = it.tipo === 'link' ? 'link · ' + (function () { try { return new URL(it.url).hostname.replace(/^www\./, ''); } catch (e) { return it.url; } })() : L.tamanhoBonito(it.tam) + ' · ' + bonita(it.criado);
    return h('div', { class: 'item', role: 'button', tabindex: 0, onclick: function () { abrirItem(it); } }, PPT.icone(iconeItem(it), 22),
      h('div', { class: 'tx' }, h('b', {}, it.nome), h('div', { class: 'sub' }, (caminho ? caminho + ' · ' : '') + sub)),
      h('button', { class: 'b peq fixo', 'aria-label': 'Mais opções', onclick: function (e) { e.stopPropagation(); menuItem(it); } }, PPT.icone('mais3', 18)));
  }
  function contar(d, id) { var ids = L.arqDescendentes(d, id); return { pastas: ids.length - 1, itens: d.itens.filter(function (i) { return ids.indexOf(i.pasta) >= 0; }).length }; }
  function linhaPasta(p, caminho) {
    var d = dados(), c = contar(d, p.id), sub = c.itens + ' item(ns)' + (c.pastas ? ' · ' + c.pastas + ' subpasta(s)' : '');
    return h('div', { class: 'item', role: 'button', tabindex: 0, onclick: function () { location.hash = '#/arq/' + p.id; } }, PPT.icone('arquivos', 22),
      h('div', { class: 'tx' }, h('b', {}, p.nome), h('div', { class: 'sub' }, (caminho ? caminho + ' · ' : '') + sub)),
      h('button', { class: 'b peq fixo', 'aria-label': 'Mais opções', onclick: function (e) { e.stopPropagation(); menuPasta(p); } }, PPT.icone('mais3', 18)));
  }
  function resultadosBusca(q, raiz) {
    var r = L.arqBuscar(dados(), q, raiz), box = h('div');
    if (!r.pastas.length && !r.itens.length) box.appendChild(h('div', { class: 'vazio' }, 'Nada com "' + q + '".'));
    r.pastas.forEach(function (x) { box.appendChild(linhaPasta(x.pasta, x.caminho)); });
    r.itens.slice(0, 60).forEach(function (x) { box.appendChild(linhaItem(x.item, x.caminho)); });
    return box;
  }

  // ---------- aba Arquivos ----------
  PP.abaArquivos = function (tela) {
    var d = dados(), res = h('div'), corpo = h('div'), busca = h('input', { type: 'search', placeholder: 'Buscar pasta ou arquivo pelo nome…', enterkeyhint: 'search' });
    busca.addEventListener('input', function () { var q = busca.value; corpo.hidden = !!q.trim(); res.replaceWith(res = q.trim() ? resultadosBusca(q) : h('div')); });
    tela.appendChild(h('div', { class: 'busca' }, PPT.icone('busca', 20), busca)); tela.appendChild(res); tela.appendChild(corpo);
    corpo.appendChild(h('h2', { class: 'sec' }, 'Pastas'));
    var g = h('div', { class: 'grade' });
    d.pastas.filter(function (p) { return !p.pai; }).forEach(function (p) {
      var c = contar(d, p.id);
      g.appendChild(h('div', { class: 'cartao', role: 'button', tabindex: 0, onclick: function () { location.hash = '#/arq/' + p.id; } }, PPT.icone('arquivos', 30), p.nome, h('small', {}, p.id === 'psicologia' ? c.pastas + ' matéria(s) · ' + c.itens + ' item(ns)' : c.itens + ' item(ns)')));
    });
    g.appendChild(h('div', { class: 'cartao novo', role: 'button', tabindex: 0, onclick: function () { novaPasta(null); } }, PPT.icone('sinal', 30), 'Nova pasta', h('small', {}, '')));
    corpo.appendChild(g);
    var rec = d.itens.slice().sort(function (a, b) { return (a.criado || '') < (b.criado || '') ? 1 : -1; }).slice(0, 5);
    if (rec.length) { corpo.appendChild(h('h2', { class: 'sec', style: 'margin-top:18px' }, 'Recentes')); rec.forEach(function (it) { corpo.appendChild(linhaItem(it, L.arqCaminho(d, it.pasta).join(' › '))); }); }
    var locais = d.itens.filter(function (i) { return i.tipo === 'arquivo'; }), tot = locais.reduce(function (a, i) { return a + (i.tam || 0); }, 0);
    corpo.appendChild(h('p', { class: 'mut peq centro', style: 'margin-top:18px' }, locais.length ? 'No aparelho: ' + locais.length + ' arquivo(s), ' + L.tamanhoBonito(tot) + '. Faça o backup dos arquivos em Mais → Backup.' : 'Dica: guarde os arquivos grandes no Drive e salve aqui só o link. Só o que você quiser ler offline precisa ficar no aparelho.'));
  };

  // ---------- tela de uma pasta (#/arq/<id>) ----------
  PP.tela('arq', {
    grupo: null, icone: 'arquivos', titulo: 'Arquivos',
    abrir: function (el, acoes) {
      var d = dados(), id = PP.arg || 'psicologia', pasta = L.arqPasta(d, id);
      if (!pasta) { el.appendChild(h('div', { class: 'vazio' }, 'Essa pasta não existe mais.')); return; }
      document.getElementById('vista-titulo').textContent = pasta.nome;
      acoes.appendChild(h('button', { class: 'b pri peq', 'aria-label': 'Adicionar', onclick: function () { menuMais(pasta); } }, PPT.icone('sinal', 18)));
      acoes.appendChild(h('button', { class: 'b peq', 'aria-label': 'Opções da pasta', onclick: function () { menuPasta(pasta); } }, PPT.icone('mais3', 18)));
      // caminho clicavel
      var cam = h('div', { class: 'mut peq', style: 'margin-bottom:10px;line-height:2' }), trilha = [], x = pasta;
      while (x) { trilha.unshift(x); x = x.pai ? L.arqPasta(d, x.pai) : null; }
      cam.appendChild(h('a', { href: '#', class: 'trilha', onclick: function (e) { e.preventDefault(); PP.irAba('arquivos'); } }, 'Arquivos'));
      trilha.forEach(function (p, i) { cam.appendChild(document.createTextNode(' › ')); cam.appendChild(i === trilha.length - 1 ? h('b', {}, p.nome) : h('a', { href: '#/arq/' + p.id, class: 'trilha' }, p.nome)); });
      el.appendChild(cam);
      var res = h('div'), corpo = h('div'), busca = h('input', { type: 'search', placeholder: 'Buscar em ' + pasta.nome + '…', enterkeyhint: 'search' });
      busca.addEventListener('input', function () { var q = busca.value; corpo.hidden = !!q.trim(); res.replaceWith(res = q.trim() ? resultadosBusca(q, pasta.id) : h('div')); });
      el.appendChild(h('div', { class: 'busca' }, PPT.icone('busca', 20), busca)); el.appendChild(res); el.appendChild(corpo);
      var subs = d.pastas.filter(function (p) { return p.pai === id; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }),
        its = d.itens.filter(function (i) { return i.pasta === id; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
      if (subs.length) { corpo.appendChild(h('h2', { class: 'sec' }, id === 'psicologia' ? 'Matérias' : 'Pastas')); subs.forEach(function (p) { corpo.appendChild(linhaPasta(p)); }); }
      if (its.length) { corpo.appendChild(h('h2', { class: 'sec', style: subs.length ? 'margin-top:14px' : '' }, 'Arquivos e links')); its.forEach(function (i) { corpo.appendChild(linhaItem(i)); }); }
      if (!subs.length && !its.length) {
        corpo.appendChild(h('div', { class: 'vazio' }, id === 'psicologia' ? 'Nenhuma matéria ainda. Toque no + para criar a primeira.' : 'Pasta vazia. Toque no + para adicionar.'));
        corpo.appendChild(h('button', { class: 'b pri', style: 'width:100%', onclick: function () { menuMais(pasta); } }, '＋ Adicionar'));
      }
    }
  });

  PP.arq = { dados: dados, salvar: salvar, blobPut: blobPut, blobGet: blobGet, blobDel: blobDel, abrirItem: abrirItem, baixarBlob: baixarBlob, iconeItem: iconeItem };
})();
