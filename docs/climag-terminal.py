
#!/usr/bin/env python3
import json
import urllib.request
import sys

LAT = float(sys.argv[1]) if len(sys.argv) > 1 else -31.42
LON = float(sys.argv[2]) if len(sys.argv) > 2 else -64.18
LUGAR = sys.argv[3] if len(sys.argv) > 3 else "Córdoba"

URL = (
    "https://api.open-meteo.com/v1/forecast"
    f"?latitude={LAT}&longitude={LON}"
    "&current=temperature_2m,relative_humidity_2m,"
    "apparent_temperature,wind_speed_10m,weather_code"
    "&daily=temperature_2m_max,temperature_2m_min,"
    "precipitation_sum,weather_code"
    "&timezone=auto"
)

CODIGOS = {
    0: ("Cielo despejado", "☀️"),
    1: ("Mayormente despejado", "🌤️"),
    2: ("Parcialmente nublado", "⛅"),
    3: ("Nublado", "☁️"),
    45: ("Neblina", "🌫️"),
    48: ("Neblina con escarcha", "🌫️"),
    51: ("Llovizna ligera", "🌦️"),
    53: ("Llovizna", "🌦️"),
    55: ("Llovizna intensa", "🌧️"),
    61: ("Lluvia ligera", "🌧️"),
    63: ("Lluvia", "🌧️"),
    65: ("Lluvia intensa", "🌧️"),
    71: ("Nevada ligera", "🌨️"),
    73: ("Nevada", "🌨️"),
    75: ("Nevada intensa", "❄️"),
    80: ("Chubascos", "🌦️"),
    81: ("Chubascos", "🌧️"),
    82: ("Chubascos intensos", "⛈️"),
    95: ("Tormenta", "⛈️"),
    96: ("Granizo", "🧊"),
    99: ("Granizo", "🧊"),
}

def numero(valor):
    try:
        return round(float(valor))
    except (TypeError, ValueError):
        return None

def generar_resumen(data):
    c = data["current"]
    d = data["daily"]
    codigo = c["weather_code"]
    descripcion = CODIGOS.get(codigo, ("condiciones variables",))[0].lower()

    fecha = c["time"][:10]
    idx = d["time"].index(fecha) if fecha in d["time"] else 0

    temp = numero(c["temperature_2m"])
    sensacion = numero(c["apparent_temperature"])
    humedad = numero(c["relative_humidity_2m"])
    viento = numero(c["wind_speed_10m"])
    maxima = numero(d["temperature_2m_max"][idx])
    minima = numero(d["temperature_2m_min"][idx])

    lluvia = float(d["precipitation_sum"][idx])
    frases = [f"En {LUGAR}, el tiempo está {descripcion}."]

    if temp is not None:
        frases.append(f"Ahora hay {temp} grados.")
    if sensacion is not None:
        frases.append(f"La sensación térmica es de {sensacion} grados.")
    if humedad is not None:
        frases.append(f"La humedad es del {humedad} por ciento.")
    if viento is not None:
        frases.append(f"El viento alcanza los {viento} kilómetros por hora.")

    if maxima is not None and minima is not None:
        frases.append(
            f"Para hoy, se espera una máxima de {maxima} "
            f"y una mínima de {minima} grados."
        )

    if lluvia < 0.1:
        frases.append("No se esperan precipitaciones importantes durante el día.")
    else:
        frases.append(
            f"Se esperan alrededor de {lluvia:.1f}".replace(".", ",")
            + " milímetros de precipitación."
        )

    return " ".join(frases)

def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "ClimaG-Terminal/1.0"})
    with urllib.request.urlopen(req, timeout=15) as response:
        data = json.load(response)

    c = data["current"]
    d = data["daily"]
    desc, emoji = CODIGOS.get(c["weather_code"], ("Desconocido", "🌡️"))

    print("\n🐢 CLIMA G — TERMINAL")
    print("=" * 38)

    print("\n🌤️ CLIMA G AHORA")
    print(f"{LUGAR}: {c['temperature_2m']} °C — {desc}")
    print(f"Sensación: {c['apparent_temperature']} °C")
    print(f"Humedad: {c['relative_humidity_2m']}%")
    print(f"Viento: {c['wind_speed_10m']} km/h")

    print("\n📅 CLIMA SEMANAL")
    for i, fecha in enumerate(d["time"]):
        nombre, icono = CODIGOS.get(
            d["weather_code"][i], ("Desconocido", "🌡️")
        )
        print(
            f"{fecha} {icono} {nombre} | "
            f"{d['temperature_2m_min'][i]}° / "
            f"{d['temperature_2m_max'][i]}°"
        )

    print("\n📋 RESUMEN DE CLIMA G")
    print(generar_resumen(data))
    print("\n" + "=" * 38)

if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Error consultando Clima G: {error}", file=sys.stderr)
        sys.exit(1)

