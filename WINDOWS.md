# Clima G en Windows

## ¿Por qué Windows ya no tiene soporte oficial?

Clima G prioriza el desarrollo y mantenimiento de sus versiones para **Linux y macOS**.

Mantener una versión oficial para Windows requiere pruebas, empaquetado, mantenimiento y resolución de problemas específicos de esa plataforma. Para concentrar los esfuerzos de desarrollo y ofrecer una experiencia más consistente, Windows dejó de formar parte de las plataformas oficialmente soportadas.

Esto significa que:

- No se garantiza que las versiones de Clima G funcionen correctamente en Windows.
- No se publican instaladores oficiales para Windows.
- Los errores relacionados exclusivamente con Windows pueden quedar fuera del soporte habitual.
- El proyecto continúa enfocado en Linux y macOS.

**Esto no significa que esté prohibido ejecutar o adaptar Clima G para Windows.** Quienes quieran experimentar pueden intentar compilarlo por su cuenta.

## ¿Cómo intentar compilar Clima G en Windows?

La compilación para Windows es una actividad experimental y no está oficialmente soportada.

### 1. Preparar el entorno

Necesitarás:

- Python compatible con las dependencias del proyecto.
- Git.
- Las dependencias indicadas por Clima G.
- PyInstaller.

### 2. Obtener el código fuente

Descarga o clona el repositorio:

```bash
git clone https://github.com/ciberspar/mi-clima.git
cd mi-clima
```

### 3. Instalar las dependencias

Consulta los archivos de dependencias del proyecto y prepara el entorno Python.

Por ejemplo:

```bash
python -m venv .venv
```

Activa el entorno virtual e instala las dependencias correspondientes.

### 4. Intentar la compilación

El proyecto utiliza el script:

```text
clima en python/packaging/build.py
```

Puedes consultar sus opciones y comprobar si la compilación experimental para Windows sigue disponible:

```bash
python "clima en python/packaging/build.py" --help
```

No se garantiza que este procedimiento funcione en todas las versiones de Windows.

## Aviso

Las compilaciones realizadas por terceros no son versiones oficiales de Clima G.

El proyecto no garantiza su seguridad, estabilidad, compatibilidad ni mantenimiento.

## Plataformas oficiales

- Linux
- macOS

Para consultar las novedades y obtener las versiones oficiales, visita el repositorio:

https://github.com/ciberspar/mi-clima

---

*Clima G es un proyecto independiente. La ausencia de soporte oficial para Windows es una decisión de mantenimiento y distribución del proyecto.*
