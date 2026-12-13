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

  // Gradientes usados como "capa" dos projetos que ainda não têm print.
  const PLACEHOLDER_GRADIENTS = [
    "linear-gradient(135deg, #7c5cff, #00d4ff)",
    "linear-gradient(135deg, #ff5c8a, #ffb86b)",
    "linear-gradient(135deg, #00c896, #00d4ff)",
    "linear-gradient(135deg, #f7b733, #fc4a1a)",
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
      .map(({ valor, label }) => `<div class="stat"><strong>${esc(valor)}</strong><span>${esc(label)}</span></div>`)
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Skills
  // ---------------------------------------------------------------------------

  function renderSkills() {
    qs("#skillsGrid").innerHTML = Object.entries(data.skills)
      .map(
        ([category, list]) => `
        <div class="skill-card reveal">
          <h3>${esc(category)}</h3>
          <div class="tags">${renderTags(list)}</div>
        </div>`
      )
      .join("");
  }

  // ---------------------------------------------------------------------------
  // Projetos
  // ---------------------------------------------------------------------------

  /** Capa do card: print do projeto ou um gradiente colorido. */
  function projectCover(project, index) {
    if (project.imagem) {
      return `<img src="${esc(project.imagem)}" alt="Tela do projeto ${esc(project.titulo)}" loading="lazy" />`;
    }
    const gradient = PLACEHOLDER_GRADIENTS[index % PLACEHOLDER_GRADIENTS.length];
    return `<div class="project-placeholder" style="background:${gradient}" aria-hidden="true">&lt;/&gt;</div>`;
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
        <article class="project reveal" data-tags="${esc(project.tags.join("|"))}">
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
