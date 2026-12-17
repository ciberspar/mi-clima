(() => {
  "use strict";

  const STORAGE_KEY = "climag-baco-personalidad";
  const ESTILOS = ["original", "normal"];

  // El texto original del Decreto Imperial se conserva literalmente.
  const DECRETOS = {
    lluvia: {
      original: "Baco se resguardó en el caparazón. Repliegue táctico por lluvia.",
      normal: "Está lloviendo. Baco se refugia en su caparazón hasta que pase.",
    },
    tormenta: {
      original: "Baco se resguardó en el caparazón. Repliegue táctico por lluvia.",
      normal: "Hay tormenta eléctrica. Baco se refugia y deja la inspección para después.",
    },
    sol: {
      original: "Baco está tomando sol en el balcón a capacidad máxima.",
      normal: "Hace buen tiempo. Baco disfruta del sol en el balcón.",
    },
    frio: {
      original: "Fresco en la zona. Baco declaró estado de ahorro de energía.",
      normal: "Hace frío. Baco activa el modo de ahorro de energía.",
    },
    uv: {
      original: "UV elevado. Baco exige sombra y agua fresca para todos.",
      normal: "El índice UV está alto. Baco recomienda buscar sombra y tener agua fresca.",
    },
    templado: {
      original: "Clima templado. Baco realiza la inspección de rutina del balcón.",
      normal: "El clima está templado. Baco hace su inspección habitual del balcón.",
    }, 
    Granizo: {
      original: "¡ALERTA IMPERIAL! ¡Cuidado todos! Se registra caída de granizo. Baco ordena resguardarse inmediatamente.",
      normal: "¡Atención! Está cayendo granizo. Busquen refugio y eviten salir hasta que pase.",
    }
  };

  let estilo = "original";
  let estadoActual = null;

  function leerEstiloGuardado() {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (ESTILOS.includes(guardado)) estilo = guardado;
    } catch (_) {}
  }

  function guardarEstilo(nuevoEstilo) {
    estilo = nuevoEstilo;
    try {
      localStorage.setItem(STORAGE_KEY, nuevoEstilo);
    } catch (_) {}
  }

  function determinarEstado(tempC, weatherCode, uvIndex) {
    const temperatura = Number(tempC);
    const codigo = Number(weatherCode);
    const uv = Number(uvIndex);

    const tormentas = [95];
    const granizo = [96, 99];
    const lluvias = [
      51, 53, 55, 56, 57,
      61, 63, 65, 66, 67,
      80, 81, 82
    ];

    if (tormentas.includes(codigo)) {
      return { clave: "tormenta", emoji: "⛈️🐢" };
    }

    if (granizo.includes(codigo)) {
      return { clave: "granizo", emoji: "🧊🐢" };
    }

    if (lluvias.includes(codigo)) {
      return { clave: "lluvia", emoji: "🌧️🐢" };
    }

    if (Number.isFinite(uv) && uv >= 8) {
      return { clave: "uv", emoji: "🕶️🐢" };
    }

    if (Number.isFinite(temperatura) && temperatura >= 23) {
      return { clave: "sol", emoji: "☀️🐢" };
    }

    if (Number.isFinite(temperatura) && temperatura < 15) {
      return { clave: "frio", emoji: "❄️🐢" };
    }

    return { clave: "templado", emoji: "🚶‍♂️🐢" };
  }

  function pintarDecreto() {
    if (!estadoActual) return;

    const emojiEl = document.getElementById("baco-emoji");
    const statusEl = document.getElementById("baco-status");

    if (emojiEl) emojiEl.textContent = estadoActual.emoji;

    if (statusEl) {
      statusEl.textContent = DECRETOS[estadoActual.clave][estilo];
    }

    document.documentElement.dataset.bacoPersonalidad = estilo;
  }

  function actualizarDecretoBaco(tempC, weatherCode, uvIndex) {
    estadoActual = determinarEstado(tempC, weatherCode, uvIndex);
    pintarDecreto();
  }

  window.actualizarDecretoBaco = actualizarDecretoBaco;

  function conectarSelector() {
    const selector = document.getElementById("baco-segmentado");

    if (!selector || selector.dataset.conectado === "true") return;

    selector.dataset.conectado = "true";

    function marcarActivo() {
      selector.querySelectorAll("button[data-estilo]").forEach(boton => {
        const activo = boton.dataset.estilo === estilo;

        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
      });
    }

    selector.querySelectorAll("button[data-estilo]").forEach(boton => {
      boton.addEventListener("click", () => {
        const nuevoEstilo = boton.dataset.estilo;

        if (!ESTILOS.includes(nuevoEstilo)) return;
        if (nuevoEstilo === estilo) return;

        guardarEstilo(nuevoEstilo);
        marcarActivo();
        pintarDecreto();
      });
    });

    marcarActivo();
  }

  function iniciar() {
    leerEstiloGuardado();
    conectarSelector();
    pintarDecreto();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, {
      once: true
    });
  } else {
    iniciar();
  }
})();
