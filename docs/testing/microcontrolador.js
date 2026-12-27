/**
 * microcontroladores.js
 * Puente independiente entre Clima G y microcontroladores (Arduino UNO, Pi Pico, ESP32)
 * Compatible con Firefox, Chrome, Brave y Edge mediante WebSocket local (ws://localhost:8765)
 */

let socketMicro = null;
let microConectado = false;
let observadorClima = null;

// Extrae temperatura, color de alerta y decreto de Baco directamente del DOM de Clima G
function obtenerDatosDesdeClimaG() {
  let temperatura = null;
  let alerta = "VERDE";
  let decretoBaco = "Baco observa el horizonte en silencio.";

  // 1. Buscar la temperatura actual (ej: "28 °C" o "28°C")
  const elementos = document.querySelectorAll("h1, h2, h3, div, span, p");
  for (const el of elementos) {
    const texto = el.textContent.trim();
    const matchTemp = texto.match(/^(-?\d+(?:[.,]\d+)?)\s*°C$/i);
    if (matchTemp && el.children.length === 0) {
      temperatura = parseFloat(matchTemp[1].replace(",", "."));
      break;
    }
  }

  // 2. Buscar el estado de Alerta Meteorológica
  for (const el of elementos) {
    const texto = el.textContent.trim();
    if (el.children.length === 0) {
      if (texto.includes("🔴") || /Alerta\s*Roja/i.test(texto)) {
        alerta = "ROJO";
        break;
      } else if (texto.includes("🟠") || /Alerta\s*Naranja/i.test(texto)) {
        alerta = "NARANJA";
        break;
      } else if (texto.includes("🟡") || /Alerta\s*Amarilla/i.test(texto)) {
        alerta = "AMARILLO";
        break;
      } else if (texto.includes("🟢") || /Verde:\s*No te preocupes/i.test(texto)) {
        alerta = "VERDE";
        break;
      }
    }
  }

  // 3. Buscar el Decreto Imperial de Baco
  for (const el of elementos) {
    if (el.textContent.includes("Decreto Imperial de Baco")) {
      const contenedor = el.parentElement;
      if (contenedor) {
        const parrafos = contenedor.querySelectorAll("p, div, span");
        for (const p of parrafos) {
          const t = p.textContent.trim();
          if (t && !t.includes("Decreto Imperial de Baco") && t.length > 5 && p.children.length === 0) {
            decretoBaco = t;
            break;
          }
        }
      }
      break;
    }
  }

  return { temperatura, alerta, decretoBaco };
}

// Conecta o desconecta el puente WebSocket
function toggleMicrocontrolador() {
  if (microConectado && socketMicro) {
    socketMicro.close();
    return;
  }

  socketMicro = new WebSocket("ws://localhost:8765");

  socketMicro.onopen = () => {
    microConectado = true;
    actualizarEstadoBotonMicro("🔌 Micro conectado", true);
    console.log("[Clima G Micro] Conectado al puente local en ws://localhost:8765");

    // Enviar lectura inicial apenas conecta
    sincronizarClimaConMicro();

    // Vigilar cambios en la página para enviar datos nuevos automáticamente
    iniciarObservadorClima();
  };

  socketMicro.onmessage = (evento) => {
    console.log("[Clima G Micro] Placa:", evento.data);
    if (evento.data.startsWith("Conectado a ")) {
      actualizarEstadoBotonMicro(`🔌 ${evento.data}`, true);
    }
  };

  socketMicro.onclose = () => {
    microConectado = false;
    detenerObservadorClima();
    actualizarEstadoBotonMicro("🔌 Conectar Microcontrolador", false);
    console.log("[Clima G Micro] Desconectado.");
  };

  socketMicro.onerror = () => {
    microConectado = false;
    actualizarEstadoBotonMicro("🔌 Conectar Microcontrolador", false);
    alert(
      "No se detectó el puente Python activo en tu computadora.\n\n" +
      "Abre una terminal y ejecuta:\npython3 puente_climag.py"
    );
  };
}

// Lee los datos actuales de la web y los envía al puente Python
function sincronizarClimaConMicro() {
  if (!microConectado || !socketMicro || socketMicro.readyState !== WebSocket.OPEN) return;

  const { temperatura, alerta, decretoBaco } = obtenerDatosDesdeClimaG();

  // No enviar si todavía dice "-- °C"
  if (temperatura === null || isNaN(temperatura)) return;

  const paquete = {
    temp: Math.round(temperatura),
    alerta: alerta,
    decreto: decretoBaco
  };

  socketMicro.send(JSON.stringify(paquete));
}

// Observa cambios en el DOM (cuando actualiza el clima o cambia la personalidad de Baco)
function iniciarObservadorClima() {
  if (observadorClima) return;
  let timerDebounce = null;

  observadorClima = new MutationObserver(() => {
    clearTimeout(timerDebounce);
    timerDebounce = setTimeout(() => {
      sincronizarClimaConMicro();
    }, 600);
  });

  observadorClima.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

function detenerObservadorClima() {
  if (observadorClima) {
    observadorClima.disconnect();
    observadorClima = null;
  }
}

function actualizarEstadoBotonMicro(texto, activo) {
  const btn = document.getElementById("btn-microcontrolador");
  if (btn) {
    btn.textContent = texto;
    btn.style.fontWeight = activo ? "bold" : "normal";
  }
}

// Inicialización automática al cargar Clima G
document.addEventListener("DOMContentLoaded", () => {
  let btn = document.getElementById("btn-microcontrolador");
  if (btn) {
    btn.addEventListener("click", toggleMicrocontrolador);
  }
});
