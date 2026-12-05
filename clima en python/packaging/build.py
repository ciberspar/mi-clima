#!/usr/bin/env python3
"""Build Clima G with the native packager for the current operating system."""

import argparse
import os
import platform
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
from pathlib import Path


PROJECT = Path(__file__).resolve().parents[1]
PACKAGE_DIR = PROJECT / "dist" / "packages"
BUILD_DIR = PROJECT / "build" / "desktop"
sys.path.insert(0, str(PROJECT / "src"))

from clima_g.config import APP_NAME, APP_VERSION  # noqa: E402


def native_platform():
    if sys.platform == "win32":
        return "windows"
    if sys.platform == "darwin":
        return "macos"
    if sys.platform.startswith("linux"):
        return "linux"
    raise RuntimeError(f"Sistema operativo no compatible: {sys.platform}")


def require_tool(name):
    executable = shutil.which(name)
    if executable is None:
        raise RuntimeError(
            f"No se encontró '{name}'. Consultá packaging/README.md "
            "para instalar las herramientas de empaquetado."
        )
    return executable


def appimagetool_path():
    executable = os.environ.get("APPIMAGETOOL") or shutil.which(
        "appimagetool"
    )
    if not executable or not Path(executable).is_file():
        raise RuntimeError(
            "Falta appimagetool. Definí APPIMAGETOOL o agregalo al PATH."
        )
    return executable


def inno_setup_compiler():
    configured = os.environ.get("INNO_SETUP_COMPILER")
    candidates = [
        configured,
        shutil.which("ISCC"),
        shutil.which("ISCC.exe"),
    ]
    program_files_x86 = os.environ.get("ProgramFiles(x86)")
    if program_files_x86:
        candidates.append(
            str(Path(program_files_x86) / "Inno Setup 6" / "ISCC.exe")
        )

    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return candidate

    raise RuntimeError(
        "No se encontró ISCC.exe. Instalá Inno Setup 6 para generar "
        "el instalador setup.exe."
    )


def copy_tree(source, destination):
    shutil.copytree(source, destination, symlinks=True, dirs_exist_ok=True)


def prepare_output(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        if not path.is_file():
            raise RuntimeError(f"El artefacto existente no es un archivo: {path}")
        path.unlink()


def run(command, **kwargs):
    subprocess.run(command, cwd=PROJECT, check=True, **kwargs)


def create_disk_image(command):
    attempts = 3
    for attempt in range(1, attempts + 1):
        result = subprocess.run(
            command,
            cwd=PROJECT,
            capture_output=True,
            text=True,
        )
        if result.returncode == 0:
            if result.stdout:
                sys.stdout.write(result.stdout)
            if result.stderr:
                sys.stderr.write(result.stderr)
            return

        if (
            "resource busy" in (result.stderr or "").casefold()
            and attempt < attempts
        ):
            print(
                f"hdiutil encontró un recurso ocupado; "
                f"reintentando ({attempt}/{attempts - 1})...",
                file=sys.stderr,
            )
            time.sleep(attempt)
            continue

        if result.stdout:
            sys.stdout.write(result.stdout)
        if result.stderr:
            sys.stderr.write(result.stderr)
        raise subprocess.CalledProcessError(
            result.returncode,
            command,
            output=result.stdout,
            stderr=result.stderr,
        )


def build_frozen_app(target):
    build_dir = BUILD_DIR / target
    dist_dir = build_dir / "frozen"
    command = [
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--windowed",
        "--name",
        "clima-g",
        "--paths",
        str(PROJECT / "src"),
        "--collect-data",
        "clima_g",
        "--distpath",
        str(dist_dir),
        "--workpath",
        str(build_dir / "work"),
        "--specpath",
        str(build_dir / "spec"),
    ]

    if target == "windows":
        command.append("--onefile")
    else:
        command.append("--onedir")

    if target == "macos":
        command.extend(
            ("--osx-bundle-identifier", "com.climag.desktop")
        )

    command.append(str(PROJECT / "src" / "clima_g" / "app.py"))
    run(command)

    if target == "windows":
        result = dist_dir / "clima-g.exe"
    elif target == "macos":
        result = dist_dir / "clima-g.app"
    else:
        result = dist_dir / "clima-g"

    if not result.exists():
        raise FileNotFoundError(f"PyInstaller no generó el artefacto: {result}")
    return result


def linux_desktop_files(root):
    desktop_dir = root / "usr" / "share" / "applications"
    icon_dir = root / "usr" / "share" / "icons" / "hicolor" / "scalable" / "apps"
    launcher = root / "usr" / "bin" / "clima-g"
    desktop_dir.mkdir(parents=True, exist_ok=True)
    icon_dir.mkdir(parents=True, exist_ok=True)
    launcher.parent.mkdir(parents=True, exist_ok=True)

    launcher.write_text(
        "#!/bin/sh\nexec /opt/clima-g/clima-g \"$@\"\n",
        encoding="utf-8",
    )
    launcher.chmod(0o755)
    shutil.copy2(
        PROJECT
        / "packaging"
        / "linux"
        / "com.climag.desktop.desktop",
        desktop_dir / "com.climag.desktop.desktop",
    )
    shutil.copy2(
        PROJECT / "src" / "clima_g" / "assets" / "favicon.svg",
        icon_dir / "clima-g.svg",
    )


def package_deb(application, artifact_name):
    dpkg_deb = require_tool("dpkg-deb")
    output = PACKAGE_DIR / artifact_name
    prepare_output(output)
    with tempfile.TemporaryDirectory(
        prefix="clima-g-deb-", dir=BUILD_DIR
    ) as temporary:
        root = Path(temporary)
        copy_tree(application, root / "opt" / "clima-g")
        linux_desktop_files(root)

        control_dir = root / "DEBIAN"
        control_dir.mkdir()
        (control_dir / "control").write_text(
            f"Package: clima-g\n"
            f"Version: {APP_VERSION}\n"
            f"Architecture: {debian_architecture()}\n"
            "Maintainer: Clima G <ciberspar@users.noreply.github.com>\n"
            "Section: utils\n"
            "Priority: optional\n"
            "Depends: libc6, libasound2 | libasound2t64, libdbus-1-3, "
            "libdrm2, libegl1, libfontconfig1, libfreetype6, libgbm1, "
            "libminizip1 | libminizip1t64, libpulse0, libva-drm2, "
            "libgl1, libglib2.0-0 | libglib2.0-0t64, libnspr4, libnss3, "
            "libudev1, libx11-6, libx11-xcb1, libxcb1, libxcb-cursor0, "
            "libxcb-dri3-0, libxcb-icccm4, libxcb-image0, "
            "libxcb-keysyms1, libxcb-randr0, libxcb-render0, "
            "libxcb-render-util0, libxcb-shape0, libxcb-shm0, "
            "libxcb-sync1, libxcb-util1, libxcb-xfixes0, "
            "libxcb-xinerama0, libxcb-xkb1, libxcomposite1, "
            "libxdamage1, libxext6, libxfixes3, libxkbcommon0, "
            "libxkbcommon-x11-0, libxkbfile1, libxrandr2, libxrender1, "
            "libxtst6\n"
            "Description: Pronóstico, alertas y mapa meteorológico.\n",
            encoding="utf-8",
        )
        run(
            [
                dpkg_deb,
                "--build",
                "--root-owner-group",
                str(root),
                str(output),
            ]
        )


def debian_architecture():
    return {
        "x86_64": "amd64",
        "aarch64": "arm64",
        "armv7l": "armhf",
    }.get(platform.machine(), platform.machine())


def package_rpm(application, artifact_name):
    fpm = require_tool("fpm")
    output = PACKAGE_DIR / artifact_name
    prepare_output(output)
    with tempfile.TemporaryDirectory(
        prefix="clima-g-rpm-", dir=BUILD_DIR
    ) as temporary:
        root = Path(temporary)
        copy_tree(application, root / "opt" / "clima-g")
        linux_desktop_files(root)

        command = [
            fpm,
            "--input-type",
            "dir",
            "--output-type",
            "rpm",
            "--name",
            "clima-g",
            "--version",
            APP_VERSION,
            "--architecture",
            platform.machine(),
            "--license",
            "MIT",
            "--maintainer",
            "Clima G <ciberspar@users.noreply.github.com>",
            "--description",
            "Pronóstico, alertas y mapa meteorológico",
            "--package",
            str(output),
            "--chdir",
            str(root),
        ]
        for dependency in (
            "alsa-lib",
            "dbus-libs",
            "fontconfig",
            "freetype",
            "glib2",
            "glibc",
            "libX11",
            "libX11-xcb",
            "libXcomposite",
            "libXdamage",
            "libXext",
            "libXfixes",
            "libXrandr",
            "libXtst",
            "libdrm",
            "libgbm",
            "libva",
            "libxcb",
            "libxkbcommon",
            "libxkbcommon-x11",
            "libxkbfile",
            "mesa-libEGL",
            "mesa-libGL",
            "minizip",
            "nspr",
            "nss",
            "pulseaudio-libs",
            "systemd-libs",
            "xcb-util-cursor",
            "xcb-util-image",
            "xcb-util-keysyms",
            "xcb-util-renderutil",
            "xcb-util-wm",
        ):
            command.extend(("--depends", dependency))
        command.extend(
            (
                "opt/clima-g",
                "usr/bin/clima-g",
                "usr/share/applications/com.climag.desktop.desktop",
                "usr/share/icons/hicolor/scalable/apps/clima-g.svg",
            )
        )
        run(command)


def package_appimage(application, artifact_name):
    appimagetool = appimagetool_path()
    output = PACKAGE_DIR / artifact_name
    prepare_output(output)

    with tempfile.TemporaryDirectory(
        prefix="clima-g-appimage-", dir=BUILD_DIR
    ) as temporary:
        app_dir = Path(temporary) / "ClimaG.AppDir"
        copy_tree(application, app_dir / "usr" / "lib" / "clima-g")
        icon = PROJECT / "src" / "clima_g" / "assets" / "favicon.svg"
        icon_dir = (
            app_dir
            / "usr"
            / "share"
            / "icons"
            / "hicolor"
            / "scalable"
            / "apps"
        )
        icon_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(icon, icon_dir / "clima-g.svg")

        launcher = app_dir / "usr" / "bin" / "clima-g"
        launcher.parent.mkdir(parents=True, exist_ok=True)
        launcher.write_text(
            '#!/bin/sh\nHERE="$(dirname "$(readlink -f "$0")")"\n'
            'exec "$HERE/../lib/clima-g/clima-g" "$@"\n',
            encoding="utf-8",
        )
        launcher.chmod(0o755)
        (app_dir / "clima-g.desktop").write_text(
            "[Desktop Entry]\n"
            "Type=Application\n"
            f"Name={APP_NAME}\n"
            "Comment=Pronóstico, alertas y mapa meteorológico\n"
            "Exec=clima-g\n"
            "Icon=clima-g\n"
            "Terminal=false\n"
            "Categories=Utility;Network;Weather;\n",
            encoding="utf-8",
        )
        shutil.copy2(icon, app_dir / "clima-g.svg")

        app_run = app_dir / "AppRun"
        app_run.write_text(
            '#!/bin/sh\nHERE="$(dirname "$(readlink -f "$0")")"\n'
            'exec "$HERE/usr/bin/clima-g" "$@"\n',
            encoding="utf-8",
        )
        app_run.chmod(0o755)

        tool_command = [appimagetool]
        if appimagetool.endswith(".AppImage"):
            tool_command.append("--appimage-extract-and-run")
        tool_command.extend(
            (str(app_dir), str(output))
        )
        environment = os.environ.copy()
        environment["ARCH"] = {
            "x86_64": "x86_64",
            "aarch64": "aarch64",
        }.get(platform.machine(), platform.machine())
        run(tool_command, env=environment)
    output.chmod(0o755)


def package_linux(application, formats):
    PACKAGE_DIR.mkdir(parents=True, exist_ok=True)
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    version = APP_VERSION
    architecture = platform.machine()

    if "all" in formats or "tar.gz" in formats:
        tarball = PACKAGE_DIR / (
            f"clima-g-linux-{architecture}-v{version}.tar.gz"
        )
        with tarfile.open(tarball, "w:gz", compresslevel=6) as archive:
            archive.add(application, arcname="clima-g")
    if "all" in formats or "deb" in formats:
        package_deb(
            application,
            f"clima-g_{version}_{debian_architecture()}.deb",
        )
    if "all" in formats or "rpm" in formats:
        package_rpm(
            application,
            f"clima-g-{version}-1.{architecture}.rpm",
        )
    if "all" in formats or "appimage" in formats:
        package_appimage(
            application,
            f"clima-g-{version}-{architecture}.AppImage",
        )


def validate_linux_tools(formats):
    if "all" in formats or "deb" in formats:
        require_tool("dpkg-deb")
    if "all" in formats or "rpm" in formats:
        require_tool("fpm")
    if "all" in formats or "appimage" in formats:
        appimagetool_path()


def package_windows(application):
    PACKAGE_DIR.mkdir(parents=True, exist_ok=True)
    executable = PACKAGE_DIR / (
        f"clima-g-windows-{platform.machine()}-v{APP_VERSION}.exe"
    )
    shutil.copy2(application, executable)

    output = PACKAGE_DIR / f"clima-g-setup-x64-v{APP_VERSION}.exe"
    prepare_output(output)
    environment = os.environ.copy()
    environment["CLIMA_G_APP_VERSION"] = APP_VERSION
    environment["CLIMA_G_SOURCE_EXE"] = str(executable)
    environment["CLIMA_G_OUTPUT_DIR"] = str(PACKAGE_DIR)

    run(
        [
            inno_setup_compiler(),
            str(PROJECT / "packaging" / "windows" / "clima-g.iss"),
        ],
        env=environment,
    )


def package_macos(application):
    PACKAGE_DIR.mkdir(parents=True, exist_ok=True)
    app_name = "Clima G.app"
    app_bundle = PACKAGE_DIR / app_name
    copy_tree(application, app_bundle)

    archive = PACKAGE_DIR / (
        f"clima-g-macos-{platform.machine()}-v{APP_VERSION}.zip"
    )
    prepare_output(archive)
    run(
        [
            "ditto",
            "-c",
            "-k",
            "--sequesterRsrc",
            "--keepParent",
            str(app_bundle),
            str(archive),
        ]
    )

    with tempfile.TemporaryDirectory(
        prefix="clima-g-dmg-", dir=BUILD_DIR
    ) as temporary:
        image_root = Path(temporary)
        copy_tree(app_bundle, image_root / app_name)
        (image_root / "Applications").symlink_to(
            "/Applications",
            target_is_directory=True,
        )
        image = PACKAGE_DIR / (
            f"clima-g-macos-{platform.machine()}-v{APP_VERSION}.dmg"
        )
        prepare_output(image)
        create_disk_image(
            [
                "hdiutil",
                "create",
                "-volname",
                APP_NAME,
                "-srcfolder",
                str(image_root),
                "-ov",
                "-format",
                "UDZO",
                str(image),
            ]
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--platform",
        choices=("current", "linux", "windows", "macos"),
        default="current",
    )
    parser.add_argument(
        "--build-only",
        action="store_true",
        help="Genera la aplicación congelada sin instaladores.",
    )
    parser.add_argument(
        "--format",
        nargs="+",
        choices=("all", "appimage", "deb", "rpm", "tar.gz"),
        default=("all",),
        help="Formato Linux; por defecto genera todos.",
    )
    arguments = parser.parse_args()
    target = (
        native_platform()
        if arguments.platform == "current"
        else arguments.platform
    )

    if target != native_platform():
        raise RuntimeError(
            f"El paquete {target} debe compilarse en {target}; "
            f"este runner es {native_platform()}."
        )

    if target == "linux" and not arguments.build_only:
        BUILD_DIR.mkdir(parents=True, exist_ok=True)
        validate_linux_tools(arguments.format)

    application = build_frozen_app(target)
    if arguments.build_only:
        print(f"Aplicación generada: {application}")
        return

    if target == "linux":
        package_linux(application, arguments.format)
    elif target == "windows":
        package_windows(application)
    else:
        package_macos(application)

    print(f"Paquetes generados en: {PACKAGE_DIR}")


if __name__ == "__main__":
    main()
