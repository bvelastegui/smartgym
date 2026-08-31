# Smart Gym

Smart Gym es un proyecto académico de redes IoT para supervisar el aforo y la calidad del aire de un gimnasio en tiempo real. La solución integra un nodo de borde ESP32, una puerta de enlace fog en Python, servicios locales con Docker y una aplicación móvil desarrollada con React Native y Expo.

El sistema registra entradas y salidas, estima el nivel de CO2, activa automáticamente la ventilación cuando se supera el umbral configurado y presenta información en vivo e histórica para apoyar decisiones operativas.

## Arquitectura

```text
Sensores y actuadores
        │
        ▼
ESP32 con PlatformIO
        │ CSV por puerto serie
        ▼
Gateway fog en Python
        │ MQTT
        ▼
Mosquitto ──► Node-RED ──► PostgreSQL
                    │
                    ├── WebSocket en tiempo real
                    └── API REST de históricos
                              │
                              ▼
                    Aplicación Smart Gym
```

## Componentes

### Firmware ESP32

El firmware se encuentra en `src/main.cpp` y utiliza el framework Arduino mediante PlatformIO.

Funciones principales:

- Cuenta personas con dos sensores ultrasónicos.
- Simula el nivel de CO2 mediante un potenciómetro.
- Abre un servomotor y enciende un LED cuando el CO2 supera 1000 ppm.
- Muestra información en una pantalla OLED SSD1306.
- Envía lecturas `aforo,co2` por el puerto serie cada segundo.

Asignación de pines:

| Componente | Pines |
| --- | --- |
| Sensor de entrada | TRIG 13, ECHO 12 |
| Sensor de salida | TRIG 14, ECHO 27 |
| Potenciómetro | GPIO 34 |
| Servomotor | GPIO 15 |
| LED | GPIO 2 |
| OLED I2C | SDA 21, SCL 22 |

### Gateway fog

`python/main.py` conecta el puerto serie del ESP32 con el broker MQTT. Procesa cada lectura, clasifica la calidad del aire y publica un mensaje JSON en el tema `edificio/planta1/sensores`.

Variables disponibles:

| Variable | Valor predeterminado |
| --- | --- |
| `PUERTO_SERIAL` | `rfc2217://localhost:4000` |
| `BAUDIOS` | `115200` |
| `MQTT_BROKER` | `localhost` |
| `MQTT_PORT` | `11883` |
| `MQTT_TOPIC` | `edificio/planta1/sensores` |
| `MQTT_USER` | Sin valor |
| `MQTT_PASS` | Sin valor |

### Infraestructura

La carpeta `infra/` contiene un entorno de Docker Compose con:

- Mosquitto como broker MQTT autenticado.
- Node-RED para procesar mensajes, persistir lecturas y publicar servicios.
- PostgreSQL para almacenar el histórico.

Node-RED expone:

| Servicio | Ruta |
| --- | --- |
| Datos en vivo | WebSocket `/ws/estado` |
| Histórico | `GET /api/historico` |
| Resumen | `GET /api/resumen` |

### Aplicación móvil

La aplicación está en `mobil/redes-iot/` y utiliza React Native, Expo Router y TypeScript.

Incluye:

- Dashboard de aforo y CO2 en tiempo real.
- Estado de conexión y alertas operativas.
- Indicadores y gráficos históricos adaptables.
- Patrones de afluencia por día y hora.
- Credenciales configurables para acceder a la API.
- Notificaciones locales ante niveles críticos de CO2.

El servidor no se configura desde la interfaz. Se define internamente al compilar la aplicación:

```env
EXPO_PUBLIC_SERVER_URL=https://smartgym.example.com
```

La aplicación deriva automáticamente las direcciones HTTPS y WebSocket. Esta variable es pública y no debe contener contraseñas ni otros secretos.

## Requisitos

- PlatformIO Core o la extensión de PlatformIO para Visual Studio Code.
- Python 3 con `pip`.
- Docker y Docker Compose.
- Node.js y npm.
- Un ESP32 físico o el simulador Wokwi.

## Puesta en marcha

### 1. Compilar el firmware

```bash
pio run
```

Para cargarlo en un ESP32:

```bash
pio run --target upload
pio device monitor --baud 115200
```

Para utilizar Wokwi, compile primero el firmware y luego abra `diagram.json` en Wokwi o inicie la simulación con Wokwi CLI. El puerto serie simulado está disponible en `rfc2217://localhost:4000`.

### 2. Iniciar la infraestructura

```bash
cd infra
cp .env.example .env
```

Complete las contraseñas en `infra/.env` y genere la configuración de autenticación:

```bash
./scripts/init-auth.sh
docker compose up -d
```

Puertos expuestos de forma predeterminada:

| Servicio | Puerto |
| --- | --- |
| Mosquitto MQTT | `11883` |
| Mosquitto WebSocket | `19001` |
| Node-RED | `11880` |

### 3. Ejecutar el gateway fog

```bash
python -m venv python/.venv
source python/.venv/bin/activate
pip install -r requirements.txt
python python/main.py
```

Configure las credenciales MQTT cuando el broker requiera autenticación:

```bash
export MQTT_USER=iot_user
export MQTT_PASS=su_contraseña
python python/main.py
```

### 4. Ejecutar la aplicación

```bash
cd mobil/redes-iot
cp .env.example .env
npm install
npm start
```

También puede iniciar una plataforma específica:

```bash
npm run android
npm run ios
npm run web
```

Para comprobar los tipos:

```bash
npx tsc --noEmit
```

## Datos de demostración

Con la infraestructura activa, puede generar lecturas históricas para los últimos 14 días:

```bash
./infra/scripts/generate_dummy_data.sh
```

## Seguridad

- No confirme archivos `.env`, contraseñas, sesiones ni archivos de credenciales.
- Las rutas REST de Node-RED requieren autenticación básica.
- Mosquitto tiene acceso anónimo deshabilitado.
- PostgreSQL no se expone directamente al host.
- `EXPO_PUBLIC_SERVER_URL` puede incluirse en el binario y no debe contener secretos.

## Estructura del repositorio

```text
.
├── src/                 Firmware del ESP32
├── python/              Gateway fog serie a MQTT
├── infra/               Mosquitto, Node-RED y PostgreSQL
├── mobil/redes-iot/     Aplicación React Native y Expo
├── diagram.json         Circuito para Wokwi
├── platformio.ini       Configuración de PlatformIO
└── wokwi.toml           Configuración del simulador
```

## Contexto académico

Este repositorio corresponde al proyecto final de una asignatura de Redes IoT. Su objetivo es demostrar una arquitectura completa de borde, fog, mensajería, persistencia y visualización aplicada al monitoreo de un gimnasio inteligente.
