from pathlib import Path

import pytest

from clima_g.ui.components.weather_map import build_map_html


def test_map_html_inicia_motor_y_capas():
    html = build_map_html(-31.42, -64.18, "window.mapLoaded = true;")

    assert 'var currentLat = -31.42' in html
    assert 'data-layer="rain"' in html
    assert "window.inicializarMapaClima()" not in html
    assert "window.mapLoaded = true;" in html


@pytest.mark.parametrize(
    ("latitude", "longitude"),
    ((91, 0), (0, -181), (float("nan"), 0)),
)
def test_map_html_rechaza_coordenadas_invalidas(latitude, longitude):
    with pytest.raises(ValueError):
        build_map_html(latitude, longitude, "")


def test_motor_integrado_se_mantiene_igual_a_la_web():
    repo = Path(__file__).resolve().parents[2]
    web_script = (repo / "docs" / "mapa.js").read_bytes()
    desktop_script = (
        Path(__file__).resolve().parents[1]
        / "src"
        / "clima_g"
        / "assets"
        / "web"
        / "mapa.js"
    ).read_bytes()

    assert desktop_script == web_script


@pytest.mark.parametrize(
    "filename",
    ("index.html", "mapa.js", "sw.js", "manifest.json", "favicon.svg"),
)
def test_recursos_web_empaquetados_son_los_canonicos(filename):
    repo = Path(__file__).resolve().parents[2]
    source = (repo / "docs" / filename).read_bytes()
    packaged = (
        Path(__file__).resolve().parents[1]
        / "src"
        / "clima_g"
        / "assets"
        / "web"
        / filename
    ).read_bytes()

    assert packaged == source
