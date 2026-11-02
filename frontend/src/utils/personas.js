export const esUsuarioWeb = (p) => /^USR-/i.test(String(p?.dniCuit ?? ""));

export const soloClientesReales = (lista = []) => lista.filter((p) => !esUsuarioWeb(p));

export const soloDigitos = (v) => String(v ?? "").replace(/\D/g, "");

export const fmtFecha = (iso) => {
  if (!iso) return "";
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso);
};

export const numeroWhatsApp = (tel) => {
  let d = String(tel ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (d.startsWith("549")) d = d.slice(3);
  else if (d.startsWith("54")) d = d.slice(2).replace(/^9/, "");
  if (d.length === 12) {
    for (const area of [2, 3, 4]) {
      if (d.slice(area, area + 2) === "15" && d.length - 2 === 10) { d = d.slice(0, area) + d.slice(area + 2); break; }
    }
  }
  return d.length === 10 ? "549" + d : "";
};
