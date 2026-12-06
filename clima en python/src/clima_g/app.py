"""Punto de entrada de Clima G Desktop."""

import sys
from pathlib import Path

from PyQt6.QtGui import QIcon
from PyQt6.QtWidgets import QApplication

from clima_g.config import APP_ID, APP_NAME, APP_VERSION
from clima_g.ui.main_window import MainWindow


def main():
    app = QApplication(sys.argv)

    app.setDesktopFileName(APP_ID)
    app.setApplicationName(APP_NAME)
    app.setApplicationVersion(APP_VERSION)
    app.setOrganizationName("Clima G")
    icon_path = Path(__file__).resolve().parent / "assets" / "favicon.svg"
    app.setWindowIcon(QIcon(str(icon_path)))

    window = MainWindow()

    window.show()
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
