import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icono, type NombreIcono } from './Icono.tsx';

/** A modal layer. Only the topmost one (`activa`) is interactive. */
export function Hoja(props: {
  titulo: string;
  alCerrar: () => void;
  activa: boolean;
  clase?: string;
  accion?: ReactNode;
  volver?: boolean;
  children: ReactNode;
}) {
  const { titulo, alCerrar, activa, clase = '', accion, volver, children } = props;
  const caja = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const dentro = caja.current?.querySelector<HTMLElement>('[data-foco]');
    (dentro ?? caja.current)?.focus({ preventScroll: true });
    return () => {
      requestAnimationFrame(() => antes?.isConnected && antes.focus({ preventScroll: true }));
    };
  }, []);

  useEffect(() => {
    if (!activa) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        alCerrar();
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [activa, alCerrar]);

  return (
    <div className={`capa ${clase}`} inert={!activa}>
      <div className="velo" onClick={alCerrar} />
      <section className="hoja" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={caja}>
        <header className="hoja-cabecera">
          <button type="button" className="boton-icono" onClick={alCerrar} aria-label={volver ? 'Volver' : 'Cerrar'}>
            <Icono n={volver ? 'atras' : 'cerrar'} />
          </button>
          <h2>{titulo}</h2>
          <div className="hoja-accion">{accion}</div>
        </header>
        <div className="hoja-cuerpo">{children}</div>
      </section>
    </div>
  );
}

export function Selector<T extends string>(props: {
  etiqueta: string;
  opciones: readonly (readonly [T, string])[];
  valor: T;
  cambiar: (v: T) => void;
  clase?: string;
}) {
  return (
    <div className={props.clase ?? 'segmentos'} role="group" aria-label={props.etiqueta}>
      {props.opciones.map(([v, nombre]) => (
        <button key={v} type="button" aria-pressed={v === props.valor} onClick={() => props.cambiar(v)}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

export function Vacio(props: { icono: NombreIcono; titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="vacio">
      <span className="vacio-sello">
        <Icono n={props.icono} t={34} />
      </span>
      <h3>{props.titulo}</h3>
      <p>{props.texto}</p>
      {props.children}
    </div>
  );
}

export function Campo(props: { etiqueta: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="campo">
      <span>{props.etiqueta}</span>
      {props.children}
      {props.ayuda && <small>{props.ayuda}</small>}
    </label>
  );
}
