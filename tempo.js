/* Tempo: alarme, cronometro e timer */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h, store = PP.store, L = PP.L;
  // estado fica aqui fora para continuar contando quando voce sai da tela (enquanto o app estiver aberto)
  var cron = { ini: 0, acum: 0, rodando: false, voltas: [] };
  var tim = { fim: 0, resta: 0, total: 0, rodando: false };
  var vigia = null;

  function fmt(ms, dec) {
    ms = Math.max(0, ms); var s = Math.floor(ms / 1000), m = Math.floor(s / 60), hh = Math.floor(m / 60);
    return (hh ? hh + ':' : '') + String(m % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + (dec ? '.' + String(Math.floor(ms % 1000 / 10)).padStart(2, '0') : '');
  }
  function restaTimer() { return tim.rodando ? tim.fim - Date.now() : tim.resta; }

  function vigiar() {   // confere o timer mesmo fora da tela de Tempo
    if (vigia) return;
    vigia = setInterval(function () {
      if (tim.rodando && tim.fim - Date.now() <= 0) {
        tim.rodando = false; tim.resta = 0;
        PP.bip(880, 0.5); setTimeout(function () { PP.bip(880, 0.5); }, 700); setTimeout(function () { PP.bip(1100, 0.8); }, 1400);
        PP.aviso('Timer terminou!');
        try { if (window.Notification && Notification.permission === 'granted') new Notification('Timer terminou!'); } catch (e) {}
        PP.manterTela(false);
      }
      if (!tim.rodando && !cron.rodando) { clearInterval(vigia); vigia = null; }
    }, 250);
  }

  PP.tela('tempo', {
    grupo: 'prod', icone: 'tempo', titulo: 'Tempo',
    resumo: function () { return tim.rodando ? 'timer ' + fmt(restaTimer()) : cron.rodando ? 'cronômetro rodando' : 'alarme · cronômetro · timer'; },
    abrir: function (el) {
      var aba = store.get('tempo-aba', 'alarme'), corpo = h('div'), t = null, vis = {};
      var abas = h('div', { class: 'tab2' });
      [['alarme', 'Alarme'], ['cron', 'Cronômetro'], ['timer', 'Timer']].forEach(function (a) {
        abas.appendChild(h('button', { class: 'b' + (aba === a[0] ? ' on' : ''), onclick: function (e) {
          aba = a[0]; store.set('tempo-aba', aba); Array.prototype.forEach.call(abas.children, function (x) { x.classList.toggle('on', x === e.currentTarget); }); desenhar();
        } }, a[1]));
      });
      function mostrar() {
        if (aba === 'cron' && vis.tempo) {
          if (cron.rodando) cron.acum = Date.now() - cron.ini;
          vis.tempo.textContent = fmt(cron.acum, true); vis.go.textContent = cron.rodando ? 'Parar' : 'Iniciar';
        } else if (aba === 'timer' && vis.tempo) {
          vis.tempo.textContent = fmt(restaTimer() + (tim.rodando ? 999 : 0)); vis.go.textContent = tim.rodando ? 'Pausar' : (tim.resta > 0 && tim.resta < tim.total ? 'Continuar' : 'Iniciar');
          if (vis.barra) vis.barra.style.width = (tim.total ? Math.max(0, Math.min(100, 100 - restaTimer() / tim.total * 100)) : 0) + '%';
        }
      }
      function alarme() {
        var ult = store.get('alarme-hora', '07:00'), hora = h('input', { type: 'time', value: ult, style: 'font-size:2rem;text-align:center;min-height:64px' }),
          msg = h('input', { placeholder: 'Nome do alarme (opcional)', value: store.get('alarme-msg', '') });
        function somar(min) { var d = new Date(Date.now() + min * 60000); hora.value = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
        function dados() {
          var p = (hora.value || '').split(':'); if (p.length < 2) { PP.aviso('Escolha o horário.'); return null; }
          store.set('alarme-hora', hora.value); store.set('alarme-msg', msg.value.trim());
          var q = L.proximaOcorrencia(+p[0], +p[1]); q.titulo = msg.value.trim() || 'Alarme P Project'; return q;
        }
        var atalhos = h('div', { class: 'amostras' });
        [['+10 min', 10], ['+30 min', 30], ['+1 h', 60], ['+2 h', 120]].forEach(function (a) { atalhos.appendChild(h('button', { class: 'b peq', onclick: function () { somar(a[1]); } }, a[0])); });
        corpo.appendChild(h('div', { class: 'painel' }, h('label', { class: 'l', style: 'margin-top:0' }, 'Horário'), hora, atalhos, h('label', { class: 'l' }, 'Nome'), msg,
          h('div', { class: 'col', style: 'margin-top:14px' },
            h('button', { class: 'b pri', onclick: function () { var q = dados(); if (q) PP.abrirAgenda(q.titulo, q.data, q.hora, 15); } }, 'Avisar no Google Agenda'),
            h('button', { class: 'b', onclick: function () { var q = dados(); if (q) PP.baixarIcs(q.titulo, q.data, q.hora, 15, 0); } }, 'Baixar arquivo .ics (aviso na hora)'))));
        corpo.appendChild(h('div', { class: 'painel' }, h('b', {}, 'Para um alarme de verdade'), h('p', { class: 'mut peq' }, 'Um app instalado pelo navegador não toca com o celular bloqueado. Use o relógio do aparelho, ou o MacroDroid (Android) com gatilho de horário e ação "tocar alarme"/"tocar som". O botão acima serve para um aviso no calendário.')));
        corpo.appendChild(h('p', { class: 'mut peq' }, 'Isto não é um despertador. O P Project instalado pelo navegador não toca com o app fechado e, neste celular, o atalho para o Relógio não abre. O aviso vai para o calendário (vale para o próximo horário que chegar). Quanto antes do horário ele toca depende da configuração da sua Agenda. Para acordar de manhã, use o alarme do próprio Relógio do Xiaomi.'));
      }
      function cronometro() {
        vis.tempo = h('div', { class: 'grande centro', style: 'margin:14px 0;font-variant-numeric:tabular-nums' }); vis.go = h('button', { class: 'b pri', style: 'flex:2' });
        var vt = h('div');
        function voltas() { vt.textContent = ''; cron.voltas.slice().reverse().forEach(function (v, i) { var n = cron.voltas.length - i, ant = n > 1 ? cron.voltas[n - 2] : 0; vt.appendChild(h('div', { class: 'item' }, h('div', { class: 'tx' }, 'Volta ' + n, h('div', { class: 'sub' }, '+' + fmt(v - ant, true))), h('b', {}, fmt(v, true)))); }); }
        vis.go.onclick = function () { if (cron.rodando) { cron.acum = Date.now() - cron.ini; cron.rodando = false; PP.manterTela(false); } else { cron.ini = Date.now() - cron.acum; cron.rodando = true; PP.manterTela(true); vigiar(); } mostrar(); };
        corpo.appendChild(h('div', { class: 'painel' }, vis.tempo, h('div', { class: 'lin' }, vis.go,
          h('button', { class: 'b', onclick: function () { if (cron.rodando) cron.acum = Date.now() - cron.ini; if (cron.acum) { cron.voltas.push(cron.acum); voltas(); } } }, 'Volta'),
          h('button', { class: 'b', onclick: function () { cron = { ini: 0, acum: 0, rodando: false, voltas: [] }; PP.manterTela(false); desenhar(); } }, 'Zerar')), vt));
        voltas();
      }
      function timer() {
        vis.tempo = h('div', { class: 'grande centro', style: 'margin:14px 0;font-variant-numeric:tabular-nums' }); vis.go = h('button', { class: 'b pri', style: 'flex:2' });
        vis.barra = h('div'); var campo = h('input', { placeholder: 'Outro tempo: 90, 1h30, 45s…', inputmode: 'text', enterkeyhint: 'go' });
        function definir(seg) { tim.rodando = false; tim.total = seg * 1000; tim.resta = tim.total; mostrar(); }
        function iniciar() {
          if (tim.rodando) { tim.resta = tim.fim - Date.now(); tim.rodando = false; PP.manterTela(false); }
          else {
            if (!tim.resta) { PP.aviso('Escolha um tempo primeiro.'); return; }
            tim.fim = Date.now() + tim.resta; tim.rodando = true; PP.manterTela(true); vigiar();
            try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
          }
          mostrar();
        }
        vis.go.onclick = iniciar;
        var pre = h('div', { class: 'amostras', style: 'justify-content:center' });
        [1, 3, 5, 10, 15, 25, 30, 45, 60].forEach(function (m) { pre.appendChild(h('button', { class: 'b peq', onclick: function () { definir(m * 60); } }, m < 60 ? m + ' min' : '1 h')); });
        campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var s = L.parseDuracao(campo.value); if (s) { definir(s); campo.value = ''; campo.blur(); } else PP.aviso('Não entendi. Exemplos: 25, 1h30, 45s'); } });
        corpo.appendChild(h('div', { class: 'painel' }, vis.tempo, h('div', { class: 'progresso' }, vis.barra), h('div', { class: 'lin' }, vis.go,
          h('button', { class: 'b', onclick: function () { tim.rodando = false; tim.resta = tim.total; PP.manterTela(false); mostrar(); } }, 'Zerar')), pre, h('div', { style: 'margin-top:10px' }, campo),
          h('button', { class: 'b', style: 'width:100%;margin-top:10px', onclick: function () { var s = Math.round(restaTimer() / 1000); if (s < 60) { PP.aviso('Escolha um tempo de pelo menos 1 minuto.'); return; } PP.avisarEm(s, 'Timer do P Project'); } }, 'Avisar no Google Agenda quando acabar (toca com o app fechado)')));
        var carga = h('input', { type: 'number', min: 1, max: 600, value: store.get('carga-min', 90), inputmode: 'numeric' });
        corpo.appendChild(h('div', { class: 'painel' }, h('h2', { class: 'sec' }, 'Timer de carga'),
          h('div', { class: 'mut peq' }, 'Colocou o celular para carregar? Diga em quantos minutos ele costuma encher. O Google Agenda avisa quando acabar, mesmo com o app fechado.'),
          h('label', { class: 'l' }, 'Minutos até carregar'), carga,
          h('button', { class: 'b pri', style: 'width:100%;margin-top:10px', onclick: function () {
            var m = Math.max(1, Math.min(600, +carga.value || 90)); store.set('carga-min', m); PP.avisarEm(m * 60, 'Celular carregado? Tire da tomada');
          } }, 'Avisar quando carregar'),
          h('div', { class: 'mut peq', style: 'margin-top:8px' }, 'Isso é um aviso por tempo, não mede a bateria. Para tocar exatamente em 100% (ou na % que você quiser), use o app MacroDroid: veja o LEIA-ME.')));
      }
      function desenhar() {
        corpo.textContent = ''; vis = {};
        if (aba === 'alarme') alarme(); else if (aba === 'cron') cronometro(); else timer();
        mostrar();
      }
      el.appendChild(abas); el.appendChild(corpo);
      if (cron.rodando || tim.rodando) PP.manterTela(true);
      desenhar(); t = setInterval(mostrar, 100);
      return function () { clearInterval(t); };
    }
  });
})();
