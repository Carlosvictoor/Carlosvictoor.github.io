/**
 * =============================================================================
 *  render.js — RENDERIZAÇÃO DO CONTEÚDO
 * =============================================================================
 *  Transforma os dados de data.js em HTML. Cada função cuida de UMA seção
 *  da página (princípio da responsabilidade única), o que facilita encontrar
 *  e alterar qualquer parte sem afetar as outras.
 *
 *  Este módulo só desenha. Comportamentos (cliques, animações, scroll)
 *  ficam em effects.js.
 * =============================================================================
 */
(function (App) {
  "use strict";

  const { qs, qsa, escapeHTML: esc, externalLink } = App.utils;
  const icons = App.icons;
  const data = App.data;

  // Matiz (0–360 no círculo de cores) do planeta de cada projeto sem print.
  // roxo, azul, rosa, verde, laranja, índigo
  const PLANET_HUES = [265, 200, 320, 165, 25, 230];

  // Órbitas em volta da foto: tamanho do anel, duração da volta e cores do planeta.
  const ORBITS = [
    { inset: "16%", duration: 14, size: 10, c1: "#7dd3fc", c2: "#1e3a8a", direction: "normal" },
    { inset: "3%", duration: 24, size: 15, c1: "#f9a8d4", c2: "#831843", direction: "reverse" },
    { inset: "-10%", duration: 38, size: 8, c1: "#c4b5fd", c2: "#4c1d95", direction: "normal" },
  ];

  /** Gera a lista de <span class="tag"> a partir de um array de textos. */
  const renderTags = (list) => list.map((item) => `<span class="tag">${esc(item)}</span>`).join("");

  // ---------------------------------------------------------------------------
  // Metadados e textos simples
  // ---------------------------------------------------------------------------

  /** Título da aba e todos os elementos marcados com data-bind="campo". */
  function renderMeta() {
    document.title = `${data.nome} | ${data.cargo}`;

    // Qualquer elemento com data-bind="xyz" recebe o valor de data.xyz.
    qsa("[data-bind]").forEach((el) => {
      el.textContent = data[el.dataset.bind] ?? "";
    });

    qs("#year").textContent = new Date().getFullYear();
  }

  // ---------------------------------------------------------------------------
  // Hero (topo da página)
  // ---------------------------------------------------------------------------

  /** Botão de currículo: só aparece se houver um arquivo configurado. */
  function renderResumeButton() {
    const button = qs("#cvLink");
    if (data.curriculo) button.href = data.curriculo;
    else button.remove();
  }

  /** Foto de perfil. Se a imagem falhar ao carregar, cai para as iniciais. */
  function renderAvatar() {
    const container = qs("#avatar");
    const initials = `<span>${esc(data.iniciais)}</span>`;

    container.innerHTML = `<div class="avatar-inner">${
      data.foto ? `<img src="${esc(data.foto)}" alt="Foto de ${esc(data.nome)}" />` : initials
    }</div>`;

    const img = qs("img", container);
    if (img) {
      img.addEventListener("error", () => {
        img.replaceWith(document.createRange().createContextualFragment(initials));
      });
    }
  }

  /**
   * Sistema de órbitas. O mesmo HTML vai para os dois containers
   * [data-orbits]: o de trás (inteiro) e o da frente (cortado na metade pelo CSS).
   */
  function renderOrbits() {
    const rings = ORBITS.map(
      (orbit) => `
        <div class="ring" style="--inset:${orbit.inset};--dur:${orbit.duration}s;--size:${orbit.size}px;--c1:${orbit.c1};--c2:${orbit.c2};--dir:${orbit.direction}">
          <span class="planet"></span>
        </div>`
    ).join("");

    qsa("[data-orbits]").forEach((el) => (el.innerHTML = `<div class="orbit-plane">${rings}</div>`));
  }

  /** Ícones de redes sociais + WhatsApp + e-mail (usados no topo e no rodapé). */
  function renderSocials() {
    const socialLinks = Object.entries(data.redes)
      .filter(([, url]) => Boolean(url)) // ignora redes sem link
      .map(([network, url]) => externalLink(url, icons[network] || "", network));

    if (data.whatsapp) {
      socialLinks.push(externalLink(`https://wa.me/${data.whatsapp}`, icons.whatsapp, "WhatsApp"));
    }
    socialLinks.push(`<a href="mailto:${esc(data.email)}" aria-label="E-mail">${icons.email}</a>`);

    const html = socialLinks.join("");
    qsa("[data-socials]").forEach((el) => (el.innerHTML = html));
  }

  // ---------------------------------------------------------------------------
  // Sobre mim
  // ---------------------------------------------------------------------------

  function renderAbout() {
    qs("#aboutText").innerHTML = data.sobre.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("");

    qs("#stats").innerHTML = data.numeros
      .map(
        ({ valor, label }) =>
          `<div class="stat" data-tilt><strong data-count>${esc(valor)}</strong><span>${esc(label)}</span></div>`
      )
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Skills
  // ---------------------------------------------------------------------------

  function renderSkills() {
    qs("#skillsGrid").innerHTML = Object.entries(data.skills)
      .map(
        ([category, list]) => `
        <div class="skill-card reveal" data-tilt>
          <h3>${esc(category)}</h3>
          <div class="tags">${renderTags(list)}</div>
        </div>`
      )
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Projetos
  // ---------------------------------------------------------------------------

  /**
   * Capa do card: o print do projeto ou, se não houver, um planeta exclusivo
   * (cor definida por PLANET_HUES) com anel e céu estrelado, todo em CSS.
   */
  function projectCover(project, index) {
    if (project.imagem) {
      return `<img src="${esc(project.imagem)}" alt="Tela do projeto ${esc(project.titulo)}" loading="lazy" />`;
    }
    const hue = PLANET_HUES[index % PLANET_HUES.length];
    const number = String(index + 1).padStart(2, "0");
    return `
      <div class="project-cover" style="--h:${hue}" aria-hidden="true">
        <span class="cover-index">// ${number}</span>
        <span class="cover-planet"></span>
        <span class="cover-ring"></span>
      </div>`;
  }

  /** Botões do card: "Ver site" (se houver demo) e "Código" (se habilitado). */
  function projectLinks(project) {
    const links = [];
    if (project.demo) links.push(externalLink(project.demo, `${icons.external} Ver site`));
    if (data.mostrarCodigo && project.github) links.push(externalLink(project.github, `${icons.github} Código`));
    return links.join("");
  }

  function renderProjects() {
    qs("#projectsGrid").innerHTML = data.projetos
      .map(
        (project, index) => `
        <article class="project reveal" data-tilt data-tags="${esc(project.tags.join("|"))}">
          <div class="project-img">${projectCover(project, index)}</div>
          <div class="project-body">
            <h3>${esc(project.titulo)}</h3>
            <p>${esc(project.descricao)}</p>
            <div class="tags">${renderTags(project.tags)}</div>
            <div class="project-links">${projectLinks(project)}</div>
          </div>
        </article>`
      )
      .join("");
  }

  /** Botões de filtro, gerados automaticamente a partir das tags dos projetos. */
  function renderProjectFilters() {
    // Set remove tecnologias repetidas entre projetos.
    const uniqueTags = [...new Set(data.projetos.flatMap((project) => project.tags))];
    const filters = ["Todos", ...uniqueTags];

    qs("#filters").innerHTML = filters
      .map(
        (tag, i) =>
          `<button type="button" class="filter${i === 0 ? " active" : ""}" data-filter="${esc(tag)}" aria-pressed="${i === 0}">${esc(tag)}</button>`
      )
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Experiência (linha do tempo)
  // ---------------------------------------------------------------------------

  function renderTimeline() {
    qs("#timeline").innerHTML = data.experiencia
      .map(
        ({ periodo, cargo, empresa, descricao }) => `
        <li class="reveal">
          <span class="tl-period">${esc(periodo)}</span>
          <div class="tl-card">
            <h3>${esc(cargo)}</h3>
            <h4>${esc(empresa)}</h4>
            <p>${esc(descricao)}</p>
          </div>
        </li>`
      )
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Contato
  // ---------------------------------------------------------------------------

  function renderContact() {
    const emailLink = qs("#emailLink");
    emailLink.textContent = data.email;
    emailLink.href = `mailto:${data.email}`;

    if (data.whatsapp) {
      const whatsLink = qs("#whatsLink");
      whatsLink.textContent = `WhatsApp ${data.telefone || ""}`.trim();
      whatsLink.href = `https://wa.me/${data.whatsapp}`;
    } else {
      qs("#whatsWrap").remove();
    }
  }

  // ---------------------------------------------------------------------------
  // API pública do módulo
  // ---------------------------------------------------------------------------

  /** Renderiza a página inteira, na ordem em que as seções aparecem. */
  function renderAll() {
    renderMeta();
    renderResumeButton();
    renderAvatar();
    renderOrbits();
    renderSocials();
    renderAbout();
    renderSkills();
    renderProjects();
    renderProjectFilters();
    renderTimeline();
    renderContact();
  }

  App.render = { renderAll };
})(window.App);
