import { paginasVisibles } from '../../utils/paginacion';

const base = {
  minWidth: 34, padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
  borderWidth: 1, borderStyle: 'solid', borderColor: 'var(--color-gris-borde, #E0E4E8)', background: 'var(--color-blanco, #fff)',
  color: 'var(--color-negro, #212121)', fontSize: '0.85rem',
};

/** Botonera de páginas para los listados largos. No se muestra si todo entra en una sola página. */
export default function Paginador({ pagina, totalPaginas, total, desde, hasta, onCambiar, etiqueta = 'registros' }) {
  if (totalPaginas <= 1) return null;
  return (
    <nav aria-label="Paginación" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, margin: '12px 0' }}>
      <span style={{ fontSize: '0.85rem', color: 'var(--color-gris-texto, #637381)' }}>
        Mostrando {desde}–{hasta} de {total} {etiqueta}
      </span>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <button type="button" style={base} disabled={pagina === 0} onClick={() => onCambiar(pagina - 1)} aria-label="Página anterior">‹</button>
        {paginasVisibles(pagina, totalPaginas).map((n, i) => n === '…'
          ? <span key={`p${i}`} style={{ padding: '4px 6px' }}>…</span>
          : <button key={n} type="button" onClick={() => onCambiar(n)} aria-current={n === pagina ? 'page' : undefined}
              style={n === pagina ? { ...base, background: 'var(--color-rojo, #D32F2F)', color: '#fff', borderColor: 'var(--color-rojo, #D32F2F)' } : base}>{n + 1}</button>)}
        <button type="button" style={base} disabled={pagina >= totalPaginas - 1} onClick={() => onCambiar(pagina + 1)} aria-label="Página siguiente">›</button>
      </div>
    </nav>
  );
}
