/**
 * =============================================================================
 *  space.js — MOTOR DO UNIVERSO (fundo animado em <canvas>)
 * =============================================================================
 *  Desenha, 60 vezes por segundo, um céu inteiro gerado por código:
 *
 *    • Nebulosas  → nuvens de gás azul/roxo/rosa, geradas uma única vez numa
 *                   tela invisível em baixa resolução (fica suave e leve).
 *    • Estrelas   → 3 camadas de profundidade com paralaxe (mouse e scroll)
 *                   e cintilação individual. Algumas têm "cruz" de brilho.
 *    • Warp       → ao abrir o site, as estrelas saem do centro como num
 *                   salto do hiperespaço.
 *    • Constelação→ estrelas perto do mouse se conectam com linhas.
 *    • Cadentes   → estrelas cadentes em intervalos aleatórios.
 *    • Supernova  → clicar no espaço solta uma explosão de partículas.
 *
 *  Performance: o loop pausa quando a aba fica oculta, o DPR é limitado a 2
 *  e a quantidade de estrelas é proporcional ao tamanho da tela.
 *  Acessibilidade: com "reduzir movimento" ativo, desenha um céu estático.
 * =============================================================================
 */
(function (App) {
  "use strict";

  const { prefersReducedMotion, debounce } = App.utils;

  // ---------------------------------------------------------------------------
  // Configuração (ajuste aqui a "personalidade" do universo)
  // ---------------------------------------------------------------------------
  const CONFIG = Object.freeze({
    starDensity: 1 / 2300, // 1 estrela a cada N px² de tela
    minStars: 220,
    maxStars: 900,

    // Camadas: as do fundo são menores, mais apagadas e se movem menos.
    layers: [
      { weight: 0.6, parallax: 0.2, minR: 0.25, maxR: 0.75, alpha: 0.55 },
      { weight: 0.28, parallax: 0.5, minR: 0.5, maxR: 1.15, alpha: 0.8 },
      { weight: 0.12, parallax: 1.0, minR: 0.9, maxR: 1.7, alpha: 1 },
    ],
    starColors: ["255,255,255", "205,222,255", "170,196,255", "255,215,240", "224,212,255"],
    sparkleChance: 0.03, // chance de uma estrela da frente ganhar a "cruz" de brilho

    mouseParallax: 28, // px máximos de deslocamento da camada da frente
    scrollParallax: 0.12, // quanto as estrelas sobem ao rolar a página
    parallaxEasing: 0.05, // suavidade do movimento (0–1)

    constellationRadius: 160, // raio de alcance do mouse
    constellationMax: 7, // máximo de estrelas conectadas

    shootingInterval: [2200, 5500], // ms entre estrelas cadentes (mín, máx)
    warpDuration: 1700, // ms do salto do hiperespaço

    nebulaResolution: 0.25, // nebulosa em 1/4 da resolução: mais suave e leve
    nebulaBleed: 0.08, // margem extra para a paralaxe não mostrar bordas
    nebulaPalette: [
      [225, 85, 55], // azul
      [255, 80, 62], // índigo
      [275, 75, 60], // roxo
      [305, 70, 60], // magenta
      [200, 90, 55], // ciano
    ],

    burstColors: ["#c4b5fd", "#7dd3fc", "#f9a8d4", "#ffffff"],
  });

  // ---------------------------------------------------------------------------
  // Funções matemáticas auxiliares
  // ---------------------------------------------------------------------------
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[(Math.random() * list.length) | 0];
  const mod = (n, m) => ((n % m) + m) % m; // módulo que funciona com negativos
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  // ---------------------------------------------------------------------------
  // Estado interno do motor
  // ---------------------------------------------------------------------------
  const state = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    stars: [],
    nebula: null, // canvas invisível com a nebulosa pré-renderizada
    glow: null, // "sprite" de brilho reaproveitado por todas as estrelas
    shootingStars: [],
    particles: [],
    shockwaves: [],
    mouse: { x: 0, y: 0, active: false },
    parallax: { x: 0, y: 0 },
    startTime: 0,
    lastTime: 0,
    nextShooting: 0,
    rafId: 0,
    reducedMotion: false,
  };

  // ===========================================================================
  // GERAÇÃO (roda só no início e quando a largura da janela muda)
  // ===========================================================================

  /** Pré-renderiza um brilho radial. Desenhar uma imagem pronta é bem mais
   *  rápido do que criar um gradiente novo para cada estrela a cada quadro. */
  function createGlowSprite() {
    const size = 64;
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = size;
    const g = sprite.getContext("2d");
    const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.15, "rgba(255,255,255,0.8)");
    gradient.addColorStop(0.4, "rgba(180,200,255,0.25)");
    gradient.addColorStop(1, "rgba(180,200,255,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, size, size);
    return sprite;
  }

  /** Sorteia uma camada respeitando o peso de cada uma. */
  function pickLayerIndex() {
    let roll = Math.random();
    for (let i = 0; i < CONFIG.layers.length; i++) {
      roll -= CONFIG.layers[i].weight;
      if (roll <= 0) return i;
    }
    return 0;
  }

  /** Cria as estrelas com posição, tamanho, cor e ritmo de cintilação aleatórios. */
  function createStars() {
    const area = state.width * state.height;
    const count = clamp(Math.round(area * CONFIG.starDensity), CONFIG.minStars, CONFIG.maxStars);

    state.stars = Array.from({ length: count }, () => {
      const layer = pickLayerIndex();
      const config = CONFIG.layers[layer];
      return {
        x: Math.random() * state.width,
        y: Math.random() * state.height,
        layer,
        r: rand(config.minR, config.maxR),
        alpha: config.alpha,
        fill: `rgb(${pick(CONFIG.starColors)})`,
        twinkleSpeed: rand(0.6, 2.2),
        phase: rand(0, Math.PI * 2),
        sparkle: layer > 0 && Math.random() < CONFIG.sparkleChance,
      };
    });
  }

  /**
   * Gera a nebulosa: "pinceladas" de gradientes radiais coloridos seguindo
   * caminhos aleatórios (parecem filamentos de gás, não bolhas soltas).
   * Depois, "buracos" de poeira escura dão textura.
   */
  function createNebula() {
    const scale = CONFIG.nebulaResolution;
    const bleed = 1 + CONFIG.nebulaBleed * 2;
    const w = Math.ceil(state.width * bleed * scale);
    const h = Math.ceil(state.height * bleed * scale);
    const big = Math.max(w, h);

    const nebula = document.createElement("canvas");
    nebula.width = w;
    nebula.height = h;
    const g = nebula.getContext("2d");

    // "lighter" soma as cores: nuvens sobrepostas ficam mais brilhantes.
    g.globalCompositeOperation = "lighter";

    const flows = 5;
    for (let f = 0; f < flows; f++) {
      const [hue, sat, light] = pick(CONFIG.nebulaPalette);
      let x = rand(0, w);
      let y = rand(0, h);
      let angle = rand(0, Math.PI * 2);

      for (let i = 0; i < 24; i++) {
        angle += rand(-0.6, 0.6); // a direção vai curvando aos poucos
        x += Math.cos(angle) * big * 0.045;
        y += Math.sin(angle) * big * 0.045;

        const radius = rand(0.05, 0.2) * big;
        const alpha = rand(0.03, 0.08);
        const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `hsla(${hue + rand(-15, 15)}, ${sat}%, ${light}%, ${alpha})`);
        gradient.addColorStop(1, `hsla(${hue}, ${sat}%, ${light}%, 0)`);
        g.fillStyle = gradient;
        g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }

    // Poeira cósmica: apaga pedaços da nuvem para criar contraste.
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 45; i++) {
      const x = rand(0, w);
      const y = rand(0, h);
      const radius = rand(0.02, 0.07) * big;
      const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(0,0,0,${rand(0.15, 0.4)})`);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gradient;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    return nebula;
  }

  // ===========================================================================
  // DESENHO
  // ===========================================================================

  /** Nebulosa ao fundo, "respirando" devagar e com leve paralaxe. */
  function drawNebula(now, warpProgress) {
    const { ctx, width: w, height: h, nebula } = state;
    const bleedX = w * CONFIG.nebulaBleed;
    const bleedY = h * CONFIG.nebulaBleed;

    const breathe = 0.85 + 0.15 * Math.sin(now * 0.00025);
    const offsetX = clamp(state.parallax.x * 0.4, -bleedX, bleedX);
    const offsetY = clamp(state.parallax.y * 0.4 - window.scrollY * 0.02, -bleedY, bleedY);

    ctx.globalAlpha = breathe * easeOutCubic(warpProgress); // surge depois do warp
    ctx.drawImage(nebula, -bleedX + offsetX, -bleedY + offsetY, w + bleedX * 2, h + bleedY * 2);
    ctx.globalAlpha = 1;
  }

  /** Cruz de brilho (difração) das estrelas mais fortes. */
  function drawSparkle(x, y, r, alpha) {
    const { ctx } = state;
    const length = r * 9;

    ctx.globalAlpha = alpha;
    ctx.lineWidth = 0.8;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const gradient = ctx.createLinearGradient(x - dx * length, y - dy * length, x + dx * length, y + dy * length);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(0.5, "rgba(255,255,255,0.9)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x - dx * length, y - dy * length);
      ctx.lineTo(x + dx * length, y + dy * length);
      ctx.stroke();
    }
  }

  /** Uma estrela: ponto + brilho (as grandes) + cruz (as especiais). */
  function drawStar(star, x, y, r, alpha) {
    const { ctx, glow } = state;

    if (r > 1.1) {
      ctx.globalAlpha = alpha * 0.55;
      ctx.drawImage(glow, x - r * 4, y - r * 4, r * 8, r * 8);
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    if (star.sparkle) drawSparkle(x, y, r, alpha);
  }

  /** Campo de estrelas com paralaxe, cintilação e reação ao mouse. */
  function drawStars(now) {
    const { width: w, height: h, mouse } = state;
    const radius = CONFIG.constellationRadius;
    const scroll = window.scrollY;
    const nearMouse = [];

    for (const star of state.stars) {
      const layer = CONFIG.layers[star.layer];

      // Posição com paralaxe; o módulo faz a estrela "dar a volta" na tela.
      const x = mod(star.x + state.parallax.x * layer.parallax, w);
      const y = mod(star.y + state.parallax.y * layer.parallax - scroll * CONFIG.scrollParallax * layer.parallax, h);

      // Cintilação: seno com velocidade e fase próprias de cada estrela.
      const twinkle = 0.55 + 0.45 * Math.sin(now * 0.001 * star.twinkleSpeed + star.phase);
      let alpha = star.alpha * twinkle;
      let r = star.r;

      // Estrelas perto do mouse brilham, crescem e entram na constelação.
      if (mouse.active && star.layer > 0) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const boost = 1 - dist / radius;
          alpha = Math.min(1, alpha + boost * 0.6);
          r *= 1 + boost * 0.8;
          nearMouse.push({ x, y, dist });
        }
      }

      drawStar(star, x, y, r, alpha);
    }

    if (nearMouse.length) drawConstellation(nearMouse);
    state.ctx.globalAlpha = 1;
  }

  /** Liga o mouse às estrelas próximas e as estrelas entre si. */
  function drawConstellation(stars) {
    const { ctx, mouse } = state;
    const radius = CONFIG.constellationRadius;

    // As mais próximas, ordenadas pelo ângulo em volta do mouse
    // (assim as linhas formam um polígono em vez de um rabisco).
    const points = stars
      .sort((a, b) => a.dist - b.dist)
      .slice(0, CONFIG.constellationMax)
      .sort((a, b) => Math.atan2(a.y - mouse.y, a.x - mouse.x) - Math.atan2(b.y - mouse.y, b.x - mouse.x));

    ctx.lineWidth = 0.6;
    points.forEach((point, i) => {
      const strength = 1 - point.dist / radius;

      // Raio: mouse → estrela
      ctx.globalAlpha = strength * 0.45;
      ctx.strokeStyle = "rgb(167,139,250)";
      ctx.beginPath();
      ctx.moveTo(mouse.x, mouse.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();

      // Contorno: estrela → próxima estrela
      const next = points[(i + 1) % points.length];
      if (points.length > 2) {
        ctx.globalAlpha = strength * 0.3;
        ctx.strokeStyle = "rgb(125,211,252)";
        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(next.x, next.y);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }

  /**
   * Salto do hiperespaço: as estrelas partem do centro e desaceleram até
   * suas posições, deixando rastros. `progress` vai de 0 a 1.
   */
  function drawWarp(progress) {
    const { ctx, width: w, height: h } = state;
    const cx = w / 2;
    const cy = h / 2;

    // Escala atual e a de "um instante atrás": a diferença vira o rastro.
    const scaleNow = 0.02 + 0.98 * easeOutCubic(progress);
    const scalePrev = 0.02 + 0.98 * easeOutCubic(Math.max(0, progress - 0.08));

    ctx.lineCap = "round";
    for (const star of state.stars) {
      const dx = star.x - cx;
      const dy = star.y - cy;
      ctx.globalAlpha = star.alpha;
      ctx.strokeStyle = star.fill;
      ctx.lineWidth = star.r * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + dx * scalePrev, cy + dy * scalePrev);
      ctx.lineTo(cx + dx * scaleNow, cy + dy * scaleNow);
      ctx.stroke();
    }

    // Clarão no centro que se apaga conforme o salto termina.
    const flash = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.6);
    flash.addColorStop(0, "rgba(167,139,250,0.5)");
    flash.addColorStop(1, "rgba(167,139,250,0)");
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  // ===========================================================================
  // ESTRELAS CADENTES
  // ===========================================================================

  function spawnShootingStar() {
    const { width: w, height: h } = state;
    const fromLeft = Math.random() < 0.5;
    const angle = fromLeft ? rand(0.3, 0.6) : Math.PI - rand(0.3, 0.6); // sempre descendo
    const speed = rand(10, 16);

    state.shootingStars.push({
      x: rand(w * 0.1, w * 0.9),
      y: rand(-20, h * 0.4),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: rand(120, 240),
      life: 1,
      decay: rand(0.012, 0.02),
    });
  }

  function updateShootingStars(now, dt) {
    const { ctx, glow } = state;

    if (now >= state.nextShooting) {
      spawnShootingStar();
      state.nextShooting = now + rand(...CONFIG.shootingInterval);
    }

    state.shootingStars = state.shootingStars.filter((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) return false;

      // Rastro: gradiente da cabeça (brilhante) até a cauda (transparente).
      const speed = Math.hypot(s.vx, s.vy);
      const tailX = s.x - (s.vx / speed) * s.length;
      const tailY = s.y - (s.vy / speed) * s.length;
      const gradient = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      gradient.addColorStop(0, `rgba(255,255,255,${s.life})`);
      gradient.addColorStop(0.3, `rgba(167,139,250,${s.life * 0.5})`);
      gradient.addColorStop(1, "rgba(167,139,250,0)");

      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.globalAlpha = s.life;
      ctx.drawImage(glow, s.x - 8, s.y - 8, 16, 16);
      ctx.globalAlpha = 1;
      return true;
    });
  }

  // ===========================================================================
  // SUPERNOVA (clique)
  // ===========================================================================

  function createBurst(x, y) {
    for (let i = 0; i < 36; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(1, 6);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: rand(0.8, 2.2),
        life: 1,
        decay: rand(0.012, 0.025),
        fill: pick(CONFIG.burstColors),
      });
    }
    state.shockwaves.push({ x, y, r: 0, life: 1 });
  }

  function updateBurst(dt) {
    const { ctx } = state;
    const friction = Math.pow(0.95, dt); // freio independente do FPS

    state.particles = state.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= friction;
      p.vy *= friction;
      p.life -= p.decay * dt;
      if (p.life <= 0) return false;

      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.fill;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });

    // Onda de choque: anel que expande e some.
    state.shockwaves = state.shockwaves.filter((wave) => {
      wave.r += 6 * dt;
      wave.life -= 0.025 * dt;
      if (wave.life <= 0) return false;

      ctx.globalAlpha = wave.life * 0.6;
      ctx.strokeStyle = "rgb(167,139,250)";
      ctx.lineWidth = 2 * wave.life;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.r, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    });

    ctx.globalAlpha = 1;
  }

  // ===========================================================================
  // LOOP PRINCIPAL
  // ===========================================================================

  function frame(now) {
    // dt = 1 em 60 FPS. Mantém a velocidade igual em telas de 60, 120 ou 144 Hz.
    const dt = Math.min(now - state.lastTime, 50) / 16.67;
    state.lastTime = now;

    const { ctx, width: w, height: h, mouse } = state;
    ctx.clearRect(0, 0, w, h);

    // Paralaxe do mouse com "inércia" (persegue o alvo suavemente).
    const targetX = mouse.active ? (mouse.x / w - 0.5) * -CONFIG.mouseParallax * 2 : 0;
    const targetY = mouse.active ? (mouse.y / h - 0.5) * -CONFIG.mouseParallax * 2 : 0;
    const easing = Math.min(1, CONFIG.parallaxEasing * dt);
    state.parallax.x = lerp(state.parallax.x, targetX, easing);
    state.parallax.y = lerp(state.parallax.y, targetY, easing);

    const warpProgress = clamp((now - state.startTime) / CONFIG.warpDuration, 0, 1);

    drawNebula(now, warpProgress);
    if (warpProgress < 1) {
      drawWarp(warpProgress);
    } else {
      drawStars(now);
      updateShootingStars(now, dt);
      updateBurst(dt);
    }

    state.rafId = requestAnimationFrame(frame);
  }

  /** Versão parada (para quem ativou "reduzir movimento"). */
  function drawStatic() {
    const { ctx, width, height } = state;
    ctx.clearRect(0, 0, width, height);
    drawNebula(0, 1);
    drawStars(0);
  }

  // ===========================================================================
  // EVENTOS E INICIALIZAÇÃO
  // ===========================================================================

  /** Ajusta o canvas ao tamanho da janela, com nitidez em telas retina. */
  function resize() {
    const previousWidth = state.width;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.canvas.width = Math.round(state.width * dpr);
    state.canvas.height = Math.round(state.height * dpr);
    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // No celular a altura muda quando a barra do navegador some ao rolar.
    // Só recria o céu se a LARGURA mudar, para as estrelas não "pularem".
    if (state.width !== previousWidth) {
      createStars();
      state.nebula = createNebula();
    }

    if (state.reducedMotion) drawStatic();
  }

  function bindEvents() {
    window.addEventListener(
      "pointermove",
      (event) => {
        state.mouse.x = event.clientX;
        state.mouse.y = event.clientY;
        state.mouse.active = event.pointerType === "mouse";
      },
      { passive: true }
    );

    // Mouse saiu da janela: desliga a constelação.
    document.documentElement.addEventListener("mouseleave", () => {
      state.mouse.active = false;
    });

    // Supernova ao clicar, exceto em elementos interativos.
    window.addEventListener("click", (event) => {
      if (event.target.closest("a, button, input, textarea, select, label")) return;
      createBurst(event.clientX, event.clientY);
    });

    // Economiza bateria: para de desenhar quando a aba não está visível.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(state.rafId);
      } else {
        state.lastTime = performance.now();
        state.rafId = requestAnimationFrame(frame);
      }
    });
  }

  function init() {
    const canvas = document.getElementById("space");
    if (!canvas || !canvas.getContext) return; // navegador muito antigo

    state.canvas = canvas;
    state.ctx = canvas.getContext("2d");
    state.reducedMotion = prefersReducedMotion();
    state.glow = createGlowSprite();

    resize();
    window.addEventListener("resize", debounce(resize, 150));

    if (state.reducedMotion) return; // céu estático já foi desenhado no resize

    bindEvents();
    state.startTime = state.lastTime = performance.now();
    state.nextShooting = state.startTime + CONFIG.warpDuration + 1500;
    state.rafId = requestAnimationFrame(frame);
  }

  App.space = { init };
})(window.App);
