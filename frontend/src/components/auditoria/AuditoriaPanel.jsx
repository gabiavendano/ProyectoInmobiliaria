import { useEffect, useState } from "react";
import { getAuditoriaRecientes, getAuditoriaResumen } from "../../services/api";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoy = () => iso(new Date());
const haceDias = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return iso(d);
};
const fmtFechaHora = (valor) => (valor ? new Date(valor).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "—");
const msgError = (e) => {
  if (e?.response?.status === 403) return "Solo un administrador puede ver la auditoría.";
  return e?.response?.data?.error || e?.message || "Error inesperado";
};
const COLOR_ACCION = { LOGIN_FALLIDO: "#C62828", ANULAR: "#C62828", RESCINDIR: "#E65100", CREAR: "#2E7D32", COBRAR: "#2E7D32", EXPORTAR: "#1565C0" };

export default function AuditoriaPanel() {
  const [rango, setRango] = useState({ desde: haceDias(30), hasta: hoy() });
  const [resumen, setResumen] = useState([]);
  const [recientes, setRecientes] = useState([]);
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(true);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let vivo = true;
    Promise.all([getAuditoriaResumen(rango.desde, rango.hasta), getAuditoriaRecientes()])
      .then(([r1, r2]) => {
        if (!vivo) return;
        setAviso("");
        setResumen(r1.data);
        setRecientes(r2.data);
      })
      .catch((e) => { if (vivo) setAviso(msgError(e)); })
      .finally(() => { if (vivo) setCargando(false); });
    return () => { vivo = false; };
  }, [rango, recarga]);

  const cambiarRango = (nuevo) => { setCargando(true); setRango(nuevo); };
  const actualizar = () => { setCargando(true); setRecarga((x) => x + 1); };
  const celda = { padding: "10px", textAlign: "left" };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <span className="card-title"><i className="fa-solid fa-chart-column"></i> Actividad por usuario y acción</span>
          <button className="btn btn-outline" onClick={actualizar} disabled={cargando}>
            <i className="fa-solid fa-rotate"></i> Actualizar
          </button>
        </div>
        <div className="form-row" style={{ alignItems: "flex-end" }}>
          <div className="form-group"><label>Desde</label><input type="date" value={rango.desde} max={rango.hasta} onChange={(e) => cambiarRango({ ...rango, desde: e.target.value })} /></div>
          <div className="form-group"><label>Hasta</label><input type="date" value={rango.hasta} min={rango.desde} onChange={(e) => cambiarRango({ ...rango, hasta: e.target.value })} /></div>
        </div>

        {aviso && <div style={{ background: "#FFF8E1", border: "1px solid #FFE082", padding: "10px 14px", borderRadius: 8, marginBottom: 10 }}>{aviso}</div>}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560, fontSize: "0.9rem" }}>
            <thead style={{ backgroundColor: "#f1f1f1" }}>
              <tr><th style={celda}>Usuario</th><th style={celda}>Acción</th><th style={celda}>Cantidad</th><th style={celda}>Última vez</th></tr>
            </thead>
            <tbody>
              {!cargando && resumen.length === 0 && <tr><td colSpan="4" style={{ ...celda, textAlign: "center" }}>Sin actividad registrada en este período.</td></tr>}
              {resumen.map((r) => (
                <tr key={`${r.usuario}-${r.accion}`} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={celda}>{r.usuario || "—"}</td>
                  <td style={{ ...celda, color: COLOR_ACCION[r.accion] || "#333", fontWeight: "bold" }}>{r.accion}</td>
                  <td style={celda}>{r.cantidad}</td>
                  <td style={celda}>{fmtFechaHora(r.ultima)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title"><i className="fa-solid fa-clock-rotate-left"></i> Últimos 50 eventos</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860, fontSize: "0.9rem" }}>
            <thead style={{ backgroundColor: "#f1f1f1" }}>
              <tr><th style={celda}>Fecha</th><th style={celda}>Usuario</th><th style={celda}>Acción</th><th style={celda}>Entidad</th><th style={celda}>Detalle</th><th style={celda}>IP</th></tr>
            </thead>
            <tbody>
              {!cargando && recientes.length === 0 && <tr><td colSpan="6" style={{ ...celda, textAlign: "center" }}>Todavía no hay eventos registrados.</td></tr>}
              {recientes.map((e) => (
                <tr key={e.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={celda}>{fmtFechaHora(e.fecha)}</td>
                  <td style={celda}>{e.usuario || "—"}</td>
                  <td style={{ ...celda, color: COLOR_ACCION[e.accion] || "#333", fontWeight: "bold" }}>{e.accion}</td>
                  <td style={celda}>{e.entidad}{e.entidadId != null ? ` #${e.entidadId}` : ""}</td>
                  <td style={celda}>{e.descripcion || "—"}</td>
                  <td style={celda}>{e.ip || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
