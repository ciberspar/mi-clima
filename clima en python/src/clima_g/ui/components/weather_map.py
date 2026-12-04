"""Mapa meteorológico web de Clima G integrado en la aplicación nativa."""

from html import escape
from math import isfinite
from pathlib import Path

from PyQt6.QtCore import QUrl
from PyQt6.QtWebEngineCore import QWebEngineSettings
from PyQt6.QtWebEngineWidgets import QWebEngineView

from clima_g.config import APP_VERSION


MAP_LAYERS = (
    ("rain", "🌧️ Precipitación"),
    ("temp", "🌡️ Temperatura"),
    ("wind", "🌬️ Viento"),
    ("air", "🌫️ Calidad del aire"),
    ("quakes", "🌎 Sismos"),
)


def build_map_html(latitude, longitude, script, theme="light"):
    """Construye la vista con el mismo motor y capas que Clima G Web."""
    latitude = float(latitude)
    longitude = float(longitude)
    if (
        not isfinite(latitude)
        or not isfinite(longitude)
        or not -90 <= latitude <= 90
        or not -180 <= longitude <= 180
    ):
        raise ValueError("Las coordenadas iniciales del mapa no son válidas.")
    if theme not in {"light", "dark"}:
        raise ValueError("El tema del mapa no es válido.")

    palette = (
        {
            "background": "#0b1120",
            "card": "#151f38",
            "text": "#f8fafc",
            "muted": "#cbd5e1",
            "line": "#334155",
        }
        if theme == "dark"
        else {
            "background": "#eef2f8",
            "card": "#fff",
            "text": "#12203a",
            "muted": "#526176",
            "line": "#cbd5e1",
        }
    )

    buttons = "\n".join(
        (
            f'<button class="map-btn{" active" if index == 0 else ""}" '
            f'data-layer="{layer}" '
            f'onclick="window.cambiarCapaMapa(\'{layer}\')">'
            f"{escape(label)}</button>"
        )
        for index, (layer, label) in enumerate(MAP_LAYERS)
    )
    safe_script = script.replace("</script", "<\\/script")

    return f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mapa meteorológico · Clima G</title>
  <style>
    :root {{
      color-scheme: {theme};
      font: 14px "Segoe UI", sans-serif;
      color: {palette["text"]};
      background: {palette["background"]};
      --mist: {palette["background"]};
      --card: {palette["card"]};
      --ink: {palette["text"]};
      --muted: {palette["muted"]};
      --line: {palette["line"]};
      --sky-800: #1c2a4f;
    }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; padding: 8px; background: {palette["background"]}; }}
    .map-controls {{
      display: flex; gap: 7px; overflow-x: auto; padding: 2px 2px 9px;
      scrollbar-width: thin;
    }}
    .map-btn {{
      flex: 0 0 auto; padding: 9px 13px;       border: 1px solid {palette["line"]};
      border-radius: 12px; color: {palette["text"]}; background: {palette["card"]};
      font: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
    }}
    .map-btn.active {{ color: white; background: #1c2a4f; }}
    #map-container {{
      width: 100%; height: 440px; min-height: 360px; overflow: hidden;
      border: 1px solid {palette["line"]}; border-radius: 18px; background: #e9f0f5;
    }}
    #climag-map {{ width: 100%; height: 100%; }}
    #climag-timeline, #climag-location-info {{
      margin: 10px 0; padding: 13px; border: 1px solid {palette["line"]};
      border-radius: 16px; background: {palette["card"]}; color: {palette["text"]};
    }}
    #climag-status {{ overflow-wrap: anywhere; }}
    .map-note {{
      margin: 8px 2px; color: var(--muted); font-size: 12px; line-height: 1.5;
    }}
    @media (max-width: 600px) {{
      #map-container {{ height: 380px; }}
    }}
  </style>
</head>
<body>
  <div class="map-controls" aria-label="Capas meteorológicas">{buttons}</div>
  <div id="map-container"><div id="climag-map"></div></div>
  <p class="map-note">Pronóstico de Open-Meteo · Sismos de USGS · Mapa base de OpenStreetMap.</p>
  <script>var currentLat = {latitude!r}; var currentLon = {longitude!r};</script>
  <script>{safe_script}</script>
</body>
</html>"""


class WeatherMapView(QWebEngineView):
    """Vista interactiva que reutiliza las capas y controles del mapa web."""

    def __init__(self, latitude, longitude, theme="light", parent=None):
        super().__init__(parent)
        self._center = (float(latitude), float(longitude))
        self._theme = theme
        self._ready = False
        self._initialize_requested = False
        self._initialized = False

        script_path = (
            Path(__file__).resolve().parents[2]
            / "assets"
            / "web"
            / "mapa.js"
        )
        try:
            script = script_path.read_text(encoding="utf-8")
        except OSError as exc:
            raise RuntimeError(
                f"No se pudo cargar el motor del mapa: {exc}"
            ) from exc

        self.settings().setAttribute(
            QWebEngineSettings.WebAttribute.LocalContentCanAccessRemoteUrls,
            True,
        )
        self.page().profile().setHttpUserAgent(
            f"ClimaG/{APP_VERSION} (desktop; "
            "https://github.com/ciberspar/mi-clima)"
        )
        self.setMinimumHeight(920)
        self.loadFinished.connect(self._page_loaded)
        self.setHtml(
            build_map_html(*self._center, script, theme),
            QUrl("https://clima-g-desktop.invalid/"),
        )

    def _page_loaded(self, succeeded):
        self._ready = succeeded
        if succeeded:
            self.update_theme(self._theme)
            if self._initialize_requested:
                self._start_map()

    def initialize(self):
        self._initialize_requested = True
        if self._ready:
            self._start_map()

    def _start_map(self):
        if self._initialized:
            return

        self._initialized = True
        self.page().runJavaScript(
            "window.currentLat = "
            f"{self._center[0]!r}; window.currentLon = "
            f"{self._center[1]!r}; window.inicializarMapaClima();"
        )

    def retry(self):
        self._ready = False
        self._initialized = False
        self._initialize_requested = True
        self.reload()

    def update_center(self, latitude, longitude):
        self._center = (float(latitude), float(longitude))
        if not self._ready or not self._initialized:
            return

        self.page().runJavaScript(
            "window.actualizarCentroMapaClima("
            f"{self._center[0]!r}, {self._center[1]!r});"
        )

    def update_theme(self, theme):
        if theme not in {"light", "dark"}:
            return
        self._theme = theme
        palette = {
            "background": "#0b1120",
            "card": "#151f38",
            "text": "#f8fafc",
            "muted": "#cbd5e1",
            "line": "#334155",
        } if theme == "dark" else {
            "background": "#eef2f8",
            "card": "#fff",
            "text": "#12203a",
            "muted": "#526176",
            "line": "#cbd5e1",
        }
        if not self._ready:
            return
        self.page().runJavaScript(
            "const s=document.documentElement.style;"
            f"s.colorScheme='{theme}';"
            f"s.setProperty('--mist','{palette['background']}');"
            f"s.setProperty('--card','{palette['card']}');"
            f"s.setProperty('--ink','{palette['text']}');"
            f"s.setProperty('--muted','{palette['muted']}');"
            f"s.setProperty('--line','{palette['line']}');"
            f"document.body.style.background='{palette['background']}';"
        )
