# 🌤️ Clima G — Aplicación meteorológica, alertas y el Imperio de Baco

🌦️ **Clima G busca colaboradores**

¡Ayudanos a construir el futuro de Clima G!

No necesitás ser un experto para participar.

- ¿Encontraste un error? Abrí un Issue.
- ¿Tenés una idea? Compartila en Discussions.
- ¿Sabés programar? Enviá un Pull Request.
- ¿Querés experimentar? Hacé un Fork.

Cada contribución cuenta. 🐢 Sin importar si usas IA todo se acepta

[![Clima Alertas](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/clima-alerta.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=Clima%20Alertas)](https://github.com/ciberspar/mi-clima/actions/workflows/clima-alerta.yml)
[![Baco Report](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/baco-report.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=Baco%20Report)](https://github.com/ciberspar/mi-clima/actions/workflows/baco-report.yml)
[![Auto Responder](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/auto-responder-issues.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=Auto%20Responder)](https://github.com/ciberspar/mi-clima/actions/workflows/auto-responder-issues.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/codeql.yml?branch=main&style=for-the-badge&logo=github&logoColor=white&label=CodeQL)](https://github.com/ciberspar/mi-clima/actions/workflows/codeql.yml)
[![Lighthouse](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/lighthouse.yml?branch=main&style=for-the-badge&logo=lighthouse&logoColor=white&label=Lighthouse)](https://github.com/ciberspar/mi-clima/actions/workflows/lighthouse.yml)
[![RGB Validator](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/update_rgb.yml?branch=main&style=for-the-badge&logo=python&logoColor=white&label=RGB%20Validator)](https://github.com/ciberspar/mi-clima/actions/workflows/update_rgb.yml)
[![Desktop](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/clima-g-desktop.yml?branch=main&style=for-the-badge&logo=python&logoColor=white&label=Desktop)](https://github.com/ciberspar/mi-clima/actions/workflows/clima-g-desktop.yml)
[![Android](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/androidnative.yml?branch=main&style=for-the-badge&logo=android&logoColor=white&label=Android)](https://github.com/ciberspar/mi-clima/actions/workflows/androidnative.yml)
[![Python Tests](https://img.shields.io/github/actions/workflow/status/ciberspar/mi-clima/python-tests.yml?branch=main&style=for-the-badge&logo=python&logoColor=white&label=Python%20Tests)](https://github.com/ciberspar/mi-clima/actions/workflows/python-tests.yml)

[![PWA Ready](https://img.shields.io/badge/PWA-Ready-purple?style=for-the-badge&logo=pwa&logoColor=white)](https://climag.duckdns.org)
[![Licencia MIT](https://img.shields.io/badge/Licencia-MIT-green?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](https://github.com/ciberspar/mi-clima/blob/main/LICENSE)
[![Repositorio GitHub](https://img.shields.io/badge/GitHub-mi--clima-black?style=for-the-badge&logo=github)](https://github.com/ciberspar/mi-clima)
[![Visitas GoatCounter](https://gero.goatcounter.com/counter/TOTAL.svg)](https://gero.goatcounter.com)
[![Netlify Status](https://api.netlify.com/api/v1/badges/3321d335-2824-4b0d-a6d6-3836eb9fd1b7/deploy-status)](https://app.netlify.com/projects/radiant-meringue-1bb8c2/deploys)

**Clima G** es un proyecto meteorológico multiplataforma que reúne información del tiempo, pronósticos, alertas, datos ambientales y herramientas propias. Está desarrollado para funcionar en la web, como aplicación progresiva y en plataformas de escritorio y móviles.

Además, cuenta con un pequeño universo propio: **Baco**, la tortuga que acompaña a Clima G y participa en sus animaciones, reportes y experiencias interactivas.

🔗 **Sitio web oficial:** https://climag.duckdns.org  
🧪 **Entorno de pruebas:** https://climag.duckdns.org/testing/  
📦 **Repositorio:** https://github.com/ciberspar/mi-clima  
📊 **Estadísticas:** https://gero.goatcounter.com

---

## ✨ 1. Características principales

### 🌦️ Información meteorológica

- **Geolocalización:** permite obtener el clima de la ubicación del usuario cuando concede permiso.
- **Buscador de ciudades:** permite consultar diferentes ubicaciones.
- **Favoritos:** guarda ubicaciones para acceder rápidamente.
- **Pronóstico por horas:** muestra la evolución de las condiciones meteorológicas.
- **Pronóstico semanal:** permite consultar las condiciones previstas para los próximos días.
- **Temperatura:** presenta las condiciones actuales y previstas.
- **Probabilidad de lluvia:** permite consultar las posibilidades de precipitación.
- **Viento:** muestra velocidad y dirección del viento.
- **Brújula del viento:** representa visualmente la dirección del viento y su orientación cardinal.
- **Índice UV:** informa sobre la radiación ultravioleta y permite mostrar advertencias.
- **Calidad del aire:** consulta información ambiental.
- **Presión y humedad:** complementan la información atmosférica.
- **Sismos:** mantiene información y alertas sísmicas independientes del sistema de mapas.
- **Astronomía:** incluye fases lunares, iluminación y horarios solares.
- **Comparativa diaria:** permite comparar la temperatura actual con la del día anterior.
- **Modo oscuro:** se adapta a las preferencias del dispositivo.

### 🌤️ Entorno atmosférico

Clima G incorpora una experiencia visual para representar las condiciones meteorológicas.

Entre sus elementos se encuentran:

- Representaciones visuales del sol y las nubes.
- Cambios visuales según las condiciones atmosféricas.
- Efectos de tormenta y relámpagos.
- Animaciones relacionadas con el estado del tiempo.
- Integración de Baco dentro del entorno.

### 🐢 Sistema de Baco

Baco es uno de los elementos distintivos de Clima G.

Sus funciones incluyen:

- Estados y mensajes que cambian según las condiciones meteorológicas.
- Reacciones a la lluvia, el frío, el calor y el índice UV.
- Mensajes de protección solar cuando la radiación es elevada.
- Personalidad configurable.
- Animaciones y movimientos dentro del entorno atmosférico.
- Reacciones visuales ante determinados efectos meteorológicos.

#### Personalidad de Baco

El sistema de personalidad permite cambiar entre distintos estilos de comunicación:

- **Original:** conserva los mensajes clásicos.
- **Normal:** utiliza mensajes más naturales.

La preferencia se conserva mediante el almacenamiento local del navegador.

#### Baco Walker

Un módulo independiente permite que Baco camine por el entorno atmosférico.

- Se desplaza horizontalmente.
- Cambia de dirección al llegar a los extremos.
- Hace pequeñas pausas.
- Puede reaccionar a determinados acontecimientos.
- Tiene animaciones para representar sustos y movimientos especiales.

#### Animaciones globales

Clima G incorpora animaciones para mejorar la presentación de sus secciones, incluidas las tarjetas y los apartados del pronóstico semanal.

Las animaciones respetan la preferencia del sistema para reducir el movimiento.

### ⚡ Efectos de tormenta

El sistema de tormentas agrega efectos visuales al entorno atmosférico.

- Relámpagos y destellos.
- Cambios visuales durante las tormentas.
- Reacciones de Baco ante los acontecimientos.
- Efectos ambientales asociados a las condiciones meteorológicas.

Estos elementos son efectos gráficos de la interfaz y no representan una simulación física real.

### 🧪 Clima G Laboratory

Clima G cuenta con una experiencia experimental de simulación meteorológica.

Incluye una consola interactiva que permite:

- Acceder a un entorno de laboratorio.
- Consultar comandos mediante `help`.
- Simular valores meteorológicos.
- Experimentar con temperatura, humedad, viento, UV, presión y lluvia.
- Probar cambios locales sin modificar los datos meteorológicos reales del servidor.

La consola es una herramienta experimental y sus simulaciones no deben confundirse con observaciones meteorológicas reales.

### 📱 Aplicación web progresiva (PWA)

- Instalación en dispositivos compatibles.
- Interfaz adaptable a móviles y escritorio.
- Manifest de aplicación.
- Service Worker.
- Gestión de recursos y caché.
- Funcionalidades web progresivas.
- Soporte para notificaciones y permisos del navegador.

### 📊 Estadísticas

- GoatCounter registra las visitas del sitio.
- El panel permite consultar estadísticas de navegación.
- El contador del README utiliza el mismo servicio GoatCounter.

---

## 🗺️ 2. Estado del sistema de mapas

El proyecto inició una etapa de retirada del mapa meteorológico para simplificar la aplicación y concentrar el desarrollo en las funciones meteorológicas principales.

La dirección actual del proyecto es mantener las herramientas de clima, los sismos, las alertas y el entorno atmosférico sin depender de un mapa interactivo.

**Nota de desarrollo:** la versión de pruebas ya no presenta el panel de mapa, pero la rama principal todavía conserva archivos de la implementación anterior. La retirada completa de esos archivos y su sincronización con producción están pendientes.

---

## 🤖 3. Esclavos trabajadores (GitHub Actions)

Clima G utiliza automatizaciones mediante GitHub Actions, ubicadas en `.github/workflows/`.

| Robot | Archivo | Función |
|---|---|---|
| 🚀 Clima Alertas | `clima-alerta.yml` | Ejecuta el flujo automatizado de revisión y preparación de alertas. |
| 🐢 Baco Report | `baco-report.yml` | Genera informes meteorológicos de Baco y publica resúmenes. |
| 💬 Auto Responder | `auto-responder-issues.yml` | Responde automáticamente a nuevas Issues. |
| 🔐 CodeQL | `codeql.yml` | Analiza el código JavaScript en busca de problemas de seguridad. |
| ⚡ Lighthouse | `lighthouse.yml` | Audita rendimiento, accesibilidad y SEO. |
| 🌈 RGB Validator | `update_rgb.yml` | Comprueba el generador RGB y ejecuta su prueba automática. |
| 🖥️ Desktop | `clima-g-desktop.yml` | Ejecuta pruebas y genera paquetes de escritorio. |
| 📱 Android | `androidnative.yml` | Compila y valida la aplicación Android. |
| 🐍 Python Tests | `python-tests.yml` | Ejecuta pruebas automáticas del proyecto Python. |
| 🚀 Publicación web | `publimar-clima-web.yml` | Prepara una propuesta de publicación desde testing mediante Pull Request. |

### 🐢 Baco Report

- Se ejecuta diariamente a las 08:00 UTC.
- También permite ejecución manual.
- Consulta información meteorológica para las ubicaciones configuradas.
- Genera y actualiza `baco-report.json`.
- Publica el resumen mediante ntfy.

### 🚀 Clima Alertas

- Ejecuta revisiones periódicas.
- Puede iniciarse manualmente.
- Se integra con las funciones de backend y el sistema de notificaciones.
- Utiliza secretos VAPID para la infraestructura de Web Push.

El envío efectivo de notificaciones depende de la configuración y ejecución de los componentes correspondientes.

### 🔐 CodeQL

- Analiza el código JavaScript.
- Busca problemas de seguridad.
- Se ejecuta mediante los eventos configurados en GitHub Actions.

### ⚡ Lighthouse

- Comprueba el sitio web.
- Evalúa rendimiento, accesibilidad y SEO.
- Conserva resultados como artefactos de GitHub Actions.

### 🌈 RGB Validator

- Utiliza Python.
- Comprueba la sintaxis del generador RGB.
- Ejecuta las pruebas automáticas correspondientes.

### 🖥️ Desktop CI

- Ejecuta pruebas en Linux, Windows y macOS.
- Comprueba distintas arquitecturas Linux.
- Construye paquetes para los sistemas compatibles.
- Puede generar publicaciones de escritorio a partir de etiquetas `v*`.

### 📱 Android CI

- Configura Java y Android SDK.
- Compila la aplicación.
- Genera un APK de depuración.
- Puede generar un APK de versión firmada cuando están configurados los secretos necesarios.
- Verifica la firma del paquete.

### 🚀 Publicación web desde testing

El workflow de publicación prepara una propuesta de Pull Request con los archivos nuevos o modificados de `docs/testing/`.

**No publica automáticamente los cambios en producción.**

La revisión y aprobación del Pull Request son necesarias antes de incorporar los cambios a `main`.

---

## 🛠️ 4. Tecnologías utilizadas

### Web y backend

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)](https://www.netlify.com/)

### Aplicaciones

[![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![PyQt6](https://img.shields.io/badge/PyQt6-41CD52?style=flat-square&logo=qt&logoColor=white)](https://www.riverbankcomputing.com/software/pyqt/)
[![Kotlin](https://img.shields.io/badge/Kotlin-7F52FF?style=flat-square&logo=kotlin&logoColor=white)](https://kotlinlang.org/)
[![Android](https://img.shields.io/badge/Android-3DDC84?style=flat-square&logo=android&logoColor=white)](https://developer.android.com/)
[![Jetpack Compose](https://img.shields.io/badge/Jetpack%20Compose-4285F4?style=flat-square&logo=jetpackcompose&logoColor=white)](https://developer.android.com/compose)

### Servicios y herramientas

[![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)](https://github.com/features/actions)
[![Open-Meteo](https://img.shields.io/badge/OpenMeteo-0098FF?style=flat-square&logo=cloud&logoColor=white)](https://open-meteo.com/)
[![GoatCounter](https://img.shields.io/badge/Analytics-GoatCounter-5A9?style=flat-square)](https://www.goatcounter.com/)
[![USGS](https://img.shields.io/badge/Earthquakes-USGS-333?style=flat-square)](https://earthquake.usgs.gov/)
[![Netlify Functions](https://img.shields.io/badge/Backend-Netlify%20Functions-00C7B7?style=flat-square&logo=netlify&logoColor=white)](https://docs.netlify.com/functions/)

---

## 🖥️ 5. Clima G Desktop

Clima G también cuenta con una aplicación de escritorio desarrollada en Python y PyQt6.

**Versión configurada:** `1.34.0`  
**Identificador:** `com.climag.desktop`

### Características técnicas

- Interfaz de escritorio con PyQt6.
- Motor web mediante QtWebEngine.
- Servicios meteorológicos.
- Gestión de ubicaciones.
- Almacenamiento local.
- Preferencias de aplicación.
- Servicios de ubicación.
- Sistema de pruebas con pytest.
- Generación de paquetes mediante PyInstaller.

### Sistemas compatibles con el proceso de compilación

| Sistema | Arquitecturas y formatos |
|---|---|
| Linux | x86_64 y ARM64: AppImage, DEB, RPM y TAR.GZ |
| Windows | x64: EXE autocontenido e instalador |
| macOS | Intel y Apple Silicon: APP, DMG y ZIP |

Los paquetes se generan mediante el workflow de escritorio y pueden adjuntarse a GitHub Releases cuando se publica una etiqueta `v*`.

Documentación de compilación: `clima en python/packaging/README.md`.

---

## 📱 6. Clima G Android

Clima G dispone de una aplicación nativa para Android.

### Tecnologías

- Kotlin.
- Jetpack Compose.
- Material 3.
- OkHttp.
- Coroutines.
- Google Play Services Location.

### Configuración

- Identificador: `com.bacus.climag`.
- SDK mínimo: 26.
- SDK objetivo: 35.
- Compilación mediante Gradle.
- Automatización mediante GitHub Actions.

El workflow permite generar APK de depuración y, cuando están configurados los secretos de firma, generar un APK Release firmado.

---

## 🍎 7. Clima G iOS

El repositorio también contiene una estructura experimental para iOS.

Incluye archivos iniciales de la estructura de una aplicación:

- AppDelegate.
- SceneDelegate.
- ViewController.
- Info.plist.
- Makefile.

**Estado:** estructura inicial experimental. No representa una aplicación iOS terminada ni una publicación disponible.

---

## ☁️ 8. Backend y servicios de Clima G

El proyecto utiliza Netlify Functions para implementar servicios del lado del servidor.

### Funciones disponibles

| Archivo | Responsabilidad |
|---|---|
| `access-token.mjs` | Gestión de acceso mediante tokens. |
| `alertas.mjs` | Evaluación y procesamiento de alertas. |
| `clima-g-core.mjs` | Funciones centrales del backend. |
| `registrar-datos.mjs` | Registro de datos meteorológicos. |
| `resumen-semanal.mjs` | Generación de resúmenes semanales. |
| `subscribe.mjs` | Gestión de suscripciones a notificaciones. |

### Registro meteorológico

- Guarda información meteorológica recibida por el sistema.
- Utiliza almacenamiento de Netlify Blobs.
- Tiene una política de retención de datos de 35 días.

### Resúmenes semanales

- Genera resúmenes mediante una función programada.
- Mantiene los registros según una política de retención de 7 días.

### Notificaciones

El backend incorpora componentes para gestionar suscripciones, tokens y procesos de alertas.

La disponibilidad de cada notificación depende de la configuración del servidor, los permisos y los secretos correspondientes.

---

## 🌈 9. Sistema RGB

Clima G incluye herramientas para generar y validar información RGB.

Archivos principales:

- `scripts/generar_rgb.py`
- `docs/clima_rgb.py`
- `docs/requirements-clima-rgb.txt`

El sistema cuenta con un workflow que comprueba la sintaxis y ejecuta una prueba automática del generador.

---

## 📁 10. Estructura del repositorio

```text
mi-clima/
├── .github/
│   ├── agents/
│   ├── scripts/
│   │   └── send-push.js
│   ├── ISSUE_TEMPLATE/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── androidnative.yml
│       ├── auto-responder-issues.yml
│       ├── baco-report.yml
│       ├── clima-alerta.yml
│       ├── clima-g-desktop.yml
│       ├── codeql.yml
│       ├── lighthouse.yml
│       ├── publimar-clima-web.yml
│       ├── python-tests.yml
│       └── update_rgb.yml
│
├── android/
│   └── app/
│
├── clima en python/
│   ├── src/
│   │   └── clima_g/
│   ├── tests/
│   └── packaging/
│
├── docs/
│   ├── index.html
│   ├── mapa.js
│   ├── baco-personalidad.js
│   ├── enviar-push.js
│   ├── clima_rgb.py
│   ├── manifest.json
│   ├── sw.js
│   ├── tools/
│   └── testing/
│       ├── index.html
│       ├── animaciones-globales.js
│       ├── baco-personalidad.js
│       ├── baco-walker.js
│       ├── brujula-aire.js
│       ├── clima-easter-egg.js
│       ├── rayos-tormenta.js
│       └── tools/
│
├── ios/
│   └── ClimaG/
│
├── netlify/
│   └── functions/
│       ├── access-token.mjs
│       ├── alertas.mjs
│       ├── clima-g-core.mjs
│       ├── registrar-datos.mjs
│       ├── resumen-semanal.mjs
│       └── subscribe.mjs
│
├── scripts/
│   └── generar_rgb.py
│
├── baco-report.json
├── netlify.toml
├── package.json
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
└── README.md
```

*La estructura es una representación de los directorios y archivos principales. No enumera todos los recursos internos del proyecto.*

---

## 🚀 11. Uso local y despliegue

### Clonar el repositorio

```bash
git clone https://github.com/ciberspar/mi-clima.git
cd mi-clima
```

### Ejecutar la web localmente

Con Python:

```bash
python3 -m http.server 8000 --directory docs
```

Después, abrir:

```text
http://localhost:8000
```

Algunas funciones del navegador, como GPS y notificaciones, requieren HTTPS o localhost.

### Ejecutar la web de pruebas

La versión experimental se encuentra en:

```text
https://climag.duckdns.org/testing/
```

Los cambios de testing no se publican automáticamente en la versión principal.

### Desarrollo del backend

El proyecto utiliza Netlify CLI para ejecutar el entorno local:

```bash
npm install
npm run dev
```

### Desarrollo de escritorio

Desde `clima en python/`:

```bash
python -m pip install -e ".[dev]"
```

Para ejecutar las pruebas:

```bash
python -m pytest -q
```

### Despliegue web

El sitio utiliza la carpeta `docs/` como directorio de publicación.

**Sitio oficial:** https://climag.duckdns.org

---

### Clima G en microcontroladores (beta prelanzamiento)

desde que mi mama me compro un arduino uno pense e hise esto para fijarse e intentar usarlo esta en mi wiki
https://github.com/ciberspar/mi-clima/wiki/Clima-G-en-microcontroladores

## 📊 12. Estadísticas de visitas con GoatCounter

Clima G utiliza GoatCounter para registrar las visitas del sitio.

- **Panel:** https://gero.goatcounter.com
- **Dominio público:** https://climag.duckdns.org
- **Contador del README:** obtiene el total desde GoatCounter.

Sticker utilizado:

```md
[![Visitas GoatCounter](https://gero.goatcounter.com/counter/TOTAL.svg)](https://gero.goatcounter.com)
```

El contador depende de la configuración de visibilidad pública de GoatCounter y de la disponibilidad del servicio.

---

## 🔒 13. Seguridad y privacidad

Clima G utiliza diferentes servicios y permisos según la plataforma.

Recomendaciones:

- No publicar claves privadas ni contraseñas en el repositorio.
- Utilizar GitHub Secrets para las credenciales de automatización.
- Mantener las dependencias actualizadas.
- Utilizar HTTPS para las funciones que lo requieren.
- Revisar los resultados de CodeQL.
- Solicitar permisos de ubicación y notificaciones de manera transparente.
- Evitar almacenar información personal innecesaria.
- Consultar `SECURITY.md` para informar vulnerabilidades.

Las simulaciones meteorológicas del laboratorio son locales y no deben utilizarse como fuente de información meteorológica real.

---

## 🤝 14. Contribuir al proyecto

¡Clima G está abierto a nuevas ideas!

Podés colaborar de distintas maneras:

1. Informando errores mediante Issues.
2. Proponiendo nuevas funciones.
3. Mejorando la documentación.
4. Revisando el código.
5. Enviando Pull Requests.
6. Probando las funciones experimentales.

Antes de proponer cambios, revisá:

- `CONTRIBUTING.md`
- `SECURITY.md`

Los cambios experimentales deben probarse antes de incorporarse a producción.

---

## 📜 15. Licencia

Este proyecto se distribuye bajo la licencia **MIT**.

Consulta el archivo [LICENSE](https://github.com/ciberspar/mi-clima/blob/main/LICENSE).

---

## ⚠️ AVISO

desde la version 1.40.1 baco ya no esta en modo grosero

---

## 🐢 El Imperio de Baco

Clima G forma parte del pequeño universo tecnológico del Imperio de Baco.

Un proyecto que combina meteorología, programación, experimentación, automatización y una tortuga que siempre tiene algo que decir.

**Desarrollado con curiosidad, tecnología y una tortuga como inspiración.** 🐢

[🌤️ Abrir Clima G](https://climag.duckdns.org) · [🧪 Testing](https://climag.duckdns.org/testing/) · [📦 GitHub](https://github.com/ciberspar/mi-clima) · [📊 GoatCounter](https://gero.goatcounter.com)
