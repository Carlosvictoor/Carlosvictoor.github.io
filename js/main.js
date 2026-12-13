/**
 * =============================================================================
 *  main.js — PONTO DE ENTRADA
 * =============================================================================
 *  Último script carregado. Orquestra a inicialização na ordem certa:
 *    1. space   → liga o universo animado (primeiro, para o warp começar já)
 *    2. render  → monta o HTML a partir dos dados
 *    3. effects → liga as interações (precisa do HTML já montado)
 *
 *  Ordem de carregamento dos scripts (definida no index.html):
 *    data.js → utils.js → icons.js → space.js → render.js → effects.js → main.js
 * =============================================================================
 */
(function (App) {
  "use strict";

  function bootstrap() {
    App.space.init();
    App.render.renderAll();
    App.effects.initAll();
  }

  // Com `defer` o DOM já está pronto aqui, mas a checagem deixa o código
  // seguro mesmo se alguém remover o `defer` no futuro.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window.App);
