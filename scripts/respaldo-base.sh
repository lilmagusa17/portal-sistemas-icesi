#!/usr/bin/env bash
#
# Respaldo de la base de datos.
#
# Pensado para correr desde el programador de tareas del servidor (cron) una
# vez al dia. Se escribe un archivo por dia y se borran los que pasen de
# DIAS_A_GUARDAR, porque un disco lleno de respaldos es un servidor caido.
#
# Uso:
#   DATABASE_URL=postgresql://... ./scripts/respaldo-base.sh [carpeta]
#
# El formato es el propio de Postgres (`-Fc`), no SQL plano: pesa menos, se
# restaura con `pg_restore` y permite sacar una sola tabla sin leer el resto.
#
# Para restaurar:
#   pg_restore --clean --if-exists -d "$DATABASE_URL" respaldo-2026-11-26.dump
#
set -euo pipefail

CARPETA="${1:-${CARPETA_RESPALDOS:-/var/respaldos/plataforma-sistemas}}"
DIAS_A_GUARDAR="${DIAS_A_GUARDAR:-14}"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Falta DATABASE_URL" >&2
  exit 1
fi

mkdir -p "$CARPETA"

ARCHIVO="$CARPETA/respaldo-$(date +%Y-%m-%d).dump"

# A un archivo temporal primero: si pg_dump se corta a mitad, el respaldo de
# ayer sigue entero y no queda un archivo de hoy que parece bueno y no lo es.
PARCIAL="$ARCHIVO.parcial"
trap 'rm -f "$PARCIAL"' EXIT

pg_dump --format=custom --no-owner --no-privileges --file="$PARCIAL" "$DATABASE_URL"
mv "$PARCIAL" "$ARCHIVO"

echo "Respaldo escrito en $ARCHIVO ($(du -h "$ARCHIVO" | cut -f1))"

# Se borran los viejos despues de escribir el nuevo: si la escritura falla, el
# script ya salio por `set -e` y no se toca lo que hay guardado.
BORRADOS=$(find "$CARPETA" -name 'respaldo-*.dump' -type f -mtime "+$DIAS_A_GUARDAR" -print -delete | wc -l)
echo "Respaldos borrados por antiguedad (mas de $DIAS_A_GUARDAR dias): $BORRADOS"

# Una copia en el mismo disco que la base no es un respaldo: si se pierde el
# servidor se pierden las dos. Con RESPALDO_REMOTO se manda a otro lado.
if [[ -n "${RESPALDO_REMOTO:-}" ]]; then
  echo "Copiando a $RESPALDO_REMOTO"
  rclone copy "$ARCHIVO" "$RESPALDO_REMOTO"
fi
