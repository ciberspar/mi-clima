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
    document.head.appendChild(css);
    document.body.appendChild(panel);

    const selector = panel.querySelector("select");
    selector.value = estilo;

    selector.addEventListener("change", () => {
      estilo = selector.value;
      try { localStorage.setItem(STORAGE_KEY, estilo); } catch (_) {}
      actualizarDecreto();
    });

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
