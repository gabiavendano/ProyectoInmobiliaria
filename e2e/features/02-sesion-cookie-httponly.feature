# language: es
# Trazabilidad: HU-04, HU-05  →  tests/02-sesion-cookie-httponly.spec.js
Característica: Sesión segura del personal con cookie HttpOnly
  Como administrador de la inmobiliaria
  Quiero que mi sesión se guarde de forma segura y se mantenga mientras trabajo
  Para no volver a loguearme a cada rato sin exponer mi token a ataques XSS

  Antecedentes:
    Dado que estoy en el catálogo público y no inicié sesión

  @HU-04
  Escenario: Credenciales incorrectas muestran una alerta y no crean sesión
    Cuando ingreso como agente "admin" con una contraseña incorrecta
    Entonces veo una alerta roja de error y sigo fuera del panel
    Y el navegador no guardó ninguna cookie de sesión

  @HU-05
  Escenario: La sesión vive en una cookie HttpOnly y se preserva
    Cuando ingreso con credenciales válidas de administrador
    Entonces entro al Panel de Gestión
    Y el servidor creó la cookie "inmobiliaria_sesion" con HttpOnly y SameSite=Lax
    Y el JavaScript de la página no puede leer el token
    Cuando recargo la página
    Entonces sigo dentro del panel sin volver a loguearme
    Cuando abro el sistema en una pestaña nueva
    Entonces la sesión sigue activa
    Cuando cierro sesión desde el menú de usuario
    Entonces la cookie se elimina y la API responde 401 a /api/auth/me
