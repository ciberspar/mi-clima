
(() => {
  "use strict";

  /*
   * Clima G — entorno atmosférico
   * Todo el entorno visual se controla desde este archivo.
   * Los textos meteorológicos permanecen en index.html.
   */

  const ENV_ID = "envLayer";
  const STYLE_ID = "clima-entorno-styles";
  const REDUCED_MOTION = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)"
  ).matches || false;

  let efectoManual = null;
  let ultimoTiempo = null;
  let eventosGDACS = [];
  let ultimoTipoReal = "";

  const TIPOS = {
    earthquake: { label: "Sismo", icon: "🌍" },
    volcano: { label: "Actividad volcánica", icon: "🌋" },
    flood: { label: "Inundación", icon: "🌊" },
    cyclone: { label: "Ciclón tropical", icon: "🌀" },
    tsunami: { label: "Tsunami", icon: "🌊" },
    wildfire: { label: "Incendio forestal", icon: "🔥" }
  };

  const LLUVIA = [51, 53, 55, 61, 63, 65, 80, 81, 82, 95];
  const NIEVE = [71, 73, 75, 77, 85, 86];
  const NIEBLA = [45, 48];
  const GRANIZO = [96, 99];

  function envLayer() {
    return document.getElementById(ENV_ID);
  }

  // --------------------------------------------------
  // ESTILOS
  // --------------------------------------------------

  function instalarEstilos() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;

    style.textContent = `
      #${ENV_ID} {
        position: absolute;
        isolation: isolate;
        overflow: hidden;
      }

      #${ENV_ID} .ce-atmosphere {
        position: absolute;
        pointer-events: none;
      }

      /* SOL */

      #${ENV_ID} .ce-sun {
        z-index: 1;
        width: 43px;
        height: 43px;
        top: 12px;
        right: 18px;
        border-radius: 50%;
        background: radial-gradient(
          circle,
          #fff7ae 0%,
          #facc15 65%,
          #f59e0b 100%
        );
        box-shadow: 0 0 22px rgba(250,204,21,.55);
        animation: ceSunPulse 4s ease-in-out infinite alternate;
      }

      @keyframes ceSunPulse {
        to {
          box-shadow: 0 0 32px rgba(250,204,21,.8);
        }
      }

      /* NUBES */

      #${ENV_ID} .ce-cloud {
        z-index: 2;
        width: 65px;
        height: 21px;
        top: 28px;
        left: 12px;
        border-radius: 30px;
        background: #f8fafc;
        opacity: .9;
        filter: drop-shadow(0 2px 3px rgba(0,0,0,.12));
        animation: ceCloudMove 9s ease-in-out infinite alternate;
      }

      #${ENV_ID} .ce-cloud::before,
      #${ENV_ID} .ce-cloud::after {
        content: "";
        position: absolute;
        bottom: 7px;
        border-radius: 50%;
        background: inherit;
      }

      #${ENV_ID} .ce-cloud::before {
        width: 29px;
        height: 29px;
        left: 10px;
      }

      #${ENV_ID} .ce-cloud::after {
        width: 36px;
        height: 36px;
        right: 8px;
      }

      @keyframes ceCloudMove {
        to { transform: translateX(13px); }
      }

      /* LLUVIA */

      #${ENV_ID} .ce-rain-drop {
        z-index: 4;
        top: -25px;
        width: 2px;
        height: 19px;
        border-radius: 2px;
        background: rgba(191,219,254,.9);
        animation: ceRainFall .65s linear infinite;
      }

      @keyframes ceRainFall {
        to {
          transform: translate(-13px,145px);
          opacity: .1;
        }
      }

      /* PASTO */

      #${ENV_ID} .ce-ground {
        z-index: 3;
        bottom: 0;
        left: 0;
        width: 100%;
        height: 16px;
        background: linear-gradient(
          to bottom,
          #4ade80,
          #166534 55%,
          #14532d
        );
        overflow: hidden;
        box-shadow: 0 -2px 8px rgba(34,197,94,.2);
      }

      #${ENV_ID} .ce-ground::before {
        content: "";
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(
          105deg,
          transparent 0 5px,
          rgba(187,247,208,.8) 5px 6px,
          transparent 6px 10px
        );
      }

      #${ENV_ID} .ce-splash {
        z-index: 4;
        bottom: 12px;
        width: 8px;
        height: 4px;
        border: 1px solid rgba(219,234,254,.85);
        border-top: 0;
        border-radius: 50%;
        animation: ceSplash .65s ease-out infinite;
      }

      @keyframes ceSplash {
        0% {
          transform: scale(.2);
          opacity: 0;
        }
        35% {
          transform: scale(1);
          opacity: .9;
        }
        100% {
          transform: scale(1.8);
          opacity: 0;
        }
      }

      /* GRANIZO */

      #${ENV_ID} .ce-hail {
        z-index: 5;
        top: -8px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #e0f2fe;
        border: 1px solid #7dd3fc;
        box-shadow: 0 0 5px rgba(186,230,253,.8);
        animation: ceHailMelt 5s ease-in forwards;
      }

      @keyframes ceHailMelt {
        0% {
          transform: translate(0,-8px) scale(1);
          opacity: 0;
        }
        12% { opacity: 1; }
        48% {
          transform: translate(-12px,65px) scale(1.1);
          opacity: 1;
        }
        68% {
          transform: translate(-15px,83px) scale(.7);
          opacity: .7;
        }
        85% {
          transform: translate(-17px,90px) scale(.25);
          opacity: .35;
          filter: blur(1px);
        }
        100% {
          transform: translate(-18px,94px) scale(0);
          opacity: 0;
          filter: blur(2px);
        }
      }

      /* NIEVE */

      #${ENV_ID} .ce-snow {
        z-index: 4;
        top: -8px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: white;
        box-shadow: 0 0 4px white;
        animation: ceSnowFall 4s linear infinite;
      }

      @keyframes ceSnowFall {
        to {
          transform: translate(15px,145px);
          opacity: .2;
        }
      }

      /* NIEBLA */

      #${ENV_ID} .ce-fog {
        z-index: 5;
        inset: 0;
        background: linear-gradient(
          90deg,
          rgba(226,232,240,.05),
          rgba(226,232,240,.7),
          rgba(226,232,240,.1)
        );
        animation: ceFogMove 6s ease-in-out infinite alternate;
      }

      @keyframes ceFogMove {
        to { transform: translateX(18px); opacity: .45; }
      }

      /* EFECTOS ESPECIALES */

      #${ENV_ID} .ce-env-label {
        position: absolute;
        z-index: 10;
        left: 8px;
        right: 8px;
        bottom: 7px;
        width: max-content;
        max-width: calc(100% - 16px);
        margin: auto;
        padding: 5px 9px;
        border-radius: 999px;
        color: white;
        background: rgba(15,23,42,.78);
        border: 1px solid rgba(255,255,255,.35);
        font: 700 10px/1.3 system-ui,sans-serif;
        text-align: center;
      }

      #${ENV_ID} .ce-env-particle {
        position: absolute;
        pointer-events: none;
      }

      #${ENV_ID} .ce-ash {
        z-index: 4;
        top: -8px;
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: #57534e;
        animation: ceAshFall 5s linear infinite;
      }

      @keyframes ceAshFall {
        to {
          transform: translate(35px,150px) rotate(180deg);
          opacity: .1;
        }
      }

      #${ENV_ID} .ce-waterline {
        position: absolute;
        z-index: 6;
        left: -5%;
        right: -5%;
        bottom: -4px;
        height: 38%;
        border-radius: 48% 52% 0 0;
        background: linear-gradient(
          180deg,
          rgba(125,211,252,.52),
          rgba(2,132,199,.78)
        );
        animation: ceWater 4s ease-in-out infinite alternate;
      }

      @keyframes ceWater {
        from { transform: translateY(15px) scaleX(.96); }
        to { transform: translateY(-5px) scaleX(1.04); }
      }

      #${ENV_ID} .ce-volcano-haze {
        position: absolute;
        inset: 0;
        z-index: 5;
        background: linear-gradient(
          180deg,
          rgba(71,65,60,.28),
          transparent 75%
        );
      }

      #${ENV_ID} .ce-cyclone-swirl {
        position: absolute;
        z-index: 6;
        width: 105px;
        height: 75px;
        top: 18px;
        left: 50%;
        border-radius: 50%;
        border: 8px solid rgba(226,232,240,.28);
        border-left-color: rgba(255,255,255,.75);
        animation: ceSwirl 2.5s linear infinite;
      }

      @keyframes ceSwirl {
        to { rotate: 360deg; }
      }

      #${ENV_ID} .ce-quake-wash {
        position: absolute;
        inset: 0;
        z-index: 7;
        background: linear-gradient(
          110deg,
          transparent,
          rgba(255,255,255,.15),
          transparent
        );
        animation: ceQuakeFlash 1.8s ease-in-out infinite;
      }

      @keyframes ceQuakeFlash {
        50% { opacity: .25; }
      }

      #${ENV_ID} .ce-real-alert,
      #${ENV_ID} .ce-sim-alert {
        position: absolute;
        z-index: 12;
        top: 6px;
        left: 6px;
        right: 6px;
        padding: 5px 8px;
        border-radius: 9px;
        text-align: center;
        color: white;
        font: 700 10px/1.35 system-ui,sans-serif;
      }

      #${ENV_ID} .ce-real-alert {
        background: rgba(127,29,29,.88);
        border: 1px solid rgba(254,202,202,.75);
      }

      #${ENV_ID} .ce-sim-alert {
        background: rgba(30,64,175,.86);
        border: 1px solid rgba(191,219,254,.8);
      }

      @media(prefers-reduced-motion:reduce) {
        #${ENV_ID} .ce-atmosphere,
        #${ENV_ID} .ce-env-particle,
        #${ENV_ID} .ce-waterline,
        #${ENV_ID} .ce-cyclone-swirl,
        #${ENV_ID} .ce-quake-wash {
          animation: none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // --------------------------------------------------
  // LIMPIEZA Y CREACIÓN DE ELEMENTOS
  // --------------------------------------------------

  function limpiarEntorno() {
    const env = envLayer();
    if (!env) return;

    env.querySelectorAll(
      ".ce-atmosphere,.ce-env-particle,.ce-waterline," +
      ".ce-volcano-haze,.ce-cyclone-swirl,.ce-quake-wash"
    ).forEach(node => node.remove());
  }

  function crearElemento(clase, extra = "") {
    const env = envLayer();
    if (!env) return null;

    const el = document.createElement("div");
    el.className = `ce-atmosphere ${clase} ${extra}`.trim();
    env.appendChild(el);
    return el;
  }

  function crearParticulas(clase, cantidad, duracion = 1) {
    const env = envLayer();
    if (!env || REDUCED_MOTION) return;

    for (let i = 0; i < cantidad; i++) {
      const p = document.createElement("i");
      p.className = `ce-env-particle ${clase}`;
      p.style.left = `${Math.random() * 100}%`;

      if (clase === "ce-hail") {
        p.style.animationDelay = "0s";
        p.addEventListener("animationend", () => p.remove(), {
          once: true
        });
      } else {
        p.style.animationDuration =
          `${duracion + Math.random() * .5}s`;
        p.style.animationDelay = `${Math.random() * 2}s`;
      }

      env.appendChild(p);
    }
  }

  function crearLluvia() {
    const env = envLayer();
    if (!env || REDUCED_MOTION) return;

    crearElemento("ce-ground");

    for (let i = 0; i < 25; i++) {
      const drop = crearElemento("ce-rain-drop");
      if (!drop) continue;

      drop.style.left = `${Math.random() * 100}%`;
      drop.style.animationDuration =
        `${.45 + Math.random() * .35}s`;
      drop.style.animationDelay =
        `${Math.random()}s`;
      drop.style.opacity = `${.45 + Math.random() * .5}`;
    }

    for (let i = 0; i < 8; i++) {
      const splash = crearElemento("ce-splash");
      if (!splash) continue;

      splash.style.left = `${Math.random() * 100}%`;
      splash.style.animationDelay = `${Math.random() * .65}s`;
    }
  }

  function crearNubes(cantidad = 2) {
    for (let i = 0; i < cantidad; i++) {
      const cloud = crearElemento("ce-cloud");
      if (!cloud) continue;

      cloud.style.left = `${8 + Math.random() * 55}%`;
      cloud.style.top = `${12 + Math.random() * 28}px`;
      cloud.style.animationDelay = `${Math.random() * 3}s`;
    }
  }

  // --------------------------------------------------
  // ENTORNO METEOROLÓGICO REAL
  // --------------------------------------------------

  function renderizarEntorno(data) {
    const env = envLayer();
    if (!env || !data) return;

    const current = data.current || data;
    const code = Number(current.weather_code);
    const temp = Number(current.temperature_2m);

    limpiarEntorno();

    // Sol y nubosidad
    if ([0, 1, 2, 3].includes(code)) {
      if (code !== 3) crearElemento("ce-sun");
      if (code === 1 || code === 2) crearNubes(1);
      if (code === 3) crearNubes(3);
    }

    // Lluvia
    if (LLUVIA.includes(code)) {
      crearNubes(code >= 80 ? 3 : 2);
      crearLluvia();
    }

    // Granizo: cada partícula dura 5 segundos
    if (GRANIZO.includes(code)) {
      crearNubes(3);
      crearParticulas("ce-hail", 14);
    }

    // Nieve
    if (NIEVE.includes(code)) {
      crearNubes(2);
      crearParticulas("ce-snow", 22, 3.5);
    }

    // Niebla
    if (NIEBLA.includes(code)) {
      crearElemento("ce-fog");
    }

    // Nubes para códigos parcialmente nublados
    if (![0, 1, 2, 3].includes(code) &&
        !LLUVIA.includes(code) &&
        !GRANIZO.includes(code) &&
        !NIEVE.includes(code) &&
        !NIEBLA.includes(code)) {
      crearNubes(2);
    }

    // Efecto de calor sutil
    if (Number.isFinite(temp) && temp >= 32) {
      env.dataset.ceHot = "true";
    } else {
      delete env.dataset.ceHot;
    }
  }

  // --------------------------------------------------
  // SIMULACIONES MANUALES
  // --------------------------------------------------

  function etiqueta(texto, clase = "ce-env-label") {
    const env = envLayer();
    if (!env) return;

    const el = document.createElement("div");
    el.className = clase;
    el.textContent = texto;
    env.appendChild(el);
  }

  function activar(tipo, intensidad = 5) {
    const env = envLayer();
    if (!env) {
      console.warn("Clima G: no se encontró #envLayer.");
      return false;
    }

    detenerSimulacion();

    efectoManual = {
      tipo: String(tipo || "").toLowerCase(),
      intensidad
    };

    const t = efectoManual.tipo;

    etiqueta(
      `SIMULACIÓN · ${t.toUpperCase()} · NO ES UNA ALERTA REAL`,
      "ce-sim-alert"
    );

    switch (t) {
      case "terremoto":
      case "sismo": {
        if (!REDUCED_MOTION) {
          const wash = document.createElement("div");
          wash.className = "ce-quake-wash";
          env.appendChild(wash);
        }
        break;
      }

      case "volcan": {
        const haze = document.createElement("div");
        haze.className = "ce-volcano-haze";
        env.appendChild(haze);
        crearParticulas("ce-ash", 18, 4);
        break;
      }

      case "inundacion":
      case "tsunami": {
        const water = document.createElement("div");
        water.className = "ce-waterline";
        env.appendChild(water);
        break;
      }

      case "tornado": {
        const swirl = document.createElement("div");
        swirl.className = "ce-cyclone-swirl";
        env.appendChild(swirl);
        break;
      }

      case "granizo":
        crearParticulas("ce-hail", 22);
        break;

      default:
        etiqueta("Simulación no reconocida", "ce-sim-alert");
        break;
    }

    return true;
  }

  function detenerSimulacion() {
    efectoManual = null;

    const env = envLayer();
    if (!env) return;

    env.querySelectorAll(
      ".ce-sim-alert,.ce-env-particle,.ce-waterline," +
      ".ce-volcano-haze,.ce-cyclone-swirl,.ce-quake-wash"
    ).forEach(node => node.remove());
  }

  function detener() {
    detenerSimulacion();
    limpiarEntorno();

    const env = envLayer();
    if (env) {
      env.querySelectorAll(
        ".ce-env-label,.ce-real-alert"
      ).forEach(node => node.remove());
    }

    eventosGDACS = [];
    ultimoTipoReal = "";
  }

  // --------------------------------------------------
  // ALERTAS GDACS
  // --------------------------------------------------

  function tipoEvento(feature) {
    const p = feature?.properties || {};

    const raw = [
      p.eventtype,
      p.event,
      p.eventname,
      p.name,
      p.htmldescription,
      p.description
    ].filter(Boolean).join(" ").toLowerCase();

    if (/earthquake|seismic|terremoto|sismo/.test(raw))
      return "earthquake";
    if (/volcano|volcanic|volcán|volcan/.test(raw))
      return "volcano";
    if (/flood|inundaci/.test(raw))
      return "flood";
    if (/cyclone|hurricane|typhoon|tropical storm|cicl[oó]n/.test(raw))
      return "cyclone";
    if (/tsunami/.test(raw))
      return "tsunami";
    if (/wildfire|forest fire|incendio forestal/.test(raw))
      return "wildfire";

    return "";
  }

  function nivelEvento(feature) {
    const p = feature?.properties || {};
    return String(
      p.alertlevel || p.alertLevel || p.severity || "Green"
    ).toLowerCase();
  }

  function normalizarEventos(features) {
    if (!Array.isArray(features)) return [];

    return features
      .map(feature => ({
        feature,
        type: tipoEvento(feature)
      }))
      .filter(item => item.type)
      .sort((a, b) => {
        const rank = value =>
          value === "red" ? 3 :
          value === "orange" ? 2 :
          value === "green" ? 1 : 0;

        return rank(nivelEvento(b.feature)) -
               rank(nivelEvento(a.feature));
      })
      .slice(0, 3);
  }

  function renderGDACS() {
    const env = envLayer();
    if (!env) return;

    env.querySelectorAll(
      ".ce-real-alert,.ce-real-effect"
    ).forEach(node => node.remove());

    if (!eventosGDACS.length) {
      ultimoTipoReal = "";
      return;
    }

    const item = eventosGDACS[0];
    const p = item.feature.properties || {};
    const cfg = TIPOS[item.type];

    ultimoTipoReal = item.type;

    const alert = document.createElement("div");
    alert.className = "ce-real-alert";
    alert.textContent =
      `AVISO GDACS · ${cfg.icon} ${cfg.label} · ` +
      `${String(p.eventname || p.name || cfg.label).slice(0, 90)} · ` +
      nivelEvento(item.feature).toUpperCase();

    env.appendChild(alert);

    if (eventosGDACS.length > 1) {
      const note = document.createElement("div");
      note.className = "ce-env-label ce-real-effect";
      note.style.bottom = "30px";
      note.textContent =
        `+${eventosGDACS.length - 1} evento(s) GDACS adicional(es)`;
      env.appendChild(note);
    }
  }

  function actualizarAlertasGDACS(features) {
    eventosGDACS = normalizarEventos(features);
    renderGDACS();
    return eventosGDACS.length;
  }

  // --------------------------------------------------
  // ACTUALIZACIÓN METEOROLÓGICA
  // --------------------------------------------------

  function actualizarDesdeDatos(data) {
    if (!data) return;

    ultimoTiempo = data;
    renderizarEntorno(data);
  }

  function reaplicarTodo() {
    if (ultimoTiempo) {
      renderizarEntorno(ultimoTiempo);
    }

    renderGDACS();
  }

  // --------------------------------------------------
  // EVENTOS
  // --------------------------------------------------

  document.addEventListener("climag:simulation-update", event => {
    if (event.detail?.data) {
      actualizarDesdeDatos(event.detail.data);
    }
  });

  document.addEventListener("climag:simulation-reset", () => {
    detenerSimulacion();
    reaplicarTodo();
  });

  document.addEventListener("climag:weather-updated", () => {
    // index.html puede vaciar #envLayer al actualizar el clima.
    // Volvemos a dibujar el entorno desde este archivo.
    requestAnimationFrame(reaplicarTodo);
  });

  // --------------------------------------------------
  // INICIO
  // --------------------------------------------------

  instalarEstilos();

  window.ClimaEntorno = {
    activar,
    detener,
    detenerSimulacion,
    actualizarDesdeDatos,
    actualizarAlertasGDACS,
    reaplicarAlertasGDACS: renderGDACS,
    getEstado: () => ({
      simulacion: efectoManual,
      eventosGDACS: eventosGDACS.length,
      tipoReal: ultimoTipoReal
    })
  };

})();
