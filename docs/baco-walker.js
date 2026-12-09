
(() => {
  "use strict";

  const CONFIG = {
    velocidad: 34,
    velocidadAsustado: 95,
    pausaExtremos: 700,
    duracionSusto: 2300,
    alturaPasto: 18,
    margen: 8
  };

  let contenedor = null;
  let turtle = null;
  let suelo = null;

  let posicion = 0;
  let direccion = 1;
  let pausaHasta = 0;
  let asustadoHasta = 0;
  let ultimoTiempo = 0;
  let animacion = null;
  let observador = null;
  let iniciado = false;

  const ESTILO_ID = "baco-walker-estilos";
  const BACO_ID = "baco-walker";
  const SUELO_ID = "baco-walker-ground";

  function crearEstilos() {
    if (document.getElementById(ESTILO_ID)) return;

    const style = document.createElement("style");
    style.id = ESTILO_ID;

    style.textContent = `
      #${SUELO_ID} {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        height: ${CONFIG.alturaPasto}px;
        background: linear-gradient(
          to bottom,
          #65a30d,
          #4d7c0f
        );
        z-index: 1;
        pointer-events: none;
      }

      #${BACO_ID} {
        position: absolute;
        bottom: ${CONFIG.alturaPasto}px;
        left: 0;
        z-index: 2;
        font-size: 35px;
        line-height: 1;
        user-select: none;
        pointer-events: none;
        transform: scaleX(1);
        transform-origin: center bottom;
        will-change: left, transform;
        filter: drop-shadow(0 2px 2px rgba(0,0,0,.2));
      }

      #${BACO_ID}.scared {
        animation: baco-scare .12s ease-in-out 8;
        filter:
          drop-shadow(0 0 5px #facc15)
          drop-shadow(0 2px 2px rgba(0,0,0,.2));
      }

      #${BACO_ID}.hiding {
        transform: scaleX(1) scaleY(.55) !important;
      }

      @keyframes baco-scare {
        0%, 100% { translate: 0 0; }
        50% { translate: 0 -8px; }
      }

      @media (prefers-reduced-motion: reduce) {
        #${BACO_ID}.scared {
          animation: none;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function crearElementos() {
    if (!contenedor) return;

    crearEstilos();

    if (!suelo || !suelo.isConnected) {
      suelo = document.getElementById(SUELO_ID);

      if (!suelo) {
        suelo = document.createElement("div");
        suelo.id = SUELO_ID;
        contenedor.appendChild(suelo);
      }
    }

    if (!turtle || !turtle.isConnected) {
      turtle = document.getElementById(BACO_ID);

      if (!turtle) {
        turtle = document.createElement("div");
        turtle.id = BACO_ID;
        turtle.textContent = "🐢";
        turtle.setAttribute("aria-hidden", "true");
        contenedor.appendChild(turtle);
      }
    }
  }

  function limitarPosicion() {
    if (!contenedor || !turtle) return;

    const anchoContenedor = contenedor.clientWidth;
    const anchoBaco = turtle.offsetWidth;

    const maximo = Math.max(
      CONFIG.margen,
      anchoContenedor - anchoBaco - CONFIG.margen
    );

    posicion = Math.max(
      CONFIG.margen,
      Math.min(posicion, maximo)
    );
  }

  function actualizarPosicion() {
    if (!turtle || !turtle.isConnected) return;

    limitarPosicion();

    turtle.style.left = `${posicion}px`;
    turtle.style.transform = `scaleX(${direccion})`;
  }

  function animar(tiempo) {
    if (!iniciado) return;

    if (!contenedor || !contenedor.isConnected) {
      detener();
      return;
    }

    if (!turtle || !turtle.isConnected) {
      crearElementos();
    }

    if (!ultimoTiempo) ultimoTiempo = tiempo;

    const delta = Math.min(
      (tiempo - ultimoTiempo) / 1000,
      0.05
    );

    ultimoTiempo = tiempo;

    if (tiempo >= pausaHasta) {
      const ancho = contenedor.clientWidth;
      const anchoBaco = turtle.offsetWidth;

      const limiteDerecho = Math.max(
        CONFIG.margen,
        ancho - anchoBaco - CONFIG.margen
      );

      const velocidad = tiempo < asustadoHasta
        ? CONFIG.velocidadAsustado
        : CONFIG.velocidad;

      posicion += direccion * velocidad * delta;

      if (posicion >= limiteDerecho) {
        posicion = limiteDerecho;
        direccion = -1;
        pausaHasta = tiempo + CONFIG.pausaExtremos;
      } else if (posicion <= CONFIG.margen) {
        posicion = CONFIG.margen;
        direccion = 1;
        pausaHasta = tiempo + CONFIG.pausaExtremos;
      }
    }

    actualizarPosicion();

    animacion = requestAnimationFrame(animar);
  }

  function asustar(duracion = CONFIG.duracionSusto) {
    if (!iniciado || !turtle) return;

    const ahora = performance.now();

    asustadoHasta = Math.max(
      asustadoHasta,
      ahora + duracion
    );

    direccion *= -1;
    pausaHasta = 0;

    turtle.classList.remove("hiding");
    turtle.classList.remove("scared");

    void turtle.offsetWidth;

    turtle.classList.add("scared");

    window.setTimeout(() => {
      if (turtle && turtle.isConnected &&
          performance.now() >= asustadoHasta) {
        turtle.classList.remove("scared");
      }
    }, duracion + 50);
  }

  function esconderse(duracion = 1800) {
    if (!turtle) return;

    asustar(duracion);
    turtle.classList.add("hiding");

    window.setTimeout(() => {
      if (turtle && turtle.isConnected) {
        turtle.classList.remove("hiding");
      }
    }, duracion);
  }

  function iniciar() {
    if (iniciado) return;

    contenedor = document.getElementById("envLayer");

    if (!contenedor) {
      console.warn("Baco Walker: no se encontró #envLayer.");
      return;
    }

    iniciado = true;

    crearElementos();

    posicion = CONFIG.margen;
    direccion = 1;
    pausaHasta = 0;
    asustadoHasta = 0;
    ultimoTiempo = 0;

    actualizarPosicion();

    if (observador) observador.disconnect();

    observador = new MutationObserver(() => {
      if (!iniciado || !contenedor) return;

      if (!suelo || !suelo.isConnected ||
          !turtle || !turtle.isConnected) {
        crearElementos();
        actualizarPosicion();
      }
    });

    observador.observe(contenedor, {
      childList: true
    });

    animacion = requestAnimationFrame(animar);
  }

  function detener() {
    iniciado = false;

    if (animacion !== null) {
      cancelAnimationFrame(animacion);
      animacion = null;
    }

    if (observador) {
      observador.disconnect();
      observador = null;
    }

    if (turtle) turtle.remove();
    if (suelo) suelo.remove();

    turtle = null;
    suelo = null;
    ultimoTiempo = 0;
  }

  function actualizar() {
    if (!iniciado) return;

    crearElementos();
    actualizarPosicion();
  }

  window.BacoWalker = {
    iniciar,
    detener,
    actualizar,
    asustar,
    esconderse
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, {
      once: true
    });
  } else {
    iniciar();
  }
})();
