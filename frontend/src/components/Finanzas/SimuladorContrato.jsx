import { useEffect, useMemo, useState } from "react";
import { getContratos } from "../../services/api";
import { fmtMonto, mesActual, fechaVencimiento, sumarDias, sumarMeses, nombreMes, calcularCobro, desgloseMora } from "../../utils/finanzas";
import { fmtFecha } from "../../utils/personas";

const TASA_DEFECTO = "0.5";
const esAlquilerAnual = (c) => c.tipoContrato === "Locacion" && c.estadoContrato === "Vigente" && !(c.tempCheckIn || c.tempCheckOut);
const fmtPct = (v) => `${Number(v || 0).toLocaleString("es-AR", { maximumFractionDigits: 4 })} %`;

export default function SimuladorContrato() {
  const [contratos, setContratos] = useState([]);
  const [idContrato, setIdContrato] = useState("");
  const [inquilino, setInquilino] = useState("");
  const [canon, setCanon] = useState("");
  const [meses, setMeses] = useState("24");
  const [mesInicio, setMesInicio] = useState(mesActual());
  const [diaVenc, setDiaVenc] = useState("10");
  const [tasaPct, setTasaPct] = useState(TASA_DEFECTO);
  const [pctHon, setPctHon] = useState("10");
  const [mesSimulado, setMesSimulado] = useState(mesActual());
  const [dias, setDias] = useState("0");
  const [simulado, setSimulado] = useState(false);

  useEffect(() => {
    let vivo = true;
    getContratos().then((r) => { if (vivo) setContratos(r.data.filter(esAlquilerAnual)); }).catch(() => {  });
    return () => { vivo = false; };
  }, []);

  const usarContrato = (id) => {
    setIdContrato(id);
    setSimulado(false);
    const c = contratos.find((x) => String(x.idOperacion) === String(id));
    if (!c) return;
    setInquilino(c.compradorInquilino?.nombreCompleto || "");
    setCanon(String(c.alqCanonMonto || c.montoTotalOperacion || ""));
    setDiaVenc(String(c.alqDiaVencimiento || 10));
    setPctHon(String(c.alqPorcentajeAdministracion ?? 10));
    if (c.fechaInicio) setMesInicio(String(c.alqFechaInicio || c.fechaInicio).slice(0, 7));
  };

  const errores = useMemo(() => {
    const e = [];
    const nDias = Number(dias);
    if (!(Number(canon) > 0)) e.push("El canon mensual debe ser mayor a cero.");
    if (!Number.isInteger(Number(meses)) || Number(meses) < 1 || Number(meses) > 120) e.push("La duración debe ser un número entero de meses entre 1 y 120.");
    if (!Number.isInteger(Number(diaVenc)) || Number(diaVenc) < 1 || Number(diaVenc) > 28) e.push("El día de vencimiento debe estar entre 1 y 28.");
    if (tasaPct === "" || !(Number(tasaPct) >= 0) || Number(tasaPct) > 100) e.push("La tasa de mora diaria debe estar entre 0 % y 100 %.");
    if (dias === "" || !Number.isInteger(nDias) || nDias < 0 || nDias > 365) e.push("Los días de retraso deben ser un número entero entre 0 y 365.");
    if (!(Number(pctHon) >= 0 && Number(pctHon) <= 100)) e.push("Los honorarios deben estar entre 0 % y 100 %.");
    return e;
  }, [canon, meses, diaVenc, tasaPct, dias, pctHon]);

  const tasa = Number(tasaPct) / 100;
  const valido = errores.length === 0;
  const venc = fechaVencimiento(mesSimulado || mesActual(), Number(diaVenc) || 10);
  const fechaPago = sumarDias(venc, Number(dias) || 0);
  const fechaInicio = `${mesInicio}-01`;
  const fechaFin = sumarDias(`${sumarMeses(mesInicio, Number(meses) || 0)}-01`, -1);

  const desglose = valido ? desgloseMora({ base: canon, tasa, dias, vencimiento: venc }) : null;
  const cobro = valido ? calcularCobro({ base: canon, vencimiento: venc, fechaPago, tasaMora: tasa, pctHonorarios: pctHon, moraInmobiliaria: false, coCorretaje: false }) : null;

  const reset = (setter) => (e) => { setter(e.target.value); setSimulado(false); };
  const sumarAtraso = (n) => { setDias(String(Math.max(0, (Number(dias) || 0) + n))); setSimulado(false); };

  const caja = { background: "#F8FAFC", border: "1px solid var(--color-gris-borde)", borderRadius: 8, padding: 18 };
  const th = { padding: "8px 10px", textAlign: "left" };
  const tdNum = { padding: "8px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums" };

  return (
    <div className="card tab-content active" data-testid="simulador-contrato">
      <div className="card-header">
        <span className="card-title"><i className="fa-solid fa-flask"></i> Simulador de Contrato de Alquiler y Mora</span>
        <span className="badge badge-blue">Simulación: no se guarda nada</span>
      </div>

      <div className="form-row">
        <div className="form-group" style={{ flex: 2 }}><label htmlFor="sim-contrato">Precargar desde un contrato vigente (opcional)</label>
          <select id="sim-contrato" value={idContrato} onChange={(e) => usarContrato(e.target.value)}>
            <option value="">— Contrato nuevo (cargar a mano) —</option>
            {contratos.map((c) => <option key={c.idOperacion} value={c.idOperacion}>#{c.idOperacion} · {c.propiedad?.titulo} · {c.compradorInquilino?.nombreCompleto || "sin inquilino"}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ flex: 2 }}><label htmlFor="sim-inquilino">Inquilino (opcional)</label>
          <input id="sim-inquilino" type="text" maxLength={80} placeholder="Ej: Juan Pérez" value={inquilino} onChange={reset(setInquilino)} />
        </div>
      </div>

      <div className="form-row" style={caja}>
        <div className="form-group"><label htmlFor="sim-canon">Canon mensual (ARS)</label>
          <input id="sim-canon" data-testid="sim-canon" type="number" min="0" step="0.01" value={canon} onChange={reset(setCanon)} placeholder="Ej: 420000" style={{ fontWeight: "bold" }} />
        </div>
        <div className="form-group"><label htmlFor="sim-meses">Duración (meses)</label>
          <input id="sim-meses" data-testid="sim-meses" type="number" min="1" max="120" value={meses} onChange={reset(setMeses)} />
        </div>
        <div className="form-group"><label htmlFor="sim-inicio">Inicio del contrato</label>
          <input id="sim-inicio" type="month" value={mesInicio} onChange={(e) => { if (e.target.value) { setMesInicio(e.target.value); setSimulado(false); } }} />
        </div>
        <div className="form-group"><label htmlFor="sim-dia">Día de vencimiento</label>
          <input id="sim-dia" data-testid="sim-dia-venc" type="number" min="1" max="28" value={diaVenc} onChange={reset(setDiaVenc)} />
        </div>
        <div className="form-group"><label htmlFor="sim-tasa">Mora diaria (%)</label>
          <input id="sim-tasa" data-testid="sim-tasa" type="number" min="0" max="100" step="0.01" value={tasaPct} onChange={reset(setTasaPct)} />
        </div>
        <div className="form-group"><label htmlFor="sim-hon">Honorarios adm. (%)</label>
          <input id="sim-hon" data-testid="sim-honorarios" type="number" min="0" max="100" step="0.5" value={pctHon} onChange={reset(setPctHon)} />
        </div>
      </div>

      <div className="form-row" style={{ marginTop: 15, alignItems: "flex-end" }}>
        <div className="form-group"><label htmlFor="sim-mes">Mes a simular</label>
          <input id="sim-mes" type="month" value={mesSimulado} onChange={(e) => { if (e.target.value) { setMesSimulado(e.target.value); setSimulado(false); } }} />
        </div>
        <div className="form-group"><label htmlFor="sim-dias">Días de retraso simulados</label>
          <input id="sim-dias" data-testid="sim-dias" type="number" min="0" max="365" value={dias} onChange={reset(setDias)} style={{ fontWeight: "bold", textAlign: "center" }} />
        </div>
        <div className="form-group" style={{ flex: 2 }}>
          <label>Atajos</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[1, 5, 10, 30].map((n) => <button key={n} type="button" className="btn btn-outline" onClick={() => sumarAtraso(n)}>+{n} días</button>)}
            <button type="button" className="btn btn-outline" onClick={() => { setDias("0"); setSimulado(false); }}>Al día</button>
          </div>
        </div>
      </div>

      {!valido && (
        <div role="alert" data-testid="sim-errores" style={{ marginTop: 15, background: "#FFEBEE", border: "1px solid #EF9A9A", color: "#C62828", padding: "12px 16px", borderRadius: 8 }}>
          <strong><i className="fa-solid fa-triangle-exclamation"></i> Revisá los datos de la simulación:</strong>
          <ul style={{ margin: "6px 0 0 18px" }}>{errores.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
        <button type="button" className="btn btn-rojo" data-testid="sim-generar" disabled={!valido} onClick={() => setSimulado(true)} style={{ padding: "12px 26px" }}>
          <i className="fa-solid fa-calculator"></i> Generar simulación
        </button>
      </div>

      {simulado && valido && desglose && cobro && (
        <div data-testid="sim-resultado" style={{ marginTop: 25 }}>
          <h5><i className="fa-solid fa-file-contract"></i> Resumen del contrato simulado{inquilino ? ` — ${inquilino}` : ""}</h5>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, marginBottom: 20 }}>
            <Dato etiqueta="Canon mensual" valor={fmtMonto(canon)} testid="sim-res-canon" />
            <Dato etiqueta="Vigencia" valor={`${fmtFecha(fechaInicio)} al ${fmtFecha(fechaFin)} (${meses} meses)`} />
            <Dato etiqueta="Total del contrato (sin ajustes)" valor={fmtMonto(Number(canon) * Number(meses))} testid="sim-res-total-contrato" />
            <Dato etiqueta={`Vencimiento de ${nombreMes(mesSimulado)}`} valor={fmtFecha(venc)} testid="sim-res-vencimiento" />
            <Dato etiqueta="Fecha de pago simulada" valor={fmtFecha(fechaPago)} testid="sim-res-fecha-pago" />
          </div>

          <div data-testid="sim-desglose" style={{ border: `2px solid ${desglose.dias > 0 ? "var(--color-rojo)" : "#2E7D32"}`, borderRadius: 10, padding: 20, background: desglose.dias > 0 ? "#FFF8F8" : "#E8F5E9" }}>
            <h5 style={{ marginTop: 0, color: desglose.dias > 0 ? "var(--color-rojo)" : "#2E7D32" }}>
              <i className={`fa-solid ${desglose.dias > 0 ? "fa-clock" : "fa-circle-check"}`}></i> Desglose de la mora
            </h5>
            {desglose.dias === 0 ? (
              <p data-testid="sim-sin-mora" style={{ margin: 0, color: "#2E7D32", fontWeight: 600 }}>Pago en término: no corresponde mora. Total a pagar {fmtMonto(desglose.total)}.</p>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                  <Dato etiqueta="Tasa de mora diaria" valor={fmtPct(tasaPct)} testid="sim-res-tasa" />
                  <Dato etiqueta="Mora por día (canon × tasa)" valor={fmtMonto(desglose.moraDiaria)} testid="sim-res-mora-diaria" />
                  <Dato etiqueta="Días de atraso" valor={String(desglose.dias)} testid="sim-res-dias" />
                  <Dato etiqueta="Mora total" valor={fmtMonto(desglose.mora)} testid="sim-res-mora-total" rojo />
                </div>
                <p data-testid="sim-formula" style={{ margin: "14px 0", fontFamily: "monospace", fontSize: "0.95rem", background: "white", padding: "10px 12px", borderRadius: 6, border: "1px dashed #EF9A9A" }}>
                  Mora = {desglose.dias} días × {fmtPct(tasaPct)} × {fmtMonto(canon)} = {fmtMonto(desglose.mora)}
                </p>
                <div className="table-responsive" style={{ maxHeight: 320, overflowY: "auto", background: "white", borderRadius: 6 }}>
                  <table data-testid="sim-tabla-mora" style={{ fontSize: "0.88rem", width: "100%" }}>
                    <thead><tr><th style={th}>Día</th><th style={th}>Fecha</th><th style={{ ...th, textAlign: "right" }}>Interés del día</th><th style={{ ...th, textAlign: "right" }}>Mora acumulada</th><th style={{ ...th, textAlign: "right" }}>Total adeudado</th></tr></thead>
                    <tbody>
                      {desglose.filas.map((f) => (
                        <tr key={f.dia} style={{ borderBottom: "1px solid #eee" }}>
                          <td style={th}>{f.dia}</td><td style={th}>{fmtFecha(f.fecha)}</td>
                          <td style={tdNum}>{fmtMonto(f.interes)}</td><td style={tdNum}>{fmtMonto(f.acumulada)}</td><td style={tdNum}>{fmtMonto(f.totalAdeudado)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 15, marginTop: 20 }}>
            <div style={{ padding: 20, backgroundColor: "#E8F5E9", border: "2px dashed #2E7D32", borderRadius: 8 }}>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "#2E7D32", fontWeight: 600 }}>TOTAL A PAGAR POR EL INQUILINO</p>
              <h2 data-testid="sim-res-total-pagar" style={{ margin: 0, color: "#1B5E20", fontSize: "2rem" }}>{fmtMonto(cobro.total)}</h2>
              <small>Canon {fmtMonto(canon)} + mora {fmtMonto(cobro.mora)}</small>
            </div>
            <div style={caja}>
              <p style={{ margin: "0 0 6px", fontWeight: 600 }}>Liquidación al propietario</p>
              <div>Honorarios de administración ({fmtPct(pctHon)} sobre el canon): <strong data-testid="sim-res-honorarios">{fmtMonto(cobro.hon)}</strong></div>
              <div>Neto a rendir (canon + mora − honorarios): <strong data-testid="sim-res-neto">{fmtMonto(cobro.neto)}</strong></div>
              <small style={{ color: "var(--color-gris-texto)" }}>La mora es del propietario (accesorio del canon); los honorarios nunca se calculan sobre la mora.</small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Dato({ etiqueta, valor, testid, rojo }) {
  return (
    <div style={{ background: "white", border: "1px solid var(--color-gris-borde)", borderRadius: 8, padding: "10px 14px" }}>
      <div style={{ fontSize: "0.75rem", color: "var(--color-gris-texto)", textTransform: "uppercase", letterSpacing: 0.3 }}>{etiqueta}</div>
      <div data-testid={testid} style={{ fontWeight: 700, fontSize: "1.05rem", color: rojo ? "var(--color-rojo)" : "var(--color-negro)" }}>{valor}</div>
    </div>
  );
}
