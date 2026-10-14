import { useEffect, useState } from 'react';
import { leerAccesibilidad, cambiarOscuro, alCambiarOscuro } from './accesibilidad';

/**
 * Estado único del modo oscuro. Devuelve [oscuro, cambiar].
 * Lo comparten el panel de accesibilidad y el botón luna/sol del mapa público.
 */
export function useModoOscuro() {
  const [oscuro, setOscuro] = useState(() => leerAccesibilidad().oscuro);
  useEffect(() => alCambiarOscuro(setOscuro), []);
  return [oscuro, cambiarOscuro];
}
