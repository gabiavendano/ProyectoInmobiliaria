# language: es
# Trazabilidad: HU-09, HU-10  →  tests/04-panel-inquilino-cobranza.spec.js
Característica: Cálculo transparente de la mora en el panel del inquilino
  Como administrador que cobra el alquiler
  Quiero que el panel de Cobranza Inquilino calcule solo la mora de un pago atrasado
  Para cobrar el monto correcto y entregar un recibo sin errores de cálculo

  @HU-09 @HU-10
  Escenario: El alquiler pagado con 7 días de atraso suma la mora diaria correcta
    Dado que soy administrador con sesión iniciada
    Y abro Finanzas y Cobros → "Cobranza Inquilino"
    Y selecciono un alquiler vigente con mora diaria pactada del 0,5 %
    Cuando el vencimiento fue hace 7 días y el inquilino paga hoy
    Entonces el panel muestra 7 días de mora
    Y el interés de mora es 7 × 0,5 % × alquiler del mes
    Y el desglose muestra la mora diaria y la fórmula aplicada
    Y el total a cobrar es alquiler + mora + servicios prorrateados
    Y la vista previa del recibo oficial se genera con esos montos sin registrar el cobro
    Cuando recargo la página
    Entonces sigo logueado y los montos recalculados son idénticos
