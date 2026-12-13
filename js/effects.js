/**
 * =============================================================================
 *  effects.js — INTERATIVIDADE E ANIMAÇÕES
 * =============================================================================
 *  Tudo que reage ao usuário: menu mobile, navbar ao rolar, link ativo,
 *  animação de entrada, efeito de digitação, filtro de projetos e formulário.
 *
 *  Cada função `initX` liga UM comportamento e é independente das outras:
 *  se uma quebrar ou for removida, o resto continua funcionando.
 * =============================================================================
 */
(function (App) {
  "use strict";

  const { qs, qsa, prefersReducedMotion } = App.utils;
  const data = App.data;

  // Constantes nomeadas no lugar de "números mágicos" espalhados pelo código.
  const NAV_SCROLL_OFFSET = 30; // px rolados até a navbar ganhar fundo
  const BACK_TO_TOP_OFFSET = 600; // px rolados até o botão "topo" aparecer
  const TYPE_SPEED = 80; // ms por letra digitada
  const DELETE_SPEED = 40; // ms por letra apagada
  const WORD_PAUSE = 1600; // ms parado com a frase completa
  const REVEAL_STAGGER = 80; // ms de atraso entre elementos vizinhos

  // ---------------------------------------------------------------------------
  // Efeito de digitação no subtítulo do topo
  // ---------------------------------------------------------------------------
  function initTypingEffect() {
    const target = qs("#typed");
    const phrases = data.frasesDigitando?.length ? data.frasesDigitando : [data.cargo];

    // Sem animação para quem pediu menos movimento: mostra a primeira frase fixa.
    if (prefersReducedMotion()) {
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

    tick();
  }

  // ---------------------------------------------------------------------------
  // Navbar com fundo ao rolar + botão "voltar ao topo"
  // ---------------------------------------------------------------------------
  function initScrollState() {
    const nav = qs("#nav");
    const toTop = qs("#toTop");

    const update = () => {
      nav.classList.toggle("scrolled", window.scrollY > NAV_SCROLL_OFFSET);
      toTop.classList.toggle("show", window.scrollY > BACK_TO_TOP_OFFSET);
    };

    // passive: avisa ao navegador que não vamos bloquear o scroll (mais fluido).
    window.addEventListener("scroll", update, { passive: true });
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
          entry.target.classList.add("visible");
          observer.unobserve(entry.target); // anima só uma vez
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
    initContactForm();
  }

  App.effects = { initAll };
})(window.App);
