import os
import serial
import json
from datetime import datetime
import time
import paho.mqtt.client as mqtt

PUERTO_SERIAL = os.getenv("PUERTO_SERIAL", "rfc2217://localhost:4000")
BAUDIOS = int(os.getenv("BAUDIOS", "115200"))

MQTT_BROKER = os.getenv("MQTT_BROKER", "localhost")
# Puerto 11883 es el puerto expuesto por defecto en infra/docker-compose.yaml.
# Usar 1883 solo si el broker corre nativo en el host.
MQTT_PORT = int(os.getenv("MQTT_PORT", "11883"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC", "edificio/planta1/sensores")
MQTT_USER = os.getenv("MQTT_USER", "")
MQTT_PASS = os.getenv("MQTT_PASS", "")

publicaciones_pendientes = set()
cliente_conectado = False


def on_connect(client, userdata, connect_flags, reason_code, properties):
    global cliente_conectado
    if reason_code == 0:
        cliente_conectado = True
        print(f"[OK] Conectado al Broker MQTT en {MQTT_BROKER}:{MQTT_PORT}")
    else:
        cliente_conectado = False
        print(f"[ERROR] Conexión MQTT rechazada. Código: {reason_code} ({mqtt.error_string(reason_code)})")


def on_disconnect(client, userdata, disconnect_flags, reason_code, properties):
    global cliente_conectado
    cliente_conectado = False
    if reason_code != 0:
        print(f"[WARN] Desconectado del broker MQTT. Código: {reason_code} ({mqtt.error_string(reason_code)})")


def on_publish(client, userdata, mid, reason_code, properties):
    if mid in publicaciones_pendientes:
        publicaciones_pendientes.discard(mid)
        if reason_code == 0:
            print(f"[OK] Broker confirmó recepción (PUBACK) para mensaje {mid}")
        else:
            print(f"[WARN] Broker rechazó mensaje {mid}. Código: {reason_code}")


mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="GatewayFog_Python")
mqtt_client.on_connect = on_connect
mqtt_client.on_disconnect = on_disconnect
mqtt_client.on_publish = on_publish

if MQTT_USER:
    mqtt_client.username_pw_set(MQTT_USER, MQTT_PASS)


def clasificar_calidad_aire(co2):
    """Función analítica en el Fog para evaluar el aire"""
    if co2 >= 1000:
        return "CRÍTICO - EMERGENCIA"
    elif co2 >= 800:
        return "MALA VENTILACIÓN"
    return "ÓPTIMA"


print("--- Iniciando Nodo Fog ---")

try:
    mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
    mqtt_client.loop_start()
except Exception as e:
    print(f"[ERROR] No se pudo iniciar conexión MQTT. ¿Está corriendo el contenedor Docker? Detalle: {e}")
    exit()

# Esperar un momento a que el handshake MQTT complete
time.sleep(1)
if not cliente_conectado:
    print("[ERROR] No se confirmó la conexión MQTT. Revisa credenciales y puerto.")
    exit()

try:
    conexion = serial.serial_for_url(PUERTO_SERIAL, baudrate=BAUDIOS, timeout=3)
    print(f"[OK] Conectado al ESP32 en {PUERTO_SERIAL}")
    print("Escuchando datos de Aforo y CO2...\n")
except Exception as e:
    print(f"[ERROR] No se conectó al Serial. ¿Wokwi CLI está ejecutándose? Detalle: {e}")
    mqtt_client.loop_stop()
    mqtt_client.disconnect()
    exit()

while True:
    try:
        datos = conexion.readline()
        linea = datos.decode("utf-8", errors="replace").strip()

        if not linea or "Smart" in linea:
            continue

        partes = linea.split(",")
        if len(partes) != 2:
            continue

        aforo = int(partes[0])
        co2 = int(partes[1])

        if aforo < 0 or not (400 <= co2 <= 2500):
            continue

        estado_aire = clasificar_calidad_aire(co2)
        ahora = datetime.now()

        payload_json = {
            "timestamp": ahora.strftime("%Y-%m-%d %H:%M:%S"),
            "aforo_actual": aforo,
            "nivel_co2": co2,
            "alerta": estado_aire
        }

        formato_json = json.dumps(payload_json)

        if not cliente_conectado:
            print("[WARN] MQTT desconectado. Reintentando conexión...")
            time.sleep(1)
            continue

        info = mqtt_client.publish(MQTT_TOPIC, formato_json, qos=1)
        publicaciones_pendientes.add(info.mid)

        print(f"-> Enviado a '{MQTT_TOPIC}' (mid={info.mid}): {formato_json}")

        # Dar tiempo al PUBACK (QoS 1) sin bloquear demasiado
        info.wait_for_publish(timeout=2.0)

    except ValueError:
        continue  # Ignora tramas corruptas
    except KeyboardInterrupt:
        print("\nCerrando conexiones...")
        mqtt_client.loop_stop()
        mqtt_client.disconnect()
        conexion.close()
        break
    except Exception as e:
        print(f"Error inesperado: {e}")
        time.sleep(1)
