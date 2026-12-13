/**
 * =============================================================================
 *  utils.js — FUNÇÕES UTILITÁRIAS
 * =============================================================================
 *  Pequenas funções puras e reutilizáveis, sem dependência de nenhuma seção
 *  específica da página. Os demais módulos usam estas funções.
 * =============================================================================
 */
(function (App) {
  "use strict";

  /**
   * Atalho para document.querySelector.
   * @param {string} selector Seletor CSS.
   * @param {ParentNode} [scope=document] Onde procurar.
   * @returns {HTMLElement|null}
   */
  const qs = (selector, scope = document) => scope.querySelector(selector);

  /**
   * Atalho para querySelectorAll que já devolve um Array de verdade
   * (permitindo .map, .filter etc.).
   * @param {string} selector
   * @param {ParentNode} [scope=document]
   * @returns {HTMLElement[]}
   */
  const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  // Tabela de caracteres que precisam ser "escapados" antes de irem pro HTML.
  const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  /**
   * Escapa texto antes de inserir via innerHTML.
   * Segurança: impede que um texto com "<script>" vire código executável (XSS).
   * @param {unknown} value
   * @returns {string}
   */
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

  /**
   * Monta um link externo seguro.
   * `rel="noopener"` impede que a página aberta tenha acesso a esta aba.
   * @param {string} href
   * @param {string} innerHTML Conteúdo interno (já confiável: ícones/texto escapado).
   * @param {string} [label] Texto para leitores de tela.
   * @returns {string}
   */
  const externalLink = (href, innerHTML, label = "") =>
    `<a href="${escapeHTML(href)}" target="_blank" rel="noopener"${
      label ? ` aria-label="${escapeHTML(label)}"` : ""
    }>${innerHTML}</a>`;

  /** Retorna true se o usuário pediu ao sistema operacional para reduzir animações. */
  const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /**
   * Retorna true em dispositivos com mouse (desktop).
   * Efeitos de "hover" (tilt 3D, ímã, brilho do cursor) não fazem sentido no toque.
   */
  const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /**
   * Debounce: só executa `fn` depois que as chamadas param por `wait` ms.
   * Usado no resize da janela, que dispara dezenas de vezes por segundo.
   * @param {Function} fn
   * @param {number} wait
   */
  const debounce = (fn, wait) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  App.utils = { qs, qsa, escapeHTML, externalLink, prefersReducedMotion, canHover, debounce };
})(window.App);
