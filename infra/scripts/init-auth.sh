#!/usr/bin/env bash
# Genera los archivos de autenticación necesarios para Mosquitto y Node-RED.
# Lee las contraseñas en texto plano desde .env y produce hashes seguros.
# Uso:
#   cd infra
#   cp .env.example .env
#   # editar .env con tus contraseñas
#   ./scripts/init-auth.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$INFRA_DIR/.env"

if [ ! -f "$ENV_FILE" ]; then
    echo "Error: no existe $ENV_FILE"
    echo "Copia .env.example a .env y rellena las contraseñas primero."
    exit 1
fi

# Lee una variable de .env sin ejecutar expansiones de shell.
get_env_var() {
    local key="$1"
    grep -E "^\s*${key}=" "$ENV_FILE" | tail -n 1 | cut -d '=' -f 2- | sed -E "s/^['\"]//; s/['\"]$//"
}

MQTT_USER=$(get_env_var "MQTT_USER")
MQTT_PASS=$(get_env_var "MQTT_PASS")
NODERED_ADMIN_PASS=$(get_env_var "NODERED_ADMIN_PASS")
NODERED_API_PASS=$(get_env_var "NODERED_API_PASS")

if [ -z "$MQTT_USER" ]; then
    echo "Error: MQTT_USER no está definido o está vacío en $ENV_FILE"
    exit 1
fi

if [ -z "$MQTT_PASS" ]; then
    echo "Error: MQTT_PASS no está definido o está vacío en $ENV_FILE"
    echo "Asegúrate de haber copiado .env.example a .env y de haber rellenado las contraseñas."
    exit 1
fi

if [ -z "$NODERED_ADMIN_PASS" ] || [ -z "$NODERED_API_PASS" ]; then
    echo "Error: NODERED_ADMIN_PASS y NODERED_API_PASS deben estar definidos en $ENV_FILE"
    exit 1
fi

echo "Generando passwd de Mosquitto para el usuario '$MQTT_USER'..."

# mosquitto_passwd requiere introducir la contraseña dos veces por stdin.
printf '%s\n%s\n' "$MQTT_PASS" "$MQTT_PASS" | docker run --rm -i \
    -v "$INFRA_DIR/mosquitto/config:/mosquitto/config" \
    eclipse-mosquitto:2 \
    mosquitto_passwd -c /mosquitto/config/passwd "$MQTT_USER"

# El contenedor de Mosquitto corre como usuario 'mosquitto' y necesita leer el archivo.
chmod 644 "$INFRA_DIR/mosquitto/config/passwd"

echo "Generando hash bcrypt para Node-RED admin..."
ADMIN_HASH=$(printf '%s' "$NODERED_ADMIN_PASS" | docker run --rm -i --entrypoint node-red-admin nodered/node-red:latest hash-pw)
# Normaliza el prefijo a $2a$ para máxima compatibilidad con bcryptjs.
ADMIN_HASH=${ADMIN_HASH/\$2y\$/$2a$}

echo "Generando hash bcrypt para Node-RED API..."
API_HASH=$(printf '%s' "$NODERED_API_PASS" | docker run --rm -i --entrypoint node-red-admin nodered/node-red:latest hash-pw)
API_HASH=${API_HASH/\$2y\$/$2a$}

if [ -z "$ADMIN_HASH" ] || [ -z "$API_HASH" ]; then
    echo "Error: no se pudo generar alguno de los hashes de Node-RED."
    exit 1
fi

echo "Actualizando $ENV_FILE..."

set_env_var() {
    local key="$1"
    local value="$2"
    local tmp_file="$ENV_FILE.tmp"

    if grep -qE "^\s*${key}=" "$ENV_FILE"; then
        grep -vE "^\s*${key}=" "$ENV_FILE" > "$tmp_file"
    else
        cp "$ENV_FILE" "$tmp_file"
    fi

    echo "${key}=${value}" >> "$tmp_file"
    mv "$tmp_file" "$ENV_FILE"
}

set_env_var "NODERED_ADMIN_PASS_HASH" "$ADMIN_HASH"
set_env_var "NODERED_API_PASS_HASH" "$API_HASH"

echo ""
echo "Hecho. Credenciales generadas:"
echo "  - mosquitto/config/passwd"
echo "  - NODERED_ADMIN_PASS_HASH en .env"
echo "  - NODERED_API_PASS_HASH en .env"
echo ""
echo "Puedes ahora ejecutar: docker compose up -d"
