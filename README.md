# Inmobiliaria Del Castillo — Sistema de gestión

Aplicación full-stack para gestión inmobiliaria: clientes, propiedades, contratos
(venta, permuta, alquiler anual y temporario), liquidaciones con mora, finanzas y
rendiciones a propietarios, más un mapa público de propiedades con favoritos.

- **Backend:** Java 25 · Spring Boot 4 · Spring Security (JWT) · JPA · PostgreSQL
- **Frontend:** React 19 · Vite · Bootstrap · Leaflet

## Puesta en marcha

### 1. Base de datos
Crear una base PostgreSQL llamada `inmobiliariadelcastillo`.

### 2. Configuración local del backend
Copiá `backend/src/main/resources/application-local.properties.example` como
`application-local.properties` (esa copia **no se sube a git**) y completá:

```properties
spring.datasource.username=tu_usuario
spring.datasource.password=tu_clave
jwt.secret=una_cadena_aleatoria_de_48_caracteres_o_mas   # openssl rand -base64 48
# app.seed.admin-password=UnaClaveFuerte123              # opcional
```

En producción se usan variables de entorno en lugar de ese archivo:
`DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`,
`SPRING_PROFILES_ACTIVE=prod`, `ADMIN_INITIAL_PASSWORD`.

### 3. Backend
```bash
cd backend
./mvnw test                    # corre los tests
./mvnw spring-boot:run         # http://localhost:8080
```
En el **primer arranque** con base vacía se crea el usuario `admin` y datos de ejemplo.
Si no definiste `ADMIN_INITIAL_PASSWORD`, la contraseña inicial aparece **una sola vez** en el log.

### 4. Frontend
```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

### 5. Publicar en un servidor
- **Frontend:** antes de `npm run build`, creá `frontend/.env.production` (hay un modelo en `.env.example`) con
  `VITE_API_URL=https://tu-api.com` (la dirección pública del backend, sin `/api`).
- **Backend:** definí `CORS_ALLOWED_ORIGINS=https://tu-sitio.com` (el CORS se configura una sola vez, en `SecurityConfig`).
- El límite de intentos de login usa la IP de la conexión: si el backend queda detrás de un proxy (nginx, etc.),
  configurá el proxy para que Spring reciba la IP real (`server.forward-headers-strategy=native`).
- Las fotos y PDF subidos viven en `backend/uploads/` (no van a git): incluilos en tus respaldos.

## Sesión y seguridad

- El token de sesión (JWT, librería jjwt 0.12) viaja en una **cookie HttpOnly** (`inmobiliaria_sesion`): el JavaScript de la página no puede leerlo, así que un ataque XSS no puede robarlo. El navegador solo guarda una marca "hay sesión" que no es un secreto.
- Defensa CSRF: los pedidos que modifican datos con cookie deben llevar el header `X-Requested-With` y venir de un origen listado en `CORS_ALLOWED_ORIGINS`. El frontend ya lo hace solo.
- `COOKIE_SECURE` (por defecto `true`, exige HTTPS) y `COOKIE_SAMESITE` (`Lax`; usar `None` si el frontend y la API están en dominios distintos). En desarrollo local, `application-local.properties` ya pone `app.cookie.secure=false`.
- `POST /api/auth/logout` borra la cookie. Las herramientas que no son el navegador pueden seguir usando `Authorization: Bearer <token>`, pero el login ya no devuelve el token en el cuerpo.

## Roles y permisos

| Rol | Puede |
|---|---|
| Sin login | Ver el mapa público (`/api/propiedades/publicas`, sin datos del propietario), registrarse e iniciar sesión |
| `CLIENTE` | Lo anterior + sus propios favoritos |
| `AGENTE` | Todo el backoffice: personas, propiedades, contratos, finanzas, rendiciones, documentos |
| `ADMIN` | Todo lo del agente + crear usuarios AGENTE/ADMIN (`POST /api/auth/register` con `rol`) y administrar usuarios Firebase |

`/api/auth/register` **siempre** crea clientes salvo que quien llama sea un ADMIN autenticado.

## Reglas de negocio principales

- Antes de crear un contrato se validan: estado BCRA (solo situación 1), inhibición
  judicial (inquilino/comprador **y** propietario), legajo de la propiedad (escritura e informe de dominio)
  y que la propiedad esté **Disponible**.
- Locaciones anuales en pesos exigen índice (ICL/IPC) y frecuencia de ajuste. No aplica a ventas,
  permutas, alquileres temporarios ni contratos en USD. *(Verificá este criterio legal con tu docente.)*
- Compraventa deja la propiedad **Reservada**; al cerrar la venta pasa a **Vendida** y cambia el propietario.
  Alquiler → **Alquilada**. Rescindir devuelve la propiedad a **Disponible**.
  Solo se puede cerrar/rescindir un contrato **Vigente**.
- Liquidación mensual: `mora = días de atraso × interés diario × canon base`; la comisión se calcula sobre el canon
  (se divide a la mitad si hay co-corretaje). Sin fecha de pago real no hay mora. No se puede liquidar dos veces el mismo mes.

## Base de datos y migraciones (Flyway)

- Los cambios de esquema que Hibernate no resuelve solo (contador de recibos, índices, tablas nuevas, columnas más largas)
  viven en `backend/src/main/resources/db/migration/V<n>__descripcion.sql` y se aplican en orden al arrancar.
  Nunca se edita una migración ya aplicada: se agrega una nueva (`V4__...`).
- **Desarrollo** (perfil `local`, el de por defecto): `ddl-auto=update` sigue creando las tablas nuevas y, además, corren las
  clases `Migracion*` de `config/` que corrigen restricciones viejas. Una base que ya existía se toma como versión 1 de Flyway
  (`baseline-on-migrate`) y sigue desde la V2.
- **Producción** (`SPRING_PROFILES_ACTIVE=prod`): `ddl-auto=validate` (Hibernate solo verifica), sin datos de ejemplo, cookie `secure`
  y las clases `Migracion*` desactivadas: el esquema lo maneja únicamente Flyway.
- **Primera vez en una base de producción vacía** hace falta el esquema base como `V1__baseline.sql`. Se genera una sola vez desde tu
  base de desarrollo ya al día: `pg_dump --schema-only --no-owner --no-privileges inmobiliariadelcastillo > V1__baseline.sql`
  y se copia a `db/migration/`. (Si la base de producción ya existe con datos, no hace falta: se toma como versión 1.)

## Recibos, sesión y seguimiento de leads

- **Recibos:** el número correlativo (`0001-00000023`) sale de la tabla `contadores_numeracion`, bloqueada con `SELECT ... FOR UPDATE`
  dentro de la transacción del cobro. Dos cobros simultáneos hacen cola; si un cobro falla, su número vuelve a quedar libre.
  Además `numero_recibo` tiene un índice único como red de seguridad.
- **Cierre de sesión:** `POST /api/auth/logout` anota el identificador (`jti`) del token en `tokens_revocados` y el filtro de seguridad
  lo rechaza desde ese momento, aunque la firma siga siendo válida. Una tarea diaria borra los ya vencidos.
- **Cobros:** `POST /api/finanzas/cobranza/contratos/{id}/cobro` recibe un `CobroRequest` (solo los campos permitidos, validados con `@Valid`);
  recibo, mora, comisión y neto los calcula el servidor.
- **Seguimiento comercial de consultas** (`/api/consultas/**`, solo AGENTE/ADMIN): etapas Nueva → Contactada → Visita agendada →
  En negociación → Ganada / Descartada; historial de contactos (llamada, WhatsApp, email, visita, nota) que no se edita ni se borra;
  agenda de visitas y recordatorios con aviso de vencidos en el panel de Leads web. Agendar una visita pasa la consulta a "Visita agendada".

## Pendientes conocidos

- Los listados (`GET /api/personas`, `/api/propiedades`, `/api/contratos`, etc.) devuelven todo y el frontend pagina en el navegador;
  con miles de registros conviene paginar en el servidor.
- `spring.jpa.open-in-view=true` se mantiene porque varios endpoints serializan entidades con relaciones LAZY; se podrá apagar cuando
  esas respuestas pasen a DTOs.
- Las entidades `Propiedad`, `Persona` y `ContratoOperacion` todavía se reciben directamente en sus endpoints (los servicios deciden qué campos
  se copian; en contratos, el estado y el usuario responsable son solo de lectura para el navegador). El cobro ya usa DTO.
- Borrado físico (no lógico) en propiedades, movimientos y rendiciones.
- Firebase es opcional y está desactivado por defecto.
