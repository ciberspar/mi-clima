import pytest

from clima_g.services.rgb import BASE_URL, RGBError, RGBService


class FakeResponse:
    def __init__(self, data, status_code=200):
        self.data = data
        self.status_code = status_code

    def json(self):
        return self.data


class FakeSession:
    def __init__(self, status=None, result=None):
        self.status = status or {"estado": "activo"}
        self.result = result or {
            "success": True,
            "message": "Datos recibidos.",
        }
        self.calls = []

    def get(self, url, **kwargs):
        self.calls.append(("get", url, kwargs))
        return FakeResponse(self.status)

    def post(self, url, **kwargs):
        self.calls.append(("post", url, kwargs))
        return FakeResponse(self.result)


def test_rgb_envia_datos_solo_a_loopback():
    session = FakeSession()
    payload = {"alerts": [], "source": "Clima G"}

    message = RGBService(session=session).send_weather(payload)

    assert message == "Datos recibidos."
    assert session.calls[0][1] == f"{BASE_URL}/estado"
    assert session.calls[1][1] == f"{BASE_URL}/clima"
    assert session.calls[1][2]["json"] == payload
    assert all(call[2]["allow_redirects"] is False for call in session.calls)


def test_rgb_rechaza_servicio_inactivo_sin_enviar_datos():
    session = FakeSession(status={"estado": "detenido"})

    with pytest.raises(RGBError, match="no está activo"):
        RGBService(session=session).send_weather({"alerts": []})

    assert len(session.calls) == 1


def test_rgb_rechaza_payload_invalido():
    with pytest.raises(ValueError):
        RGBService(session=FakeSession()).send_weather({"alerts": None})
