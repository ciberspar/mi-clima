
using Toybox.Application;
using Toybox.WatchUi;

class ClimaGApp extends Application.AppBase {

    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() {
        return [new ClimaGView(), null];
    }
}

class ClimaGView extends WatchUi.View {

    function initialize() {
        View.initialize();
    }

    function onUpdate(dc) {
        dc.setColor(
            Graphics.COLOR_WHITE,
            Graphics.COLOR_DK_BLUE
        );

        dc.clear();

        var ancho = dc.getWidth();
        var alto = dc.getHeight();

        dc.setColor(
            Graphics.COLOR_CYAN,
            Graphics.COLOR_DK_BLUE
        );

        dc.drawText(
            ancho / 2,
            alto * 0.18,
            Graphics.FONT_MEDIUM,
            "CLIMA G",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        dc.setColor(
            Graphics.COLOR_WHITE,
            Graphics.COLOR_DK_BLUE
        );

        dc.drawText(
            ancho / 2,
            alto * 0.40,
            Graphics.FONT_NUMBER_HOT,
            "23°",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        dc.drawText(
            ancho / 2,
            alto * 0.57,
            Graphics.FONT_SMALL,
            "Córdoba",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        dc.setColor(
            Graphics.COLOR_CYAN,
            Graphics.COLOR_DK_BLUE
        );

        dc.drawText(
            ancho / 2,
            alto * 0.72,
            Graphics.FONT_SMALL,
            "HUM 65%  |  VIENTO 12",
            Graphics.TEXT_JUSTIFY_CENTER
        );
    }
}
