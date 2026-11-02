import { MONEDAS } from "../../utils/monedas";

export default function OpcionesMoneda() {
  return MONEDAS.map((m) => <option key={m.codigo} value={m.codigo}>{m.codigo}</option>);
}
