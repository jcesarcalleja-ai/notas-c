import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { crearBoveda, existeBoveda, guardar, type Sesion } from '../datos/boveda.ts';
import type { Contenido } from '../datos/fusion.ts';
import { olvidarFiltros } from './contexto.ts';
import { Bienvenida, Bloqueo, CrearPin, PrimerArchivo } from './Entrada.tsx';
import { Principal } from './Principal.tsx';
import { registrarSw } from './sw.ts';

const MARGEN_BLOQUEO = 60_000;

type Fase = 'cargando' | 'bienvenida' | 'crear' | 'primero' | 'abierta' | 'bloqueada' | 'error';

export function App() {
  const [fase, setFase] = useState<Fase>('cargando');
  const [sesion, setSesion] = useState<Sesion>();
  const [actualizar, setActualizar] = useState<() => void>();
  const actual = useRef<Sesion>(undefined);
  const cola = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    existeBoveda().then(
      (hay) => setFase(hay ? 'bloqueada' : 'bienvenida'),
      () => setFase('error'),
    );
    registrarSw((aplicar) => setActualizar(() => aplicar));
  }, []);

  const entrar = (s: Sesion, siguiente: Fase) => {
    actual.current = s;
    setSesion(s);
    setFase(siguiente);
    void navigator.storage?.persist?.();
  };

  const bloquear = useCallback(() => {
    if (!actual.current) return;
    actual.current = undefined;
    olvidarFiltros();
    flushSync(() => {
      setSesion(undefined);
      setFase('bloqueada');
    });
  }, []);

  /** Saves run one after another so no change is lost. */
  const mutar = useCallback((cambio: (c: Contenido) => Contenido) => {
    const tarea = cola.current.then(async () => {
      const antes = actual.current;
      if (!antes) return false;
      try {
        const despues = await guardar(antes, cambio);
        if (actual.current === antes) {
          actual.current = despues;
          setSesion(despues);
        }
        return true;
      } catch {
        return false;
      }
    });
    cola.current = tarea;
    return tarea;
  }, []);

  // Cover the content as soon as the app leaves the screen; lock after a minute away.
  useEffect(() => {
    let desde = 0;
    let reloj: ReturnType<typeof setTimeout>;
    const raiz = document.documentElement;
    const ocultar = () => {
      raiz.classList.add('tapado');
      if (desde) return;
      desde = Date.now();
      reloj = setTimeout(bloquear, MARGEN_BLOQUEO);
    };
    const volver = () => {
      clearTimeout(reloj);
      // Timers stop while iOS suspends the app, so the elapsed time is what counts.
      if (desde && Date.now() - desde >= MARGEN_BLOQUEO) bloquear();
      desde = 0;
      raiz.classList.remove('tapado');
      void mutar((c) => c); // picks up what another tab may have saved
    };
    const cambio = () => (document.hidden ? ocultar() : volver());
    const mostrar = () => !document.hidden && volver();
    document.addEventListener('visibilitychange', cambio);
    window.addEventListener('pagehide', ocultar);
    window.addEventListener('pageshow', mostrar);
    return () => {
      clearTimeout(reloj);
      document.removeEventListener('visibilitychange', cambio);
      window.removeEventListener('pagehide', ocultar);
      window.removeEventListener('pageshow', mostrar);
    };
  }, [bloquear, mutar]);

  // Leaving to look for the file can lock the app: an empty notebook goes back to the import screen.
  const estaVacia = (s: Sesion) => !s.contenido.fichas.length && !s.contenido.perfil.nombre;

  let pantalla;
  if (fase === 'bienvenida') pantalla = <Bienvenida alSeguir={() => setFase('crear')} />;
  else if (fase === 'crear') pantalla = <CrearPin alElegir={async (pin) => entrar(await crearBoveda(pin), 'primero')} />;
  else if (fase === 'bloqueada') pantalla = <Bloqueo alAbrir={(s) => entrar(s, estaVacia(s) ? 'primero' : 'abierta')} />;
  else if (fase === 'primero' && sesion) pantalla = <PrimerArchivo mutar={mutar} alTerminar={() => setFase('abierta')} />;
  else if (fase === 'abierta' && sesion) pantalla = <Principal contenido={sesion.contenido} mutar={mutar} bloquear={bloquear} />;
  else if (fase === 'error') {
    pantalla = (
      <main className="portada">
        <h1>No se puede abrir</h1>
        <p>El navegador no deja guardar datos. Si estás en una ventana privada, abre Notas C en una normal.</p>
      </main>
    );
  }

  return (
    <>
      {pantalla}
      {actualizar && (
        <div className="version-nueva" role="status">
          <span>Hay una versión nueva</span>
          <button type="button" onClick={actualizar}>
            Actualizar
          </button>
        </div>
      )}
    </>
  );
}
