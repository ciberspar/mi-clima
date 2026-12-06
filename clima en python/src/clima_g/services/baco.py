"""Decreto Imperial de Baco de Clima G."""

RAIN_CODES = {
    51, 53, 55, 61, 63, 65,
    80, 81, 82, 95, 96, 99
}

PERSONALIDADES = {
    "Repliegue táctico": {
        "normal": (
            "Lluvia",
            "Está lloviendo. Baco se resguarda en su caparazón."
        ),
        "grosero": (
            "¡Qué lluvia de porquería!",
            "¡Carajo, llueve! Baco se mete en el caparazón: hoy no se moja ni loco."
        ),
    },
    "Día óptimo": {
        "normal": (
            "Buen día",
            "Hace buen tiempo. Baco disfruta del sol en el balcón."
        ),
        "grosero": (
            "¡Día espectacular!",
            "¡Qué día espectacular! Baco se adueña del balcón y toma sol como emperador."
        ),
    },
    "Ahorro de energía": {
        "normal": (
            "Hace frío",
            "Hace frío. Baco activa el modo de ahorro de energía."
        ),
        "grosero": (
            "¡Qué frío!",
            "¡Qué frío de porquería! Baco activa el ahorro de energía y no negocia."
        ),
    },
    "Protección solar": {
        "normal": (
            "Protección solar",
            "El índice UV está alto. Baco recomienda buscar sombra y tener agua fresca."
        ),
        "grosero": (
            "¡Sol insoportable!",
            "¡Ese sol está insoportable! Baco exige sombra y agua fresca, ¡ya!"
        ),
    },
    "Inspección de rutina": {
        "normal": (
            "Inspección habitual",
            "El clima está templado. Baco hace su inspección habitual del balcón."
        ),
        "grosero": (
            "Todo bajo control",
            "Todo tranquilo. Baco patrulla el balcón porque alguien tiene que poner orden."
        ),
    },
}


def _personalizar(decreto, personalidad):
    """Cambia únicamente el texto, nunca la clasificación meteorológica."""
    if personalidad not in {"original", "normal", "grosero"}:
        personalidad = "original"

    if personalidad != "original":
        variante = PERSONALIDADES.get(decreto["titulo"], {}).get(personalidad)
        if variante:
            decreto["titulo"], decreto["mensaje"] = variante

    return decreto


def generar_decreto(temp_c, weather_code, uv_index, personalidad="original"):
    """Genera el estado de Baco según las condiciones meteorológicas."""

    if weather_code in RAIN_CODES:
        return _personalizar({
            "emoji": "🌧️🐢",
            "titulo": "Repliegue táctico",
            "mensaje": (
                "Baco se resguardó en el caparazón. "
                "Repliegue táctico por lluvia."
            ),
        }, personalidad)

    if temp_c >= 23 and uv_index < 8:
        return _personalizar({
            "emoji": "☀️🐢",
            "titulo": "Día óptimo",
            "mensaje": (
                "Baco está tomando sol en el balcón "
                "a capacidad máxima."
            ),
        }, personalidad)

    if temp_c < 15:
        return _personalizar({
            "emoji": "❄️🐢",
            "titulo": "Ahorro de energía",
            "mensaje": (
                "Fresco en la zona. "
                "Baco declaró estado de ahorro de energía."
            ),
        }, personalidad)

    if uv_index >= 8:
        return _personalizar({
            "emoji": "🕶️🐢",
            "titulo": "Protección solar",
            "mensaje": (
                "UV elevado. Baco exige sombra "
                "y agua fresca para todos."
            ),
        }, personalidad)

    return _personalizar({
        "emoji": "🚶‍♂️🐢",
        "titulo": "Inspección de rutina",
        "mensaje": (
            "Clima templado. Baco realiza "
            "la inspección de rutina del balcón."
        ),
    }, personalidad)
