
(() => {
  "use strict";

  const CODIGOS_TORMENTA = [95, 96, 99];

  let activo = false;
  let temporizador = null;
  let envLayer = null;

  const estilo = document.createElement("style");
  estilo.id = "rayos-tormenta-estilos";

  estilo.textContent = `
    .rg-flash {
      position: absolute;
      inset: 0;
      z-index: 0;
      background: rgba(220, 235, 255, .85);
      opacity: 0;
      pointer-events: none;
    }

    .rg-flash.disparar {
      animation: rg-destello .32s ease-out;
    }

    @keyframes rg-destello {
      0% { opacity: 0; }
      12% { opacity: .95; }
      28% { opacity: .08; }
      42% { opacity: .75; }
      100% { opacity: 0; }
    }

    .rg-bolt {
      position: absolute;
      top: 0;
      height: calc(100% - 17px);
      width: 42px;
      z-index: 3;
      pointer-events: none;
      background: linear-gradient(
        90deg,
        #bfdbfe,
        #ffffff,
        #fef08a
      );
      filter:
        drop-shadow(0 0 9px #fff)
        drop-shadow(0 0 15px #60a5fa);
      clip-path: polygon(
        55% 0, 100% 0, 61% 39%,
        88% 39%, 20% 100%, 39% 54%,
        8% 54%
      );
      animation: rg-rayo .32s ease-out forwards;
    }

    @keyframes rg-rayo {
      0% { opacity: 0; }
      10% { opacity: 1; }
      35% { opacity: .95; }
      100% { opacity: 0; }
    }

    .rg-fire {
      position: absolute;
      bottom: 12px;
      z-index: 3;
      font-size: 22px;
      transform-origin: center bottom;
      animation: rg-fuego 1.5s ease-out forwards;
      pointer-events: none;
      filter: drop-shadow(0 0 5px #fb923c);
    }

    @keyframes rg-fuego {
      0% { opacity: 0; transform: scale(.3); }
      20% { opacity: 1; transform: scale(1.15); }
      65% { opacity: .9; transform: scale(.85); }
      100% {
        opacity: 0;
        transform: scale(.3) translateY(-8px);
      }
    }

    .rg-smoke {
      position: absolute;
      bottom: 25px;
      z-index: 3;
      font-size: 17px;
      opacity: 0;
      animation: rg-humo 1.5s ease-out forwards;
      pointer-events: none;
    }

    @keyframes rg-humo {
      0% { opacity: 0; transform: translateY(0); }
      30% { opacity: .55; }
      100% { opacity: 0; transform: translateY(-20px); }
    }

    .rg-storm-cloud {
      position: absolute;
      top: 3px;
      left: 15%;
      z-index: 1;
      font-size: 38px;
      opacity: .9;
      filter: grayscale(1) brightness(.45);
      pointer-events: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .rg-flash, .rg-bolt, .rg-fire, .rg-smoke {
        animation-duration: .01ms !important;
      }
    }
  `;

  function instalarEstilos() {
    if (!document.getElementById(estilo.id)) {
      document.head.appendChild(estilo);
    }
  }

  function asegurarElementosTormenta() {
    if (!envLayer || !envLayer.isConnected) return;

    if (!envLayer.querySelector(".rg-storm-cloud")) {
      const nube = document.createElement("div");
      nube.className = "rg-storm-cloud";
      nube.textContent = "⛈️";
      envLayer.appendChild(nube);
    }

    if (!envLayer.querySelector(".rg-flash")) {
      const flash = document.createElement("div");
      flash.className = "rg-flash";
      envLayer.appendChild(flash);
    }
  }

  function limpiar() {
    if (temporizador !== null) {
      clearTimeout(temporizador);
      temporizador = null;
    }

    if (envLayer) {
      envLayer.querySelectorAll(
        ".rg-flash, .rg-bolt, .rg-fire, .rg-smoke, .rg-storm-cloud"
      ).forEach(elemento => elemento.remove());
    }

    activo = false;
  }

  function crearDestello() {
    temporizador = null;

    if (!activo || !envLayer || !envLayer.isConnected) return;

    asegurarElementosTormenta();

    const flash = document.createElement("div");
    flash.className = "rg-flash";
    envLayer.appendChild(flash);

    requestAnimationFrame(() => {
      flash.classList.add("disparar");
    });

    const ancho = envLayer.clientWidth;
    const x = 25 + Math.random() * Math.max(1, ancho - 70);

    const rayo = document.createElement("div");
    rayo.className = "rg-bolt";
    rayo.style.left = `${x}px`;
    envLayer.appendChild(rayo);

    const fuego = document.createElement("div");
    fuego.className = "rg-fire";
    fuego.textContent = "🔥";
    fuego.style.left = `${x + 5}px`;
    envLayer.appendChild(fuego);

    const humo = document.createElement("div");
    humo.className = "rg-smoke";
    humo.textContent = "💨";
    humo.style.left = `${x + 8}px`;
    envLayer.appendChild(humo);

    if (
      window.BacoWalker &&
      typeof window.BacoWalker.asustar === "function"
    ) {
      window.BacoWalker.asustar(2300);
    }

    window.setTimeout(() => {
      flash.remove();
      rayo.remove();
      fuego.remove();
      humo.remove();
    }, 1700);

    programarRayo();
  }

  function programarRayo() {
    if (!activo || temporizador !== null) return;

    const espera = 3500 + Math.random() * 3500;

    temporizador = window.setTimeout(() => {
      crearDestello();
    }, espera);
  }

  function actualizar(codigo) {
    envLayer = document.getElementById("envLayer");

    if (!envLayer) {
      limpiar();
      return;
    }

    if (!CODIGOS_TORMENTA.includes(Number(codigo))) {
      limpiar();
      return;
    }

    instalarEstilos();

    activo = true;

    // Si el entorno fue reconstruido, recuperamos la nube y el destello.
    asegurarElementosTormenta();

    // Solo se programa un ciclo de rayos.
    programarRayo();
  }

  function conectar() {
    instalarEstilos();

    if (typeof window.actualizarEntornoRealista !== "function") {
      console.warn(
        "Rayos: no se encontró actualizarEntornoRealista."
      );
      return;
    }

    const original = window.actualizarEntornoRealista;

    window.actualizarEntornoRealista = function (...args) {
      const resultado = original.apply(this, args);

      actualizar(args[0]);

      return resultado;
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectar, {
      once: true
    });
  } else {
    conectar();
  }

  window.RayosTormenta = {
    actualizar,
    limpiar
  };
})();
