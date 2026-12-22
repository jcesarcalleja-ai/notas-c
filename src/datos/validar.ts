import { TIPOS, VALORACIONES, estadosDe, type Compra, type Ficha, type Origen, type Paquete, type Tipo } from './tipos.ts';

export class ErrorDatos extends Error {}

const MAX_FICHAS = 20_000;
const MAX_MINIATURA = 400_000;

type Objeto = Record<string, unknown>;

function fallo(donde: string, que: string): never {
  throw new ErrorDatos(`${donde}: ${que}.`);
}

function objeto(v: unknown, donde: string): Objeto {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fallo(donde, 'se esperaba un objeto');
  return v as Objeto;
}

function texto(v: unknown, donde: string, max: number): string {
  if (typeof v !== 'string') fallo(donde, 'se esperaba un texto');
  if (v.length > max) fallo(donde, 'el texto es demasiado largo');
  return v;
}

function lista(v: unknown, donde: string, max: number): unknown[] {
  if (!Array.isArray(v)) fallo(donde, 'se esperaba una lista');
  if (v.length > max) fallo(donde, 'la lista es demasiado larga');
  return v;
}

function uno<T extends string>(v: unknown, opciones: readonly T[], donde: string): T {
  if (!opciones.includes(v as T)) fallo(donde, 'tiene un valor no admitido');
  return v as T;
}

export function esEnlaceSeguro(v: string): boolean {
  if (!/^https?:\/\/[^\s]+$/i.test(v)) return false;
  try {
    const { protocol } = new URL(v);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

function enlace(v: unknown, donde: string): string {
  const t = texto(v, donde, 8000);
  if (!esEnlaceSeguro(t)) fallo(donde, 'solo se admiten enlaces http o https');
  return t;
}

export function esFechaValida(v: string): boolean {
  const m = /^(?:(\d{4})-)?(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const anio = m[1] ? Number(m[1]) : 2000; // 2000 is a leap year, so MM-DD accepts 02-29
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (anio < 1900 || anio > 2200 || mes < 1 || mes > 12 || dia < 1) return false;
  return dia <= new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

function instante(v: unknown, donde: string): string {
  const t = texto(v, donde, 40);
  if (Number.isNaN(Date.parse(t))) fallo(donde, 'no es una fecha válida');
  return t;
}

function origen(v: unknown, donde: string): Origen {
  const o = objeto(v, donde);
  const r: Origen = { fuente: uno(o.fuente, ['whatsapp', 'tiktok', 'instagram', 'manual'] as const, `${donde}.fuente`) };
  if (o.cita != null) r.cita = texto(o.cita, `${donde}.cita`, 5000);
  if (o.autor != null) r.autor = uno(o.autor, ['ella', 'yo'] as const, `${donde}.autor`);
  if (o.fecha != null) r.fecha = texto(o.fecha, `${donde}.fecha`, 40);
  if (o.url != null && o.url !== '') r.url = enlace(o.url, `${donde}.url`);
  if (o.miniatura != null && o.miniatura !== '') {
    const m = texto(o.miniatura, `${donde}.miniatura`, MAX_MINIATURA);
    if (!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(m)) {
      fallo(`${donde}.miniatura`, 'no es una imagen admitida');
    }
    r.miniatura = m;
  }
  return r;
}

function importe(v: unknown, donde: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e9) fallo(donde, 'no es un importe válido');
  return v;
}

function compra(v: unknown, donde: string): Compra {
  const o = objeto(v, donde);
  const r: Compra = { nombre: texto(o.nombre, `${donde}.nombre`, 300) };
  if (o.precio != null) r.precio = importe(o.precio, `${donde}.precio`);
  if (o.enlace != null && o.enlace !== '') r.enlace = enlace(o.enlace, `${donde}.enlace`);
  return r;
}

const TEXTOS = {
  detalle: 5000,
  categoria: 80,
  ocasion: 80,
  ciudad: 120,
  pais: 120,
  cocina: 120,
  mapa: 500,
} as const;

/** Also used before saving: whatever the app keeps must be restorable from a backup. */
export function validarFicha(v: unknown, donde = 'Ficha'): Ficha {
  const o = objeto(v, donde);
  const tipo: Tipo = uno(o.tipo, TIPOS, `${donde}.tipo`);
  const r: Ficha = {
    id: texto(o.id, `${donde}.id`, 200),
    tipo,
    titulo: texto(o.titulo, `${donde}.titulo`, 300),
    creado: instante(o.creado, `${donde}.creado`),
    modificado: instante(o.modificado, `${donde}.modificado`),
  };
  if (!r.id) fallo(`${donde}.id`, 'está vacío');
  if (!r.titulo.trim()) fallo(`${donde}.titulo`, 'está vacío');
  for (const [campo, max] of Object.entries(TEXTOS) as [keyof typeof TEXTOS, number][]) {
    if (o[campo] != null && o[campo] !== '') r[campo] = texto(o[campo], `${donde}.${campo}`, max);
  }
  if (o.etiquetas != null) {
    r.etiquetas = lista(o.etiquetas, `${donde}.etiquetas`, 50).map((e) => texto(e, `${donde}.etiquetas`, 80));
  }
  if (o.favorito != null) r.favorito = o.favorito === true;
  if (o.porConfirmar != null) r.porConfirmar = o.porConfirmar === true;
  if (o.estado != null && o.estado !== '') {
    const estados = estadosDe(tipo);
    r.estado = estados.length ? uno(o.estado, estados, `${donde}.estado`) : texto(o.estado, `${donde}.estado`, 40);
  }
  if (r.estado === 'hecho') {
    if (o.hechoEl != null && o.hechoEl !== '') {
      const d = texto(o.hechoEl, `${donde}.hechoEl`, 10);
      if (d.length !== 10 || !esFechaValida(d)) fallo(`${donde}.hechoEl`, 'no es una fecha válida (AAAA-MM-DD)');
      r.hechoEl = d;
    }
    if (o.valoracion != null) r.valoracion = uno(o.valoracion, VALORACIONES, `${donde}.valoracion`);
  }
  if (o.precio != null) r.precio = importe(o.precio, `${donde}.precio`);
  if (o.compras != null) r.compras = lista(o.compras, `${donde}.compras`, 30).map((x, i) => compra(x, `${donde}.compras[${i}]`));
  if (o.enlace != null && o.enlace !== '') r.enlace = enlace(o.enlace, `${donde}.enlace`);
  if (o.fecha != null && o.fecha !== '') {
    const f = texto(o.fecha, `${donde}.fecha`, 10);
    if (!esFechaValida(f)) fallo(`${donde}.fecha`, 'no es una fecha válida (AAAA-MM-DD o MM-DD)');
    r.fecha = f;
  }
  if (o.recurrente != null) r.recurrente = uno(o.recurrente, ['anual'] as const, `${donde}.recurrente`);
  if (o.confianza != null) r.confianza = uno(o.confianza, ['alta', 'media', 'baja'] as const, `${donde}.confianza`);
  if (o.origen != null) {
    r.origen = lista(o.origen, `${donde}.origen`, 100).map((x, i) => origen(x, `${donde}.origen[${i}]`));
  }
  return r;
}

function ids(v: unknown, donde: string): string[] {
  return lista(v, donde, MAX_FICHAS * 5).map((x) => texto(x, donde, 200));
}

/** Returns a clean copy with only known fields, or throws ErrorDatos without side effects. */
export function validarPaquete(v: unknown): Paquete {
  const o = objeto(v, 'Archivo');
  if (o.formato !== 'notas-c') fallo('Archivo', 'no es un archivo de Notas C');
  if (o.version !== 1) fallo('Archivo', 'es de una versión que esta app no conoce; actualiza la app');
  const fichas = lista(o.fichas, 'fichas', MAX_FICHAS).map((f, i) => validarFicha(f, `Ficha ${i + 1}`));
  if (new Set(fichas.map((f) => f.id)).size !== fichas.length) fallo('fichas', 'hay identificadores repetidos');
  const r: Paquete = {
    formato: 'notas-c',
    version: 1,
    generado: instante(o.generado, 'generado'),
    perfil: { nombre: texto(objeto(o.perfil, 'perfil').nombre, 'perfil.nombre', 80) },
    fichas,
  };
  if (o.local != null) {
    const l = objeto(o.local, 'local');
    r.local = { editadas: ids(l.editadas, 'local.editadas'), borradas: ids(l.borradas, 'local.borradas') };
  }
  return r;
}
