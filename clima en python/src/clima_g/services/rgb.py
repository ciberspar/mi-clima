"""Cliente local y acotado para la integración opcional Clima en RGB."""

import requests


BASE_URL = "http://127.0.0.1:8765"
TIMEOUT = 2


class RGBError(Exception):
    """Error controlado al conectar con el servicio RGB local."""


class RGBService:
    def __init__(self, session=None, timeout=TIMEOUT):
        self.session = session or requests.Session()
        self.timeout = timeout

    def _get_json(self, path):
        try:
            response = self.session.get(
                f"{BASE_URL}{path}",
                timeout=self.timeout,
                allow_redirects=False,
            )
            if response.status_code != 200:
                raise RGBError(
                    f"El servicio local respondió HTTP {response.status_code}."
                )
            data = response.json()
        except requests.Timeout as exc:
            raise RGBError(
                "Clima en RGB no respondió dentro del tiempo esperado."
            ) from exc
        except requests.RequestException as exc:
            raise RGBError(
                f"No se pudo conectar con Clima en RGB: {exc}"
            ) from exc
        except ValueError as exc:
            raise RGBError("Clima en RGB devolvió JSON inválido.") from exc

        if not isinstance(data, dict):
            raise RGBError("Clima en RGB devolvió una respuesta inválida.")
        return data

    def send_weather(self, payload):
        if not isinstance(payload, dict) or not isinstance(
            payload.get("alerts"), list
        ):
            raise ValueError("Los datos meteorológicos para RGB no son válidos.")

        status = self._get_json("/estado")
        if status.get("estado") != "activo":
            raise RGBError("El servicio local de Clima en RGB no está activo.")

        try:
            response = self.session.post(
                f"{BASE_URL}/clima",
                json=payload,
                timeout=self.timeout,
                allow_redirects=False,
            )
            if response.status_code != 200:
                raise RGBError(
                    f"Clima en RGB respondió HTTP {response.status_code}."
                )
            result = response.json()
        except requests.Timeout as exc:
            raise RGBError(
                "Clima en RGB no respondió dentro del tiempo esperado."
            ) from exc
        except requests.RequestException as exc:
            raise RGBError(
                f"No se pudieron enviar los datos a Clima en RGB: {exc}"
            ) from exc
        except ValueError as exc:
            raise RGBError("Clima en RGB devolvió JSON inválido.") from exc

        if not isinstance(result, dict) or result.get("success") is not True:
            raise RGBError(
                "Clima en RGB no confirmó la recepción de los datos."
            )
        return str(result.get("message") or "Datos enviados a Clima en RGB.")
