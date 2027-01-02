/* Mais: backup, instalar, sobre */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L;
  var adiado = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); adiado = e; });


  // ================= APARENCIA =================
  PP.tela('aparencia', {
    grupo: 'mais', icone: 'aparencia', titulo: 'Aparência', resumo: function () { var c = PPT.ler(); return (L.TEMAS[c.preset] ? L.TEMAS[c.preset].nome : 'Personalizado'); },
    abrir: function (el) {
      var cfg = PPT.ler(), lista = h('div'), cores = h('div'), aviso = h('div', { class: 'peq', style: 'margin-top:6px;min-height:1.2em;color:var(--ruim)' });
      function salvar() { store.set('tema', cfg); PPT.aplicar(cfg); avisoContraste(); }
      function avisoContraste() { var c = L.contraste(cfg.acento, cfg.fundo); aviso.textContent = c < 3 ? 'Atenção: a cor de destaque quase some no fundo escolhido (contraste ' + c.toFixed(1) + '). Escolha uma mais clara ou mais escura.' : ''; }
      function personalizar() { cfg.preset = 'custom'; salvar(); desenhar(); }
      var nomeCaixa = { auto: 'automática', sim: 'maiúsculas', nao: 'normal' }, nomeEstilo = { '': 'normal', minimal: 'minimal (launcher)', linux: 'terminal linux', cmd: 'prompt de comando' };
      function tamanhoNome() { var e = +cfg.escala || 100; return e <= 92 ? 'pequeno' : e >= 110 ? 'grande' : 'padrão'; }
      function fonteNome(k) { return k ? (PPT.FONTES[k] ? PPT.FONTES[k].nome : k) : 'igual ao texto'; }
      var fontesTexto = Object.keys(PPT.FONTES).filter(function (k) { return !PPT.FONTES[k].soTitulo; }).map(function (k) { return [k, PPT.FONTES[k].nome]; }),
        fontesTit = [['', 'Igual ao texto']].concat(Object.keys(PPT.FONTES).map(function (k) { return [k, PPT.FONTES[k].nome]; }));
      function dlgTamanho() {
        var fix = h('div', { class: 'dlg-tam' }), neg = h('button', { class: 'dlg-op' + (cfg.neg ? ' on' : '') }, h('i'), 'negrito');
        function pint() {
          fix.textContent = '';
          [['pequeno', 90], ['padrão', 100], ['grande', 115]].forEach(function (o) { fix.appendChild(h('button', { class: 'b' + (tamanhoNome() === o[0] ? ' pri' : ''), onclick: function () { cfg.escala = o[1]; salvar(); pint(); } }, o[0])); });
          neg.className = 'dlg-op' + (cfg.neg ? ' on' : '');
        }
        neg.onclick = function () { cfg.neg = !cfg.neg; salvar(); pint(); };
        var m = PP.modal([h('div', { class: 'mut' }, 'tamanho do texto'), fix, neg, h('div', { class: 'lin', style: 'margin-top:10px' }, h('button', { class: 'b', onclick: function () { m.fechar(); desenhar(); } }, 'fechar'))]);
        pint();
      }
      function desenhar() {
        lista.textContent = '';
        lista.appendChild(PP.linhaConfig('tema', L.TEMAS[cfg.preset] ? L.TEMAS[cfg.preset].nome : 'personalizado', function () {
          PP.escolher('tema', Object.keys(L.TEMAS).map(function (k) { return [k, L.TEMAS[k].nome]; }), cfg.preset, function (k) { cfg = PPT.dePreset(k, cfg); salvar(); desenhar(); });
        }));
        lista.appendChild(PP.linhaConfig('fonte do texto', fonteNome(cfg.fonte), function () { PP.escolher('fonte do texto', fontesTexto, cfg.fonte, function (k) { cfg.fonte = k; personalizar(); }); }));
        lista.appendChild(PP.linhaConfig('fonte dos títulos', fonteNome(cfg.fonteTit), function () { PP.escolher('fonte dos títulos', fontesTit, cfg.fonteTit || '', function (k) { cfg.fonteTit = k; personalizar(); }); }));
        lista.appendChild(PP.linhaConfig('tamanho e negrito', tamanhoNome() + (cfg.neg ? ' · negrito' : ''), dlgTamanho));
        lista.appendChild(PP.linhaConfig('letras dos títulos', nomeCaixa[cfg.caixa], function () { PP.escolher('letras dos títulos', [['auto', 'Automática (depende da fonte)'], ['sim', 'Maiúsculas'], ['nao', 'Normal']], cfg.caixa, function (k) { cfg.caixa = k; personalizar(); }); }));
        lista.appendChild(PP.linhaConfig('estilo', nomeEstilo[cfg.estilo] || 'normal', function () {
          PP.escolher('estilo', [['', 'Normal (cartões)'], ['minimal', 'Minimal (launcher)'], ['linux', 'Terminal Linux (yan@pproject:~$)'], ['cmd', 'Prompt de comando (C:\\>)']], cfg.estilo, function (k) { cfg.estilo = k; personalizar(); });
        }));
        lista.appendChild(PP.linhaConfig('efeitos visuais', 'abrir →', function () { location.hash = '#/efeitos'; }));
      }
      var acento = h('input', { type: 'color', value: cfg.acento }), fundo = h('input', { type: 'color', value: cfg.fundo }), raio = h('input', { type: 'range', min: 0, max: 24, value: cfg.raio }), amostras = h('div', { class: 'amostras' });
      acento.oninput = function () { cfg.acento = acento.value; cfg.preset = 'custom'; salvar(); }; fundo.oninput = function () { cfg.fundo = fundo.value; cfg.preset = 'custom'; salvar(); };
      acento.onchange = fundo.onchange = function () { desenhar(); };
      raio.oninput = function () { cfg.raio = +raio.value; cfg.preset = 'custom'; salvar(); };
      ['#ffffff', '#ff7a00', '#00ff66', '#e11d2e', '#22e5ff', '#ff2bd6', '#ffd400', '#a855f7'].forEach(function (c) {
        amostras.appendChild(h('button', { class: 'amostra', style: 'background:' + c, 'aria-label': 'Cor ' + c, onclick: function () { cfg.acento = c; acento.value = c; personalizar(); } }));
      });
      el.appendChild(lista);
      el.appendChild(h('h2', { class: 'sec' }, 'cores e cantos'));
      el.appendChild(h('div', { class: 'painel' }, h('label', { class: 'l', style: 'margin-top:0' }, 'Cor de destaque'), acento, amostras, h('label', { class: 'l' }, 'Cor de fundo'), fundo, aviso, h('label', { class: 'l' }, 'Cantos (reto ← → arredondado)'), raio));
      el.appendChild(h('button', { class: 'b', style: 'width:100%', onclick: function () { cfg = PPT.padrao(); salvar(); acento.value = cfg.acento; fundo.value = cfg.fundo; raio.value = cfg.raio; desenhar(); } }, 'Voltar ao padrão (Minimal)'));
      desenhar(); avisoContraste();
    }
  });

  // ================= EFEITOS =================
  PP.tela('efeitos', {
    grupo: 'mais', icone: 'efeitos', titulo: 'Efeitos visuais',
    resumo: function () { var c = PPT.ler(), n = PPFX.INFO.filter(function (x) { return c.fx[x.k].on; }).length; return n ? n + ' ligado(s)' : 'todos desligados'; },
    abrir: function (el) {
      var cfg = PPT.ler();
      function salvar() { store.set('tema', cfg); PPT.aplicar(cfg); }
      var lista = h('div');
      el.appendChild(h('div', { class: 'painel' }, h('div', { class: 'mut peq' }, 'Cada efeito liga e desliga sozinho e tem a sua intensidade. Efeitos de movimento gastam bateria; o mais pesado é a chuva de caracteres.'),
        h('button', { class: 'b', style: 'width:100%;margin-top:10px', onclick: function () { PPFX.INFO.forEach(function (x) { cfg.fx[x.k].on = false; }); salvar(); desenhar(); PP.aviso('Todos desligados'); } }, 'Desligar todos os efeitos')));
      if (PPFX.movimentoReduzido()) {
        var forcar = h('input', { type: 'checkbox', checked: !!cfg.forcarMovimento, onchange: function () { cfg.forcarMovimento = forcar.checked; salvar(); } });
        el.appendChild(h('div', { class: 'painel' }, h('b', {}, 'Animações reduzidas no celular'), h('div', { class: 'mut peq' }, 'O seu Android está com "remover animações" ligado, então os efeitos de movimento ficam parados.'),
          h('label', { class: 'lin', style: 'margin-top:10px' }, forcar, h('span', {}, 'Animar mesmo assim dentro do P Project'))));
      }
      el.appendChild(lista);
      function desenhar() {
        lista.textContent = '';
        PPFX.INFO.forEach(function (x) {
          var s = cfg.fx[x.k], on = h('input', { type: 'checkbox', checked: s.on }), v = x.semValor ? null : h('input', { type: 'range', min: 0, max: 100, value: s.v, disabled: !s.on });
          on.onchange = function () { s.on = on.checked; if (v) v.disabled = !s.on; salvar(); };
          if (v) v.oninput = function () { s.v = +v.value; salvar(); };
          lista.appendChild(h('div', { class: 'painel' }, h('label', { class: 'lin' }, on, h('div', {}, h('b', {}, x.nome), h('div', { class: 'mut peq' }, x.desc + ' (' + x.custo + ')'))), v ? h('div', { style: 'margin-top:8px' }, v) : null));
        });
      }
      desenhar();
    }
  });

  PP.tela('backup', {
    grupo: 'mais', icone: 'backup', titulo: 'Backup dos dados',
    resumo: function () { var u = store.get('backup-ultimo', ''); return u ? 'último: ' + u.split('-').reverse().join('/') : 'faça um agora'; },
    abrir: function (el) {
      el.appendChild(h('div', { class: 'painel' }, h('p', { style: 'margin-top:0' }, 'Seus dados ficam só neste aparelho, dentro do navegador. Se você limpar os dados do navegador ou trocar de celular, eles somem. Guarde um backup de vez em quando.')));
      var senha = h('input', { type: 'password', placeholder: 'Senha para proteger o arquivo (opcional)', autocomplete: 'new-password' });
      async function chave(sal, s) {
        var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(s), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }
      var b64 = function (u) { var s = ''; u.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s); }, ub64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
      async function pacote() {
        var dados = JSON.stringify({ app: 'P Project', versao: 1, quando: new Date().toISOString(), dados: store.todas() });
        if (!senha.value) return dados;
        var sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), k = await chave(sal, senha.value);
        var cif = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(dados)));
        return JSON.stringify({ app: 'P Project', cifrado: true, sal: b64(sal), iv: b64(iv), dados: b64(cif) });
      }
      async function ler(txt) {
        var o = JSON.parse(txt); if (o.app !== 'P Project') throw new Error('Esse arquivo não é um backup do P Project.');
        if (o.cifrado) {
          if (!senha.value) throw new Error('Este backup tem senha. Digite a senha no campo acima e escolha o arquivo de novo.');
          try { var k = await chave(ub64(o.sal), senha.value), pl = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(o.iv) }, k, ub64(o.dados)); o = JSON.parse(new TextDecoder().decode(pl)); }
          catch (e) { throw new Error('Senha errada ou arquivo danificado.'); }
        }
        return o;
      }
      el.appendChild(senha);
      // ---- backup completo: textos + fotos + audios num zip so ----
      function idsMidia2() {
        var ids = []; store.get('receitas', []).forEach(function (r) { if (r.foto) ids.push({ id: 'rec-' + r.id, ext: 'jpg' }); });
        store.get('notas', []).forEach(function (n) { (n.audios || []).forEach(function (a) { ids.push({ id: a, ext: 'audio' }); }); });
        return ids;
      }
      async function coletarMidia() {
        var lista = idsMidia2(), arqs = [], man = [];
        for (var i = 0; i < lista.length; i++) {
          var b = await PP.arq.blobGet(lista[i].id); if (!b) continue;
          var ext = lista[i].ext === 'audio' ? ((b.type || '').indexOf('mp4') >= 0 ? 'm4a' : (b.type || '').indexOf('ogg') >= 0 ? 'ogg' : 'webm') : 'jpg', nome = 'midia/' + lista[i].id + '.' + ext;
          arqs.push({ nome: nome, dados: new Uint8Array(await b.arrayBuffer()) }); man.push({ id: lista[i].id, zip: nome, mime: b.type || '' });
        }
        return { arqs: arqs, man: man };
      }
      var lembrar = h('div');
      function pintaLembrar() {
        lembrar.textContent = ''; var d = store.get('backup-lembrar', 14);
        lembrar.appendChild(PP.linhaConfig('Lembrar de fazer backup', d ? 'a cada ' + d + ' dias' : 'nunca', function () {
          PP.escolher('Lembrar de fazer backup', [[7, 'a cada 7 dias'], [14, 'a cada 14 dias'], [30, 'a cada 30 dias'], [0, 'nunca']], d, function (v) { store.set('backup-lembrar', +v); pintaLembrar(); });
        }));
      }
      pintaLembrar();
      el.appendChild(h('div', { class: 'painel', style: 'margin-top:12px' }, h('h2', { class: 'sec', style: 'margin-top:0' }, 'Backup completo (recomendado)'),
        h('div', { class: 'mut peq' }, 'Um zip só, com todos os textos, fotos de receitas e áudios de notas. Só não inclui o conteúdo dos arquivos guardados (veja mais abaixo). A senha acima protege os textos; fotos e áudios ficam sem senha.'),
        h('div', { class: 'col', style: 'margin-top:10px' },
          h('button', { class: 'b pri', onclick: async function () {
            try {
              var m = await coletarMidia(), dados = await pacote(), arqs = [{ nome: 'pp-backup.json', dados: new TextEncoder().encode(dados) }];
              if (m.arqs.length) { arqs.push({ nome: 'pp-midia.json', dados: new TextEncoder().encode(JSON.stringify({ app: 'P Project', tipo: 'midia', versao: 1, quando: new Date().toISOString(), itens: m.man })) }); m.arqs.forEach(function (a) { arqs.push(a); }); }
              PP.arq.baixarBlob('P-Project-completo-' + PP.hoje() + '.zip', new Blob(L.zipMontar(arqs), { type: 'application/zip' }));
              store.set('backup-ultimo', PP.hoje()); store.set('backup-adiar', ''); PP.aviso('Backup completo salvo (' + m.arqs.length + ' foto(s)/áudio(s))'); pintaResumo();
            } catch (e) { PP.aviso('Erro: ' + e.message); }
          } }, 'Salvar backup completo (.zip)'),
          h('button', { class: 'b', onclick: function () {
            var inp = h('input', { type: 'file', accept: '.zip,application/zip', style: 'display:none' });
            inp.addEventListener('change', async function () {
              var f = inp.files[0]; inp.remove(); if (!f) return;
              try {
                var ents = L.zipLer(new Uint8Array(await f.arrayBuffer())), pj = ents.filter(function (e) { return e.nome === 'pp-backup.json'; })[0];
                if (!pj) throw new Error('Esse zip não é um backup completo do P Project.');
                var o = await ler(new TextDecoder().decode(pj.dados)), mn = ents.filter(function (e) { return e.nome === 'pp-midia.json'; })[0], man = mn ? (JSON.parse(new TextDecoder().decode(mn.dados)).itens || []) : [];
                PP.confirmar('Restaurar o backup completo de ' + (o.quando || '').slice(0, 10).split('-').reverse().join('/') + ' (' + Object.keys(o.dados).length + ' blocos, ' + man.length + ' foto(s)/áudio(s))? Isso substitui o que há agora neste aparelho.', async function () {
                  store.limpar(); Object.keys(o.dados).forEach(function (k) { store.set(k, o.dados[k]); });
                  for (var i = 0; i < man.length; i++) { var it = man[i], e = ents.filter(function (x) { return x.nome === it.zip; })[0]; if (e) await PP.arq.blobPut(it.id, new Blob([e.dados], { type: it.mime || '' })); }
                  PP.aviso('Backup completo restaurado'); PP.recarregar();
                }, 'Restaurar');
              } catch (e) { PP.aviso(e.message); }
            });
            document.body.appendChild(inp); inp.click(); setTimeout(function () { inp.remove(); }, 120000);
          } }, 'Restaurar backup completo (.zip)')), lembrar));
      function pintaResumo() { var a = document.querySelector('#vista-corpo .resumo-bk'); if (a) a.textContent = 'Último backup: ' + (store.get('backup-ultimo', '') ? store.get('backup-ultimo', '').split('-').reverse().join('/') : 'nunca'); }
      el.appendChild(h('div', { class: 'mut peq resumo-bk', style: 'margin:8px 2px' }, 'Último backup: ' + (store.get('backup-ultimo', '') ? store.get('backup-ultimo', '').split('-').reverse().join('/') : 'nunca')));
      el.appendChild(h('div', { class: 'col', style: 'margin-top:12px' },
        h('button', { class: 'b pri', onclick: async function () {
          try { var p = await pacote(); PP.baixar('P-Project-backup-' + PP.hoje() + '.json', p); store.set('backup-ultimo', PP.hoje()); store.set('backup-adiar', ''); PP.aviso('Backup salvo na pasta de downloads'); } catch (e) { PP.aviso('Erro: ' + e.message); }
        } }, 'Salvar backup (arquivo)'),
        h('button', { class: 'b', onclick: function () {
          PP.lerArquivos('.json,application/json', false, async function (a) {
            try {
              var o = await ler(a[0].texto), n = Object.keys(o.dados).length;
              PP.confirmar('Restaurar o backup de ' + (o.quando || '').slice(0, 10).split('-').reverse().join('/') + ' (' + n + ' blocos de dados)? Isso substitui o que há agora neste aparelho.', function () {
                store.limpar(); Object.keys(o.dados).forEach(function (k) { store.set(k, o.dados[k]); }); PP.aviso('Backup restaurado'); PP.recarregar();
              }, 'Restaurar');
            } catch (e) { PP.aviso(e.message); }
          });
        } }, 'Restaurar de um arquivo'),
        h('button', { class: 'b perigo', onclick: function () { PP.confirmar('Apagar TODOS os dados deste aparelho (tarefas, hábitos, cifras…)? Não dá para desfazer.', function () { store.limpar(); PP.aviso('Dados apagados'); PP.recarregar(); }, 'Apagar tudo'); } }, 'Apagar todos os dados')));
      // ---- arquivos guardados no aparelho (zip) ----
      var info = h('div', { class: 'mut peq' }, 'O backup acima guarda pastas e links, mas não o conteúdo dos arquivos. Para esses, use o zip abaixo. Você pode abrir o zip no computador: ele vem organizado em pastas.');
      var nLocais = PP.arq.dados().itens.filter(function (i) { return i.tipo === 'arquivo'; }).length;
      el.appendChild(h('div', { class: 'painel', style: 'margin-top:16px' }, h('h2', { class: 'sec' }, 'Arquivos guardados no aparelho'), info,
        h('div', { class: 'col', style: 'margin-top:10px' },
          h('button', { class: 'b pri', onclick: async function () {
            try {
              var d = PP.arq.dados(), meta = JSON.parse(JSON.stringify(d)), arqs = [], usados = ['pp-arquivos.json'], falt = 0;
              for (var i = 0; i < meta.itens.length; i++) {
                var it = meta.itens[i]; if (it.tipo !== 'arquivo') continue;
                var b = await PP.arq.blobGet(it.id); if (!b) { it.ausente = true; falt++; continue; }
                var cam = L.arqCaminho(d, it.pasta).map(L.arqNomeSeguro).join('/'), nome = L.arqNomeUnico(usados, (cam ? cam + '/' : '') + L.arqNomeSeguro(it.nome));
                usados.push(nome); it.zip = nome; arqs.push({ nome: nome, dados: new Uint8Array(await b.arrayBuffer()) });
              }
              if (!arqs.length) { PP.aviso('Não há arquivos guardados no aparelho.'); return; }
              arqs.unshift({ nome: 'pp-arquivos.json', dados: new TextEncoder().encode(JSON.stringify({ app: 'P Project', tipo: 'arquivos', versao: 1, quando: new Date().toISOString(), dados: meta })) });
              PP.arq.baixarBlob('P-Project-arquivos-' + PP.hoje() + '.zip', new Blob(L.zipMontar(arqs), { type: 'application/zip' }));
              PP.aviso((arqs.length - 1) + ' arquivo(s) no zip' + (falt ? ' · ' + falt + ' não estavam no aparelho' : ''));
            } catch (e) { PP.aviso('Erro: ' + e.message); }
          } }, 'Salvar arquivos (.zip)' + (nLocais ? ' · ' + nLocais : '')),
          h('button', { class: 'b', onclick: function () {
            var inp = h('input', { type: 'file', accept: '.zip,application/zip', style: 'display:none' });
            inp.addEventListener('change', async function () {
              var f = inp.files[0]; inp.remove(); if (!f) return;
              try {
                var ents = L.zipLer(new Uint8Array(await f.arrayBuffer())), man = ents.filter(function (e) { return e.nome === 'pp-arquivos.json'; })[0];
                if (!man) throw new Error('Esse zip não é um backup de arquivos do P Project.');
                var o = JSON.parse(new TextDecoder().decode(man.dados)); if (o.app !== 'P Project' || !o.dados || !o.dados.pastas) throw new Error('Backup de arquivos inválido.');
                var d = PP.arq.dados(), novos = 0;
                o.dados.pastas.forEach(function (p) { if (!L.arqPasta(d, p.id)) d.pastas.push({ id: p.id, nome: p.nome, pai: p.pai || null }); });
                for (var i = 0; i < o.dados.itens.length; i++) {
                  var it = o.dados.itens[i]; if (d.itens.some(function (x) { return x.id === it.id; })) continue;
                  if (it.tipo === 'arquivo') {
                    var e = ents.filter(function (x) { return x.nome === it.zip; })[0]; if (!e) continue;
                    await PP.arq.blobPut(it.id, new Blob([e.dados], { type: it.mime || '' }));
                  }
                  var c = Object.assign({}, it); delete c.zip; delete c.ausente; d.itens.push(c); novos++;
                }
                PP.arq.salvar(d); PP.aviso(novos + ' item(ns) restaurado(s)'); PP.recarregar();
              } catch (e) { PP.aviso(e.message); }
            });
            document.body.appendChild(inp); inp.click(); setTimeout(function () { inp.remove(); }, 120000);
          } }, 'Restaurar arquivos de um zip'))));

      // ---- fotos e audios (receitas e notas) ----
      function idsMidia() {
        var ids = []; store.get('receitas', []).forEach(function (r) { if (r.foto) ids.push({ id: 'rec-' + r.id, ext: 'jpg' }); });
        store.get('notas', []).forEach(function (n) { (n.audios || []).forEach(function (a) { ids.push({ id: a, ext: 'audio' }); }); });
        return ids;
      }
      var nMid = idsMidia().length;
      el.appendChild(h('div', { class: 'painel', style: 'margin-top:16px' }, h('h2', { class: 'sec' }, 'Fotos de receitas e áudios de notas'),
        h('div', { class: 'mut peq' }, 'O backup em arquivo (.json) guarda os textos, mas não as fotos nem os áudios. Para eles, use este zip. Ao restaurar, use também o .json para recuperar os textos.'),
        h('div', { class: 'col', style: 'margin-top:10px' },
          h('button', { class: 'b pri', onclick: async function () {
            try {
              var lista = idsMidia(), arqs = [], man = [];
              for (var i = 0; i < lista.length; i++) {
                var b = await PP.arq.blobGet(lista[i].id); if (!b) continue;
                var ext = lista[i].ext === 'audio' ? ((b.type || '').indexOf('mp4') >= 0 ? 'm4a' : (b.type || '').indexOf('ogg') >= 0 ? 'ogg' : 'webm') : 'jpg', nome = 'midia/' + lista[i].id + '.' + ext;
                arqs.push({ nome: nome, dados: new Uint8Array(await b.arrayBuffer()) }); man.push({ id: lista[i].id, zip: nome, mime: b.type || '' });
              }
              if (!arqs.length) { PP.aviso('Não há fotos nem áudios guardados.'); return; }
              arqs.unshift({ nome: 'pp-midia.json', dados: new TextEncoder().encode(JSON.stringify({ app: 'P Project', tipo: 'midia', versao: 1, quando: new Date().toISOString(), itens: man })) });
              PP.arq.baixarBlob('P-Project-midia-' + PP.hoje() + '.zip', new Blob(L.zipMontar(arqs), { type: 'application/zip' }));
              PP.aviso((arqs.length - 1) + ' arquivo(s) no zip');
            } catch (e) { PP.aviso('Erro: ' + e.message); }
          } }, 'Salvar fotos e áudios (.zip)' + (nMid ? ' · ' + nMid : '')),
          h('button', { class: 'b', onclick: function () {
            var inp = h('input', { type: 'file', accept: '.zip,application/zip', style: 'display:none' });
            inp.addEventListener('change', async function () {
              var f = inp.files[0]; inp.remove(); if (!f) return;
              try {
                var ents = L.zipLer(new Uint8Array(await f.arrayBuffer())), mn = ents.filter(function (e) { return e.nome === 'pp-midia.json'; })[0];
                if (!mn) throw new Error('Esse zip não é um backup de fotos e áudios do P Project.');
                var o = JSON.parse(new TextDecoder().decode(mn.dados)); if (o.app !== 'P Project' || o.tipo !== 'midia' || !Array.isArray(o.itens)) throw new Error('Backup inválido.');
                var n = 0;
                for (var i = 0; i < o.itens.length; i++) { var it = o.itens[i], e = ents.filter(function (x) { return x.nome === it.zip; })[0]; if (!e) continue; await PP.arq.blobPut(it.id, new Blob([e.dados], { type: it.mime || '' })); n++; }
                PP.aviso(n + ' arquivo(s) restaurado(s)'); PP.recarregar();
              } catch (e) { PP.aviso(e.message); }
            });
            document.body.appendChild(inp); inp.click(); setTimeout(function () { inp.remove(); }, 120000);
          } }, 'Restaurar fotos e áudios de um zip'))));
    }
  });

  PP.tela('instalar', {
    grupo: 'mais', icone: 'instalar', titulo: 'Instalar no celular', resumo: function () { return window.matchMedia && matchMedia('(display-mode: standalone)').matches ? 'instalado ✓' : ''; },
    abrir: function (el) {
      el.appendChild(h('div', { class: 'painel' }, h('h2', { class: 'sec' }, 'No Android (Chrome)'), h('ol', { style: 'padding-left:20px;margin:0' },
        h('li', {}, 'Abra o endereço do app no Chrome.'), h('li', {}, 'Toque nos três pontinhos ⋮ do canto.'), h('li', {}, 'Toque em "Instalar app" (ou "Adicionar à tela inicial").'), h('li', {}, 'Pronto: o ícone aparece na tela inicial e o app abre em tela cheia, até sem internet.'))));
      var b = h('button', { class: 'b pri', style: 'width:100%', onclick: function () { if (adiado) { adiado.prompt(); adiado = null; } else PP.aviso('Use o menu ⋮ do Chrome > Instalar app.'); } }, 'Instalar agora');
      el.appendChild(b);
      el.appendChild(h('p', { class: 'mut peq' }, 'Microfone (afinador): na primeira vez o Chrome pede permissão. Ele só funciona em endereços https, por isso o app precisa estar hospedado (veja o LEIA-ME).'));
    }
  });

  PP.tela('sobre', {
    grupo: 'mais', icone: 'sobre', titulo: 'Sobre', resumo: function () { return 'versão 3.4'; },
    abrir: function (el) {
      el.appendChild(h('div', { class: 'painel' }, h('b', {}, 'P Project (celular) · versão 3.4'), h('p', { class: 'mut' }, 'Versão para celular do P Project: música (metrônomo, afinador guiado, cifras), produtividade (tarefas, agenda, hábitos, treino, diário, contagem, notas, calendário, calculadora, porcentagem), Vida (finanças, rolês, viagens, receitas, hobbys, estudos, compras), Arquivos (pastas, links do Drive e arquivos no aparelho), terminal, temas, fontes e efeitos visuais.'),
        h('p', { class: 'mut peq' }, 'Os dados ficam só neste aparelho. Use "Backup dos dados" para guardar uma cópia.')));
    }
  });
})();
