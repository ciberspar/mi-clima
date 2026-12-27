/*
 * climag_receptor.ino (Auto-Adaptable: OLED I2C + Altavoz + Multi-Placa)
 * Compatible con:
 *   - Todos los Arduinos (UNO, Nano, Mega, Leonardo, etc.)
 *   - Raspberry Pi Pico / Pico W / Pico 2 (RP2040 / RP2350)
 *   - ESP32 (ESP32, ESP32-S2, ESP32-S3, ESP32-C3, etc.)
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// --- DETECCIÓN DE PLACA Y ASIGNACIÓN DE PIN DE ALTAVOZ ---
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
  const byte PIN_ALTAVOZ = 6; // Tu buzzer en el Pin 6
  #define SOPORTA_DECRETO false
#endif

#ifndef LED_BUILTIN
  #define LED_BUILTIN 2
#endif

// --- CONFIGURACIÓN DE PANTALLA OLED (128x64 estándar) ---
#define ANCHO_OLED 128
#define ALTO_OLED 64
Adafruit_SSD1306 display(ANCHO_OLED, ALTO_OLED, &Wire, -1);

// --- BANDERAS DE HARDWARE DETECTADO ---
bool tienePantallaOLED = false;
bool tieneAltavoz = false;

// --- VARIABLES DE CLIMA ---
int temperaturaActual = 0;
String alertaActual = "VERDE";
String ultimaAlertaSonada = "VERDE";

#if SOPORTA_DECRETO
  String decretoImperialBaco = "Esperando decreto de Baco...";
#endif

void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, LOW);

  // 1. AUTO-DETECCIÓN DE ALTAVOZ / BUZZER
  // Al activar pull-up interno, si hay un buzzer conectado hacia GND, el pin lee LOW
  pinMode(PIN_ALTAVOZ, INPUT_PULLUP);
  delay(20);
  if (digitalRead(PIN_ALTAVOZ) == LOW) {
    tieneAltavoz = true;
  }
  pinMode(PIN_ALTAVOZ, OUTPUT);
  digitalWrite(PIN_ALTAVOZ, LOW);

  // 2. AUTO-DETECCIÓN DE PANTALLA OLED EN BUS I2C (0x3C o 0x3D)
  Wire.begin();
  byte direccionOLED = escanearOLED();
  if (direccionOLED != 0) {
    if (display.begin(SSD1306_SWITCHCAPVCC, direccionOLED)) {
      tienePantallaOLED = true;
      dibujarPantallaInicio();
    }
  }

  // Pitido corto de bienvenida si detectó altavoz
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

    // 1. Saludo de identificación para puente_climag.py
    if (trama == "QUIEN_SOS") {
      Serial.print("PLACA,");
      Serial.print(TIPO_PLACA);
      if (tienePantallaOLED) Serial.print(",OLED");
      if (tieneAltavoz) Serial.print(",AUDIO");
      Serial.println();
      return;
    }

    // 2. Recepción de telemetría: "DATA,28,AMARILLO" o "DATA,28,AMARILLO|Decreto..."
    if (trama.startsWith("DATA,")) {
      int posBarra = trama.indexOf('|');
      String cabecera = (posBarra != -1) ? trama.substring(0, posBarra) : trama;

      int coma1 = cabecera.indexOf(',');
      int coma2 = cabecera.indexOf(',', coma1 + 1);

      if (coma1 != -1 && coma2 != -1) {
        temperaturaActual = cabecera.substring(coma1 + 1, coma2).toInt();
        alertaActual = cabecera.substring(coma2 + 1);
        alertaActual.trim();
        alertaActual.toUpperCase();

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

// =========================================================================
// ACTUALIZA PANTALLA OLED, ALTAVOZ Y LED SEGÚN LO QUE ESTÉ CONECTADO
// =========================================================================
void actualizarHardware() {
  // 1. Destello visual en placa
  digitalWrite(LED_BUILTIN, HIGH);
  delay(100);
  digitalWrite(LED_BUILTIN, LOW);

  // 2. Si hay pantalla OLED conectada, adapta la interfaz automáticamente
  if (tienePantallaOLED) {
    dibujarClimaEnOLED();
  }

  // 3. Si hay altavoz conectado y hay un fenómeno climático (Alerta != VERDE)
  if (tieneAltavoz) {
    if (alertaActual != "VERDE" && alertaActual != ultimaAlertaSonada) {
      sonarAlertaClimatica(alertaActual);
    }
    ultimaAlertaSonada = alertaActual;
  }
}

// --- SONIDOS DE FENÓMENOS CLIMÁTICOS ---
void sonarAlertaClimatica(String nivel) {
  if (nivel == "AMARILLO") {
    // 2 pitidos preventivos suaves
    for (byte i = 0; i < 2; i++) {
      tone(PIN_ALTAVOZ, 880, 150);
      delay(220);
    }
  } else if (nivel == "NARANJA") {
    // 3 pitidos ascendentes de precaución
    tone(PIN_ALTAVOZ, 700, 150); delay(180);
    tone(PIN_ALTAVOZ, 950, 150); delay(180);
    tone(PIN_ALTAVOZ, 1200, 250); delay(280);
  } else if (nivel == "ROJO") {
    // Sirena de emergencia de 4 pulsos por fenómeno severo
    for (byte i = 0; i < 4; i++) {
      tone(PIN_ALTAVOZ, 1400, 180); delay(200);
      tone(PIN_ALTAVOZ, 900, 180);  delay(200);
    }
  }
  noTone(PIN_ALTAVOZ);
  digitalWrite(PIN_ALTAVOZ, LOW);
}

// --- INTERFAZ ADAPTABLE EN PANTALLA OLED ---
void dibujarPantallaInicio() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(2);
  display.setCursor(16, 12);
  display.println(F("CLIMA G"));
  display.setTextSize(1);
  display.setCursor(16, 38);
  display.print(F("Placa: "));
  display.println(TIPO_PLACA);
  display.setCursor(16, 50);
  display.println(F("Esperando datos..."));
  display.display();
}

void dibujarClimaEnOLED() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  // Encabezado
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.print(F("CLIMA G ["));
  display.print(TIPO_PLACA);
  display.println(F("]"));
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  // Temperatura grande
  display.setTextSize(3);
  display.setCursor(0, 16);
  display.print(temperaturaActual);
  display.setTextSize(2);
  display.print(F(" C"));

  // Estado de Alerta Meteorológica
  display.setTextSize(1);
  display.setCursor(0, 44);
  display.print(F("Alerta: "));
  display.println(alertaActual);

  // Si es ESP32, muestra además el inicio del Decreto Imperial de Baco abajo
  #if SOPORTA_DECRETO
    display.setCursor(0, 55);
    display.println(decretoImperialBaco.substring(0, 21));
  #endif

  display.display();
}

// Escanea el bus I2C buscando una pantalla OLED (0x3C o 0x3D)
byte escanearOLED() {
  byte direcciones[] = {0x3C, 0x3D};
  for (byte i = 0; i < 2; i++) {
    Wire.beginTransmission(direcciones[i]);
    if (Wire.endTransmission() == 0) {
      return direcciones[i];
    }
  }
  return 0; // No hay pantalla OLED conectada
}
