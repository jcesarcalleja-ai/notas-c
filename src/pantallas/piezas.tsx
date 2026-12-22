import type { ReactNode } from 'react';
import { useApp, type Lista } from '../app/contexto.ts';
import { useAlternarHecho } from '../app/marcar.ts';
import { cuentaAtras, formatearDia, formatearFecha, type Dia, type FechaProxima } from '../datos/fechas.ts';
import { NOMBRE_TIPO, NOMBRE_VALORACION, estadoDe, formatearPrecio, mayuscula, textoYa } from '../datos/nombres.ts';
import { estadosDe, type Ficha } from '../datos/tipos.ts';
import { Icono } from '../ui/Icono.tsx';

export function Cabecera({ titulo, nota, children }: { titulo: string; nota?: string; children?: ReactNode }) {
  return (
    <header className="cabecera">
      <h1>{titulo}</h1>
      {nota && <p className="suave">{nota}</p>}
      {children}
    </header>
  );
}

export function Seccion(props: { titulo: string; accion?: ReactNode; children: ReactNode }) {
  return (
    <section className="seccion" aria-label={props.titulo}>
      <div className="seccion-titulo">
        <h2>{props.titulo}</h2>
        {props.accion}
      </div>
      {props.children}
    </section>
  );
}

const enviosDe = (f: Ficha) => f.origen?.filter((o) => o.url && o.fuente !== 'whatsapp').length ?? 0;

/** Favourites first, then what was shared most often, then by title. */
export const ordenar = (a: Ficha, b: Ficha) =>
  (b.hechoEl ?? '').localeCompare(a.hechoEl ?? '') ||
  Number(!!b.favorito) - Number(!!a.favorito) ||
  enviosDe(b) - enviosDe(a) ||
  a.titulo.localeCompare(b.titulo, 'es');

/** What she has shared again and again: the safest bets. */
export const repetidos = (fichas: Ficha[]) =>
  fichas
    .filter((f) => f.origen?.some((o) => o.autor === 'ella') && enviosDe(f) >= 2)
    .sort((a, b) => enviosDe(b) - enviosDe(a) || a.titulo.localeCompare(b.titulo, 'es'));

/** A gift already worked out: what to buy, where and for how much. */
export const esPropuesta = (f: Ficha) => f.tipo === 'regalo' && estadoDe(f) === 'idea' && !!f.compras?.length;

export const sePuedeMarcar = (f: Ficha) => f.tipo !== 'regalo' && estadosDe(f.tipo).length > 0;

/** One entry in one row. Everything else about it lives in its own page. */
export function Fila({ f, conTipo, sinCiudad, entera }: { f: Ficha; conTipo?: boolean; sinCiudad?: boolean; entera?: boolean }) {
  const { abrir } = useApp();
  const alternar = useAlternarHecho();
  const marcable = sePuedeMarcar(f);
  const hecho = marcable && estadoDe(f) === 'hecho';
  const miniatura = f.origen?.find((o) => o.miniatura)?.miniatura;
  const datos = [
    conTipo && NOMBRE_TIPO[f.tipo],
    f.cocina && mayuscula(f.cocina),
    !sinCiudad && (f.ciudad ?? (f.tipo === 'viaje' && f.pais)),
    hecho && f.hechoEl && formatearFecha(f.hechoEl),
    hecho && f.valoracion && NOMBRE_VALORACION[f.valoracion],
  ].filter(Boolean);
  return (
    <li className={marcable ? 'fila con-circulo' : 'fila'}>
      {marcable && (
        <button
          type="button"
          className="circulo"
          aria-pressed={hecho}
          aria-label={`${textoYa(f.tipo)}: ${f.titulo}`}
          onClick={() => void alternar(f)}
        >
          <span>{hecho && <Icono n="hecho" t={16} />}</span>
        </button>
      )}
      <button type="button" className="fila-abrir" onClick={() => abrir({ v: 'ficha', id: f.id })}>
        <span className="fila-texto">
          <span className="fila-titulo">{f.titulo}</span>
          {datos.length > 0 && <span className="fila-datos">{datos.join(' · ')}</span>}
          {f.detalle && <span className={entera ? 'fila-detalle entera' : 'fila-detalle'}>{f.detalle}</span>}
        </span>
        {f.precio != null && <span className="fila-precio">{formatearPrecio(f.precio)}</span>}
        {miniatura ? <img src={miniatura} alt="" width="52" height="52" loading="lazy" /> : <Icono n="siguiente" t={16} />}
      </button>
    </li>
  );
}

/** A row that opens a group. Empty groups are not shown. */
export function Grupo({ emoji, lista }: { emoji: string; lista: Lista }) {
  const { contenido, abrir } = useApp();
  const cuantas = contenido.fichas.filter(lista.ver).length;
  if (!cuantas) return null;
  return (
    <li className="fila">
      <button type="button" className="fila-abrir grupo" onClick={() => abrir({ v: 'lista', ...lista })}>
        <span className="emoji" aria-hidden="true">
          {emoji}
        </span>
        <span className="fila-titulo">{lista.titulo}</span>
        <span className="cuantas">{cuantas}</span>
        <Icono n="siguiente" t={16} />
      </button>
    </li>
  );
}

export function Almanaque({ dia }: { dia: Dia }) {
  return (
    <span className="almanaque" aria-hidden="true">
      <span>{formatearDia(dia, { month: 'short' }).replace('.', '')}</span>
      <strong>{dia.d}</strong>
    </span>
  );
}

export function textoFecha({ o }: FechaProxima): string {
  const dia = formatearDia(o.dia, { weekday: 'short', day: 'numeric', month: 'long', year: o.anual || o.dias < 300 ? undefined : 'numeric' });
  return mayuscula(o.anios ? `${dia} · ${o.anios} ${o.anios === 1 ? 'año' : 'años'}` : dia);
}

export function FilaFecha({ x, conCalendario }: { x: FechaProxima; conCalendario?: boolean }) {
  const { abrir } = useApp();
  return (
    <li className="fila">
      <button type="button" className="fila-abrir" onClick={() => abrir({ v: 'ficha', id: x.ficha.id })}>
        <Almanaque dia={x.o.dia} />
        <span className="fila-texto">
          <span className="fila-titulo">{x.ficha.titulo}</span>
          <span className="fila-datos">{textoFecha(x)}</span>
        </span>
        <span className="cuenta">{cuentaAtras(x.o.dias)}</span>
      </button>
      {conCalendario && (
        <button
          type="button"
          className="boton-icono"
          aria-label="Añadir a mi calendario"
          onClick={() => abrir({ v: 'calendario', id: x.ficha.id })}
        >
          <Icono n="calendarioMas" t={22} />
        </button>
      )}
    </li>
  );
}
