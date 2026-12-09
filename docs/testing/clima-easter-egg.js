/* =====================================================
   CLIMA G — OPEN-METEO FAKE CONSOLE
   Una pequeña parodia de Open-Meteo.
   Solo modifica datos localmente.
===================================================== */

(() => {
    "use strict";

    const VERSION = "1.0";

    let active = false;

    const originalFetch = window.fetch;

    const simulated = {
        temperature: null,
        humidity: null,
        wind: null,
        uv: null,
        pressure: null,
        rain: null,
        weather: null
    };

    const commands = {
        help() {
            print(`
OPEN-METEO FAKE API — COMMANDS

help                 Muestra los comandos
temp 40              Cambia temperatura
humidity 30          Cambia humedad
wind 25              Cambia viento
uv 9                 Cambia índice UV
pressure 1005        Cambia presión
rain 12              Cambia precipitación
weather 95           Cambia código meteorológico
status               Muestra los datos simulados
reset                Restaurar datos reales
clear                Limpiar terminal
version              Mostrar versión

Ejemplo:
temp 35
humidity 45
uv 8
            `);
        },

        temp(value) {
            setValue("temperature", value, "°C");
        },

        humidity(value) {
            setValue("humidity", value, "%");
        },

        wind(value) {
            setValue("wind", value, "km/h");
        },

        uv(value) {
            setValue("uv", value, "");
        },

        pressure(value) {
            setValue("pressure", value, "hPa");
        },

        rain(value) {
            setValue("rain", value, "mm");
        },

        weather(value) {
            setValue("weather", value, "");
        },

        status() {
            print("OPEN-METEO RESPONSE:");
            print(JSON.stringify(simulated, null, 2));
        },

        version() {
            print("Open-Meteo Fake API v" + VERSION);
            print("Clima G Laboratory");
        },

        reset() {
            Object.keys(simulated).forEach(key => {
                simulated[key] = null;
            });

            active = false;
            window.dispatchEvent(
                new CustomEvent("climag:simulation-reset")
            );

            print("Datos simulados eliminados.");
            print("Restauración solicitada.");
        },

        clear() {
            output.textContent = "";
        }
    };

    let panel, output, input;

    function print(message) {
        if (!output) return;
        output.textContent += message + "\n";
        output.scrollTop = output.scrollHeight;
    }

    function setValue(key, value, unit) {
        const number = Number(value);

        if (value === undefined || !Number.isFinite(number)) {
            print("ERROR: valor inválido.");
            return;
        }

        simulated[key] = number;
        active = true;

        window.dispatchEvent(
            new CustomEvent("climag:simulation-update", {
                detail: { ...simulated }
            })
        );

        print(`200 OK — ${key}: ${number}${unit}`);
        print("Open-Meteo: respuesta modificada correctamente.");
    }

    function execute(commandLine) {
        const parts = commandLine.trim().split(/\s+/);
        const command = parts.shift()?.toLowerCase();

        if (!command) return;

        print("> " + commandLine);

        if (!commands[command]) {
            print("Comando desconocido. Escribí help.");
            return;
        }

        commands[command](parts[0]);
    }

    function createTerminal() {
        panel = document.createElement("div");

        panel.id = "openMeteoFakeTerminal";

        panel.style.cssText = `
            position:fixed;
            inset:8%;
            z-index:999999;
            background:#07120d;
            color:#7cff9b;
            border:1px solid #35c96b;
            border-radius:12px;
            padding:16px;
            display:none;
            flex-direction:column;
            font-family:monospace;
            box-shadow:0 0 35px #000b;
        `;

        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between">
                <strong>OPEN-METEO FAKE API v${VERSION}</strong>
                <button id="omClose">Cerrar</button>
            </div>

            <div style="color:#aaa;margin:8px 0">
                Local simulation environment — Clima G
            </div>

            <pre id="omOutput"
                style="flex:1;overflow:auto;white-space:pre-wrap"></pre>

            <div style="display:flex;gap:8px">
                <span>openmeteo@climag:~$</span>
                <input id="omInput"
                    autocomplete="off"
                    spellcheck="false"
                    style="flex:1;background:#10251a;color:#7cff9b;
                    border:1px solid #35c96b;padding:8px">
            </div>
        `;

        document.body.appendChild(panel);

        output = panel.querySelector("#omOutput");
        input = panel.querySelector("#omInput");

        panel.querySelector("#omClose").onclick = closeTerminal;

        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                execute(input.value);
                input.value = "";
            }
        });

        print("Open-Meteo API initialized.");
        print("Conectado a Clima G local.");
        print("Escribí help para ver los comandos.");
    }

    function openTerminal() {
        if (!panel) createTerminal();

        panel.style.display = "flex";
        input.focus();
    }

    function closeTerminal() {
        if (panel) panel.style.display = "none";
    }


    // PC: cinco espacios rápidos.
    let spaces = [];

    document.addEventListener("keydown", event => {
        if (
            event.code !== "Space" ||
            event.repeat ||
            event.target.matches("input, textarea, select")
        ) return;

        spaces.push(Date.now());
        spaces = spaces.filter(time => Date.now() - time < 1800);

        if (spaces.length >= 5) {
            spaces = [];
            openTerminal();
        }
    });

    // CELULAR: diez toques sobre el caparazón de Baco.
    let bacoTaps = [];
    let lastTap = 0;

    document.addEventListener("pointerup", event => {
        if (event.pointerType !== "touch") return;

        const baco = event.target.closest("#baco-emoji, #baco-walker");
        if (!baco) return;

        const now = Date.now();

        if (now - lastTap > 4000) {
            bacoTaps = [];
        }

        lastTap = now;
        bacoTaps.push(now);

        if (bacoTaps.length >= 10) {
            bacoTaps = [];
            openTerminal();
        }
    });


    window.ClimaGOpenMeteoFake = {
        open: openTerminal,
        close: closeTerminal,
        getData: () => ({ ...simulated }),
        isActive: () => active
    };

})();
