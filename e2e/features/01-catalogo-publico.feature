# language: es
# Trazabilidad: HU-01, HU-02, HU-03  →  tests/01-catalogo-publico.spec.js
Característica: Búsqueda y filtrado en el catálogo público
  Como visitante interesado en una propiedad de Villa Carlos Paz
  Quiero filtrar el catálogo público por operación, zona y precio
  Para encontrar rápidamente solo las propiedades que me sirven

  Antecedentes:
    Dado que soy un visitante en el catálogo público de Inmobiliaria Del Castillo
    Y veo el listado completo de propiedades publicadas

  @HU-01
  Escenario: Filtrar por tipo de operación «Venta»
    Cuando elijo la operación "Venta" en el buscador
    Entonces el listado muestra solo las propiedades que se ofrecen en venta
    Y la cantidad informada coincide con las propiedades en venta publicadas

  @HU-02
  Escenario: Filtrar por zona y rango de precio en dólares
    Cuando elijo la zona "Centro"
    Y abro "Filtros" y cargo un precio entre US$ 43.200 y US$ 132.000
    Entonces veo solo propiedades de la zona "Centro"
    Y el precio de cada tarjeta está dentro del rango elegido

  @HU-03
  Escenario: Búsqueda sin coincidencias y limpieza de filtros
    Cuando busco propiedades de más de US$ 999.999.999
    Entonces el sistema me informa "No se encontraron resultados"
    Cuando presiono "Limpiar"
    Entonces vuelvo a ver todas las propiedades publicadas
