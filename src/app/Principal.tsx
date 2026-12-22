import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Contenido } from '../datos/fusion.ts';
import { diaLocal } from '../datos/fechas.ts';
import type { Tipo } from '../datos/tipos.ts';
import { HojaAjustes } from '../hojas/Ajustes.tsx';
import { HojaBuscar } from '../hojas/Buscar.tsx';
import { HojaCalendario } from '../hojas/Calendario.tsx';
import { HojaCaptura } from '../hojas/Captura.tsx';
import { HojaEditar } from '../hojas/Editar.tsx';
import { HojaExportar } from '../hojas/Exportar.tsx';
import { HojaFicha } from '../hojas/Ficha.tsx';
import { FormularioImportar } from '../hojas/Importar.tsx';
import { HojaPin } from '../hojas/Pin.tsx';
import { HojaRevisar } from '../hojas/Revisar.tsx';
import { Ella } from '../pantallas/Ella.tsx';
import { Fechas } from '../pantallas/Fechas.tsx';
import { Hoy } from '../pantallas/Hoy.tsx';
import { Regalos } from '../pantallas/Regalos.tsx';
import { Comer, Planes } from '../pantallas/Sitios.tsx';
import { Hoja } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Contexto, PESTANAS, filtroRecordado, useRecordado, type App, type Aviso, type Pestana, type Vista } from './contexto.ts';

const PANTALLAS = { hoy: Hoy, ella: Ella, regalos: Regalos, comer: Comer, planes: Planes, fechas: Fechas };

/** The type preselected when noting something down: what the current screen shows. */
function tipoDe(pestana: Pestana): Tipo {
  if (pestana === 'ella') return filtroRecordado<Tipo>('ella') ?? 'gusto';
  if (pestana === 'planes') return filtroRecordado<Tipo>('planes-clase') ?? 'plan';
  return ({ hoy: 'gusto', regalos: 'regalo', comer: 'restaurante', fechas: 'fecha' } as const)[pestana];
}

export function Principal(props: {
  contenido: Contenido;
  mutar: (cambio: (c: Contenido) => Contenido) => Promise<boolean>;
  bloquear: () => void;
}) {
  const { contenido, mutar: guardar, bloquear } = props;
  const [pestana, setPestana] = useRecordado<Pestana>('pestana', 'hoy');
  const [pila, setPila] = useState<Vista[]>([]);
  const [aviso, setAviso] = useState<Aviso>();
  const [hoy, setHoy] = useState(() => diaLocal());
  const cerrando = useRef(false);

  const abrir = useCallback((v: Vista) => {
    history.pushState(null, '');
    setPila((p) => [...p, v]);
  }, []);

  // Sheets live in memory; history only gives them a working back gesture, never a URL.
  const cerrar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    history.back();
  }, []);

  useEffect(() => {
    const atras = () => {
      cerrando.current = false;
      setPila((p) => p.slice(0, -1));
    };
    window.addEventListener('popstate', atras);
    return () => window.removeEventListener('popstate', atras);
  }, []);

  useEffect(() => {
    const revisar = () => {
      const ahora = diaLocal();
      setHoy((antes) => (antes.d === ahora.d && antes.m === ahora.m && antes.a === ahora.a ? antes : ahora));
    };
    const reloj = setInterval(revisar, 60_000);
    document.addEventListener('visibilitychange', revisar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', revisar);
    };
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(() => setAviso(undefined), aviso.accion ? 8000 : 4000);
    return () => clearTimeout(reloj);
  }, [aviso]);

  const conHojas = pila.length > 0;
  useEffect(() => {
    document.documentElement.classList.toggle('con-hojas', conHojas);
    return () => document.documentElement.classList.remove('con-hojas');
  }, [conHojas]);

  const nuevaNota = useCallback(() => {
    abrir({ v: 'captura', tipo: tipoDe(pestana) });
  }, [abrir, pestana]);

  useEffect(() => {
    if (conHojas) return;
    const atajo = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === '/') abrir({ v: 'buscar' });
      else if (e.key === 'n') nuevaNota();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, [conHojas, abrir, nuevaNota]);

  const mutar = useCallback(
    async (cambio: (c: Contenido) => Contenido) => {
      const ok = await guardar(cambio);
      if (!ok) setAviso({ texto: 'No se ha podido guardar. Inténtalo otra vez.' });
      return ok;
    },
    [guardar],
  );

  const app = useMemo<App>(
    () => ({
      contenido,
      hoy,
      mutar,
      abrir,
      cerrar,
      bloquear,
      avisar: setAviso,
      irA: (p) => {
        setPestana(p);
        window.scrollTo(0, 0);
      },
    }),
    [contenido, hoy, mutar, abrir, cerrar, bloquear, setPestana],
  );

  const Pantalla = PANTALLAS[pestana];

  const hoja = (v: Vista, activa: boolean) => {
    switch (v.v) {
      case 'ficha':
        return <HojaFicha id={v.id} activa={activa} />;
      case 'editar':
        return <HojaEditar id={v.id} activa={activa} />;
      case 'calendario':
        return <HojaCalendario id={v.id} activa={activa} />;
      case 'captura':
        return <HojaCaptura tipo={v.tipo} activa={activa} />;
      case 'buscar':
        return <HojaBuscar activa={activa} />;
      case 'ajustes':
        return <HojaAjustes activa={activa} />;
      case 'pin':
        return <HojaPin activa={activa} />;
      case 'exportar':
        return <HojaExportar activa={activa} />;
      case 'revisar':
        return <HojaRevisar activa={activa} />;
      case 'importar':
        return (
          <Hoja titulo="Importar" alCerrar={cerrar} activa={activa} clase="centrada">
            <FormularioImportar mutar={mutar} alTerminar={cerrar} />
          </Hoja>
        );
    }
  };

  return (
    <Contexto value={app}>
      <div className="marco" inert={conHojas}>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <header className="barra">
          <span className="marca">
            <Icono n="libreta" t={22} /> Notas C
          </span>
          <div className="barra-acciones">
            <button type="button" className="boton-icono" aria-label="Buscar" onClick={() => abrir({ v: 'buscar' })}>
              <Icono n="buscar" />
              <span>Buscar</span>
            </button>
            <button type="button" className="boton-icono" aria-label="Bloquear" onClick={bloquear}>
              <Icono n="candado" />
              <span>Bloquear</span>
            </button>
            <button type="button" className="boton-icono" aria-label="Ajustes" onClick={() => abrir({ v: 'ajustes' })}>
              <Icono n="ajustes" />
              <span>Ajustes</span>
            </button>
          </div>
        </header>
        <main id="contenido" tabIndex={-1} key={pestana}>
          <Pantalla />
        </main>
        <button type="button" className="apuntar" aria-label="Apuntar algo" onClick={nuevaNota}>
          <Icono n="mas" t={28} />
          <span>Apuntar</span>
        </button>
        <nav className="pestanas" aria-label="Secciones">
          {PESTANAS.map(([id, nombre]) => (
            <button
              key={id}
              type="button"
              aria-current={id === pestana ? 'page' : undefined}
              aria-label={id === 'comer' ? 'Comer: restaurantes' : undefined}
              onClick={() => app.irA(id)}
            >
              <Icono n={id} t={23} />
              <span>{nombre}</span>
            </button>
          ))}
        </nav>
      </div>
      {pila.map((v, i) => (
        <div key={`${i}-${v.v}`}>{hoja(v, i === pila.length - 1)}</div>
      ))}
      <div className="avisos" role="status">
        {aviso && (
          <div className="aviso">
            <span>{aviso.texto}</span>
            {aviso.accion && (
              <button
                type="button"
                onClick={() => {
                  aviso.accion!.hacer();
                  setAviso(undefined);
                }}
              >
                {aviso.accion.etiqueta}
              </button>
            )}
          </div>
        )}
      </div>
    </Contexto>
  );
}
