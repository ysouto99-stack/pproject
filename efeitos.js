/* Efeitos visuais (estilo terminal). Cada um liga/desliga e tem intensidade. Carrega logo depois do tema. */
(function () {
  'use strict';
  var L = window.PPL, corr = { cor: '#00ff66', fundo: '#000000' }, matrix = null, bootFeito = false;

  // lista usada pela tela de Efeitos
  var INFO = [
    { k: 'crt', nome: 'Linhas de monitor antigo (CRT)', desc: 'Linhas finas sobre a tela e um brilho leve no texto.', custo: 'leve' },
    { k: 'matrix', nome: 'Chuva de caracteres (Matrix)', desc: 'Letras caindo no fundo, atrás dos cartões.', custo: 'gasta bateria' },
    { k: 'glitch', nome: 'Glitch nos títulos', desc: 'De vez em quando o título treme e separa as cores.', custo: 'leve' },
    { k: 'flicker', nome: 'Tela piscando', desc: 'Pequenas variações de brilho, como um monitor velho.', custo: 'leve' },
    { k: 'grain', nome: 'Ruído de filme (grain)', desc: 'Granulado fino sobre toda a tela.', custo: 'médio' },
    { k: 'vinheta', nome: 'Vinheta', desc: 'As bordas da tela escurecem.', custo: 'leve' },
    { k: 'neon', nome: 'Brilho neon pulsando', desc: 'Os cartões e painéis brilham na cor de destaque.', custo: 'médio' },
    { k: 'varredura', nome: 'Varredura', desc: 'Uma faixa de luz que desce pela tela.', custo: 'leve' },
    { k: 'cursor', nome: 'Cursor piscando', desc: 'Um cursor ▮ piscando depois dos títulos.', custo: 'leve', semValor: true },
    { k: 'boot', nome: 'Abertura estilo boot', desc: 'Ao abrir o app aparecem linhas de texto de inicialização (toque para pular).', custo: 'leve', semValor: true }
  ];
  var reduz = function () { try { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  function criar(id) {
    var e = document.getElementById(id);
    if (!e) { e = document.createElement('div'); e.id = id; e.setAttribute('aria-hidden', 'true'); document.body.appendChild(e); }
    return e;
  }
  function ruido() {   // textura de granulado gerada uma vez
    if (ruido.url) return ruido.url;
    var c = document.createElement('canvas'); c.width = c.height = 110; var x = c.getContext('2d'), d = x.createImageData(110, 110);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return (ruido.url = c.toDataURL());
  }

  // ---------- chuva de caracteres ----------
  function chuva(ligar, intens) {
    if (!ligar) { if (matrix) { cancelAnimationFrame(matrix.raf); matrix.cv.remove(); window.removeEventListener('resize', matrix.redim); matrix = null; } return; }
    if (!matrix) {
      var cv = document.createElement('canvas'); cv.id = 'fx-matrix'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild);
      matrix = { cv: cv, ctx: cv.getContext('2d'), tam: 16, gotas: [], ult: 0, raf: 0 };
      matrix.redim = function () {
        cv.width = window.innerWidth; cv.height = window.innerHeight; var n = Math.ceil(cv.width / matrix.tam);
        matrix.gotas = []; for (var i = 0; i < n; i++) matrix.gotas.push(Math.random() * -40);
        matrix.ctx.fillStyle = corr.fundo; matrix.ctx.fillRect(0, 0, cv.width, cv.height);
      };
      window.addEventListener('resize', matrix.redim); matrix.redim();
      var letras = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789ABCDEFZ<>/\\+=*';
      var quadro = function (t) {
        matrix.raf = requestAnimationFrame(quadro);
        if (document.hidden || t - matrix.ult < 60) return; matrix.ult = t;
        var x = matrix.ctx, c = matrix.cv, tam = matrix.tam, rgb = L.hexParaRgb(corr.fundo) || [0, 0, 0];
        x.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.14)'; x.fillRect(0, 0, c.width, c.height);
        x.fillStyle = corr.cor; x.font = tam + 'px monospace';
        for (var i = 0; i < matrix.gotas.length; i++) {
          var y = matrix.gotas[i] * tam;
          if (y > 0) x.fillText(letras.charAt(Math.floor(Math.random() * letras.length)), i * tam, y);
          if (y > c.height && Math.random() > 0.975) matrix.gotas[i] = 0;
          matrix.gotas[i] += 1;
        }
      };
      matrix.raf = requestAnimationFrame(quadro);
    }
    matrix.cv.style.opacity = String(Math.max(0.05, Math.min(1, intens / 100 * 0.9)));
  }

  // ---------- abertura estilo boot ----------
  function boot() {
    if (bootFeito) return; bootFeito = true;
    try { if (sessionStorage.getItem('pp:boot')) return; sessionStorage.setItem('pp:boot', '1'); } catch (e) {}
    var ov = document.createElement('div'); ov.id = 'fx-boot'; var pre = document.createElement('pre'); ov.appendChild(pre); document.body.appendChild(ov);
    var linhas = ['P PROJECT v3', '', '> iniciando módulos .......... ok', '> carregando tema ............. ok', '> lendo dados locais .......... ok', '> verificando arquivos ........ ok', '', '> pronto_'], txt = '', li = 0, ch = 0, parou = false;
    function fim() { if (parou) return; parou = true; ov.classList.add('sai'); setTimeout(function () { ov.remove(); }, 350); }
    ov.addEventListener('click', fim);
    (function passo() {
      if (parou) return;
      if (li >= linhas.length) { setTimeout(fim, 450); return; }
      var l = linhas[li]; ch += 2;
      if (ch >= l.length) { txt += l + '\n'; li++; ch = 0; pre.textContent = txt; setTimeout(passo, 90); }
      else { pre.textContent = txt + l.slice(0, ch) + '█'; setTimeout(passo, 16); }
    })();
  }

  function aplicar(c) {
    var b = document.body; if (!b) return;
    var fx = L.fxNormalizar(c.fx), r = document.documentElement.style;
    corr.cor = c.acento; corr.fundo = c.fundo;
    var v = function (k) { return fx[k].v / 100; };
    r.setProperty('--fxc', v('crt')); r.setProperty('--fxg', (fx.glitch.v / 50).toFixed(2)); r.setProperty('--fxf', v('flicker'));
    r.setProperty('--fxr', v('grain')); r.setProperty('--fxv', v('vinheta')); r.setProperty('--fxn', v('neon')); r.setProperty('--fxs', v('varredura'));
    var mov = reduz() && !c.forcarMovimento;   // celular com "remover animacoes": efeitos de movimento ficam parados
    b.classList.toggle('fx-forcar', !!c.forcarMovimento);
    ['crt', 'glitch', 'flicker', 'grain', 'vinheta', 'neon'].forEach(function (k) { b.classList.toggle('fx-' + k, fx[k].on); });
    b.classList.toggle('fx-scan', fx.varredura.on); b.classList.toggle('fx-cursor', fx.cursor.on);
    if (fx.grain.on) { criar('fx-grain').style.backgroundImage = 'url(' + ruido() + ')'; }
    if (fx.vinheta.on) criar('fx-vig'); if (fx.varredura.on) criar('fx-scan');
    b.classList.toggle('fx-matrix-on', fx.matrix.on && !mov);
    chuva(fx.matrix.on && !mov, fx.matrix.v);
    if (fx.boot.on) boot();
  }
  window.PPFX = { INFO: INFO, aplicar: aplicar, movimentoReduzido: reduz };
  if (window.PPT) aplicar(PPT.ler());
})();
