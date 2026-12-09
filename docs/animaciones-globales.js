
(() => {
  "use strict";

  const ESTILO_ID = "climag-global-animations";

  const CSS = `
    .climag-enter {
      animation: weekCardIn .4s ease both;
    }

    @keyframes weekCardIn {
      from {
        opacity: 0;
        transform: translateY(7px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .climag-enter {
        animation: none !important;
      }
    }
  `;

  function instalarEstilos() {
    if (document.getElementById(ESTILO_ID)) return;

    const style = document.createElement("style");
    style.id = ESTILO_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const ELEMENTOS = {
    hoy: [
      ".hourly-card",
      "#tab-hoy > .stats",
      "#tab-hoy > .btn",
      "#tab-hoy .stat"
    ],

    aire: [
      ".aqi-banner",
      "#tab-aire > .stats",
      "#tab-aire .stat"
    ],

    mapa: [
      ".map-intro",
      ".map-controls",
      "#map-container",
      ".map-note"
    ],

    resumen: [
      ".summary-card",
      "#climaGResumenesSemanales",
      ".integration-note"
    ]
  };

  function animarPestana(nombre) {
    if (nombre === "semana") return;

    const panel = document.getElementById("tab-" + nombre);
    if (!panel || !ELEMENTOS[nombre]) return;

    const encontrados = new Set();

    ELEMENTOS[nombre].forEach(selector => {
      panel.querySelectorAll(selector).forEach(elemento => {
        encontrados.add(elemento);
      });
    });

    const elementos = [...encontrados].filter(elemento => {
      return elemento.getClientRects().length > 0;
    });

    elementos.forEach((elemento, index) => {
      elemento.classList.remove("climag-enter");
      elemento.style.animationDelay = Math.min(index * 45, 225) + "ms";

      // Reinicia la animación al volver a entrar en la pestaña.
      void elemento.offsetWidth;

      elemento.classList.add("climag-enter");
    });
  }

  function iniciar() {
    instalarEstilos();

    const navegacion = document.querySelector("nav.tabs");
    if (!navegacion) return;

    navegacion.addEventListener("click", event => {
      const boton = event.target.closest("button[data-tab]");
      if (!boton) return;

      const nombre = boton.dataset.tab;

      requestAnimationFrame(() => {
        animarPestana(nombre);
      });
    });

    // Animar también la pestaña que aparece al abrir Clima G.
    requestAnimationFrame(() => {
      const activa = document.querySelector("nav.tabs button.active");
      if (activa) animarPestana(activa.dataset.tab);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  } else {
    iniciar();
  }

  window.ClimaGAnimaciones = {
    actualizar: animarPestana
  };
})();
