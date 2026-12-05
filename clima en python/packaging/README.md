# Clima G Desktop: builds y paquetes

Clima G Desktop usa PyInstaller y debe empaquetarse en el sistema operativo de
destino. El workflow `Clima G Desktop - Tests and Builds` ejecuta pruebas y
builds nativos para Linux, Windows y macOS. Al publicar una etiqueta `v*`,
adjunta todos los paquetes a un GitHub Release.

## Artefactos

- **Linux x86_64 y ARM64:** AppImage, `.deb`, `.rpm` y `.tar.gz` portátil.
- **Windows x64:** ejecutable `.exe` autocontenido e instalador `setup.exe`.
- **macOS Intel y Apple Silicon:** bundle `.app`, `.dmg` y `.zip`.

El AppImage sirve para distribuciones Linux que no usan paquetes Debian o RPM.
La aplicación también instala un lanzador y una entrada de escritorio en los
paquetes `.deb` y `.rpm`.

## Build local

Instalá las dependencias Python desde `clima en python/`:

```sh
python -m pip install -e ".[dev]"
```

Para validar solamente el bundle PyInstaller:

```sh
python packaging/build.py --build-only
```

En Linux también podés generar formatos individuales, por ejemplo
`python packaging/build.py --format deb` o
`python packaging/build.py --format deb rpm tar.gz`.

El empaquetado Linux completo también requiere `dpkg-deb`, `fpm` y
`appimagetool` en el `PATH` (o `APPIMAGETOOL=/ruta/al/appimagetool`). En macOS
se usan las herramientas nativas `ditto` y `hdiutil`. Windows debe compilarse
en Windows; `.app` y `.dmg` deben compilarse en macOS. El workflow construye
macOS en runners Intel y Apple Silicon; Linux se construye para x86_64 y
ARM64.
El instalador de Windows requiere Inno Setup 6. Los builds de 32 bits no están
incluidos porque PyQt6-WebEngine no publica binarios para esas arquitecturas.

## Rutas persistentes

- Linux: configuración en `$XDG_DATA_HOME/clima-g` y estado en
  `$XDG_STATE_HOME/clima-g`; la caché web va a `$XDG_CACHE_HOME/clima-g`.
  Si no se definen, usa las ubicaciones estándar bajo `~/.local` y `~/.cache`.
- macOS: configuración en `~/Library/Application Support/Clima G`, estado
  dentro de `State` y caché en `~/Library/Caches/Clima G`.
- Windows: configuración en `%APPDATA%\Clima G`; estado y caché en
  `%LOCALAPPDATA%\Clima G`.

Los builds generados no están firmados. Para distribución pública, Windows
requiere firma de código para evitar advertencias de SmartScreen y macOS
requiere Developer ID y notarización para evitar los avisos de Gatekeeper.
