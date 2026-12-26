/* Musica: metronomo, afinador, cifras */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L, N = L.Notas, uid = PP.uid;
  function ctxAudio() { var c = PP._ac; if (!c) c = PP._ac = new (window.AudioContext || window.webkitAudioContext)(); if (c.state === 'suspended') c.resume(); return c; }
  function andamento(b) { return b < 60 ? 'Largo' : b < 76 ? 'Adagio' : b < 108 ? 'Andante' : b < 120 ? 'Moderato' : b < 156 ? 'Allegro' : b < 176 ? 'Vivace' : 'Presto'; }

  // ================= METRONOMO =================
  PP.tela('metronomo', {
    grupo: 'musica', icone: 'metronomo', titulo: 'Metrônomo', resumo: function () { return (store.get('metronomo', {}).bpm || 100) + ' BPM'; },
    abrir: function (el) {
      var c0 = Object.assign({ bpm: 100, num: 4, den: 4, sub: false }, store.get('metronomo', {}));
      var bpm = c0.bpm, num = c0.num, den = c0.den, sub = c0.sub, tocando = false, tap = new L.Tap();
      var ctx = null, proxima = 0, idx = 0, fila = [], timer = 0, raf = 0;
      var lbBpm = h('div', { class: 'grande' }), lbNome = h('div', { class: 'mut', style: 'text-align:right' }), range = h('input', { type: 'range', min: 30, max: 300, value: bpm }), bolas = h('div', { class: 'bolas' });
      var go = h('button', { class: 'b pri', style: 'flex:2;font-size:18px;min-height:56px' }, '▶  Tocar');
      function salvar() { store.set('metronomo', { bpm: bpm, num: num, den: den, sub: sub }); }
      function texto() { lbBpm.textContent = bpm; lbNome.textContent = andamento(bpm) + ' · ' + num + '/' + den; range.value = bpm; }
      function desenharBolas(at) { bolas.textContent = ''; for (var i = 0; i < num; i++) bolas.appendChild(h('div', { class: 'bola' + (i === 0 ? ' acento' : '') + (i === at ? ' on' : '') }, i + 1)); }
      function clique(t, freq, vol) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = freq; o.type = 'square';
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.06);
      }
      function agendar() {
        var passo = 60 / bpm * (4 / den);
        while (proxima < ctx.currentTime + 0.15) {
          if (idx >= num) idx = 0;
          clique(proxima, idx === 0 ? 1600 : 1000, idx === 0 ? 0.55 : 0.35); if (sub) clique(proxima + passo / 2, 700, 0.18);
          fila.push({ t: proxima, i: idx }); proxima += passo; idx++;
        }
      }
      function quadro() {
        if (!tocando) return; var agora = ctx.currentTime - (ctx.outputLatency || 0), at = -1;
        while (fila.length && fila[0].t <= agora) { at = fila.shift().i; }
        if (at >= 0) desenharBolas(at); raf = requestAnimationFrame(quadro);
      }
      function iniciar() { ctx = ctxAudio(); idx = 0; fila = []; proxima = ctx.currentTime + 0.08; tocando = true; agendar(); timer = setInterval(agendar, 25); raf = requestAnimationFrame(quadro); go.textContent = '■  Parar'; PP.manterTela(true); }
      function parar() { tocando = false; clearInterval(timer); cancelAnimationFrame(raf); go.textContent = '▶  Tocar'; desenharBolas(-1); PP.manterTela(false); }
      function mudar(n) { bpm = Math.max(30, Math.min(300, Math.round(n))); texto(); salvar(); }
      go.onclick = function () { tocando ? parar() : iniciar(); };
      range.oninput = function () { mudar(+range.value); };
      var numSel = h('select', {}, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return h('option', { value: n }, n); })), denSel = h('select', {}, h('option', { value: 4 }, '4'), h('option', { value: 8 }, '8'));
      numSel.value = num; denSel.value = den;
      numSel.onchange = function () { num = +numSel.value; idx = 0; texto(); desenharBolas(-1); salvar(); };
      denSel.onchange = function () { den = +denSel.value; texto(); salvar(); };
      var subCk = h('input', { type: 'checkbox', checked: sub, onchange: function () { sub = subCk.checked; salvar(); } });
      el.appendChild(h('div', { class: 'painel' }, h('div', { class: 'lin' }, lbBpm, lbNome), range, bolas,
        h('div', { class: 'lin' }, [['−5', -5], ['−1', -1], ['+1', 1], ['+5', 5]].map(function (p) { return h('button', { class: 'b', onclick: function () { mudar(bpm + p[1]); } }, p[0]); }))));
      el.appendChild(h('div', { class: 'painel' }, h('div', { class: 'lin' }, h('div', {}, h('label', { class: 'l' }, 'Tempos'), numSel), h('div', { class: 'fixo', style: 'margin-top:26px' }, '/'), h('div', {}, h('label', { class: 'l' }, 'Nota'), denSel)),
        h('label', { class: 'lin', style: 'margin-top:12px' }, subCk, h('span', {}, 'Subdivisão (meia batida)')), h('button', { class: 'b', style: 'width:100%;margin-top:12px;min-height:54px', onclick: function () { var n = tap.add(Date.now()); if (n) mudar(n); } }, '👆 TAP (toque no ritmo)')));
      el.appendChild(h('div', { class: 'lin' }, go));
      el.appendChild(h('p', { class: 'mut peq centro' }, 'O som sai pelo alto-falante do celular. Se não ouvir nada, confira o volume de mídia e o modo silencioso.'));
      texto(); desenharBolas(-1);
      return function () { parar(); };
    }
  });

  // ================= AFINADOR =================
  function afinacoes() {
    var l = L.AFINACOES.slice();
    store.get('afinacoes-custom', []).forEach(function (a) { var x = L.parseAfinacao(a.inst || 'Minhas afinações', a.nome, a.notas); if (x.cordas.length) { x.propria = true; l.push(x); } });
    return l;
  }
  function tom(freq, seg) {
    var c = ctxAudio(), t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.setValueAtTime(0.5, t + seg - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + seg); g.connect(c.destination);
    [1, 2, 3, 4].forEach(function (k, i) { var o = c.createOscillator(), gg = c.createGain(); o.frequency.value = freq * k; gg.gain.value = [1, .5, .3, .15][i] / 2; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + seg + 0.05); });
  }
  PP.tela('afinador', {
    grupo: 'musica', icone: 'afinador', titulo: 'Afinador', resumo: function () { return ''; },
    abrir: function (el) {
      var cfg = Object.assign({ a4: 440, sel: 'Violão / Guitarra|Padrão', modo: 'guiado' }, store.get('afinador', {}));
      var lista = afinacoes(), afin = lista[0], fixa = -1, stream = null, ac = null, an = null, timer = 0, recentes = [], ultimo = 0, guia = null, mudoAte = 0;
      var sel = h('select'), a4 = h('input', { type: 'number', min: 415, max: 466, value: cfg.a4 }), nota = h('div', { class: 'nota-grande' }, '–'), info = h('div', { class: 'centro mut', style: 'min-height:22px' }),
        pont = h('div', { class: 'ponteiro' }), cents = h('div', { class: 'centro', style: 'font-weight:700;min-height:24px' }), cordas = h('div', { class: 'bolas' }), msg = h('div', { class: 'centro mut peq', style: 'margin:8px 0' }), liga = h('button', { class: 'b pri', style: 'width:100%;min-height:52px' }, '🎤 Ligar microfone');
      function popular() {
        lista = afinacoes(); sel.textContent = ''; var grupos = {};
        lista.forEach(function (a, i) { var g = grupos[a.inst] = grupos[a.inst] || h('optgroup', { label: a.inst }); g.appendChild(h('option', { value: i }, a.nome + (a.cordas.length ? '  (' + a.cordas.map(N.semOitava).join(' ') + ')' : ''))); });
        Object.keys(grupos).forEach(function (k) { sel.appendChild(grupos[k]); });
        var i = lista.findIndex(function (a) { return a.inst + '|' + a.nome === cfg.sel; }); sel.value = i >= 0 ? i : 0; escolher();
      }
      function guiado() { return cfg.modo === 'guiado' && afin.cordas.length > 0; }
      function novaGuia() { guia = guiado() ? new L.Guia(afin.cordas.length, 5, 1000) : null; }
      function escolher() { afin = lista[+sel.value] || lista[0]; cfg.sel = afin.inst + '|' + afin.nome; fixa = -1; novaGuia(); desenharCordas(); mostrar(null); salvar(); delBtn.disabled = !afin.propria; painelGuia(); }
      function salvar() { store.set('afinador', { a4: +a4.value || 440, sel: cfg.sel, modo: cfg.modo }); }
      function desenharCordas() {
        cordas.textContent = '';
        afin.cordas.forEach(function (m, i) {
          var feita = guia && guia.feitas[i], atual = guia ? (!guia.pronto() && guia.idx === i) : fixa === i;
          cordas.appendChild(h('button', { class: 'bola' + (atual ? ' fix' : '') + (feita ? ' ok' : ''), 'data-corda': i, 'aria-label': 'Corda ' + L.numeroCorda(i, afin.cordas.length), onclick: function () {
            if (guia) { guia.ir(i); desenharCordas(); painelGuia(); ouvir(); return; }
            fixa = fixa === i ? -1 : i; if (fixa >= 0) ouvir(i); desenharCordas(); } }, feita ? '✓' : N.semOitava(m)));
        });
        if (!afin.cordas.length) cordas.appendChild(h('div', { class: 'mut peq' }, 'Modo cromático: mostra qualquer nota.'));
      }
function ouvir(i) {
        if (i == null) i = guia ? Math.min(guia.idx, afin.cordas.length - 1) : (fixa >= 0 ? fixa : (lastR && lastR.corda >= 0 ? lastR.corda : 0));
        mudoAte = Date.now() + 2800; recentes = []; tom(N.freq(afin.cordas[i], +a4.value || 440), 2.5);
      }
      var lastR = null, guiaBox = h('div', { class: 'painel', hidden: true }), gTit = h('div', { style: 'font-weight:700' }), gSub = h('div', { class: 'mut peq' }), gBar = h('div', { class: 'progresso' }, h('div'));
      function painelGuia() {
        guiaBox.hidden = !guia; if (!guia) return;
        if (guia.pronto()) { gTit.textContent = '🎸 Instrumento afinado!'; gSub.textContent = 'Todas as ' + afin.cordas.length + ' cordas ok. Dê uma tocada em acordes para conferir.'; gBar.firstChild.style.width = '100%'; return; }
        var i = guia.idx, n = afin.cordas.length;
        gTit.textContent = 'Corda ' + L.numeroCorda(i, n) + ' · ' + N.nome(afin.cordas[i]) + '  (' + (i + 1) + ' de ' + n + ')';
        gSub.textContent = stream ? 'Toque só esta corda, solta, e deixe soar. Ao ficar verde por 1 segundo, passo para a próxima.' : 'Ligue o microfone para começar. Você também pode tocar "Ouvir nota" para escutar a referência.';
        gBar.firstChild.style.width = Math.round(guia.progresso(Date.now()) * 100) + '%';
      }
      function mostrar(r) {
        lastR = r;
        var ok = r && Math.abs(r.cents) <= 5;
        nota.textContent = r ? N.semOitava(r.midi) : '–'; nota.style.color = r ? (ok ? 'var(--ok)' : 'var(--or)') : '';
        pont.style.left = (r ? 50 + Math.max(-50, Math.min(50, r.cents)) : 50) + '%'; pont.style.background = r ? (ok ? 'var(--ok)' : 'var(--or)') : 'var(--mut)';
        info.textContent = r ? r.freq.toFixed(1) + ' Hz · alvo ' + N.nome(r.midi) + ' ' + r.alvo.toFixed(1) + ' Hz' : (stream ? 'toque uma corda…' : '');
        cents.textContent = r ? (r.cents > 0 ? '+' : '') + r.cents.toFixed(0) + ' cents' + (ok ? '  ✓ afinado' : (r.cents > 0 ? '  (alto: afrouxe)' : '  (baixo: aperte)')) : ''; cents.style.color = r ? (ok ? 'var(--ok)' : 'var(--or)') : '';
        Array.prototype.forEach.call(cordas.children, function (b) { var i = +b.getAttribute('data-corda'); b.classList.toggle('on', !!r && r.corda === i && !ok); b.classList.toggle('ok', !!r && r.corda === i && ok); });
      }
      function ciclo() {
        var buf = new Float32Array(4096); an.getFloatTimeDomainData(buf);
        if (Date.now() < mudoAte) return;   // nao escuta enquanto toca a nota de referencia
        var f = 0, agora = Date.now(); if (L.rms(buf) > 0.012) f = L.detectar(buf, ac.sampleRate, 30, 1300);
        if (f > 0) {
          recentes.push(f); if (recentes.length > 3) recentes.shift();
          var m = recentes.slice().sort(function (a, b) { return a - b; })[recentes.length >> 1], a4v = +a4.value || 440;
          if (guia && !guia.pronto()) {
            var livre = L.resolver(m, afin, a4v, -1), alvo = L.resolver(m, afin, a4v, guia.idx);
            if (livre.corda !== guia.idx && Math.abs(livre.cents) <= 35) {   // tocou outra corda
              mostrar(livre); guia.alimentar(null, agora); info.textContent = 'Isso soa como a corda ' + L.numeroCorda(livre.corda, afin.cordas.length) + ' (' + N.nome(livre.midi) + '). Toque a corda ' + L.numeroCorda(guia.idx, afin.cordas.length) + '.';
            } else {
              mostrar(alvo); var ev = guia.alimentar(alvo.cents, agora);
              if (ev === 'afinada') { try { if (navigator.vibrate) navigator.vibrate(120); } catch (e) {} desenharCordas(); recentes = []; mudoAte = Date.now() + 700; }
            }
            painelGuia();
          } else mostrar(L.resolver(m, afin, a4v, fixa));
          ultimo = agora;
        } else if (agora - ultimo > 700) { recentes = []; if (guia) { guia.alimentar(null, agora); painelGuia(); } mostrar(null); }
      }
      function ligar() {
        if (stream) { desligar(); return; }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'Este navegador não libera o microfone aqui. O app precisa estar aberto por https (ou instalado).'; return; }
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
          stream = s; ac = ctxAudio(); var src = ac.createMediaStreamSource(s); an = ac.createAnalyser(); an.fftSize = 4096; src.connect(an);
          timer = setInterval(ciclo, 90); liga.textContent = '⏹ Desligar microfone'; msg.textContent = 'Ouvindo… toque uma corda por vez e deixe soar.'; PP.manterTela(true);
        }, function (e) { msg.textContent = (e && e.name === 'NotAllowedError') ? 'Permissão do microfone negada. Libere em Configurações do navegador > Permissões do site > Microfone.' : 'Não consegui abrir o microfone (' + (e && e.name) + ').'; });
      }
      function desligar() { clearInterval(timer); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; liga.textContent = '🎤 Ligar microfone'; msg.textContent = ''; mostrar(null); PP.manterTela(false); }
      liga.onclick = function () { ligar(); setTimeout(painelGuia, 400); }; sel.onchange = escolher; a4.oninput = salvar;
      var delBtn = h('button', { class: 'b peq perigo', onclick: function () {
        PP.confirmar('Excluir a afinação "' + afin.nome + '"?', function () { store.set('afinacoes-custom', store.get('afinacoes-custom', []).filter(function (a) { return !(a.nome === afin.nome && (a.inst || 'Minhas afinações') === afin.inst); })); cfg.sel = ''; popular(); }, 'Excluir'); } }, 'Excluir');
      function nova() {
        var inst = h('input', { value: 'Violão / Guitarra' }), nome = h('input', { placeholder: 'Ex.: Drop B' }), notas = h('input', { placeholder: 'B1 F#2 B2 E3 G#3 C#4', autocapitalize: 'characters' });
        var m = PP.modal([h('h2', { class: 'sec' }, 'Nova afinação'), h('div', { class: 'col' }, inst, nome, h('label', { class: 'l' }, 'Notas da corda mais grave à mais aguda, com a oitava (letra, # ou b, número)'), notas,
          h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'), h('button', { class: 'b pri', onclick: function () {
            var x = L.parseAfinacao(inst.value, nome.value, notas.value), n = notas.value.trim().split(/[\s,;]+/).filter(Boolean);
            if (!nome.value.trim() || !x.cordas.length || x.cordas.length !== n.length) { PP.aviso('Confira o nome e as notas (ex.: E2 A2 D3 G3 B3 E4).'); return; }
            var l = store.get('afinacoes-custom', []); l.push({ inst: inst.value.trim() || 'Minhas afinações', nome: nome.value.trim(), notas: n.join(' ') }); store.set('afinacoes-custom', l);
            cfg.sel = (inst.value.trim() || 'Minhas afinações') + '|' + nome.value.trim(); m.fechar(); popular();
          } }, 'Salvar')))]);
      }
      el.appendChild(h('div', { class: 'lin' }, sel, h('div', { class: 'fixo', style: 'width:92px' }, a4), h('span', { class: 'fixo mut peq' }, 'Hz')));
var bAuto = h('button', { class: 'b' }, 'Automático'), bGui = h('button', { class: 'b' }, 'Guiado (corda a corda)');
      function marcarModo() { bAuto.classList.toggle('pri', cfg.modo !== 'guiado'); bGui.classList.toggle('pri', cfg.modo === 'guiado'); }
      bAuto.onclick = function () { cfg.modo = 'auto'; marcarModo(); escolher(); }; bGui.onclick = function () { cfg.modo = 'guiado'; marcarModo(); escolher(); };
      marcarModo();
      el.appendChild(h('div', { class: 'lin', style: 'margin-top:8px' }, bAuto, bGui));
      el.appendChild(h('div', { class: 'lin', style: 'margin-top:8px' }, h('button', { class: 'b peq', onclick: nova }, '+ Nova afinação'), delBtn));
      el.appendChild(h('div', { class: 'painel', style: 'margin-top:12px' }, nota, info, h('div', { class: 'medidor' }, h('div', { class: 'zona' }), pont), cents));
      guiaBox.appendChild(gTit); guiaBox.appendChild(gSub); guiaBox.appendChild(gBar);
      guiaBox.appendChild(h('div', { class: 'lin' }, h('button', { class: 'b peq', onclick: function () { ouvir(); } }, '🔊 Ouvir nota'), h('button', { class: 'b peq', onclick: function () { if (guia) { guia.pular(); desenharCordas(); painelGuia(); } } }, 'Pular'),
        h('button', { class: 'b peq', onclick: function () { if (guia) { guia.reiniciar(); desenharCordas(); painelGuia(); } } }, 'Reiniciar')));
      el.appendChild(guiaBox); el.appendChild(cordas); el.appendChild(msg); el.appendChild(liga);
      el.appendChild(h('p', { class: 'mut peq centro' }, 'No modo Guiado o app leva você de corda em corda e confere cada uma. No modo Automático ele descobre sozinho qual corda você tocou; toque numa bolinha para fixar uma corda e ouvir a nota de referência.'));
      popular();
      return function () { desligar(); };
    }
  });

  // ================= CIFRAS =================
  var cifras = {
    todas: function () { return store.get('cifras', []); },
    salvar: function (l) { return store.set('cifras', l); },
    pegar: function (id) { return cifras.todas().filter(function (c) { return c.id === id; })[0]; }
  };
  function titDe(nome) { return nome.replace(/\.[^.]+$/, '').trim(); }
  PP.tela('cifras', {
    grupo: 'musica', icone: 'cifras', titulo: 'Pasta de cifras',
    resumo: function () { var n = cifras.todas().length; return n ? n + (n === 1 ? ' cifra' : ' cifras') : ''; },
    abrir: function (el, acoes) {
      if (PP.arg) return leitor(el, acoes, PP.arg);
      var busca = h('input', { type: 'search', placeholder: 'Procurar música, artista ou etiqueta…' }), soFav = h('input', { type: 'checkbox' }), lista = h('div'), cont = h('div', { class: 'mut peq', style: 'margin:6px 2px' });
      function desenhar() {
        var q = busca.value.trim().toLowerCase(), l = cifras.todas(), tot = l.length;
        l = l.filter(function (c) { return (!soFav.checked || c.fav) && (!q || (c.titulo + ' ' + c.artista + ' ' + (c.tags || '')).toLowerCase().indexOf(q) >= 0); });
        l.sort(function (a, b) { return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.titulo.localeCompare(b.titulo, 'pt'); });
        var ult = store.get('cifras-ultima', null), uc = ult && cifras.pegar(ult);
        cont.textContent = tot + (tot === 1 ? ' cifra' : ' cifras') + (uc ? ' · última tocada: ' + uc.titulo : ''); cont.onclick = uc ? function () { location.hash = '#/cifras/' + uc.id; } : null;
        lista.textContent = '';
        if (!l.length) lista.appendChild(h('div', { class: 'vazio' }, tot ? 'Nada encontrado.' : 'Nenhuma cifra ainda. Use "+ Nova" para colar uma cifra ou "Importar" para trazer arquivos .txt.'));
        l.forEach(function (c) {
          lista.appendChild(h('div', { class: 'item', onclick: function () { location.hash = '#/cifras/' + c.id; } }, h('div', { style: 'font-size:20px' }, c.fav ? '★' : '♪'),
            h('div', { class: 'tx' }, h('b', {}, c.titulo), h('div', { class: 'sub' }, [c.artista, c.tags ? '[' + c.tags + ']' : ''].filter(Boolean).join(' · ')))));
        });
      }
      function importar() {
        PP.lerArquivos('.txt,.cho,.crd,.chordpro,.md,text/plain', true, function (arqs) {
          var l = cifras.todas();
          arqs.forEach(function (a) {
            var t = titDe(a.nome), p = t.split(' - '), art = p.length > 1 ? p.shift().trim() : '';
            l.push({ id: uid(), titulo: p.join(' - ').trim() || t, artista: art, texto: a.texto.replace(/\r\n/g, '\n'), fav: false, tags: '', criada: PP.hoje() });
          });
          cifras.salvar(l); desenhar(); PP.aviso(arqs.length + ' cifra(s) importada(s)');
        });
      }
      busca.oninput = desenhar; soFav.onchange = desenhar;
      acoes.appendChild(h('button', { class: 'b peq', onclick: importar }, 'Importar')); acoes.appendChild(h('button', { class: 'b pri peq', onclick: function () { editar(null, function (c) { location.hash = '#/cifras/' + c.id; }); } }, '+ Nova'));
      el.appendChild(busca); el.appendChild(h('label', { class: 'lin', style: 'margin:8px 0' }, h('div', { class: 'fixo' }, soFav), h('span', {}, '★ só favoritas'))); el.appendChild(cont); el.appendChild(lista); desenhar();
    }
  });
  function editar(c, depois) {
    var novo = !c; c = c || { id: uid(), titulo: '', artista: '', texto: '', fav: false, tags: '', criada: PP.hoje() };
    var t = h('input', { placeholder: 'Música', value: c.titulo }), a = h('input', { placeholder: 'Artista', value: c.artista }), tg = h('input', { placeholder: 'Etiquetas (ex.: rock, aquecimento)', value: c.tags || '' }),
      tx = h('textarea', { placeholder: 'Cole aqui a cifra (acordes sobre a letra, ou [Am] no meio da letra)', style: 'min-height:42vh;font-family:ui-monospace,Menlo,monospace;font-size:13px;white-space:pre', wrap: 'off', value: c.texto });
    var m = PP.modal([h('h2', { class: 'sec' }, novo ? 'Nova cifra' : 'Editar cifra'), h('div', { class: 'col' }, t, a, tg, tx, h('div', { class: 'lin' }, h('button', { class: 'b', onclick: function () { m.fechar(); } }, 'Cancelar'),
      h('button', { class: 'b pri', onclick: function () {
        if (!t.value.trim() || !tx.value.trim()) { PP.aviso('Preencha o nome da música e a cifra.'); return; }
        c.titulo = t.value.trim(); c.artista = a.value.trim(); c.tags = tg.value.trim(); c.texto = tx.value.replace(/\r\n/g, '\n');
        var l = cifras.todas(); if (novo) l.push(c); else l = l.map(function (x) { return x.id === c.id ? c : x; }); cifras.salvar(l); m.fechar(); if (depois) depois(c);
      } }, 'Salvar')))]);
  }
  function leitor(el, acoes, id) {
    var c = cifras.pegar(id); if (!c) { el.appendChild(h('div', { class: 'vazio' }, 'Cifra não encontrada.')); return; }
    document.getElementById('vista-titulo').textContent = c.titulo; store.set('cifras-ultima', id);
    var cfg = Object.assign({ tam: 13, vel: 3 }, store.get('cifras-cfg', {})), st = 0, pre = h('div', { class: 'cifra' }), lbTom = h('span', { class: 'mut peq', style: 'min-width:92px;text-align:center' }), rolando = 0, acum = 0;
    function desenhar() {
      var txt = st ? L.transpor(c.texto, st) : c.texto.replace(/\r\n/g, '\n'); pre.textContent = ''; pre.style.fontSize = cfg.tam + 'px';
      txt.split('\n').forEach(function (ln, i, arr) {
        if (/\[[^\]]+\]/.test(ln)) ln.split(/(\[[^\]]+\])/).forEach(function (p) { if (!p) return; pre.appendChild(/^\[[^\]]+\]$/.test(p) ? h('span', { class: 'ac' }, p) : document.createTextNode(p)); });
        else if (L.linhaDeAcordes(ln)) pre.appendChild(h('span', { class: 'ac' }, ln)); else pre.appendChild(document.createTextNode(ln));
        if (i < arr.length - 1) pre.appendChild(document.createTextNode('\n'));
      });
      lbTom.textContent = st ? (st > 0 ? '+' : '') + st + ' semitons' : 'tom original'; salvarBtn.disabled = !st;
    }
    function passo(d) { st = ((st + d + 6) % 12 + 12) % 12 - 6; desenhar(); }
    function auto() { if (rolando) { clearInterval(rolando); rolando = 0; goBtn.textContent = '▶ Rolar'; } else { goBtn.textContent = '■ Parar'; rolando = setInterval(function () { acum += cfg.vel * 0.6; var px = Math.floor(acum); if (px > 0) { acum -= px; var antes = el.scrollTop; el.scrollTop += px; if (el.scrollTop === antes) auto(); } }, 50); } }
    function sv() { store.set('cifras-cfg', cfg); }
    var goBtn = h('button', { class: 'b peq', onclick: auto }, '▶ Rolar'), vel = h('input', { type: 'range', min: 1, max: 10, value: cfg.vel, style: 'width:90px;min-height:30px', oninput: function () { cfg.vel = +vel.value; sv(); } });
    var salvarBtn = h('button', { class: 'b peq', onclick: function () { PP.confirmar('Gravar a cifra no tom novo? O texto antigo será substituído.', function () { c.texto = L.transpor(c.texto, st); st = 0; cifras.salvar(cifras.todas().map(function (x) { return x.id === c.id ? c : x; })); desenhar(); PP.aviso('Salvo no tom novo'); }, 'Gravar'); } }, 'Salvar neste tom');
    var fav = h('button', { class: 'b peq', onclick: function () { c.fav = !c.fav; cifras.salvar(cifras.todas().map(function (x) { return x.id === c.id ? c : x; })); fav.textContent = c.fav ? '★' : '☆'; } }, c.fav ? '★' : '☆');
    acoes.appendChild(fav); acoes.appendChild(h('button', { class: 'b peq', onclick: function () { editar(c, function () { PP.recarregar(); }); } }, 'Editar'));
    acoes.appendChild(h('button', { class: 'b peq perigo', onclick: function () { PP.confirmar('Apagar "' + c.titulo + '"?', function () { cifras.salvar(cifras.todas().filter(function (x) { return x.id !== c.id; })); history.back(); }, 'Apagar'); } }, '🗑'));
    el.appendChild(h('div', { class: 'barra-cifra' }, h('button', { class: 'b peq', onclick: function () { cfg.tam = Math.max(8, cfg.tam - 1); sv(); desenhar(); } }, 'A−'), h('button', { class: 'b peq', onclick: function () { cfg.tam = Math.min(30, cfg.tam + 1); sv(); desenhar(); } }, 'A+'),
      h('button', { class: 'b peq', onclick: function () { passo(-1); } }, 'Tom −'), lbTom, h('button', { class: 'b peq', onclick: function () { passo(1); } }, 'Tom +'), salvarBtn, goBtn, vel));
    if (c.artista) el.appendChild(h('div', { class: 'mut', style: 'margin-bottom:8px' }, c.artista)); el.appendChild(pre); desenhar(); PP.manterTela(true);
    return function () { if (rolando) clearInterval(rolando); };
  }
})();
