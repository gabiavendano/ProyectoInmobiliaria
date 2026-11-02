#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "Falta el archivo .env (copiá .env.example como .env)."
  exit 1
fi
set -a
source .env
set +a

BASE_LOCAL="${BASE_LOCAL:-inmobiliariadelcastillo}"
USUARIO_LOCAL="${USUARIO_LOCAL:-$(whoami)}"
PUERTO_LOCAL="${PUERTO_LOCAL:-5432}"
VOLUMEN="inmobiliaria-del-castillo_pgdata"

if [ -x /opt/homebrew/opt/postgresql@18/bin/pg_dump ]; then
  PG_DUMP=/opt/homebrew/opt/postgresql@18/bin/pg_dump
elif command -v pg_dump >/dev/null 2>&1; then
  PG_DUMP="$(command -v pg_dump)"
else
  echo "No se encontró pg_dump. Instalalo con: brew install postgresql@18"
  exit 1
fi

mkdir -p backups
ARCHIVO="backups/base_local_$(date +%Y%m%d_%H%M%S).dump"

echo "1/6  Copiando la base local '$BASE_LOCAL' (usuario $USUARIO_LOCAL, puerto $PUERTO_LOCAL) con $("$PG_DUMP" --version)"
"$PG_DUMP" -h localhost -p "$PUERTO_LOCAL" -U "$USUARIO_LOCAL" -d "$BASE_LOCAL" -Fc --no-owner --no-privileges -f "$ARCHIVO"
echo "     Copia guardada en $ARCHIVO"

echo "2/6  Deteniendo la API y borrando la base de Docker (solo tenía los datos de ejemplo)"
docker compose stop api
docker compose rm -sf db
docker volume rm -f "$VOLUMEN" >/dev/null

echo "3/6  Levantando PostgreSQL 18 en Docker"
docker compose up -d db
until docker compose exec -T db pg_isready -h 127.0.0.1 -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; do
  sleep 2
done

echo "4/6  Cargando tus datos en la base de Docker"
if ! docker compose exec -T db pg_restore -U "$DB_USER" -d "$DB_NAME" --no-owner --no-privileges < "$ARCHIVO"; then
  echo "     pg_restore terminó con advertencias; revisá los mensajes de arriba."
fi

echo "5/6  Copiando fotos y documentos subidos"
docker compose up -d api
if [ -d backend/uploads ]; then
  docker compose cp backend/uploads/. api:/app/uploads/
  docker compose exec -u root api chown -R spring:spring /app/uploads
fi
docker compose restart api

echo "6/6  Verificación"
docker compose exec -T db psql -U "$DB_USER" -d "$DB_NAME" -c "select (select count(*) from usuarios_autenticacion) as usuarios, (select count(*) from personas) as personas, (select count(*) from propiedades) as propiedades, (select count(*) from contratos_y_operaciones) as contratos;" || true
echo "Listo. Entrá a http://localhost:5173 con tu usuario y contraseña de siempre."
