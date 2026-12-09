
(() => {
  "use strict";

  const STORAGE_KEY = "climag-baco-personalidad";
  const ESTILOS = ["original", "normal", "grosero"];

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

    mensajes.set(originales[original], {
      original,
      estilo: "original"
    });

    mensajes.set(variantes.normal[1], {
      original,
      estilo: "normal"
    });

    mensajes.set(variantes.grosero[1], {
      original,
      estilo: "grosero"
    });
  }

  let estilo = "original";

  try {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (ESTILOS.includes(guardado)) estilo = guardado;
  } catch (_) {}

  function actualizarDecretoBaco(tempC, weatherCode, uvIndex) {
    const emojiEl = document.getElementById("baco-emoji");
    const statusEl = document.getElementById("baco-status");

    if (!emojiEl || !statusEl) return;

    const temperatura = Number(tempC);
    const codigo = Number(weatherCode);
    const uv = Number(uvIndex);

    const esLluvia = [
      51, 53, 55, 61, 63, 65,
      80, 81, 82, 95, 96, 99
    ].includes(codigo);

    if (esLluvia) {
      emojiEl.textContent = "🌧️🐢";
      statusEl.textContent = originales["Repliegue táctico"];
    } else if (temperatura >= 23 && uv < 8) {
      emojiEl.textContent = "☀️🐢";
      statusEl.textContent = originales["Día óptimo"];
    } else if (temperatura < 15) {
      emojiEl.textContent = "❄️🐢";
      statusEl.textContent = originales["Ahorro de energía"];
    } else if (uv >= 8) {
      emojiEl.textContent = "🕶️🐢";
      statusEl.textContent = originales["Protección solar"];
    } else {
      emojiEl.textContent = "🚶‍♂️🐢";
      statusEl.textContent = originales["Inspección de rutina"];
    }
  }

  window.actualizarDecretoBaco = actualizarDecretoBaco;

  function transformarTexto(texto) {
    let resultado = texto;

    for (const [titulo, original] of titulos) {
      if (!resultado.includes(titulo)) continue;

      const destino = estilo === "original"
        ? original
        : decretos[original][estilo][0];

      resultado = resultado.replaceAll(titulo, destino);
    }

    for (const [frase, datos] of mensajes) {
      if (!resultado.includes(frase)) continue;

      const destino = estilo === "original"
        ? originales[datos.original]
        : decretos[datos.original][estilo][1];

      resultado = resultado.replaceAll(frase, destino);
    }

    return resultado;
  }

  function actualizarTextos() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );

    let nodo;

    while ((nodo = walker.nextNode())) {
      const nuevo = transformarTexto(nodo.nodeValue);

      if (nuevo !== nodo.nodeValue) {
        nodo.nodeValue = nuevo;
      }
    }
  }

  function conectarSelector() {
    const selector = document.getElementById("baco-segmentado");

    if (!selector || selector.dataset.conectado === "true") return;

    selector.dataset.conectado = "true";

    function marcarActivo(valor) {
      selector.querySelectorAll("button").forEach(boton => {
        const activo = boton.dataset.estilo === valor;

        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
      });
    }

    marcarActivo(estilo);

    selector.querySelectorAll("button").forEach(boton => {
      boton.addEventListener("click", () => {
        const nuevoEstilo = boton.dataset.estilo;

        if (!ESTILOS.includes(nuevoEstilo)) return;
        if (nuevoEstilo === estilo) return;

        try {
          localStorage.setItem(STORAGE_KEY, nuevoEstilo);
        } catch (_) {}

        location.reload();
      });
    });
  }

  function iniciar() {
    actualizarTextos();
    conectarSelector();

    const observer = new MutationObserver(() => {
      actualizarTextos();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, {
      once: true
    });
  } else {
    iniciar();
  }
})();
