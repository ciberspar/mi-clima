(() => {
  "use strict";

  const PASSWORD = "baco";
  const VERSION = "2.0.0";

  let terminalAbierta = false;
  let snapshotClima = null;

  const comandos = [
    "help", "temp", "humidity", "wind", "uv",
    "pressure", "rain", "weather", "status",
    "reset", "clear", "version"
  ];

  function escribir(texto) {
    const salida = document.getElementById("clima-terminal-output");
    if (!salida) return;

    salida.textContent += `${texto}\n`;
    salida.scrollTop = salida.scrollHeight;
  }

  function obtenerDatos() {
    if (typeof datosClimaGlobal !== "undefined") {
      return datosClimaGlobal;
    }
    return null;
  }

  function actualizarDatos(cambios) {
    const original = obtenerDatos();

    if (!original) {
      escribir("No se encontraron datos meteorológicos.");
      return;
    }

    if (!snapshotClima) {
      snapshotClima = JSON.parse(JSON.stringify(original));
    }

    const nuevos = {
      ...original,
      ...cambios
    };

    if (typeof renderWeather === "function") {
      renderWeather(
        nuevos,
        typeof lugarActual !== "undefined" ? lugarActual : "Córdoba"
      );
    }

    document.dispatchEvent(new CustomEvent("climag:simulation-update", {
      detail: { data: nuevos }
    }));

    escribir("Datos simulados actualizados.");
  }

  function detenerEfectos() {
    if (window.ClimaEntorno) {
      window.ClimaEntorno.detener();
    }

    document.dispatchEvent(new Event("climag:simulation-reset"));
  }

  function ayuda() {
    escribir(`
COMANDOS CLIMA G

help       Mostrar comandos
temp       Consultar temperatura
humidity   Consultar humedad
wind       Consultar viento
uv         Consultar índice UV
pressure   Consultar presión
rain       Consultar lluvia
weather    Consultar estado
status     Estado de la terminal
reset      Restaurar datos originales
clear      Limpiar terminal
version    Versión

DESASTRES NATURALES SIMULADOS

dn help
dn terremoto
dn sismo 9.0
dn volcan
dn inundacion
dn tornado
dn tsunami
dn granizo
dn stop

IMPORTANTE:
Los comandos dn son simulaciones visuales.
No representan alertas ni eventos reales.
`);
  }

  function ejecutarDN(argumentos) {
    const accion = argumentos[0];
    const intensidad = Number(argumentos[1]) || 5;

    if (!window.ClimaEntorno) {
      escribir("El módulo clima-entorno.js no está cargado.");
      return;
    }

    switch (accion) {
      case "help":
        escribir(`
DN - SIMULACIONES

dn terremoto
dn sismo 9.0
dn volcan
dn inundacion
dn tornado
dn tsunami
dn granizo
dn stop
`);
        break;

      case "terremoto":
      case "sismo":
        window.ClimaEntorno.activar("terremoto", intensidad);
        escribir("Simulación de terremoto activada.");
        break;

      case "volcan":
        window.ClimaEntorno.activar("volcan");
        escribir("Simulación volcánica activada.");
        break;

      case "inundacion":
        window.ClimaEntorno.activar("inundacion");
        escribir("Simulación de inundación activada.");
        break;

      case "tornado":
        window.ClimaEntorno.activar("tornado");
        escribir("Simulación de tornado activada.");
        break;

      case "tsunami":
        window.ClimaEntorno.activar("tsunami");
        escribir("Simulación de tsunami activada.");
        break;

      case "granizo":
        window.ClimaEntorno.activar("granizo");
        escribir("Simulación de granizo activada.");
        break;

      case "stop":
        detenerEfectos();
        escribir("Simulaciones detenidas.");
        break;

      default:
        escribir("Comando DN desconocido. Escribí dn help.");
    }
  }

  function ejecutar(comando) {
    const partes = comando.trim().toLowerCase().split(/\s+/);
    const nombre = partes[0];

    if (!nombre) return;

    if (nombre === "dn") {
      ejecutarDN(partes.slice(1));
      return;
    }

    const datos = obtenerDatos();

    switch (nombre) {
      case "help":
        ayuda();
        break;

      case "temp":
        escribir(`Temperatura: ${datos?.temperature_2m ?? "Sin datos"} °C`);
        break;

      case "humidity":
        escribir(`Humedad: ${datos?.relative_humidity_2m ?? "Sin datos"} %`);
        break;

      case "wind":
        escribir(`Viento: ${datos?.wind_speed_10m ?? "Sin datos"} km/h`);
        break;

      case "uv":
        escribir(`Índice UV: ${datos?.uv_index ?? "Sin datos"}`);
        break;

      case "pressure":
        escribir(`Presión: ${datos?.surface_pressure ?? "Sin datos"} hPa`);
        break;

      case "rain":
        escribir(`Precipitación: ${datos?.precipitation ?? "Sin datos"} mm`);
        break;

      case "weather":
        escribir(`Estado meteorológico: ${datos?.weather_code ?? "Sin datos"}`);
        break;

      case "status":
        escribir("Clima G Terminal: activa.");
        break;

      case "version":
        escribir(`Clima G Terminal v${VERSION}`);
        break;

      case "clear":
        document.getElementById("clima-terminal-output").textContent = "";
        break;

      case "reset":
        if (snapshotClima && typeof renderWeather === "function") {
          renderWeather(
            snapshotClima,
            typeof lugarActual !== "undefined" ? lugarActual : "Córdoba"
          );
        }
        detenerEfectos();
        escribir("Datos y simulaciones restaurados.");
        break;

      default:
        escribir("Comando desconocido. Escribí help.");
    }
  }

  function crearTerminal() {
    if (document.getElementById("clima-terminal")) return;

    const terminal = document.createElement("div");
    terminal.id = "clima-terminal";

    terminal.innerHTML = `
      <div class="clima-terminal-window">
        <div class="clima-terminal-header">
          <span>CLIMA G TERMINAL</span>
          <button id="clima-terminal-close">×</button>
        </div>
        <div id="clima-terminal-output">
          CLIMA G TERMINAL v${VERSION}
          Escribí help para comenzar.
        </div>
        <div class="clima-terminal-input">
          <span>></span>
          <input id="clima-terminal-command"
                 type="text"
                 autocomplete="off"
                 placeholder="Escribí un comando...">
        </div>
      </div>
    `;

    const estilo = document.createElement("style");
    estilo.textContent = `
      #clima-terminal {
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(0,0,0,.65);
        display: none;
        align-items: center;
        justify-content: center;
        font-family: monospace;
      }

      .clima-terminal-window {
        width: min(650px, 92vw);
        height: min(440px, 80vh);
        background: #101810;
        color: #8cff9b;
        border: 1px solid #43c95b;
        border-radius: 10px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 0 30px #000;
      }

      .clima-terminal-header {
        padding: 12px;
        background: #19351d;
        display: flex;
        justify-content: space-between;
      }

      #clima-terminal-close {
        background: transparent;
        color: white;
        border: 0;
        font-size: 22px;
        cursor: pointer;
      }

      #clima-terminal-output {
        flex: 1;
        padding: 15px;
        overflow-y: auto;
        white-space: pre-wrap;
        line-height: 1.5;
      }

      .clima-terminal-input {
        display: flex;
        padding: 12px;
        gap: 10px;
        border-top: 1px solid #315b38;
      }

      #clima-terminal-command {
        flex: 1;
        background: transparent;
        color: #8cff9b;
        border: 0;
        outline: none;
        font-family: monospace;
      }
    `;

    document.head.appendChild(estilo);
    document.body.appendChild(terminal);

    const entrada = terminal.querySelector("#clima-terminal-command");

    entrada.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        const valor = entrada.value;
        escribir("> " + valor);
        ejecutar(valor);
        entrada.value = "";
      }
    });

    terminal.querySelector("#clima-terminal-close").onclick = cerrarTerminal;
  }

  function abrirTerminal() {
    crearTerminal();
    terminalAbierta = true;

    const terminal = document.getElementById("clima-terminal");
    terminal.style.display = "flex";

    document.getElementById("clima-terminal-command").focus();
  }

  function cerrarTerminal() {
    terminalAbierta = false;
    const terminal = document.getElementById("clima-terminal");
    if (terminal) terminal.style.display = "none";
  }

  let espacios = 0;
  let ultimoEspacio = 0;

  document.addEventListener("keydown", event => {
    if (event.code !== "Space") return;

    const ahora = Date.now();

    if (ahora - ultimoEspacio > 1000) espacios = 0;

    espacios++;
    ultimoEspacio = ahora;

    if (espacios >= 5) {
      espacios = 0;
      abrirTerminal();
    }
  });

  let toquesBaco = 0;
  let ultimoToque = 0;

  document.addEventListener("click", event => {
    if (!event.target.closest("#baco-walker, #baco-emoji")) return;

    const ahora = Date.now();

    if (ahora - ultimoToque > 2000) toquesBaco = 0;

    toquesBaco++;
    ultimoToque = ahora;

    if (toquesBaco >= 10) {
      toquesBaco = 0;
      abrirTerminal();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") cerrarTerminal();
  });

})();
