/* =========================================
   ACESSIBILIDADE: tema, tamanho da letra e leitura em voz alta
   Funciona em todas as páginas e guarda as escolhas no aparelho.
   ========================================= */
(function () {
    var raiz = document.documentElement;
    var CHAVE = 'vozver-acessibilidade';
    var FONTE_MAX = 3;

    /* Textos da barra: em inglês nas páginas com lang="en", senão em português */
    var ingles = (raiz.lang || '').indexOf('en') === 0;
    var TEXTOS = ingles ? {
        regiao: 'Accessibility settings',
        menos: 'Decrease text size',
        mais: 'Increase text size',
        ler: 'Read the page',
        parar: 'Stop reading',
        claro: 'Light mode',
        escuro: 'Dark mode',
        voz: 'en-US'
    } : {
        regiao: 'Ajustes de acessibilidade',
        menos: 'Diminuir letras',
        mais: 'Aumentar letras',
        ler: 'Ler a tela',
        parar: 'Parar leitura',
        claro: 'Modo claro',
        escuro: 'Modo escuro',
        voz: 'pt-BR'
    };

    function lerPrefs() {
        try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; }
        catch (e) { return {}; }
    }

    function salvarPrefs() {
        try { localStorage.setItem(CHAVE, JSON.stringify(prefs)); }
        catch (e) { /* sem armazenamento: a escolha vale só nesta página */ }
    }

    var prefs = lerPrefs();

    /* Aplica na hora (antes de a página aparecer) para não piscar o tema */
    function aplicar() {
        if (prefs.tema) raiz.setAttribute('data-tema', prefs.tema);
        else raiz.removeAttribute('data-tema');

        if (prefs.fonte) raiz.setAttribute('data-fonte', prefs.fonte);
        else raiz.removeAttribute('data-fonte');
    }
    aplicar();

    function temaAtual() {
        if (prefs.tema) return prefs.tema;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
    }

    document.addEventListener('DOMContentLoaded', function () {

        /* ---------- Cria a barra ---------- */
        var barra = document.createElement('div');
        barra.className = 'barra-acessibilidade';
        barra.setAttribute('role', 'region');
        barra.setAttribute('aria-label', TEXTOS.regiao);
        barra.innerHTML =
            '<button type="button" id="acess-tema"></button>' +
            '<button type="button" id="acess-menos" aria-label="' + TEXTOS.menos + '">A−</button>' +
            '<button type="button" id="acess-mais" aria-label="' + TEXTOS.mais + '">A+</button>' +
            '<button type="button" id="acess-ler" aria-pressed="false">' + TEXTOS.ler + '</button>';
        document.body.appendChild(barra);

        var btnTema = document.getElementById('acess-tema');
        var btnMenos = document.getElementById('acess-menos');
        var btnMais = document.getElementById('acess-mais');
        var btnLer = document.getElementById('acess-ler');

        /* ---------- Tema ---------- */
        function atualizarTema() {
            btnTema.textContent = temaAtual() === 'escuro' ? TEXTOS.claro : TEXTOS.escuro;
        }

        btnTema.addEventListener('click', function () {
            prefs.tema = temaAtual() === 'escuro' ? 'claro' : 'escuro';
            salvarPrefs();
            aplicar();
            atualizarTema();
        });

        /* ---------- Tamanho da letra ---------- */
        function atualizarFonte() {
            var nivel = Number(prefs.fonte) || 0;
            btnMenos.disabled = nivel <= 0;
            btnMais.disabled = nivel >= FONTE_MAX;
        }

        function mudarFonte(passo) {
            var nivel = (Number(prefs.fonte) || 0) + passo;
            nivel = Math.max(0, Math.min(FONTE_MAX, nivel));
            prefs.fonte = nivel === 0 ? null : String(nivel);
            salvarPrefs();
            aplicar();
            atualizarFonte();
        }

        btnMenos.addEventListener('click', function () { mudarFonte(-1); });
        btnMais.addEventListener('click', function () { mudarFonte(1); });

        /* ---------- Ler a tela ---------- */
        if (!('speechSynthesis' in window)) {
            btnLer.hidden = true; /* navegador sem voz: esconde o botão */
        }

        var lendo = false;

        function textoDaPagina() {
            var partes = [];
            var filhos = document.body.children;
            for (var i = 0; i < filhos.length; i++) {
                var el = filhos[i];
                if (el.matches('header, footer, nav, script, style, .pular, .barra-acessibilidade')) continue;
                partes.push(el.innerText);
            }
            return partes.join('\n');
        }

        function parar() {
            window.speechSynthesis.cancel();
            lendo = false;
            btnLer.setAttribute('aria-pressed', 'false');
            btnLer.textContent = TEXTOS.ler;
        }

        function comecar() {
            /* Quebra em frases: o Chrome corta textos muito longos */
            var frases = (textoDaPagina().match(/[^.!?\n]+[.!?]*/g) || [])
                .map(function (f) { return f.trim(); })
                .filter(Boolean);

            if (!frases.length) return;

            lendo = true;
            btnLer.setAttribute('aria-pressed', 'true');
            btnLer.textContent = TEXTOS.parar;

            frases.forEach(function (frase, i) {
                var fala = new SpeechSynthesisUtterance(frase);
                fala.lang = TEXTOS.voz;
                if (i === frases.length - 1) fala.onend = parar;
                window.speechSynthesis.speak(fala);
            });
        }

        btnLer.addEventListener('click', function () {
            if (lendo) parar(); else comecar();
        });

        window.addEventListener('pagehide', function () {
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        });

        atualizarTema();
        atualizarFonte();
    });
})();