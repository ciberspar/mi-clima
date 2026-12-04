from clima_g.ui.main_window import adverse_forecast_alerts


def test_pronostico_muestra_alertas_del_dia_desde_la_hora_actual():
    alerts = adverse_forecast_alerts(
        {
            "time": [
                "2026-12-03T08:00",
                "2026-12-03T09:00",
                "2026-12-03T10:00",
                "2026-12-04T11:00",
            ],
            "weather_code": [95, 95, 0, 99],
            "wind_speed_10m": [10, 10, 55, 10],
        },
        "2026-12-03T09:00",
    )

    assert alerts == [
        "⚠️ Tormenta eléctrica a las 09:00",
        "🌬️ Vientos fuertes (55 km/h) a las 10:00",
    ]


def test_pronostico_sin_alertas_no_agrega_mensajes():
    assert adverse_forecast_alerts(
        {
            "time": ["2026-12-03T10:00"],
            "weather_code": [0],
            "wind_speed_10m": [15],
        },
        "2026-12-03T09:00",
    ) == []
