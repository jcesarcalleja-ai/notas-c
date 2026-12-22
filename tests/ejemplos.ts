// Invented data only.
import type { Ficha, Paquete } from '../src/datos/tipos.ts';

export function ficha(id: string, extra: Partial<Ficha> = {}): Ficha {
  return {
    id,
    tipo: 'gusto',
    titulo: `Detalle ${id}`,
    creado: '2026-01-10T10:00:00.000Z',
    modificado: '2026-01-10T10:00:00.000Z',
    ...extra,
  };
}

export function paquete(fichas: Ficha[], extra: Partial<Paquete> = {}): Paquete {
  return { formato: 'notas-c', version: 1, generado: '2026-02-01T09:00:00.000Z', perfil: { nombre: 'Cleo' }, fichas, ...extra };
}

export const CONTRASENA = 'manzana verde 1234';
