import { createContext, useContext, useState } from 'react';
import type { Contenido } from '../datos/fusion.ts';
import type { Dia } from '../datos/fechas.ts';
import type { Ficha, Tipo } from '../datos/tipos.ts';

export const PESTANAS = [
  ['hoy', 'Inicio'],
  ['ella', 'Ella'],
  ['regalos', 'Regalos'],
  ['comer', 'Comer'],
  ['planes', 'Planes'],
] as const;
/** "fechas" is a screen reached from the first tab. */
export type Pestana = (typeof PESTANAS)[number][0] | 'fechas';

/** A group opened from one of the main screens. */
export type Lista = {
  titulo: string;
  ver: (f: Ficha) => boolean;
  /** Offers one-tap filters by this value. */
  por?: (f: Ficha) => string | undefined;
  secciones?: readonly (readonly [string, (f: Ficha) => boolean])[];
  /** Leaves the city out of each row because the title already says it. */
  sinCiudad?: boolean;
};

export type Vista =
  | { v: 'ficha' | 'editar' | 'calendario'; id: string }
  | { v: 'captura'; tipo?: Tipo }
  | ({ v: 'lista' } & Lista)
  | { v: 'buscar' | 'ajustes' | 'pin' | 'importar' | 'exportar' | 'revisar' };

export type Aviso = { texto: string; accion?: { etiqueta: string; hacer: () => void } };

export type App = {
  contenido: Contenido;
  hoy: Dia;
  mutar: (cambio: (c: Contenido) => Contenido) => Promise<boolean>;
  abrir: (v: Vista) => void;
  cerrar: () => void;
  avisar: (a: Aviso) => void;
  bloquear: () => void;
  irA: (p: Pestana) => void;
};

export const Contexto = createContext<App | null>(null);

export function useApp(): App {
  return useContext(Contexto)!;
}

// The open tab survives locking and reopening a sheet; they live only in memory and are dropped on lock.
const recordado = new Map<string, unknown>();

export const olvidarFiltros = () => recordado.clear();

export function useRecordado<T>(clave: string, inicial: T): [T, (v: T) => void] {
  const [valor, setValor] = useState<T>(() => (recordado.has(clave) ? (recordado.get(clave) as T) : inicial));
  return [
    valor,
    (v: T) => {
      recordado.set(clave, v);
      setValor(v);
    },
  ];
}
