import { API_ORIGIN } from "../config";
const ORIGEN_API = API_ORIGIN;
export const FOTO_POR_DEFECTO = "/sin-foto.svg";

export const urlFoto = (u) => (typeof u === "string" && u.startsWith("/") ? ORIGEN_API + u : u);

export const fotosPublicas = (fotos) => {
  const lista = Array.isArray(fotos) ? fotos.filter(Boolean).map(urlFoto) : [];
  return lista.length ? lista : [FOTO_POR_DEFECTO];
};
