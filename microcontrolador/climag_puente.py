#!/usr/bin/env python3
"""
puente_climag.py
Puente local WebSocket <-> Puerto Serie (USB) para Clima G (ciberspar/mi-clima).
"""

import asyncio
import glob
import json
import time
import serial
import websockets

HOST = "localhost"
PUERTO_WS = 8765
BAUDRATE = 9600

def detectar_y_conectar_placa():
    puertos = sorted(
        glob.glob("/dev/ttyUSB*")
        + glob.glob("/dev/ttyACM*")
        + glob.glob("/dev/cu.usb*")
    )

    if not puertos:
        print("[!] No se detecto ninguna placa conectada por USB.")
        return None, "NINGUNA"

    puerto = puertos[0]
    print(f"[*] Conectando a {puerto}...")

    try:
        ser = serial.Serial(puerto, BAUDRATE, timeout=1.5)
        time.sleep(2)

        ser.reset_input_buffer()
        ser.write(b"QUIEN_SOS\n")
        respuesta = ser.readline().decode("utf-8", errors="ignore").strip()

        if "ESP32" in respuesta:
            modelo = "ESP32"
        elif "PICO" in respuesta:
            modelo = "PICO"
        else:
            modelo = "UNO"

        print(f"[OK] Placa detectada: {modelo} ({puerto}) | Respuesta: {respuesta}")
        return ser, modelo, respuesta

    except serial.SerialException as e:
        print(f"[ERROR] No se pudo abrir el puerto {puerto}: {e}")
        return None, "ERROR", ""

async def manejar_conexion(websocket):
    print("\n[+] Clima G conectado desde el navegador.")
    ser, modelo, info_hw = detectar_y_conectar_placa()

    if ser:
        await websocket.send(f"Conectado a {modelo}")
    else:
        await websocket.send("Sin placa USB")

    try:
        async for mensaje in websocket:
            if not ser or not ser.is_open:
                ser, modelo, info_hw = detectar_y_conectar_placa()
                if not ser:
                    continue
                await websocket.send(f"Conectado a {modelo}")

            datos = json.loads(mensaje)
            temp = datos.get("temp", 0)
            hum = datos.get("hum", 0)
            alerta = str(datos.get("alerta", "VERDE")).upper()
            fenomeno = str(datos.get("fenomeno", "NORMAL")).upper()
            decreto = str(datos.get("decreto", "")).replace("\n", " ").strip()

            # Trama base: DATA,<TEMP>,<HUM>,<ALERTA>,<FENOMENO>
            if modelo == "ESP32":
                trama = f"DATA,{temp},{hum},{alerta},{fenomeno}|{decreto}\n"
            else:
                trama = f"DATA,{temp},{hum},{alerta},{fenomeno}\n"

            ser.write(trama.encode("utf-8"))
            print(f"-> Enviado a {modelo}: {trama.strip()}")

    except websockets.exceptions.ConnectionClosed:
        print("[-] Navegador desconectado.")
    except Exception as e:
        print(f"[ERROR] {e}")
    finally:
        if ser and ser.is_open:
            ser.close()
            print("[*] Puerto USB liberado.")

async def main():
    print("====================================================")
    print("   PUENTE CLIMA G <-> MICROCONTROLADORES (USB)")
    print("====================================================")
    print(f"Escuchando en ws://{HOST}:{PUERTO_WS}\n")

    async with websockets.serve(manejar_conexion, HOST, PUERTO_WS):
        await asyncio.Future()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nPuente detenido.")
