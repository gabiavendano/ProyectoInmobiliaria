export const fmtMonto = (v, moneda = "ARS") =>
  ({ USD: "US$ ", EUR: "€ " }[moneda] || "$ ") +
  new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v) || 0);

export const pad2 = (n) => String(n).padStart(2, "0");

export const hoyIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
export const mesActual = () => hoyIso().slice(0, 7);

export const fechaVencimiento = (mes, dia = 10) => {
  const [a, m] = mes.split("-").map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  return `${mes}-${pad2(Math.min(Number(dia) || 10, ultimo))}`;
};

export const difMeses = (a, b) => {
  const [ya, ma] = a.split("-").map(Number);
  const [yb, mb] = b.split("-").map(Number);
  return (yb - ya) * 12 + (mb - ma);
};

export const sumarMeses = (mes, n) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
};

export const nombreMes = (mes) => {
  if (!mes) return "";
  const [a, m] = mes.split("-").map(Number);
  const nombre = new Date(a, m - 1, 1).toLocaleDateString("es-AR", { month: "long" });
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${a}`;
};

export const diasEntre = (desde, hasta) => Math.round((new Date(hasta + "T00:00:00") - new Date(desde + "T00:00:00")) / 86400000);

export const calcularCobro = ({ base, vencimiento, fechaPago, tasaMora, pctHonorarios, moraInmobiliaria, coCorretaje }) => {
  const b = Number(base) || 0;
  const dias = fechaPago && vencimiento && fechaPago > vencimiento ? diasEntre(vencimiento, fechaPago) : 0;
  const mora = Math.round(dias * (Number(tasaMora) || 0) * b * 100) / 100;
  const total = b + mora;
  let hon = Math.round(b * (Number(pctHonorarios) || 0)) / 100;
  if (coCorretaje) hon = Math.round(hon * 50) / 100;
  if (moraInmobiliaria) hon += mora;
  hon = Math.round(hon * 100) / 100;
  return { dias, mora, total, hon, neto: Math.round((total - hon) * 100) / 100 };
};

export const sumarDias = (iso, n) => {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + (Number(n) || 0));
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

export const desgloseMora = ({ base, tasa, dias, vencimiento }) => {
  const b = Number(base) || 0;
  const t = Number(tasa) || 0;
  const n = Math.max(0, Math.floor(Number(dias) || 0));
  const acumulada = (d) => Math.round(d * t * b * 100) / 100;
  const filas = [];
  for (let d = 1; d <= n; d++) {
    const acum = acumulada(d);
    filas.push({
      dia: d,
      fecha: vencimiento ? sumarDias(vencimiento, d) : null,
      interes: Math.round((acum - acumulada(d - 1)) * 100) / 100,
      acumulada: acum,
      totalAdeudado: Math.round((b + acum) * 100) / 100,
    });
  }
  const mora = acumulada(n);
  return { moraDiaria: Math.round(b * t * 100) / 100, dias: n, mora, total: Math.round((b + mora) * 100) / 100, filas };
};

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const esAlquilerMes = (l) => !l.concepto || l.concepto === "Alquiler";

export const estadoMes = (cobros, idOperacion, mes, esperadoPorDefecto = 0) => {
  const del = cobros
    .filter((l) => !l.anulada && l.contrato?.idOperacion === idOperacion && l.mesAnoLiquidado === mes && esAlquilerMes(l))
    .sort((a, b) => a.idLiquidacion - b.idLiquidacion);
  const pagado = r2(del.reduce((t, l) => t + Number(l.montoAlquilerBase || 0), 0));
  const ult = del[del.length - 1];
  const esperado = ult ? r2(ult.montoAlquilerMes ?? ult.montoAlquilerBase) : r2(esperadoPorDefecto);
  const saldo = Math.max(0, r2(esperado - pagado));
  return { cobros: del, pagado, esperado, saldo, completo: del.length > 0 && saldo <= 0.005 };
};

export const etiquetaCobro = (l) => {
  if (l.concepto && l.concepto !== "Alquiler") return l.concepto;
  const mes = nombreMes(l.mesAnoLiquidado);
  if (l.pagoParcial) return `${Number(l.saldoAlquilerPendiente) === 0 ? "Saldo de alquiler" : "Pago a cuenta de alquiler"} ${mes}`;
  return `Alquiler ${mes}`;
};
