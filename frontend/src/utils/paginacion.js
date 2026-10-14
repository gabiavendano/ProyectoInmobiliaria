/** Cantidad de filas que se muestran por página en los listados largos. */
export const TAMANIO_PAGINA = 25;

/**
 * Recorta una lista para mostrar solo una página.
 * `pagina` empieza en 0. Si la página pedida ya no existe (por ejemplo porque se anuló el último
 * elemento de la última página) se muestra la última que sí existe.
 */
export function paginar(lista, pagina = 0, tamanio = TAMANIO_PAGINA) {
  const filas = Array.isArray(lista) ? lista : [];
  const tam = Math.max(1, Number(tamanio) || TAMANIO_PAGINA);
  const total = filas.length;
  const totalPaginas = Math.max(1, Math.ceil(total / tam));
  const actual = Math.min(Math.max(0, Number(pagina) || 0), totalPaginas - 1);
  const inicio = actual * tam;
  const items = filas.slice(inicio, inicio + tam);
  return {
    items,
    pagina: actual,
    totalPaginas,
    total,
    desde: total === 0 ? 0 : inicio + 1,
    hasta: inicio + items.length,
  };
}

/** Números de página a mostrar en la botonera: siempre la primera y la última, y las vecinas de la actual. */
export function paginasVisibles(pagina, totalPaginas, vecinas = 1) {
  const set = new Set([0, totalPaginas - 1]);
  for (let i = pagina - vecinas; i <= pagina + vecinas; i++) if (i >= 0 && i < totalPaginas) set.add(i);
  const orden = [...set].sort((a, b) => a - b);
  const res = [];
  orden.forEach((n, i) => {
    if (i > 0 && n - orden[i - 1] > 1) res.push("…");
    res.push(n);
  });
  return res;
}
