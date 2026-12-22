import type { ReactNode } from 'react';
import { useApp } from '../app/contexto.ts';
import { cuentaAtras, formatearDia, type Dia, type FechaProxima } from '../datos/fechas.ts';
import { NOMBRE_TIPO, mayuscula } from '../datos/nombres.ts';
import type { Ficha } from '../datos/tipos.ts';
import { Icono } from '../ui/Icono.tsx';

export function Cabecera({ titulo, sobre, children }: { titulo: string; sobre?: string; children?: ReactNode }) {
  return (
    <header className="cabecera">
      {sobre && <p className="sobretitulo">{sobre}</p>}
      <h1>{titulo}</h1>
      {children}
    </header>
  );
}

export function Marcas({ f }: { f: Ficha }) {
  if (!f.favorito && !f.porConfirmar) return null;
  return (
    <span className="marcas">
      {f.porConfirmar && <span className="sello">Por confirmar</span>}
      {f.favorito && (
        <span className="favorito" role="img" aria-label="Favorito">
          <Icono n="estrella" t={17} relleno />
        </span>
      )}
    </span>
  );
}

export function Fila({ f, conTipo }: { f: Ficha; conTipo?: boolean }) {
  const { abrir } = useApp();
  return (
    <li>
      <button type="button" className="fila" onClick={() => abrir({ v: 'ficha', id: f.id })}>
        <span className="fila-texto">
          {conTipo && <span className="fila-tipo">{NOMBRE_TIPO[f.tipo]}</span>}
          <span className="fila-titulo">{f.titulo}</span>
          {f.detalle && <span className="fila-detalle">{f.detalle}</span>}
        </span>
        <Marcas f={f} />
        <Icono n="siguiente" t={18} />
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
  const dia = formatearDia(o.dia, { weekday: 'long', day: 'numeric', month: 'long', year: o.anual ? undefined : 'numeric' });
  return mayuscula(o.anios ? `${dia} · ${o.anios} ${o.anios === 1 ? 'año' : 'años'}` : dia);
}

export function CuentaAtras({ dias }: { dias: number }) {
  if (dias <= 1) return <span className="cuenta cuenta-palabra">{cuentaAtras(dias)}</span>;
  return (
    <span className="cuenta">
      <strong>{dias}</strong> <span>días</span>
    </span>
  );
}
