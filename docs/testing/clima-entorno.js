(() => {
  "use strict";

  let efectoActual = null;
  let intensidadActual = 5;
  let overlay = null;

  const estilos = document.createElement("style");

  estilos.textContent = `
    #clima-entorno-overlay {
      position: fixed;
      inset: 0;
      z-index: 99990;
      pointer-events: none;
      overflow: hidden;
    }

    .ce-banner {
      position: fixed;
      top: 15px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(20,20,20,.85);
      color: white;
      padding: 9px 17px;
      border-radius: 20px;
      font: bold 12px monospace;
      z-index: 99999;
    }

    .ce-earthquake {
      animation: ce-shake .15s infinite;
    }

    @keyframes ce-shake {
      0% { transform: translate(0,0); }
      25% { transform: translate(2px,-1px); }
      50% { transform: translate(-2px,1px); }
      75% { transform: translate(1px,2px); }
      100% { transform: translate(0,0); }
    }

    .ce-ash {
      position: absolute;
      width: 5px;
      height: 5px;
      background: #777;
      border-radius: 50%;
      animation: ce-fall 5s linear infinite;
    }

    @keyframes ce-fall {
      from { transform: translateY(-20px); }
      to { transform: translateY(110vh); }
    }

    .ce-water {
      position: absolute;
      bottom: 0;
      width: 100%;
      height: 35%;
      background: rgba(35,130,210,.65);
      animation: ce-rise 8s ease-in-out infinite alternate;
    }

    @keyframes ce-rise {
      from { height: 20%; }
      to { height: 65%; }
    }

    .ce-tornado {
      position: absolute;
      top: 35%;
      left: 50%;
      width: 130px;
      height: 240px;
      transform: translateX(-50%);
      border-radius: 50%;
      background: repeating-linear-gradient(
        0deg,
        rgba(100,100,100,.05),
        rgba(100,100,100,.45) 15px,
        rgba(180,180,180,.1) 30px
      );
      animation: ce-spin 2s linear infinite;
    }

    @keyframes ce-spin {
      to { rotate: 360deg; }
    }

    .ce-hail {
      position: absolute;
      width: 8px;
      height: 8px;
      background: #d8f5ff;
      border-radius: 50%;
      animation: ce-hail-fall 1s linear infinite;
    }

    @keyframes ce-hail-fall {
      from { transform: translateY(-20px); }
      to { transform: translateY(110vh); }
    }

    .ce-volcano {
      background: rgba(70,55,45,.12);
    }

    .ce-tsunami {
      background: linear-gradient(
        to top,
        rgba(0,100,200,.3),
        transparent
      );
    }

    .ce-rain {
      filter: saturate(.85);
    }

    @media (prefers-reduced-motion: reduce) {
      .ce-earthquake,
      .ce-ash,
      .ce-water,
      .ce-tornado,
      .ce-hail {
        animation: none !important;
      }
    }
  `;

  document.head.appendChild(estilos);

  function preparar() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.id = "clima-entorno-overlay";
    document.body.appendChild(overlay);
  }

  function banner(texto) {
    const elemento = document.createElement("div");
    elemento.className = "ce-banner";
    elemento.textContent = "SIMULACIÓN · " + texto;
    overlay.appendChild(elemento);
  }

  function particulas(clase, cantidad) {
    for (let i = 0; i < cantidad; i++) {
      const p = document.createElement("div");
      p.className = clase;
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDelay = Math.random() * 4 + "s";
      overlay.appendChild(p);
    }
  }

  function activar(tipo, intensidad = 5) {
    detener();

    preparar();

    efectoActual = tipo;
    intensidadActual = intensidad;

    switch (tipo) {
      case "terremoto":
        banner("TERREMOTO FICTICIO");
        document.documentElement.classList.add("ce-earthquake");
        break;

      case "volcan":
        banner("ACTIVIDAD VOLCÁNICA FICTICIA");
        overlay.classList.add("ce-volcano");
        particulas("ce-ash", 45);
        break;

      case "inundacion":
        banner("INUNDACIÓN FICTICIA");
        const agua = document.createElement("div");
        agua.className = "ce-water";
        overlay.appendChild(agua);
        break;

      case "tornado":
        banner("TORNADO FICTICIO");
        const tornado = document.createElement("div");
        tornado.className = "ce-tornado";
        overlay.appendChild(tornado);
        break;

      case "tsunami":
        banner("TSUNAMI FICTICIO");
        overlay.classList.add("ce-tsunami");
        const ola = document.createElement("div");
        ola.className = "ce-water";
        overlay.appendChild(ola);
        break;

      case "granizo":
        banner("GRANIZO FICTICIO");
        particulas("ce-hail", 55);
        break;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.remove("ce-earthquake");
    }
  }

  function detener() {
    document.documentElement.classList.remove("ce-earthquake");

    if (overlay) {
      overlay.remove();
      overlay = null;
    }

    efectoActual = null;
  }

  function actualizarDesdeDatos(data) {
    if (!data) return;

    document.documentElement.classList.toggle(
      "ce-rain",
      Number(data.precipitation) > 0
    );
  }

  document.addEventListener("climag:simulation-update", event => {
    actualizarDesdeDatos(event.detail?.data);
  });

  document.addEventListener("climag:simulation-reset", detener);

  window.ClimaEntorno = {
    activar,
    detener,
    actualizarDesdeDatos,
    getEstado: () => ({
      efecto: efectoActual,
      intensidad: intensidadActual
    })
  };

})();
