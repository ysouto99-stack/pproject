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
      var cfg = PPT.ler();
      function salvar() { store.set('tema', cfg); PPT.aplicar(cfg); avisoContraste(); }
      var presets = h('div', { class: 'grade' }), aviso = h('div', { class: 'peq', style: 'margin-top:6px;min-height:1.2em' });
      function avisoContraste() { var c = L.contraste(cfg.acento, cfg.fundo); aviso.textContent = c < 3 ? 'Atenção: a cor de destaque quase some no fundo escolhido (contraste ' + c.toFixed(1) + '). Escolha uma mais clara ou mais escura.' : ''; aviso.style.color = 'var(--ruim)'; }
      function desenharPresets() {
        presets.textContent = '';
        Object.keys(L.TEMAS).forEach(function (k) {
          var t = L.TEMAS[k];
          presets.appendChild(h('button', { class: 'b preset' + (cfg.preset === k ? ' on' : ''), onclick: function () { cfg = PPT.dePreset(k, cfg); salvar(); refazerCampos(); desenharPresets(); } },
            h('i', {}, h('s', { style: 'background:' + t.fundo }), h('s', { style: 'background:' + t.acento })), t.nome));
        });
      }
      function opcoes(sel, lista, atual) { lista.forEach(function (o) { sel.appendChild(h('option', { value: o[0] }, o[1])); }); sel.value = atual; }
      var fontesTexto = Object.keys(PPT.FONTES).filter(function (k) { return !PPT.FONTES[k].soTitulo; }).map(function (k) { return [k, PPT.FONTES[k].nome]; }),
        fontesTit = [['', 'Igual ao texto']].concat(Object.keys(PPT.FONTES).map(function (k) { return [k, PPT.FONTES[k].nome]; }));
      var acento = h('input', { type: 'color', value: cfg.acento }), fundo = h('input', { type: 'color', value: cfg.fundo }),
        fonte = h('select'), fonteTit = h('select'), caixa = h('select'), estilo = h('select'),
        raio = h('input', { type: 'range', min: 0, max: 24, value: cfg.raio }), escala = h('input', { type: 'range', min: 85, max: 125, value: cfg.escala }), amostras = h('div', { class: 'amostras' });
      opcoes(fonte, fontesTexto, cfg.fonte); opcoes(fonteTit, fontesTit, cfg.fonteTit || '');
      opcoes(caixa, [['auto', 'Automática (depende da fonte)'], ['sim', 'SEMPRE MAIÚSCULAS'], ['nao', 'Normal']], cfg.caixa);
      opcoes(estilo, [['', 'Normal'], ['linux', 'Terminal Linux (yan@pproject:~$)'], ['cmd', 'Prompt de comando (C:\\>)']], cfg.estilo);
      function refazerCampos() { acento.value = cfg.acento; fundo.value = cfg.fundo; fonte.value = cfg.fonte; fonteTit.value = cfg.fonteTit || ''; caixa.value = cfg.caixa; estilo.value = cfg.estilo; raio.value = cfg.raio; escala.value = cfg.escala; }
      function personalizar() { cfg.preset = 'custom'; salvar(); desenharPresets(); }
      acento.oninput = function () { cfg.acento = acento.value; personalizar(); }; fundo.oninput = function () { cfg.fundo = fundo.value; personalizar(); };
      fonte.onchange = function () { cfg.fonte = fonte.value; personalizar(); }; fonteTit.onchange = function () { cfg.fonteTit = fonteTit.value; personalizar(); };
      caixa.onchange = function () { cfg.caixa = caixa.value; personalizar(); }; estilo.onchange = function () { cfg.estilo = estilo.value; personalizar(); };
      raio.oninput = function () { cfg.raio = +raio.value; personalizar(); }; escala.oninput = function () { cfg.escala = +escala.value; salvar(); };
      ['#ff7a00', '#00ff66', '#e11d2e', '#22e5ff', '#ff2bd6', '#ffd400', '#a855f7', '#ffffff'].forEach(function (c) {
        amostras.appendChild(h('button', { class: 'amostra', style: 'background:' + c, 'aria-label': 'Cor ' + c, onclick: function () { cfg.acento = c; acento.value = c; personalizar(); } }));
      });
      el.appendChild(h('h2', { class: 'sec' }, 'Temas prontos')); el.appendChild(presets);
      el.appendChild(h('div', { class: 'mut peq', style: 'margin-top:6px' }, 'Cada tema vem com a sua fonte, cores e efeitos. Depois você ajusta o que quiser abaixo e em Efeitos.'));
      el.appendChild(h('button', { class: 'b', style: 'width:100%;margin-top:10px', onclick: function () { location.hash = '#/efeitos'; } }, '✨ Efeitos visuais (chuva Matrix, CRT, glitch…)'));
      el.appendChild(h('h2', { class: 'sec', style: 'margin-top:18px' }, 'Ajuste manual'));
      el.appendChild(h('div', { class: 'painel' }, h('label', { class: 'l', style: 'margin-top:0' }, 'Cor de destaque'), acento, amostras, h('label', { class: 'l' }, 'Cor de fundo'), fundo, aviso,
        h('label', { class: 'l' }, 'Fonte do texto'), fonte, h('label', { class: 'l' }, 'Fonte dos títulos'), fonteTit, h('label', { class: 'l' }, 'Letras dos títulos'), caixa,
        h('label', { class: 'l' }, 'Estilo de terminal (prompt nos títulos e lista em linhas)'), estilo,
        h('label', { class: 'l' }, 'Cantos (reto ← → arredondado)'), raio, h('label', { class: 'l' }, 'Tamanho do texto'), escala));
      el.appendChild(h('button', { class: 'b', style: 'width:100%', onclick: function () { cfg = PPT.padrao(); salvar(); refazerCampos(); desenharPresets(); } }, 'Voltar ao padrão (Laranja)'));
      desenharPresets(); avisoContraste();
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
      el.appendChild(h('div', { class: 'col', style: 'margin-top:12px' },
        h('button', { class: 'b pri', onclick: async function () {
          try { var p = await pacote(); PP.baixar('P-Project-backup-' + PP.hoje() + '.json', p); store.set('backup-ultimo', PP.hoje()); PP.aviso('Backup salvo na pasta de downloads'); } catch (e) { PP.aviso('Erro: ' + e.message); }
        } }, '⬇ Salvar backup (arquivo)'),
        h('button', { class: 'b', onclick: function () {
          PP.lerArquivos('.json,application/json', false, async function (a) {
            try {
              var o = await ler(a[0].texto), n = Object.keys(o.dados).length;
              PP.confirmar('Restaurar o backup de ' + (o.quando || '').slice(0, 10).split('-').reverse().join('/') + ' (' + n + ' blocos de dados)? Isso substitui o que há agora neste aparelho.', function () {
                store.limpar(); Object.keys(o.dados).forEach(function (k) { store.set(k, o.dados[k]); }); PP.aviso('Backup restaurado'); PP.recarregar();
              }, 'Restaurar');
            } catch (e) { PP.aviso(e.message); }
          });
        } }, '⬆ Restaurar de um arquivo'),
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
          } }, '⬇ Salvar arquivos (.zip)' + (nLocais ? ' · ' + nLocais : '')),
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
          } }, '⬆ Restaurar arquivos de um zip'))));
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
    grupo: 'mais', icone: 'sobre', titulo: 'Sobre', resumo: function () { return 'versão 3'; },
    abrir: function (el) {
      el.appendChild(h('div', { class: 'painel' }, h('b', {}, 'P Project (celular) · versão 3'), h('p', { class: 'mut' }, 'Versão para celular do P Project: música (metrônomo, afinador guiado, cifras), produtividade (tarefas, agenda, hábitos, treino, diário, Tempo, Pomodoro, contagem, notas, calculadora), Arquivos (pastas, links do Drive e arquivos no aparelho), terminal, temas, fontes e efeitos visuais.'),
        h('p', { class: 'mut peq' }, 'Os dados ficam só neste aparelho. Use "Backup dos dados" para guardar uma cópia.')));
    }
  });
})();
