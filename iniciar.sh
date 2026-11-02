#!/bin/bash
# Inicia TODO el proyecto: backend (Spring Boot) + frontend (Vite) con un solo comando.
#
# Uso:
#   ./iniciar.sh              -> ./mvnw clean spring-boot:run  +  npm run dev
#   ./iniciar.sh --sin-clean  -> arranca el backend sin "clean" (más rápido)
#   Ctrl+C                    -> detiene backend y frontend juntos
#
# Para usarlo desde el celular está ./abrir_en_celular.sh

cd "$(dirname "$0")" || exit 1
RAIZ="$(pwd)"

BACKEND_PORT=8080
FRONTEND_PORT=5173
LOCAL_PROPS="backend/src/main/resources/application-local.properties"

ROJO=$'\033[31m'; VERDE=$'\033[32m'; AMARILLO=$'\033[33m'; AZUL=$'\033[36m'; FIN=$'\033[0m'
ok()    { echo "${VERDE}✔${FIN} $*"; }
aviso() { echo "${AMARILLO}⚠${FIN} $*"; }
error() { echo "${ROJO}✘ $*${FIN}"; }

GOAL="clean spring-boot:run"
[ "$1" = "--sin-clean" ] && GOAL="spring-boot:run"

# ── 1. Verificaciones previas ────────────────────────────────────────────────
echo "${AZUL}Verificando requisitos...${FIN}"
FALLO=0

if command -v java >/dev/null 2>&1; then
  JAVA_VERSION=$(java -version 2>&1 | sed -n 's/.*version "\([^"]*\)".*/\1/p' | head -n 1)
  JAVA_MAJOR=$(printf '%s\n' "$JAVA_VERSION" | sed -E 's/^([0-9]+).*/\1/')
  case "$JAVA_MAJOR" in
    ''|*[!0-9]*) error "No pude determinar la versión de Java. Se requiere JDK 25 o superior."; FALLO=1 ;;
    *) [ "$JAVA_MAJOR" -ge 25 ] || { error "Se requiere JDK 25 o superior (detectado: Java $JAVA_VERSION)."; FALLO=1; } ;;
  esac
else
  error "No encuentro Java (hace falta JDK 25 o superior)."
  FALLO=1
fi
command -v node >/dev/null 2>&1 || { error "No encuentro Node.js."; FALLO=1; }
command -v npm  >/dev/null 2>&1 || { error "No encuentro npm."; FALLO=1; }

# El backend se niega a arrancar sin JWT_SECRET de 32+ caracteres (JwtProvider.validarSecreto)
if [ ! -f "$LOCAL_PROPS" ] && [ -z "$JWT_SECRET" ]; then
  error "Falta $LOCAL_PROPS (y no hay variable JWT_SECRET)."
  echo "   Crealo así:"
  echo "     cp ${LOCAL_PROPS}.example $LOCAL_PROPS"
  echo "   y completá jwt.secret (openssl rand -base64 48) y spring.datasource.password."
  FALLO=1
elif [ -f "$LOCAL_PROPS" ] && grep -q "CAMBIAR" "$LOCAL_PROPS"; then
  aviso "$LOCAL_PROPS todavía tiene valores 'CAMBIAR'. Completalos o el backend va a fallar."
fi

# Puertos libres
for P in $BACKEND_PORT $FRONTEND_PORT; do
  if lsof -iTCP:"$P" -sTCP:LISTEN -t >/dev/null 2>&1; then
    error "El puerto $P ya está en uso (¿quedó otra instancia corriendo?)."
    echo "   Ver qué lo usa:  lsof -iTCP:$P -sTCP:LISTEN"
    FALLO=1
  fi
done

# PostgreSQL (solo aviso: puede estar en otro host según DB_URL)
if command -v pg_isready >/dev/null 2>&1; then
  pg_isready -q -h localhost -p 5432 || aviso "PostgreSQL no responde en localhost:5432. Iniciá Postgres y asegurate de que exista la base 'inmobiliariadelcastillo'."
else
  aviso "No pude comprobar PostgreSQL (pg_isready no está instalado). Verificá que esté corriendo."
fi

[ "$FALLO" -ne 0 ] && { echo; error "Corregí lo anterior y volvé a ejecutar ./iniciar.sh"; exit 1; }

# Dependencias del frontend
if [ ! -d frontend/node_modules ]; then
  echo "${AZUL}Instalando dependencias del frontend (primera vez)...${FIN}"
  ( cd frontend && npm install ) || { error "Falló npm install."; exit 1; }
fi

# ── 2. Apagado limpio con Ctrl+C ─────────────────────────────────────────────
limpiar() {
  trap - INT TERM EXIT
  echo ""
  echo "${AMARILLO}Deteniendo backend y frontend...${FIN}"
  kill 0 2>/dev/null
  exit 0
}
trap limpiar INT TERM EXIT

# ── 3. Arranque ──────────────────────────────────────────────────────────────
echo "${AZUL}Iniciando backend (./mvnw $GOAL)...${FIN}"
( cd backend && ./mvnw $GOAL ) 2>&1 | awk -v p="${AZUL}[backend]${FIN} " '{ print p $0; fflush() }' &
BACK_PID=$!

echo "${AZUL}Iniciando frontend (npm run dev)...${FIN}"
( cd frontend && npm run dev -- --port $FRONTEND_PORT --strictPort ) 2>&1 | awk -v p="${VERDE}[frontend]${FIN} " '{ print p $0; fflush() }' &
FRONT_PID=$!

# ── 4. Avisar cuando esté todo listo y abrir el navegador ────────────────────
(
  for i in $(seq 1 120); do
    if curl -s -o /dev/null "http://localhost:$BACKEND_PORT" 2>/dev/null; then B=1; fi
    if curl -s -o /dev/null "http://localhost:$FRONTEND_PORT" 2>/dev/null; then F=1; fi
    if [ "$B" = 1 ] && [ "$F" = 1 ]; then
      echo ""
      echo "${VERDE}==============================================================${FIN}"
      echo "${VERDE}  Todo listo${FIN}"
      echo "  Frontend:  http://localhost:$FRONTEND_PORT"
      echo "  Backend:   http://localhost:$BACKEND_PORT"
      echo "  Ctrl+C detiene todo."
      echo "${VERDE}==============================================================${FIN}"
      command -v open >/dev/null 2>&1 && open "http://localhost:$FRONTEND_PORT"
      exit 0
    fi
    sleep 1
  done
  echo "${AMARILLO}⚠ Pasaron 2 minutos y algo todavía no responde. Revisá los mensajes [backend] / [frontend] de arriba.${FIN}"
) &

# ── 5. Si uno de los dos se cae, frenar todo ─────────────────────────────────
while true; do
  if ! kill -0 "$BACK_PID" 2>/dev/null; then
    error "El backend se detuvo. Revisá el error en las líneas [backend] de arriba."
    exit 1
  fi
  if ! kill -0 "$FRONT_PID" 2>/dev/null; then
    error "El frontend se detuvo. Revisá el error en las líneas [frontend] de arriba."
    exit 1
  fi
  sleep 2
done
