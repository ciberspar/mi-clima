
/* =====================================================
   CLIMA G — OPEN-METEO FAKE CONSOLE
   Consola secreta de simulación.
   Modifica únicamente los datos locales de Clima G.
===================================================== */

(() => {
    "use strict";

    const VERSION = "2.0";
    const PASSWORD = "baco";

    let active = false;
    let unlocked = false;

    let originalWeatherSnapshot = null;
    let simulationWeather = null;

    let panel;
    let output;
    let input;
    let loginScreen;
    let terminalScreen;
    let passwordInput;
    let loginMessage;

    const simulated = {
        temperature: null,
        humidity: null,
        wind: null,
        uv: null,
        pressure: null,
        rain: null,
        weather: null
    };

    const WEATHER_CODES = [
        0, 1, 2, 3, 45, 48,
        51, 53, 55, 56, 57,
        61, 63, 65, 66, 67,
        71, 73, 75, 77,
        80, 81, 82, 85, 86,
        95, 96, 99
    ];

    function print(message) {
        if (!output) return;

        output.textContent += message + "\n";
        output.scrollTop = output.scrollHeight;
    }

    function createTerminal() {
        panel = document.createElement("div");
        panel.id = "openMeteoFakeTerminal";

        panel.style.cssText = `
            position:fixed;
            inset:6%;
            z-index:999999;
            background:#07120d;
            color:#7cff9b;
            border:1px solid #35c96b;
            border-radius:14px;
            padding:18px;
            display:none;
            flex-direction:column;
            font-family:monospace;
            box-shadow:0 0 40px #000c;
            overflow:hidden;
        `;

        panel.innerHTML = `
            <style>
                #openMeteoFakeTerminal button {
                    background:#163b25;
                    color:#9dffb0;
                    border:1px solid #35c96b;
                    border-radius:6px;
                    padding:7px 12px;
                    cursor:pointer;
                    font-family:monospace;
                }

                #openMeteoFakeTerminal input {
                    background:#10251a;
                    color:#7cff9b;
                    border:1px solid #35c96b;
                    border-radius:5px;
                    padding:10px;
                    font-family:monospace;
                    outline:none;
                    min-width:0;
                }

                #openMeteoFakeTerminal input:focus {
                    border-color:#a2ffb5;
                    box-shadow:0 0 8px #35c96b66;
                }

                #omOutput {
                    flex:1;
                    overflow:auto;
                    white-space:pre-wrap;
                    overflow-wrap:anywhere;
                    line-height:1.5;
                    margin:15px 0;
                }

                @media(max-width:600px) {
                    #openMeteoFakeTerminal {
                        inset:3%;
                        padding:12px;
                    }
                }
            </style>

            <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                gap:10px;
            ">
                <strong>🐢 OPEN-METEO FAKE API v${VERSION}</strong>
                <button id="omClose">Cerrar ✕</button>
            </div>

            <div style="color:#91a99a;margin-top:8px;font-size:12px">
                CLIMA G LABORATORY — SIMULACIÓN LOCAL
            </div>

            <div id="omLogin" style="
                flex:1;
                display:flex;
                flex-direction:column;
                justify-content:center;
                align-items:center;
                gap:15px;
                text-align:center;
            ">
                <div style="font-size:42px">🔐</div>

                <strong style="font-size:20px">
                    Acceso al laboratorio
                </strong>

                <div style="color:#91a99a">
                    Introducí la contraseña para continuar.
                </div>

                <input
                    id="omPassword"
                    type="password"
                    placeholder="Contraseña..."
                    autocomplete="off"
                    style="width:min(100%,300px);text-align:center"
                >

                <button id="omLoginButton">
                    Desbloquear consola
                </button>

                <div id="omLoginMessage"
                    style="color:#ff8c8c;min-height:20px">
                </div>

                <small style="color:#637b6b">
                    CLIMA G — ACCESO RESTRINGIDO
                </small>
            </div>

            <div id="omTerminal" style="
                flex:1;
                display:none;
                flex-direction:column;
                min-height:0;
            ">
                <div style="color:#91a99a;margin-top:12px">
                    Local simulation environment — Clima G
                </div>

                <pre id="omOutput"></pre>

                <div style="
                    display:flex;
                    align-items:center;
                    gap:8px;
                ">
                    <span style="white-space:nowrap">
                        baco@climag:~$
                    </span>

                    <input
                        id="omInput"
                        autocomplete="off"
                        spellcheck="false"
                        placeholder="Escribí help..."
                        style="flex:1"
                    >
                </div>
            </div>
        `;

        document.body.appendChild(panel);

        output = panel.querySelector("#omOutput");
        input = panel.querySelector("#omInput");

        loginScreen = panel.querySelector("#omLogin");
        terminalScreen = panel.querySelector("#omTerminal");
        passwordInput = panel.querySelector("#omPassword");
        loginMessage = panel.querySelector("#omLoginMessage");

        panel.querySelector("#omClose").onclick = closeTerminal;
        panel.querySelector("#omLoginButton").onclick = checkPassword;

        passwordInput.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                checkPassword();
            }
        });

        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                execute(input.value);
                input.value = "";
            }
        });
    }

    function openTerminal() {
        if (!panel) createTerminal();

        unlocked = false;

        loginScreen.style.display = "flex";
        terminalScreen.style.display = "none";

        passwordInput.value = "";
        loginMessage.textContent = "";

        panel.style.display = "flex";
        passwordInput.focus();
    }

    function closeTerminal() {
        if (!panel) return;

        panel.style.display = "none";
        unlocked = false;
    }

    function checkPassword() {
        if (passwordInput.value === PASSWORD) {
            unlocked = true;

            loginScreen.style.display = "none";
            terminalScreen.style.display = "flex";

            output.textContent = "";

            print("OPEN-METEO FAKE API v" + VERSION);
            print("Conexión establecida con Clima G.");
            print("Modo: SIMULACIÓN LOCAL.");
            print("Escribí help para ver los comandos.");
            print("----------------------------------------");

            input.focus();
        } else {
            loginMessage.textContent = "Contraseña incorrecta.";
            passwordInput.value = "";
            passwordInput.focus();
        }
    }

    function getTodayIndex(data) {
        const daily = data.daily;
        const currentDate = data.current.time.slice(0, 10);

        let index = daily.time.indexOf(currentDate);

        if (index === -1 && daily.time.length > 1) {
            index = 1;
        }

        return Math.max(0, index);
    }

    function setValue(key, value, unit) {
        const number = Number(value);

        if (value === undefined || value === "" || !Number.isFinite(number)) {
            print("ERROR: valor inválido.");
            return;
        }

        if (typeof datosClimaGlobal === "undefined" || !datosClimaGlobal) {
            print("ERROR: Clima G todavía no cargó los datos.");
            return;
        }

        if (key === "weather") {
            if (!WEATHER_CODES.includes(number)) {
                print("ERROR: código meteorológico desconocido.");
                print("Ejemplo: weather 95");
                return;
            }
        }

        if (!originalWeatherSnapshot) {
            originalWeatherSnapshot = JSON.parse(
                JSON.stringify(datosClimaGlobal)
            );

            simulationWeather = JSON.parse(
                JSON.stringify(originalWeatherSnapshot)
            );
        }

        const data = JSON.parse(
            JSON.stringify(simulationWeather)
        );

        const c = data.current;
        const d = data.daily;
        const today = getTodayIndex(data);

        switch (key) {
            case "temperature": {
                const difference = number - c.temperature_2m;

                c.temperature_2m = number;
                c.apparent_temperature = number;

                d.temperature_2m_max[today] += difference;
                d.temperature_2m_min[today] += difference;
                break;
            }

            case "humidity":
                c.relative_humidity_2m = number;
                break;

            case "wind":
                c.wind_speed_10m = number;
                break;

            case "pressure":
                c.surface_pressure = number;
                break;

            case "uv":
                d.uv_index_max[today] = number;
                break;

            case "rain":
                d.precipitation_sum[today] = number;
                break;

            case "weather":
                c.weather_code = number;
                d.weather_code[today] = number;
                break;
        }

        simulationWeather = data;
        datosClimaGlobal = data;

        simulated[key] = number;
        active = true;

        const placeElement = document.getElementById("place");
        const placeName = placeElement
            ? placeElement.textContent
            : "Ubicación actual";

        if (typeof renderWeather === "function") {
            renderWeather(data, placeName);
        } else {
            print("AVISO: no se encontró renderWeather().");
        }

        window.dispatchEvent(
            new CustomEvent("climag:simulation-update", {
                detail: {
                    ...simulated,
                    key,
                    value: number
                }
            })
        );

        print(`200 OK — ${key}: ${number}${unit}`);
        print("Clima G actualizado con datos simulados.");
    }

    const commands = {
        help() {
            print(`
OPEN-METEO FAKE API — COMANDOS

help                 Mostrar esta ayuda

temp 40              Cambiar temperatura
humidity 30          Cambiar humedad
wind 25              Cambiar velocidad del viento
uv 9                 Cambiar índice UV
pressure 1005        Cambiar presión atmosférica
rain 12              Cambiar precipitación
weather 95           Cambiar código meteorológico

status               Ver modificaciones realizadas
reset                Restaurar datos originales
clear                Limpiar terminal
version              Mostrar versión

CÓDIGOS METEOROLÓGICOS

0   Despejado
1   Mayormente despejado
2   Parcialmente nublado
3   Nublado
45  Niebla
61  Lluvia ligera
63  Lluvia moderada
65  Lluvia intensa
71  Nieve ligera
80  Chaparrones
95  Tormenta
96  Tormenta con granizo ligero
99  Tormenta con granizo fuerte

Ejemplo:
temp 40
uv 12
weather 95

¡Experimentá con Clima G!
            `);
        },

        temp(value) {
            setValue("temperature", value, " °C");
        },

        humidity(value) {
            setValue("humidity", value, " %");
        },

        wind(value) {
            setValue("wind", value, " km/h");
        },

        uv(value) {
            setValue("uv", value, "");
        },

        pressure(value) {
            setValue("pressure", value, " hPa");
        },

        rain(value) {
            setValue("rain", value, " mm");
        },

        weather(value) {
            setValue("weather", value, "");
        },

        status() {
            print("OPEN-METEO RESPONSE:");
            print(JSON.stringify(simulated, null, 2));
            print(active ? "SIMULACIÓN ACTIVA" : "SIN MODIFICACIONES");
        },

        version() {
            print("Open-Meteo Fake API v" + VERSION);
            print("Clima G Laboratory");
            print("Modo de funcionamiento: local");
        },

        reset() {
            if (originalWeatherSnapshot) {
                datosClimaGlobal = JSON.parse(
                    JSON.stringify(originalWeatherSnapshot)
                );

                const placeElement = document.getElementById("place");
                const placeName = placeElement
                    ? placeElement.textContent
                    : "Ubicación actual";

                if (typeof renderWeather === "function") {
                    renderWeather(datosClimaGlobal, placeName);
                }
            }

            originalWeatherSnapshot = null;
            simulationWeather = null;

            Object.keys(simulated).forEach(key => {
                simulated[key] = null;
            });

            active = false;

            window.dispatchEvent(
                new CustomEvent("climag:simulation-reset")
            );

            print("SIMULACIÓN DESACTIVADA.");
            print("Datos meteorológicos restaurados.");
        },

        clear() {
            output.textContent = "";
        }
    };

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

    // MÓVIL: diez toques rápidos sobre Baco.
    let bacoTaps = [];
    let lastTap = 0;

    document.addEventListener("pointerup", event => {
        if (event.pointerType !== "touch") return;

        const baco = event.target.closest(
            "#baco-emoji, #baco-walker"
        );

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
