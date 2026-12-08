
(() => {
  "use strict";

  const CONTAINER_ID = "envLayer";
  const SIZE = 34;
  const SPEED = 38;

  let baco = null;
  let grass = null;
  let container = null;
  let frameId = null;
  let observer = null;
  let lastTime = 0;
  let position = 0;
  let direction = 1;
  let reducedMotion = false;

  const motionQuery = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function crearPasto() {
    grass = document.createElement("div");
    grass.id = "baco-grass";

    Object.assign(grass.style, {
      position: "absolute",
      left: "0",
      bottom: "0",
      width: "100%",
      height: "29px",
      background:
        "linear-gradient(to bottom, #78b94c 0%, #579b38 38%, #39752d 100%)",
      borderTop: "3px solid #a4d86a",
      boxSizing: "border-box",
      zIndex: "3",
      pointerEvents: "none"
    });

    // Pequeñas briznas decorativas.
    grass.innerHTML = `
      <div style="
        position:absolute;
        top:-9px;
        left:0;
        width:100%;
        height:10px;
        background:repeating-linear-gradient(
          105deg,
          transparent 0 8px,
          #80c957 8px 11px,
          transparent 11px 17px
        );
      "></div>
    `;

    container.appendChild(grass);
  }

  function crearBaco() {
    baco = document.createElement("div");
    baco.id = "baco-walker";
    baco.textContent = "🐢";

    Object.assign(baco.style, {
      position: "absolute",
      left: "0",
      top: "0",
      width: SIZE + "px",
      height: SIZE + "px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "29px",
      lineHeight: "1",
      zIndex: "4",
      pointerEvents: "none",
      transformOrigin: "center bottom",
      willChange: "transform",
      filter: "drop-shadow(0 2px 2px rgba(0,0,0,.25))"
    });

    container.appendChild(baco);
  }

  function detenerAnimacion() {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }

    lastTime = 0;
  }

  function colocarBaco() {
    if (!container || !baco || !grass) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const maxX = Math.max(0, width - SIZE - 4);

    // Baco camina justo encima del pasto.
    const y = Math.max(0, height - 29 - SIZE + 5);

    position = Math.min(position, maxX);

    baco.style.transform =
      `translate3d(${position}px, ${y}px, 0) scaleX(${direction})`;
  }

  function animar(timestamp) {
    if (!baco || !container || !baco.isConnected) return;

    if (!lastTime) lastTime = timestamp;

    const delta = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    const maxX = Math.max(0, container.clientWidth - SIZE - 4);

    position += direction * SPEED * delta;

    if (position >= maxX) {
      position = maxX;
      direction = -1;
    }

    if (position <= 0) {
      position = 0;
      direction = 1;
    }

    colocarBaco();

    frameId = requestAnimationFrame(animar);
  }

  function iniciarAnimacion() {
    detenerAnimacion();

    if (motionQuery.matches || document.hidden) {
      colocarBaco();
      return;
    }

    frameId = requestAnimationFrame(animar);
  }

  function asegurarBaco() {
    const nuevoContainer = document.getElementById(CONTAINER_ID);

    if (!nuevoContainer) return;

    if (container !== nuevoContainer) {
      detenerAnimacion();
      container = nuevoContainer;
      baco = null;
      grass = null;
    }

    if (!grass || !grass.isConnected) {
      crearPasto();
    }

    if (!baco || !baco.isConnected) {
      baco = null;
      crearBaco();
      position = 0;
      direction = 1;
      iniciarAnimacion();
    } else {
      colocarBaco();
    }
  }

  function iniciar() {
    asegurarBaco();

    const weatherWindow = document.getElementById("weatherWindow");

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

  motionQuery.addEventListener("change", () => {
    if (motionQuery.matches) {
      detenerAnimacion();
      colocarBaco();
    } else {
      iniciarAnimacion();
    }
  });

  window.addEventListener("resize", colocarBaco);

  window.BacoWalker = {
    iniciar,
    detener: detenerAnimacion
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, {
      once: true
    });
  } else {
    iniciar();
  }
})();
