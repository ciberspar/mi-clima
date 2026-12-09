
(() => {
  "use strict";

  const TORMENTAS = [95, 96, 99];
  const GRANIZO = [96, 99];
  const LLUVIAS = [
    51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82
  ];

  const MENOS_MOVIMIENTO = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let tormentaActiva = false;
  let temporizadorRayo = null;
  let ultimoSismo = "";

  const CSS = `
    .ce-flash {
      position:absolute; inset:0; z-index:4;
      background:rgba(220,235,255,.85);
      opacity:0; pointer-events:none;
    }
    .ce-flash.disparar {
      animation:ce-flash .32s ease-out;
    }
    @keyframes ce-flash {
      0%,100% { opacity:0; }
      12% { opacity:.95; }
      28% { opacity:.08; }
      42% { opacity:.75; }
    }

    .ce-bolt {
      position:absolute; top:0; height:calc(100% - 17px);
      width:42px; z-index:5; pointer-events:none;
      background:linear-gradient(90deg,#bfdbfe,#fff,#fef08a);
      filter:drop-shadow(0 0 9px #fff) drop-shadow(0 0 15px #60a5fa);
      clip-path:polygon(55% 0,100% 0,61% 39%,88% 39%,20% 100%,39% 54%,8% 54%);
      animation:ce-bolt .32s ease-out forwards;
    }
    @keyframes ce-bolt {
      0% { opacity:0; }
      10%,35% { opacity:1; }
      100% { opacity:0; }
    }

    .ce-cloud {
      position:absolute; top:3px; left:15%;
      z-index:2; font-size:38px; opacity:.9;
      filter:grayscale(1) brightness(.45);
      pointer-events:none;
    }

    .ce-hail {
      position:absolute; top:-12px; width:9px; height:13px;
      border-radius:45% 45% 55% 55%; z-index:3;
      background:linear-gradient(135deg,#fff,#bfdbfe 55%,#64748b);
      box-shadow:0 0 5px rgba(219,234,254,.9);
      animation:ce-hail var(--dur) linear var(--delay) infinite;
    }
    @keyframes ce-hail {
      0% { transform:translateY(-12px) translateX(0); opacity:0; }
      8%,78% { opacity:1; }
      100% {
        transform:translateY(230px) translateX(var(--drift)) rotate(240deg);
        opacity:0;
      }
    }

    .ce-wet-ground {
      filter:saturate(1.25) brightness(.82);
      box-shadow:0 -5px 14px rgba(125,211,252,.32) inset;
    }
    .ce-wet-ground::after {
      content:""; position:absolute; inset:0;
      background:linear-gradient(180deg,rgba(186,230,253,.26),rgba(30,64,175,.12));
      pointer-events:none;
    }

    .ce-quake {
      animation:ce-quake .55s ease-in-out 3;
    }
    @keyframes ce-quake {
      0%,100% { transform:translate(0,0); }
      20% { transform:translate(-3px,1px); }
      40% { transform:translate(3px,-1px); }
      60% { transform:translate(-2px,-1px); }
      80% { transform:translate(2px,1px); }
    }

    .ce-volcano-smoke {
      position:absolute; left:50%; bottom:22px;
      z-index:6; font-size:30px; pointer-events:none;
      animation:ce-smoke 3.8s ease-out forwards;
      filter:drop-shadow(0 0 8px rgba(148,163,184,.7));
    }
    @keyframes ce-smoke {
      0% { opacity:0; transform:translate(-50%,12px) scale(.35); }
      18% { opacity:.9; }
      65% { opacity:.65; transform:translate(-42%,-55px) scale(2.2); }
      100% { opacity:0; transform:translate(-35%,-100px) scale(3.2); }
    }

    @media(prefers-reduced-motion:reduce) {
      .ce-flash,.ce-bolt,.ce-hail,.ce-quake,.ce-volcano-smoke {
        animation-duration:.01ms!important;
        animation-iteration-count:1!important;
      }
    }
  `;

  function entorno() {
    return document.getElementById("envLayer");
  }

  function instalarEstilos() {
    if (document.getElementById("clima-entorno-estilos")) return;

    const style = document.createElement("style");
    style.id = "clima-entorno-estilos";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function limpiarTormenta() {
    tormentaActiva = false;

    if (temporizadorRayo !== null) {
      clearTimeout(temporizadorRayo);
      temporizadorRayo = null;
    }

    const layer = entorno();
    layer?.querySelectorAll(".ce-flash,.ce-bolt,.ce-cloud")
      .forEach(el => el.remove());
  }

  function prepararTormenta() {
    const layer = entorno();
    if (!layer || layer.querySelector(".ce-cloud")) return;

    const nube = document.createElement("div");
    nube.className = "ce-cloud";
    nube.textContent = "⛈️";
    layer.appendChild(nube);
  }

  function programarRayo() {
    if (!tormentaActiva || temporizadorRayo !== null || MENOS_MOVIMIENTO) return;

    temporizadorRayo = setTimeout(() => {
      temporizadorRayo = null;
      dispararRayo();
    }, 3500 + Math.random() * 3500);
  }

  function dispararRayo() {
    const layer = entorno();
    if (!tormentaActiva || !layer) return;

    prepararTormenta();

    const flash = document.createElement("div");
    flash.className = "ce-flash";
    layer.appendChild(flash);

    requestAnimationFrame(() => flash.classList.add("disparar"));

    const x = 25 + Math.random() * Math.max(1, layer.clientWidth - 70);
    const rayo = document.createElement("div");
    rayo.className = "ce-bolt";
    rayo.style.left = x + "px";
    layer.appendChild(rayo);

    if (window.BacoWalker?.asustar) {
      window.BacoWalker.asustar(2300);
    }

    setTimeout(() => {
      flash.remove();
      rayo.remove();
    }, 700);

    programarRayo();
  }

  function actualizarTormenta(codigo) {
    if (!TORMENTAS.includes(Number(codigo))) {
      limpiarTormenta();
      return;
    }

    instalarEstilos();
    tormentaActiva = true;
    prepararTormenta();
    programarRayo();
  }

  function actualizarGranizo(codigo) {
    const layer = entorno();
    if (!layer) return;

    layer.querySelectorAll(".ce-hail").forEach(el => el.remove());

    if (!GRANIZO.includes(Number(codigo)) || MENOS_MOVIMIENTO) return;

    for (let i = 0; i < 16; i++) {
      const piedra = document.createElement("div");
      piedra.className = "ce-hail";
      piedra.style.left = Math.random() * 98 + "%";
      piedra.style.setProperty("--dur", .8 + Math.random() * .9 + "s");
      piedra.style.setProperty("--delay", Math.random() * 1.2 + "s");
      piedra.style.setProperty("--drift", (Math.random() - .5) * 55 + "px");
      layer.appendChild(piedra);
    }
  }

  function actualizarPasto(codigo) {
    const suelo = document.getElementById("baco-walker-ground");
    if (!suelo) return;

    const mojado =
      LLUVIAS.includes(Number(codigo)) ||
      GRANIZO.includes(Number(codigo));

    suelo.classList.toggle("ce-wet-ground", mojado);
  }

  function animarSismo(magnitud, identificador) {
    if (MENOS_MOVIMIENTO || Number(magnitud) < 4.5) return;

    const id = String(identificador || magnitud);
    if (id === ultimoSismo) return;
    ultimoSismo = id;

    const ventana = document.getElementById("weatherWindow");
    if (!ventana) return;

    ventana.classList.remove("ce-quake");
    void ventana.offsetWidth;
    ventana.classList.add("ce-quake");

    setTimeout(() => ventana.classList.remove("ce-quake"), 1800);
  }

  // Se activa solamente cuando una fuente real confirma una alerta volcánica.
  function alertaVolcanica(activa, mensaje) {
    const layer = entorno();
    if (!layer) return;

    layer.querySelectorAll(".ce-volcano-smoke").forEach(el => el.remove());
    if (!activa) return;

    instalarEstilos();

    const humo = document.createElement("div");
    humo.className = "ce-volcano-smoke";
    humo.textContent = "💨";
    humo.setAttribute("aria-label", mensaje || "Alerta volcánica");
    layer.appendChild(humo);

    setTimeout(() => humo.remove(), 4000);
  }

  function conectar() {
    instalarEstilos();

    if (typeof window.actualizarEntornoRealista === "function" &&
        !window.actualizarEntornoRealista.__climaEntorno) {

      const original = window.actualizarEntornoRealista;

      const integrada = function(codigo, ...args) {
        const resultado = original.call(this, codigo, ...args);

        actualizarTormenta(codigo);
        actualizarGranizo(codigo);
        actualizarPasto(codigo);

        return resultado;
      };

      integrada.__climaEntorno = true;
      window.actualizarEntornoRealista = integrada;
    }

    if (typeof window.consultarSismosUSGS === "function" &&
        !window.consultarSismosUSGS.__climaEntorno) {

      const original = window.consultarSismosUSGS;

      const integrada = async function(...args) {
        const resultado = await original.apply(this, args);
        const contenedor = document.getElementById("seismicAlerts");

        if (contenedor?.textContent) {
          const match = contenedor.textContent.match(/M\s*([0-9]+(?:[.,][0-9]+)?)/i);

          if (match) {
            animarSismo(
              Number(match[1].replace(",", ".")),
              contenedor.textContent
            );
          }
        }

        return resultado;
      };

      integrada.__climaEntorno = true;
      window.consultarSismosUSGS = integrada;
    }
  }

  window.ClimaEntorno = {
    actualizarTormenta,
    actualizarGranizo,
    actualizarPasto,
    animarSismo,
    alertaVolcanica
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectar, { once: true });
  } else {
    conectar();
  }
})();
