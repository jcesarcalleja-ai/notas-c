export const TIPOS = [
  'gusto', 'no_gusto', 'cuidado', 'talla', 'regalo', 'restaurante',
  'plan', 'viaje', 'ver', 'fecha', 'persona', 'nota',
] as const;
export type Tipo = (typeof TIPOS)[number];

export const CATEGORIAS = [
  'comida', 'bebida', 'ropa', 'belleza', 'perfume', 'joyas', 'música', 'series y cine',
  'libros', 'aficiones', 'animales', 'flores', 'casa', 'lugares', 'detalles', 'otros',
] as const;

export const OCASIONES = ['Navidad', 'Reyes', 'Cumpleaños', 'Aniversario', 'Porque sí'] as const;

export const ESTADOS_REGALO = ['idea', 'comprado', 'regalado', 'descartado'] as const;
export const ESTADOS_PLAN = ['pendiente', 'hecho', 'descartado'] as const;

export function estadosDe(tipo: Tipo): readonly string[] {
  if (tipo === 'regalo') return ESTADOS_REGALO;
  if (tipo === 'restaurante' || tipo === 'plan' || tipo === 'viaje' || tipo === 'ver') return ESTADOS_PLAN;
  return [];
}

export const VALORACIONES = ['repetir', 'bien', 'no'] as const;
export type Valoracion = (typeof VALORACIONES)[number];

export type Origen = {
  fuente: 'whatsapp' | 'tiktok' | 'instagram' | 'manual';
  cita?: string;
  autor?: 'ella' | 'yo';
  fecha?: string;
  url?: string;
  miniatura?: string;
};

/** Something to buy for a proposal, with the shop's link and the price when it was noted down. */
export type Compra = { nombre: string; precio?: number; enlace?: string };

export type Ficha = {
  id: string;
  tipo: Tipo;
  titulo: string;
  detalle?: string;
  categoria?: string;
  etiquetas?: string[];
  favorito?: boolean;
  estado?: string;
  /** Only while `estado` is "hecho": the day (AAAA-MM-DD) and how it went. */
  hechoEl?: string;
  valoracion?: Valoracion;
  ocasion?: string;
  precio?: number;
  enlace?: string;
  /** A gift with this list is a ready-made proposal. */
  compras?: Compra[];
  ciudad?: string;
  pais?: string;
  cocina?: string;
  mapa?: string;
  fecha?: string;
  recurrente?: 'anual';
  confianza?: 'alta' | 'media' | 'baja';
  porConfirmar?: boolean;
  origen?: Origen[];
  creado: string;
  modificado: string;
};

export type EstadoLocal = {
  editadas: string[];
  borradas: string[];
};

export type Paquete = {
  formato: 'notas-c';
  version: 1;
  generado: string;
  perfil: { nombre: string };
  fichas: Ficha[];
  local?: EstadoLocal;
};
