export const OPERACIONES = [
  ["Venta", "Venta"],
  ["AlquilerPermanente", "Alquiler Anual"],
  ["AlquilerTemporario", "Alquiler Temporario"],
  ["Permuta", "Permuta"],
];

export const TIPOS_INMUEBLE = [
  ["Casa", "Casa"],
  ["Departamento", "Departamento"],
  ["Terreno", "Terreno"],
  ["Local", "Local"],
  ["Oficina", "Oficina"],
  ["Cabana", "Cabaña"],
  ["Galpan", "Galpón"],
];

const MAPA_OP = Object.fromEntries(OPERACIONES);
const MAPA_TIPO = Object.fromEntries(TIPOS_INMUEBLE);

export const etiquetaOperacion = (v) => MAPA_OP[v] || v || "";
export const operacionesDe = (p) => {
  const out = [];
  if (p?.tipoOperacion) out.push(p.tipoOperacion);
  (p?.operacionesAdicionales || []).forEach(o => { if (o && !out.includes(o)) out.push(o); });
  return out;
};
export const ofreceOperacion = (p, op) => operacionesDe(p).includes(op);
export const OPERACION_DE_TAB = { "Venta": "Venta", "Alquiler Anual": "AlquilerPermanente", "Temporario": "AlquilerTemporario", "Permuta": "Permuta" };

export const etiquetaTipo = (v) => MAPA_TIPO[v] || v || "";

export const ICONO_TIPO = {
  Casa: "fa-house", Departamento: "fa-building", Terreno: "fa-leaf", Local: "fa-store",
  Oficina: "fa-briefcase", "Cabaña": "fa-house-chimney", "Galpón": "fa-warehouse",
};

export const esContenedor = (p) => !!p && p.esComplejo === true && Number(p.cantUnidades) > 0;
