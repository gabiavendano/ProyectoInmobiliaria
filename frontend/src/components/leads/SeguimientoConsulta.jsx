import { useEffect, useState } from "react";
import {
  getSeguimientoConsulta, agregarSeguimientoConsulta,
  getAgendaConsulta, agendarConsulta, completarAgenda,
} from "../../services/api";
import { fmtFecha } from "../../utils/personas";
import { avisar } from "../../utils/avisos";

const TIPOS_SEGUIMIENTO = ["Llamada", "WhatsApp", "Email", "Visita", "Nota"];
const ICONO = {
  Llamada: "fa-solid fa-phone", WhatsApp: "fa-brands fa-whatsapp", Email: "fa-regular fa-envelope",
  Visita: "fa-solid fa-house-circle-check", Nota: "fa-regular fa-note-sticky", "Cambio de estado": "fa-solid fa-arrow-right-arrow-left",
};

const fmtHora = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d) ? "" : `${fmtFecha(String(iso).slice(0, 10))} ${d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`;
};
const errMsg = (err) => err.response?.data?.error || err.response?.data?.message || err.message;

/** Fecha y hora local actual en el formato que usa <input type="datetime-local"> (para el mínimo permitido). */
const ahoraLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/**
 * Ventana de seguimiento comercial de una consulta: historial de contactos, visitas a las propiedades y recordatorios.
 * El historial no se edita ni se borra; la agenda se marca como cumplida.
 */
function SeguimientoConsulta({ consulta, onCerrar, onCambio }) {
  const [historial, setHistorial] = useState([]);
  const [agenda, setAgenda] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [tipo, setTipo] = useState("Llamada");
  const [detalle, setDetalle] = useState("");
  const [tipoAgenda, setTipoAgenda] = useState("Visita");
  const [fechaHora, setFechaHora] = useState("");
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = () =>
    Promise.all([getSeguimientoConsulta(consulta.idConsulta), getAgendaConsulta(consulta.idConsulta)])
      .then(([h, a]) => { setHistorial(h.data); setAgenda(a.data); })
      .catch((err) => avisar(`No se pudo cargar el seguimiento: ${errMsg(err)}`))
      .finally(() => setCargando(false));

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { cargar(); }, [consulta.idConsulta]);

  const anotar = async (e) => {
    e.preventDefault();
    if (guardando || !detalle.trim()) return;
    setGuardando(true);
    try {
      await agregarSeguimientoConsulta(consulta.idConsulta, { tipo, detalle: detalle.trim() });
      setDetalle("");
      await cargar();
    } catch (err) { avisar(`No se pudo guardar: ${errMsg(err)}`); }
    finally { setGuardando(false); }
  };

  const agendar = async (e) => {
    e.preventDefault();
    if (guardando || !fechaHora) return;
    setGuardando(true);
    try {
      await agendarConsulta(consulta.idConsulta, { tipo: tipoAgenda, fechaHora, nota: nota.trim() || null });
      setFechaHora("");
      setNota("");
      await cargar();
      onCambio?.();   // agendar una visita puede cambiar la etapa de la consulta
    } catch (err) { avisar(`No se pudo agendar: ${errMsg(err)}`); }
    finally { setGuardando(false); }
  };

  const cumplir = async (a) => {
    try {
      await completarAgenda(a.idAgenda, !a.completada);
      await cargar();
      onCambio?.();
    } catch (err) { avisar(`No se pudo actualizar: ${errMsg(err)}`); }
  };

  const pendientes = agenda.filter((a) => !a.completada);
  const cumplidas = agenda.filter((a) => a.completada);

  return (
    <div onClick={onCerrar}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Seguimiento de la consulta"
        style={{ background: "white", borderRadius: "12px", padding: "22px", width: "min(96vw, 720px)", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 10px 40px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", alignItems: "flex-start" }}>
          <div>
            <h3 style={{ margin: 0 }}>Seguimiento de {consulta.nombre || "la consulta"}</h3>
            <div style={{ fontSize: "0.85rem", color: "var(--color-gris-texto)" }}>
              {consulta.propiedadTitulo ? `Consulta por «${consulta.propiedadTitulo}» · ` : ""}Etapa: <strong>{consulta.estado}</strong>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button>
        </div>

        {cargando ? null : (
          <>
            <h4 style={{ margin: "18px 0 8px" }}><i className="fa-regular fa-calendar-check"></i> Agenda</h4>
            {pendientes.length === 0 && <p style={{ color: "var(--color-gris-texto)", margin: "0 0 8px" }}>No hay visitas ni recordatorios pendientes.</p>}
            {pendientes.map((a) => (
              <div key={a.idAgenda} style={{ display: "flex", gap: "10px", alignItems: "center", padding: "8px 10px", marginBottom: "6px", borderRadius: "6px", background: a.vencida ? "#FFEBEE" : "#F8FAFC", border: `1px solid ${a.vencida ? "#E57373" : "var(--color-gris-borde)"}` }}>
                <i className={a.tipo === "Visita" ? "fa-solid fa-house" : "fa-regular fa-bell"}></i>
                <div style={{ flex: 1 }}>
                  <strong>{a.tipo}</strong> · {fmtHora(a.fechaHora)} {a.vencida && <span className="badge badge-red">Vencido</span>}
                  {a.nota && <div style={{ fontSize: "0.85rem" }}>{a.nota}</div>}
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => cumplir(a)}><i className="fa-solid fa-check"></i> {a.tipo === "Visita" ? "Se hizo" : "Cumplido"}</button>
              </div>
            ))}
            {cumplidas.length > 0 && (
              <details style={{ margin: "6px 0" }}>
                <summary style={{ cursor: "pointer", fontSize: "0.85rem" }}>{cumplidas.length} cumplida{cumplidas.length === 1 ? "" : "s"}</summary>
                {cumplidas.map((a) => (
                  <div key={a.idAgenda} style={{ fontSize: "0.85rem", color: "#666", padding: "4px 0" }}>
                    <i className="fa-solid fa-check"></i> {a.tipo} · {fmtHora(a.fechaHora)}{a.nota ? ` · ${a.nota}` : ""}
                    <button type="button" className="btn btn-outline btn-sm" style={{ marginLeft: "8px" }} onClick={() => cumplir(a)}>Reabrir</button>
                  </div>
                ))}
              </details>
            )}

            <form onSubmit={agendar} style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "flex-end", margin: "10px 0 0" }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label htmlFor="ag-tipo">Agendar</label>
                <select id="ag-tipo" value={tipoAgenda} onChange={(e) => setTipoAgenda(e.target.value)}>
                  <option value="Visita">Visita a la propiedad</option>
                  <option value="Recordatorio">Recordatorio</option>
                </select>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label htmlFor="ag-fecha">Fecha y hora *</label>
                <input id="ag-fecha" type="datetime-local" value={fechaHora} min={ahoraLocal()} onChange={(e) => setFechaHora(e.target.value)} required />
              </div>
              <div className="form-group" style={{ margin: 0, flex: 1, minWidth: "160px" }}>
                <label htmlFor="ag-nota">Nota</label>
                <input id="ag-nota" type="text" value={nota} maxLength={300} onChange={(e) => setNota(e.target.value)} placeholder="Ej: llevar las llaves" />
              </div>
              <button type="submit" className="btn btn-rojo btn-sm" disabled={guardando || !fechaHora}><i className="fa-solid fa-plus"></i> Agendar</button>
            </form>

            <h4 style={{ margin: "22px 0 8px" }}><i className="fa-solid fa-clock-rotate-left"></i> Historial</h4>
            <form onSubmit={anotar} style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "flex-end", marginBottom: "10px" }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label htmlFor="seg-tipo">Contacto</label>
                <select id="seg-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  {TIPOS_SEGUIMIENTO.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ margin: 0, flex: 1, minWidth: "200px" }}>
                <label htmlFor="seg-detalle">Qué pasó *</label>
                <input id="seg-detalle" type="text" value={detalle} maxLength={500} onChange={(e) => setDetalle(e.target.value)} placeholder="Ej: Atendió, pidió ver el departamento el sábado" />
              </div>
              <button type="submit" className="btn btn-rojo btn-sm" disabled={guardando || !detalle.trim()}><i className="fa-solid fa-plus"></i> Anotar</button>
            </form>
            {historial.length === 0 ? (
              <p style={{ color: "var(--color-gris-texto)" }}>Todavía no hay anotaciones. Registrá acá cada llamada, mensaje o visita.</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {historial.map((h) => (
                  <li key={h.idSeguimiento} style={{ display: "flex", gap: "10px", padding: "7px 0", borderBottom: "1px solid var(--color-gris-borde)" }}>
                    <i className={ICONO[h.tipo] || "fa-regular fa-note-sticky"} style={{ marginTop: "3px", width: "16px" }}></i>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "0.9rem" }}><strong>{h.tipo}</strong> — {h.detalle}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-gris-texto)" }}>{fmtHora(h.fecha)}{h.agente ? ` · ${h.agente}` : ""}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default SeguimientoConsulta;
