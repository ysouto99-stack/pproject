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
      function salvar(sem) { if (!sem) cfg.preset = cfg.preset; store.set('tema', cfg); PPT.aplicar(cfg); avisoContraste(); }
      var presets = h('div', { class: 'grade' }), aviso = h('div', { class: 'peq', style: 'margin-top:6px;min-height:1.2em' });
      function avisoContraste() { var c = L.contraste(cfg.acento, cfg.fundo); aviso.textContent = c < 3 ? 'Atenção: a cor de destaque quase some no fundo escolhido (contraste ' + c.toFixed(1) + '). Escolha uma mais clara ou mais escura.' : ''; aviso.style.color = 'var(--ruim)'; }
      function desenharPresets() {
        presets.textContent = '';
        Object.keys(L.TEMAS).forEach(function (k) {
          var t = L.TEMAS[k];
          presets.appendChild(h('button', { class: 'b preset' + (cfg.preset === k ? ' on' : ''), onclick: function () { cfg = Object.assign(cfg, t, { preset: k }); salvar(); refazerCampos(); desenharPresets(); } },
            h('i', {}, h('s', { style: 'background:' + t.fundo }), h('s', { style: 'background:' + t.acento })), t.nome));
        });
      }
      var acento = h('input', { type: 'color', value: cfg.acento }), fundo = h('input', { type: 'color', value: cfg.fundo }),
        fonte = h('select', {}, h('option', { value: 'sans' }, 'Moderna'), h('option', { value: 'mono' }, 'Terminal (monoespaçada)'), h('option', { value: 'rock' }, 'Rock (condensada, maiúsculas)')),
        raio = h('input', { type: 'range', min: 0, max: 24, value: cfg.raio }), escala = h('input', { type: 'range', min: 85, max: 125, value: cfg.escala }),
        crt = h('input', { type: 'checkbox', checked: !!cfg.crt }), amostras = h('div', { class: 'amostras' });
      function refazerCampos() { acento.value = cfg.acento; fundo.value = cfg.fundo; fonte.value = cfg.fonte; raio.value = cfg.raio; escala.value = cfg.escala; crt.checked = !!cfg.crt; }
      function personalizar() { cfg.preset = 'custom'; salvar(); desenharPresets(); }
      acento.oninput = function () { cfg.acento = acento.value; personalizar(); }; fundo.oninput = function () { cfg.fundo = fundo.value; personalizar(); };
      fonte.onchange = function () { cfg.fonte = fonte.value; personalizar(); }; raio.oninput = function () { cfg.raio = +raio.value; personalizar(); };
      escala.oninput = function () { cfg.escala = +escala.value; salvar(); }; crt.onchange = function () { cfg.crt = crt.checked; personalizar(); };
      ['#ff7a00', '#00ff66', '#e11d2e', '#22e5ff', '#ff2bd6', '#ffd400', '#a855f7', '#ffffff'].forEach(function (c) {
        amostras.appendChild(h('button', { class: 'amostra', style: 'background:' + c, 'aria-label': 'Cor ' + c, onclick: function () { cfg.acento = c; acento.value = c; personalizar(); } }));
      });
      el.appendChild(h('h2', { class: 'sec' }, 'Temas prontos')); el.appendChild(presets);
      el.appendChild(h('h2', { class: 'sec', style: 'margin-top:18px' }, 'Ajuste manual'));
      el.appendChild(h('div', { class: 'painel' }, h('label', { class: 'l', style: 'margin-top:0' }, 'Cor de destaque'), acento, amostras, h('label', { class: 'l' }, 'Cor de fundo'), fundo, aviso,
        h('label', { class: 'l' }, 'Fonte'), fonte, h('label', { class: 'l' }, 'Cantos (reto ← → arredondado)'), raio, h('label', { class: 'l' }, 'Tamanho do texto'), escala,
        h('label', { class: 'lin', style: 'margin-top:14px' }, crt, h('span', {}, 'Efeito terminal antigo (linhas de tela e brilho)'))));
      el.appendChild(h('button', { class: 'b', style: 'width:100%', onclick: function () { cfg = PPT.padrao(); salvar(); refazerCampos(); desenharPresets(); } }, 'Voltar ao padrão (Laranja)'));
      desenharPresets(); avisoContraste();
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
    grupo: 'mais', icone: 'sobre', titulo: 'Sobre', resumo: function () { return 'versão 2'; },
    abrir: function (el) {
      el.appendChild(h('div', { class: 'painel' }, h('b', {}, 'P Project (celular) · versão 2'), h('p', { class: 'mut' }, 'Versão para celular do P Project: ferramentas de música (metrônomo, afinador guiado, cifras) e de produtividade (tarefas, agenda, hábitos, treino, diário, Pomodoro, contagem, notas, calculadora), com temas e cores ajustáveis.'),
        h('p', { class: 'mut peq' }, 'Os dados ficam só neste aparelho. Use "Backup dos dados" para guardar uma cópia.')));
    }
  });
})();
