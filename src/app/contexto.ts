import { createContext, useContext, useState } from 'react';
import type { Contenido } from '../datos/fusion.ts';
import type { Dia } from '../datos/fechas.ts';
import type { Tipo } from '../datos/tipos.ts';

export const PESTANAS = [
  ['hoy', 'Hoy'],
  ['ella', 'Ella'],
  ['regalos', 'Regalos'],
  ['comer', 'Comer'],
  ['planes', 'Planes'],
  ['fechas', 'Fechas'],
] as const;
export type Pestana = (typeof PESTANAS)[number][0];

export type Vista =
  | { v: 'ficha' | 'editar' | 'calendario'; id: string }
  | { v: 'captura'; tipo?: Tipo }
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

// Filters survive switching tabs; they live only in memory and are dropped on lock.
const recordado = new Map<string, unknown>();

export const olvidarFiltros = () => recordado.clear();
export const filtroRecordado = <T,>(clave: string) => recordado.get(clave) as T | undefined;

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
