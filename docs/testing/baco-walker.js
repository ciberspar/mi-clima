
(() => {
  "use strict";

  const GRASS_HEIGHT = 18;
  const WALK_SPEED = 42;
  const EDGE_PAUSE = 900;

  let animationFrame = null;
  let lastTime = 0;
  let position = 0;
  let direction = 1;
  let pauseUntil = 0;
  let observer = null;

  let environment = null;
  let turtle = null;
  let grass = null;
  let styleElement = null;

  function crearEstilos() {
    if (document.getElementById("baco-walker-styles")) return;

    styleElement = document.createElement("style");
    styleElement.id = "baco-walker-styles";

    styleElement.textContent = `
      #baco-grass {
        position: absolute;
        left: 0;
        bottom: 0;
        width: 100%;
        height: ${GRASS_HEIGHT}px;
        z-index: 1;
        pointer-events: none;
        background:
          linear-gradient(
            to bottom,
            #72a94c 0px,
            #548d39 3px,
            #39732d 100%
          );
        border-top: 2px solid #91c96b;
        box-sizing: border-box;
      }

      #baco-walker {
        position: absolute;
        left: 0;
        bottom: ${GRASS_HEIGHT - 3}px;
        z-index: 2;
        font-size: 35px;
        line-height: 1;
        transform: scaleX(1);
        transform-origin: center bottom;
        pointer-events: none;
        user-select: none;
        will-change: left, transform;
        filter: drop-shadow(0 2px 2px rgba(0,0,0,.25));
      }

      #baco-walker.walking {
        animation: baco-bounce .38s ease-in-out infinite alternate;
      }

      @keyframes baco-bounce {
        from { translate: 0 0; }
        to   { translate: 0 -3px; }
      }

      @media (prefers-reduced-motion: reduce) {
        #baco-walker.walking {
          animation: none;
        }
      }
    `;

    document.head.appendChild(styleElement);
  }

  function crearPasto() {
    if (!environment) return;

    grass = document.createElement("div");
    grass.id = "baco-grass";

    environment.appendChild(grass);
  }

  function crearBaco() {
    if (!environment) return;

    turtle = document.createElement("div");
    turtle.id = "baco-walker";
    turtle.textContent = "🐢";
    turtle.setAttribute("aria-label", "Baco caminando");
    turtle.classList.add("walking");

    environment.appendChild(turtle);
  }

  function mantenerElementos() {
    if (!environment) return;

    if (!document.getElementById("baco-grass")) {
      crearPasto();
    }

    if (!document.getElementById("baco-walker")) {
      crearBaco();
    }

    grass = document.getElementById("baco-grass");
    turtle = document.getElementById("baco-walker");
  }

  function actualizarPosicion() {
    if (!environment || !turtle) return;

    const ancho = environment.clientWidth;
    const anchoBaco = turtle.offsetWidth;
    const limite = Math.max(0, ancho - anchoBaco);

    position = Math.max(0, Math.min(position, limite));

    turtle.style.left = `${position}px`;
    turtle.style.transform = `scaleX(${direction})`;
  }

  function animar(timestamp) {
    if (!environment || !turtle) return;

    if (!lastTime) lastTime = timestamp;

    const delta = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    const ancho = environment.clientWidth;
    const anchoBaco = turtle.offsetWidth;
    const limite = Math.max(0, ancho - anchoBaco);

    if (timestamp >= pauseUntil) {
      position += direction * WALK_SPEED * delta;

      if (position >= limite) {
        position = limite;
        direction = -1;
        pauseUntil = timestamp + EDGE_PAUSE;
      } else if (position <= 0) {
        position = 0;
        direction = 1;
        pauseUntil = timestamp + EDGE_PAUSE;
      }
    }

    actualizarPosicion();

    animationFrame = requestAnimationFrame(animar);
  }

  function iniciar() {
    environment = document.getElementById("envLayer");

    if (!environment) {
      console.warn("Baco Walker: no se encontró #envLayer.");
      return;
    }

    detener();

    crearEstilos();
    mantenerElementos();

    position = 0;
    direction = 1;
    pauseUntil = 0;
    lastTime = 0;

    actualizarPosicion();

    animationFrame = requestAnimationFrame(animar);

    observer = new MutationObserver(() => {
      mantenerElementos();
      actualizarPosicion();
    });

    observer.observe(environment, {
      childList: true
    });

    window.addEventListener("resize", actualizarPosicion);
  }

  function detener() {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    window.removeEventListener("resize", actualizarPosicion);
  }

  window.BacoWalker = {
    iniciar,
    detener,
    actualizar: actualizarPosicion
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  } else {
    iniciar();
  }
})();
