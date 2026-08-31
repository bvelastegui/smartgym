#!/usr/bin/env bash
# Genera e inserta datos dummy en PostgreSQL para demostrar los KPIs de patrones.
# Uso:
#   cd infra
#   ./scripts/generate_dummy_data.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ ! -f "$INFRA_DIR/.env" ]; then
    echo "Error: no existe $INFRA_DIR/.env"
    echo "Copia .env.example a .env y rellena las contraseñas primero."
    exit 1
fi

if ! docker compose -f "$INFRA_DIR/docker-compose.yaml" ps | grep -q postgres; then
    echo "Error: el contenedor de PostgreSQL no esta corriendo."
    echo "Ejecuta primero: docker compose up -d"
    exit 1
fi

echo "Generando SQL dummy..."
python3 "$SCRIPT_DIR/generate_dummy_data.py"

# Leemos credenciales generadas por el script Python
mapfile -t CREDS < "$SCRIPT_DIR/.dummy_creds"
DB="${CREDS[0]}"
USER="${CREDS[1]}"
PASS="${CREDS[2]}"

# Limpiamos archivo de credenciales inmediatamente
rm -f "$SCRIPT_DIR/.dummy_creds"

echo "Insertando lecturas en PostgreSQL..."
docker compose -f "$INFRA_DIR/docker-compose.yaml" exec -T \
    -e PGPASSWORD="$PASS" \
    postgres \
    psql -U "$USER" -d "$DB" -v ON_ERROR_STOP=1 \
    < "$SCRIPT_DIR/dummy_data.sql"

echo "Hecho. Datos dummy insertados."
echo "Puedes verificarlos con:"
echo "  docker compose exec postgres psql -U $USER -d $DB -c 'SELECT COUNT(*) FROM lecturas;'"
