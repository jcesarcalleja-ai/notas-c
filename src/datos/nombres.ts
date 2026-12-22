import type { Ficha, Tipo } from './tipos.ts';

export const NOMBRE_TIPO: Record<Tipo, string> = {
  gusto: 'Le gusta',
  no_gusto: 'No le gusta',
  cuidado: 'Cuidado',
  talla: 'Talla',
  regalo: 'Regalo',
  restaurante: 'Restaurante',
  plan: 'Plan',
  viaje: 'Viaje',
  fecha: 'Fecha',
  persona: 'Persona',
  nota: 'Nota',
};

const NOMBRE_ESTADO: Record<string, string> = {
  idea: 'Idea',
  comprado: 'Comprado',
  regalado: 'Regalado',
  descartado: 'Descartado',
  pendiente: 'Pendiente',
  hecho: 'Hecho',
};

export function nombreEstado(tipo: Tipo, estado: string): string {
  if (tipo === 'restaurante' && estado === 'hecho') return 'Visitado';
  return NOMBRE_ESTADO[estado] ?? estado;
}

/** Entries without an explicit state count as the initial one for their type. */
export function estadoDe(f: Ficha): string {
  return f.estado ?? (f.tipo === 'regalo' ? 'idea' : 'pendiente');
}

export function mayuscula(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

export const VER_EN = { whatsapp: 'Abrir el enlace', tiktok: 'Ver en TikTok', instagram: 'Ver en Instagram', manual: 'Abrir el enlace' } as const;

/** Reads an amount typed the Spanish way: "1.200", "1.200,50", "12,5" or "12.5". */
export function leerPrecio(t: string): number {
  const s = t.replace(/[\s€]/g, '');
  if (s.includes(',')) return Number(s.replace(/\./g, '').replace(',', '.'));
  return Number(/^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
}

export function formatearPrecio(n: number): string {
  return euros.format(n).replace(/,00(?=\s)/, '');
}
