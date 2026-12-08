
(() => {
  "use strict";

  const CONTAINER_ID = "envLayer";
  const SIZE = 42;
  const SPEED = 38;
  const GRASS_HEIGHT = 34;
  const TURN_PAUSE = 450;

  let container = null;
  let grass = null;
  let baco = null;
  let leaves = [];
  let raindrops = [];

  let frameId = null;
  let observer = null;
  let lastTime = 0;
  let position = 0;
  let direction = 1;
  let turning = false;
  let turnTimer = 0;
  let animationTime = 0;
  let weatherCode = null;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const style = document.createElement("style");

  style.textContent = `
    #baco-walker {
      position: absolute;
      left: 0;
      top: 0;
      width: ${SIZE}px;
      height: ${SIZE}px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;
      line-height: 1;
      transform-origin: center bottom;
      pointer-events: none;
      z-index: 5;
      will-change: transform;
      filter: drop-shadow(0 2px 2px rgba(0,0,0,.25));
    }

    #baco-body {
      display: block;
      transform-origin: center bottom;
      animation: baco-bounce .42s ease-in-out infinite alternate;
    }

    #baco-walker.paused #baco-body {
      animation-play-state: paused;
    }

    @keyframes baco-bounce {
      from { transform: translateY(0) rotate(-3deg); }
      to { transform: translateY(-3px) rotate(3deg); }
    }

    #baco-grass {
      position: absolute;
      left: 0;
      bottom: 0;
      width: 100%;
      height: ${GRASS_HEIGHT}px;
      box-sizing: border-box;
      border-top: 3px solid #a5d66b;
      background:
        linear-gradient(to bottom,
          #75b84b 0%,
          #57983a 40%,
          #39732c 100%);
      pointer-events: none;
      z-index: 3;
      overflow: hidden;
    }

    .baco-grass-blade {
      position: absolute;
      bottom: 25px;
      width: 3px;
      height: 9px;
      background: #a1d66c;
      border-radius: 100% 0;
      transform-origin: bottom;
      animation: grass-sway 1.8s ease-in-out infinite alternate;
    }

    @keyframes grass-sway {
      from { transform: rotate(-15deg); }
      to { transform: rotate(18deg); }
    }

    .baco-leaf {
      position: absolute;
      top: 5px;
      font-size: 14px;
      pointer-events: none;
      z-index: 4;
      opacity: .85;
      animation: leaf-float 4s ease-in-out infinite;
    }

    @keyframes leaf-float {
      0% { transform: translate(0, 0) rotate(0deg); }
      50% { transform: translate(18px, -9px) rotate(35deg); }
      100% { transform: translate(35px, 3px) rotate(75deg); }
    }

    .baco-raindrop {
      position: absolute;
      width: 3px;
      height: 9px;
      background: #b9e7ff;
      border-radius: 50%;
      pointer-events: none;
      z-index: 4;
      animation: baco-rain-fall .75s linear infinite;
    }

    @keyframes baco-rain-fall {
      from { transform: translateY(-12px); opacity: 0; }
      20% { opacity: .9; }
      to { transform: translateY(30px); opacity: 0; }
    }

    .baco-grass-drop {
      position: absolute;
      width: 4px;
      height: 4px;
      background: #c5edff;
      border-radius: 50%;
      opacity: .8;
    }

    @media (prefers-reduced-motion: reduce) {
      #baco-body, .baco-leaf, .baco-grass-blade,
      .baco-raindrop {
        animation: none !important;
      }
    }
  `;

  document.head.appendChild(style);

  function crearPasto() {
    grass = document.createElement("div");
    grass.id = "baco-grass";

    for (let i = 0; i < 35; i++) {
      const blade = document.createElement("span");
      blade.className = "baco-grass-blade";
      blade.style.left = `${(i / 35) * 100}%`;
      blade.style.animationDelay = `${Math.random() * 2}s`;
      grass.appendChild(blade);
    }

    container.appendChild(grass);
  }

  function crearBaco() {
    baco = document.createElement("div");
    baco.id = "baco-walker";

    const body = document.createElement("span");
    body.id = "baco-body";
    body.textContent = "🐢";

    baco.appendChild(body);
    container.appendChild(baco);
  }

  function crearHojitas() {
    leaves.forEach(leaf => leaf.remove());
    leaves = [];

    for (let i = 0; i < 4; i++) {
      const leaf = document.createElement("span");
      leaf.className = "baco-leaf";
      leaf.textContent = "🍃";
      leaf.style.left = `${12 + i * 24}%`;
      leaf.style.animationDelay = `${i * 0.8}s`;

      container.appendChild(leaf);
      leaves.push(leaf);
    }
  }

  function crearLluvia() {
    raindrops.forEach(drop => drop.remove());
    raindrops = [];

    for (let i = 0; i < 12; i++) {
      const drop = document.createElement("span");
      drop.className = "baco-raindrop";
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.top = `${Math.random() * 55}%`;
      drop.style.animationDelay = `${Math.random()}s`;

      container.appendChild(drop);
      raindrops.push(drop);
    }
  }

  function limpiarLluvia() {
    raindrops.forEach(drop => drop.remove());
    raindrops = [];
  }

  function colocarBaco() {
    if (!container || !baco) return;

    const maxX = Math.max(
      0,
      container.clientWidth - SIZE - 3
    );

    const y = Math.max(
      0,
      container.clientHeight - GRASS_HEIGHT - SIZE + 5
    );

    position = Math.min(position, maxX);

    const rotation = turning ? 0 : 0;

    baco.style.transform =
      `translate3d(${position}px, ${y}px, 0) scaleX(${direction}) rotate(${rotation}deg)`;
  }

  function animar(timestamp) {
    if (!baco || !baco.isConnected || !container) {
      frameId = null;
      return;
    }

    if (!lastTime) lastTime = timestamp;

    const delta = Math.min(
      (timestamp - lastTime) / 1000,
      0.05
    );

    lastTime = timestamp;
    animationTime += delta;

    const maxX = Math.max(
      0,
      container.clientWidth - SIZE - 3
    );

    if (turning) {
      turnTimer -= delta * 1000;

      if (turnTimer <= 0) {
        turning = false;
        direction *= -1;
        baco.classList.remove("paused");
      }
    } else {
      position += direction * SPEED * delta;

      if (position >= maxX) {
        position = maxX;
        turning = true;
        turnTimer = TURN_PAUSE;
        baco.classList.add("paused");
      } else if (position <= 0) {
        position = 0;
        turning = true;
        turnTimer = TURN_PAUSE;
        baco.classList.add("paused");
      }
    }

    colocarBaco();

    frameId = requestAnimationFrame(animar);
  }

  function iniciarAnimacion() {
    detenerAnimacion();

    if (reducedMotion.matches || document.hidden) {
      colocarBaco();
      return;
    }

    frameId = requestAnimationFrame(animar);
  }

  function detenerAnimacion() {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }

    lastTime = 0;
  }

  function actualizarClima() {
    if (!container) return;

    const texto = container.textContent.toLowerCase();

    const tieneLluvia =
      container.querySelector(
        '[class*="rain"], [class*="lluvia"], [class*="drizzle"]'
      ) !== null;

    const codigoLluvioso =
      weatherCode !== null &&
      [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99]
        .includes(Number(weatherCode));

    if (tieneLluvia || codigoLluvioso ||
        texto.includes("lluvia")) {
      if (raindrops.length === 0) crearLluvia();
    } else {
      limpiarLluvia();
    }
  }

  function asegurarBaco() {
    const nuevoContainer =
      document.getElementById(CONTAINER_ID);

    if (!nuevoContainer) return;

    if (container !== nuevoContainer) {
      detenerAnimacion();
      container = nuevoContainer;
      grass = null;
      baco = null;
      leaves = [];
      raindrops = [];
    }

    if (!grass || !grass.isConnected) {
      crearPasto();
    }

    if (!baco || !baco.isConnected) {
      baco = null;
      crearBaco();
      position = 0;
      direction = 1;
      turning = false;
      crearHojitas();
      iniciarAnimacion();
    }

    actualizarClima();
    colocarBaco();
  }

  function iniciar() {
    asegurarBaco();

    const weatherWindow =
      document.getElementById("weatherWindow");

    if (weatherWindow && !observer) {
      observer = new MutationObserver(() => {
        requestAnimationFrame(asegurarBaco);
      });

      observer.observe(weatherWindow, {
        childList: true,
        subtree: true
      });
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      detenerAnimacion();
    } else {
      asegurarBaco();
      iniciarAnimacion();
    }
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      detenerAnimacion();
      colocarBaco();
    } else {
      iniciarAnimacion();
    }
  });

  window.addEventListener("resize", colocarBaco);

  window.BacoWalker = {
    iniciar,
    detener: detenerAnimacion,
    actualizarClima: (codigo) => {
      weatherCode = codigo;
      actualizarClima();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, {
      once: true
    });
  } else {
    iniciar();
  }
})();
