import { NOMBRE_TIPO, NOMBRE_VALORACION, estadoDe, nombreEstado } from './nombres.ts';
import { estadosDe, type Ficha } from './tipos.ts';

export const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export type Indice = { ficha: Ficha; titulo: string; todo: string }[];

export function indexar(fichas: Ficha[]): Indice {
  return fichas.map((f) => ({
    ficha: f,
    titulo: normalizar(f.titulo),
    todo: normalizar(
      [
        f.titulo, f.detalle, NOMBRE_TIPO[f.tipo], f.valoracion && NOMBRE_VALORACION[f.valoracion], f.categoria, ...(f.etiquetas ?? []),
        estadosDe(f.tipo).length ? nombreEstado(f.tipo, estadoDe(f)) : f.estado,
        f.ocasion, f.precio, f.enlace, f.ciudad, f.pais, f.cocina, f.mapa, f.fecha,
        ...(f.origen ?? []).flatMap((o) => [o.cita, o.url, o.fecha, o.fuente, o.autor]),
      ]
        .filter((x) => x !== undefined && x !== '')
        .join('\n'),
    ),
  }));
}

/** Every word must appear somewhere. Title matches and favourites come first. */
export function buscar(indice: Indice, consulta: string): Ficha[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  return indice
    .filter((e) => palabras.every((p) => e.todo.includes(p)))
    .map((e) => ({
      ficha: e.ficha,
      puntos: palabras.filter((p) => e.titulo.includes(p)).length * 2 + (e.ficha.favorito ? 1 : 0),
    }))
    .sort((a, b) => b.puntos - a.puntos || a.ficha.titulo.localeCompare(b.ficha.titulo, 'es'))
    .map((x) => x.ficha);
}
