"""Ventana principal nativa de Clima G."""

from datetime import datetime, timezone
import math

from PyQt6.QtCore import QLocale, QPoint, Qt, QThread, pyqtSignal, QUrl
from PyQt6.QtGui import QAction, QActionGroup, QDesktopServices
from PyQt6.QtTextToSpeech import QTextToSpeech
from PyQt6.QtWidgets import (
    QApplication, QWidget, QLabel, QPushButton, QVBoxLayout, QHBoxLayout,
    QGridLayout, QFrame, QScrollArea, QStackedWidget,
    QSizePolicy, QMessageBox, QDialog, QCheckBox,
    QDialogButtonBox, QMenu, QButtonGroup, QWidgetAction,
)

from clima_g.config import APP_NAME, APP_VERSION, DEFAULT_LOCATION
from clima_g.services.weather import WeatherService, WeatherError
from clima_g.services.location import LocationManager
from clima_g.services.environment import EnvironmentError, EnvironmentService
from clima_g.services.rgb import RGBError, RGBService
from clima_g.services.weather_codes import describe_weather
from clima_g.services.baco import generar_decreto
from clima_g.ui.components.weather_header import WeatherHeader
from clima_g.ui.components.weather_map import WeatherMapView
from clima_g.storage.settings import SettingsStore
from clima_g.ui.environment_dialog import CitySearchDialog
from clima_g.visual_theme import set_theme


def adverse_forecast_alerts(hourly, current_time):
    """Devuelve hasta dos alertas horarias actuales como la versión web."""
    if not isinstance(hourly, dict) or not current_time:
        return []

    times = hourly.get("time")
    codes = hourly.get("weather_code")
    winds = hourly.get("wind_speed_10m")
    if not isinstance(times, list):
        return []

    today = str(current_time)[:10]
    alerts = []
    for index, timestamp in enumerate(times):
        timestamp = str(timestamp)
        if not timestamp.startswith(today) or timestamp < str(current_time):
            continue

        code = codes[index] if isinstance(codes, list) and index < len(codes) else None
        wind = winds[index] if isinstance(winds, list) and index < len(winds) else None
        hour = timestamp[11:16]

        if code in {95, 96, 99}:
            alerts.append(f"⚠️ Tormenta eléctrica a las {hour}")
        else:
            try:
                speed = float(wind)
            except (TypeError, ValueError):
                continue
            if math.isfinite(speed) and speed >= 50:
                alerts.append(
                    f"🌬️ Vientos fuertes ({round(speed)} km/h) a las {hour}"
                )

        if len(alerts) >= 2:
            break

    return list(dict.fromkeys(alerts))


class WeatherWorker(QThread):
    """Consulta meteorológica fuera del hilo de interfaz."""

    data_ready = pyqtSignal(int, dict)
    error = pyqtSignal(int, str)

    def __init__(self, latitude, longitude, request_id):
        super().__init__()
        self.latitude = latitude
        self.longitude = longitude
        self.request_id = request_id

    def run(self):
        try:
            service = WeatherService()
            result = service.get_complete_weather(
                self.latitude, self.longitude
            )
            self.data_ready.emit(self.request_id, result)
        except (WeatherError, ValueError) as exc:
            self.error.emit(self.request_id, str(exc))
        except Exception as exc:
            self.error.emit(
                self.request_id,
                f"Error inesperado: {exc}",
            )


class LocationWorker(QThread):
    """Detecta la ubicación sin bloquear la interfaz."""

    location_ready = pyqtSignal(int, dict)
    error = pyqtSignal(int, str)

    def __init__(self, location_manager, request_id):
        super().__init__()
        self.location_manager = location_manager
        self.request_id = request_id

    def run(self):
        try:
            location = self.location_manager.locate(timeout=12)
            if location is None:
                details = "; ".join(self.location_manager.errors)
                raise RuntimeError(
                    details
                    or "No hay proveedores de ubicación disponibles. "
                    "Comprobá GeoClue o gpsd; BeaconDB requiere "
                    "consentimiento explícito."
                )

            result = location.to_dict()
            try:
                result["name"] = EnvironmentService(
                    timeout=8
                ).reverse_geocode(
                    location.latitude,
                    location.longitude,
                )
            except EnvironmentError as exc:
                result["name_error"] = str(exc)

            self.location_ready.emit(self.request_id, result)
        except Exception as exc:
            self.error.emit(self.request_id, str(exc))


class HazardsWorker(QThread):
    """Consulta alertas GDACS y sismos USGS fuera del hilo de UI."""

    data_ready = pyqtSignal(int, dict, dict)
    error = pyqtSignal(int, str)

    def __init__(self, latitude, longitude, request_id):
        super().__init__()
        self.latitude = latitude
        self.longitude = longitude
        self.request_id = request_id

    def run(self):
        service = EnvironmentService()
        results = {}
        errors = {}
        for name, method in (
            ("gdacs", service.get_gdacs_alerts),
            ("usgs", service.get_usgs_earthquakes),
        ):
            try:
                results[name] = method(self.latitude, self.longitude)
            except EnvironmentError as exc:
                errors[name] = str(exc)
            except Exception as exc:
                self.error.emit(
                    self.request_id,
                    f"No se pudieron cargar las alertas {name.upper()}: {exc}",
                )
                return

        self.data_ready.emit(self.request_id, results, errors)


class RGBWorker(QThread):
    """Envía el estado del clima al servicio RGB de loopback."""

    sent = pyqtSignal(str)
    error = pyqtSignal(str)

    def __init__(self, payload):
        super().__init__()
        self.payload = payload

    def run(self):
        try:
            message = RGBService().send_weather(self.payload)
            self.sent.emit(message)
        except (RGBError, ValueError) as exc:
            self.error.emit(str(exc))
        except Exception as exc:
            self.error.emit(f"Error inesperado en Clima en RGB: {exc}")


class PageStack(QStackedWidget):
    """Ajusta el alto al contenido visible para evitar huecos entre pestañas."""

    def __init__(self, parent=None):
        super().__init__(parent)
        self.currentChanged.connect(self.updateGeometry)
        self.setSizePolicy(
            QSizePolicy.Policy.Expanding,
            QSizePolicy.Policy.Maximum,
        )

    def sizeHint(self):
        current = self.currentWidget()
        return current.sizeHint() if current else super().sizeHint()

    def minimumSizeHint(self):
        current = self.currentWidget()
        return (
            current.minimumSizeHint()
            if current else super().minimumSizeHint()
        )


class MainWindow(QWidget):
    TABS = ("hoy", "semana", "aire", "mapa", "resumen")

    def __init__(self):
        super().__init__()

        self.worker = None
        self.location_worker = None
        self.hazards_worker = None
        self.rgb_worker = None
        self.weather_data = None
        self.pending_weather_refresh = False
        self.weather_request_id = 0
        self.location_request_id = 0
        self.hazards_request_id = 0
        self.hazards_data = {}
        self.pending_hazards_refresh = False
        self.rgb_connected = False
        self.rgb_pending = False
        self.rgb_manual_request = False
        self.closing = False
        self.hourly_metric = "temp"

        self.settings_store = SettingsStore()
        self.app_preferences = self.settings_store.get_app_preferences()
        self.temperature_unit = self.app_preferences["temperature_unit"]
        self.theme_mode = self.app_preferences["theme"]
        self.baco_personality = self.app_preferences.get(
            "baco_personality", "original"
        )

        # Inicializa los proveedores sin consultar la ubicación.
        self.location_manager = LocationManager(
            location_preferences=(
                self.settings_store.get_location_preferences()
            )
        )

        location = self.settings_store.get_location()
        self.latitude = float(location["latitude"])
        self.longitude = float(location["longitude"])
        self.location_name = location["name"]
        self.speech = self._create_speech_engine()

        self.setWindowTitle(f"{APP_NAME} {APP_VERSION}")
        self.resize(960, 1000)
        self.setMinimumSize(520, 700)

        self.init_ui()
        self.refresh_weather()
        self.request_location()

    def init_ui(self):
        outer = QVBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)

        content = QWidget()
        content.setObjectName("climaGContent")
        content_layout = QVBoxLayout(content)
        content_layout.setContentsMargins(16, 16, 16, 16)

        card = QFrame()
        card.setObjectName("webCard")
        card.setMaximumWidth(900)
        card.setSizePolicy(
            QSizePolicy.Policy.Expanding,
            QSizePolicy.Policy.Preferred,
        )
        content_layout.addWidget(
            card,
            alignment=Qt.AlignmentFlag.AlignHCenter,
        )

        layout = QVBoxLayout(card)
        layout.setContentsMargins(0, 0, 0, 18)
        layout.setSpacing(0)

        self.header = WeatherHeader()
        self.header.city_requested.connect(self.show_cities_info)
        self.header.location_requested.connect(self.request_location)
        self.header.settings_requested.connect(self.show_settings_menu)
        self.header.tab_changed.connect(self.change_tab)
        layout.addWidget(self.header)

        self.pages = PageStack()

        self.page_widgets = {}
        self.build_today_page()
        self.build_week_page()
        self.build_air_page()
        self.build_map_page()
        self.build_summary_page()

        for key in self.TABS:
            self.pages.addWidget(self.page_widgets[key])

        layout.addWidget(self.pages)

        self.status_label = QLabel("Preparando Clima G...")
        self.status_label.setProperty("muted", True)
        self.status_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.status_label.setContentsMargins(12, 10, 12, 10)
        layout.addWidget(self.status_label)

        footer = QLabel(
            f"Clima G {APP_VERSION} · Datos meteorológicos de Open-Meteo"
        )
        footer.setProperty("muted", True)
        footer.setAlignment(Qt.AlignmentFlag.AlignCenter)
        footer.setContentsMargins(8, 4, 8, 12)
        layout.addWidget(footer)

        scroll.setWidget(content)
        outer.addWidget(scroll)

        self.change_tab("hoy")

    # ---------------------------------------------------------
    # COMPONENTES NATIVOS
    # ---------------------------------------------------------

    def make_page(self, compact=False):
        page = QWidget()

        layout = QVBoxLayout(page)
        if compact:
            layout.setContentsMargins(12, 10, 12, 12)
            layout.setSpacing(9)
        else:
            layout.setContentsMargins(14, 14, 14, 16)
            layout.setSpacing(10)

        return page, layout

    def create_card(self, title, compact=False):
        card = QFrame()
        card.setProperty("card", True)

        layout = QVBoxLayout(card)
        if compact:
            layout.setContentsMargins(12, 10, 12, 10)
            layout.setSpacing(7)
        else:
            layout.setContentsMargins(16, 14, 16, 16)
            layout.setSpacing(11)

        heading = QLabel(title)
        heading.setProperty("sectionTitle", True)
        layout.addWidget(heading)

        return card, layout

    def add_metric(self, grid, index, title, value="--", compact=False):
        cell = QFrame()
        cell.setProperty("metricCell", True)

        box = QVBoxLayout(cell)
        if compact:
            box.setContentsMargins(8, 6, 8, 6)
            box.setSpacing(3)
        else:
            box.setContentsMargins(10, 10, 8, 10)
            box.setSpacing(5)

        name = QLabel(title)
        name.setProperty("muted", True)

        result = QLabel(value)
        result.setProperty("metricValue", True)
        result.setWordWrap(True)

        box.addWidget(name)
        box.addWidget(result)

        grid.addWidget(cell, index // 3, index % 3)
        return result

    def make_action_button(self, text, callback):
        button = QPushButton(text)
        button.clicked.connect(callback)
        return button

    def change_tab(self, tab):
        if tab not in self.page_widgets:
            return

        self.pages.setCurrentWidget(self.page_widgets[tab])
        self.pages.updateGeometry()
        if tab == "mapa":
            self.map_widget.initialize()

    def show_settings_menu(self):
        print("🐢 BACO: show_settings_menu EJECUTADA", flush=True)
        menu = QMenu(self)

        theme_action = QAction("Tema oscuro", menu)
        theme_action.setCheckable(True)
        theme_action.setChecked(self.theme_mode == "dark")
        theme_action.toggled.connect(self.set_theme_mode)
        menu.addAction(theme_action)

        unit_menu = menu.addMenu("Unidad de temperatura")
        unit_group = QActionGroup(unit_menu)
        unit_group.setExclusive(True)
        for unit, label in (("C", "Celsius (°C)"), ("F", "Fahrenheit (°F)")):
            action = QAction(label, unit_menu)
            action.setCheckable(True)
            action.setChecked(self.temperature_unit == unit)
            action.triggered.connect(
                lambda checked=False, value=unit:
                self.set_temperature_unit(value)
            )
            unit_group.addAction(action)
            unit_menu.addAction(action)

        title_action = QAction("🐢 Personalidad de Baco", menu)
        title_action.setEnabled(False)
        menu.addAction(title_action)

        personality_group = QActionGroup(menu)
        personality_group.setExclusive(True)

        for value, label in (
            ("original", "👑 Original"),
            ("normal", "🙂 Normal"),
            ("grosero", "🤬 Grosero"),
        ):
            action = QAction(label, menu)
            action.setCheckable(True)
            action.setChecked(self.baco_personality == value)
            personality_group.addAction(action)
            menu.addAction(action)
            action.triggered.connect(
                lambda checked=False, v=value:
                self._set_baco_personality(v, menu)
            )

        menu.addSeparator()
        menu.addAction("Conectar Clima en RGB", self.connect_rgb)
        menu.addAction(
            "Privacidad y ubicación", self.show_settings_info
        )
        menu.addAction("Estado de integraciones", self.show_integrations_info)
        menu.addAction("Wiki y guías", lambda: self.open_external_url(
            "https://github.com/ciberspar/mi-clima/wiki"
        ))
        menu.addAction("Consultas y problemas", lambda: self.open_external_url(
            "https://github.com/ciberspar/mi-clima/issues"
        ))

        print("===== ACCIONES REALES DEL MENÚ =====", flush=True)
        for item in menu.actions():
            print(repr(item.text()), "visible:", item.isVisible(), flush=True)

        button = self.header.settings_button
        menu.exec(button.mapToGlobal(QPoint(0, button.height())))


    def _add_baco_personality_selector(self, menu):
        """Añade el selector de personalidad de Baco al menú."""
        action = QWidgetAction(menu)
        container = QWidget(menu)
        layout = QHBoxLayout(container)
        layout.setContentsMargins(10, 7, 10, 7)
        layout.setSpacing(5)

        label = QLabel("🐢 Personalidad de Baco")
        layout.addWidget(label)

        group = QButtonGroup(container)
        group.setExclusive(True)

        estilos = (
            ("original", "👑 Original"),
            ("normal", "🙂 Normal"),
            ("grosero", "🤬 Grosero"),
        )

        for estilo, texto in estilos:
            button = QPushButton(texto, container)
            button.setCheckable(True)
            button.setChecked(self.baco_personality == estilo)
            button.setMinimumHeight(32)
            button.setStyleSheet(
                "QPushButton { padding: 5px 8px; border-radius: 7px; }"
                "QPushButton:checked { background: #15803d; color: white; "
                "font-weight: bold; }"
            )
            group.addButton(button)
            layout.addWidget(button)

            button.clicked.connect(
                lambda checked=False, value=estilo:
                self._set_baco_personality(value, menu)
            )

        action.setDefaultWidget(container)
        menu.addAction(action)

    def _set_baco_personality(self, personality, menu):
        """Guarda y aplica la personalidad elegida."""
        if personality not in {"original", "normal", "grosero"}:
            return

        try:
            self.settings_store.set_app_preferences(
                baco_personality=personality
            )
        except (OSError, ValueError, TypeError) as exc:
            QMessageBox.warning(
                self, "Personalidad de Baco",
                f"No se pudo guardar la preferencia: {exc}"
            )
            return

        self.baco_personality = personality
        self.app_preferences["baco_personality"] = personality
        menu.close()

        if self.weather_data is not None:
            self.refresh_weather()

    def set_theme_mode(self, enabled):
        theme = "dark" if enabled else "light"
        try:
            self.settings_store.set_app_preferences(theme=theme)
        except (OSError, ValueError, TypeError) as exc:
            QMessageBox.warning(
                self, "Apariencia", f"No se pudo guardar el tema: {exc}"
            )
            return

        self.theme_mode = theme
        self.app_preferences["theme"] = theme
        app = QApplication.instance()
        if app is not None:
            set_theme(app, self, theme)
        if hasattr(self, "map_widget"):
            self.map_widget.update_theme(theme)

    def set_temperature_unit(self, unit):
        if unit not in {"C", "F"}:
            return

        try:
            self.settings_store.set_app_preferences(
                temperature_unit=unit
            )
        except (OSError, ValueError, TypeError) as exc:
            QMessageBox.warning(
                self, "Unidades", f"No se pudo guardar la unidad: {exc}"
            )
            return

        self.temperature_unit = unit
        self.app_preferences["temperature_unit"] = unit
        if self.weather_data is not None:
            self.update_weather(
                self.weather_request_id,
                self.weather_data,
            )

    def show_integrations_info(self):
        metadata = self.settings_store.get_location_metadata()
        source = metadata.get("source", "desconocido")
        accuracy = metadata.get("accuracy_m")
        source_text = {
            "default": "ubicación predeterminada",
            "manual": "ciudad elegida manualmente",
            "gps": "GPS",
            "geoclue": "GeoClue",
            "beacondb": "BeaconDB",
        }.get(source, source)
        if accuracy is not None:
            source_text += f" (precisión estimada: {accuracy:g} m)"

        QMessageBox.information(
            self,
            "Estado de integraciones",
            "Meteorología y calidad del aire: Open-Meteo\n"
            "Mapa base: OpenStreetMap\n"
            "Alertas geográficas: GDACS y USGS\n"
            "Clima en RGB: integración local opcional en 127.0.0.1:8765\n"
            "Notificaciones: Bacus Alerts para Linux, si el servicio está activo\n"
            f"Ubicación: {source_text}",
        )

    def connect_rgb(self):
        if self.weather_data is None:
            QMessageBox.information(
                self,
                "Clima en RGB",
                "Esperá a que Clima G cargue el pronóstico y volvé a intentarlo.",
            )
            return
        self.rgb_manual_request = True
        self.send_rgb_state(force=True)

    def send_rgb_state(self, force=False):
        if self.weather_data is None:
            return
        if self.rgb_worker is not None and self.rgb_worker.isRunning():
            if force or self.rgb_connected or self.rgb_manual_request:
                self.rgb_pending = True
            return
        if not force and not self.rgb_connected:
            return

        payload = self._rgb_payload()
        self.rgb_worker = RGBWorker(payload)
        self.rgb_worker.sent.connect(self.rgb_send_succeeded)
        self.rgb_worker.error.connect(self.rgb_send_failed)
        self.rgb_worker.finished.connect(self.rgb_worker_finished)
        self.rgb_worker.start()

    def _rgb_payload(self):
        weather = self.weather_data["weather"]
        current = weather["current"]
        daily = weather["daily"]
        current_date = str(current.get("time", ""))[:10]
        dates = daily.get("time", [])
        today_index = dates.index(current_date) if current_date in dates else 0
        precipitation = self.get_daily_value(
            daily, "precipitation_sum", today_index
        )
        alerts = []

        def add_alert(source, message):
            message = str(message).strip()
            if message and not any(
                entry["origen"] == source
                and entry["mensaje"] == message
                for entry in alerts
            ):
                alerts.append({"origen": source, "mensaje": message})

        code = current.get("weather_code")
        if code in {95, 96, 99}:
            add_alert("clima", "Tormenta eléctrica")
        wind = current.get("wind_speed_10m")
        try:
            if float(wind) >= 60:
                add_alert("clima", "Vientos fuertes")
        except (TypeError, ValueError):
            pass
        try:
            if float(precipitation) >= 35:
                add_alert("clima", "Lluvias intensas")
        except (TypeError, ValueError):
            pass

        for warning in self.alert_label.text().splitlines():
            warning = warning.lstrip("• ").strip()
            if warning and not warning.startswith("🟢"):
                add_alert("pronostico", warning)

        for feature in self.hazards_data.get("gdacs", []):
            properties = feature.get("properties") or {}
            name = (
                properties.get("eventname")
                or properties.get("name")
                or properties.get("description")
                or "Alerta activa"
            )
            add_alert("gdacs", name)

        for feature in self.hazards_data.get("usgs", [])[:5]:
            properties = feature.get("properties") or {}
            magnitude = self._earthquake_magnitude(feature)
            magnitude_text = (
                f"Sismo M {magnitude:.1f}"
                if magnitude is not None else "Sismo"
            )
            add_alert(
                "sismos",
                f"{magnitude_text}: "
                f"{properties.get('place') or 'Cerca de tu ubicación'}",
            )

        return {
            "source": "Clima G",
            "weather_code": code,
            "temperature_c": current.get("temperature_2m"),
            "location": self.location_name,
            "alert": bool(alerts),
            "alerts": alerts,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }

    def rgb_send_succeeded(self, message):
        self.rgb_connected = True
        if self.rgb_manual_request:
            QMessageBox.information(self, "Clima en RGB", message)
            self.rgb_manual_request = False

    def rgb_send_failed(self, message):
        self.rgb_connected = False
        self.status_label.setText(message)
        if self.rgb_manual_request:
            QMessageBox.warning(self, "Clima en RGB", message)
            self.rgb_manual_request = False

    def rgb_worker_finished(self):
        if self.sender() is self.rgb_worker:
            self.rgb_worker = None
            if self.rgb_pending:
                self.rgb_pending = False
                self.send_rgb_state()

    def open_external_url(self, url):
        if not QDesktopServices.openUrl(QUrl(url)):
            QMessageBox.warning(
                self,
                "Enlace",
                "No se pudo abrir el enlace en el navegador.",
            )

    def _create_speech_engine(self):
        engines = [
            engine for engine in QTextToSpeech.availableEngines()
            if engine != "mock"
        ]
        if not engines:
            return None

        try:
            speech = QTextToSpeech(engines[0], self)
            speech.setLocale(QLocale("es_AR"))
            spanish_voices = [
                voice for voice in speech.availableVoices()
                if voice.locale().language() == QLocale.Language.Spanish
            ]
            if spanish_voices:
                speech.setVoice(spanish_voices[0])
            speech.errorOccurred.connect(self.speech_error)
            return speech
        except RuntimeError:
            return None

    def speech_error(self, _reason, message):
        if hasattr(self, "status_label"):
            self.status_label.setText(
                f"No se pudo leer el resumen en voz alta: {message}"
            )

    def speak_summary(self):
        if self.speech is None:
            QMessageBox.information(
                self,
                "Leer resumen",
                "No hay un motor de voz disponible en este dispositivo.",
            )
            return

        text = self.summary_text.text().strip()
        if not text:
            return
        self.speech.say(text)

    def select_hourly_metric(self, metric):
        if metric not in self.hourly_mode_buttons:
            return

        self.hourly_metric = metric
        for name, button in self.hourly_mode_buttons.items():
            button.setChecked(name == metric)

        if self.weather_data:
            weather = self.weather_data["weather"]
            self.update_hourly(
                weather["hourly"],
                weather["current"].get("time", ""),
            )

    def show_cities_info(self):
        dialog = CitySearchDialog(self)
        dialog.city_selected.connect(self.set_location)
        dialog.exec()

    def set_location(self, location):
        try:
            latitude = float(location["latitude"])
            longitude = float(location["longitude"])
            name = str(location["name"]).strip()

            self.settings_store.set_location(
                latitude, longitude, name
            )

            self.location_request_id += 1
            self.hazards_request_id += 1
            self.hazards_data = {}
            self.latitude = latitude
            self.longitude = longitude
            self.location_name = name
            self.map_widget.update_center(latitude, longitude)

            self.header.update_weather("--", "Actualizando...", "🌍", name)
            self.weather_request_id += 1

            if self.worker is not None and self.worker.isRunning():
                self.pending_weather_refresh = True
                self.refresh_hazards()
                self.status_label.setText(
                    f"Ubicación cambiada a {name}. "
                    "La actualización comenzará al terminar la consulta actual."
                )
                return

            self.refresh_weather()

        except (KeyError, TypeError, ValueError, OSError) as exc:
            QMessageBox.warning(
                self, "Ubicación", f"No se pudo guardar la ciudad: {exc}"
            )

    def request_location(self):
        """Solicita una ubicación automática mediante proveedores locales."""
        if (
            self.location_worker is not None
            and self.location_worker.isRunning()
        ):
            return

        self.location_request_id += 1
        request_id = self.location_request_id
        self.header.location_button.setEnabled(False)
        self.header.location.setText("Obteniendo ubicación...")
        self.status_label.setText("Buscando ubicación del dispositivo...")

        self.location_worker = LocationWorker(
            self.location_manager,
            request_id,
        )
        self.location_worker.location_ready.connect(
            self.apply_detected_location
        )
        self.location_worker.error.connect(self.location_error)
        self.location_worker.finished.connect(
            self.location_worker_finished
        )
        self.location_worker.start()

    def apply_detected_location(self, request_id, location):
        if request_id != self.location_request_id:
            return

        try:
            latitude = float(location["latitude"])
            longitude = float(location["longitude"])
            name = str(location["name"]).strip()
        except (KeyError, TypeError, ValueError) as exc:
            self.header.location.setText(
                f"{self.location_name} · ubicación guardada"
            )
            self.status_label.setText(
                f"El proveedor devolvió una ubicación inválida: {exc}"
            )
            return

        persistence_error = None
        try:
            self.settings_store.set_detected_location(location)
        except OSError as exc:
            persistence_error = str(exc)
        except (TypeError, ValueError) as exc:
            self.header.location.setText(
                f"{self.location_name} · ubicación guardada"
            )
            self.status_label.setText(
                f"Se detectó la ubicación, pero no se pudo guardar: {exc}"
            )
            return

        self.latitude = latitude
        self.longitude = longitude
        self.location_name = name
        self.hazards_request_id += 1
        self.hazards_data = {}
        self.map_widget.update_center(latitude, longitude)
        self.header.update_weather(
            "--", "Actualizando...", "🌍", name
        )
        self.weather_request_id += 1

        if self.worker is not None and self.worker.isRunning():
            self.pending_weather_refresh = True
            self.refresh_hazards()
        else:
            self.refresh_weather()

        errors = []
        if persistence_error:
            errors.append(f"No se pudo guardar la ubicación: {persistence_error}")
        if location.get("name_error"):
            errors.append(
                f"No se pudo obtener el nombre del lugar: "
                f"{location['name_error']}"
            )
        if errors:
            self.status_label.setText(
                f"Ubicación detectada. {' '.join(errors)}"
            )

    def location_error(self, request_id, message):
        if request_id != self.location_request_id:
            return

        self.header.location.setText(
            f"{self.location_name} · ubicación guardada"
        )
        self.status_label.setText(
            f"No se pudo detectar la ubicación; se mantiene "
            f"{self.location_name}. {message}"
        )

    def location_worker_finished(self):
        if self.sender() is self.location_worker:
            self.location_worker = None
            self.header.location_button.setEnabled(True)

    def reload_location_manager(self):
        """Actualiza los proveedores según las preferencias guardadas."""
        self.location_manager = LocationManager(
            location_preferences=(
                self.settings_store.get_location_preferences()
            )
        )

    def show_settings_info(self):
        """Configuración de privacidad y geolocalización externa."""
        preferences = self.settings_store.get_location_preferences()

        dialog = QDialog(self)
        dialog.setWindowTitle("Configuración de ubicación")
        dialog.setMinimumWidth(420)

        layout = QVBoxLayout(dialog)

        title = QLabel("Privacidad y ubicación")
        title.setStyleSheet(
            "font-size: 17px; font-weight: 700; color: #12203a;"
        )
        layout.addWidget(title)

        description = QLabel(
            "Clima G intenta primero obtener la ubicación del dispositivo "
            "mediante GeoClue o gpsd. También podés elegir una ciudad. "
            "La estimación por redes Wi-Fi con BeaconDB es opcional y "
            "requiere tu consentimiento."
        )
        description.setWordWrap(True)
        layout.addWidget(description)

        privacy = QLabel(
            "INFORMACIÓN COMPARTIDA\n"
            "• Identificadores BSSID de redes Wi-Fi cercanas.\n"
            "• La solicitud también puede revelar tu IP y User-Agent "
            "al servidor.\n\n"
            "BeaconDB recibe los identificadores para estimar la "
            "ubicación. La opción considerIp=False evita utilizar "
            "la IP como fuente del cálculo, pero no oculta tu IP "
            "de conexión al servidor."
        )
        privacy.setWordWrap(True)
        privacy.setStyleSheet(
            "background: white; padding: 12px; border-radius: 10px;"
        )
        layout.addWidget(privacy)

        enabled = QCheckBox(
            "Permitir geolocalización Wi-Fi mediante BeaconDB"
        )
        enabled.setChecked(
            preferences.get("external_wifi_enabled") is True
            and preferences.get("external_wifi_consent") is True
            and preferences.get("external_wifi_provider") == "beacondb"
        )
        layout.addWidget(enabled)

        status = QLabel(
            "Estado actual: "
            + (
                "Activado"
                if enabled.isChecked()
                else "Desactivado"
            )
        )
        status.setWordWrap(True)
        layout.addWidget(status)

        def update_status(checked):
            status.setText(
                "Estado actual: "
                + ("Activado" if checked else "Desactivado")
            )

        enabled.toggled.connect(update_status)

        buttons = QDialogButtonBox(
            QDialogButtonBox.StandardButton.Save
            | QDialogButtonBox.StandardButton.Cancel
        )

        revoke_button = buttons.addButton(
            "Revocar consentimiento",
            QDialogButtonBox.ButtonRole.DestructiveRole,
        )

        revoked = {"value": False}

        def revoke_consent():
            try:
                self.settings_store.revoke_external_wifi_consent()
                self.reload_location_manager()
                revoked["value"] = True
                dialog.accept()
            except (OSError, ValueError, TypeError) as exc:
                QMessageBox.warning(
                    dialog,
                    "Privacidad",
                    f"No se pudo revocar el consentimiento: {exc}",
                )

        revoke_button.clicked.connect(revoke_consent)
        buttons.accepted.connect(dialog.accept)
        buttons.rejected.connect(dialog.reject)

        layout.addWidget(buttons)

        if dialog.exec() != QDialog.DialogCode.Accepted:
            return

        if revoked["value"]:
            QMessageBox.information(
                self,
                "Privacidad",
                "Consentimiento revocado. BeaconDB quedó desactivado.",
            )
            return

        try:
            if enabled.isChecked():
                self.settings_store.set_external_wifi_location(
                    enabled=True,
                    provider="beacondb",
                    consent=True,
                )
            else:
                self.settings_store.set_external_wifi_location(
                    enabled=False,
                    provider="beacondb",
                    consent=False,
                )

            self.reload_location_manager()

            QMessageBox.information(
                self,
                "Configuración",
                (
                    "BeaconDB está activado."
                    if enabled.isChecked()
                    else "La geolocalización Wi-Fi está desactivada."
                ),
            )
            if enabled.isChecked():
                self.request_location()

        except (OSError, ValueError, TypeError, PermissionError) as exc:
            QMessageBox.warning(
                self,
                "Configuración",
                f"No se pudieron guardar las preferencias: {exc}",
            )

    # ---------------------------------------------------------
    # PESTAÑA HOY
    # ---------------------------------------------------------

    def build_today_page(self):
        page, layout = self.make_page()
        self.page_widgets["hoy"] = page

        # Pronóstico horario
        hourly_card, hourly_layout = self.create_card(
            "Pronóstico por horas"
        )

        self.hourly_description = QLabel("Temperatura")
        self.hourly_description.setProperty("muted", True)

        hourly_header = QHBoxLayout()
        hourly_header.addWidget(self.hourly_description)
        hourly_header.addStretch()

        self.hourly_mode_buttons = {}
        for key, label in (
            ("temp", "☁️"),
            ("rain", "💧"),
            ("wind", "🌬️"),
        ):
            button = QPushButton(label)
            button.setCheckable(True)
            button.setChecked(key == self.hourly_metric)
            button.setProperty("hourlyMode", True)
            button.setFixedSize(38, 32)
            button.setToolTip({
                "temp": "Temperatura por hora",
                "rain": "Probabilidad de lluvia por hora",
                "wind": "Viento por hora",
            }[key])
            button.clicked.connect(
                lambda checked=False, metric=key:
                self.select_hourly_metric(metric)
            )
            hourly_header.addWidget(button)
            self.hourly_mode_buttons[key] = button

        hourly_layout.addLayout(hourly_header)

        self.hourly_scroll = QScrollArea()
        self.hourly_scroll.setWidgetResizable(True)
        self.hourly_scroll.setHorizontalScrollBarPolicy(
            Qt.ScrollBarPolicy.ScrollBarAsNeeded
        )
        self.hourly_scroll.setVerticalScrollBarPolicy(
            Qt.ScrollBarPolicy.ScrollBarAlwaysOff
        )
        self.hourly_scroll.setFixedHeight(125)

        self.hourly_content = QWidget()
        self.hourly_row = QHBoxLayout(self.hourly_content)
        self.hourly_row.setContentsMargins(2, 2, 2, 8)
        self.hourly_row.setSpacing(9)

        self.hourly_scroll.setWidget(self.hourly_content)
        hourly_layout.addWidget(self.hourly_scroll)

        layout.addWidget(hourly_card)

        # Astronomía
        astronomy_card, astronomy_layout = self.create_card(
            "🌙 Astronomía"
        )

        self.moon_phase_label = QLabel("Fase lunar: --")
        self.moon_illumination_label = QLabel("Iluminación aproximada: --")
        self.moonrise_label = QLabel("Salida de Luna: --")
        self.moonset_label = QLabel("Puesta de Luna: --")
        self.sunrise_label = QLabel("Salida del Sol: --")
        self.sunset_label = QLabel("Puesta del Sol: --")

        for label in (
            self.moon_phase_label,
            self.moon_illumination_label,
            self.moonrise_label,
            self.moonset_label,
            self.sunrise_label,
            self.sunset_label,
        ):
            astronomy_layout.addWidget(label)

        layout.addWidget(astronomy_card)

        # Condiciones actuales
        metrics_card, metrics_layout = self.create_card(
            "Condiciones actuales"
        )

        grid = QGridLayout()
        grid.setSpacing(9)

        self.metric_labels = {}
        metrics = [
            ("feels", "Sensación térmica"),
            ("humidity", "Humedad"),
            ("wind", "Viento"),
            ("direction", "Dirección"),
            ("maxmin", "Máx. / Mín."),
            ("precip", "Precipitación"),
            ("pressure", "Presión"),
            ("uv", "Índice UV"),
            ("clouds", "Nubosidad"),
        ]

        for index, (key, label) in enumerate(metrics):
            self.metric_labels[key] = self.add_metric(
                grid, index, label
            )

        metrics_layout.addLayout(grid)
        layout.addWidget(metrics_card)

        self.alert_card, alert_layout = self.create_card(
            "⚠️ Alertas meteorológicas"
        )
        self.alert_label = QLabel(
            "Esperando datos meteorológicos..."
        )
        self.alert_label.setWordWrap(True)
        alert_layout.addWidget(self.alert_label)
        layout.addWidget(self.alert_card)

        self.hazards_card, hazards_layout = self.create_card(
            "🌎 Alertas de eventos severos y sismos"
        )
        self.hazards_label = QLabel(
            "Consultando GDACS y USGS..."
        )
        self.hazards_label.setWordWrap(True)
        self.hazards_label.setTextFormat(Qt.TextFormat.PlainText)
        hazards_layout.addWidget(self.hazards_label)
        layout.addWidget(self.hazards_card)

        layout.addWidget(
            self.make_action_button(
                "↻ Actualizar clima", self.refresh_weather
            )
        )

    # ---------------------------------------------------------
    # PESTAÑA SEMANA
    # ---------------------------------------------------------

    def build_week_page(self):
        page, layout = self.make_page(compact=True)
        self.page_widgets["semana"] = page

        card, card_layout = self.create_card(
            "📅 Pronóstico de siete días", compact=True
        )

        self.daily_container = QVBoxLayout()
        self.daily_container.setSpacing(8)
        card_layout.addLayout(self.daily_container)

        self.daily_empty = QLabel(
            "Esperando el pronóstico..."
        )
        self.daily_empty.setProperty("muted", True)
        card_layout.addWidget(self.daily_empty)

        layout.addWidget(card)
        layout.addWidget(
            self.make_action_button(
                "↻ Actualizar clima", self.refresh_weather
            )
        )

    # ---------------------------------------------------------
    # PESTAÑA AIRE
    # ---------------------------------------------------------

    def build_air_page(self):
        page, layout = self.make_page(compact=True)
        self.page_widgets["aire"] = page

        self.aqi_banner = QFrame()

        banner_layout = QVBoxLayout(self.aqi_banner)
        banner_layout.setContentsMargins(12, 10, 12, 10)

        title = QLabel("ÍNDICE DE CALIDAD DEL AIRE")
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)

        self.aqi_value = QLabel("--")
        self.aqi_value.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.aqi_value.setProperty("aqiValue", True)

        self.aqi_description = QLabel("Esperando datos...")
        self.aqi_description.setAlignment(Qt.AlignmentFlag.AlignCenter)

        banner_layout.addWidget(title)
        banner_layout.addWidget(self.aqi_value)
        banner_layout.addWidget(self.aqi_description)

        layout.addWidget(self.aqi_banner)

        card, card_layout = self.create_card(
            "Contaminantes", compact=True
        )

        grid = QGridLayout()
        grid.setSpacing(9)

        self.air_labels = {}
        for index, (key, label) in enumerate((
            ("pm25", "PM2.5"),
            ("pm10", "PM10"),
            ("co", "Monóxido de carbono"),
        )):
            self.air_labels[key] = self.add_metric(
                grid, index, label, compact=True
            )

        card_layout.addLayout(grid)
        layout.addWidget(card)

        pollen_card, pollen_layout = self.create_card(
            "Polen y alérgenos", compact=True
        )
        pollen = QLabel(
            "No disponible en los datos actuales del servicio meteorológico."
        )
        pollen.setWordWrap(True)
        pollen.setProperty("muted", True)
        pollen_layout.addWidget(pollen)
        layout.addWidget(pollen_card)

        self.air_updated = QLabel("Esperando datos de calidad del aire.")
        self.air_updated.setProperty("muted", True)
        layout.addWidget(self.air_updated)

        layout.addWidget(
            self.make_action_button(
                "↻ Actualizar calidad del aire", self.refresh_weather
            )
        )

    # ---------------------------------------------------------
    # PESTAÑA MAPA
    # ---------------------------------------------------------

    def build_map_page(self):
        page, layout = self.make_page(compact=True)
        self.page_widgets["mapa"] = page

        self.map_widget = WeatherMapView(
            self.latitude,
            self.longitude,
            self.theme_mode,
            page,
        )
        layout.addWidget(self.map_widget)
        layout.addWidget(
            self.make_action_button("↻ Recargar mapa", self.map_widget.retry)
        )

    # ---------------------------------------------------------
    # PESTAÑA RESUMEN
    # ---------------------------------------------------------

    def build_summary_page(self):
        page, layout = self.make_page(compact=True)
        self.page_widgets["resumen"] = page

        card, card_layout = self.create_card(
            "Resumen del tiempo", compact=True
        )

        self.summary_text = QLabel(
            "El resumen aparecerá cuando Clima G termine de cargar "
            "el pronóstico."
        )
        self.summary_text.setWordWrap(True)
        self.summary_text.setTextInteractionFlags(
            Qt.TextInteractionFlag.TextSelectableByMouse
        )

        self.summary_updated = QLabel(
            "Esperando datos meteorológicos..."
        )
        self.summary_updated.setProperty("muted", True)

        card_layout.addWidget(self.summary_text)
        card_layout.addWidget(self.summary_updated)

        layout.addWidget(card)

        actions = QHBoxLayout()
        actions.addWidget(
            self.make_action_button("🔊 Escuchar", self.speak_summary)
        )
        actions.addWidget(
            self.make_action_button("↻ Actualizar clima", self.refresh_weather)
        )
        layout.addLayout(actions)

    # ---------------------------------------------------------
    # FORMATO Y UTILIDADES
    # ---------------------------------------------------------

    @staticmethod
    def format_value(value, suffix=""):
        if value is None:
            return "--"

        try:
            return f"{round(float(value))}{suffix}"
        except (ValueError, TypeError):
            return "--"

    def temperature_value(self, value):
        if value is None:
            return None

        try:
            temperature = float(value)
            if not math.isfinite(temperature):
                return None
            if self.temperature_unit == "F":
                temperature = temperature * 9 / 5 + 32
            return self.js_round(temperature)
        except (ValueError, TypeError, OverflowError):
            return None

    def format_temperature(self, value, include_unit=True):
        converted = self.temperature_value(value)
        if converted is None:
            return "--"

        suffix = f" °{self.temperature_unit}" if include_unit else "°"
        return f"{converted}{suffix}"

    @staticmethod
    def format_time(value):
        if not value:
            return "--:--"

        try:
            return str(value)[11:16]
        except (TypeError, IndexError):
            return "--:--"

    @staticmethod
    def compass_direction(degrees):
        if degrees is None:
            return "--"

        directions = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"]

        try:
            return directions[round(float(degrees) / 45) % 8]
        except (ValueError, TypeError):
            return "--"

    @staticmethod
    def moon_phase_name(value):
        if value is None:
            return "--"

        try:
            phase = float(value) % 1
            phases = [
                (0.0625, "🌑 Luna nueva"),
                (0.1875, "🌒 Luna creciente"),
                (0.3125, "🌓 Cuarto creciente"),
                (0.4375, "🌔 Gibosa creciente"),
                (0.5625, "🌕 Luna llena"),
                (0.6875, "🌖 Gibosa menguante"),
                (0.8125, "🌗 Cuarto menguante"),
                (0.9375, "🌘 Luna menguante"),
                (1.0001, "🌑 Luna nueva"),
            ]

            for limit, name in phases:
                if phase < limit:
                    return name
        except (ValueError, TypeError):
            pass

        return "--"

    @staticmethod
    def get_daily_value(daily, key, index):
        values = daily.get(key, [])
        return values[index] if 0 <= index < len(values) else None

    @staticmethod
    def weekday_name(date_value):
        try:
            date = datetime.strptime(date_value, "%Y-%m-%d")
            names = [
                "Lunes", "Martes", "Miércoles", "Jueves",
                "Viernes", "Sábado", "Domingo"
            ]
            return names[date.weekday()]
        except (ValueError, TypeError):
            return str(date_value)

    @staticmethod
    def air_quality_description(value):
        if value is None:
            return "Calidad del aire no disponible"

        try:
            value = float(value)
        except (ValueError, TypeError):
            return "Calidad del aire no disponible"

        if value <= 20:
            return "Muy buena"
        if value <= 40:
            return "Buena"
        if value <= 60:
            return "Moderada"
        if value <= 80:
            return "Mala"
        if value <= 100:
            return "Muy mala"
        return "Extremadamente mala"

    # ---------------------------------------------------------
    # ACTUALIZACIÓN METEOROLÓGICA
    # ---------------------------------------------------------

    def refresh_weather(self):
        if self.worker is not None and self.worker.isRunning():
            return

        self.status_label.setText("Consultando Open-Meteo...")
        self.refresh_hazards()

        self.weather_request_id += 1
        request_id = self.weather_request_id
        self.worker = WeatherWorker(
            self.latitude, self.longitude, request_id
        )
        self.worker.data_ready.connect(self.update_weather)
        self.worker.error.connect(self.show_error)
        self.worker.finished.connect(self.worker_finished)
        self.worker.start()

    def refresh_hazards(self):
        if (
            self.hazards_worker is not None
            and self.hazards_worker.isRunning()
        ):
            self.pending_hazards_refresh = True
            return

        self.hazards_request_id += 1
        request_id = self.hazards_request_id
        self.hazards_data = {}
        self.hazards_label.setText("Consultando GDACS y USGS...")
        self.hazards_worker = HazardsWorker(
            self.latitude,
            self.longitude,
            request_id,
        )
        self.hazards_worker.data_ready.connect(self.update_hazards)
        self.hazards_worker.error.connect(self.hazards_error)
        self.hazards_worker.finished.connect(self.hazards_finished)
        self.hazards_worker.start()

    def update_hazards(self, request_id, results, errors):
        if request_id != self.hazards_request_id:
            return

        messages = []
        for feature in results.get("gdacs", []):
            properties = feature.get("properties") or {}
            name = (
                properties.get("eventtype")
                or properties.get("name")
                or properties.get("description")
                or "Evento meteorológico"
            )
            level = properties.get("alertlevel")
            suffix = f" · nivel {level}" if level else ""
            messages.append(f"⚠️ GDACS: {name}{suffix}")

        earthquakes = results.get("usgs", [])
        earthquakes = sorted(
            earthquakes,
            key=lambda feature: (
                self._earthquake_magnitude(feature)
                if self._earthquake_magnitude(feature) is not None
                else float("-inf")
            ),
            reverse=True,
        )
        for feature in earthquakes[:5]:
            properties = feature.get("properties") or {}
            magnitude = self._earthquake_magnitude(feature)
            place = properties.get("place") or "Ubicación no informada"
            magnitude_text = f"M{magnitude:.1f}" if magnitude is not None else "Sismo"
            messages.append(f"🌋 USGS: {magnitude_text} · {place}")

        if errors:
            messages.extend(
                f"No se pudo consultar {name.upper()}: {message}"
                for name, message in errors.items()
            )
        elif not messages:
            messages.append("No se detectan eventos cercanos.")

        self.hazards_label.setText("\n".join(messages))
        self.hazards_data = results
        self.pages.updateGeometry()
        self.send_rgb_state()

    @staticmethod
    def _earthquake_magnitude(feature):
        properties = feature.get("properties") or {}
        try:
            magnitude = float(properties.get("mag"))
            return magnitude if math.isfinite(magnitude) else None
        except (TypeError, ValueError):
            return None

    def hazards_error(self, request_id, message):
        if request_id == self.hazards_request_id:
            self.hazards_label.setText(message)

    def hazards_finished(self):
        if self.sender() is self.hazards_worker:
            self.hazards_worker = None
            if self.pending_hazards_refresh and not self.closing:
                self.pending_hazards_refresh = False
                self.refresh_hazards()

    def worker_finished(self):
        if self.sender() is not self.worker:
            return

        self.worker = None

        if self.pending_weather_refresh:
            self.pending_weather_refresh = False
            self.refresh_weather()

    def show_error(self, request_id, message):
        if request_id != self.weather_request_id:
            return

        self.status_label.setText(
            f"No se pudieron actualizar los datos: {message}"
        )

    def update_weather(self, request_id, result):
        if request_id != self.weather_request_id:
            return

        self.weather_data = result

        weather = result["weather"]
        current = weather["current"]
        hourly = weather["hourly"]
        daily = weather["daily"]

        temperature = current.get("temperature_2m")
        weather_code = current.get("weather_code")

        # Misma normalización que Clima G Web.
        cloud_cover = current.get("cloud_cover") or 0
        if weather_code is not None:
            try:
                if weather_code <= 1 and cloud_cover > 70:
                    weather_code = 3
                elif weather_code == 0 and cloud_cover > 30:
                    weather_code = 2
            except (TypeError, ValueError):
                pass

        description, emoji = describe_weather(weather_code)

        current_time = current.get("time", "")
        today = current_time[:10]
        daily_times = daily.get("time", [])

        today_index = (
            daily_times.index(today)
            if today in daily_times
            else 0
        )

        # Cabecera
        self.header.update_weather(
            self.format_temperature(temperature),
            description,
            emoji,
            self.location_name,
        )

        # Baco
        uv_values = daily.get("uv_index_max", [])
        uv_index = (
            uv_values[today_index]
            if today_index < len(uv_values)
            else None
        )

        if temperature is not None and weather_code is not None:
            decree = generar_decreto(
                temperature,
                weather_code,
                uv_index if uv_index is not None else 0,
                self.baco_personality,
            )
            self.header.update_baco(decree)

        self.header.update_atmosphere(
            f"{emoji} {description}",
            f"Condiciones actuales en {self.location_name}",
        )

        # Datos de ayer
        yesterday_index = today_index - 1
        if yesterday_index >= 0:
            yesterday_max = self.get_daily_value(
                daily, "temperature_2m_max", yesterday_index
            )
            yesterday_min = self.get_daily_value(
                daily, "temperature_2m_min", yesterday_index
            )
            if yesterday_max is not None and yesterday_min is not None:
                self.header.update_yesterday(
                    f"Ayer: Máx. {self.format_temperature(yesterday_max)} "
                    f"· Mín. {self.format_temperature(yesterday_min)}"
                )

        # Métricas de hoy
        self.metric_labels["feels"].setText(
            self.format_temperature(
                current.get("apparent_temperature")
            )
        )
        self.metric_labels["humidity"].setText(
            self.format_value(
                current.get("relative_humidity_2m"), "%"
            )
        )
        self.metric_labels["wind"].setText(
            self.format_value(current.get("wind_speed_10m"), " km/h")
        )
        self.metric_labels["direction"].setText(
            self.compass_direction(
                current.get("wind_direction_10m")
            )
        )

        maximum = self.get_daily_value(
            daily, "temperature_2m_max", today_index
        )
        minimum = self.get_daily_value(
            daily, "temperature_2m_min", today_index
        )

        self.metric_labels["maxmin"].setText(
            f"{self.format_temperature(maximum)} / "
            f"{self.format_temperature(minimum)}"
        )

        precipitation = self.get_daily_value(
            daily, "precipitation_sum", today_index
        )
        self.metric_labels["precip"].setText(
            self.format_value(precipitation, " mm")
        )

        self.metric_labels["pressure"].setText(
            self.format_value(
                current.get("surface_pressure"), " hPa"
            )
        )
        self.metric_labels["uv"].setText(
            self.format_value(uv_index)
        )
        self.metric_labels["clouds"].setText(
            self.format_value(current.get("cloud_cover"), "%")
        )

        self.update_alerts(
            weather_code,
            temperature,
            uv_index,
            precipitation,
            hourly,
            current_time,
        )

        self.update_astronomy(daily, today_index)
        self.update_hourly(hourly, current_time)
        self.update_daily(daily, today_index, hourly)
        self.update_air_quality(result.get("air_quality"))
        self.update_summary(
            current, daily, today_index, description,
            temperature, precipitation, uv_index
        )

        self.status_label.setText(
            f"Actualizado: {self.format_time(current_time)}"
            f" · {self.location_name}"
        )
        self.pages.updateGeometry()
        self.send_rgb_state()

    # ---------------------------------------------------------
    # ASTRONOMÍA
    # ---------------------------------------------------------

    def update_astronomy(self, daily, index):
        phase = self.get_daily_value(daily, "moon_phase", index)

        self.moon_phase_label.setText(
            "Fase lunar: " + self.moon_phase_name(phase)
        )

        if phase is not None:
            try:
                illumination = (
                    1 - math.cos(2 * math.pi * float(phase))
                ) / 2 * 100
                self.moon_illumination_label.setText(
                    f"Iluminación aproximada: {round(illumination)}%"
                )
            except (ValueError, TypeError):
                self.moon_illumination_label.setText(
                    "Iluminación aproximada: --"
                )

        self.moonrise_label.setText(
            "Salida de Luna: " + self.format_time(
                self.get_daily_value(daily, "moonrise", index)
            )
        )
        self.moonset_label.setText(
            "Puesta de Luna: " + self.format_time(
                self.get_daily_value(daily, "moonset", index)
            )
        )
        self.sunrise_label.setText(
            "Salida del Sol: " + self.format_time(
                self.get_daily_value(daily, "sunrise", index)
            )
        )
        self.sunset_label.setText(
            "Puesta del Sol: " + self.format_time(
                self.get_daily_value(daily, "sunset", index)
            )
        )

    # ---------------------------------------------------------
    # PRONÓSTICO HORARIO
    # ---------------------------------------------------------

    def update_hourly(self, hourly, current_time):
        while self.hourly_row.count():
            item = self.hourly_row.takeAt(0)
            widget = item.widget()
            if widget:
                widget.deleteLater()

        times = hourly.get("time", [])
        temperatures = hourly.get("temperature_2m", [])
        codes = hourly.get("weather_code", [])
        rain = hourly.get("precipitation_probability", [])
        winds = hourly.get("wind_speed_10m", [])
        descriptions = {
            "temp": "Temperatura (°C)",
            "rain": "Prob. de lluvia (%)",
            "wind": "Viento (km/h)",
        }
        self.hourly_description.setText(
            (
                f"Temperatura (°{self.temperature_unit})"
                if self.hourly_metric == "temp"
                else descriptions[self.hourly_metric]
            )
        )

        start = 0
        for index, value in enumerate(times):
            if value >= current_time:
                start = index
                break

        count = 0

        for index in range(start, min(start + 12, len(times))):
            _, icon = describe_weather(
                codes[index] if index < len(codes) else None
            )

            values = {
                "temp": self.format_temperature(
                    temperatures[index]
                    if index < len(temperatures) else None,
                    include_unit=False,
                ),
                "rain": self.format_value(
                    rain[index] if index < len(rain) else None,
                    "%",
                ),
                "wind": self.format_value(
                    winds[index] if index < len(winds) else None,
                    " km/h",
                ),
            }

            tile = QFrame()
            tile.setObjectName("hourlyTile")
            tile.setFixedWidth(86)

            box = QVBoxLayout(tile)
            box.setContentsMargins(5, 8, 5, 8)
            box.setSpacing(4)

            hour = QLabel(self.format_time(times[index]))
            icon_label = QLabel(icon)
            value_label = QLabel(values[self.hourly_metric])

            for label in (hour, icon_label, value_label):
                label.setAlignment(Qt.AlignmentFlag.AlignCenter)
                box.addWidget(label)

            value_label.setProperty("hourlyTemperature", True)
            self.hourly_row.addWidget(tile)
            count += 1

        self.hourly_row.addStretch()

        if count == 0:
            self.hourly_description.setText(
                "No hay datos horarios disponibles."
            )

    # ---------------------------------------------------------
    # PRONÓSTICO DIARIO
    # ---------------------------------------------------------

    def update_daily(self, daily, today_index, hourly):
        while self.daily_container.count():
            item = self.daily_container.takeAt(0)
            widget = item.widget()
            if widget:
                widget.deleteLater()

        self.daily_empty.setVisible(False)

        times = daily.get("time", [])
        maximums = daily.get("temperature_2m_max", [])
        minimums = daily.get("temperature_2m_min", [])
        rain = daily.get("precipitation_sum", [])
        codes = daily.get("weather_code", [])
        hourly_times = hourly.get("time", [])
        hourly_temperatures = hourly.get("temperature_2m", [])
        hourly_codes = hourly.get("weather_code", [])

        for index in range(
            today_index, min(today_index + 7, len(times))
        ):
            code = codes[index] if index < len(codes) else None
            _, icon = describe_weather(code)

            maximum = self.format_temperature(
                maximums[index] if index < len(maximums) else None,
            )
            minimum = self.format_temperature(
                minimums[index] if index < len(minimums) else None,
            )
            rainfall = self.format_value(
                rain[index] if index < len(rain) else None,
                " mm",
            )

            day_card = QWidget()
            day_layout = QVBoxLayout(day_card)
            day_layout.setContentsMargins(0, 0, 0, 0)
            day_layout.setSpacing(2)

            row = QFrame()
            row.setObjectName("dailyRow")
            row_layout = QHBoxLayout(row)
            row_layout.setContentsMargins(8, 5, 8, 5)

            day = QLabel(self.weekday_name(times[index]))
            weather_icon = QLabel(icon)
            temperatures = QLabel(
                f"Máx. {maximum}   Mín. {minimum}"
            )
            precipitation = QLabel(f"💧 {rainfall}")

            day.setMinimumWidth(85)
            temperatures.setProperty("metricValue", True)

            row_layout.addWidget(day)
            row_layout.addWidget(weather_icon)
            row_layout.addWidget(temperatures, 1)
            row_layout.addWidget(precipitation)

            toggle = QPushButton("⌄")
            toggle.setFixedSize(30, 30)
            toggle.setToolTip("Ver pronóstico por hora")
            row_layout.addWidget(toggle)
            day_layout.addWidget(row)

            hourly_scroll = QScrollArea()
            hourly_scroll.setWidgetResizable(True)
            hourly_scroll.setHorizontalScrollBarPolicy(
                Qt.ScrollBarPolicy.ScrollBarAsNeeded
            )
            hourly_scroll.setVerticalScrollBarPolicy(
                Qt.ScrollBarPolicy.ScrollBarAlwaysOff
            )
            hourly_scroll.setFixedHeight(92)
            hourly_content = QWidget()
            hourly_row = QHBoxLayout(hourly_content)
            hourly_row.setContentsMargins(5, 4, 5, 4)
            hourly_row.setSpacing(12)

            date = str(times[index])
            for hour_index, hour_value in enumerate(hourly_times):
                if not str(hour_value).startswith(date):
                    continue

                _, hour_icon = describe_weather(
                    hourly_codes[hour_index]
                    if hour_index < len(hourly_codes) else None
                )
                hour_temperature = self.format_temperature(
                    hourly_temperatures[hour_index]
                    if hour_index < len(hourly_temperatures) else None,
                    include_unit=False,
                )
                tile = QVBoxLayout()
                for text in (
                    self.format_time(hour_value),
                    hour_icon,
                    hour_temperature,
                ):
                    label = QLabel(text)
                    label.setAlignment(Qt.AlignmentFlag.AlignCenter)
                    tile.addWidget(label)
                hourly_row.addLayout(tile)

            hourly_scroll.setWidget(hourly_content)
            hourly_scroll.hide()
            day_layout.addWidget(hourly_scroll)
            toggle.clicked.connect(
                lambda checked=False, panel=hourly_scroll, button=toggle:
                self.toggle_daily_hours(panel, button)
            )
            self.daily_container.addWidget(day_card)

    @staticmethod
    def toggle_daily_hours(panel, button):
        visible = not panel.isVisible()
        panel.setVisible(visible)
        button.setText("⌃" if visible else "⌄")

    # ---------------------------------------------------------
    # CALIDAD DEL AIRE
    # ---------------------------------------------------------

    def update_air_quality(self, air):
        if not air or not isinstance(air.get("current"), dict):
            self.aqi_value.setText("--")
            self.aqi_description.setText(
                "Calidad del aire no disponible"
            )
            self.aqi_banner.setProperty("aqiLevel", "unknown")
            self.aqi_banner.style().unpolish(self.aqi_banner)
            self.aqi_banner.style().polish(self.aqi_banner)
            self.air_labels["pm25"].setText("--")
            self.air_labels["pm10"].setText("--")
            self.air_labels["co"].setText("--")
            self.air_updated.setText(
                "No se recibieron datos de calidad del aire."
            )
            return

        values = air["current"]
        aqi = values.get("european_aqi")

        self.aqi_value.setText(self.format_value(aqi))
        self.aqi_description.setText(
            self.air_quality_description(aqi)
        )

        if aqi is None:
            self.aqi_banner.setProperty("aqiLevel", "unknown")
            self.aqi_banner.style().unpolish(self.aqi_banner)
            self.aqi_banner.style().polish(self.aqi_banner)
        else:
            try:
                value = float(aqi)
                if value <= 20:
                    level = "good"
                elif value <= 40:
                    level = "fair"
                elif value <= 60:
                    level = "moderate"
                elif value <= 80:
                    level = "poor"
                else:
                    level = "veryPoor"

                self.aqi_banner.setProperty("aqiLevel", level)
                self.aqi_banner.style().unpolish(self.aqi_banner)
                self.aqi_banner.style().polish(self.aqi_banner)
            except (ValueError, TypeError):
                pass

        self.air_labels["pm25"].setText(
            self.format_value(values.get("pm2_5"), " µg/m³")
        )
        self.air_labels["pm10"].setText(
            self.format_value(values.get("pm10"), " µg/m³")
        )
        self.air_labels["co"].setText(
            self.format_value(
                values.get("carbon_monoxide"), " µg/m³"
            )
        )

        self.air_updated.setText(
            "Datos de calidad del aire recibidos correctamente."
        )

    # ---------------------------------------------------------
    # ALERTAS Y RESUMEN
    # ---------------------------------------------------------

    def update_alerts(
        self, code, temperature, uv, precipitation, hourly, current_time
    ):
        warnings = []

        if code in {95, 96, 99}:
            warnings.append("Tormenta: prestá atención a las condiciones.")
        elif code in {65, 82}:
            warnings.append("Se registran condiciones de lluvia intensa.")
        elif code in {61, 63, 80, 81}:
            warnings.append("Hay precipitaciones previstas o actuales.")

        if uv is not None:
            try:
                if float(uv) >= 8:
                    warnings.append("Índice UV muy alto.")
                elif float(uv) >= 6:
                    warnings.append("Índice UV alto.")
            except (ValueError, TypeError):
                pass

        if temperature is not None:
            try:
                if float(temperature) >= 35:
                    warnings.append(
                        f"Temperatura elevada ({self.format_temperature(35)} o más)."
                    )
                elif float(temperature) <= 0:
                    warnings.append(
                        "Temperatura cercana o inferior a "
                        f"{self.format_temperature(0)}."
                    )
            except (ValueError, TypeError):
                pass

        warnings.extend(adverse_forecast_alerts(hourly, current_time))
        warnings = list(dict.fromkeys(warnings))
        self.alert_label.setText(
            "\n".join("• " + item for item in warnings)
            if warnings else
            "🟢 No se detectan condiciones destacadas en los datos actuales."
        )

    @staticmethod
    def js_round(value):
        """Replica Math.round de JavaScript para valores numéricos."""
        if value is None:
            return None

        try:
            number = float(value)
            if not math.isfinite(number):
                return None
            return math.floor(number + 0.5)
        except (ValueError, TypeError, OverflowError):
            return None

    def update_summary(
        self, current, daily, index, description,
        temperature, precipitation, uv
    ):
        current_time = current.get("time") or ""

        if current_time:
            date_value = str(current_time)[:10]
        else:
            date_value = datetime.now(timezone.utc).date().isoformat()

        daily_times = daily.get("time", [])

        try:
            summary_index = daily_times.index(date_value)
        except (ValueError, AttributeError):
            summary_index = 0

        place = str(self.location_name or "tu ubicación").strip()
        weather_description = str(
            description or "Condiciones variables"
        ).lower()

        current_temperature = self.temperature_value(
            current.get("temperature_2m")
        )
        feels_like = self.temperature_value(
            current.get("apparent_temperature")
        )
        humidity = self.js_round(
            current.get("relative_humidity_2m")
        )
        wind = self.js_round(
            current.get("wind_speed_10m")
        )

        maximum = self.temperature_value(
            self.get_daily_value(
                daily, "temperature_2m_max", summary_index
            )
        )
        minimum = self.temperature_value(
            self.get_daily_value(
                daily, "temperature_2m_min", summary_index
            )
        )

        rain_value = self.get_daily_value(
            daily, "precipitation_sum", summary_index
        )

        try:
            rain_number = float(rain_value)
            rainfall = (
                max(0.0, rain_number)
                if math.isfinite(rain_number)
                else None
            )
        except (ValueError, TypeError, OverflowError):
            rainfall = None

        phrases = [
            f"En {place}, el tiempo está {weather_description}."
        ]

        if current_temperature is not None:
            phrases.append(
                f"Ahora hay {current_temperature} °{self.temperature_unit}."
            )

        if feels_like is not None:
            phrases.append(
                "La sensación térmica es de "
                f"{feels_like} °{self.temperature_unit}."
            )

        if humidity is not None:
            phrases.append(
                f"La humedad es del {humidity} por ciento."
            )

        if wind is not None:
            phrases.append(
                f"El viento alcanza los {wind} kilómetros por hora."
            )

        if maximum is not None and minimum is not None:
            phrases.append(
                f"Para hoy, se espera una máxima de {maximum} "
                f"y una mínima de {minimum} °{self.temperature_unit}."
            )
        elif maximum is not None:
            phrases.append(
                "La máxima prevista para hoy es de "
                f"{maximum} °{self.temperature_unit}."
            )
        elif minimum is not None:
            phrases.append(
                "La mínima prevista para hoy es de "
                f"{minimum} °{self.temperature_unit}."
            )

        if rainfall is not None:
            if rainfall < 0.1:
                phrases.append(
                    "No se esperan precipitaciones importantes durante el día."
                )
            else:
                rain_text = f"{rainfall:.1f}".replace(".", ",")
                phrases.append(
                    f"Se esperan alrededor de {rain_text} "
                    "milímetros de precipitación."
                )

        self.summary_text.setText(" ".join(phrases))

        self.summary_updated.setText(
            "Resumen actualizado a las "
            f"{datetime.now().astimezone().strftime('%H:%M')}."
        )

    def closeEvent(self, event):
        self.closing = True
        for worker in (
            self.worker,
            self.location_worker,
            self.hazards_worker,
            self.rgb_worker,
        ):
            if worker is not None and worker.isRunning():
                worker.wait()
        event.accept()

