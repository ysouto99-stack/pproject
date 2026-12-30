/* Midia: ditado, gravacao de audio, foto reduzida, urls de blobs */
(function () {
  'use strict';
  var PP = window.PP, h = PP.h;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  // ---- ditado (fala -> texto). Depende do navegador; no app instalado pode nao funcionar ----
  function ditar(onTexto, onFim) {
    if (!SR) { PP.aviso('Ditado não funciona aqui. Use o microfone do teclado.'); if (onFim) onFim(); return null; }
    var r = new SR(), fim = false;
    r.lang = 'pt-BR'; r.continuous = false; r.interimResults = false;
    function acabar() { if (fim) return; fim = true; if (onFim) onFim(); }
    r.onresult = function (e) { var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript; if (t) onTexto(t.trim()); };
    r.onerror = function (e) {
      var er = e && e.error;
      if (er === 'not-allowed' || er === 'service-not-allowed') PP.aviso('Microfone bloqueado neste app. Use o microfone do teclado.');
      else if (er === 'no-speech') PP.aviso('Não ouvi nada.');
      else if (er !== 'aborted') PP.aviso('Ditado falhou (' + er + '). Use o microfone do teclado.');
      acabar();
    };
    r.onend = acabar;
    try { r.start(); } catch (e) { PP.aviso('Ditado não iniciou. Use o microfone do teclado.'); acabar(); return null; }
    return { parar: function () { try { r.stop(); } catch (e) {} } };
  }

  // ---- gravacao de audio ----
  function gravar(onBlob, onFim) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      PP.aviso('Gravação não funciona neste navegador.'); if (onFim) onFim(); return null;
    }
    var ctl = { parar: function () { ctl._parar = true; if (ctl.rec && ctl.rec.state !== 'inactive') ctl.rec.stop(); } };
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var partes = [], rec = new MediaRecorder(stream); ctl.rec = rec;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        if (partes.length) onBlob(new Blob(partes, { type: rec.mimeType || partes[0].type || 'audio/webm' }));
        if (onFim) onFim();
      };
      rec.start();
      if (ctl._parar) rec.stop();
    }).catch(function () { PP.aviso('Microfone bloqueado ou indisponível.'); if (onFim) onFim(); });
    return ctl;
  }

  // botoes [ditar] [gravar] ligados a um textarea; onAudio(blob) recebe a gravacao
  function botoes(area, onAudio) {
    var bd = h('button', { class: 'b peq', type: 'button' }, 'ditar'), bg = h('button', { class: 'b peq', type: 'button' }, 'gravar'), cd = null, cg = null;
    bd.addEventListener('click', function () {
      if (cd) { cd.parar(); return; }
      bd.textContent = 'parar'; bd.classList.add('on');
      cd = ditar(function (t) { area.value = (area.value && !/\s$/.test(area.value) ? area.value + ' ' : area.value) + t; area.dispatchEvent(new Event('input', { bubbles: true })); area.dispatchEvent(new Event('change', { bubbles: true })); },
        function () { cd = null; bd.textContent = 'ditar'; bd.classList.remove('on'); });
      if (!cd) { bd.textContent = 'ditar'; bd.classList.remove('on'); }
    });
    bg.addEventListener('click', function () {
      if (cg) { cg.parar(); return; }
      bg.textContent = 'parar gravação'; bg.classList.add('on');
      cg = gravar(onAudio, function () { cg = null; bg.textContent = 'gravar'; bg.classList.remove('on'); });
      if (!cg) { bg.textContent = 'gravar'; bg.classList.remove('on'); }
    });
    return h('div', { class: 'lin', style: 'gap:8px;flex-wrap:wrap' }, bd, bg);
  }

  // ---- foto: reduz e devolve Blob JPEG ----
  function reduzir(arquivo, max, q) {
    max = max || 1000; q = q || 0.75;
    return new Promise(function (ok, erro) {
      var url = URL.createObjectURL(arquivo), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, hh = img.naturalHeight, f = Math.min(1, max / Math.max(w, hh)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(hh * f));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok(b) : erro(new Error('canvas')); }, 'image/jpeg', q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('imagem')); };
      img.src = url;
    });
  }

  // elemento <img>/<audio> carregado do IndexedDB
  function elemento(id, tipo) {
    var el = h(tipo === 'audio' ? 'audio' : 'img', tipo === 'audio' ? { controls: 'controls', style: 'width:100%' } : { style: 'width:100%;display:block' });
    PP.arq.blobGet(id).then(function (b) { if (b) el.src = URL.createObjectURL(b); else el.replaceWith(h('div', { class: 'sub mut' }, 'arquivo não encontrado neste aparelho')); });
    return el;
  }

  PP.voz = { ditar: ditar, gravar: gravar, botoes: botoes, suportaDitado: !!SR };
  PP.foto = { reduzir: reduzir };
  PP.midia = { elemento: elemento };
})();
