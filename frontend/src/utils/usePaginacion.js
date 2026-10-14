import { useMemo, useState } from 'react';
import { paginar, TAMANIO_PAGINA } from './paginacion';

/**
 * Pagina una lista ya filtrada. `clave` es un valor que identifica los filtros activos:
 * cuando cambia, se vuelve a la primera página. Si solo cambian los datos (por ejemplo al anular un
 * movimiento) se queda en la página actual.
 */
export function usePaginacion(lista, clave = '', tamanio = TAMANIO_PAGINA) {
  const [elegida, setElegida] = useState({ pagina: 0, clave });
  const pagina = elegida.clave === clave ? elegida.pagina : 0;
  const datos = useMemo(() => paginar(lista, pagina, tamanio), [lista, pagina, tamanio]);
  const setPagina = (n) => setElegida({ pagina: n, clave });
  return { ...datos, setPagina };
}
