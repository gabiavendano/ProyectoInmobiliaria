# language: es
# Trazabilidad: HU-06, HU-07, HU-08, HU-10  →  tests/03-simulador-contrato-mora.spec.js
Característica: Simulación de contrato de alquiler y mora diaria
  Como administrador de la inmobiliaria
  Quiero simular un contrato de alquiler con días de retraso
  Para mostrarle al inquilino y al propietario un desglose claro y transparente de la mora

  # Regla de negocio: Mora = días de atraso × tasa diaria (0,5 %) × canon base, redondeada a 2 decimales
  # Regla de negocio: Los honorarios de administración se calculan sobre el canon, nunca sobre la mora

  Antecedentes:
    Dado que soy administrador con sesión iniciada (cookie HttpOnly)
    Y abro Finanzas y Cobros → "Simulador Contrato y Mora"

  @HU-06 @HU-07 @HU-10
  Esquema del escenario: Pago con <dias> días de retraso sobre un canon de $ 420.000
    Cuando cargo canon $ 420.000, mora diaria 0,5 % y <dias> días de retraso
    Y presiono "Generar simulación"
    Entonces veo la mora por día de $ 2.100,00
    Y la mora total es <mora>
    Y la tabla día por día tiene <dias> filas y el último acumulado es <mora>
    Y el total a pagar por el inquilino es <total>
    Y los honorarios son $ 42.000,00 y el neto al propietario es <neto>

    Ejemplos:
      | dias | mora          | total          | neto           |
      | 0    | $ 0,00        | $ 420.000,00   | $ 378.000,00   |
      | 5    | $ 10.500,00   | $ 430.500,00   | $ 388.500,00   |
      | 10   | $ 21.000,00   | $ 441.000,00   | $ 399.000,00   |
      | 30   | $ 63.000,00   | $ 483.000,00   | $ 441.000,00   |

  @HU-08
  Escenario: Datos inválidos muestran alerta roja y bloquean la simulación
    Cuando dejo el canon vacío
    Entonces veo la alerta "El canon mensual debe ser mayor a cero" y el botón queda deshabilitado
    Cuando cargo 400 días de retraso
    Entonces el sistema rechaza los días fuera de rango (0 a 365)
    Cuando cargo una tasa de mora del 150 %
    Entonces el sistema rechaza la tasa fuera de rango
    Cuando corrijo la tasa a 0,5 %
    Entonces la alerta desaparece y puedo generar la simulación
