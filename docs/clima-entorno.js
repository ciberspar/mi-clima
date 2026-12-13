
(() => {
  "use strict";

  /*
   * Clima G — entorno atmosférico
   * Los efectos se dibujan dentro de #envLayer, junto al sol, nubes,
   * lluvia, nieve y niebla del index.html.
   *
   * Las alertas reales de GDACS se muestran como efectos atmosféricos
   * discretos y nunca se confunden con las simulaciones manuales DN.
   */

  const STYLE_ID = "clima-entorno-styles";
  const ENV_ID = "envLayer";
  const REDUCED_MOTION = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let efectoManual = null;
  let eventosGDACS = [];
  let ultimoTipoReal = "";
  let ultimoRender = 0;

  const TIPOS = {
    earthquake: { label: "Sismo", icon: "🌍", effect: "ce-real-quake" },
    volcano: { label: "Actividad volcánica", icon: "🌋", effect: "ce-real-volcano" },
    flood: { label: "Inundación", icon: "🌊", effect: "ce-real-flood" },
    cyclone: { label: "Ciclón tropical", icon: "🌀", effect: "ce-real-cyclone" },
    tsunami: { label: "Tsunami", icon: "🌊", effect: "ce-real-tsunami" },
    wildfire: { label: "Incendio forestal", icon: "🔥", effect: "ce-real-fire" }
  };

  function instalarEstilos() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${ENV_ID} { position:absolute; isolation:isolate; }

      #${ENV_ID} .ce-env-label {
        position:absolute; z-index:8; left:8px; right:8px; bottom:7px;
        width:max-content; max-width:calc(100% - 16px);
        margin:auto; padding:5px 9px; border-radius:999px;
        color:#fff; background:rgba(15,23,42,.78);
        border:1px solid rgba(255,255,255,.35);
        font:700 10px/1.3 system-ui,sans-serif;
        text-align:center; box-shadow:0 2px 8px rgba(0,0,0,.18);
      }

      #${ENV_ID} .ce-env-particle {
        position:absolute; z-index:3; pointer-events:none;
      }

      #${ENV_ID} .ce-ash {
        top:-8px; width:4px; height:4px; border-radius:50%;
        background:#57534e; opacity:.8;
        animation:ceAshFall 5s linear infinite;
      }

      @keyframes ceAshFall {
        to { transform:translate3d(35px,150px,0) rotate(180deg); opacity:.1; }
      }

      #${ENV_ID} .ce-hail {
        top:-8px; width:6px; height:6px; border-radius:50%;
        background:#e0f2fe; border:1px solid #7dd3fc;
        animation:ceHailFall 1.2s linear infinite;
      }

      @keyframes ceHailFall {
        to { transform:translate3d(-12px,145px,0); opacity:.15; }
      }

      #${ENV_ID} .ce-waterline {
        position:absolute; z-index:2; left:-5%; right:-5%; bottom:-4px;
        height:38%; border-radius:48% 52% 0 0;
        background:linear-gradient(180deg,rgba(125,211,252,.52),rgba(2,132,199,.78));
        animation:ceWater 4s ease-in-out infinite alternate;
      }

      @keyframes ceWater {
        from { transform:translateY(15px) scaleX(.96); }
        to { transform:translateY(-5px) scaleX(1.04); }
      }

      #${ENV_ID} .ce-volcano-haze {
        position:absolute; inset:0; z-index:1;
        background:linear-gradient(180deg,rgba(71,65,60,.28),transparent 75%);
      }

      #${ENV_ID} .ce-cyclone-swirl {
        position:absolute; z-index:3; width:105px; height:75px;
        top:18px; left:50%; transform:translateX(-50%);
        border-radius:50%;
        border:8px solid rgba(226,232,240,.28);
        border-left-color:rgba(255,255,255,.75);
        border-right-color:rgba(255,255,255,.12);
        animation:ceSwirl 2.5s linear infinite;
      }

      @keyframes ceSwirl { to { rotate:360deg; } }

      #${ENV_ID} .ce-quake-wash {
        position:absolute; inset:0; z-index:2;
        background:linear-gradient(110deg,transparent,rgba(255,255,255,.15),transparent);
        animation:ceQuakeFlash 1.8s ease-in-out infinite;
      }

      @keyframes ceQuakeFlash { 50% { opacity:.25; } }

      #${ENV_ID} .ce-real-alert {
        position:absolute; z-index:9; top:6px; left:6px; right:6px;
        padding:5px 8px; border-radius:9px; text-align:center;
        color:#fff; background:rgba(127,29,29,.88);
        border:1px solid rgba(254,202,202,.75);
        font:700 10px/1.35 system-ui,sans-serif;
        text-shadow:0 1px 2px rgba(0,0,0,.35);
      }

      #${ENV_ID} .ce-sim-alert {
        position:absolute; z-index:9; top:6px; left:6px; right:6px;
        padding:5px 8px; border-radius:9px; text-align:center;
        color:#fff; background:rgba(30,64,175,.86);
        border:1px solid rgba(191,219,254,.8);
        font:700 10px/1.35 system-ui,sans-serif;
      }

      @media(prefers-reduced-motion:reduce) {
        #${ENV_ID} .ce-env-particle,
        #${ENV_ID} .ce-waterline,
        #${ENV_ID} .ce-cyclone-swirl,
        #${ENV_ID} .ce-quake-wash { animation:none!important; }
      }
    `;
    document.head.appendChild(style);
  }

  function envLayer() {
    return document.getElementById(ENV_ID);
  }

  function limpiarNodosPropios() {
    const env = envLayer();
    if (!env) return;

    env.querySelectorAll(
      ".ce-env-label,.ce-env-particle,.ce-waterline,.ce-volcano-haze," +
      ".ce-cyclone-swirl,.ce-quake-wash,.ce-real-alert,.ce-sim-alert"
    ).forEach(node => node.remove());

    env.classList.remove(
      "ce-real-quake","ce-real-volcano","ce-real-flood",
      "ce-real-cyclone","ce-real-tsunami","ce-real-fire"
    );
  }

  function etiqueta(texto, clase = "ce-env-label") {
    const env = envLayer();
    if (!env) return;

    const el = document.createElement("div");
    el.className = clase;
    el.textContent = texto;
    env.appendChild(el);
  }

  function particulas(clase, cantidad) {
    const env = envLayer();
    if (!env || REDUCED_MOTION) return;

    for (let i = 0; i < cantidad; i++) {
      const p = document.createElement("i");
      p.className = `ce-env-particle ${clase}`;
      p.style.left = `${Math.random() * 100}%`;
      p.style.animationDelay = `${Math.random() * 3}s`;
      env.appendChild(p);
    }
  }

  function tipoEvento(feature) {
    const p = feature && feature.properties ? feature.properties : {};

    const raw = [
      p.eventtype, p.event, p.eventname, p.name,
      p.htmldescription, p.description
    ].filter(Boolean).join(" ").toLowerCase();

    if (/earthquake|seismic|terremoto|sismo/.test(raw)) return "earthquake";
    if (/volcano|volcanic|volcán|volcan/.test(raw)) return "volcano";
    if (/flood|inundaci/.test(raw)) return "flood";
    if (/cyclone|hurricane|typhoon|tropical storm|cicl[oó]n/.test(raw)) return "cyclone";
    if (/tsunami/.test(raw)) return "tsunami";
    if (/wildfire|forest fire|incendio forestal/.test(raw)) return "wildfire";

    return "";
  }

  function nivelEvento(feature) {
    const p = feature?.properties || {};
    return String(p.alertlevel || p.alertLevel || p.severity || "Green").toLowerCase();
  }

  function normalizarEventos(features) {
    if (!Array.isArray(features)) return [];

    return features
      .map(feature => ({ feature, type: tipoEvento(feature) }))
      .filter(item => item.type)
      .sort((a, b) => {
        const rank = value =>
          value === "red" ? 3 :
          value === "orange" ? 2 :
          value === "green" ? 1 : 0;

        return rank(nivelEvento(b.feature)) - rank(nivelEvento(a.feature));
      })
      .slice(0, 3);
  }

  function renderEventoReal(item) {
    const env = envLayer();
    if (!env) return;

    const p = item.feature.properties || {};
    const cfg = TIPOS[item.type];
    const level = nivelEvento(item.feature);
    const title = String(p.eventname || p.name || cfg.label).slice(0, 90);

    const alert = document.createElement("div");
    alert.className = "ce-real-alert";
    alert.textContent =
      `AVISO GDACS · ${cfg.icon} ${cfg.label} · ${title} · ${level.toUpperCase()}`;

    env.appendChild(alert);

    switch (item.type) {
      case "earthquake":
        env.classList.add("ce-real-quake");

        if (!REDUCED_MOTION) {
          const wash = document.createElement("div");
          wash.className = "ce-quake-wash";
          env.appendChild(wash);
        }
        break;

      case "volcano": {
        const haze = document.createElement("div");
        haze.className = "ce-volcano-haze";
        env.appendChild(haze);
        particulas("ce-ash", 14);
        break;
      }

      case "flood":
      case "tsunami": {
        const water = document.createElement("div");
        water.className = "ce-waterline";
        env.appendChild(water);
        break;
      }

      case "cyclone": {
        const swirl = document.createElement("div");
        swirl.className = "ce-cyclone-swirl";
        env.appendChild(swirl);
        break;
      }

      case "wildfire":
        etiqueta("Información GDACS: incendio forestal", "ce-env-label");
        break;
    }
  }

  function renderGDACS() {
    const env = envLayer();
    if (!env) return;

    limpiarNodosPropios();

    if (!eventosGDACS.length) return;

    const principal = eventosGDACS[0];
    ultimoTipoReal = principal.type;
    renderEventoReal(principal);

    if (eventosGDACS.length > 1) {
      const extra = eventosGDACS.length - 1;
      const note = document.createElement("div");
      note.className = "ce-env-label";
      note.style.bottom = "30px";
      note.textContent = `+${extra} evento(s) GDACS adicional(es)`;
      env.appendChild(note);
    }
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
        particulas("ce-ash", 18);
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
        particulas("ce-hail", 22);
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
    eventosGDACS = [];
    ultimoTipoReal = "";
    limpiarNodosPropios();
  }

  function actualizarAlertasGDACS(features) {
    eventosGDACS = normalizarEventos(features);
    renderGDACS();
    return eventosGDACS.length;
  }

  function actualizarDesdeDatos(data) {
    if (!data) return;

    const env = envLayer();
    if (!env) return;

    const current = data.current || data;
    const code = Number(current.weather_code);
    const isHail = [96, 99].includes(code);

    // El granizo meteorológico se representa en el entorno existente.
    if (isHail && !env.querySelector(".ce-openmeteo-hail")) {
      const badge = document.createElement("div");
      badge.className = "ce-env-label ce-openmeteo-hail";
      badge.textContent = "Open-Meteo · tormenta con granizo";
      env.appendChild(badge);
      particulas("ce-hail", 14);
    } else if (!isHail) {
      env.querySelectorAll(".ce-openmeteo-hail").forEach(el => el.remove());
    }
  }

  function volverARenderizar() {
    const now = Date.now();

    if (now - ultimoRender < 100) return;

    ultimoRender = now;
    renderGDACS();
  }

  document.addEventListener("climag:simulation-update", event => {
    actualizarDesdeDatos(event.detail?.data);
  });

  document.addEventListener("climag:simulation-reset", () => {
    detenerSimulacion();
    actualizarDesdeDatos(window.__climaGLastWeather || null);
  });

  // El index vuelve a vaciar #envLayer cuando actualiza el tiempo.
  // Reaplicamos solo el efecto de GDACS después de ese render.
  document.addEventListener("climag:weather-updated", volverARenderizar);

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
