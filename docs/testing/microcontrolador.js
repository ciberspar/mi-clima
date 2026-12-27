/**
 * microcontroladores.js
 * Módulo de integración de hardware para Clima G (ciberspar/mi-clima).
 * Conecta la aplicación web con Arduino UNO/Nano/Mega, Raspberry Pi Pico y ESP32
 * mediante puente WebSocket local (ws://localhost:8765) compatible con Firefox y Linux.
 */

let socketMicro = null;
let microConectado = false;
let observadorClimaMicro = null;

// Conecta o desconecta el puente WebSocket
function probarConexionMicrocontrolador() {
  if (microConectado && socketMicro) {
    socketMicro.close();
    return;
  }

  actualizarTextoMenuMicro("⏳ Conectando placa...");
  socketMicro = new WebSocket("ws://localhost:8765");

  socketMicro.onopen = () => {
    microConectado = true;
    actualizarTextoMenuMicro("🔌 Microcontrolador conectado");
    console.log("[Clima G Micro] Puente WebSocket conectado.");

    enviarEstadoClimaAMicro();
    iniciarObservadorMicro();
  };

  socketMicro.onmessage = (evento) => {
    console.log("[Clima G Micro] Placa:", evento.data);
    if (evento.data.startsWith("Conectado a ")) {
      actualizarTextoMenuMicro(`🔌 ${evento.data}`);
    }
  };

  socketMicro.onclose = () => {
    microConectado = false;
    detenerObservadorMicro();
    actualizarTextoMenuMicro("🔌 Conectar Microcontrolador");
    console.log("[Clima G Micro] Desconectado.");
  };

  socketMicro.onerror = () => {
    microConectado = false;
    actualizarTextoMenuMicro("🔌 Conectar Microcontrolador");
    alert(
      "No se detectó el puente Python activo en tu PC.\n\n" +
      "Abrí una terminal y ejecutá:\n" +
      "python3 puente_climag.py"
    );
  };
}

// Extrae Temperatura, Humedad, Alerta, Fenómeno Climático y Decreto de Baco desde Clima G
function leerTelemetriaCompletaClimaG() {
  let temperatura = null;
  let humedad = 0;
  let alerta = "VERDE";
  let fenomeno = "NORMAL";
  let decretoBaco = "Baco vigila el clima en silencio.";

  const nodos = document.querySelectorAll("h1, h2, h3, div, span, p");
  const textoCompletoPagina = document.body.innerText;

  // 1. Temperatura actual (ej: "28 °C")
  for (const el of nodos) {
    if (el.children.length === 0) {
      const txt = el.textContent.trim();
      const match = txt.match(/^(-?\d+(?:[.,]\d+)?)\s*°C$/i);
      if (match) {
        temperatura = parseFloat(match[1].replace(",", "."));
        break;
      }
    }
  }

  // 2. Humedad (busca el valor porcentual junto a Humedad)
  const matchHum = textoCompletoPagina.match(/Humedad[\s\S]{0,25}?(\d{1,3})\s*%/i);
  if (matchHum) {
    humedad = parseInt(matchHum[1], 10);
  }

  // 3. Alerta Meteorológica oficial
  for (const el of nodos) {
    if (el.children.length === 0) {
      const txt = el.textContent.trim();
      if (txt.includes("🔴") || /Alerta\s*Roja/i.test(txt)) {
        alerta = "ROJO";
        break;
      } else if (txt.includes("🟠") || /Alerta\s*Naranja/i.test(txt)) {
        alerta = "NARANJA";
        break;
      } else if (txt.includes("🟡") || /Alerta\s*Amarilla/i.test(txt)) {
        alerta = "AMARILLO";
        break;
      } else if (txt.includes("🟢") || /Verde:\s*No te preocupes/i.test(txt)) {
        alerta = "VERDE";
        break;
      }
    }
  }

  // 4. Detección automática de Fenómenos Climáticos en el estado/resumen actual
  const bloqueSuperior = textoCompletoPagina.slice(0, 1200).toLowerCase();
  if (/tormenta|eléctrica|rayos|granizo/i.test(bloqueSuperior)) {
    fenomeno = "TORMENTA";
  } else if (/lluvia|llovizna|precipitación|chubasco/i.test(bloqueSuperior)) {
    fenomeno = "LLUVIA";
  } else if (/viento fuerte|ráfagas|ventoso/i.test(bloqueSuperior)) {
    fenomeno = "VIENTO";
  } else if (temperatura !== null && temperatura >= 34) {
    fenomeno = "CALOR_EXTREMO";
  } else if (temperatura !== null && temperatura <= 4) {
    fenomeno = "HELADA";
  }

  // 5. Decreto Imperial de Baco (se enviará solo si el puente detecta ESP32)
  for (const el of nodos) {
    if (el.textContent.includes("Decreto Imperial de Baco")) {
      const caja = el.parentElement;
      if (caja) {
        const textos = caja.querySelectorAll("p, div, span");
        for (const t of textos) {
          const val = t.textContent.trim();
          if (val && !val.includes("Decreto Imperial de Baco") && val.length > 5 && t.children.length === 0) {
            decretoBaco = val;
            break;
          }
        }
      }
      break;
    }
  }

  return { temperatura, humedad, alerta, fenomeno, decretoBaco };
}

function enviarEstadoClimaAMicro() {
  if (!microConectado || !socketMicro || socketMicro.readyState !== WebSocket.OPEN) return;

  const { temperatura, humedad, alerta, fenomeno, decretoBaco } = leerTelemetriaCompletaClimaG();
  if (temperatura === null || isNaN(temperatura)) return;

  const payload = {
    temp: Math.round(temperatura),
    hum: humedad,
    alerta: alerta,
    fenomeno: fenomeno,
    decreto: decretoBaco
  };

  socketMicro.send(JSON.stringify(payload));
}

function iniciarObservadorMicro() {
  if (observadorClimaMicro) return;
  let timer = null;

  observadorClimaMicro = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      enviarEstadoClimaAMicro();
    }, 500);
  });

  observadorClimaMicro.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

function detenerObservadorMicro() {
  if (observadorClimaMicro) {
    observadorClimaMicro.disconnect();
    observadorClimaMicro = null;
  }
}

function actualizarTextoMenuMicro(nuevoTexto) {
  const item = document.getElementById("menu-microcontrolador");
  if (item) {
    const span = item.querySelector("span");
    if (span) span.textContent = nuevoTexto;
  }
}
