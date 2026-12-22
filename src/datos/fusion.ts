import type { EstadoLocal, Ficha, Paquete } from './tipos.ts';
import { validarFicha } from './validar.ts';

export type Contenido = {
  perfil: { nombre: string };
  fichas: Ficha[];
  local: EstadoLocal;
  ajustes: { desde: string; ultimaCopia?: string };
};

export type Resumen = { nuevas: number; actualizadas: number; conservadas: number; iguales: number; borradas: number };

export function contenidoVacio(ahora = new Date()): Contenido {
  return { perfil: { nombre: '' }, fichas: [], local: { editadas: [], borradas: [] }, ajustes: { desde: ahora.toISOString() } };
}

function canonico(v: unknown): string {
  return JSON.stringify(v, (_, x: unknown) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x,
  );
}

/**
 * Merges a validated package into the current content without mutating either.
 * Anything edited or deleted on this device wins. A backup (`paquete.local`)
 * also brings its own edits and deletions, which win over untouched entries.
 */
export function fusionar(actual: Contenido, paquete: Paquete): { contenido: Contenido; resumen: Resumen } {
  const resumen: Resumen = { nuevas: 0, actualizadas: 0, conservadas: 0, iguales: 0, borradas: 0 };
  const misEditadas = new Set(actual.local.editadas);
  const editadas = new Set(misEditadas);
  const borradas = new Set(actual.local.borradas);
  const suyasEditadas = new Set(paquete.local?.editadas);
  const fichas = new Map(actual.fichas.map((f) => [f.id, f]));

  for (const id of paquete.local?.borradas ?? []) {
    if (misEditadas.has(id)) continue;
    borradas.add(id);
    if (fichas.delete(id)) resumen.borradas++;
  }

  for (const nueva of paquete.fichas) {
    const { id } = nueva;
    const vieja = fichas.get(id);
    if (borradas.has(id)) {
      resumen.conservadas++;
      continue;
    }
    const suya = suyasEditadas.has(id);
    if (suya) editadas.add(id);
    if (!vieja) {
      fichas.set(id, nueva);
      resumen.nuevas++;
    } else if (canonico(vieja) === canonico(nueva)) {
      resumen.iguales++;
    } else if (misEditadas.has(id) ? suya && nueva.modificado > vieja.modificado : true) {
      fichas.set(id, nueva);
      resumen.actualizadas++;
    } else {
      resumen.conservadas++;
    }
  }

  return {
    resumen,
    contenido: {
      perfil: { nombre: paquete.perfil.nombre || actual.perfil.nombre },
      fichas: [...fichas.values()],
      local: { editadas: [...editadas], borradas: [...borradas] },
      ajustes: actual.ajustes,
    },
  };
}

export function comoPaquete(c: Contenido, ahora = new Date()): Paquete {
  return { formato: 'notas-c', version: 1, generado: ahora.toISOString(), perfil: c.perfil, fichas: c.fichas, local: c.local };
}

/** Saves a ficha edited or created by the user. Throws ErrorDatos if a backup could not hold it. */
export function guardarFicha(c: Contenido, sinValidar: Ficha): Contenido {
  const ficha = validarFicha(sinValidar);
  const existe = c.fichas.some((f) => f.id === ficha.id);
  return {
    ...c,
    fichas: existe ? c.fichas.map((f) => (f.id === ficha.id ? ficha : f)) : [...c.fichas, ficha],
    local: {
      editadas: c.local.editadas.includes(ficha.id) ? c.local.editadas : [...c.local.editadas, ficha.id],
      borradas: c.local.borradas.filter((x) => x !== ficha.id), // it may have been deleted in another tab
    },
  };
}

export function borrarFicha(c: Contenido, id: string): Contenido {
  return {
    ...c,
    fichas: c.fichas.filter((f) => f.id !== id),
    local: { ...c.local, borradas: c.local.borradas.includes(id) ? c.local.borradas : [...c.local.borradas, id] },
  };
}

export function recuperarFicha(c: Contenido, ficha: Ficha): Contenido {
  return {
    ...c,
    fichas: c.fichas.some((f) => f.id === ficha.id) ? c.fichas : [...c.fichas, ficha],
    local: { ...c.local, borradas: c.local.borradas.filter((x) => x !== ficha.id) },
  };
}
