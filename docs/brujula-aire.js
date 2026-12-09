
(() => {
  "use strict";

  const STYLE_ID = "brujula-aire-estilos";
  const COMPASS_ID = "brujula-aire";

  function obtenerDatosViento() {
    try {
      if (typeof datosClimaGlobal === "undefined") return null;

      const actual = datosClimaGlobal?.current;
      if (!actual) return null;

      const direccion = Number(actual.wind_direction_10m);
      const velocidad = Number(actual.wind_speed_10m);

      if (!Number.isFinite(direccion)) return null;

      return {
        grados: ((direccion % 360) + 360) % 360,
        velocidad: Number.isFinite(velocidad) ? velocidad : null
      };
    } catch (error) {
      return null;
    }
  }

  function obtenerCardinal(grados) {
    const direcciones = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
    return direcciones[Math.round(grados / 45) % 8];
  }

  function crearEstilos() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;

    style.textContent = `
      #${COMPASS_ID} {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 13px;
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 13px;
        background: var(--card);
        border: 1px solid var(--line);
        color: var(--ink);
        animation: brujulaEntrada .25s ease-out;
      }

      @keyframes brujulaEntrada {
        from {
          opacity: 0;
          transform: translateY(5px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      #${COMPASS_ID} .brujula-circulo {
        position: relative;
        width: 66px;
        height: 66px;
        flex: 0 0 66px;
        border: 1px solid var(--line);
        border-radius: 50%;
        background: var(--mist);
      }

      #${COMPASS_ID} .brujula-punto {
        position: absolute;
        font-size: 9px;
        font-weight: 800;
        color: var(--muted);
      }

      #${COMPASS_ID} .brujula-n {
        top: 3px;
        left: 50%;
        transform: translateX(-50%);
        color: #e05252;
      }

      #${COMPASS_ID} .brujula-s {
        bottom: 3px;
        left: 50%;
        transform: translateX(-50%);
      }

      #${COMPASS_ID} .brujula-e {
        right: 5px;
        top: 50%;
        transform: translateY(-50%);
      }

      #${COMPASS_ID} .brujula-o {
        left: 5px;
        top: 50%;
        transform: translateY(-50%);
      }

      #${COMPASS_ID} .brujula-aguja {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform .7s cubic-bezier(.2,.8,.2,1);
      }

      #${COMPASS_ID} .brujula-flecha {
        width: 8px;
        height: 31px;
        position: relative;
      }

      #${COMPASS_ID} .brujula-flecha::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-bottom: 17px solid #e05252;
      }

      #${COMPASS_ID} .brujula-flecha::after {
        content: "";
        position: absolute;
        top: 15px;
        left: 2px;
        width: 4px;
        height: 15px;
        background: var(--muted);
        border-radius: 3px;
      }

      #${COMPASS_ID} .brujula-centro {
        position: absolute;
        width: 6px;
        height: 6px;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        background: var(--ink);
        border: 1px solid var(--card);
        border-radius: 50%;
      }

      #${COMPASS_ID} .brujula-info {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }

      #${COMPASS_ID} .brujula-titulo {
        font-size: .68rem;
        font-weight: 700;
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: .04em;
      }

      #${COMPASS_ID} .brujula-direccion {
        font-size: 1.1rem;
        font-weight: 800;
        color: var(--ink);
      }

      #${COMPASS_ID} .brujula-velocidad {
        font-size: .72rem;
        color: var(--muted);
      }

      @media (prefers-reduced-motion: reduce) {
        #${COMPASS_ID},
        #${COMPASS_ID} .brujula-aguja {
          animation: none;
          transition: none;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function eliminarBrujula() {
    document.getElementById(COMPASS_ID)?.remove();
  }

  function mostrarBrujula() {
    const scroll = document.getElementById("hourlyScroll");
    if (!scroll) return;

    const tarjeta = scroll.closest(".hourly-card");
    if (!tarjeta) return;

    const datos = obtenerDatosViento();

    if (!datos) {
      eliminarBrujula();
      return;
    }

    crearEstilos();

    let brujula = document.getElementById(COMPASS_ID);

    if (!brujula) {
      brujula = document.createElement("div");
      brujula.id = COMPASS_ID;

      brujula.innerHTML = `
        <div class="brujula-circulo">
          <span class="brujula-punto brujula-n">N</span>
          <span class="brujula-punto brujula-s">S</span>
          <span class="brujula-punto brujula-e">E</span>
          <span class="brujula-punto brujula-o">O</span>

          <div class="brujula-aguja">
            <div class="brujula-flecha"></div>
          </div>

          <div class="brujula-centro"></div>
        </div>

        <div class="brujula-info">
          <span class="brujula-titulo">Dirección actual</span>
          <span class="brujula-direccion"></span>
          <span class="brujula-velocidad"></span>
        </div>
      `;

      scroll.insertAdjacentElement("afterend", brujula);
    }

    const cardinal = obtenerCardinal(datos.grados);

    brujula.querySelector(".brujula-aguja").style.transform =
      `rotate(${datos.grados}deg)`;

    brujula.querySelector(".brujula-direccion").textContent =
      `${cardinal} · ${Math.round(datos.grados)}°`;

    brujula.querySelector(".brujula-velocidad").textContent =
      datos.velocidad === null
        ? "Velocidad no disponible"
        : `Viento: ${Math.round(datos.velocidad)} km/h`;
  }

  function actualizar() {
    const botonViento = document.querySelector(
      '.hourly-toggles button[onclick*="cambiarVistaHoraria(\'viento\'"]'
    );

    if (botonViento?.classList.contains("active")) {
      mostrarBrujula();
    } else {
      eliminarBrujula();
    }
  }

  document.addEventListener("click", event => {
    const boton = event.target.closest(".hourly-toggles button");
    if (!boton) return;

    requestAnimationFrame(actualizar);
  });

  window.addEventListener("climag:weather-updated", () => {
    setTimeout(actualizar, 0);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", actualizar);
  } else {
    actualizar();
  }

  window.BrujulaAire = {
    actualizar,
    mostrar: mostrarBrujula,
    ocultar: eliminarBrujula
  };
})();
