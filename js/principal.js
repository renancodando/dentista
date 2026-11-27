(() => {
  'use strict';

  const WHATSAPP_CLINICA = '5511999999999'; // RNCWEB · troca pelo número real antes de publicar
  const raiz = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ponteiroFino = matchMedia('(pointer: fine)').matches;
  const limitar = (v, min, max) => Math.min(Math.max(v, min), max);

  const ano = $('[data-ano]');
  if (ano) ano.textContent = new Date().getFullYear();

  function dividirTitulos() {
    $$('[data-dividir]').forEach((el) => {
      const palavras = el.textContent.trim().split(/\s+/);
      el.setAttribute('aria-label', palavras.join(' '));
      el.innerHTML = palavras
        .map((p, i) => `<span class="palavra" aria-hidden="true"><span style="--i:${i}">${p}</span></span>`)
        .join(' ');
    });
  }

  function iniciarRevelacoes() {
    const alvos = $$('[data-revelar], [data-dividir]');
    if (!('IntersectionObserver' in window)) return alvos.forEach((el) => el.classList.add('visivel'));
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('visivel');
        obs.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    alvos.forEach((el) => obs.observe(el));
  }

  function iniciarContadores() {
    const formatar = (n, milhar) => (milhar ? n.toLocaleString('pt-BR') : String(n));
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach(({ isIntersecting, target: el }) => {
        if (!isIntersecting) return;
        obs.unobserve(el);
        const alvo = +el.dataset.contar;
        const pre = el.dataset.prefixo || '';
        const suf = el.dataset.sufixo || '';
        const milhar = 'milhar' in el.dataset;
        if (reduzMovimento) return void (el.textContent = pre + formatar(alvo, milhar) + suf);
        const duracao = 2200;
        const t0 = performance.now();
        const passo = (t) => {
          const p = Math.min((t - t0) / duracao, 1);
          const suave = 1 - Math.pow(1 - p, 4);
          el.textContent = pre + formatar(Math.round(alvo * suave), milhar) + suf;
          if (p < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      });
    }, { threshold: 0.6 });
    $$('[data-contar]').forEach((el) => obs.observe(el));
  }

  // um único listener de scroll, tudo agrupado no mesmo frame
  function iniciarRolagem() {
    const topo = $('.topo');
    const whats = $('.whats-flutuante');
    const jornada = $('.jornada');
    let ultimoY = 0;
    let agendado = false;

    const atualizar = () => {
      agendado = false;
      const y = scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      raiz.style.setProperty('--progresso', max > 0 ? (y / max).toFixed(4) : 0);
      topo.classList.toggle('topo--rolado', y > 30);
      topo.classList.toggle('topo--oculto', y > 500 && y > ultimoY + 4 && !raiz.classList.contains('menu-aberto'));
      if (y < ultimoY - 4) topo.classList.remove('topo--oculto');
      whats.classList.toggle('visivel', y > innerHeight * 0.6);
      if (jornada) {
        const r = jornada.getBoundingClientRect();
        jornada.style.setProperty('--jornada', limitar((innerHeight * 0.7 - r.top) / r.height, 0, 1).toFixed(3));
      }
      ultimoY = y;
    };
    addEventListener('scroll', () => { if (!agendado) { agendado = true; requestAnimationFrame(atualizar); } }, { passive: true });
    atualizar();
  }

  function iniciarNavegacao() {
    const nav = $('.navegacao');
    const indicador = $('.navegacao__indicador');
    const links = $$('.navegacao__link');
    const secoes = links.map((l) => $(l.getAttribute('href'))).filter(Boolean);

    const mover = (link) => {
      if (!link || !nav.offsetParent) return;
      const n = nav.getBoundingClientRect();
      const r = link.getBoundingClientRect();
      indicador.style.setProperty('--ind-x', `${r.left - n.left}px`);
      indicador.style.setProperty('--ind-l', `${r.width}px`);
    };
    const ativar = (id) => {
      const link = links.find((l) => l.getAttribute('href') === `#${id}`);
      if (!link) return;
      links.forEach((l) => l.classList.toggle('ativo', l === link));
      mover(link);
    };

    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => e.isIntersecting && ativar(e.target.id));
    }, { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach((s) => obs.observe(s));
    // contato vive dentro de depoimentos, então precisa de observação própria
    const contato = $('#contato');
    if (contato) new IntersectionObserver(([e]) => e.isIntersecting && ativar('contato'), { threshold: 0.6 }).observe(contato);

    links.forEach((l) => l.addEventListener('mouseenter', () => mover(l)));
    nav.addEventListener('mouseleave', () => mover($('.navegacao__link.ativo')));
    addEventListener('resize', () => mover($('.navegacao__link.ativo')));
    document.fonts?.ready.then(() => mover($('.navegacao__link.ativo')));
  }

  function iniciarMenuMovel() {
    const botao = $('.hamburguer');
    const menu = $('#menu-movel');
    const alternar = (abrir = !raiz.classList.contains('menu-aberto')) => {
      raiz.classList.toggle('menu-aberto', abrir);
      botao.setAttribute('aria-expanded', abrir);
      botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
      menu.setAttribute('aria-hidden', !abrir);
      menu.inert = !abrir;
    };
    menu.inert = true;
    botao.addEventListener('click', () => alternar());
    $$('a', menu).forEach((a) => a.addEventListener('click', () => alternar(false)));
    addEventListener('keydown', (e) => e.key === 'Escape' && alternar(false));
    matchMedia('(min-width: 1101px)').addEventListener('change', (m) => m.matches && alternar(false));
  }

  function iniciarParallax() {
    const heroi = $('.heroi');
    const camadas = $$('[data-profundidade]', heroi);
    let alvoX = 0, alvoY = 0, x = 0, y = 0, ativo = false, quadro;

    const loop = () => {
      x += (alvoX - x) * 0.07;
      y += (alvoY - y) * 0.07;
      camadas.forEach((c) => {
        const p = +c.dataset.profundidade;
        c.style.setProperty('--px', `${(x * p).toFixed(2)}px`);
        c.style.setProperty('--py', `${(y * p).toFixed(2)}px`);
      });
      quadro = Math.abs(alvoX - x) + Math.abs(alvoY - y) > 0.001 ? requestAnimationFrame(loop) : null;
    };
    const acordar = () => { if (!quadro && ativo) quadro = requestAnimationFrame(loop); };

    new IntersectionObserver(([e]) => { ativo = e.isIntersecting; }).observe(heroi);

    if (ponteiroFino) {
      heroi.addEventListener('pointermove', (e) => {
        alvoX = (e.clientX / innerWidth - 0.5) * 2;
        alvoY = (e.clientY / innerHeight - 0.5) * 2;
        acordar();
      });
      heroi.addEventListener('pointerleave', () => { alvoX = alvoY = 0; acordar(); });
    } else if (typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) {
      addEventListener('deviceorientation', (e) => {
        if (e.gamma == null) return;
        alvoX = limitar(e.gamma / 30, -1, 1);
        alvoY = limitar((e.beta - 45) / 30, -1, 1);
        acordar();
      }, { passive: true });
    }
  }

  function iniciarParticulas() {
    const canvas = $('.heroi__particulas');
    const ctx = canvas.getContext('2d');
    let larg, alt, particulas = [], visivel = true, quadro;

    const dimensionar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      larg = canvas.offsetWidth; alt = canvas.offsetHeight;
      canvas.width = larg * dpr; canvas.height = alt * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const total = Math.round(limitar(larg * alt / 22000, 18, 60));
      particulas = Array.from({ length: total }, () => ({
        x: Math.random() * larg,
        y: Math.random() * alt,
        r: Math.random() * 1.8 + 0.4,
        vy: -(Math.random() * 0.25 + 0.05),
        vx: (Math.random() - 0.5) * 0.15,
        fase: Math.random() * Math.PI * 2,
      }));
    };

    const desenhar = (t) => {
      ctx.clearRect(0, 0, larg, alt);
      for (const p of particulas) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -10) { p.y = alt + 10; p.x = Math.random() * larg; }
        const a = 0.25 + Math.sin(t / 900 + p.fase) * 0.25 + 0.25;
        ctx.beginPath();
        ctx.fillStyle = `rgba(201, 160, 92, ${a.toFixed(3)})`;
        ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(255, 226, 170, .9)';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      quadro = visivel && !document.hidden ? requestAnimationFrame(desenhar) : null;
    };
    const retomar = () => { if (!quadro && visivel && !document.hidden) quadro = requestAnimationFrame(desenhar); };

    dimensionar();
    new ResizeObserver(dimensionar).observe(canvas);
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; retomar(); }).observe(canvas);
    document.addEventListener('visibilitychange', retomar);
  }

  function iniciarInclinacao() {
    $$('[data-inclinar]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${((px - 0.5) * 12).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${((0.5 - py) * 10).toFixed(2)}deg`);
        el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  function iniciarMagneticos() {
    $$('[data-magnetico]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1)}px`);
        el.style.setProperty('--my', `${((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1)}px`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mx', '0px');
        el.style.setProperty('--my', '0px');
      });
    });
  }

  function iniciarCursor() {
    const cursor = $('.cursor');
    let mx = -100, my = -100, ax = -100, ay = -100;
    addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      cursor.style.setProperty('--cx', `${mx}px`);
      cursor.style.setProperty('--cy', `${my}px`);
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('cursor--ativo', !!e.target.closest('a, button, select, input, [data-inclinar]'));
    });
    const seguir = () => {
      ax += (mx - ax) * 0.18; ay += (my - ay) * 0.18;
      cursor.style.setProperty('--ax', `${ax.toFixed(1)}px`);
      cursor.style.setProperty('--ay', `${ay.toFixed(1)}px`);
      requestAnimationFrame(seguir);
    };
    requestAnimationFrame(seguir);
  }

  function iniciarLetreiro() {
    const trilho = $('.faixa__trilho');
    [...trilho.children].forEach((li) => {
      const copia = li.cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      trilho.append(copia);
    });
  }

  function iniciarCarrossel() {
    const trilho = $('.carrossel');
    const itens = $$('.depoimento', trilho);
    const pontos = $('.carrossel__pontos');
    let indice = 0, timer;

    const passo = () => itens[1].offsetLeft - itens[0].offsetLeft;
    const porTela = () => Math.max(1, Math.round(trilho.clientWidth / passo()));
    const maxIndice = () => Math.max(0, itens.length - porTela());

    const montarPontos = () => {
      pontos.innerHTML = '';
      for (let i = 0; i <= maxIndice(); i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.tabIndex = -1;
        b.addEventListener('click', () => irPara(i));
        pontos.append(b);
      }
      marcar();
    };
    const marcar = () => [...pontos.children].forEach((b, i) => b.classList.toggle('ativo', i === indice));
    const irPara = (i) => {
      const max = maxIndice();
      indice = i > max ? 0 : i < 0 ? max : i;
      trilho.scrollTo({ left: indice * passo(), behavior: reduzMovimento ? 'auto' : 'smooth' });
      marcar();
    };

    $('[data-carrossel="anterior"]').addEventListener('click', () => { irPara(indice - 1); reiniciar(); });
    $('[data-carrossel="proximo"]').addEventListener('click', () => { irPara(indice + 1); reiniciar(); });
    trilho.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); irPara(indice + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(indice - 1); }
    });

    let rolagemTimer;
    trilho.addEventListener('scroll', () => {
      clearTimeout(rolagemTimer);
      rolagemTimer = setTimeout(() => {
        indice = limitar(Math.round(trilho.scrollLeft / passo()), 0, maxIndice());
        marcar();
      }, 80);
    }, { passive: true });

    const reiniciar = () => {
      clearInterval(timer);
      if (!reduzMovimento) timer = setInterval(() => irPara(indice + 1), 6000);
    };
    ['pointerenter', 'focusin', 'touchstart'].forEach((ev) => trilho.addEventListener(ev, () => clearInterval(timer), { passive: true }));
    ['pointerleave', 'focusout'].forEach((ev) => trilho.addEventListener(ev, reiniciar));

    new ResizeObserver(montarPontos).observe(trilho);
    reiniciar();
  }

  function iniciarFormulario() {
    const form = $('.formulario');
    const aviso = $('.formulario__aviso', form);
    const { nome, whatsapp, tratamento } = form.elements;

    whatsapp.addEventListener('input', () => {
      const d = whatsapp.value.replace(/\D/g, '').slice(0, 11);
      whatsapp.value = d.length > 10
        ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3')
        : d.replace(/(\d{2})(\d{0,4})(\d{0,4})/, (_, a, b, c) => `(${a}${b ? ') ' + b : ''}${c ? '-' + c : ''}`).replace(/^\($/, '');
    });

    const regras = [
      [nome, () => nome.value.trim().split(/\s+/).length >= 2 && nome.value.trim().length >= 5],
      [whatsapp, () => /^\d{10,11}$/.test(whatsapp.value.replace(/\D/g, ''))],
      [tratamento, () => !!tratamento.value],
    ];
    regras.forEach(([campo]) => {
      const evento = campo.tagName === 'SELECT' ? 'change' : 'input';
      campo.addEventListener(evento, () => campo.closest('.campo').classList.remove('invalido'));
    });

    $$('[data-tratamento]').forEach((a) => a.addEventListener('click', () => {
      tratamento.value = a.dataset.tratamento;
      setTimeout(() => nome.focus({ preventScroll: true }), 900);
    }));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let primeiroErro = null;
      regras.forEach(([campo, valido]) => {
        const caixa = campo.closest('.campo');
        caixa.classList.remove('invalido');
        if (!valido()) {
          void caixa.offsetWidth;
          caixa.classList.add('invalido');
          primeiroErro ??= campo;
        }
      });
      if (primeiroErro) return primeiroErro.focus();

      const mensagem = `Olá! Me chamo ${nome.value.trim()} e gostaria de agendar uma avaliação de ${tratamento.value}. Meu WhatsApp: ${whatsapp.value}.`;
      aviso.textContent = 'Perfeito! Abrindo o WhatsApp para confirmar seu horário…';
      window.open(`https://wa.me/${WHATSAPP_CLINICA}?text=${encodeURIComponent(mensagem)}`, '_blank', 'noopener');
      form.reset();
    });
  }

  function iniciar() {
    dividirTitulos();
    iniciarRolagem();
    iniciarNavegacao();
    iniciarMenuMovel();
    iniciarLetreiro();
    iniciarCarrossel();
    iniciarContadores();
    iniciarFormulario();
    if (!reduzMovimento) {
      iniciarParallax();
      iniciarParticulas();
      if (ponteiroFino) {
        iniciarInclinacao();
        iniciarMagneticos();
        iniciarCursor();
      }
    }

    let liberado = false;
    const liberar = () => {
      if (liberado) return;
      liberado = true;
      raiz.classList.add('carregado');
      setTimeout(iniciarRevelacoes, reduzMovimento ? 0 : 350);
    };
    const espera = reduzMovimento ? 0 : 1500;
    const t0 = performance.now();
    const aoCarregar = () => setTimeout(liberar, Math.max(0, espera - (performance.now() - t0)));
    document.readyState === 'complete' ? aoCarregar() : addEventListener('load', aoCarregar, { once: true });
    setTimeout(liberar, 3500);
  }

  iniciar();
})();
