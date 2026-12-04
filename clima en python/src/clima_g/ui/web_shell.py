"""Ventana de escritorio que presenta la interfaz web oficial de Clima G."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urlsplit

from PyQt6.QtCore import QUrl
from PyQt6.QtGui import QDesktopServices
from PyQt6.QtWebEngineCore import (
    QWebEnginePage,
    QWebEnginePermission,
    QWebEngineProfile,
)
from PyQt6.QtWebEngineWidgets import QWebEngineView
from PyQt6.QtWidgets import (
    QMainWindow,
    QMessageBox,
    QVBoxLayout,
    QWidget,
)

from clima_g.config import APP_NAME, APP_VERSION
from clima_g.storage.settings import SettingsStore, cache_directory


_WEB_FILES = {"index.html", "mapa.js", "sw.js", "manifest.json", "favicon.svg"}


def _web_root():
    source_docs = Path(__file__).resolve().parents[4] / "docs"
    packaged_web = Path(__file__).resolve().parents[1] / "assets" / "web"

    for candidate in (source_docs, packaged_web):
        if all((candidate / filename).is_file() for filename in _WEB_FILES):
            return candidate

    raise FileNotFoundError(
        "No se encontró la interfaz web de Clima G ni sus recursos."
    )


class _StaticWebHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        relative = unquote(urlsplit(path).path).lstrip("/")
        if not relative:
            relative = "index.html"
        if relative not in _WEB_FILES:
            relative = "__not_found__"
        return str(Path(self.directory) / relative)

    def log_message(self, _format, *_args):
        pass


class WebShellWindow(QMainWindow):
    """Carga los mismos HTML, estilos y scripts servidos por Clima G Web."""

    def __init__(self):
        super().__init__()

        self.setWindowTitle(f"{APP_NAME} {APP_VERSION}")
        self.resize(960, 1000)
        self.setMinimumSize(520, 700)

        root = _web_root()
        handler = partial(_StaticWebHandler, directory=str(root))
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.server.daemon_threads = True
        self.server_thread = Thread(
            target=self.server.serve_forever,
            name="clima-g-web",
            daemon=True,
        )
        self.server_thread.start()

        container = QWidget(self)
        layout = QVBoxLayout(container)
        layout.setContentsMargins(0, 0, 0, 0)
        self.web_view = QWebEngineView(container)
        layout.addWidget(self.web_view)
        self.setCentralWidget(container)

        profile_path = SettingsStore().directory / "web-profile"
        profile_path.mkdir(parents=True, exist_ok=True)
        cache_path = cache_directory() / "web-profile"
        cache_path.mkdir(parents=True, exist_ok=True)
        self.profile = QWebEngineProfile("clima-g-desktop", container)
        self.profile.setPersistentStoragePath(str(profile_path))
        self.profile.setCachePath(str(cache_path))
        self.profile.setPersistentCookiesPolicy(
            QWebEngineProfile.PersistentCookiesPolicy.ForcePersistentCookies
        )
        self.profile.setHttpCacheType(
            QWebEngineProfile.HttpCacheType.DiskHttpCache
        )
        self.profile.setHttpUserAgent(
            f"ClimaG/{APP_VERSION} (desktop; "
            "https://github.com/ciberspar/mi-clima)"
        )

        self.web_page = QWebEnginePage(self.profile, self.web_view)
        self.web_view.setPage(self.web_page)
        self.web_page.permissionRequested.connect(
            self.handle_permission_request
        )
        self.web_page.newWindowRequested.connect(
            self.open_requested_window
        )

        port = self.server.server_address[1]
        self.web_view.setUrl(QUrl(f"http://localhost:{port}/index.html"))
        self.web_view.loadFinished.connect(self.page_loaded)

    def handle_permission_request(self, permission):
        if not permission.isValid():
            return

        descriptions = {
            QWebEnginePermission.PermissionType.Geolocation: (
                "Clima G quiere acceder a la ubicación de este dispositivo."
            ),
            QWebEnginePermission.PermissionType.Notifications: (
                "Clima G quiere mostrar notificaciones en este dispositivo."
            ),
        }
        description = descriptions.get(permission.permissionType())
        if description is None:
            permission.deny()
            return

        origin = permission.origin().host()
        answer = QMessageBox.question(
            self,
            "Permiso de Clima G",
            f"{description}\n\nOrigen: {origin}\n\n¿Permitir?",
            QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No,
            QMessageBox.StandardButton.No,
        )
        if answer == QMessageBox.StandardButton.Yes:
            permission.grant()
        else:
            permission.deny()

    def open_requested_window(self, request):
        if not QDesktopServices.openUrl(request.requestedUrl()):
            QMessageBox.warning(
                self,
                "Enlace",
                "No se pudo abrir el enlace en el navegador.",
            )

    def page_loaded(self, succeeded):
        if not succeeded:
            QMessageBox.warning(
                self,
                "Clima G",
                "No se pudo cargar la interfaz web local de Clima G.",
            )

    def closeEvent(self, event):
        self.server.shutdown()
        self.server.server_close()
        self.server_thread.join(timeout=2)
        super().closeEvent(event)
