const CLAVE = 'inmobiliaria_accesibilidad';

export const TAMANOS = [
  { valor: 100, etiqueta: 'Normal' },
  { valor: 115, etiqueta: 'Grande' },
  { valor: 130, etiqueta: 'Muy grande' },
  { valor: 150, etiqueta: 'Máximo' },
];

export const OPCIONES_INICIALES = {
  tamano: 100,
  oscuro: false,
  contraste: false,
  sinAnimaciones: false,
  espaciado: false,
  fuenteSimple: false,
  focoGrande: false,
};

export function leerAccesibilidad() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE));
    if (!g || typeof g !== 'object') return { ...OPCIONES_INICIALES };
    return {
      tamano: TAMANOS.some(t => t.valor === g.tamano) ? g.tamano : 100,
      oscuro: g.oscuro === true,
      contraste: g.contraste === true,
      sinAnimaciones: g.sinAnimaciones === true,
      espaciado: g.espaciado === true,
      fuenteSimple: g.fuenteSimple === true,
      focoGrande: g.focoGrande === true,
    };
  } catch {
    return { ...OPCIONES_INICIALES };
  }
}

export function guardarAccesibilidad(o) {
  try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch { }
}

export function aplicarAccesibilidad(o) {
  const r = document.documentElement;
  r.style.fontSize = o.tamano === 100 ? '' : `${o.tamano}%`;
  r.classList.toggle('a11y-oscuro', !!o.oscuro);
  r.classList.toggle('a11y-contraste', !!o.contraste);
  r.classList.toggle('a11y-sin-animaciones', !!o.sinAnimaciones);
  r.classList.toggle('a11y-espaciado', !!o.espaciado);
  r.classList.toggle('a11y-fuente-simple', !!o.fuenteSimple);
  r.classList.toggle('a11y-foco-grande', !!o.focoGrande);
}

export function comoBoton(accion, extra = {}) {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: accion,
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); accion(); }
    },
    ...extra,
  };
}
