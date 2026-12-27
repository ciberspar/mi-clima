/*
 * climag_receptor.ino
 * Firmware universal auto-adaptable para Clima G (ciberspar/mi-clima).
 * Soporta:
 *   - Placas: Todos los Arduinos (UNO/Nano/Mega), Raspberry Pi Pico y ESP32
 *   - Pantalla: Auto-deteccion de OLED SSD1306 por bus I2C (0x3C / 0x3D)
 *   - Audio: Auto-deteccion de buzzer/altavoz con alertas por fenomeno climatico
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// --- DETECCIÓN AUTOMÁTICA DE MICROCONTROLADOR ---
#if defined(ESP32)
  const char* TIPO_PLACA = "ESP32";
  const byte PIN_ALTAVOZ = 25;
  #define SOPORTA_DECRETO true
#elif defined(ARDUINO_ARCH_RP2040) || defined(TARGET_RP2040)
  const char* TIPO_PLACA = "PICO";
  const byte PIN_ALTAVOZ = 14;
  #define SOPORTA_DECRETO false
#else
  const char* TIPO_PLACA = "UNO";
  const byte PIN_ALTAVOZ = 6;
  #define SOPORTA_DECRETO false
#endif

#ifndef LED_BUILTIN
  #define LED_BUILTIN 2
#endif

// --- PANTALLA OLED I2C (128x64) ---
#define ANCHO_OLED 128
#define ALTO_OLED 64
Adafruit_SSD1306 display(ANCHO_OLED, ALTO_OLED, &Wire, -1);

bool tienePantallaOLED = false;
bool tieneAltavoz = false;

// --- VARIABLES DE TELEMETRÍA ---
int temperaturaActual = 0;
int humedadActual = 0;
String alertaActual = "VERDE";
String fenomenoActual = "NORMAL";

String ultimaAlertaSonada = "VERDE";
String ultimoFenomenoSonado = "NORMAL";

#if SOPORTA_DECRETO
  String decretoImperialBaco = "Esperando decreto de Baco...";
#endif

void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, LOW);

  // 1. Auto-detección de altavoz/buzzer hacia GND
  pinMode(PIN_ALTAVOZ, INPUT_PULLUP);
  delay(20);
  if (digitalRead(PIN_ALTAVOZ) == LOW) {
    tieneAltavoz = true;
  }
  pinMode(PIN_ALTAVOZ, OUTPUT);
  digitalWrite(PIN_ALTAVOZ, LOW);

  // 2. Auto-detección de pantalla OLED en bus I2C
  Wire.begin();
  byte dirOLED = escanearOLED();
  if (dirOLED != 0) {
    if (display.begin(SSD1306_SWITCHCAPVCC, dirOLED)) {
      tienePantallaOLED = true;
      dibujarPantallaInicio();
    }
  }

  // Pitido breve de arranque si hay altavoz
  if (tieneAltavoz) {
    tone(PIN_ALTAVOZ, 1000, 80);
    delay(100);
    digitalWrite(PIN_ALTAVOZ, LOW);
  }
}

void loop() {
  if (Serial.available() > 0) {
    String trama = Serial.readStringUntil('\n');
    trama.trim();
    if (trama.length() == 0) return;

    // 1. Identificación ante el puente
    if (trama == "QUIEN_SOS") {
      Serial.print("PLACA,");
      Serial.print(TIPO_PLACA);
      if (tienePantallaOLED) Serial.print(",OLED");
      if (tieneAltavoz) Serial.print(",AUDIO");
      Serial.println();
      return;
    }

    // 2. Procesar: "DATA,28,65,VERDE,NORMAL" o con "|Decreto"
    if (trama.startsWith("DATA,")) {
      int posBarra = trama.indexOf('|');
      String cabecera = (posBarra != -1) ? trama.substring(0, posBarra) : trama;

      int c1 = cabecera.indexOf(',');
      int c2 = cabecera.indexOf(',', c1 + 1);
      int c3 = cabecera.indexOf(',', c2 + 1);
      int c4 = cabecera.indexOf(',', c3 + 1);

      if (c1 != -1 && c2 != -1 && c3 != -1 && c4 != -1) {
        temperaturaActual = cabecera.substring(c1 + 1, c2).toInt();
        humedadActual     = cabecera.substring(c2 + 1, c3).toInt();
        alertaActual      = cabecera.substring(c3 + 1, c4);
        fenomenoActual    = cabecera.substring(c4 + 1);

        alertaActual.trim();
        alertaActual.toUpperCase();
        fenomenoActual.trim();
        fenomenoActual.toUpperCase();

        #if SOPORTA_DECRETO
          if (posBarra != -1) {
            decretoImperialBaco = trama.substring(posBarra + 1);
            decretoImperialBaco.trim();
          }
        #endif

        actualizarHardware();
      }
    }
  }
}

void actualizarHardware() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(100);
  digitalWrite(LED_BUILTIN, LOW);

  if (tienePantallaOLED) {
    dibujarClimaEnOLED();
  }

  // Sonido automático ante fenómeno climático o alerta meteorológica
  if (tieneAltavoz) {
    bool cambioAlerta = (alertaActual != "VERDE" && alertaActual != ultimaAlertaSonada);
    bool cambioFenomeno = (fenomenoActual != "NORMAL" && fenomenoActual != ultimoFenomenoSonado);

    if (cambioAlerta || cambioFenomeno) {
      sonarAvisoClimatico(alertaActual, fenomenoActual);
    }
    ultimaAlertaSonada = alertaActual;
    ultimoFenomenoSonado = fenomenoActual;
  }
}

void sonarAvisoClimatico(String alerta, String fenomeno) {
  if (alerta == "ROJO" || fenomeno == "TORMENTA") {
    // Sirena rápida de 4 ciclos para tormenta o alerta roja
    for (byte i = 0; i < 4; i++) {
      tone(PIN_ALTAVOZ, 1400, 160); delay(180);
      tone(PIN_ALTAVOZ, 900, 160);  delay(180);
    }
  } else if (alerta == "NARANJA" || fenomeno == "CALOR_EXTREMO" || fenomeno == "HELADA") {
    // 3 tonos ascendentes de precaución
    tone(PIN_ALTAVOZ, 750, 150);  delay(180);
    tone(PIN_ALTAVOZ, 1000, 150); delay(180);
    tone(PIN_ALTAVOZ, 1300, 240); delay(260);
  } else if (alerta == "AMARILLO" || fenomeno == "LLUVIA" || fenomeno == "VIENTO") {
    // 2 pitidos informativos suaves
    for (byte i = 0; i < 2; i++) {
      tone(PIN_ALTAVOZ, 880, 140);
      delay(210);
    }
  }
  noTone(PIN_ALTAVOZ);
  digitalWrite(PIN_ALTAVOZ, LOW);
}

void dibujarPantallaInicio() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(2);
  display.setCursor(18, 10);
  display.println(F("CLIMA G"));
  display.setTextSize(1);
  display.setCursor(18, 34);
  display.print(F("Hardware: "));
  display.println(TIPO_PLACA);
  display.setCursor(18, 48);
  display.println(F("Esperando datos..."));
  display.display();
}

void dibujarClimaEnOLED() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  // Barra superior
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print(F("CLIMA G ["));
  display.print(TIPO_PLACA);
  display.println(F("]"));
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  // Temperatura grande y Humedad al costado
  display.setTextSize(3);
  display.setCursor(0, 15);
  display.print(temperaturaActual);
  display.setTextSize(2);
  display.print(F("C"));

  display.setTextSize(1);
  display.setCursor(74, 16);
  display.print(F("Hum:"));
  display.print(humedadActual);
  display.println(F("%"));

  display.setCursor(74, 28);
  display.println(fenomenoActual);

  // Alerta meteorológica
  display.setCursor(0, 42);
  display.print(F("Alerta: "));
  display.println(alertaActual);

  // Línea inferior: Decreto de Baco en ESP32 o estado de audio en UNO/Pico
  display.setCursor(0, 54);
  #if SOPORTA_DECRETO
    display.println(decretoImperialBaco.substring(0, 21));
  #else
    display.print(F("Audio: "));
    display.println(tieneAltavoz ? F("ACTIVO") : F("NO DETECTADO"));
  #endif

  display.display();
}

byte escanearOLED() {
  byte dirs[] = {0x3C, 0x3D};
  for (byte i = 0; i < 2; i++) {
    Wire.beginTransmission(dirs[i]);
    if (Wire.endTransmission() == 0) return dirs[i];
  }
  return 0;
}
