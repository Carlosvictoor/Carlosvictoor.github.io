/**
 * =============================================================================
 *  effects.js — INTERATIVIDADE E ANIMAÇÕES DA INTERFACE
 * =============================================================================
 *  Tudo que reage ao usuário (o fundo animado fica separado, em space.js):
 *    • Digitação no subtítulo, navbar/scroll, menu mobile, link ativo
 *    • Entrada dos elementos ao rolar, filtro de projetos, formulário
 *    • Tilt 3D nos cards, botões magnéticos, brilho que segue o cursor
 *    • Números que contam e textos que "decodificam"
 *
 *  Cada função `initX` liga UM comportamento e é independente das outras:
 *  se uma quebrar ou for removida, o resto continua funcionando.
 * =============================================================================
 */
(function (App) {
  "use strict";

  const { qs, qsa, prefersReducedMotion, canHover } = App.utils;
  const data = App.data;

  // Constantes nomeadas no lugar de "números mágicos" espalhados pelo código.
  const NAV_SCROLL_OFFSET = 30; // px rolados até a navbar ganhar fundo
  const BACK_TO_TOP_OFFSET = 600; // px rolados até o botão "topo" aparecer
  const TYPE_SPEED = 80; // ms por letra digitada
  const DELETE_SPEED = 40; // ms por letra apagada
  const WORD_PAUSE = 1600; // ms parado com a frase completa
  const TYPING_START_DELAY = 1500; // ms: começa a digitar depois do warp
  const REVEAL_STAGGER = 80; // ms de atraso entre elementos vizinhos
  const TILT_MAX = 10; // graus máximos de inclinação dos cards
  const MAGNET_STRENGTH = 0.3; // quanto o botão segue o cursor (0–1)
  const CURSOR_EASING = 0.12; // suavidade do brilho do cursor (0–1)
  const COUNT_DURATION = 1400; // ms da contagem dos números
  const SCRAMBLE_DURATION = 900; // ms da decodificação dos textos
  const HERO_SCRAMBLE_DELAY = 1100; // ms: sincronizado com a entrada do hero
  const SCRAMBLE_CHARS = "!<>-_\\/[]{}=+*^?#ABCDEFXYZ01";

  const reducedMotion = prefersReducedMotion();
  const hasMouse = canHover();

  // ---------------------------------------------------------------------------
  // Efeito de digitação no subtítulo do topo
  // ---------------------------------------------------------------------------
  function initTypingEffect() {
    const target = qs("#typed");
    const phrases = data.frasesDigitando?.length ? data.frasesDigitando : [data.cargo];

    // Sem animação para quem pediu menos movimento: mostra a primeira frase fixa.
    if (reducedMotion) {
      target.textContent = phrases[0];
      return;
    }

    let phraseIndex = 0;
    let charIndex = 0;
    let deleting = false;

    // Máquina de estados simples: digita → pausa → apaga → próxima frase.
    const tick = () => {
      const phrase = phrases[phraseIndex];
      target.textContent = phrase.slice(0, charIndex);

      if (!deleting && charIndex < phrase.length) {
        charIndex++;
      } else if (deleting && charIndex > 0) {
        charIndex--;
      } else if (!deleting) {
        deleting = true;
        return setTimeout(tick, WORD_PAUSE);
      } else {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
      }
      setTimeout(tick, deleting ? DELETE_SPEED : TYPE_SPEED);
    };

    setTimeout(tick, TYPING_START_DELAY);
  }

  // ---------------------------------------------------------------------------
  // Navbar com fundo, barra de progresso e botão "voltar ao topo"
  // ---------------------------------------------------------------------------
  function initScrollState() {
    const nav = qs("#nav");
    const toTop = qs("#toTop");
    const progress = qs("#scrollProgress");

    const update = () => {
      const y = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

      nav.classList.toggle("scrolled", y > NAV_SCROLL_OFFSET);
      toTop.classList.toggle("show", y > BACK_TO_TOP_OFFSET);
      // scaleX (0 a 1) é animado pela GPU; mais leve que mudar a largura.
      progress.style.transform = `scaleX(${maxScroll > 0 ? y / maxScroll : 0})`;
    };

    // passive: avisa ao navegador que não vamos bloquear o scroll (mais fluido).
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));
    update(); // estado correto caso a página já abra rolada (F5 no meio)
  }

  // ---------------------------------------------------------------------------
  // Menu hambúrguer (mobile)
  // ---------------------------------------------------------------------------
  function initMobileMenu() {
    const toggle = qs("#menuToggle");
    const links = qs("#navLinks");

    const setOpen = (open) => {
      links.classList.toggle("open", open);
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open)); // acessibilidade
    };

    toggle.addEventListener("click", () => setOpen(!links.classList.contains("open")));

    // Fecha ao escolher um link ou apertar ESC.
    links.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
  }

  // ---------------------------------------------------------------------------
  // Destaca no menu a seção que está visível na tela
  // ---------------------------------------------------------------------------
  function initActiveNavLink() {
    const navLinks = qsa(".nav-links a");

    // IntersectionObserver avisa quando uma seção cruza o meio da tela,
    // sem precisar calcular posições a cada scroll (bem mais performático).
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry) => {
            navLinks.forEach((link) =>
              link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`)
            );
          });
      },
      { rootMargin: "-50% 0px -50% 0px" } // linha imaginária no meio da tela
    );

    qsa("main section[id]").forEach((section) => observer.observe(section));
  }

  // ---------------------------------------------------------------------------
  // Animação de entrada dos elementos com a classe .reveal
  // ---------------------------------------------------------------------------
  function initRevealOnScroll() {
    const elements = qsa(".reveal");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add("visible");
          observer.unobserve(el); // anima só uma vez

          // Remove o atraso depois da entrada, senão o tilt e o hover
          // também ficariam "atrasados".
          setTimeout(() => (el.style.transitionDelay = ""), 1000);
        });
      },
      { threshold: 0.12 } // dispara quando 12% do elemento aparece
    );

    elements.forEach((el, i) => {
      // Atraso escalonado: cards lado a lado entram um depois do outro.
      el.style.transitionDelay = `${(i % 4) * REVEAL_STAGGER}ms`;
      observer.observe(el);
    });
  }

  // ---------------------------------------------------------------------------
  // Filtro de projetos por tecnologia
  // ---------------------------------------------------------------------------
  function initProjectFilter() {
    const filterBar = qs("#filters");
    const cards = qsa(".project");

    // Delegação de evento: UM listener no container em vez de um por botão.
    filterBar.addEventListener("click", (event) => {
      const button = event.target.closest(".filter");
      if (!button) return;

      qsa(".filter", filterBar).forEach((b) => {
        const isActive = b === button;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });

      const selected = button.dataset.filter;
      cards.forEach((card) => {
        const matches = selected === "Todos" || card.dataset.tags.split("|").includes(selected);
        card.classList.toggle("hidden", !matches);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Tilt 3D: o card inclina na direção do mouse, com um brilho que acompanha
  // ---------------------------------------------------------------------------
  function initTilt() {
    if (!hasMouse || reducedMotion) return;

    qsa("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        // Posição do mouse dentro do card, de 0 a 1.
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;

        // O CSS lê essas variáveis no `transform` e no brilho (::after).
        card.style.setProperty("--rx", `${(0.5 - py) * TILT_MAX}deg`);
        card.style.setProperty("--ry", `${(px - 0.5) * TILT_MAX}deg`);
        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Botões magnéticos: são "puxados" na direção do cursor
  // ---------------------------------------------------------------------------
  function initMagnetic() {
    if (!hasMouse || reducedMotion) return;

    qsa("[data-magnetic]").forEach((button) => {
      button.addEventListener("pointermove", (event) => {
        const rect = button.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        // `translate` é independente de `transform`: não briga com o hover do CSS.
        button.style.translate = `${dx * MAGNET_STRENGTH}px ${dy * MAGNET_STRENGTH}px`;
      });
      button.addEventListener("pointerleave", () => (button.style.translate = ""));
    });
  }

  // ---------------------------------------------------------------------------
  // Brilho suave que persegue o cursor
  // ---------------------------------------------------------------------------
  function initCursorGlow() {
    const glow = qs("#cursorGlow");
    if (!hasMouse || reducedMotion) {
      glow.remove();
      return;
    }

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let targetX = x;
    let targetY = y;

    window.addEventListener(
      "pointermove",
      (event) => {
        targetX = event.clientX;
        targetY = event.clientY;
        glow.classList.add("active");
      },
      { passive: true }
    );

    // A cada quadro anda uma fração da distância: movimento com "inércia".
    const follow = () => {
      x += (targetX - x) * CURSOR_EASING;
      y += (targetY - y) * CURSOR_EASING;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      requestAnimationFrame(follow);
    };
    follow();
  }

  // ---------------------------------------------------------------------------
  // Números que contam de 0 até o valor ("9+" → 0+, 1+, ... 9+)
  // ---------------------------------------------------------------------------
  function initCountUp() {
    if (reducedMotion) return;

    const animate = (el) => {
      const match = el.textContent.trim().match(/^(\d+)(.*)$/); // número + sufixo
      if (!match) return;
      const target = Number(match[1]);
      const suffix = match[2];
      const start = performance.now();

      const step = (now) => {
        const t = Math.min(1, (now - start) / COUNT_DURATION);
        const eased = 1 - Math.pow(1 - t, 3); // desacelera no final
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animate(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    qsa("[data-count]").forEach((el) => observer.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Texto que "decodifica": letras aleatórias vão travando no texto final
  // ---------------------------------------------------------------------------
  function scrambleText(el) {
    const finalText = el.dataset.finalText ?? el.textContent;
    el.dataset.finalText = finalText;
    el.setAttribute("aria-label", finalText); // leitor de tela lê o texto certo

    const length = finalText.length;
    // Cada letra trava num momento próprio, mais ou menos da esquerda p/ direita.
    const lockAt = Array.from({ length }, (_, i) => (i / length) * 0.7 + Math.random() * 0.3);
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / SCRAMBLE_DURATION);
      let output = "";
      for (let i = 0; i < length; i++) {
        const char = finalText[i];
        const locked = char === " " || t >= lockAt[i];
        output += locked ? char : SCRAMBLE_CHARS[(Math.random() * SCRAMBLE_CHARS.length) | 0];
      }
      el.textContent = output;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function initScramble() {
    if (reducedMotion) return;

    // O nome do topo decodifica sincronizado com a entrada do hero.
    const hero = qs('[data-scramble="hero"]');
    if (hero) setTimeout(() => scrambleText(hero), HERO_SCRAMBLE_DELAY);

    // Títulos das seções decodificam ao aparecer na tela.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          scrambleText(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.8 }
    );
    qsa('[data-scramble]:not([data-scramble="hero"])').forEach((el) => observer.observe(el));
  }

  // ---------------------------------------------------------------------------
  // Formulário de contato
  // ---------------------------------------------------------------------------
  // Site estático não tem servidor para enviar e-mail, então o formulário
  // abre o aplicativo de e-mail do visitante com a mensagem já preenchida.
  function initContactForm() {
    const form = qs("#contactForm");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const name = fields.get("nome");

      const subject = encodeURIComponent(`Contato pelo portfólio - ${name}`);
      const body = encodeURIComponent(`${fields.get("mensagem")}\n\n${name} (${fields.get("email")})`);

      window.location.href = `mailto:${data.email}?subject=${subject}&body=${body}`;
    });
  }

  // ---------------------------------------------------------------------------
  // API pública do módulo
  // ---------------------------------------------------------------------------
  function initAll() {
    initTypingEffect();
    initScrollState();
    initMobileMenu();
    initActiveNavLink();
    initRevealOnScroll();
    initProjectFilter();
    initTilt();
    initMagnetic();
    initCursorGlow();
    initCountUp();
    initScramble();
    initContactForm();
  }

  App.effects = { initAll };
})(window.App);
