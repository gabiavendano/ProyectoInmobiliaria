export const MONEDAS = [
  { codigo: "ARS", simbolo: "$",    nombre: "Pesos",   plural: "pesos",   pdf: "Pesos (ARS)" },
  { codigo: "USD", simbolo: "U$S",  nombre: "Dólares", plural: "dólares", pdf: "Dólares (USD)" },
  { codigo: "EUR", simbolo: "€",    nombre: "Euros",   plural: "euros",   pdf: "Euros (EUR)" },
];

const POR_CODIGO = Object.fromEntries(MONEDAS.map((m) => [m.codigo, m]));

export const normalizarMoneda = (c) => (POR_CODIGO[c] ? c : "ARS");

export const simboloMoneda = (c) => POR_CODIGO[normalizarMoneda(c)].simbolo;

export const nombreMoneda = (c) => POR_CODIGO[normalizarMoneda(c)].nombre;

export const nombreMonedaPlural = (c) => POR_CODIGO[normalizarMoneda(c)].plural;

export const textoMonedaPdf = (c) => POR_CODIGO[normalizarMoneda(c)].pdf;

export const monedaDeContrato = (c) => normalizarMoneda(c?.alqCanonMoneda || c?.monedaOperacion);
