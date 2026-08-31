#!/usr/bin/env python3
"""Genera lecturas dummy en PostgreSQL para demostrar KPIs de patrones temporales.

Uso:
    cd infra
    ./scripts/generate_dummy_data.sh

El script lee las credenciales de .env e inserta lecturas de los ultimos N dias
sin borrar datos existentes.
"""

import os
import random
import sys
from datetime import datetime, timedelta
from pathlib import Path

DAYS_BACK = 14
STEP_SECONDS = 60  # una lectura por minuto


def get_env_var(env_file: Path, key: str) -> str:
    with env_file.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line.startswith(f"{key}="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise ValueError(f"Variable {key} no encontrada en {env_file}")


def alert_for_co2(co2: int) -> str:
    if co2 >= 1500:
        return "CRÍTICO"
    if co2 >= 1000:
        return "REGULAR"
    return "ÓPTIMA"


def generate_readings() -> list[dict]:
    """Genera lecturas con patrones realistas de afluencia y CO2."""
    now = datetime.now().replace(second=0, microsecond=0)
    start = now - timedelta(days=DAYS_BACK)

    readings: list[dict] = []
    current = start

    base_aforo = 5

    while current <= now:
        weekday = current.weekday()  # 0=Lunes, 6=Domingo
        hour = current.hour

        # Patron semanal: mas afluencia entre martes y jueves
        weekly_factor = 1.0
        if weekday in (1, 2, 3):  # martes-jueves
            weekly_factor = 1.6
        elif weekday in (0, 4):  # lunes, viernes
            weekly_factor = 1.2
        elif weekday == 5:  # sabado
            weekly_factor = 0.7
        else:  # domingo
            weekly_factor = 0.4

        # Patron horario: picos 08-10 y 18-20
        hourly_factor = 0.5
        if 8 <= hour <= 10:
            hourly_factor = 2.2
        elif 12 <= hour <= 14:
            hourly_factor = 1.4
        elif 18 <= hour <= 20:
            hourly_factor = 2.0
        elif 22 <= hour <= 23 or 0 <= hour <= 5:
            hourly_factor = 0.2

        # Ruido aleatorio
        noise = random.uniform(0.7, 1.3)

        aforo = max(0, int(round(base_aforo * weekly_factor * hourly_factor * noise)))

        # CO2 correlacionado con aforo, con algo de ruido
        co2_base = 400
        co2 = int(co2_base + aforo * 35 + random.uniform(-50, 80))
        co2 = max(400, min(2200, co2))

        # Eventos esporadicos criticos
        if random.random() < 0.005 and aforo > 15:
            co2 = random.randint(1600, 2100)

        readings.append({
            "timestamp": current.strftime("%Y-%m-%d %H:%M:%S"),
            "aforo_actual": aforo,
            "nivel_co2": co2,
            "alerta": alert_for_co2(co2),
        })

        current += timedelta(seconds=STEP_SECONDS)

    return readings


def write_sql(readings: list[dict], out_file: Path) -> None:
    lines = [
        "-- Datos dummy generados automaticamente para demostracion de KPIs",
        "INSERT INTO lecturas (timestamp, aforo_actual, nivel_co2, alerta) VALUES",
    ]
    values = []
    for r in readings:
        values.append(
            f"('{r['timestamp']}', {r['aforo_actual']}, {r['nivel_co2']}, '{r['alerta']}')"
        )
    lines.append(",\n".join(values) + ";")
    out_file.write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    infra_dir = Path(__file__).resolve().parent.parent
    env_file = infra_dir / ".env"

    if not env_file.exists():
        print(f"Error: no existe {env_file}. Copia .env.example a .env primero.")
        return 1

    try:
        db = get_env_var(env_file, "POSTGRES_DB")
        user = get_env_var(env_file, "POSTGRES_NODERED_USER")
        password = get_env_var(env_file, "POSTGRES_NODERED_PASSWORD")
    except ValueError as e:
        print(f"Error leyendo .env: {e}")
        return 1

    print(f"Generando {DAYS_BACK} dias de lecturas dummy...")
    readings = generate_readings()
    print(f"Total de lecturas a insertar: {len(readings)}")

    sql_file = infra_dir / "scripts" / "dummy_data.sql"
    write_sql(readings, sql_file)
    print(f"SQL generado en: {sql_file}")

    # Escribimos un archivo de credenciales temporal para el wrapper
    creds_file = infra_dir / "scripts" / ".dummy_creds"
    creds_file.write_text(f"{db}\n{user}\n{password}\n", encoding="utf-8")
    print("Credenciales listas para el wrapper.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
