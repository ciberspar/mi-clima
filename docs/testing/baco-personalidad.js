(() => {
  "use strict";

  const STORAGE_KEY = "climag-baco-personalidad";

  const decretos = {
    "Repliegue táctico": {
      normal: ["Lluvia", "Está lloviendo. Baco se resguarda en su caparazón."],
      grosero: ["¡Qué lluvia de porquería!", "¡Carajo, llueve! Baco se mete en el caparazón: hoy no se moja ni loco."]
    },
    "Día óptimo": {
      normal: ["Buen día", "Hace buen tiempo. Baco disfruta del sol en el balcón."],
      grosero: ["¡Día espectacular!", "¡Qué día espectacular! Baco se adueña del balcón y toma sol como emperador."]
    },
    "Ahorro de energía": {
      normal: ["Hace frío", "Hace frío. Baco activa el modo de ahorro de energía."],
      grosero: ["¡Qué frío!", "¡Qué frío de porquería! Baco activa el ahorro de energía y no negocia."]
    },
    "Protección solar": {
      normal: ["Protección solar", "El índice UV está alto. Baco recomienda buscar sombra y tener agua fresca."],
      grosero: ["¡Sol insoportable!", "¡Ese sol está insoportable! Baco exige sombra y agua fresca, ¡ya!"]
    },
    "Inspección de rutina": {
      normal: ["Inspección habitual", "El clima está templado. Baco hace su inspección habitual del balcón."],
      grosero: ["Todo bajo control", "Todo tranquilo. Baco patrulla el balcón porque alguien tiene que poner orden."]
    }
  };

  const originales = {
    "Repliegue táctico": "Baco se resguardó en el caparazón. Repliegue táctico por lluvia.",
    "Día óptimo": "Baco está tomando sol en el balcón a capacidad máxima.",
    "Ahorro de energía": "Fresco en la zona. Baco declaró estado de ahorro de energía.",
    "Protección solar": "UV elevado. Baco exige sombra y agua fresca para todos.",
    "Inspección de rutina": "Clima templado. Baco realiza la inspección de rutina del balcón."
  };

  const titulos = new Map();
  const mensajes = new Map();

  for (const [original, variantes] of Object.entries(decretos)) {
    titulos.set(original, original);
    titulos.set(variantes.normal[0], original);
    titulos.set(variantes.grosero[0], original);

    mensajes.set(originales[original], { original, estilo: "original" });
    mensajes.set(variantes.normal[1], { original, estilo: "normal" });
    mensajes.set(variantes.grosero[1], { original, estilo: "grosero" });
  }

  let estilo = "original";

  try {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (["original", "normal", "grosero"].includes(guardado)) {
      estilo = guardado;
    }
  } catch (_) {}
    window.actualizarDecretoBaco = function (tempC, weatherCode, uvIndex) {
    const emojiEl = document.getElementById("baco-emoji");
    const statusEl = document.getElementById("baco-status");

    if (!emojiEl || !statusEl) return;

    const esLluvia = [
      51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99
    ].includes(weatherCode);

    if (esLluvia) {
      emojiEl.textContent = "🌧️🐢";
      statusEl.textContent =
        "Baco se resguardó en el caparazón. Repliegue táctico por lluvia.";
    } else if (tempC >= 23 && uvIndex < 8) {
      emojiEl.textContent = "☀️🐢";
      statusEl.textContent =
        "Baco está tomando sol en el balcón a capacidad máxima.";
    } else if (tempC < 15) {
      emojiEl.textContent = "❄️🐢";
      statusEl.textContent =
        "Fresco en la zona. Baco declaró estado de ahorro de energía.";
    } else if (uvIndex >= 8) {
      emojiEl.textContent = "🕶️🐢";
      statusEl.textContent =
        "UV elevado. Baco exige sombra y agua fresca para todos.";
    } else {
      emojiEl.textContent = "🚶‍♂️🐢";
      statusEl.textContent =
        "Clima templado. Baco realiza la inspección de rutina del balcón.";
    }
  };

  function transformarTexto(texto) {
    let resultado = texto;

    for (const [titulo, base] of titulos) {
      if (resultado.includes(titulo)) {
        const destino = estilo === "original"
          ? base
          : decretos[base][estilo][0];
        resultado = resultado.replaceAll(titulo, destino);
      }
    }

    for (const [frase, datos] of mensajes) {
      if (resultado.includes(frase)) {
        const destino = estilo === "original"
          ? originales[datos.original]
          : decretos[datos.original][estilo][1];
        resultado = resultado.replaceAll(frase, destino);
      }
    }

    return resultado;
  }

  function actualizarDecreto() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );

    let nodo;
    while ((nodo = walker.nextNode())) {
      const nuevo = transformarTexto(nodo.nodeValue);
      if (nuevo !== nodo.nodeValue) nodo.nodeValue = nuevo;
    }
  }

  const panel = document.createElement("section");
  panel.id = "baco-personalidad";
  panel.innerHTML = `
    <label for="baco-estilo">🐢 Decreto Imperial de Baco</label>
    <select id="baco-estilo" aria-label="Personalidad de Baco">
      <option value="original">👑 Original</option>
      <option value="normal">🙂 Normal</option>
      <option value="grosero">🤬 Grosero</option>
    </select>
  `;

  const css = document.createElement("style");
  css.textContent = `
    #baco-personalidad {
      position: fixed;
      z-index: 99999;
      right: 16px;
      bottom: 16px;
      display: grid;
      gap: 8px;
      width: min(250px, calc(100vw - 32px));
      padding: 13px;
      border: 1px solid rgba(120,160,110,.5);
      border-radius: 16px;
      background: rgba(20,35,27,.96);
      color: white;
      box-shadow: 0 5px 22px rgba(0,0,0,.25);
      font: 14px system-ui, sans-serif;
    }
    #baco-personalidad label { font-weight: 700; }
    #baco-personalidad select {
      width: 100%;
      padding: 10px;
      border: 0;
      border-radius: 9px;
      background: #fff;
      color: #17251b;
      font: inherit;
    }
    @media (max-width: 600px) {
      #baco-personalidad {
        right: 10px;
        bottom: 10px;
        width: min(220px, calc(100vw - 20px));
      }
    }
  `;

  function iniciar() {
    document.getElementById("baco-personalidad")?.remove();

    const selector = null;


    actualizarDecreto();

    new MutationObserver(actualizarDecreto).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  } else {
    iniciar();
  }
})();

/* Integración con el menú de configuración de Clima G */
window.abrirPersonalidadBaco = function () {
  const anterior = document.getElementById("baco-personalidad-dialog");
  if (anterior) anterior.remove();

  const dialogo = document.createElement("div");
  dialogo.id = "baco-personalidad-dialog";
  dialogo.style.cssText = `
    position:fixed; inset:0; z-index:100001;
    display:grid; place-items:center;
    padding:20px; background:rgba(0,0,0,.55);
  `;

  dialogo.innerHTML = `
    <section style="
      width:min(340px,100%); padding:22px; border-radius:18px;
      background:var(--card-bg,#fff); color:var(--text-color,#222);
      box-shadow:0 10px 40px #0005; font:15px system-ui;
    ">
      <h3 style="margin-top:0">🐢 Personalidad de Baco</h3>
      <p>Elegí cómo se expresa el emperador.</p>
      <select id="baco-estilo-dialogo" style="
        width:100%;padding:12px;border-radius:10px;font:inherit;
      ">
        <option value="original">👑 Original</option>
        <option value="normal">🙂 Normal</option>
        <option value="grosero">🤬 Grosero</option>
      </select>
      <button id="baco-cerrar-dialogo" style="
        width:100%;margin-top:16px;padding:12px;border:0;
        border-radius:10px;cursor:pointer;font:inherit;
      ">Listo</button>
    </section>
  `;

  document.body.appendChild(dialogo);

  const selector = dialogo.querySelector("select");
  selector.value = localStorage.getItem("climag-baco-personalidad") || "original";
  selector.addEventListener("change", () => {
    const principal = document.querySelector("#baco-personalidad select");
    if (principal) {
      principal.value = selector.value;
      principal.dispatchEvent(new Event("change"));
    } else {
      localStorage.setItem("climag-baco-personalidad", selector.value);
      location.reload();
    }
  });

  dialogo.querySelector("button").addEventListener("click", () => dialogo.remove());
  dialogo.addEventListener("click", e => {
    if (e.target === dialogo) dialogo.remove();
  });

  document.getElementById("menuConfig")?.classList.remove("active");
};

/* Control desde el menú de tres puntos */
(() => {
  const iniciarMenuBaco = () => {
    const toggle = document.getElementById("baco-toggle");
    const selector = document.getElementById("baco-estilo-menu");
    const itemEstilo = document.getElementById("baco-estilo-item");
    if (!toggle || !selector || !itemEstilo) return;

    const CLAVE_ACTIVO = "climag-baco-activo";
    const CLAVE_ESTILO = "climag-baco-personalidad";

    toggle.checked = localStorage.getItem(CLAVE_ACTIVO) !== "false";
    selector.value = localStorage.getItem(CLAVE_ESTILO) || "original";
    itemEstilo.style.display = toggle.checked ? "flex" : "none";

    toggle.addEventListener("change", () => {
      localStorage.setItem(CLAVE_ACTIVO, String(toggle.checked));
      itemEstilo.style.display = toggle.checked ? "flex" : "none";
      location.reload();
    });

    selector.addEventListener("change", () => {
      localStorage.setItem(CLAVE_ESTILO, selector.value);
      location.reload();
    });

    const panelAnterior = document.getElementById("baco-personalidad");
    if (panelAnterior) panelAnterior.remove();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarMenuBaco, { once: true });
  } else {
    iniciarMenuBaco();
  }
})();

/* Selector único de tres estilos dentro del menú */
(() => {
  function conectarSelectorBaco() {
    const selector = document.getElementById("baco-segmentado");
    if (!selector || selector.dataset.conectado) return;
    selector.dataset.conectado = "true";

    const clave = "climag-baco-personalidad";
    const estilos = ["original", "normal", "grosero"];

    function actualizar(estilo) {
      if (!estilos.includes(estilo)) estilo = "original";
      localStorage.setItem(clave, estilo);

      selector.querySelectorAll("button").forEach(boton => {
        const activo = boton.dataset.estilo === estilo;
        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
      });

      const anterior = document.getElementById("baco-personalidad");
      if (anterior) anterior.remove();

      location.reload();
    }

    const guardado = localStorage.getItem(clave) || "original";
    selector.querySelectorAll("button").forEach(boton => {
      const activo = boton.dataset.estilo === guardado;
      boton.classList.toggle("activo", activo);
      boton.setAttribute("aria-pressed", String(activo));
      boton.addEventListener("click", () => {
        if (boton.dataset.estilo !== guardado) actualizar(boton.dataset.estilo);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", conectarSelectorBaco, { once: true });
  } else {
    conectarSelectorBaco();
  }
})();
